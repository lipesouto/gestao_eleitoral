# Deploy do Backend (API `/api/v1`) em produção

> A API são arquivos PHP **adicionados ao site que já roda em produção** (mesmo servidor,
> mesmo MySQL `gestao_eleitoral`). Não há reescrita nem migração de schema. Faça este deploy
> **antes** de gerar o build do app que aponta para PROD (a URL é embutida no binário — ver
> [`04-PUBLICACAO.md`](04-PUBLICACAO.md)).

## O que subir

Copie para o servidor de produção, dentro da pasta do site, a árvore:

```
api/v1/
  ├─ auth/login.php
  ├─ me.php
  ├─ liderados.php
  ├─ atividades.php
  ├─ resultados.php
  ├─ mensagens.php
  └─ _lib/            (config, response, jwt, auth, users, liderados, atividades, mensagens, .htaccess)
```

**NÃO suba os arquivos de teste** `_lib/dev_*.json` (`dev_users.json`, `dev_liderados.json`,
`dev_atividades.json`, `dev_mensagens.json`). Eles são só do modo dev e o `dev_users.json`
contém o hash do login de teste. (O `_lib/.htaccess` já bloqueia acesso web a essa pasta, mas
o melhor é não enviá-los.)

Garanta também a pasta de uploads, **gravável** pelo PHP:
```
uploads/atividades/      (chmod 755/775; o dono deve poder escrever)
```

## Passo a passo

### 1. Modo de produção (automático)
A API detecta produção quando a extensão `pdo_mysql` existe (no servidor real, existe) e usa o
MySQL via `includes/db.php`. Nada a configurar. Para forçar, há `APOIADORES_API_MODE=prod`.

### 2. Definir o segredo do token (OBRIGATÓRIO)
Gere um valor longo e aleatório:
```bash
php -r "echo bin2hex(random_bytes(32));"
```
E disponibilize de **uma** destas formas (a API tenta nesta ordem):
1. Variável de ambiente `APOIADORES_JWT_SECRET` (vhost / painel / PHP-FPM) — melhor opção.
2. `SetEnv APOIADORES_JWT_SECRET "..."` no `.htaccess`/vhost (lido via `$_SERVER`).
3. **Recomendado em hospedagem compartilhada:** arquivo PHP `api/v1/_lib/secret.php` com
   `<?php $APOIADORES_JWT_SECRET = 'valor-hex';`. Por ser `.php`, é **executado** (não tem o
   conteúdo exposto na web) — funciona mesmo quando o servidor **ignora `.htaccess`**.
4. Alternativa: `api/v1/_lib/jwt_secret.txt` (texto) — use **apenas** se o `.htaccess` proteger
   a pasta `_lib`; caso contrário o arquivo seria baixável.

> Sem isso, a API usa um segredo de *dev* conhecido — qualquer um forjaria tokens. Crítico.
> **Atenção:** neste servidor o `.htaccess` parece ser ignorado (o `_lib/config.php` foi
> servido com 200). Por isso use o método **`secret.php`** e **não** suba `dev_*.json`.

### 3. HTTPS
A API precisa responder em **https://** com certificado válido (apps mobile bloqueiam HTTP
simples por padrão). Normalmente o domínio do site já tem TLS.

### 4. Rotacionar segredos expostos
Antes de expor a API publicamente, rotacione e tire do código os segredos listados em
[`02-SEGURANCA.md`](02-SEGURANCA.md): credenciais MySQL (`includes/db.php`), token Infosimples,
apikey Evolution. A API herda `includes/db.php`, então as credenciais novas valem para ela também.

### 5. Conferir o roteamento
O `.htaccess` do site tem `RewriteEngine Off` — a API é baseada em arquivos, então as URLs são
caminhos físicos (`/api/v1/auth/login.php`, etc.). Nada a fazer além de copiar os arquivos.

## Verificação (smoke-test)

No Git Bash, rode contra o domínio de produção:
```bash
bash scripts/smoke-test-api.sh https://SEU-DOMINIO lider@teste.com 'a-senha-real'
```
Esperado: **todos OK**, incluindo `URL usa HTTPS` e `_lib/dev_users.json não acessível`.
Use um usuário **real** de líder do banco de produção (o `lider@teste.com` só existe no modo dev).

Teste de escrita opcional (cria 1 liderado real — depois remova pelo site):
```bash
SMOKE_WRITE=1 bash scripts/smoke-test-api.sh https://SEU-DOMINIO email 'senha'
```

## Checklist final

- [ ] `api/v1/` copiado para o servidor (sem `_lib/dev_*.json`)
- [ ] `uploads/atividades/` existe e é gravável
- [ ] `APOIADORES_JWT_SECRET` definido (env, SetEnv ou `_lib/jwt_secret.txt`)
- [ ] HTTPS válido no domínio
- [ ] Segredos do site rotacionados ([`02-SEGURANCA.md`](02-SEGURANCA.md))
- [ ] `bash scripts/smoke-test-api.sh https://SEU-DOMINIO <email-real> '<senha>'` → tudo OK
- [ ] Atualizar `eas.json` com `https://SEU-DOMINIO` e então gerar os builds ([`04-PUBLICACAO.md`](04-PUBLICACAO.md))
