# Progresso do Projeto — Rastreador

> **Documento vivo.** Atualizado a cada passo concluído. Se a sessão cair, comece a leitura
> por aqui: ele aponta o estado exato e o próximo passo. Plano completo em
> [`00-VISAO-E-PLANO.md`](00-VISAO-E-PLANO.md).

- **Última atualização:** 2026-06-23
- **Fase atual:** Fases 0–4 ✅ · **Fase 5 (publicação) preparada** (falta ação manual: contas, arte, builds)
- **Sessão de origem:** `85dbc58a-3f8f-47fd-a3bc-a191980b8677`
- **Retomar sessão antiga (terminal):** `claude --resume 85dbc58a-3f8f-47fd-a3bc-a191980b8677`

## Caminhos importantes

| O quê | Onde |
|---|---|
| App React Native (Expo) | `D:\apoiadores_app` |
| API nova | `D:\apoiadores\api\v1\` |
| Lib interna da API | `D:\apoiadores\api\v1\_lib\` |
| Site PHP existente (referência) | `D:\apoiadores` |
| Schema do banco | `D:\apoiadores\db.sql` |

## Ambiente (confirmado nesta máquina)

- Node 22 · npm 11 · PHP 8.4 · **sem MySQL local**
- PHP **sem `pdo_sqlite`/`pdo_mysql`** → API roda em **modo dev (JSON)** localmente.
- Usuário de teste para dev: **`lider@teste.com` / `teste123`** (em `_lib/dev_users.json`).

## Checklist da Fase 0

- [x] Análise do site PHP e definição do plano
- [x] Decisões de escopo/backend/plataformas registradas (ver plano)
- [x] API: `_lib/config.php`, `_lib/response.php`, `_lib/jwt.php`, `_lib/users.php`, `_lib/auth.php`
- [x] Documentação do projeto criada (`docs/`) + `CLAUDE.md`
- [x] Scaffold Expo movido para `D:\apoiadores_app` (renomeado; bundle ids definidos)
- [x] Libs do app instaladas (secure-store, location, camera, image-picker, query, zustand, rhf, zod, axios, @hookform/resolvers)
- [x] `_lib/dev_users.json` criado (usuário de teste)
- [x] `api/v1/auth/login.php` + `api/v1/me.php`
- [x] Tela de Login no app (ponta a ponta: app → API → token em secure-store, com gate de sessão)
- [x] Teste manual da API: login com `teste123` retorna token; `/me` valida; senha errada/sem token → 401
- [x] `tsc --noEmit` limpo (exit 0)

## Checklist da Fase 1 (CRUD de liderados)

- [x] API `_lib/liderados.php` (dev JSON + prod MySQL) + `_lib/dev_liderados.json`
- [x] API `liderados.php` — GET lista (`?q=`), GET um (`?id=`), POST, PUT; `lider_id` do token
- [x] Testes curl: criar (201), ler, atualizar, buscar, 404/401/422; CPF duplicado → 409 (prod)
- [x] App `src/lib/liderados.ts` (tipos + funções) e `src/lib/cep.ts` (ViaCEP)
- [x] App aba **Liderados** (`(tabs)/liderados.tsx`): busca, pull-to-refresh, estado vazio, FAB
- [x] App formulário (`liderado-form.tsx`): criar/editar, CEP→município/UF/endereço, situação
      eleitoral, consentimento LGPD; usa React Query (mutations + invalidation)
- [x] `tsc --noEmit` limpo + `expo export` Android OK (bundle gera sem erro)
- [x] **Local de votação por CEP** (feito depois): endpoint `locais-votacao.php` + sugestões no
      formulário (preenche zona/seção); **situação eleitoral removida** do cadastro/lista
- [ ] **Deferido p/ Fase 1b:** captura de assinatura (react-native-signature-canvas + webview),
      consulta TSE (Infosimples)

## Checklist da Fase 2 (offline)

- [x] `expo-sqlite` + `expo-network` instalados
- [x] `src/lib/db.ts` — SQLite (tabela `liderados` com coluna JSON)
- [x] `src/lib/liderados-local.ts` — repositório **local-first** (SQLite no mobile,
      localStorage na web) com metadados de sync (`sync_status`, `op`, `server_id`)
- [x] `src/lib/sync.ts` — conectividade (`expo-network`) + push de pendências + pull do servidor
- [x] `src/hooks/use-sync.ts` — `useOnlineStatus()` e `useAutoSync()` (sincroniza ao reconectar)
- [x] Lista religada (local-first): banner online/offline + nº pendentes + "Sincronizar"; badges
      Pendente/Erro por item; navegação por `local_id`
- [x] Formulário grava local (funciona offline) e dispara sync; criar/editar por `local_id`
- [x] `tsc --noEmit` limpo + `expo export` Android OK
- [ ] **Pendente (usuário):** validar no dispositivo o fluxo offline (ver "Teste de offline" abaixo)

## Checklist da Fase 3 (campo + resultados)

- [x] API `_lib/atividades.php` + `atividades.php` (GET lista, POST com `foto_base64`→arquivo em
      `uploads/atividades/`, lat/long, descrição) + `_lib/dev_atividades.json`
- [x] API `resultados.php` — `hoje`/`semana`(ISO)/`total` + `meta_municipio`
- [x] Testes curl: resultados (hoje/semana/total corretos), atividade criar (201, imagem salva),
      422 sem foto, 401 sem token
- [x] App `src/lib/atividades.ts` + `src/lib/resultados.ts`; permissões câmera/localização no `app.json`
- [x] App `src/lib/atividades-local.ts` (store offline, push-only) + tabela `atividades` no SQLite
- [x] `src/lib/sync.ts` estendido: também envia atividades pendentes (foto em base64)
- [x] Tela **Nova atividade** (`atividade-nova.tsx`): foto (`expo-image-picker`) + GPS (`expo-location`),
      grava offline e sincroniza
- [x] Tela **Atividades** (`atividades.tsx`): lista local-first com miniatura, GPS, hora e selo de envio
- [x] Home virou **dashboard**: cards Hoje/Semana/Total + ações
- [x] `tsc --noEmit` limpo + `expo export` Android OK
- [ ] **Deferido p/ Fase 3b:** situação eleitoral própria + comprovante
- [ ] **Pendente (usuário):** validar no dispositivo câmera/GPS + envio (ver "Teste de offline")

## Checklist da Fase 4 (comunicação)

- [x] API `_lib/mensagens.php` + `mensagens.php`: lista, `?count=1` (não-lidas), marcar lida, responder
      (destinatário = remetente da original) + `_lib/dev_mensagens.json` (seed)
- [x] Testes curl: lista, contador 2→1, marcar lida, responder (201), 404/422/401
- [x] App `src/lib/mensagens.ts`; `CAPTACAO_BASE_URL` em `src/lib/config.ts`
- [x] Tela **Mensagens** (`mensagens.tsx`): inbox, marca lida ao abrir, **responder inline**
- [x] `react-native-svg` + `react-native-qrcode-svg` instalados
- [x] Tela **QR de captação** (`qr-captacao.tsx`): QR + link `?lider=<id>` + compartilhar (Share nativo)
- [x] Dashboard: ações **Mensagens (badge de não-lidas)** e **QR de captação**
- [x] `tsc --noEmit` limpo + `expo export` Android OK
- [ ] **Pendente (config):** definir `extra.captacaoBaseUrl` no `app.json` com o domínio real e
      garantir que a ficha pública do site aceite `?lider=<id>`
- [ ] **Pendente (usuário):** validar inbox/responder e QR no dispositivo

## Teste de offline (manual, no dispositivo)

1. Com a API rodando e logado, ative o **modo avião**.
2. Cadastre 1–2 liderados → aparecem na lista com selo **Pendente**; o banner mostra
   "Offline" / "N pendente(s)".
3. Desative o modo avião → o app **sincroniza sozinho** (ou toque em "Sincronizar"); os selos
   passam a mostrar a situação eleitoral e o banner vira "Tudo sincronizado".
4. Confira no servidor: `GET /api/v1/liderados.php` deve listar os novos registros.
5. **Atividades:** em "Atividades de campo", registre uma com foto+GPS offline → fica **Pendente** →
   ao voltar a conexão é enviada (`GET /api/v1/atividades.php` lista; a imagem fica em `uploads/atividades/`).

## Como rodar localmente

1. **API (modo dev, JSON):** na pasta `D:\apoiadores`:
   `APOIADORES_API_MODE=dev php -S 127.0.0.1:8787 -t .`
2. **App:** na pasta `D:\apoiadores_app`: `npm start` (depois `a` Android / `i` iOS / `w` web).
   - Android emulador alcança o host em `10.0.2.2:8787` (já configurado em `src/lib/config.ts`).
   - Dispositivo físico: definir `extra.apiBaseUrl` no `app.json` com o IP da máquina na LAN.
3. **Login de teste:** `lider@teste.com` / `teste123`.

## Arquitetura do app

- `src/app/_layout.tsx` — providers (React Query + Theme) + **gate de sessão** (login ⇄ área protegida).
- `src/app/login.tsx` — formulário de login (react-hook-form + zod).
- `src/app/(tabs)/index.tsx` — home (usuário, logout, atalhos de liderado).
- `src/app/(tabs)/liderados.tsx` — lista de liderados (React Query, busca, refresh, FAB).
- `src/app/liderado-form.tsx` — criar/editar liderado (Stack screen com header).
- `src/lib/config.ts` — `API_BASE_URL` por plataforma · `src/lib/api.ts` — axios + token + auth.
- `src/lib/liderados.ts` — API (rede) de liderados · `src/lib/cep.ts` — ViaCEP.
- `src/lib/liderados-local.ts` — repositório offline (SQLite/localStorage) · `src/lib/db.ts` — SQLite.
- `src/lib/sync.ts` + `src/hooks/use-sync.ts` — sincronização e conectividade (liderados + atividades).
- `src/lib/atividades.ts` + `src/lib/atividades-local.ts` — API e store offline de atividades.
- `src/lib/resultados.ts` — API de "Meus Resultados".
- `src/app/(tabs)/index.tsx` — **dashboard** (resultados + ações).
- `src/app/atividade-nova.tsx` + `src/app/atividades.tsx` — registrar/listar atividades.
- `src/lib/mensagens.ts` · `src/app/mensagens.tsx` — inbox + responder.
- `src/app/qr-captacao.tsx` — QR Code + link de captação (`react-native-qrcode-svg`).
- `src/stores/auth.ts` — Zustand + persistência (SecureStore no mobile, localStorage na web).

## Checklist da Fase 5 (publicação) — preparação

- [x] `eas.json` com perfis `development` / `preview` (APK) / `production` (AAB) + `submit` (placeholders)
- [x] URLs por ambiente: `src/lib/config.ts` lê `EXPO_PUBLIC_API_BASE_URL` / `EXPO_PUBLIC_CAPTACAO_BASE_URL`
      (definidas por perfil no `eas.json`); default local em dev
- [x] Scripts npm: `build:dev|preview|android|ios|all`, `submit:android|ios`, `typecheck`
- [x] `.env.example` + `.gitignore` para `*-service-account.json` / `.env*.local`
- [x] **Runbook** completo em [`04-PUBLICACAO.md`](04-PUBLICACAO.md)
- [ ] 🧑‍💻 **Manual:** contas Expo/Google Play/Apple; `eas login` + `eas init`
- [x] URLs de produção no `eas.json` e `config.ts`: **`https://apoiadoresdrhenriquepaes.com.br`**
- [ ] 🧑‍💻 **Manual:** substituir ícone/splash do scaffold pela identidade da campanha
- [ ] 🧑‍💻 **Manual:** rotacionar segredos (`02-SEGURANCA.md`) + API sob HTTPS antes de expor
- [ ] 🧑‍💻 **Manual:** rodar `npm run build:preview` → testar em device → `build:android`/`ios` → `submit:*`

