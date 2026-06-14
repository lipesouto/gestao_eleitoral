// db.web.ts — versão WEB (Metro usa este arquivo no lugar de db.ts na web).
// Na web o armazenamento offline usa localStorage (ver liderados-local.ts / atividades-local.ts),
// então NÃO importamos expo-sqlite aqui — isso evita puxar o módulo wasm (wa-sqlite) no bundle web.

export function getDb(): Promise<never> {
  return Promise.reject(new Error('SQLite indisponível na web (use o fallback localStorage).'));
}
