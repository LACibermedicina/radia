#!/usr/bin/env bash
# Instala ou atualiza o radIA.M3D numa VPS Linux (Ubuntu/Debian) atrás de proxy reverso com HTTPS.
#
# Uso (como root na VPS):
#   curl -fsSL https://raw.githubusercontent.com/LACibermedicina/radia/main/deploy/install-vps.sh | DOMAIN=radia.m3d.pro bash
#
# Variáveis (todas opcionais):
#   DOMAIN      subdomínio público            (padrão: radia.m3d.pro)
#   BRANCH      branch do GitHub a instalar    (padrão: main)
#   PORT        porta interna do app           (padrão: 8091, só em 127.0.0.1)
#   EMAIL       e-mail para o Let's Encrypt    (padrão: sem e-mail)
#   ANTHROPIC_API_KEY  liga a IA (gravada em /etc/radia.env)
#   PROXY       nginx | caddy | none           (padrão: detecta o que já existe)
#   AUTO_UPDATE 1 = a VPS se atualiza sozinha a cada 2 min com o que entrar na branch (padrão: 1)
#
# Rodar de novo atualiza para a versão mais recente da branch, sem perder dados.
set -euo pipefail

DOMAIN="${DOMAIN:-radia.m3d.pro}"
BRANCH_GIVEN="${BRANCH:+1}"
# sem BRANCH informada, mantém a branch já configurada nesta VPS
[ -z "$BRANCH_GIVEN" ] && [ -f /etc/radia.env ] && BRANCH=$(sed -n 's/^RADIA_BRANCH=//p' /etc/radia.env)
BRANCH="${BRANCH:-main}"
AUTO_UPDATE="${AUTO_UPDATE:-1}"
PORT="${PORT:-8091}"
REPO="https://github.com/LACibermedicina/radia.git"
APP=/opt/radia DATA=/var/lib/radia ENVF=/etc/radia.env SVC=radia

say()  { printf '\n\033[1;36m==> %s\033[0m\n' "$*"; }
warn() { printf '\033[1;33mAVISO: %s\033[0m\n' "$*"; }
die()  { printf '\033[1;31mERRO: %s\033[0m\n' "$*"; exit 1; }

[ "$(id -u)" = 0 ] || die "rode como root (sudo -i)."
command -v apt-get >/dev/null || die "este instalador é para Ubuntu/Debian (apt)."
export DEBIAN_FRONTEND=noninteractive

# ---------- 1. Node.js 22 e git ----------
say "Verificando Node.js e git"
NODE_MAJOR=$(node -v 2>/dev/null | sed 's/^v\([0-9]*\).*/\1/' || echo 0)
if [ "${NODE_MAJOR:-0}" -lt 18 ]; then
  apt-get update -qq
  apt-get install -y -qq ca-certificates curl gnupg git >/dev/null
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash - >/dev/null
  apt-get install -y -qq nodejs >/dev/null
