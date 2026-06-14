import { useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { Stack, useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { Spacing } from '@/constants/theme';
import { useAutoSync, useOnlineStatus } from '@/hooks/use-sync';
import { useTheme } from '@/hooks/use-theme';
import { localListAtividades, type LocalAtividade } from '@/lib/atividades-local';
import { syncNow } from '@/lib/sync';

const PRIMARY = '#D0E332';
const WARN = '#F5A623';
const DANGER = '#E5484D';
const OK = '#30A46C';

function formatWhen(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
}

export default function AtividadesScreen() {
  const theme = useTheme();
  const router = useRouter();
  const online = useOnlineStatus();
  const [syncing, setSyncing] = useState(false);

  const { data, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ['atividades'],
    queryFn: () => localListAtividades(),
  });

  useAutoSync(() => refetch());

  const pending = (data ?? []).filter((r) => r.sync_status !== 'synced').length;

  const doSync = async () => {
    setSyncing(true);
    await syncNow();
    setSyncing(false);
    refetch();
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <Stack.Screen options={{ title: 'Atividades de campo' }} />

      <View style={[styles.banner, { backgroundColor: theme.backgroundElement }]}>
        <View style={[styles.dot, { backgroundColor: !online ? DANGER : pending > 0 ? WARN : OK }]} />
        <Text style={[styles.bannerText, { color: theme.text }]}>
          {!online ? 'Offline' : pending > 0 ? `${pending} pendente(s) de envio` : 'Tudo sincronizado'}
        </Text>
        {online && pending > 0 && (
          <Pressable onPress={doSync} disabled={syncing}>
            {syncing ? (
              <ActivityIndicator color={PRIMARY} size="small" />
            ) : (
              <Text style={{ color: PRIMARY, fontWeight: '700' }}>Sincronizar</Text>
            )}
          </Pressable>
        )}
      </View>

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator color={PRIMARY} />
        </View>
      ) : (
        <FlatList
          data={data}
          keyExtractor={(item) => String(item.local_id)}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={PRIMARY} />}
          ListEmptyComponent={
            <View style={styles.center}>
              <Text style={[styles.emptyTitle, { color: theme.text }]}>Nenhuma atividade ainda</Text>
              <Text style={[styles.emptyBody, { color: theme.textSecondary }]}>
                Toque em + para registrar uma atividade com foto e localização.
              </Text>
            </View>
          }
          renderItem={({ item }) => <AtividadeRow item={item} theme={theme} />}
        />
      )}

      <Pressable
        accessibilityLabel="Nova atividade"
        onPress={() => router.push('/atividade-nova')}
        style={({ pressed }) => [styles.fab, { backgroundColor: PRIMARY, opacity: pressed ? 0.85 : 1 }]}>
        <Text style={styles.fabText}>+</Text>
      </Pressable>
    </View>
  );
}

function AtividadeRow({ item, theme }: { item: LocalAtividade; theme: ReturnType<typeof useTheme> }) {
  const status =
    item.sync_status === 'pending'
      ? { label: 'Pendente', color: WARN }
      : item.sync_status === 'error'
        ? { label: 'Erro', color: DANGER }
        : { label: 'Enviada', color: OK };

  return (
    <View style={[styles.row, { backgroundColor: theme.backgroundElement }]}>
      {item.foto_uri ? (
        <Image source={{ uri: item.foto_uri }} style={styles.thumb} contentFit="cover" />
      ) : (
        <View style={[styles.thumb, styles.thumbEmpty]}>
          <Text>📷</Text>
        </View>
      )}
      <View style={styles.rowMain}>
        <Text style={[styles.rowTitle, { color: theme.text }]} numberOfLines={1}>
          {item.descricao ?? 'Atividade de campo'}
        </Text>
        <Text style={[styles.rowSub, { color: theme.textSecondary }]} numberOfLines={1}>
          {formatWhen(item.data_hora_registro)}
          {item.latitude != null && item.longitude != null
            ? ` · ${item.latitude.toFixed(4)}, ${item.longitude.toFixed(4)}`
            : ' · sem GPS'}
        </Text>
      </View>
      <Text style={[styles.badge, { color: status.color, borderColor: status.color }]}>{status.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    margin: Spacing.three,
    marginBottom: 0,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Spacing.two,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
  bannerText: { flex: 1, fontSize: 13 },
  listContent: { padding: Spacing.three, gap: Spacing.two, flexGrow: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.five, gap: Spacing.two },
  row: { flexDirection: 'row', alignItems: 'center', borderRadius: Spacing.three, padding: Spacing.two, gap: Spacing.three },
  thumb: { width: 56, height: 56, borderRadius: Spacing.two },
  thumbEmpty: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#0002' },
  rowMain: { flex: 1, gap: 2 },
  rowTitle: { fontSize: 15, fontWeight: '600' },
  rowSub: { fontSize: 12 },
  badge: { fontSize: 11, borderWidth: 1, borderRadius: 999, paddingHorizontal: Spacing.two, paddingVertical: 2 },
  emptyTitle: { fontSize: 18, fontWeight: '700' },
  emptyBody: { fontSize: 14, textAlign: 'center' },
  fab: {
    position: 'absolute',
    right: Spacing.four,
    bottom: Spacing.four,
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  fabText: { color: '#0D6343', fontSize: 30, lineHeight: 34, fontWeight: '300' },
});
