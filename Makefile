TF      := terraform -chdir=infra/terraform
KCFG    := $(CURDIR)/infra/terraform/daymark-kubeconfig
APP_URL ?= http://daymark.localtest.me:8080
APP_USERNAME ?= admin
APP_PASSWORD ?= $(shell $(TF) output -raw app_password 2>/dev/null)
AUTH = -u '$(APP_USERNAME):$(APP_PASSWORD)'

.PHONY: app-password help test up up-gitops down plan status smoke logs argocd-password grafana-password prometheus traffic

.DEFAULT_GOAL := help

help:    ## List targets
	@grep -E '^[a-zA-Z_-]+:.*##' $(firstword $(MAKEFILE_LIST)) | awk -F':.*## *' '{printf "  %-18s %s\n", $$1, $$2}'

test:    ## Run unit and integration tests
	cd app && mvn verify

up:      ## Create the kind cluster, ingress and app
	$(TF) init
	$(TF) apply -auto-approve

up-gitops: ## Cluster + ingress + Argo CD, app synced from Git. Usage: make up-gitops REPO=https://github.com/<you>/daymark
	@test -n "$(REPO)" || (echo "Set REPO=https://github.com/<you>/daymark"; exit 1)
	$(TF) init
	$(TF) apply -auto-approve -var enable_gitops=true -var git_repo_url=$(REPO)

argocd-password: ## Print the initial Argo CD admin password
	@KUBECONFIG=$(KCFG) kubectl -n argocd get secret argocd-initial-admin-secret \
	  -o jsonpath='{.data.password}' | base64 -d; echo

plan:    ## Preview Terraform changes
	$(TF) init
	$(TF) plan

down:    ## Destroy everything
	$(TF) destroy -auto-approve

status:  ## Show pods in all namespaces
	KUBECONFIG=$(KCFG) kubectl get pods -A

logs:    ## Tail app logs
	KUBECONFIG=$(KCFG) kubectl -n daymark logs -l app.kubernetes.io/name=daymark -f --tail=50

grafana-password: ## Print the Grafana admin password (user: admin)
	@$(TF) output -raw grafana_admin_password; echo

app-password: ## Print the app login password (user: admin)
	@$(TF) output -raw app_password; echo

prometheus: ## Port-forward Prometheus UI to http://localhost:9090
	KUBECONFIG=$(KCFG) kubectl -n monitoring port-forward svc/kube-prometheus-stack-prometheus 9090:9090

traffic: ## Generate ~60s of mixed traffic so the dashboard has data (Ctrl-C to stop)
	@for i in $$(seq 1 300); do \
	  curl -s -o /dev/null $(AUTH) $(APP_URL)/api/habits; \
	  curl -s -o /dev/null $(AUTH) -X PUT $(APP_URL)/api/habits/missing/logs/2026-01-01 -H 'Content-Type: application/json' -d '{"done":true}'; \
	  sleep 0.2; \
	done; echo done

smoke:   ## Hit the health endpoint, then save, read and delete a habit
	curl -fsS --retry 30 --retry-delay 2 --retry-all-errors $(APP_URL)/actuator/health && echo
	@curl -fsS $(AUTH) -X PUT $(APP_URL)/api/habits/smoke-test -H 'Content-Type: application/json' \
	  -d '{"name":"smoke test","type":"check","category":"Anytime","color":0,"emoji":"x","target":1,"unit":"","notes":"","reminder":"","minutes":25,"schedule":{"type":"daily","times":3,"days":[]}}'
	@curl -fsS $(AUTH) $(APP_URL)/api/habits | grep -q '"smoke-test"'
	@curl -fsS $(AUTH) -X DELETE $(APP_URL)/api/habits/smoke-test && echo 'Habit API OK'
