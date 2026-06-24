# App Apoiadores — Dr. Henrique Paes

App React Native (Expo) que recria, para o **perfil Líder de campo**, o sistema PHP de
gestão/captação eleitoral que está em produção em `D:\apoiadores`.

## Antes de começar qualquer trabalho, leia os documentos do projeto

- [`docs/03-PROGRESSO.md`](docs/03-PROGRESSO.md) — **comece aqui**: estado atual e próximo passo.
- [`docs/00-VISAO-E-PLANO.md`](docs/00-VISAO-E-PLANO.md) — diagnóstico, decisões e roadmap (6 fases).
- [`docs/01-API-CONTRATO.md`](docs/01-API-CONTRATO.md) — contrato da API `/api/v1` (em `D:\apoiadores\api\v1`).
- [`docs/02-SEGURANCA.md`](docs/02-SEGURANCA.md) — segredos a rotacionar e regras de auth.
- [`docs/04-PUBLICACAO.md`](docs/04-PUBLICACAO.md) — runbook de build/publicação (EAS + lojas).
- [`docs/05-DEPLOY-BACKEND.md`](docs/05-DEPLOY-BACKEND.md) — deploy da API em PROD (faça antes do build).
- [`docs/06-MODULO-ADMIN.md`](docs/06-MODULO-ADMIN.md) — avaliação + plano do módulo admin no app.

## Mantenha o registro atualizado

Ao concluir um passo relevante, **atualize `docs/03-PROGRESSO.md`** (checklist, próximo passo
e log de sessões). É o que permite retomar o trabalho se a sessão cair.

## Fatos rápidos

- Backend = **API JSON `/api/v1`** sobre o PHP/MySQL atual; **não reescrever** o backend.
- Auth = **JWT HS256**; `lider_id` sempre do claim `sub` do token, nunca do payload.
- Local: PHP sem `pdo_mysql` e sem MySQL → API em **modo dev (JSON)**; produção usa MySQL.
