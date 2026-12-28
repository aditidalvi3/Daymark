locals {
  app_dir      = "${path.module}/../../app"
  kubeconfig   = abspath("${path.module}/${var.cluster_name}-kubeconfig")
  app_url_port = var.http_port == 80 ? "" : ":${var.http_port}"

  # Hash of the app sources: a code change produces a new image tag and a rollout.
  src_hash = substr(sha1(join("", [
    for f in sort(setunion(fileset(local.app_dir, "pom.xml"), fileset(local.app_dir, "src/**"))) : filesha1("${local.app_dir}/${f}")
  ])), 0, 12)

  # Direct (non-GitOps) mode only: with GitOps the image comes from k8s/envs/local/values.yaml.
  use_local_image  = var.build_local_image && !var.enable_gitops
  image_repository = var.build_local_image ? "daymark" : var.image_repository
  image_tag        = var.build_local_image ? local.src_hash : var.image_tag

  db_secret_name = "daymark-db"
}

# ---------------------------------------------------------------------------
# Cluster: 1 control-plane (ingress-ready) + 1 worker, ports mapped to the host
# ---------------------------------------------------------------------------
resource "kind_cluster" "this" {
  name            = var.cluster_name
  node_image      = var.node_image
  wait_for_ready  = true
  kubeconfig_path = local.kubeconfig

  kind_config {
    kind        = "Cluster"
    api_version = "kind.x-k8s.io/v1alpha4"

    node {
      role = "control-plane"

      kubeadm_config_patches = [
        <<-EOT
        kind: InitConfiguration
        nodeRegistration:
          kubeletExtraArgs:
            node-labels: "ingress-ready=true"
        EOT
      ]

      extra_port_mappings {
        container_port = 80
        host_port      = var.http_port
      }

      extra_port_mappings {
        container_port = 443
        host_port      = var.https_port
      }
    }

    node {
      role = "worker"
    }
  }
}

# ---------------------------------------------------------------------------
# Ingress controller
# ---------------------------------------------------------------------------
resource "helm_release" "ingress_nginx" {
  name             = "ingress-nginx"
  namespace        = "ingress-nginx"
  create_namespace = true
  repository       = "https://kubernetes.github.io/ingress-nginx"
  chart            = "ingress-nginx"
  version          = var.ingress_nginx_version
  timeout          = 600

  values = [yamlencode({
    controller = {
      hostPort                 = { enabled = true }
      service                  = { type = "NodePort" }
      nodeSelector             = { "ingress-ready" = "true" }
      watchIngressWithoutClass = true
      publishService           = { enabled = false }
      tolerations = [
        {
          key      = "node-role.kubernetes.io/control-plane"
          operator = "Equal"
          effect   = "NoSchedule"
        },
      ]
    }
  })]

  depends_on = [kind_cluster.this]
}

# ---------------------------------------------------------------------------
# Monitoring: Prometheus Operator, Prometheus, Grafana, kube-state-metrics
# (also installs the CRDs the app chart's ServiceMonitor/PrometheusRule need)
# ---------------------------------------------------------------------------
resource "random_password" "grafana" {
  length  = 20
  special = false
}

resource "helm_release" "monitoring" {
  count = var.enable_monitoring ? 1 : 0

  name             = "kube-prometheus-stack"
  namespace        = "monitoring"
  create_namespace = true
  repository       = "https://prometheus-community.github.io/helm-charts"
  chart            = "kube-prometheus-stack"
  version          = var.kube_prometheus_stack_version
  timeout          = 900

  values = [yamlencode({
    # Trim what is noisy or unsupported on kind
    alertmanager          = { enabled = false }
    nodeExporter          = { enabled = false }
    kubeEtcd              = { enabled = false }
    kubeScheduler         = { enabled = false }
    kubeControllerManager = { enabled = false }
    kubeProxy             = { enabled = false }
    defaultRules = {
      rules = {
        etcd                   = false
        kubeSchedulerAlerting  = false
        kubeSchedulerRecording = false
        kubeControllerManager  = false
        kubeProxy              = false
      }
    }

    prometheus = {
      prometheusSpec = {
        # Pick up ServiceMonitors / PrometheusRules from any namespace, without a release label
        serviceMonitorSelectorNilUsesHelmValues = false
        podMonitorSelectorNilUsesHelmValues     = false
        ruleSelectorNilUsesHelmValues           = false
        retention                               = "2d"
        resources = {
          requests = { cpu = "100m", memory = "400Mi" }
        }
      }
    }

    grafana = {
      defaultDashboardsTimezone = "browser"
      ingress = {
        enabled          = true
        ingressClassName = "nginx"
        hosts            = [var.grafana_host]
      }
      sidecar = {
        dashboards = {
          enabled         = true
          label           = "grafana_dashboard"
          searchNamespace = "ALL"
        }
      }
    }
  })]

  set_sensitive {
    name  = "grafana.adminPassword"
    value = random_password.grafana.result
  }

  depends_on = [helm_release.ingress_nginx]
}

