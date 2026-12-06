#!/usr/bin/env bash
# Diagnóstico do radIA.M3D na VPS. Só lê, não altera nada.
# Uso (como root):  curl -fsSL https://raw.githubusercontent.com/LACibermedicina/radia/main/deploy/diagnostico.sh | bash
DOMAIN="${DOMAIN:-radia.m3d.pro}"
ENVF=/etc/radia.env
h() { printf '\n===== %s =====\n' "$*"; }

h "Sistema"
. /etc/os-release 2>/dev/null && echo "$PRETTY_NAME"; uname -r; echo "Node: $(node -v 2>/dev/null || echo 'NÃO INSTALADO')"

h "Instalação"
[ -d /opt/radia/.git ] && git -C /opt/radia log -1 --format='Código: %h %s (%cr)' || echo "Código NÃO encontrado em /opt/radia (o instalador não rodou?)"
[ -f "$ENVF" ] && grep -v -E 'KEY|PASSWORD' "$ENVF" || echo "$ENVF não existe"
PORT=$(sed -n 's/^PORT=//p' "$ENVF" 2>/dev/null); PORT=${PORT:-8091}

h "Serviço radia"
systemctl is-active radia 2>&1; systemctl is-enabled radia 2>&1
journalctl -u radia -n 15 --no-pager 2>&1 | tail -15

h "App local (127.0.0.1:$PORT)"
curl -s -m 5 "http://127.0.0.1:$PORT/api/ping" || echo "SEM RESPOSTA"

h "Portas abertas (80, 443, $PORT)"
ss -ltnp 2>/dev/null | grep -E ":(80|443|$PORT) " || echo "nada escutando nessas portas"

h "Proxy reverso"
for s in nginx caddy apache2 traefik docker; do printf '%-8s %s\n' "$s" "$(systemctl is-active $s 2>/dev/null)"; done
command -v docker >/dev/null && docker ps --format '{{.Names}}  {{.Image}}  {{.Ports}}' 2>/dev/null | head
if command -v nginx >/dev/null; then
  nginx -t 2>&1 | tail -2
  echo "Configs que citam $DOMAIN:"; grep -rl "$DOMAIN" /etc/nginx 2>/dev/null || echo "  nenhuma"
fi
[ -f /etc/caddy/Caddyfile ] && { echo "Caddyfile cita $DOMAIN:"; grep -n "$DOMAIN" /etc/caddy/Caddyfile || echo "  não"; }

h "Certificado"
ls /etc/letsencrypt/live/ 2>/dev/null || echo "nenhum certificado do Let's Encrypt"

h "Firewall local"
command -v ufw >/dev/null && ufw status 2>&1 | head -15 || echo "ufw não instalado"
iptables -S INPUT 2>/dev/null | head -8

h "Teste pelo próprio domínio"
echo "DNS: $(getent ahostsv4 $DOMAIN | awk 'NR==1{print $1}')   IP desta VPS: $(curl -fs4 -m 5 https://api.ipify.org)"
for u in "http://$DOMAIN/api/ping" "https://$DOMAIN/api/ping"; do printf '%s -> %s\n' "$u" "$(curl -s -m 8 -o /dev/null -w '%{http_code}' "$u" 2>&1)"; done

h "Atualização automática"
systemctl is-active radia-update.timer 2>&1; journalctl -u radia-update -n 5 --no-pager 2>&1 | tail -5
echo; echo "Fim. Copie tudo acima e envie."
