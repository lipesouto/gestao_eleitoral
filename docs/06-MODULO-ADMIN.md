# Módulo Admin — Avaliação e Plano

> Avaliação para trazer o **admin** ao app (antes era só web). Decisão: o app cobre a fatia
> **"de bolso"** (uso em campo) das 4 áreas priorizadas; o **web continua** com o trabalho
> pesado (mapas com muitos pontos, relatórios CSV/PDF, config de credenciais WhatsApp, gráficos
> pesados, OCR). Uso confirmado: **campo (celular) + escritório (web)**.

## Como o admin é identificado (já temos a base)

- No site: `usuarios.tipo` = `admin` | `lider` | `teste` (`teste` = só leitura). `requireAdmin()`
  em `includes/auth.php`.
- No app: o **token JWT já carrega `tipo`** e o login já retorna `user.tipo`. Então:
  - **Navegação por papel**: admin enxerga uma área **"Gestão"**; líder segue com a UI atual.
  - **Endpoints admin validam o papel no servidor** (claim `tipo`), nunca confiando no cliente.
  - `tipo='teste'` → escritas bloqueadas (403); leitura liberada.
- Novo helper `_lib/auth.php`: `require_admin()` = `require_auth()` + checa `tipo` (`admin`/`teste`),
  e `require_admin_write()` = bloqueia `teste` em operações de escrita.

## App vs Web (o que entra no app)

| Capacidade | App | Web |
|---|---|---|
| Dashboard global (totais, ranking, cadastros do dia) | ✅ enxuto | ✅ completo |
| Metas por município (ver/criar/editar) | ✅ | ✅ |
| Mensagens/broadcast aos líderes | ✅ | ✅ |
| Gestão de usuários/líderes (criar/editar/bloquear) | ✅ forms | ✅ |
| Supervisão de líder (stats, atividades/fotos/GPS, reuniões, combustível) | ✅ | ✅ |
| Liderados de qualquer líder (ver/buscar/editar/atribuir/excluir) | ✅ | ✅ |
| Validar situação eleitoral (1 a 1) | ✅ | ✅ |
| Mapa de liderados / de líderes (pontos por CEP) | ✅ WebView+Leaflet | ✅ |
| Relatórios/Exportação CSV/PDF | — | ✅ |
| Config credenciais WhatsApp / cron | — | ✅ |
| Gráficos pesados (Chart.js), OCR de título | — | ✅ |

## Endpoints admin (sob `/api/v1/admin/*`, exigem `tipo=admin`)

**Dashboard/Metas**
- `GET /admin/dashboard.php` → totais globais, top 5 líderes, resumo de metas.
- `GET /admin/metas.php` → lista metas com progresso (`municipio`, `quantidade`, `count`, `%`).
- `POST/PUT/DELETE /admin/metas.php` → CRUD de metas.

**Usuários/Líderes**
- `GET /admin/usuarios.php` (lista + filtros por tipo/busca) · `GET ?id=` (detalhe).
- `POST /admin/usuarios.php` (criar) · `PUT ?id=` (editar: nome, email, senha, tipo, status, dados eleitorais).
- `GET /admin/lider.php?id=` → supervisão: stats (hoje/semana/total), reuniões, combustível (com km), atividades (fotos/GPS).
- `POST /admin/combustivel.php` → registrar ajuda de combustível.

**Comunicação**
- `POST /admin/mensagens.php` → broadcast (todos) ou líderes específicos (reusa lógica de `salvar_mensagem.php`).

**Liderados/Situação eleitoral**
- `GET /admin/liderados.php` (todos os liderados + filtros: busca, líder, município, situação; paginado).
- `PUT /admin/liderados.php?id=` (editar qualquer um, incl. **reatribuir `lider_id`**) · `DELETE ?id=`.
- `GET /admin/situacao.php` → líderes + situação eleitoral + filtros + contagens-resumo.
- `PUT /admin/situacao.php?id=` → validar/atualizar (grava em `historico_situacao_eleitoral`).

## Telas do app (área "Gestão", só admin)

- **Hub Gestão** (cards para as 4 áreas) — acessível do dashboard quando `tipo=admin`.
- **Dashboard admin** — totais + ranking + metas (progresso).
- **Metas** — lista + criar/editar.
- **Usuários/Líderes** — lista + criar/editar; **detalhe do líder** (stats, galeria de atividades, reuniões, combustível + registrar).
- **Mensagens (admin)** — compor broadcast / escolher líderes + enviar.
- **Liderados (admin)** — lista global + busca/filtros + editar/reatribuir/excluir.
- **Situação eleitoral** — lista + filtros + validar (1 a 1).

