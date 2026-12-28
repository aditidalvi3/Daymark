output "kubeconfig_path" {
  description = "Use with: export KUBECONFIG=$(terraform output -raw kubeconfig_path)"
  value       = local.kubeconfig
}

output "app_url" {
  description = "Base URL of the Daymark."
  value       = "http://${var.app_host}${local.app_url_port}"
}

output "image" {
  description = "Image deployed to the cluster."
  value       = var.enable_gitops ? "managed by Argo CD (k8s/envs/local/values.yaml)" : "${local.image_repository}:${local.image_tag}"
}

output "argocd_url" {
  description = "Argo CD UI (GitOps mode only)."
  value       = var.enable_gitops ? "http://${var.argocd_host}${local.app_url_port}" : null
}

output "argocd_admin_password_command" {
  description = "Command that prints the initial Argo CD admin password (user: admin)."
  value       = var.enable_gitops ? "kubectl --kubeconfig ${local.kubeconfig} -n argocd get secret argocd-initial-admin-secret -o jsonpath='{.data.password}' | base64 -d; echo" : null
}

output "grafana_url" {
  description = "Grafana UI (monitoring enabled only). Login: admin."
  value       = var.enable_monitoring ? "http://${var.grafana_host}${local.app_url_port}" : null
}

output "grafana_admin_password" {
  description = "Grafana admin password. Use: terraform output -raw grafana_admin_password"
  value       = var.enable_monitoring ? random_password.grafana.result : null
  sensitive   = true
}

output "app_password" {
  description = "App login password (user: admin)."
  value       = random_password.app.result
  sensitive   = true
}
