import { useEffect, useRef, useState } from 'react';

import { getOnline, subscribeOnline, syncNow } from '@/lib/sync';

/** Status de conectividade reativo. */
export function useOnlineStatus(): boolean {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    let active = true;
    getOnline().then((o) => active && setOnline(o));
    const unsub = subscribeOnline((o) => active && setOnline(o));
    return () => {
      active = false;
      unsub();
    };
  }, []);
  return online;
}

/**
 * Dispara `syncNow()` ao montar e sempre que a conexão voltar.
 * Chama `onSynced` após cada sincronização bem-sucedida (para refetch da UI).
 */
export function useAutoSync(onSynced: () => void): void {
  const prevOnline = useRef(false);
  const onSyncedRef = useRef(onSynced);
  onSyncedRef.current = onSynced;

  useEffect(() => {
    let active = true;
    const run = async () => {
      const res = await syncNow();
      if (active && res) onSyncedRef.current();
    };
    run(); // tentativa inicial

    const unsub = subscribeOnline((online) => {
      if (online && !prevOnline.current) run();
      prevOnline.current = online;
    });
    return () => {
      active = false;
      unsub();
    };
  }, []);
}
