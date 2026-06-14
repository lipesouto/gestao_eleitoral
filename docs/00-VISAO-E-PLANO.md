# App Apoiadores — Visão Geral e Plano de Desenvolvimento

> Documento mestre do projeto. Registra o diagnóstico do sistema atual, as decisões
> de escopo e o roadmap. Para o estado atual do trabalho, ver [`03-PROGRESSO.md`](03-PROGRESSO.md).
>
> Sessão de origem (Claude Code): `85dbc58a-3f8f-47fd-a3bc-a191980b8677`.
> Cliente: campanha eleitoral **"Dr. Henrique Paes"** (foco no Rio de Janeiro).

---

## 1. O que é o sistema

Sistema de **gestão e captação de apoiadores/liderados eleitorais**. O fluxo central:
**líderes de campo** cadastram **liderados** (eleitores/apoiadores), registram atividades
de rua com foto e GPS, acompanham metas; a **administração** consolida tudo em dashboards,
mapas, relatórios e disparos de WhatsApp.

Hoje é um **app PHP renderizado no servidor** (não SPA), empacotado como **PWA** com
funcionamento offline. A lógica e o banco existem e estão maduros — falta uma **camada
de API JSON** para um app mobile consumir.

- **Código-fonte do site:** `D:\apoiadores` (PHP puro + MySQL `gestao_eleitoral`)
- **Código-fonte do app novo:** `D:\apoiadores_app` (Expo / React Native)
- **API nova:** `D:\apoiadores\api\v1\` (PHP, no mesmo servidor do site)

## 2. Arquitetura atual (site)

| Camada | Tecnologia |
|---|---|
| Backend | PHP puro (sem framework), PDO + MySQL (`gestao_eleitoral`) |
| Auth | Sessão PHP (`$_SESSION`), senha com `password_hash`/bcrypt |
| Frontend | HTML server-rendered + Tailwind (CDN) + JS vanilla |
| Offline | PWA: `manifest.json`, Service Worker (`sw.js`), IndexedDB + localStorage (`assets/js/offline-sync.js`) |
| Integrações | Infosimples (TSE), Evolution API (WhatsApp), ViaCEP, AwesomeAPI (CEP→coords), Leaflet, QRServer, Tesseract.js (OCR), SignaturePad, Chart.js |

Endpoints que já retornam JSON (base para a API): `api/sync_offline.php`,
`api/upload_atividade.php`, `api/tse_infosimples.php`, `api/locais_votacao_lookup.php`,
`mensagens/verificar_mensagens.php`, `mensagens/marcar_lida.php`.

## 3. Modelo de dados (`D:\apoiadores\db.sql`)

- **`usuarios`** — admin/líder/teste. Senha em `senha` (bcrypt). Dados eleitorais próprios
  (zona, seção, situação eleitoral, comprovante). Campos-chave: `id, nome, email, senha,
  tipo, status, telefone, municipio, uf, zona, secao, situacao_eleitoral`.
- **`liderados`** — o apoiador captado (nome, whatsapp, cpf, nascimento, título, mãe/pai,
  biometria, município/zona/seção/local de votação, situação eleitoral, endereço,
  **assinatura base64**, consentimento LGPD, `lider_id` = dono).
- **`lider_atividades`** — `foto_path`, `latitude`, `longitude`, `data_hora_registro` (campo).
- **`lider_reunioes`**, **`ajuda_combustivel`** — gestão do líder.
- **`metas`** — meta por município.
- **`mensagens`** — comunicação interna (individual/broadcast, `lida`).
- **`historico_situacao_eleitoral`** — auditoria de mudanças de situação.

## 4. Decisões tomadas (2026-06-13)

1. **Escopo:** o app cobre **apenas o perfil Líder de campo**. Admin continua no site.
2. **Backend:** criar **API JSON REST `/api/v1/*` sobre o PHP/MySQL atual** — sem reescrever
   o backend. O usuário tem acesso ao servidor de produção.
3. **Plataformas:** **Android + iOS** juntos (exige conta Apple Developer; build via EAS).
4. **Auth mobile:** **token (JWT HS256)**, não sessão PHP. O `lider_id` é derivado do token,
   nunca do payload.

## 5. Funcionalidades → o que entra no App do Líder

| Funcionalidade do site | App? | Observação |
|---|---|---|
| Login | ✅ | Token em vez de sessão |
| Cadastrar/editar liderado | ✅ núcleo | Assinatura, OCR de ficha, offline |
| Captação offline + sincronização | ✅ núcleo | Reaproveita lógica do `sync_offline.php` |
| Atividades de campo (foto + GPS) | ✅ núcleo | Câmera + geolocalização nativas |
| Meus Resultados (metas hoje/semana/total) | ✅ | |
| Situação eleitoral própria + comprovante | ✅ | Upload de comprovante |
| Mensagens (inbox, responder, badge não-lidas) | ✅ | |
| QR Code de captação / link público | ✅ | Compartilhar via WhatsApp |
| Consulta TSE (Infosimples) | ✅ | Via endpoint da API |
| Sugestão de local de votação por CEP | ✅ | Base de locais do RJ |
| Dashboard admin, gestão de líderes, metas globais, config WhatsApp, mapas, relatórios | ❌ | Fica no site |

## 6. Stack do app (recomendada)

- **Expo (managed + dev client)** — câmera, GPS, assinatura, storage seguro, mapas; publica
  nas duas lojas via **EAS Build**. SDK atual do scaffold: **Expo 56 / RN 0.85 / React 19**.
- **expo-router** (navegação por arquivos) · **TanStack Query** (cache/sync de dados do
  servidor) · **Zustand** (estado local) · **react-hook-form + zod** (formulários/validação).

| Necessidade | Biblioteca |
|---|---|
| Câmera / foto | `expo-camera` / `expo-image-picker` |
| GPS | `expo-location` |
| Assinatura digital | `react-native-signature-canvas` |
| OCR de ficha | `expo-camera` + Tesseract (ou ML Kit via dev build) |
| Offline (fila) | `expo-sqlite` + fila de sync |
| Token seguro | `expo-secure-store` |
| Mapa | `react-native-maps` |
| QR Code | `react-native-qrcode-svg` + `expo-sharing` |
| HTTP | `axios` (ou fetch) |

## 7. Roadmap por fases

- **Fase 0 — Fundação (API + segurança):** auth por token, `/auth/login` e `/me`, scaffold. ✅ **CONCLUÍDA**
- **Fase 1 — Núcleo de captação:** CRUD de liderados + CEP. ✅ **CONCLUÍDA** (assinatura/TSE/local de votação deferidos).
- **Fase 2 — Offline:** fila SQLite + sincronização (liderados). ✅ **CONCLUÍDA**
- **Fase 3 — Campo + Resultados:** atividades com câmera/GPS (offline) + Meus Resultados. ✅ **CONCLUÍDA**
  (situação eleitoral própria + comprovante deferida).
- **Fase 4 — Comunicação:** mensagens (inbox, responder, badge), QR Code de captação. ✅ **CONCLUÍDA**
- **Fase 5 — Publicação:** ícones/splash, build EAS, conta Apple Developer + Google Play,
  testes, submissão às lojas.

Contrato detalhado da API: [`01-API-CONTRATO.md`](01-API-CONTRATO.md) ·
Pontos de segurança: [`02-SEGURANCA.md`](02-SEGURANCA.md) ·
Estado atual: [`03-PROGRESSO.md`](03-PROGRESSO.md).
