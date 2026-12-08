#!/usr/bin/env bash
# Copia SÓ as credenciais de IA de outro app (padrão: APPET em /opt/appet/server/.env) para /etc/radia.env.
# Roda no instalador e a cada 2 min junto com a atualização automática: se as chaves mudarem no APPET,
# o radIA reinicia com as novas. Outras credenciais do APPET (pagamentos, vídeo etc.) nunca são copiadas.
# Uma chave definida no próprio /etc/radia.env (fora do bloco automático) tem prioridade e não é sobrescrita.
# Origem diferente: RADIA_AI_KEYS_FROM=/caminho/.env em /etc/radia.env  (vazio = desligado: RADIA_AI_KEYS_FROM=none)
set -euo pipefail
ENVF="${ENVF:-/etc/radia.env}"
SVC="${SVC:-radia}"
RESTART="${RESTART:-systemctl restart $SVC}"
KEYS='GEMINI_API_KEY GEMINI_MODEL POLLINATIONS_API_KEY POLLINATIONS_BASE_URL POLLINATIONS_MODEL ANTHROPIC_API_KEY CLAUDE_MODEL OPENAI_API_KEY OPENAI_BASE_URL OPENAI_MODEL'
INI='# >>> chaves de IA copiadas automaticamente de'
FIM='# <<< fim das chaves de IA copiadas'

[ -f "$ENVF" ] || exit 0
SRC=$(sed -n 's/^RADIA_AI_KEYS_FROM=//p' "$ENVF" | tail -1)
SRC="${SRC:-/opt/appet/server/.env}"
[ "$SRC" = none ] && exit 0
[ -r "$SRC" ] || exit 0

# chaves que o radIA já define por conta própria (fora do bloco automático)
own=$(awk -v ini="$INI" -v fim="$FIM" 'index($0,ini)==1{f=1;next} index($0,fim)==1{f=0;next} !f' "$ENVF" | grep -E '^[A-Z_]+=.+' | cut -d= -f1 || true)

bloco=""
for k in $KEYS; do
  echo "$own" | grep -qx "$k" && continue
  line=$(grep -E "^$k=" "$SRC" | tail -1 || true)
  val="${line#*=}"
  [ -n "$line" ] && [ -n "${val//[\"\' ]/}" ] && bloco+="$line"$'\n'
done

novo=$(mktemp)
trap 'rm -f "$novo"' EXIT
awk -v ini="$INI" -v fim="$FIM" 'index($0,ini)==1{f=1;next} index($0,fim)==1{f=0;next} !f' "$ENVF" > "$novo"
if [ -n "$bloco" ]; then printf '%s %s\n%s%s\n' "$INI" "$SRC" "$bloco" "$FIM" >> "$novo"; fi

if ! cmp -s "$novo" "$ENVF"; then
  cat "$novo" > "$ENVF"   # mantém dono e permissões (600) do arquivo
  n=$(printf '%s' "$bloco" | grep -c . || true)
  echo "Chaves de IA sincronizadas de $SRC ($n variáveis: $(printf '%s' "$bloco" | cut -d= -f1 | tr '\n' ' ')). Reiniciando $SVC."
  $RESTART
fi