# ---------------------------------------------------------------------------
# Application image (optional local build, loaded straight into the kind nodes)
# ---------------------------------------------------------------------------
resource "terraform_data" "local_image" {
  count = local.use_local_image ? 1 : 0

  triggers_replace = [local.src_hash, kind_cluster.this.id]

  provisioner "local-exec" {
    command = <<-EOT
      docker build -t daymark:${local.src_hash} ${path.module}/../.. &&
      kind load docker-image daymark:${local.src_hash} --name ${var.cluster_name}
    EOT
  }
}

# ---------------------------------------------------------------------------
# Application namespace + DB credentials
# (created here so the password never lands in Git, in either deployment mode)
# ---------------------------------------------------------------------------
resource "random_password" "db" {
  length  = 24
  special = false
}

resource "kubernetes_namespace_v1" "app" {
  metadata {
    name = "daymark"
  }

  depends_on = [kind_cluster.this]
}

resource "kubernetes_secret_v1" "db" {
  metadata {
    name      = local.db_secret_name
    namespace = kubernetes_namespace_v1.app.metadata[0].name
  }

  data = {
    username = "tasks"
    password = random_password.db.result
  }
}

resource "random_password" "app" {
  length  = 20
  special = false
}

resource "random_password" "remember_key" {
  length  = 48
  special = false
}

resource "kubernetes_secret_v1" "auth" {
  metadata {
    name      = "daymark-auth"
    namespace = kubernetes_namespace_v1.app.metadata[0].name
  }

  data = {
    username     = "admin"
    password     = random_password.app.result
    remember-key = random_password.remember_key.result
  }
}

# ---------------------------------------------------------------------------
# Mode A - direct: Terraform deploys the Helm chart itself
# ---------------------------------------------------------------------------
resource "helm_release" "daymark" {
  count = var.enable_gitops ? 0 : 1

  name      = "daymark"
  namespace = kubernetes_namespace_v1.app.metadata[0].name
  chart     = "${path.module}/../../k8s/helm/daymark"
  timeout   = 600

  values = [yamlencode({
    replicaCount = var.app_replicas
    image = {
      repository = local.image_repository
      tag        = local.image_tag
    }
    ingress    = { host = var.app_host }
    postgres   = { existingSecret = local.db_secret_name }
    auth       = { existingSecret = kubernetes_secret_v1.auth.metadata[0].name }
    monitoring = { enabled = var.enable_monitoring }
  })]

  depends_on = [
    helm_release.ingress_nginx,
    helm_release.monitoring,
    terraform_data.local_image,
    kubernetes_secret_v1.db,
    kubernetes_secret_v1.auth,
  ]
}

# ---------------------------------------------------------------------------
# Mode B - GitOps: Argo CD installs, then syncs the app from Git
# ---------------------------------------------------------------------------
resource "helm_release" "argocd" {
  count = var.enable_gitops ? 1 : 0

  name             = "argocd"
  namespace        = "argocd"
  create_namespace = true
  repository       = "https://argoproj.github.io/argo-helm"
  chart            = "argo-cd"
  version          = var.argocd_chart_version
  timeout          = 600

  values = [yamlencode({
    global        = { domain = var.argocd_host }
    dex           = { enabled = false }
    notifications = { enabled = false }
    configs = {
      params = { "server.insecure" = true } # TLS is not terminated in this local setup
    }
    server = {
      ingress = {
        enabled          = true
        ingressClassName = "nginx"
      }
    }
  })]

  depends_on = [helm_release.ingress_nginx]
}

resource "helm_release" "argocd_apps" {
  count = var.enable_gitops ? 1 : 0

  name       = "argocd-apps"
  namespace  = "argocd"
  repository = "https://argoproj.github.io/argo-helm"
  chart      = "argocd-apps"
  version    = var.argocd_apps_chart_version

  values = [yamlencode({
    applications = {
      "daymark" = {
        namespace = "argocd"
        project   = "default"
        source = {
          repoURL        = var.git_repo_url
          targetRevision = var.git_revision
          path           = "k8s/helm/daymark"
          helm = {
            valueFiles = ["../../envs/local/values.yaml"]
          }
        }
        destination = {
          server    = "https://kubernetes.default.svc"
          namespace = "daymark"
        }
        syncPolicy = {
          automated = {
            prune    = true
            selfHeal = true
          }
        }
      }
    }
  })]

  lifecycle {
    precondition {
      condition     = var.git_repo_url != ""
      error_message = "git_repo_url must be set when enable_gitops = true."
    }
  }

  depends_on = [
    helm_release.argocd,
    helm_release.monitoring,
    kubernetes_secret_v1.db,
    kubernetes_secret_v1.auth,
  ]
}
