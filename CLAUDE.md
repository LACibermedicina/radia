# radIA.M3D — instruções para o Claude

## Fluxo de publicação (decisão do dono do projeto)
- **Publique direto na `main`.** Não abra PR nem crie branch para os pedidos do dia a dia.
- A `main` vai para produção sozinha: a VPS (https://radia.m3d.pro) verifica a `main` a cada 2 minutos e se atualiza via `deploy/update.sh`, com testes antes e volta automática para a versão anterior se o app não subir.
- Por isso, antes de cada push:
  1. `npm test` precisa passar (testes do servidor, sem dependências).
  2. Se mexeu na interface (`js/`, `css/`, `index.html`), rode também `npm run test:e2e` (precisa de Playwright) ou, no mínimo, carregue a página num navegador headless e confira que não há erros de JavaScript.
  3. Mudanças grandes, arriscadas ou difíceis de desfazer (formato do banco em `data/`, autenticação, apagar dados): avise o usuário e confirme antes de publicar.
- Commits pequenos, com mensagem em português explicando o porquê.
- Se adicionar arquivos em `js/`, inclua o `<script>` em `index.html` (a ordem importa) e o nome na lista `JS` de `sw.js`, trocando a versão `V` do cache.

## Estrutura
- `index.html` + `css/app.css` + `js/NN-assunto.js`: o app. Scripts clássicos que compartilham o escopo global, carregados em ordem.
- `server.js` + `lib/`: servidor sem dependências. `store.js` (banco JSON), `auth.js` (login, scrypt, sessões), `rules.js` (permissões por coleção), `ai.js` (ponte de IA).
- `db-shim.js`: imita `window.claude.use('db' | 'sample')` da plataforma original e acrescenta `DB.auth`. O app usa login no servidor quando `SRV()` é verdadeiro; sem servidor, usa o login local antigo (não remova esse caminho).
- `deploy/install-vps.sh` (instalação), `deploy/update.sh` (atualização automática) e `deploy/sync-ai-keys.sh` (copia só as chaves de IA do APPET, em `/opt/appet/server/.env`).
- IA: `lib/ai.js` tenta Gemini → Pollinations → Claude → OpenAI (`RADIA_AI_ORDER`). As falas ficam em `js/14-falas-ia.js`. O tom padrão é sério e aprofundado (`ch.tom !== "leve"`); mantenha esse padrão.
- Perfis: `ch.kind` é `"radia"` (podcast) ou `"daily"` (reunião de analistas-investidores). Está em `js/15-perfis-daily.js`: seletor da home, `mkDaily`, cenário `buildDaily`, roteiro `segDaily` e textos de tela em `stageKind`. Convidados sugeridos pela IA, mão levantada e respostas às perguntas ficam em `js/16-convidados-mao.js` (`replyLines`; a linha `k: "wait"` segura a fila até a IA responder).
- Tema central (`ch.central`) e repertório estrito (`ch.strict !== false`, padrão) valem nos dois perfis: a IA não pode trazer conceitos ou argumentos de fora do repertório.
- Toda permissão nova precisa ser conferida em `lib/rules.js`, nunca só no navegador, e ganhar teste em `test/server.test.js`.

## Idioma
Interface, mensagens, comentários e commits em português do Brasil. Textos novos da interface entram também no dicionário `DICT` em `js/08-contas-idiomas.js`.