fi
command -v git >/dev/null || apt-get install -y -qq git >/dev/null
echo "Node $(node -v), $(git --version)"
# O serviço roda como usuário 'radia', sem acesso a /root e /home. Um Node instalado lá
# (nvm, por exemplo) é copiado para /opt/radia-node, sem mexer na instalação original.
NODE_BIN=$(readlink -f "$(command -v node)")
case "$NODE_BIN" in
  /root/*|/home/*)
    mkdir -p /opt/radia-node
    install -m 755 "$NODE_BIN" /opt/radia-node/node
    NODE_BIN=/opt/radia-node/node
    echo "Node do nvm copiado para $NODE_BIN (acessível ao serviço)"
    ;;
esac
"$NODE_BIN" -v >/dev/null || die "não consegui executar o Node em $NODE_BIN"

# ---------- 2. Código (clona ou atualiza) ----------
say "Baixando a versão mais recente ($BRANCH)"
if [ -d "$APP/.git" ]; then
  git -C "$APP" fetch --depth 1 origin "$BRANCH"
  git -C "$APP" checkout -q -B "$BRANCH" FETCH_HEAD
  git -C "$APP" reset -q --hard FETCH_HEAD
else
  rm -rf "$APP"
  git clone -q --depth 1 --branch "$BRANCH" "$REPO" "$APP"
fi
echo "Versão: $(git -C "$APP" log -1 --format='%h %s')"
[ -f "$APP/lib/auth.js" ] || die "a branch '$BRANCH' ainda não tem o servidor com login. Use BRANCH=melhorias/seguranca-ia-organizacao ou faça o merge do PR #1."

# ---------- 3. Usuário de sistema e dados ----------
say "Preparando usuário 'radia' e pasta de dados ($DATA)"
id radia >/dev/null 2>&1 || useradd --system --home "$DATA" --shell /usr/sbin/nologin radia
mkdir -p "$DATA" "$APP/vendor"
# migra um banco de uma instalação antiga em /opt/radia/data, se houver
if [ -f "$APP/data/db.json" ] && [ ! -f "$DATA/db.json" ]; then cp -a "$APP/data/." "$DATA/"; fi
chown -R radia:radia "$DATA" "$APP/vendor"
chmod 700 "$DATA"

# ---------- 4. Configuração (/etc/radia.env, preservada entre atualizações) ----------
if [ ! -f "$ENVF" ]; then
  say "Criando $ENVF"
  cat > "$ENVF" <<EOF
PORT=$PORT
HOST=127.0.0.1
RADIA_DATA=$DATA
# Branch do GitHub que esta VPS acompanha (atualização automática)
RADIA_BRANCH=$BRANCH
# Atrás do proxy com HTTPS
RADIA_SECURE_COOKIE=1
RADIA_TRUST_PROXY=1
# IA: as chaves de Gemini e Pollinations são copiadas do APPET (/opt/appet/server/.env)
# automaticamente. Outra origem: RADIA_AI_KEYS_FROM=/caminho/.env  (ou none para desligar).
# Chaves definidas aqui mesmo têm prioridade sobre as copiadas, ex.:
#GEMINI_API_KEY=
#POLLINATIONS_API_KEY=
# Ordem de tentativa dos provedores:
#RADIA_AI_ORDER=gemini,pollinations,claude,openai
# Cadastro aberto (1) ou só o root cria contas (0)
RADIA_OPEN_SIGNUP=1
EOF
  chmod 600 "$ENVF"
fi
if [ -n "${ANTHROPIC_API_KEY:-}" ]; then
  sed -i '/^#\?ANTHROPIC_API_KEY=/d' "$ENVF"; echo "ANTHROPIC_API_KEY=$ANTHROPIC_API_KEY" >> "$ENVF"
fi
# Node usado pelo serviço e pela atualização automática (sempre regravado)
sed -i '/^RADIA_NODE=/d' "$ENVF"; echo "RADIA_NODE=$NODE_BIN" >> "$ENVF"
if [ -n "$BRANCH_GIVEN" ] || ! grep -q '^RADIA_BRANCH=' "$ENVF"; then
  sed -i '/^RADIA_BRANCH=/d' "$ENVF"; echo "RADIA_BRANCH=$BRANCH" >> "$ENVF"
fi
# chaves de IA do APPET (só as de IA; o serviço é reiniciado logo abaixo)
ENVF="$ENVF" RESTART=true bash "$APP/deploy/sync-ai-keys.sh" || warn "não consegui copiar as chaves de IA."
PORT=$(sed -n 's/^PORT=//p' "$ENVF")

# porta ocupada por outro programa?
if ss -ltnp 2>/dev/null | grep -q ":$PORT " && ! ss -ltnp | grep ":$PORT " | grep -q node; then
  die "a porta $PORT já está em uso. Rode de novo com PORT=outra (e apague $ENVF para regravar)."
fi

# ---------- 5. Serviço systemd ----------
say "Instalando o serviço systemd '$SVC'"
cat > /etc/systemd/system/$SVC.service <<EOF
[Unit]
Description=radIA.M3D
After=network-online.target
Wants=network-online.target

[Service]
User=radia
Group=radia
WorkingDirectory=$APP
EnvironmentFile=$ENVF
ExecStart=$NODE_BIN $APP/server.js
Restart=always
RestartSec=3
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=true
PrivateTmp=true
ReadWritePaths=$DATA $APP/vendor

[Install]
WantedBy=multi-user.target
EOF
systemctl daemon-reload
systemctl enable -q $SVC
systemctl restart $SVC

# atualização automática: timer que roda deploy/update.sh a cada 2 minutos
if [ "$AUTO_UPDATE" = 1 ]; then
  say "Ligando a atualização automática (a cada 2 min, branch $BRANCH)"
  cat > /etc/systemd/system/$SVC-update.service <<EOF
[Unit]
Description=radIA.M3D - atualização automática pelo GitHub
After=network-online.target

[Service]
Type=oneshot
ExecStart=/bin/bash $APP/deploy/update.sh
EOF
  cat > /etc/systemd/system/$SVC-update.timer <<EOF
[Unit]
Description=radIA.M3D - verifica atualizações a cada 2 minutos

[Timer]
OnBootSec=1min
OnUnitActiveSec=2min

[Install]
WantedBy=timers.target
EOF
  systemctl daemon-reload
  systemctl enable -q --now $SVC-update.timer
else
  systemctl disable -q --now $SVC-update.timer 2>/dev/null || true
fi

# senha do root: gera uma aleatória na primeira instalação
NEWPASS=""
if [ ! -f "$DATA/root-password.json" ] && ! grep -q '^RADIA_ROOT_PASSWORD=' "$ENVF"; then
  NEWPASS=$("$NODE_BIN" -e "console.log(require('crypto').randomBytes(12).toString('base64url'))")
  ( cd "$APP" && RADIA_DATA="$DATA" "$NODE_BIN" set-root-password.js "$NEWPASS" >/dev/null )
  chown radia:radia "$DATA/root-password.json"
  # mostra já, para não se perder se algum passo seguinte falhar
  printf '\n\033[1;32m>>> Login do root: root / %s   (anote agora; aparece só uma vez)\033[0m\n' "$NEWPASS"
fi

for i in $(seq 1 20); do curl -fs "http://127.0.0.1:$PORT/api/ping" >/dev/null && break; sleep 0.5; done
curl -fs "http://127.0.0.1:$PORT/api/ping" >/dev/null || { journalctl -u $SVC -n 30 --no-pager; die "o app não respondeu na porta $PORT."; }
echo "App respondendo em 127.0.0.1:$PORT"

# ---------- 6. Proxy reverso ----------
detect_proxy() {
  if [ -n "${PROXY:-}" ]; then echo "$PROXY"; return; fi
  if systemctl is-active -q nginx 2>/dev/null; then echo nginx; return; fi
  if systemctl is-active -q caddy 2>/dev/null; then echo caddy; return; fi
  if ss -ltnp 2>/dev/null | grep -E ':(80|443) ' | grep -qE 'docker|traefik'; then echo docker; return; fi
  if ! ss -ltn 2>/dev/null | grep -qE ':(80|443) '; then echo install-nginx; return; fi
  echo unknown
}
P=$(detect_proxy)
say "Proxy reverso: $P"

# DNS aponta para esta VPS?
MYIP=$(curl -fs4 https://api.ipify.org || hostname -I | awk '{print $1}')
DNSIP=$(getent ahostsv4 "$DOMAIN" | awk 'NR==1{print $1}' || true)
DNS_OK=1
if [ "$DNSIP" != "$MYIP" ]; then
  DNS_OK=0
  warn "$DOMAIN aponta para '${DNSIP:-nada}', mas esta VPS é $MYIP. Crie um registro A: $DOMAIN -> $MYIP (sem proxy da Cloudflare até o certificado sair) e rode de novo."
fi

case "$P" in
  install-nginx|nginx)
    if [ "$P" = install-nginx ]; then apt-get install -y -qq nginx >/dev/null; systemctl enable -q --now nginx; fi
    if [ -d /etc/nginx/sites-available ]; then CONF=/etc/nginx/sites-available/$DOMAIN; else CONF=/etc/nginx/conf.d/$DOMAIN.conf; fi
    # Não sobrescreve um arquivo que o certbot já completou com HTTPS: só troca a porta do proxy_pass.
    if [ -f "$CONF" ] && grep -q 'ssl_certificate' "$CONF"; then
      sed -i "s#proxy_pass http://127.0.0.1:[0-9]*;#proxy_pass http://127.0.0.1:$PORT;#" "$CONF"
    else
      cat > "$CONF" <<EOF
# radIA.M3D — gerado por deploy/install-vps.sh
server {
    listen 80;
    listen [::]:80;
    server_name $DOMAIN;

    client_max_body_size 3m;

    location / {
        proxy_pass http://127.0.0.1:$PORT;
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        # sobrescreve (não acrescenta): o app confia no primeiro IP desta lista
        proxy_set_header X-Forwarded-For \$remote_addr;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_read_timeout 90s;
    }
}
EOF
    fi
    [ -d /etc/nginx/sites-enabled ] && ln -sf "$CONF" /etc/nginx/sites-enabled/$DOMAIN
    nginx -t -q && systemctl reload nginx
    if [ "$DNS_OK" = 1 ] && ! grep -q 'ssl_certificate' "$CONF"; then
      say "Emitindo certificado HTTPS (Let's Encrypt)"
      command -v certbot >/dev/null && certbot plugins 2>/dev/null | grep -q nginx || apt-get install -y -qq certbot python3-certbot-nginx >/dev/null
      if [ -n "${EMAIL:-}" ]; then M=(-m "$EMAIL"); else M=(--register-unsafely-without-email); fi
      certbot --nginx -d "$DOMAIN" --non-interactive --agree-tos --redirect "${M[@]}" || warn "o certbot falhou; veja a mensagem acima."
    fi
    ;;
  caddy)
    CF=/etc/caddy/Caddyfile
    if grep -q "^$DOMAIN" "$CF"; then
      sed -i "/^$DOMAIN/,/^}/ s#reverse_proxy 127.0.0.1:[0-9]*#reverse_proxy 127.0.0.1:$PORT#" "$CF"
    else
      printf '\n# radIA.M3D\n%s {\n\treverse_proxy 127.0.0.1:%s {\n\t\theader_up X-Forwarded-For {remote_host}\n\t}\n\trequest_body {\n\t\tmax_size 3MB\n\t}\n}\n' "$DOMAIN" "$PORT" >> "$CF"
    fi
    caddy validate --config "$CF" --adapter caddyfile >/dev/null && systemctl reload caddy
    ;;
  docker|unknown|none)
    warn "não consegui configurar o proxy automaticamente (encontrado: $P)."
    echo "Aponte $DOMAIN para http://127.0.0.1:$PORT no seu proxy (Traefik, Nginx Proxy Manager, etc.)."
    echo "Se o proxy roda em Docker, use o IP do host na rede docker (ex.: http://172.17.0.1:$PORT) e troque HOST=0.0.0.0 em $ENVF, liberando a porta só para a rede interna."
    ;;
esac

# ---------- 7. Conferência final ----------
say "Conferindo"
sleep 1
CODE=$(curl -s -o /dev/null -w '%{http_code}' "https://$DOMAIN/api/ping" || true)
if [ "$CODE" = 200 ]; then echo "OK: https://$DOMAIN está no ar."; else warn "https://$DOMAIN respondeu '$CODE'. Confira DNS e proxy."; fi

echo
echo "---------------------------------------------------------------"
echo " radIA.M3D instalado"
echo "  Endereço:     https://$DOMAIN"
echo "  Código:       $APP  ($BRANCH, $(git -C "$APP" log -1 --format=%h))"
echo "  Dados:        $DATA   (faça backup desta pasta)"
echo "  Configuração: $ENVF   (depois de editar: systemctl restart $SVC)"
echo "  Logs:         journalctl -u $SVC -f"
echo "  IA:           $(curl -fs "http://127.0.0.1:$PORT/api/ai" | sed -e 's/"providers":\[\(.*\)\]/\1/' -e 's/[{}"]//g' -e 's/enabled:true,/ligada: /' -e 's/enabled:false/desligada (sem chaves de Gemini ou Pollinations)/' -e 's/,/ → /g')"
if [ "$AUTO_UPDATE" = 1 ]; then
echo "  Atualização:  automática a cada 2 min com o que entrar em '$BRANCH' (testa antes; se falhar, volta)"
echo "                histórico: journalctl -u $SVC-update -n 50"
else
echo "  Atualizar:    rode este mesmo comando de novo"
fi
if [ -n "$NEWPASS" ]; then
echo
echo "  Login do root:  root / $NEWPASS"
echo "  (anote agora; para trocar: cd $APP && sudo -u radia RADIA_DATA=$DATA $NODE_BIN set-root-password.js NOVA)"
fi
echo "---------------------------------------------------------------"
