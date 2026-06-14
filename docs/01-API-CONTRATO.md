# API `/api/v1` — Contrato

> API REST JSON em PHP, hospedada no mesmo servidor do site, em `D:\apoiadores\api\v1\`.
> Autenticação por **token JWT HS256**. Reaproveita o MySQL `gestao_eleitoral`.

## Base e roteamento

O `.htaccess` do site tem `RewriteEngine Off` → a API é **baseada em arquivos** (sem rewrite).
As rotas correspondem a caminhos físicos:

```
/api/v1/auth/login.php      → POST  login
/api/v1/me.php              → GET   dados do usuário do token
/api/v1/liderados.php       → GET/POST/PUT  (Fase 1)
/api/v1/liderados/sync.php  → POST  lote offline (Fase 2)
/api/v1/atividades.php      → GET/POST multipart (Fase 3)
/api/v1/resultados.php      → GET   metas (Fase 3)
/api/v1/situacao.php        → GET/POST + comprovante (Fase 3)
/api/v1/mensagens.php       → GET/POST + /nao-lidas + /{id}/lida (Fase 4)
/api/v1/tse/consulta.php    → GET   Infosimples (Fase 1)
/api/v1/locais-votacao.php  → GET   lookup por CEP (Fase 1)
```

## Modos de operação (`_lib/config.php`)

- **`prod`** — usa MySQL de produção via `includes/db.php` (PDO `$pdo`). Selecionado
  automaticamente quando a extensão `pdo_mysql` existe.
- **`dev`** — usa repositório de usuários em `_lib/dev_users.json` (mesma interface).
  Selecionado quando não há `pdo_mysql`.
- Forçar com a env var `APOIADORES_API_MODE=dev|prod`.

> No PHP local desta máquina **não há `pdo_sqlite`/`pdo_mysql`** nem MySQL — por isso o
> modo dev usa JSON, o que permite testar login + token ponta a ponta sem banco.

## Segredo do token

`API_JWT_SECRET` vem da env var `APOIADORES_JWT_SECRET` (em produção, valor longo e
aleatório). Há um default **apenas para dev**. TTL do token: **7 dias**. Emissor: `apoiadores-api`.

## Biblioteca interna (`_lib/`)

| Arquivo | Função |
|---|---|
| `config.php` | Define `API_MODE`, `API_JWT_SECRET`, `API_TOKEN_TTL`, `API_JWT_ISS` |
| `response.php` | `send_cors_headers()`, `json_response()`, `json_error()`, `read_json_body()`, `require_method()` |
| `jwt.php` | `jwt_encode($claims,$secret)`, `jwt_decode($token,$secret)` (HS256, sem libs) |
| `auth.php` | `bearer_token()`, `require_auth()` → valida o Bearer e devolve os claims (ou 401) |
| `users.php` | `find_user_by_email()`, `find_user_by_id()`, `user_public()` (dev=JSON, prod=MySQL) |

`user_public()` expõe ao app: `id, nome, email, tipo, status, telefone, municipio, uf`
(nunca a `senha`).

## Contratos dos endpoints (Fase 0)

### `POST /api/v1/auth/login.php`
**Body:** `{ "email": string, "senha": string }`
**200:**
```json
{ "success": true, "token": "<jwt>", "expires_in": 604800, "user": { "id": 1, "nome": "...", "email": "...", "tipo": "lider", ... } }
```
**401:** `{ "success": false, "error": "Credenciais inválidas." }`
Regras: valida `password_verify(senha, user.senha)`; recusa `status != 'ativo'`. Claims do
token: `sub` (id do usuário), `tipo`, `iss`, `iat`, `exp`.

### `GET /api/v1/me.php`
**Header:** `Authorization: Bearer <jwt>`
**200:** `{ "success": true, "user": { ... } }`
**401:** `{ "success": false, "error": "Token ausente ou inválido." }`
Regras: decodifica o token, busca `find_user_by_id(sub)`. O `lider_id` para todas as
rotas seguintes **vem de `sub`**, nunca do payload.

## Contratos dos endpoints (Fase 1)

Implementado em `api/v1/liderados.php` + `_lib/liderados.php` + `_lib/dev_liderados.json`
(dev). Todas as rotas exigem `Authorization: Bearer <jwt>` e escopam por `lider_id` = `sub`.

### `GET /api/v1/liderados.php`
Lista os liderados do líder. Filtro opcional `?q=` (nome/whatsapp/cpf).
**200:** `{ "success": true, "liderados": [ {Liderado sem assinatura} ], "total": N }`

### `GET /api/v1/liderados.php?id=123`
Um liderado (inclui `assinatura`). **404** se não pertence ao líder.

### `POST /api/v1/liderados.php`
Cria. **Body** (campos do liderado): `nome`*, `whatsapp`*, `lgpd_consent`* (true), `cpf`,
`data_nascimento` (AAAA-MM-DD), `titulo_eleitoral`, `cep`, `municipio`, `uf`, `zona`, `secao`,
`local_votacao`, `endereco`, `situacao_eleitoral` (`nao_informado|apto|inapto|pendente_validacao`),
`biometria` (`Sim|Não`), `assinatura` (base64).
**201:** `{ "success": true, "liderado": {...} }` ·
**422** se faltar nome/whatsapp/consentimento · **409** se CPF duplicado (prod).

### `PUT /api/v1/liderados.php?id=123`
Atualiza (parcial — só os campos enviados). **200** com o registro · **404** se não existe.

**Tipo `Liderado`** (resposta): `id, nome, whatsapp, cpf, data_nascimento, pai, mae,
titulo_eleitoral, biometria, municipio, zona, secao, local_votacao, situacao_eleitoral, uf,
cep, endereco, lgpd_consent (bool), created_at` (+ `assinatura` no GET por id).

> CEP: o **app** consulta o ViaCEP diretamente (`src/lib/cep.ts`) para preencher
> município/UF/endereço — não passa pela nossa API.

## Sincronização offline (Fase 2)

O app é **local-first**: cadastros/edições são gravados em SQLite (mobile) / localStorage
(web) e enviados depois. A sincronização **reusa os endpoints existentes** — para cada
registro pendente o cliente chama `POST /liderados.php` (op `create`) ou
`PUT /liderados.php?id=` (op `update`), e em seguida faz um `GET /liderados.php` para baixar
o servidor. Não há (ainda) endpoint de lote dedicado; um `POST /liderados/sync.php` pode ser
adicionado depois para eficiência, mas não é necessário para o volume atual.

- Erros **transitórios** (sem rede / 5xx) mantêm o registro `pending` para nova tentativa.
- Erros **permanentes** (400/409/422) marcam o registro como `error` (precisam de correção).
- `lider_id` continua vindo do token em toda chamada.

## Contratos dos endpoints (Fase 3)

Todas exigem `Authorization: Bearer <jwt>` e escopam por `lider_id` = `sub`.

### `GET /api/v1/resultados.php`
Contagem de liderados do líder + meta do município.
**200:** `{ "success": true, "resultados": { "hoje": N, "semana": N, "total": N, "municipio": "...|null", "meta_municipio": N|null } }`
`hoje` = cadastrados hoje · `semana` = semana ISO atual · `meta_municipio` = `metas.quantidade` do município (prod; `null` em dev).

### `GET /api/v1/atividades.php`
Lista as atividades de campo do líder.
**200:** `{ "success": true, "atividades": [ { "id", "latitude", "longitude", "data_hora_registro", "descricao", "foto_url", "created_at" } ] }`

### `POST /api/v1/atividades.php`
Cria uma atividade. **Body JSON:** `foto_base64`* (com ou sem prefixo `data:image/...;base64,`),
`latitude`, `longitude` (numéricos ou null), `data_hora_registro` (`YYYY-MM-DD HH:MM:SS`,
default = agora), `descricao`. A foto é decodificada e **salva como arquivo** em
`uploads/atividades/` (prod e dev); `foto_url` aponta para ela.
**201:** `{ "success": true, "atividade": {...} }` · **422** se faltar foto / coordenadas inválidas
/ foto > 6MB / formato não suportado (jpg, png, webp).

> Sync de atividades é **push-only** (cria no servidor; não há pull com download de imagem).
> O app envia a foto em base64 dentro do JSON — compatível com a fila offline (SQLite).
> Implementado em `_lib/atividades.php` + `atividades.php` + `_lib/dev_atividades.json`.

## Contratos dos endpoints (Fase 4)

Implementado em `_lib/mensagens.php` + `mensagens.php` + `_lib/dev_mensagens.json`. Exigem
`Authorization: Bearer <jwt>`; o `userId` (caixa de entrada) vem de `sub`.

### `GET /api/v1/mensagens.php`
Caixa de entrada do líder (mensagens com `destinatario_id` = líder, ou broadcast global), mais recentes primeiro.
**200:** `{ "success": true, "mensagens": [ { "id", "remetente_id", "remetente_nome", "mensagem", "tipo", "lida"(bool), "data_envio" } ] }`

### `GET /api/v1/mensagens.php?count=1`
**200:** `{ "success": true, "nao_lidas": N }` (para o badge).

### `POST /api/v1/mensagens.php` — marcar como lida
**Body:** `{ "id": <msgId>, "lida": true }` → **200** `{ "success": true|false }` (só marca mensagens do próprio líder).

### `POST /api/v1/mensagens.php` — responder
**Body:** `{ "responder_a": <msgId>, "mensagem": "..." }`. O servidor deriva o destinatário do
**remetente** da mensagem original (que precisa ter sido endereçada ao líder).
**201:** `{ "success": true, "mensagem": {...} }` · **404** se a mensagem original não existe · **422** se faltar texto.

> Mensagens são **online** (não entram na fila offline). Admin envia pelo site (`salvar_mensagem.php`).

## QR de captação (Fase 4)

Recurso **client-side**: o app gera o QR Code (e link compartilhável) apontando para a ficha
pública de captação vinculada ao líder: `${CAPTACAO_BASE_URL}?lider=<id>`. `CAPTACAO_BASE_URL`
vem de `extra.captacaoBaseUrl` no `app.json` (default placeholder — **ajustar ao domínio real**).
A página pública de captação no site (ex.: `cadastro_liderado.php?lider=<id>`) precisa aceitar
esse parâmetro para pré-vincular o líder.

## Locais de votação (sugestão por CEP)

### `GET /api/v1/locais-votacao.php?cep=&municipio=&bairro=`
Sugere até **5** locais de votação (com **zona/seção**) para o cadastro do liderado, reproduzindo
a lógica do site: tenta `por_cep[cep]`, senão `por_bairro["MUNICIPIO|BAIRRO"]`, senão
`por_municipio[MUNICIPIO]` (município/bairro normalizados: sem acento, maiúsculo). Fonte:
`assets/data/locais_votacao_rj_lookup.json` (já existe no servidor). Requer Bearer token.
**200:** `{ "success": true, "locais": [ { "local", "zona", "secao", "secoes", "bairro", "endereco", "municipio", "uf" } ] }`

> No app: ao digitar o CEP, o ViaCEP preenche o endereço e este endpoint sugere os locais; o líder
> **toca** no correto, preenchendo zona/seção (não se pergunta esses dados ao liderado). Online —
> offline o líder digita zona/seção manualmente.

> **Mudança no cadastro de liderado:** o campo **situação eleitoral foi removido** do app (form e
> lista). A coluna `situacao_eleitoral` permanece no banco com default `nao_informado` (sem coleta).

## Princípios de segurança (obrigatórios)

1. `lider_id` sempre derivado do token (`sub`), nunca do corpo da requisição.
2. Nenhum segredo no repositório — ver [`02-SEGURANCA.md`](02-SEGURANCA.md).
3. Toda rota protegida valida o Bearer token antes de qualquer query.