> Navegação: proposta = **hub a partir do dashboard** (menor risco que reconfigurar as abas por
> papel). Alternativa: uma aba "Gestão" só para admin. A decidir.

## Roadmap por fases

- **Fase A0 — Fundação admin:** `require_admin()` no servidor; navegação por papel + **Hub Gestão**;
  **Dashboard admin** (somente leitura). *Entregável: admin entra e vê o panorama global.*
- **Fase A1 — Metas + Broadcast:** CRUD de metas + envio de mensagens (broadcast/dirigido).
- **Fase A2 — Líderes/Usuários + Supervisão:** CRUD de usuários + tela de supervisão do líder
  (atividades, reuniões, combustível).
- **Fase A3 — Liderados-admin + Situação eleitoral:** gestão global de liderados (editar/atribuir/
  excluir) + validação de situação eleitoral.

Esforço por fase ~ comparável a uma fase do lado líder. As áreas são independentes; dá para
reordenar conforme a urgência.

## Segurança

- Todo endpoint `/admin/*` valida `tipo=admin` pelo token (server-side).
- `tipo=teste` → leitura ok, escrita 403.
- Operações sensíveis (excluir liderado, reatribuir líder, criar admin) só com `tipo=admin`.
- Mantém o princípio: IDs e escopo vêm do token, não do payload.

## Progresso

### Fase A0 — Fundação ✅ (2026-06-14)
- Backend: `_lib/auth.php` ganhou `require_admin()` + `require_admin_write()`; `admin/dashboard.php`
  (totais, hoje/semana, top 5 líderes, resumo de metas). Usuário admin de teste no `dev_users.json`
  (**admin@teste.com / teste123**, tipo admin).
- Testado por curl: admin → 200 (dados), líder → **403**, sem token → 401.
- App: `src/lib/admin.ts` (`getAdminDashboard`, `isAdminTipo`); acesso **"Gestão (admin)"** no
  dashboard (só admin); telas `admin/_layout.tsx` (guarda de papel), `admin/index.tsx` (hub) e
  `admin/dashboard.tsx`. `tsc` limpo + `expo export` OK.
- **Deploy:** subir para prod `api/v1/_lib/auth.php` (atualizado) + `api/v1/admin/dashboard.php`
  (novo). Já estão na pasta `D:\apoiadores\deploy\api\v1`. App precisa de rebuild para a área admin.
### Fase A1 — Metas + Broadcast ✅ (2026-06-14)
- Backend: `_lib/metas.php` + `admin/metas.php` (GET lista+progresso, POST upsert por município, DELETE);
  `_lib/dev_metas.json`. Broadcast: `mensagens_lideres()`/`mensagens_admin_send()` em `_lib/mensagens.php`
  + `admin/mensagens.php` (GET lista de líderes; POST envia broadcast/dirigido). `require_admin_write()`
  bloqueia `teste` nas escritas.
- Testado por curl: metas POST/upsert/DELETE + progresso; broadcast (todos/específico) entregue ao
  líder (não-lidas subiu); admin→ok, líder→**403**, vazio→422.
- App: `src/lib/admin.ts` (`listMetas`/`upsertMeta`/`deleteMeta`, `listLideresParaMensagem`/`enviarBroadcast`);
  telas `admin/metas.tsx` (lista com barra de progresso, adicionar/editar/excluir) e `admin/mensagens.tsx`
  (broadcast: todos vs escolher líderes + mensagem). Hub com Metas e Mensagens ativos. `tsc` + `expo export` OK.
- **Deploy:** subir `api/v1/_lib/metas.php` (novo), `api/v1/_lib/mensagens.php` (atualizado),
  `api/v1/admin/metas.php` e `api/v1/admin/mensagens.php` (novos). Já na pasta `deploy`.

### Fase A2 — Líderes/Usuários + supervisão ✅ (2026-06-14)
- Backend: `users.php` ganhou `usuarios_list/create/update` (+ `_dev_users_save`); `admin/usuarios.php`
  (GET lista/detalhe, POST criar, PUT editar; senha opcional na edição; email duplicado → 409).
  Supervisão: `_lib/supervisao.php` (reuniões, combustível com km rodados) + `admin/lider.php`
  (stats + reuniões + combustível + atividades de um líder) + `admin/combustivel.php` (registrar ajuda)
  + `dev_reunioes.json`/`dev_combustivel.json`.
