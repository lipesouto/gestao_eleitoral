# Fase 5 — Publicação (runbook)

> Passo a passo para gerar builds e publicar nas lojas via **EAS Build**. Itens marcados com
> 🧑‍💻 exigem ação manual do responsável (contas pagas, credenciais, arte). O que já está
> preparado no repo: `eas.json`, scripts npm, URLs por ambiente (`EXPO_PUBLIC_*`), bundle ids.

## 0. Pré-requisitos (uma vez)

- 🧑‍💻 Conta **Expo** (gratuita) — https://expo.dev
- 🧑‍💻 Conta **Google Play Console** (US$ 25, único) — https://play.google.com/console
- 🧑‍💻 Conta **Apple Developer** (US$ 99/ano) — https://developer.apple.com
- `eas-cli` já disponível via `npx eas` (v16+).

## 1. Antes de qualquer build (checklist técnico)

- [ ] **Segurança:** rotacionar segredos do site e tirar do repositório — ver [`02-SEGURANCA.md`](02-SEGURANCA.md).
      A API só deve ser exposta em produção depois disso.
- [ ] **URLs de produção:** editar `eas.json` → trocar `https://SEU-DOMINIO-DE-PRODUCAO` (e o
      `cadastro_liderado.php`) pelos domínios reais, nos perfis `preview` e `production`.
      (Em dev, o app usa `10.0.2.2:8787` / `127.0.0.1:8787` automaticamente.)
- [ ] **HTTPS:** a API `/api/v1` precisa estar sob HTTPS válido (apps mobile bloqueiam HTTP por padrão).
- [ ] **Ficha pública:** garantir que a página de captação do site aceite `?lider=<id>` (para o QR).
- [ ] 🧑‍💻 **Ícone e splash:** os arquivos em `assets/images/` (`icon.png`, `splash-icon.png`,
      `android-icon-*`, `favicon.png`) ainda são os do scaffold Expo. **Substituir pela identidade
      da campanha** (mesmos nomes/dimensões). Cor do splash já é `#208AEF` (ver `app.json`).
- [ ] Conferir `app.json`: `name` ("Gestão Eleitoral"), `version` (1.0.0), `ios.bundleIdentifier` e
      `android.package` (`br.com.apoiadoresdrhenriquepaes`). O `versionCode`/`buildNumber` é gerido
      pelo EAS (`appVersionSource: remote` + `autoIncrement` na produção).

## 2. Inicializar o EAS (uma vez)

```bash
npx eas login
npx eas init        # cria/associa o projeto no Expo e grava extra.eas.projectId no app.json
```

## 3. Build de teste (APK interno) — recomendado primeiro

```bash
npm run build:preview         # eas build -p android --profile preview  (gera APK instalável)
```
Instale o APK num Android real e valide: login, cadastro de liderado (online e **offline**),
atividade com foto+GPS, sincronização ao reconectar, mensagens, QR.

> Para iterar com hot-reload em device, use o **development build**:
> `npm run build:dev` e depois `npx expo start --dev-client`.

## 4. Build de produção

```bash
npm run build:android    # AAB para a Play Store
npm run build:ios        # IPA para a App Store (pede credenciais Apple no 1º run)
# ou ambos:
npm run build:all
```
No primeiro build o EAS gera/gerencia as credenciais (keystore Android, certificados iOS) —
aceite o gerenciamento automático.

## 5. Submeter às lojas

### Android (Google Play)
1. 🧑‍💻 No Play Console, crie o app `br.com.apoiadoresdrhenriquepaes`.
2. 🧑‍💻 Crie uma **conta de serviço** com acesso à API do Google Play e baixe o JSON;
   salve como `play-service-account.json` na raiz (já está no `.gitignore`).
3. `npm run submit:android` (usa o perfil `production` do `eas.json`, track `internal`).
4. 🧑‍💻 Preencha ficha da loja (descrição, prints, política de privacidade — **LGPD**) e promova
   de `internal` → `production`.

### iOS (App Store)
1. 🧑‍💻 No App Store Connect, crie o app e pegue o `ascAppId` (Apple ID do app) e seu `appleTeamId`.
2. Edite o bloco `submit.production.ios` do `eas.json` com `appleId`, `ascAppId`, `appleTeamId`.
3. `npm run submit:ios`.
4. 🧑‍💻 Preencha ficha, screenshots, privacidade e envie para revisão.

## 6. Atualizações futuras

- Bug fix / nova versão: subir `version` no `app.json` quando fizer sentido; o `versionCode`/
  `buildNumber` incrementa sozinho (produção). Rodar `build:*` + `submit:*` de novo.
- (Opcional) Adicionar **EAS Update** (`expo-updates`) para correções JS sem nova submissão.

## Resumo do que já está pronto no repo

| Item | Onde |
|---|---|
| Perfis de build + submit | `eas.json` |
| URLs por ambiente | `src/lib/config.ts` (lê `EXPO_PUBLIC_API_BASE_URL` / `EXPO_PUBLIC_CAPTACAO_BASE_URL`) |
| Scripts | `package.json` (`build:*`, `submit:*`, `typecheck`) |
| Bundle ids / permissões | `app.json` |
| Segredo de publicação ignorado | `.gitignore` (`*-service-account.json`) |
