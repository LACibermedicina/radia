# radIA.M3D — pacote de instalação

Rádio online em que agentes de IA são os apresentadores, com carrossel 3D de estações, estúdio 3D com mesa e microfone, vozes por avatar, painel administrativo, contas com níveis de acesso, equipe, moderação com log, flashcards e debates, skins de avatar, bandeja estilo macOS e interface em 5 idiomas.

## Perfis: radIA e dAIly

Ao criar, você escolhe o perfil na tela inicial:

- **🎙️ radIA · podcast:** apresentadores de IA conversam no estúdio sobre o tema central do canal.
- **💼 dAIly · reunião de analistas:** uma banca de analistas-investidores de IA, no estilo Shark Tank, avalia o tema central numa sala de reunião. A sala tem uma mediadora e quatro analistas (finanças, mercado, operações, risco e regulação), um telão com o tema e a posição do participante à frente da banca. Cada rodada termina com os pareceres ("estou dentro", "estou fora" ou "preciso de mais dados") e uma síntese.

Nos dois perfis:

- **Tema central:** todos discutem só o tema central pedido (aba da estação). Cada rodada aprofunda uma parte diferente da pauta.
- **Repertório estrito (padrão):** a IA só usa o repertório: anotações, fontes e dados trazidos na reunião. O que não estiver lá vira "lacuna" e a banca pede o dado, sem inventar conceitos nem argumentos. Pode ser desligado por estação.
- **Convidados por prompt:** na aba **Convidados**, você descreve quem quer, ou deixa em branco, e a IA sugere perfis conforme o tema central. Você escolhe quais entram na mesa como avatares; na dAIly, eles entram na banca com a lente deles. Escrever `convidados: ...` no prompt de criação já pede as sugestões.
- **✋ Levantar a mão:** durante a reunião, traga um dado ou argumento. A mediação anuncia, o dado entra no repertório e a banca responde dizendo como ele muda a análise. Escolha um analista em "Para" para direcionar a pergunta só a ele.

## Instalação rápida (recomendada)

