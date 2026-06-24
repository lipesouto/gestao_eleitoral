import { Platform } from 'react-native';

import { getDb } from './db';
import type { Liderado, LideradoInput, SituacaoEleitoral } from './liderados';

export type SyncStatus = 'pending' | 'synced' | 'error';

/** Registro local de um liderado, com metadados de sincronização. */
export type LocalLiderado = {
  local_id: number;
  server_id: number | null;
  sync_status: SyncStatus;
  sync_error: string | null;
  op: 'create' | 'update';
  updated_at: string;
  // dados do liderado
  nome: string;
  whatsapp: string;
  cpf: string | null;
  data_nascimento: string | null;
  mae: string | null;
  titulo_eleitoral: string | null;
  municipio: string | null;
  uf: string | null;
  zona: string | null;
  secao: string | null;
  local_votacao: string | null;
  endereco: string | null;
  cep: string | null;
  situacao_eleitoral: SituacaoEleitoral;
  biometria: 'Sim' | 'Não';
  assinatura: string | null;
  lgpd_consent: boolean;
  created_at: string | null;
};

type NewRow = Omit<LocalLiderado, 'local_id'>;

const nowIso = () => new Date().toISOString();

// ---------------------------------------------------------------------------
// Primitivos de persistência (branch por plataforma)
// ---------------------------------------------------------------------------
const WEB_KEY = 'liderados_local';

function webLoad(): { seq: number; rows: LocalLiderado[] } {
  const raw = globalThis.localStorage?.getItem(WEB_KEY);
  if (!raw) return { seq: 0, rows: [] };
  try {
    const parsed = JSON.parse(raw);
    return { seq: parsed.seq ?? 0, rows: parsed.rows ?? [] };
  } catch {
    return { seq: 0, rows: [] };
  }
}

function webSave(state: { seq: number; rows: LocalLiderado[] }): void {
  globalThis.localStorage?.setItem(WEB_KEY, JSON.stringify(state));
}

async function loadAll(): Promise<LocalLiderado[]> {
  if (Platform.OS === 'web') {
    return webLoad().rows;
  }
  const db = await getDb();
  const rows = await db.getAllAsync<{ local_id: number; data: string }>(
    'SELECT local_id, data FROM liderados'
  );
  return rows.map((r) => ({ ...(JSON.parse(r.data) as NewRow), local_id: r.local_id }));
}

async function insert(row: NewRow): Promise<LocalLiderado> {
  if (Platform.OS === 'web') {
    const state = webLoad();
    const local_id = state.seq + 1;
    const full: LocalLiderado = { ...row, local_id };
    state.seq = local_id;
    state.rows.push(full);
    webSave(state);
    return full;
  }
  const db = await getDb();
  const res = await db.runAsync('INSERT INTO liderados (data) VALUES (?)', JSON.stringify(row));
  return { ...row, local_id: res.lastInsertRowId };
}

async function patch(localId: number, changes: Partial<LocalLiderado>): Promise<void> {
  if (Platform.OS === 'web') {
    const state = webLoad();
    const i = state.rows.findIndex((r) => r.local_id === localId);
    if (i >= 0) state.rows[i] = { ...state.rows[i], ...changes };
    webSave(state);
    return;
  }
  const db = await getDb();
  const cur = await db.getFirstAsync<{ data: string }>(
    'SELECT data FROM liderados WHERE local_id = ?',
    localId
  );
  if (!cur) return;
  const merged = { ...(JSON.parse(cur.data) as NewRow), ...changes };
  delete (merged as Partial<LocalLiderado>).local_id;
  await db.runAsync('UPDATE liderados SET data = ? WHERE local_id = ?', JSON.stringify(merged), localId);
}

async function remove(localId: number): Promise<void> {
  if (Platform.OS === 'web') {
    const state = webLoad();
    state.rows = state.rows.filter((r) => r.local_id !== localId);
    webSave(state);
    return;
  }
  const db = await getDb();
  await db.runAsync('DELETE FROM liderados WHERE local_id = ?', localId);
}

// ---------------------------------------------------------------------------
// API do repositório local (compartilhada entre plataformas)
// ---------------------------------------------------------------------------
function applyInput(base: Partial<LocalLiderado>, input: Partial<LideradoInput>): Partial<LocalLiderado> {
  const norm = (v: string | undefined) => (v === undefined || v.trim() === '' ? null : v.trim());
  const out: Partial<LocalLiderado> = { ...base };
  if (input.nome !== undefined) out.nome = input.nome.trim();
  if (input.whatsapp !== undefined) out.whatsapp = input.whatsapp.trim();
  if (input.cpf !== undefined) out.cpf = norm(input.cpf);
  if (input.data_nascimento !== undefined) out.data_nascimento = norm(input.data_nascimento);
  if (input.mae !== undefined) out.mae = norm(input.mae);
  if (input.titulo_eleitoral !== undefined) out.titulo_eleitoral = norm(input.titulo_eleitoral);
  if (input.municipio !== undefined) out.municipio = norm(input.municipio);
  if (input.uf !== undefined) out.uf = norm(input.uf);
  if (input.zona !== undefined) out.zona = norm(input.zona);
  if (input.secao !== undefined) out.secao = norm(input.secao);
  if (input.local_votacao !== undefined) out.local_votacao = norm(input.local_votacao);
  if (input.endereco !== undefined) out.endereco = norm(input.endereco);
  if (input.cep !== undefined) out.cep = norm(input.cep);
  if (input.situacao_eleitoral !== undefined) out.situacao_eleitoral = input.situacao_eleitoral;
  if (input.biometria !== undefined) out.biometria = input.biometria;
  if (input.assinatura !== undefined) out.assinatura = norm(input.assinatura);
  if (input.lgpd_consent !== undefined) out.lgpd_consent = input.lgpd_consent;
  return out;
}

