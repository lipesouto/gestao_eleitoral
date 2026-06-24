import axios from 'axios';
import * as Network from 'expo-network';
import { Platform } from 'react-native';

import { apiErrorMessage } from './api';
import { createAtividade } from './atividades';
import {
  atividadeToInput,
  markAtividadeError,
  markAtividadeSynced,
  pendingAtividades,
} from './atividades-local';
import { createLiderado, listLiderados, updateLiderado } from './liderados';
import {
  markError,
  markSynced,
  pendingRows,
  pruneSyncedNotIn,
  rowToInput,
  upsertFromServer,
} from './liderados-local';

export async function getOnline(): Promise<boolean> {
  if (Platform.OS === 'web') {
    return globalThis.navigator?.onLine ?? true;
  }
  try {
    const s = await Network.getNetworkStateAsync();
    // Considera offline APENAS se explicitamente desconectado. `isInternetReachable`
    // é instável (vem false/null em emulador/dispositivo mesmo com internet) e causaria
    // falso negativo, deixando os registros presos em "Pendente". Se houver conexão mas
    // sem internet real, a própria chamada HTTP falha e o item continua pendente.
    return s.isConnected !== false;
  } catch {
    return true;
  }
}

export type OnlineListener = (online: boolean) => void;

export function subscribeOnline(cb: OnlineListener): () => void {
  if (Platform.OS === 'web') {
    const on = () => cb(true);
    const off = () => cb(false);
    globalThis.addEventListener?.('online', on);
    globalThis.addEventListener?.('offline', off);
    return () => {
      globalThis.removeEventListener?.('online', on);
      globalThis.removeEventListener?.('offline', off);
    };
  }
  const sub = Network.addNetworkStateListener((state) => {
    cb(state.isConnected !== false);
  });
  return () => sub.remove();
}

export type SyncResult = { pushed: number; failed: number; pulled: number };

// Erros HTTP que não se resolvem com nova tentativa (precisam de correção do usuário).
function isPermanent(err: unknown): boolean {
  if (axios.isAxiosError(err)) {
    const s = err.response?.status;
    return s === 400 || s === 409 || s === 422;
  }
  return false;
}

async function pushPending(): Promise<{ pushed: number; failed: number }> {
  const rows = await pendingRows();
  let pushed = 0;
  let failed = 0;
  for (const r of rows) {
    try {
      const payload = rowToInput(r);
      if (r.op === 'update' && r.server_id) {
        await updateLiderado(r.server_id, payload);
        await markSynced(r.local_id, r.server_id);
      } else {
        const created = await createLiderado(payload);
        await markSynced(r.local_id, created.id);
      }
      pushed++;
    } catch (err) {
      failed++;
      if (isPermanent(err)) {
        await markError(r.local_id, apiErrorMessage(err));
      }
      // transitório (rede/5xx): permanece 'pending' para nova tentativa
    }
  }
  return { pushed, failed };
}

async function pushPendingAtividades(): Promise<{ pushed: number; failed: number }> {
  const rows = await pendingAtividades();
  let pushed = 0;
  let failed = 0;
  for (const r of rows) {
    try {
      const created = await createAtividade(atividadeToInput(r));
      await markAtividadeSynced(r.local_id, created.id);
      pushed++;
    } catch (err) {
      failed++;
      if (isPermanent(err)) {
        await markAtividadeError(r.local_id, apiErrorMessage(err));
      }
    }
  }
  return { pushed, failed };
}

async function pullServer(): Promise<number> {
  const list = await listLiderados();
  for (const l of list) {
    await upsertFromServer(l);
  }
  // Reconcilia: remove cópias locais já sincronizadas que sumiram do servidor (duplicatas apagadas).
  await pruneSyncedNotIn(list.map((l) => l.id));
  return list.length;
}

// Lock: garante que apenas UMA sincronização rode por vez. Chamadas concorrentes
// (vários ecrãs disparam syncNow ao abrir) compartilham a mesma execução — evita
// enviar o mesmo registro pendente duas vezes (que gerava duplicatas).
let syncInFlight: Promise<SyncResult | null> | null = null;

/** Envia pendências e baixa o servidor. Retorna null se estiver offline. Serializado. */
export function syncNow(): Promise<SyncResult | null> {
  if (syncInFlight) return syncInFlight;
  syncInFlight = (async () => {
    try {
      if (!(await getOnline())) return null;
      const lid = await pushPending();
      const ativ = await pushPendingAtividades();
      let pulled = 0;
      try {
        pulled = await pullServer();
      } catch {
        // pull pode falhar (token expirado/erro) — ignora, pendências já foram tentadas
      }
      return { pushed: lid.pushed + ativ.pushed, failed: lid.failed + ativ.failed, pulled };
    } finally {
      syncInFlight = null;
    }
  })();
  return syncInFlight;
}
