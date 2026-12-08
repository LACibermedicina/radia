#!/usr/bin/env bash
# Atualização automática do radIA.M3D (rodada pelo timer radia-update a cada 2 minutos).
# Se houver commit novo na branch acompanhada:
#   1) roda os testes do servidor na versão nova, numa pasta temporária;
#   2) se passarem, troca o código e reinicia o app;
#   3) se o app não responder, volta para a versão anterior.
# Ver o que aconteceu:  journalctl -u radia-update -n 50
set -euo pipefail

APP="${APP:-/opt/radia}"
ENVF="${ENVF:-/etc/radia.env}"
SVC="${SVC:-radia}"
RESTART="${RESTART:-systemctl restart $SVC}"
BRANCH=$(sed -n 's/^RADIA_BRANCH=//p' "$ENVF" 2>/dev/null || true); BRANCH="${BRANCH:-main}"
PORT=$(sed -n 's/^PORT=//p' "$ENVF" 2>/dev/null || true); PORT="${PORT:-8091}"
NODE=$(sed -n 's/^RADIA_NODE=//p' "$ENVF" 2>/dev/null || true); NODE="${NODE:-node}"
FAILED="${FAILED:-/var/lib/radia/update-failed}"   # última versão que falhou: não tenta de novo

cd "$APP"
# chaves de IA copiadas do APPET (reinicia o app só se mudarem)
[ -f "$APP/deploy/sync-ai-keys.sh" ] && { ENVF="$ENVF" bash "$APP/deploy/sync-ai-keys.sh" || echo "Aviso: falha ao sincronizar as chaves de IA."; }
git fetch -q --depth 1 origin "$BRANCH"
OLD=$(git rev-parse HEAD) NEW=$(git rev-parse FETCH_HEAD)
[ "$OLD" = "$NEW" ] && exit 0
[ "$(cat "$FAILED" 2>/dev/null)" = "$NEW" ] && exit 0
fail() { echo "$NEW" > "$FAILED"; exit 1; }

echo "Versão nova em $BRANCH: $(git log -1 --format='%h %s' FETCH_HEAD)"

# 1) testa a versão nova antes de colocá-la no ar
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT
git archive FETCH_HEAD | tar -x -C "$TMP"
if [ -f "$TMP/test/server.test.js" ]; then
  if ! (cd "$TMP" && "$NODE" --test test/*.test.js >"$TMP/test.log" 2>&1); then
    echo "Testes FALHARAM na versão nova; o app continua em $(git log -1 --format=%h)."
    grep -E '^not ok|AssertionError|Error' "$TMP/test.log" | head -20 || true
    fail
  fi
  echo "Testes passaram."
fi

# 2) troca o código e reinicia
git checkout -q -B "$BRANCH" FETCH_HEAD
git reset -q --hard FETCH_HEAD
id radia >/dev/null 2>&1 && chown -R radia:radia "$APP/vendor" 2>/dev/null || true
$RESTART

# 3) confere; se não subir, volta
for i in $(seq 1 30); do curl -fs "http://127.0.0.1:$PORT/api/ping" >/dev/null && { echo "No ar: $(git log -1 --format='%h %s')"; exit 0; }; sleep 0.5; done
echo "O app não respondeu após a atualização. Voltando para $OLD."
git reset -q --hard "$OLD"
$RESTART
fail