export async function localList(q?: string): Promise<LocalLiderado[]> {
  let rows = await loadAll();
  if (q && q.trim() !== '') {
    const ql = q.trim().toLowerCase();
    rows = rows.filter(
      (r) =>
        r.nome.toLowerCase().includes(ql) ||
        r.whatsapp.toLowerCase().includes(ql) ||
        (r.cpf ?? '').toLowerCase().includes(ql)
    );
  }
  // pendentes/erros primeiro; depois por data desc
  return rows.sort((a, b) => {
    const rank = (s: SyncStatus) => (s === 'synced' ? 1 : 0);
    if (rank(a.sync_status) !== rank(b.sync_status)) return rank(a.sync_status) - rank(b.sync_status);
    return (b.created_at ?? '').localeCompare(a.created_at ?? '');
  });
}

export async function localGet(localId: number): Promise<LocalLiderado | null> {
  const rows = await loadAll();
  return rows.find((r) => r.local_id === localId) ?? null;
}

export async function localCreate(input: LideradoInput): Promise<LocalLiderado> {
  const row = applyInput(
    {
      server_id: null,
      sync_status: 'pending',
      sync_error: null,
      op: 'create',
      updated_at: nowIso(),
      created_at: nowIso(),
      // defaults
      cpf: null, data_nascimento: null, mae: null, titulo_eleitoral: null, municipio: null, uf: null,
      zona: null, secao: null, local_votacao: null, endereco: null, cep: null,
      situacao_eleitoral: 'nao_informado', biometria: 'Não', assinatura: null, lgpd_consent: false,
    },
    input
  ) as NewRow;
  return insert(row);
}

export async function localUpdate(localId: number, input: Partial<LideradoInput>): Promise<void> {
  const cur = await localGet(localId);
  if (!cur) return;
  const changes = applyInput({}, input);
  // se já estava sincronizado, vira atualização pendente
  changes.updated_at = nowIso();
  changes.sync_status = 'pending';
  changes.sync_error = null;
  changes.op = cur.server_id ? 'update' : 'create';
  await patch(localId, changes);
}

export async function pendingRows(): Promise<LocalLiderado[]> {
  return (await loadAll()).filter((r) => r.sync_status === 'pending');
}

export async function countPending(): Promise<number> {
  return (await loadAll()).filter((r) => r.sync_status !== 'synced').length;
}

export async function markSynced(localId: number, serverId: number): Promise<void> {
  await patch(localId, { server_id: serverId, sync_status: 'synced', sync_error: null });
}

export async function markError(localId: number, message: string): Promise<void> {
  await patch(localId, { sync_status: 'error', sync_error: message });
}

/** Insere/atualiza um liderado vindo do servidor (marcado como sincronizado). */
export async function upsertFromServer(l: Liderado): Promise<void> {
  const rows = await loadAll();
  const existing = rows.find((r) => r.server_id === l.id);
  // não sobrescreve edições locais ainda não enviadas
  if (existing && existing.sync_status !== 'synced') return;

  const data: Omit<LocalLiderado, 'local_id'> = {
    server_id: l.id,
    sync_status: 'synced',
    sync_error: null,
    op: 'update',
    updated_at: nowIso(),
    nome: l.nome,
    whatsapp: l.whatsapp,
    cpf: l.cpf,
    data_nascimento: l.data_nascimento,
    mae: l.mae,
    titulo_eleitoral: l.titulo_eleitoral,
    municipio: l.municipio,
    uf: l.uf,
    zona: l.zona,
    secao: l.secao,
    local_votacao: l.local_votacao,
    endereco: l.endereco,
    cep: l.cep,
    situacao_eleitoral: l.situacao_eleitoral,
    biometria: l.biometria,
    assinatura: l.assinatura ?? null,
    lgpd_consent: l.lgpd_consent,
    created_at: l.created_at,
  };
  if (existing) {
    await patch(existing.local_id, data);
  } else {
    await insert(data);
  }
}

/**
 * Remove cópias locais já SINCRONIZADAS cujo server_id não está mais no servidor
 * (ex.: duplicata apagada no site). Preserva registros pendentes/erro (ainda não enviados).
 */
export async function pruneSyncedNotIn(serverIds: number[]): Promise<number> {
  const set = new Set(serverIds);
  const rows = await loadAll();
  let removed = 0;
  for (const r of rows) {
    if (r.sync_status === 'synced' && r.server_id != null && !set.has(r.server_id)) {
      await remove(r.local_id);
      removed++;
    }
  }
  return removed;
}

/** Converte um registro local no payload aceito pela API. */
export function rowToInput(r: LocalLiderado): LideradoInput {
  const opt = (v: string | null) => (v === null || v === '' ? undefined : v);
  return {
    nome: r.nome,
    whatsapp: r.whatsapp,
    cpf: opt(r.cpf),
    data_nascimento: opt(r.data_nascimento),
    mae: opt(r.mae),
    titulo_eleitoral: opt(r.titulo_eleitoral),
    municipio: opt(r.municipio),
    uf: opt(r.uf),
    zona: opt(r.zona),
    secao: opt(r.secao),
    local_votacao: opt(r.local_votacao),
    endereco: opt(r.endereco),
    cep: opt(r.cep),
    situacao_eleitoral: r.situacao_eleitoral,
    biometria: r.biometria,
    assinatura: opt(r.assinatura),
    lgpd_consent: r.lgpd_consent,
  };
}
