import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { listLideradosAdmin, type LideradoAdmin } from '@/lib/admin';
import { apiErrorMessage } from '@/lib/api';

const PRIMARY = '#D0E332';
const DANGER = '#E5484D';

export default function AdminLideradosScreen() {
  const theme = useTheme();
  const router = useRouter();
  const [q, setQ] = useState('');

  const { data, isLoading, isError, error, refetch, isRefetching } = useQuery({
    queryKey: ['admin-liderados', q],
    queryFn: () => listLideradosAdmin({ q: q || undefined }),
  });

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <TextInput
        style={[styles.search, { color: theme.text, backgroundColor: theme.backgroundElement }]}
        placeholder="Buscar por nome, WhatsApp ou CPF"
        placeholderTextColor={theme.textSecondary}
        value={q}
        onChangeText={setQ}
        autoCapitalize="none"
      />
      <Text style={[styles.count, { color: theme.textSecondary }]}>
        {data ? `${data.length} liderado(s) (todos os líderes)` : ''}
      </Text>

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator color={PRIMARY} />
        </View>
      ) : isError ? (
        <View style={styles.center}>
          <Text style={styles.error}>{apiErrorMessage(error)}</Text>
        </View>
      ) : (
        <FlatList
          data={data}
          keyExtractor={(l) => String(l.id)}
          contentContainerStyle={styles.list}
          onRefresh={refetch}
          refreshing={isRefetching}
          ListEmptyComponent={
            <View style={styles.center}>
              <Text style={{ color: theme.textSecondary }}>Nenhum liderado.</Text>
            </View>
          }
          renderItem={({ item }: { item: LideradoAdmin }) => (
            <Pressable
              onPress={() => router.push(`/admin/liderado-edit?id=${item.id}` as never)}
              style={[styles.row, { backgroundColor: theme.backgroundElement }]}>
              <Text style={[styles.nome, { color: theme.text }]} numberOfLines={1}>
                {item.nome}
              </Text>
              <Text style={[styles.sub, { color: theme.textSecondary }]} numberOfLines={1}>
                {item.whatsapp}
                {item.municipio ? ` · ${item.municipio}` : ''}
              </Text>
              <Text style={[styles.lider, { color: theme.textSecondary }]} numberOfLines={1}>
                Líder: {item.lider_nome ?? `#${item.lider_id}`}
              </Text>
            </Pressable>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: Spacing.three },
  search: {
    marginHorizontal: Spacing.three,
    borderRadius: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + 2,
    fontSize: 16,
  },
  count: { paddingHorizontal: Spacing.four, paddingTop: Spacing.two, fontSize: 12 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.five },
  error: { color: DANGER, fontSize: 14, textAlign: 'center' },
  list: { padding: Spacing.three, gap: Spacing.two, flexGrow: 1 },
  row: { borderRadius: Spacing.three, padding: Spacing.three, gap: 2 },
  nome: { fontSize: 16, fontWeight: '600' },
  sub: { fontSize: 13 },
  lider: { fontSize: 12, marginTop: 2 },
});
