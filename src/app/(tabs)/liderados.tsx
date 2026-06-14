import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Spacing } from '@/constants/theme';
import { useOnlineStatus, useAutoSync } from '@/hooks/use-sync';
import { useTheme } from '@/hooks/use-theme';
import { apiErrorMessage } from '@/lib/api';
import { localList, type LocalLiderado } from '@/lib/liderados-local';
import { syncNow } from '@/lib/sync';

const PRIMARY = '#D0E332';
const WARN = '#F5A623';
const DANGER = '#E5484D';
const OK = '#30A46C';

export default function LideradosScreen() {
  const theme = useTheme();
  const router = useRouter();
  const online = useOnlineStatus();
  const [q, setQ] = useState('');
  const [syncing, setSyncing] = useState(false);

  const { data, isLoading, isError, error, refetch, isRefetching } = useQuery({
    queryKey: ['liderados', q],
    queryFn: () => localList(q || undefined),
  });

  useAutoSync(() => refetch());

  const pending = (data ?? []).filter((r) => r.sync_status !== 'synced').length;

  const doSync = async () => {
    setSyncing(true);
    await syncNow();
    setSyncing(false);
    refetch();
  };

  const onRefresh = async () => {
    await syncNow();
    refetch();
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: theme.text }]}>Liderados</Text>
          <Text style={[styles.count, { color: theme.textSecondary }]}>
            {data ? `${data.length} cadastrado(s)` : ''}
          </Text>
        </View>

        <SyncBanner
          online={online}
          pending={pending}
          syncing={syncing}
          onSync={doSync}
          theme={theme}
        />

        <TextInput
          style={[styles.search, { color: theme.text, backgroundColor: theme.backgroundElement }]}
          placeholder="Buscar por nome, WhatsApp ou CPF"
          placeholderTextColor={theme.textSecondary}
          value={q}
          onChangeText={setQ}
          autoCapitalize="none"
          returnKeyType="search"
        />

        {isLoading ? (
          <View style={styles.center}>
            <ActivityIndicator color={PRIMARY} />
          </View>
        ) : isError ? (
          <View style={styles.center}>
            <Text style={styles.error}>{apiErrorMessage(error)}</Text>
            <Pressable onPress={() => refetch()} style={styles.retry}>
              <Text style={{ color: PRIMARY, fontWeight: '700' }}>Tentar novamente</Text>
            </Pressable>
          </View>
        ) : (
          <FlatList
            data={data}
            keyExtractor={(item) => String(item.local_id)}
            contentContainerStyle={styles.listContent}
            refreshControl={
              <RefreshControl refreshing={isRefetching} onRefresh={onRefresh} tintColor={PRIMARY} />
            }
            ListEmptyComponent={
              <View style={styles.center}>
                <Text style={[styles.emptyTitle, { color: theme.text }]}>Nenhum liderado ainda</Text>
                <Text style={[styles.emptyBody, { color: theme.textSecondary }]}>
                  Toque no botão + para cadastrar — funciona mesmo sem internet.
                </Text>
              </View>
            }
            renderItem={({ item }) => (
              <LideradoRow
                item={item}
                theme={theme}
                onPress={() => router.push(`/liderado-form?id=${item.local_id}`)}
              />
            )}
          />
        )}

        <Pressable
          accessibilityLabel="Novo liderado"
          onPress={() => router.push('/liderado-form')}
          style={({ pressed }) => [styles.fab, { backgroundColor: PRIMARY, opacity: pressed ? 0.85 : 1 }]}>
          <Text style={styles.fabText}>+</Text>
        </Pressable>
      </SafeAreaView>
    </View>
  );
}

function SyncBanner({
  online,
  pending,
  syncing,
  onSync,
  theme,
}: {
  online: boolean;
  pending: number;
  syncing: boolean;
  onSync: () => void;
  theme: ReturnType<typeof useTheme>;
}) {
  if (online && pending === 0) {
    return (
      <View style={[styles.banner, { backgroundColor: theme.backgroundElement }]}>
        <View style={[styles.dot, { backgroundColor: OK }]} />
        <Text style={[styles.bannerText, { color: theme.textSecondary }]}>Tudo sincronizado</Text>
      </View>
    );
  }
  return (
    <View style={[styles.banner, { backgroundColor: theme.backgroundElement }]}>
      <View style={[styles.dot, { backgroundColor: online ? WARN : DANGER }]} />
      <Text style={[styles.bannerText, { color: theme.text }]}>
        {online ? '' : 'Offline · '}
        {pending > 0 ? `${pending} pendente(s) de envio` : 'Offline'}
      </Text>
      {online && pending > 0 && (
        <Pressable onPress={onSync} disabled={syncing} style={styles.bannerBtn}>
          {syncing ? (
            <ActivityIndicator color={PRIMARY} size="small" />
          ) : (
            <Text style={{ color: PRIMARY, fontWeight: '700' }}>Sincronizar</Text>
          )}
        </Pressable>
      )}
    </View>
  );
}

function LideradoRow({
  item,
  theme,
  onPress,
}: {
  item: LocalLiderado;
  theme: ReturnType<typeof useTheme>;
  onPress: () => void;
}) {
  const status =
    item.sync_status === 'pending'
      ? { label: 'Pendente', color: WARN }
      : item.sync_status === 'error'
        ? { label: 'Erro', color: DANGER }
        : null;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        { backgroundColor: theme.backgroundElement, opacity: pressed ? 0.7 : 1 },
      ]}>
      <View style={styles.rowMain}>
        <Text style={[styles.rowName, { color: theme.text }]} numberOfLines={1}>
          {item.nome}
        </Text>
        <Text style={[styles.rowSub, { color: theme.textSecondary }]} numberOfLines={1}>
          {item.whatsapp}
          {item.municipio ? ` · ${item.municipio}${item.uf ? `/${item.uf}` : ''}` : ''}
        </Text>
      </View>
      {status && (
        <Text style={[styles.badge, { color: status.color, borderColor: status.color }]}>
          {status.label}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safe: { flex: 1 },
  header: { paddingHorizontal: Spacing.four, paddingTop: Spacing.three },
  title: { fontSize: 28, fontWeight: '700' },
  count: { fontSize: 14, marginTop: 2 },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    marginHorizontal: Spacing.four,
    marginTop: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Spacing.two,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
  bannerText: { flex: 1, fontSize: 13 },
  bannerBtn: { paddingHorizontal: Spacing.two, paddingVertical: 2 },
  search: {
    marginHorizontal: Spacing.four,
    marginTop: Spacing.three,
    borderRadius: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + 2,
    fontSize: 16,
  },
  listContent: { padding: Spacing.four, gap: Spacing.two, flexGrow: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.five, gap: Spacing.two },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: Spacing.three,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  rowMain: { flex: 1, gap: 2 },
  rowName: { fontSize: 16, fontWeight: '600' },
  rowSub: { fontSize: 13 },
  badge: { fontSize: 12, borderWidth: 1, borderRadius: 999, paddingHorizontal: Spacing.two, paddingVertical: 2 },
  emptyTitle: { fontSize: 18, fontWeight: '700' },
  emptyBody: { fontSize: 14, textAlign: 'center' },
  error: { color: DANGER, fontSize: 14, textAlign: 'center' },
  retry: { padding: Spacing.two },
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