## Próximo passo imediato

- **URL de produção:** `https://apoiadoresdrhenriquepaes.com.br` (site no ar; `login.php` na raiz).
- **Status do backend em PROD (14/06):** `api/v1/` ainda **NÃO publicado** — `/api/v1/me.php` → **404**.
  Enviar `D:\apoiadores\api\v1\` para `<raiz>/api/v1/` e criar `<raiz>/uploads/atividades/`.

1. **Deploy do backend em PROD** ([`05-DEPLOY-BACKEND.md`](05-DEPLOY-BACKEND.md)) — precisa vir
   **antes** do build de produção (a URL da API é embutida no binário). Validar com:
   `bash scripts/smoke-test-api.sh https://apoiadoresdrhenriquepaes.com.br <email-real> '<senha>'`.
2. Depois, executar o runbook de publicação ([`04-PUBLICACAO.md`](04-PUBLICACAO.md)) —
   `eas login`/`eas init` (já feito: projectId no app.json), builds e submit.
Opcional antes de publicar: fechar deferidos (assinatura no cadastro, TSE, local de votação por
CEP, situação eleitoral própria + comprovante).

## Identidade visual (alinhada ao site)

- Paleta **verde** do site em `src/constants/theme.ts`: fundo `#0D6343`, cartões `#127A53`,
  inputs/borda `#189868`, texto branco; acento **lima** `#D0E332` (botões/FAB) com texto
  escuro `#0D6343` (`Brand` exporta `accent`/`onAccent`). Header (react-navigation) também verde.
