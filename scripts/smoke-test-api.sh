#!/usr/bin/env bash
# Smoke-test da API /api/v1 (produção ou qualquer ambiente).
# Rode no Git Bash (precisa de curl real):
#   bash scripts/smoke-test-api.sh <origem> <email> <senha>
# Ex.:
#   bash scripts/smoke-test-api.sh https://apoiadores.exemplo.com.br lider@teste.com 'minhaSenha'
#
# Opcional (cria dados reais no servidor):
#   SMOKE_WRITE=1 bash scripts/smoke-test-api.sh https://dominio email senha

set -u

BASE_ORIGIN="${1:-}"
EMAIL="${2:-${SMOKE_EMAIL:-}}"
SENHA="${3:-${SMOKE_SENHA:-}}"

if [ -z "$BASE_ORIGIN" ] || [ -z "$EMAIL" ] || [ -z "$SENHA" ]; then
  echo "Uso: bash scripts/smoke-test-api.sh <origem-https> <email> <senha>"
  echo "Ex.: bash scripts/smoke-test-api.sh https://apoiadores.exemplo.com.br lider@teste.com 'senha'"
  exit 2
fi

BASE="${BASE_ORIGIN%/}/api/v1"
PASS=0
FAIL=0
ok()  { echo "  [OK]   $1"; PASS=$((PASS + 1)); }
bad() { echo "  [FALHA] $1"; FAIL=$((FAIL + 1)); }

code_get() { # GET autenticado -> imprime o status HTTP
  curl -s -m 20 -o /dev/null -w "%{http_code}" "$1" -H "Authorization: Bearer $TOKEN"
}

echo "== Smoke-test: $BASE =="

# 0) HTTPS
case "$BASE_ORIGIN" in
  https://*) ok "URL usa HTTPS" ;;
  *) bad "URL NÃO usa HTTPS (apps mobile bloqueiam HTTP simples)" ;;
esac

# 1) Login
LOGIN_JSON=$(curl -s -m 20 -X POST "$BASE/auth/login.php" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"$EMAIL\",\"senha\":\"$SENHA\"}")
TOKEN=$(echo "$LOGIN_JSON" | grep -o '"token":"[^"]*"' | cut -d'"' -f4)
if [ -n "$TOKEN" ]; then
  ok "Login retornou token"
else
  bad "Login falhou -> $LOGIN_JSON"
  echo "== Abortado (sem token) =="
  exit 1
fi

# 2) Senha errada -> 401
WRONG=$(curl -s -m 20 -o /dev/null -w "%{http_code}" -X POST "$BASE/auth/login.php" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"$EMAIL\",\"senha\":\"__senha_errada__\"}")
[ "$WRONG" = "401" ] && ok "Senha errada -> 401" || bad "Senha errada -> $WRONG (esperado 401)"

# 3) /me com e sem token
[ "$(code_get "$BASE/me.php")" = "200" ] && ok "GET /me -> 200" || bad "GET /me falhou"
NOAUTH=$(curl -s -m 20 -o /dev/null -w "%{http_code}" "$BASE/me.php")
[ "$NOAUTH" = "401" ] && ok "GET /me sem token -> 401" || bad "GET /me sem token -> $NOAUTH (esperado 401)"

# 4) GETs principais
for ep in "resultados.php" "liderados.php" "atividades.php" "mensagens.php?count=1"; do
  C=$(code_get "$BASE/$ep")
  [ "$C" = "200" ] && ok "GET $ep -> 200" || bad "GET $ep -> $C"
done

# 5) _lib protegido? (dev_users.json não deve ser baixável)
LIBCODE=$(curl -s -m 20 -o /dev/null -w "%{http_code}" "$BASE/_lib/dev_users.json")
if [ "$LIBCODE" = "403" ] || [ "$LIBCODE" = "404" ]; then
  ok "_lib/dev_users.json não acessível ($LIBCODE)"
else
  bad "_lib/dev_users.json acessível ($LIBCODE) — proteja a pasta _lib e não suba dev_*.json"
fi

# 6) Escrita opcional
if [ "${SMOKE_WRITE:-0}" = "1" ]; then
  echo "-- teste de ESCRITA (cria dados reais) --"
  CREATED=$(curl -s -m 20 -o /dev/null -w "%{http_code}" -X POST "$BASE/liderados.php" \
    -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
    -d '{"nome":"SMOKE TESTE (remover)","whatsapp":"00000000000","lgpd_consent":true}')
  [ "$CREATED" = "201" ] && ok "POST /liderados -> 201 (remova o registro 'SMOKE TESTE')" || bad "POST /liderados -> $CREATED"
fi

echo
echo "== Resultado: $PASS OK, $FAIL falha(s) =="
[ "$FAIL" -eq 0 ] && exit 0 || exit 1