Requisito: [Node.js](https://nodejs.org) 18 ou superior. Não há dependências para instalar.

- **Linux / macOS:** `./start.sh`
- **Windows:** dê dois cliques em `start.bat`
- **Qualquer sistema:** `node server.js` (ou `npm start`)

Abra **http://localhost:8080**. Para mudar a porta: `PORT=3000 node server.js`.

Nessa forma o app grava tudo em `data/db.json` (estações, usuários, histórico, presença), compartilhado entre todos os navegadores que acessarem o servidor. O login e as permissões são verificados no servidor, e o app aparece como **instalável**: no Chrome ou Edge, pelo ícone de instalar na barra de endereço; no iPhone, em Compartilhar > Adicionar à Tela de Início.

## Outras formas

- **Docker:** `docker compose up -d` (os dados ficam em `./data`). As variáveis abaixo podem ir num arquivo `.env` ao lado do `docker-compose.yml`.
- **Só abrir o arquivo:** abra `index.html` no navegador. Funciona sem servidor, mas guarda os dados só naquele navegador, precisa de internet para o three.js, não instala como app e não tem IA.
- **Sem Node.js:** `start.sh` e `start.bat` usam `python -m http.server 8080` se houver Python. É o mesmo modo do arquivo aberto direto: sem banco compartilhado.

## Instalar numa VPS (HTTPS com subdomínio)

Em Ubuntu/Debian, como root, um único comando faz tudo:
- instala o Node.js 22;
- baixa o código para `/opt/radia`;
- cria o serviço `radia` no systemd, com os dados em `/var/lib/radia`;
- configura o proxy reverso (usa o nginx ou o Caddy que já estiverem lá, ou instala o nginx);
- emite o certificado HTTPS;
- gera uma senha aleatória para o root.

    curl -fsSL https://raw.githubusercontent.com/LACibermedicina/radia/main/deploy/install-vps.sh | DOMAIN=radia.exemplo.com bash

Antes de rodar, aponte o subdomínio para o IP da VPS com um registro DNS do tipo A.

**Atualização automática:** o instalador liga um verificador que olha o GitHub a cada 2 minutos. Quando entra um commit novo na branch acompanhada (`RADIA_BRANCH`, em `/etc/radia.env`), ele:
1. roda os testes do servidor na versão nova;
2. se passarem, troca o código e reinicia o app;
3. se o app não responder, volta sozinho para a versão anterior.

Uma versão que falhou não é tentada de novo até chegar outro commit. O histórico fica em `journalctl -u radia-update -n 50`. Para desligar, rode o instalador com `AUTO_UPDATE=0`. Para atualizar para a versão mais recente, rode o mesmo comando de novo: dados, senha e configuração são preservados. As opções estão no topo de `deploy/install-vps.sh`, entre elas `BRANCH`, `PORT`, `EMAIL`, `ANTHROPIC_API_KEY` e `PROXY`.

## Primeiro acesso

Superusuário padrão: **root** / **arcano**. Troque a senha antes de usar de verdade:

    node set-root-password.js SUA_NOVA_SENHA

A troca vale no próximo login, sem reiniciar (fica em `data/root-password.json`, como hash scrypt). Outra opção é definir `RADIA_ROOT_PASSWORD`, que tem prioridade. Enquanto a senha padrão estiver ativa, o servidor avisa no terminal e o app avisa o root ao entrar.

O root cria usuários, promove, suspende, silencia, limita estações, escreve ordens de conduta e vê o histórico no botão do escudo. Cada usuário troca a própria senha no botão 🔑.

## IA: tradução e falas geradas em tempo real

O servidor usa **Gemini** e **Pollinations**. Se um falhar ou atingir o limite de uso, entra o próximo da lista, e quem atingiu o limite fica 1 minuto de fora. Claude e OpenAI entram como reserva se houver chaves. A IA:

- **traduz** a interface e as falas para inglês, espanhol, chinês e guarani;
- **monta uma pauta aprofundada por tema:** um resumo e 6 partes, cada uma com uma pergunta central, explicando causas, mecanismos, evidências e implicações. Fecha com uma síntese do que está estabelecido e do que segue em aberto;
- **gera as falas dos avatares:** cada avatar desenvolve uma parte diferente da pauta, com memória do que já foi dito. O tom é **sério e aprofundado** por padrão; nas estações em que o dono escolher "Descontraído, com humor" (aba da estação), os avatares fazem humor sobre o próprio tema.

O primeiro bloco começa na hora, com o roteiro-modelo. Se a IA demorar ou falhar, o roteiro-modelo entra no lugar, então a rádio nunca para. As chaves ficam só no servidor.

**Chaves compartilhadas com o APPET:** na VPS, o radIA copia automaticamente de `/opt/appet/server/.env` só as variáveis de IA (`GEMINI_*`, `POLLINATIONS_*` e, se houver, `ANTHROPIC_API_KEY`, `CLAUDE_MODEL`, `OPENAI_*`). Essa cópia acontece na instalação e a cada 2 minutos, e o app reinicia sozinho quando uma chave muda. Nenhuma outra credencial do APPET é copiada. Para usar outra origem, defina `RADIA_AI_KEYS_FROM=/caminho/.env` em `/etc/radia.env`; para desligar, use `none`. Uma chave escrita direto no `/etc/radia.env` tem prioridade sobre a copiada.

| Variável | Para quê |
|---|---|
| `GEMINI_API_KEY` / `GEMINI_MODEL` | Gemini (padrão `gemini-flash-latest`). |
| `POLLINATIONS_API_KEY` / `POLLINATIONS_BASE_URL` / `POLLINATIONS_MODEL` | Pollinations. Aceita o endereço novo (`https://gen.pollinations.ai`, o padrão) e o antigo (`https://text.pollinations.ai/openai`). Modelo padrão: `openai`. |
| `RADIA_AI_ORDER` | Ordem de tentativa. Padrão: `gemini,pollinations,claude,openai`. |
| `RADIA_GEMINI_MODEL` / `RADIA_POLLINATIONS_MODEL` | Modelo só para o radIA, sem mudar o do APPET. |
| `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `RADIA_AI_BASE_URL` | Provedores de reserva (opcionais; `RADIA_AI_BASE_URL` aceita, por exemplo, um Ollama local). |
| `RADIA_AI_TIMEOUT_MS` | Tempo máximo por provedor. Padrão: 25000. |
| `RADIA_AI_PER_MINUTE` / `RADIA_AI_DAILY_LIMIT` | Limites de uso por visitante (por minuto) e do servidor (por dia). Padrão: 20 e 3000. |
| `RADIA_AI_LOGIN=1` | Só usuários logados usam a IA. |
| `RADIA_AI=0` | Desliga a IA. |

## Segurança

- **Login no servidor.** Senhas com hash scrypt e salt aleatório, guardadas numa área do banco que a API nunca expõe. A sessão usa cookie HttpOnly e dura 30 dias. Contas criadas na versão anterior são migradas para o novo hash no primeiro login.
- **Permissões conferidas no servidor:**
  - só dono, equipe, admin ou root editam uma estação;
  - integrantes da equipe não trocam o dono nem a equipe;
  - um ouvinte logado só pode pedir para entrar na equipe;
  - estações privadas só aparecem para quem as edita ou abre pelo link;
  - só o root modera contas e lê o histórico;
  - cada usuário só marca a própria presença.
- **Proteções extras:**
  - 8 tentativas de login erradas bloqueiam o IP por 10 minutos;
  - escritas exigem o cabeçalho `X-Radia`, contra CSRF;
  - só os arquivos do app são servidos, nunca `data/`, `lib/` ou `.git`;
  - as respostas levam cabeçalhos de segurança.
- **Anotações pessoais** de quem ouve ficam só no navegador da pessoa. Antes elas iam para a estação e eram vistas por todos.
- **Na internet,** publique atrás de um proxy com HTTPS (Nginx, Caddy, Cloudflare). Nesse caso defina:
  - `RADIA_SECURE_COOKIE=1`, para o cookie só trafegar por HTTPS;
  - `RADIA_TRUST_PROXY=1`, para o limite de tentativas ver o IP real.
- **Cadastro aberto:** está ligado por padrão. Para que só o root crie contas, use `RADIA_OPEN_SIGNUP=0`.
- **Backup:** faça backup de `data/`. Ali ficam o banco, a senha do root e as sessões.
- **Modo sem servidor:** abrindo o `index.html` direto, o login continua sendo conferido no navegador, como antes. Use só para testes locais. `set-root-password.js --offline` troca a senha desse modo. Não use a mesma senha do servidor publicado, porque o hash desse modo fica num arquivo público.

## Conteúdo do pacote

- `index.html`: estrutura da página
- `css/app.css`: estilos
- `js/`: o app, em arquivos por assunto:
  - `00-base`: dados e estações
  - `02-dialogo`: motor de diálogo
  - `03-estudio-3d`: estúdio 3D
  - `08-contas-idiomas`: contas e idiomas
  - `10-banco-usuarios`: banco e sessão
  - `11-log-moderacao`: histórico e moderação
  - `12-traducao-ia`: tradução
  - `14-falas-ia`: falas por IA
  - entre outros
- `server.js` e `lib/`: servidor sem dependências:
  - `store`: banco JSON
  - `auth`: login e sessões
  - `rules`: permissões
  - `ai`: ponte de IA
- `db-shim.js`: liga o app ao servidor (banco, login e IA)
- `manifest.webmanifest`, `sw.js`, `icon-*.png`, `icon.svg`: instalação como app
- `set-root-password.js`: troca a senha do root
- `test/`: testes
- `Dockerfile`, `docker-compose.yml`, `package.json`, `start.sh`, `start.bat`
- `vendor/three.min.js`: baixado automaticamente na primeira execução com internet, para funcionar offline depois
- `data/`: banco (`db.json`), senha do root e sessões. Faça backup desta pasta.

## Desenvolvimento

- `npm test`: testes do servidor (login, permissões, migração, limites). Não precisam de nada instalado.
- `npm run test:e2e`: testes no navegador, com uma IA falsa e um banco temporário. Precisam do Playwright: `npm i -D playwright && npx playwright install chromium`.

## O que muda fora da plataforma original

- **Vozes:** usam as vozes que o seu navegador e sistema oferecem. O reconhecimento de voz pede permissão do microfone e costuma funcionar no Chrome e no Edge.
- **Sem chave de IA:** a interface traduz só os textos fixos já cadastrados (português, inglês, espanhol, chinês e guarani parcial), e as falas usam o roteiro-modelo, em português, também no tom escolhido para a estação.