- Fonte **Inter** (`@expo-google-fonts/inter`), carregada no `_layout.tsx` e aplicada como
  fonte padrão de `Text`/`TextInput` via patch de `render` (React 19 ignora `defaultProps`).
  Obs.: aplica-se o peso Regular globalmente — pesos por estilo podem ser refinados depois.
- **Ícone**: `src/icon.png` (512×512) → `assets/images/icon.png`; usado em `app.json`
  (icon/ios/adaptive + splash com fundo verde) e como **logo na tela de login**. Para as lojas,
  o ideal é fornecer 1024×1024 depois.
- **Versão na build**: rodapé do login mostra `v{versão} ({build}) · {perfil} · {commit}`
  (`src/lib/version.ts`). Criado **`app.config.js`** (herda `app.json` + injeta `extra.gitCommit`
  e `extra.buildProfile` das vars do EAS). ⚠️ Config nativa continua no `app.json`.

## Decisões e notas técnicas

- API **baseada em arquivos** (sem rewrite — `.htaccess` tem `RewriteEngine Off`).
- Auth por **JWT HS256** próprio (sem dependência externa); `lider_id` sempre do claim `sub`.
- Campo de senha na tabela `usuarios` é **`senha`** (bcrypt via `password_hash`).
- Modo dev/prod automático em `_lib/config.php` (env `APOIADORES_API_MODE` força).
- **Web:** `src/lib/db.web.ts` é um stub sem `expo-sqlite` (o SQLite web usa wasm e quebra o
  bundle). O Metro usa `db.web.ts` na web e `db.ts` (SQLite) no mobile; na web o offline usa
  `localStorage`. Verificado com `expo export --platform web` (OK).

