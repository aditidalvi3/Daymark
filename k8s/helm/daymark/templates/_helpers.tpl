{{- define "daymark.fullname" -}}
{{- .Release.Name | trunc 50 | trimSuffix "-" -}}
{{- end -}}

{{- define "daymark.selectorLabels" -}}
app.kubernetes.io/name: {{ .Chart.Name }}
app.kubernetes.io/instance: {{ .Release.Name }}
{{- end -}}

{{- define "daymark.labels" -}}
{{ include "daymark.selectorLabels" . }}
app.kubernetes.io/version: {{ .Values.image.tag | default .Chart.AppVersion | quote }}
app.kubernetes.io/managed-by: {{ .Release.Service }}
helm.sh/chart: {{ printf "%s-%s" .Chart.Name .Chart.Version }}
{{- end -}}

{{- define "daymark.authSecretName" -}}
{{ .Values.auth.existingSecret | default (printf "%s-auth" (include "daymark.fullname" .)) }}
{{- end -}}

{{- define "daymark.dbHost" -}}
{{ include "daymark.fullname" . }}-postgres
{{- end -}}

{{- define "daymark.dbSecretName" -}}
{{ .Values.postgres.existingSecret | default (include "daymark.dbHost" .) }}
{{- end -}}
