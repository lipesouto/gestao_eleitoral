import { Platform } from 'react-native';

import type { AtividadeInput } from './atividades';
import { getDb } from './db';
import type { SyncStatus } from './liderados-local';

/** Atividade registrada localmente (foto + GPS), com metadados de sync. Push-only. */
export type LocalAtividade = {
  local_id: number;
  server_id: number | null;
  sync_status: SyncStatus;
  sync_error: string | null;
  foto_base64: string; // usado para upload
  foto_uri: string | null; // usado para exibir localmente
  latitude: number | null;
  longitude: number | null;
  descricao: string | null;
  data_hora_registro: string;
  created_at: string;
};

type NewRow = Omit<LocalAtividade, 'local_id'>;

const TABLE = 'atividades';
const WEB_KEY = 'atividades_local';
const nowIso = () => new Date().toISOString();

function webLoad(): { seq: number; rows: LocalAtividade[] } {
  const raw = globalThis.localStorage?.getItem(WEB_KEY);
  if (!raw) return { seq: 0, rows: [] };
  try {
    const p = JSON.parse(raw);
    return { seq: p.seq ?? 0, rows: p.rows ?? [] };
  } catch {
    return { seq: 0, rows: [] };
  }
}

function webSave(state: { seq: number; rows: LocalAtividade[] }): void {
  globalThis.localStorage?.setItem(WEB_KEY, JSON.stringify(state));
}

async function loadAll(): Promise<LocalAtividade[]> {
  if (Platform.OS === 'web') return webLoad().rows;
  const db = await getDb();
  const rows = await db.getAllAsync<{ local_id: number; data: string }>(
    `SELECT local_id, data FROM ${TABLE}`
  );
  return rows.map((r) => ({ ...(JSON.parse(r.data) as NewRow), local_id: r.local_id }));
}

async function insert(row: NewRow): Promise<LocalAtividade> {
  if (Platform.OS === 'web') {
    const state = webLoad();
    const local_id = state.seq + 1;
    const full: LocalAtividade = { ...row, local_id };
    state.seq = local_id;
    state.rows.push(full);
    webSave(state);
    return full;
  }
  const db = await getDb();
  const res = await db.runAsync(`INSERT INTO ${TABLE} (data) VALUES (?)`, JSON.stringify(row));
  return { ...row, local_id: res.lastInsertRowId };
}

async function patch(localId: number, changes: Partial<LocalAtividade>): Promise<void> {
  if (Platform.OS === 'web') {
    const state = webLoad();
    const i = state.rows.findIndex((r) => r.local_id === localId);
    if (i >= 0) state.rows[i] = { ...state.rows[i], ...changes };
    webSave(state);
    return;
  }
  const db = await getDb();
  const cur = await db.getFirstAsync<{ data: string }>(
    `SELECT data FROM ${TABLE} WHERE local_id = ?`,
    localId
  );
  if (!cur) return;
  const merged = { ...(JSON.parse(cur.data) as NewRow), ...changes };
  delete (merged as Partial<LocalAtividade>).local_id;
  await db.runAsync(`UPDATE ${TABLE} SET data = ? WHERE local_id = ?`, JSON.stringify(merged), localId);
}

// ---------------------------------------------------------------------------
export type NewAtividade = {
  foto_base64: string;
  foto_uri?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  descricao?: string | null;
};

export async function localListAtividades(): Promise<LocalAtividade[]> {
  const rows = await loadAll();
  return rows.sort((a, b) => {
    const rank = (s: SyncStatus) => (s === 'synced' ? 1 : 0);
    if (rank(a.sync_status) !== rank(b.sync_status)) return rank(a.sync_status) - rank(b.sync_status);
    return (b.data_hora_registro ?? '').localeCompare(a.data_hora_registro ?? '');
  });
}

export async function localCreateAtividade(a: NewAtividade): Promise<LocalAtividade> {
  const row: NewRow = {
    server_id: null,
    sync_status: 'pending',
    sync_error: null,
    foto_base64: a.foto_base64,
    foto_uri: a.foto_uri ?? null,
    latitude: a.latitude ?? null,
    longitude: a.longitude ?? null,
    descricao: a.descricao && a.descricao.trim() !== '' ? a.descricao.trim() : null,
    data_hora_registro: nowIso(),
    created_at: nowIso(),
  };
  return insert(row);
}

export async function pendingAtividades(): Promise<LocalAtividade[]> {
  return (await loadAll()).filter((r) => r.sync_status === 'pending');
}

export async function countPendingAtividades(): Promise<number> {
  return (await loadAll()).filter((r) => r.sync_status !== 'synced').length;
}

export async function markAtividadeSynced(localId: number, serverId: number): Promise<void> {
  // descarta o base64 após enviar (libera espaço); mantém o uri local para exibição
  await patch(localId, { server_id: serverId, sync_status: 'synced', sync_error: null, foto_base64: '' });
}

export async function markAtividadeError(localId: number, message: string): Promise<void> {
  await patch(localId, { sync_status: 'error', sync_error: message });
}

/** Converte um registro local no payload aceito pela API. */
export function atividadeToInput(r: LocalAtividade): AtividadeInput {
  return {
    foto_base64: r.foto_base64,
    latitude: r.latitude,
    longitude: r.longitude,
    descricao: r.descricao ?? undefined,
    // converte ISO -> "YYYY-MM-DD HH:MM:SS"
    data_hora_registro: r.data_hora_registro.replace('T', ' ').slice(0, 19),
  };
}
