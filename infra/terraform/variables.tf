variable "cluster_name" {
  description = "Name of the kind cluster."
  type        = string
  default     = "daymark"
}

variable "node_image" {
  description = "kindest/node image (controls the Kubernetes version)."
  type        = string
  default     = "kindest/node:v1.31.2"
}

variable "http_port" {
  description = "Host port mapped to the ingress controller (HTTP). Use 80 if you want clean URLs."
  type        = number
  default     = 8080
}

variable "https_port" {
  description = "Host port mapped to the ingress controller (HTTPS)."
  type        = number
  default     = 8443
}

variable "ingress_nginx_version" {
  description = "ingress-nginx Helm chart version."
  type        = string
  default     = "4.11.3"
}

variable "app_host" {
  description = "Hostname for the app ingress. *.localtest.me resolves to 127.0.0.1."
  type        = string
  default     = "daymark.localtest.me"
}

variable "app_replicas" {
  description = "Number of app pods."
  type        = number
  default     = 2
}

variable "build_local_image" {
  description = "Build the Docker image from ../../ and load it into kind. Set to false to pull image_repository:image_tag instead."
  type        = bool
  default     = true
}

variable "image_repository" {
  description = "Image repository used when build_local_image = false (e.g. ghcr.io/<you>/daymark)."
  type        = string
  default     = "ghcr.io/OWNER/daymark"
}

variable "image_tag" {
  description = "Image tag used when build_local_image = false (e.g. a commit SHA or latest)."
  type        = string
  default     = "latest"
}

# ---------------------------------------------------------------------------
# GitOps (Argo CD)
# ---------------------------------------------------------------------------
variable "enable_gitops" {
  description = "Install Argo CD and let it deploy the app from Git, instead of Terraform deploying it directly."
  type        = bool
  default     = false
}

variable "git_repo_url" {
  description = "HTTPS URL of the GitHub repo Argo CD syncs from (required when enable_gitops = true)."
  type        = string
  default     = ""
}

variable "git_revision" {
  description = "Branch, tag or commit Argo CD tracks."
  type        = string
  default     = "main"
}

variable "argocd_host" {
  description = "Hostname for the Argo CD UI."
  type        = string
  default     = "argocd.localtest.me"
}

variable "argocd_chart_version" {
  description = "argo-cd Helm chart version."
  type        = string
  default     = "7.7.5"
}

variable "argocd_apps_chart_version" {
  description = "argocd-apps Helm chart version (creates the Application resources)."
  type        = string
  default     = "2.0.2"
}

# ---------------------------------------------------------------------------
# Monitoring (Prometheus + Grafana)
# ---------------------------------------------------------------------------
variable "enable_monitoring" {
  description = "Install kube-prometheus-stack and enable the app's ServiceMonitor, alerts and dashboard."
  type        = bool
  default     = true
}

variable "grafana_host" {
  description = "Hostname for the Grafana UI."
  type        = string
  default     = "grafana.localtest.me"
}

variable "kube_prometheus_stack_version" {
  description = "kube-prometheus-stack Helm chart version."
  type        = string
  default     = "66.2.1"
}
