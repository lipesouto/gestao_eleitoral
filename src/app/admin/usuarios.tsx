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
import { listUsuarios, type Usuario } from '@/lib/admin';
import { apiErrorMessage } from '@/lib/api';

const PRIMARY = '#D0E332';
const DANGER = '#E5484D';

const FILTROS: { key: string; label: string }[] = [
  { key: '', label: 'Todos' },
  { key: 'lider', label: 'Líderes' },
  { key: 'admin', label: 'Admins' },
  { key: 'teste', label: 'Teste' },
];

export default function AdminUsuariosScreen() {
  const theme = useTheme();
  const router = useRouter();
  const [q, setQ] = useState('');
  const [tipo, setTipo] = useState('');

  const { data, isLoading, isError, error, refetch, isRefetching } = useQuery({
    queryKey: ['admin-usuarios', q, tipo],
    queryFn: () => listUsuarios(q || undefined, tipo || undefined),
  });

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <TextInput
        style={[styles.search, { color: theme.text, backgroundColor: theme.backgroundElement }]}
        placeholder="Buscar por nome ou email"
        placeholderTextColor={theme.textSecondary}
        value={q}
        onChangeText={setQ}
        autoCapitalize="none"
      />
      <View style={styles.chips}>
        {FILTROS.map((f) => {
          const active = tipo === f.key;
          return (
            <Pressable
              key={f.key}
              onPress={() => setTipo(f.key)}
              style={[styles.chip, { borderColor: active ? PRIMARY : theme.backgroundSelected, backgroundColor: active ? PRIMARY : 'transparent' }]}>
              <Text style={{ color: active ? '#0D6343' : theme.text, fontSize: 13, fontWeight: '600' }}>{f.label}</Text>
            </Pressable>
          );
        })}
      </View>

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
          keyExtractor={(u) => String(u.id)}
          contentContainerStyle={styles.list}
          onRefresh={refetch}
          refreshing={isRefetching}
          ListEmptyComponent={
            <View style={styles.center}>
              <Text style={{ color: theme.textSecondary }}>Nenhum usuário.</Text>
            </View>
          }
          renderItem={({ item }) => <UsuarioRow item={item} theme={theme} router={router} />}
        />
      )}

      <Pressable
        onPress={() => router.push('/admin/usuario-form' as never)}
        style={({ pressed }) => [styles.fab, { backgroundColor: PRIMARY, opacity: pressed ? 0.85 : 1 }]}>
        <Text style={styles.fabText}>+</Text>
      </Pressable>
    </View>
  );
}

function UsuarioRow({
  item,
  theme,
  router,
}: {
  item: Usuario;
  theme: ReturnType<typeof useTheme>;
  router: ReturnType<typeof useRouter>;
}) {
  return (
    <View style={[styles.row, { backgroundColor: theme.backgroundElement }]}>
      <Pressable style={styles.rowMain} onPress={() => router.push(`/admin/usuario-form?id=${item.id}` as never)}>
        <View style={styles.rowHead}>
          <Text style={[styles.nome, { color: theme.text }]} numberOfLines={1}>
            {item.nome}
          </Text>
          <Text style={[styles.tipo, { color: theme.textSecondary, borderColor: theme.backgroundSelected }]}>{item.tipo}</Text>
        </View>
        <Text style={[styles.email, { color: theme.textSecondary }]} numberOfLines={1}>
          {item.email}
          {item.status === 'bloqueado' ? '  · 🚫 bloqueado' : ''}
        </Text>
      </Pressable>
      {item.tipo === 'lider' && (
        <Pressable onPress={() => router.push(`/admin/lider?id=${item.id}` as never)} style={styles.superv} hitSlop={6}>
          <Text style={{ color: PRIMARY, fontSize: 12, fontWeight: '700' }}>Supervisionar ›</Text>
        </Pressable>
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
  chips: { flexDirection: 'row', gap: Spacing.two, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: Spacing.three, paddingVertical: Spacing.one + 2 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.five },
  error: { color: DANGER, fontSize: 14, textAlign: 'center' },
  list: { padding: Spacing.three, gap: Spacing.two, flexGrow: 1 },
  row: { borderRadius: Spacing.three, padding: Spacing.three, gap: Spacing.one },
  rowMain: { gap: 2 },
  rowHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  nome: { flex: 1, fontSize: 16, fontWeight: '600' },
  tipo: { fontSize: 11, borderWidth: 1, borderRadius: 999, paddingHorizontal: Spacing.two, paddingVertical: 1 },
  email: { fontSize: 13 },
  superv: { alignSelf: 'flex-start', marginTop: Spacing.one },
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
  },
  fabText: { color: '#0D6343', fontSize: 30, lineHeight: 34, fontWeight: '300' },
});
