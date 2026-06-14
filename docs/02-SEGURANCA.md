# Segurança — Pendências e Regras

> Levantado na análise do site PHP (`D:\apoiadores`). **Resolver antes de expor a API
> mobile em produção.** Ver também a memória `seguranca-apoiadores-credenciais-expostas`.

## 1. Segredos hardcoded a rotacionar

Atualmente em texto plano no código-fonte — devem ser **rotacionados** e movidos para
variáveis de ambiente:

| Local | Segredo |
|---|---|
| `includes/db.php` | Usuário/senha do MySQL de produção (`igorbe55_*`, senha `Ju45098601#`) |
| `api/tse_infosimples.php` | Token da Infosimples |
| `includes/whatsapp_config.json` | apikey da Evolution API / WABA |

**Ação:** trocar as credenciais nos provedores, ler de `getenv()` e remover do versionamento.

## 2. API atual sem autenticação

- `sync_offline.php` e `cadastro_liderado.php` aceitam dados **sem auth** e confiam no
  `lider_id` vindo do payload.
- **Regra para a API nova:** derivar `lider_id` do **token** (claim `sub`), nunca do corpo.

## 3. Migração de schema em runtime

- Várias páginas rodam `ALTER TABLE` a cada request (migração automática no request).
- **Ação:** consolidar em migrations adequadas; a API não deve alterar schema em runtime.

## 4. Assinatura como base64 no banco

- Funciona, mas pesa. Mantido por compatibilidade na Fase 1; reavaliar (storage de arquivo)
  em fase posterior.

## 5. Token JWT da API

- `APOIADORES_JWT_SECRET` deve ser longo e aleatório em produção (o default em `config.php`
  é só para dev). TTL atual: 7 dias.
- CORS hoje está `Access-Control-Allow-Origin: *` (ok para app nativo; restringir se houver
  consumo web).

## Checklist pré-produção

- [ ] Rotacionar credenciais MySQL e mover para env
- [ ] Rotacionar token Infosimples e mover para env
- [ ] Rotacionar apikey Evolution API e mover para env
- [ ] Definir `APOIADORES_JWT_SECRET` forte no servidor
- [ ] Garantir HTTPS em todos os endpoints `/api/v1`
- [ ] Confirmar que toda rota protegida valida o Bearer token