## Log de sessões

| Data | O que foi feito |
|---|---|
| 2026-06-13 (sessão `85dbc58a`) | Análise do site; plano; memória; `_lib/` da API; scaffold Expo em `_tmp` (sessão caiu aqui) |
| 2026-06-13 (sessão `ae88a878`) | Restauração do contexto; `docs/` + `CLAUDE.md`; **Fase 0 concluída** (scaffold, libs, auth login/me, tela de Login); **Fase 1 concluída** (API CRUD de liderados testada, aba de lista, formulário criar/editar com CEP/LGPD/situação, tsc + export Android OK) |
| 2026-06-14 (sessão `ae88a878`) | **Fase 2 concluída** (offline): SQLite local-first + motor de sync (expo-network), lista religada com banner/badges e auto-sync ao reconectar, formulário grava offline; tsc + export Android OK |
| 2026-06-14 (sessão `ae88a878`) | **Fase 3 concluída** (campo + resultados): API de atividades (foto base64→arquivo) e resultados testadas; store offline de atividades + sync push estendido; telas Nova atividade (câmera+GPS) e Atividades; home virou dashboard; tsc + export Android OK |
| 2026-06-14 (sessão `ae88a878`) | **Fase 4 concluída** (comunicação): API de mensagens (lista/contador/marcar-lida/responder) testada; tela Mensagens com responder inline; QR de captação (react-native-qrcode-svg) + compartilhar; dashboard com badge de não-lidas; tsc + export Android OK |
| 2026-06-14 (sessão `ae88a878`) | **Fase 5 preparada** (publicação): `eas.json` (perfis + submit), URLs por ambiente (`EXPO_PUBLIC_*`), scripts npm de build/submit, `.env.example`, `.gitignore` de segredos, runbook `04-PUBLICACAO.md`; tsc + export OK. Resta ação manual (contas/arte/builds) |
| 2026-06-14 (sessão `ae88a878`) | **Backend deployado em PROD** (FTP) e validado (login real OK). Fix do bug `$pdo` (global antes do require). **Local de votação por CEP**: endpoint `locais-votacao.php` (lookup na base RJ) + sugestões no form que preenchem zona/seção; **situação eleitoral removida** do cadastro/lista. Falta subir 1 arquivo: `api/v1/locais-votacao.php` |
| 2026-06-14 (sessão `ae88a878`) | Fix web: `db.web.ts` (stub sem expo-sqlite) — export web OK. **Deploy do backend preparado:** `config.php` lê segredo de env/`$_SERVER`/`_lib/jwt_secret.txt`; `_lib/.htaccess` (deny); `scripts/smoke-test-api.sh` (validado local: 8/10, HTTPS+_lib só passam em prod); runbook `05-DEPLOY-BACKEND.md` |
| 2026-06-23 | **Mapas no módulo admin** (Fase A4): porta 1:1 das telas `mapa_liderados.php`/`mapa.php` do site via **WebView + Leaflet** (sem Google Maps/chave). Backend: `_lib/mapa.php` (resolver de coord pela base RJ) + `admin/mapa-liderados.php` e `admin/mapa-lideres.php`; testado em modo dev (admin→200, líder→403, sem token→401). App: fetchers em `admin.ts`, componente `leaflet-map.tsx` (+ stub `.web.tsx`), telas `admin/mapa-liderados.tsx`/`mapa-lideres.tsx`, 2 cards no hub. Dep nova `react-native-webview` (**exige rebuild dev/preview**). `tsc` limpo + `expo export --platform web` OK. **A subir em PROD:** `_lib/mapa.php` + os 2 endpoints. Detalhes em [`06-MODULO-ADMIN.md`](06-MODULO-ADMIN.md) (Fase A4). |
| 2026-06-21 | **Build Android `preview` (APK, versionCode 6)** gerado no EAS e validado no emulador `Medium_Phone_API_36.1` (login real, dashboard líder OK). **Módulo admin publicado em PROD** (FTP `ftp.apoiadoresdrhenriquepaes.com.br`, raiz do site = home do FTP): subido `api/v1/admin/` (8 endpoints) + `_lib/` atualizado (`auth.php` com `require_admin`/`require_admin_write`; `users/liderados/mensagens.php` aditivos; novos `metas/situacao/supervisao.php`); sem migração (tabelas `metas`/`ajuda_combustivel` já existiam). **Bugs corrigidos:** (1) `metas_list()` dava 500 por *Illegal mix of collations* (`metas`=utf8mb4_unicode_ci × `liderados`=utf8mb4_0900_ai_ci) → `... ON l.municipio = m.municipio COLLATE utf8mb4_unicode_ci`; (2) app mostrava "Algo deu errado" no admin porque o **okhttp cacheava o 404 pré-deploy** (página do HostGator com `Last-Modified` antigo e sem `Cache-Control` → cache heurístico ~18 dias) → add `header('Cache-Control: no-store')` em `json_response`. Validado no app: **Painel admin** (727 liderados, 193 líderes, top 5) e **Metas** (Nova Iguaçu 200/10000, Rio 166/10000). Obs.: módulo admin (front `src/app/admin/` + `src/lib/admin.ts`) ainda **não commitado**. |
