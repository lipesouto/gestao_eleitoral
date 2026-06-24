import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { getSituacao, validarSituacao, type SituacaoLider } from '@/lib/admin';
import { apiErrorMessage } from '@/lib/api';
import { SITUACAO_LABELS, type SituacaoEleitoral } from '@/lib/liderados';

const PRIMARY = '#D0E332';
const OK = '#30A46C';
const WARN = '#F5A623';
const DANGER = '#E5484D';
const SITS: SituacaoEleitoral[] = ['nao_informado', 'apto', 'inapto', 'pendente_validacao'];

function corSit(s: SituacaoEleitoral): string {
  return s === 'apto' ? OK : s === 'inapto' ? DANGER : s === 'pendente_validacao' ? WARN : '#9AA';
}

export default function AdminSituacaoScreen() {
  const theme = useTheme();
  const qc = useQueryClient();
  const [filtro, setFiltro] = useState('');
  const [expanded, setExpanded] = useState<number | null>(null);

  const { data, isLoading, isError, error, refetch, isRefetching } = useQuery({
    queryKey: ['admin-situacao', filtro],
    queryFn: () => getSituacao({ situacao: filtro || undefined }),
  });

  const mut = useMutation({
    mutationFn: ({ id, input }: { id: number; input: { situacao_eleitoral?: SituacaoEleitoral; validada?: boolean } }) =>
      validarSituacao(id, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-situacao'] }),
  });

  const resumo = data?.resumo;

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={styles.resumoRow}>
        {SITS.map((s) => (
          <View key={s} style={[styles.resumo, { backgroundColor: theme.backgroundElement }]}>
            <Text style={[styles.resumoVal, { color: corSit(s) }]}>{resumo ? resumo[s] : 0}</Text>
            <Text style={[styles.resumoLab, { color: theme.textSecondary }]} numberOfLines={1}>
              {SITUACAO_LABELS[s]}
            </Text>
          </View>
        ))}
      </View>

      <View style={styles.chips}>
        <FiltroChip label="Todos" active={filtro === ''} onPress={() => setFiltro('')} theme={theme} />
        {SITS.map((s) => (
          <FiltroChip key={s} label={SITUACAO_LABELS[s]} active={filtro === s} onPress={() => setFiltro(s)} theme={theme} />
        ))}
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
          data={data?.lideres}
          keyExtractor={(l) => String(l.id)}
          contentContainerStyle={styles.list}
          onRefresh={refetch}
          refreshing={isRefetching}
          ListEmptyComponent={
            <View style={styles.center}>
              <Text style={{ color: theme.textSecondary }}>Nenhum líder.</Text>
            </View>
          }
          renderItem={({ item }) => (
            <LiderRow
              item={item}
              theme={theme}
              expanded={expanded === item.id}
              busy={mut.isPending}
              onToggle={() => setExpanded((c) => (c === item.id ? null : item.id))}
              onSet={(situacao_eleitoral) => mut.mutate({ id: item.id, input: { situacao_eleitoral } })}
              onValidar={() => mut.mutate({ id: item.id, input: { validada: !item.validada } })}
            />
          )}
        />
      )}
    </View>
  );
}

function LiderRow({
  item,
  theme,
  expanded,
  busy,
  onToggle,
  onSet,
  onValidar,
}: {
  item: SituacaoLider;
  theme: ReturnType<typeof useTheme>;
  expanded: boolean;
  busy: boolean;
  onToggle: () => void;
  onSet: (s: SituacaoEleitoral) => void;
  onValidar: () => void;
}) {
  return (
    <View style={[styles.row, { backgroundColor: theme.backgroundElement }]}>
      <Pressable onPress={onToggle} style={styles.rowHead}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.nome, { color: theme.text }]} numberOfLines={1}>
            {item.nome} {item.validada ? '✅' : ''}
          </Text>
          <Text style={[styles.sub, { color: theme.textSecondary }]} numberOfLines={1}>
            {item.municipio ?? '—'}
          </Text>
        </View>
        <Text style={[styles.badge, { color: corSit(item.situacao_eleitoral), borderColor: corSit(item.situacao_eleitoral) }]}>
          {SITUACAO_LABELS[item.situacao_eleitoral]}
        </Text>
      </Pressable>

      {expanded && (
        <View style={styles.actions}>
          <View style={styles.sitChips}>
            {SITS.map((s) => {
              const active = item.situacao_eleitoral === s;
              return (
                <Pressable
                  key={s}
                  disabled={busy}
                  onPress={() => onSet(s)}
                  style={[styles.sitChip, { borderColor: active ? corSit(s) : theme.backgroundSelected, backgroundColor: active ? corSit(s) : 'transparent' }]}>
                  <Text style={{ color: active ? '#fff' : theme.text, fontSize: 12, fontWeight: '600' }}>{SITUACAO_LABELS[s]}</Text>
                </Pressable>
              );
            })}
          </View>
          <Pressable
            disabled={busy}
            onPress={onValidar}
            style={({ pressed }) => [styles.validar, { backgroundColor: item.validada ? theme.backgroundSelected : PRIMARY, opacity: busy || pressed ? 0.7 : 1 }]}>
            <Text style={{ color: item.validada ? theme.text : '#0D6343', fontWeight: '700', fontSize: 13 }}>
              {item.validada ? 'Remover validação' : 'Marcar validado'}
            </Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

function FiltroChip({
  label,
  active,
  onPress,
  theme,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
  theme: ReturnType<typeof useTheme>;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.chip, { borderColor: active ? PRIMARY : theme.backgroundSelected, backgroundColor: active ? PRIMARY : 'transparent' }]}>
      <Text style={{ color: active ? '#0D6343' : theme.text, fontSize: 12, fontWeight: '600' }}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: Spacing.two },
  resumoRow: { flexDirection: 'row', gap: Spacing.two, paddingHorizontal: Spacing.three },
  resumo: { flex: 1, borderRadius: Spacing.two, paddingVertical: Spacing.two, alignItems: 'center' },
  resumoVal: { fontSize: 20, fontWeight: '800' },
  resumoLab: { fontSize: 10 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.one + 2, padding: Spacing.three },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: Spacing.three, paddingVertical: Spacing.one + 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.five },
  error: { color: DANGER, fontSize: 14, textAlign: 'center' },
  list: { paddingHorizontal: Spacing.three, paddingBottom: Spacing.four, gap: Spacing.two },
  row: { borderRadius: Spacing.three, padding: Spacing.three },
  rowHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  nome: { fontSize: 15, fontWeight: '600' },
  sub: { fontSize: 12 },
  badge: { fontSize: 11, borderWidth: 1, borderRadius: 999, paddingHorizontal: Spacing.two, paddingVertical: 2 },
  actions: { marginTop: Spacing.two, gap: Spacing.two },
  sitChips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.one + 2 },
  sitChip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: Spacing.two + 2, paddingVertical: Spacing.one + 1 },
  validar: { alignSelf: 'flex-start', borderRadius: Spacing.two, paddingHorizontal: Spacing.three, paddingVertical: Spacing.one + 2 },
});