- Testado por curl: usuários (lista/criar/editar/bloquear, 409 duplicado, líder→403); supervisão
  (stats, atividades, km rodados calculado).
- App: `src/lib/admin.ts` (usuários + supervisão); telas `admin/usuarios.tsx` (lista + filtro por tipo +
  busca + "Supervisionar"), `admin/usuario-form.tsx` (criar/editar: tipo, bloqueio, senha opcional),
  `admin/lider.tsx` (stats, galeria de atividades, reuniões, combustível + registrar). `tsc` + export OK.
- **Deploy:** `_lib/users.php` (atualizado), `_lib/supervisao.php` (novo), `admin/usuarios.php`,
  `admin/lider.php`, `admin/combustivel.php` (novos). Já na pasta `deploy`.

### Fase A3 — Liderados-admin + Situação eleitoral ✅ (2026-06-14)
- Backend: funções admin em `_lib/liderados.php` (`liderados_admin_list/find/update/delete`, com
  `lider_nome` e **reatribuição de `lider_id`**) + `admin/liderados.php` (GET lista/detalhe, PUT, DELETE).
  Situação: `_lib/situacao.php` (lista líderes + resumo por situação; validar) + `admin/situacao.php`
  (GET filtros+resumo, PUT validar/atualizar). Grava validador + data ao validar.
- Testado por curl: reatribuir liderado a outro líder, excluir; situação (validar=apto, resumo, filtro);
  admin→ok, líder→403.
- App: `src/lib/admin.ts` (liderados-admin + situação); telas `admin/liderados.tsx` (lista global + busca),
  `admin/liderado-edit.tsx` (editar campos + **reatribuir líder** + excluir com confirmação),
  `admin/situacao.tsx` (resumo + filtros + validar 1 a 1). `tsc` + export OK.
- **Deploy:** `_lib/liderados.php` (atualizado), `_lib/situacao.php` (novo), `admin/liderados.php`,
  `admin/situacao.php` (novos). Já na pasta `deploy`.

## ✅ Módulo admin COMPLETO (A0–A4 não há A4; A0–A3)

Todas as 4 áreas do "admin de bolso" estão no app. **Deploy do backend admin** (tudo em
`D:\apoiadores\deploy\api\v1`, subir junto + rebuild do app):
- `_lib/`: `auth.php` (atualizado), `users.php` (atualizado), `liderados.php` (atualizado),
  `mensagens.php` (atualizado), `metas.php`, `supervisao.php`, `situacao.php` (novos)
- `admin/`: `dashboard.php`, `metas.php`, `mensagens.php`, `usuarios.php`, `lider.php`,
  `combustivel.php`, `liderados.php`, `situacao.php`

Itens que permanecem no **web**: relatórios CSV/PDF, config WhatsApp, gráficos pesados, OCR.
Possíveis follow-ups: histórico de situação eleitoral (auditoria), paginação nas listas grandes,
upload de comprovante de situação eleitoral.

### Fase A4 — Mapas (liderados e líderes) ✅ (2026-06-23)
- Porta 1:1 das telas `mapa_liderados.php` / `mapa.php` do site para o app, via **WebView + Leaflet**
  (sem Google Maps/chave/billing): mesmas tiles CartoDB dark, marcadores (lima p/ liderado, pin
  vermelho p/ líder) e popups equivalentes.
- Backend (novos): `_lib/mapa.php` (`mapa_resolver_coords` — resolve lat/lng pela base RJ
  `assets/data/locais_votacao_rj_lookup.json`, por_cep→por_bairro→por_municipio) +
  `admin/mapa-liderados.php` e `admin/mapa-lideres.php` (GET, `require_admin()`). O que a base não
  resolve volta `lat/lng=null` e o cliente geocodifica por CEP na AwesomeAPI (cache em sessionStorage),
  igual ao site. Testado em modo dev: admin→200 (pontos), líder→**403**, sem token→**401**.
- App: `getMapaLiderados`/`getMapaLideres` + tipos em `src/lib/admin.ts`; componente
  `src/components/leaflet-map.tsx` (+ stub `.web.tsx`); telas `admin/mapa-liderados.tsx` e
  `admin/mapa-lideres.tsx`; dois cards no hub. `tsc` limpo + `expo export --platform web` OK.
- **Dependência nova:** `react-native-webview` (config plugin) → **exige rebuild dev/preview** no EAS.
- **Deploy:** subir `api/v1/_lib/mapa.php`, `api/v1/admin/mapa-liderados.php`,
  `api/v1/admin/mapa-lideres.php` (a base RJ já está em prod, usada pelo `locais-votacao.php`).
