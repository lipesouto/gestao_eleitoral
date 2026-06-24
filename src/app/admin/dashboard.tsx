import { useQuery } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { getAdminDashboard } from '@/lib/admin';
import { apiErrorMessage } from '@/lib/api';

const PRIMARY = '#D0E332';

export default function AdminDashboardScreen() {
  const theme = useTheme();
  const { data, isLoading, isError, error, refetch, isRefetching } = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: getAdminDashboard,
  });

  const metaTotal = data?.metas.meta_total ?? 0;
  const progresso = metaTotal > 0 ? Math.min(100, Math.round(((data?.total_liderados ?? 0) / metaTotal) * 100)) : null;

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <Stack.Screen options={{ title: 'Painel admin' }} />
      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator color={PRIMARY} />
        </View>
      ) : isError ? (
        <View style={styles.center}>
          <Text style={styles.error}>{apiErrorMessage(error)}</Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={PRIMARY} />}>
          <View style={styles.statsRow}>
            <Stat label="Total" value={data?.total_liderados ?? 0} theme={theme} />
            <Stat label="Hoje" value={data?.hoje ?? 0} theme={theme} />
          </View>
          <View style={styles.statsRow}>
            <Stat label="Semana" value={data?.semana ?? 0} theme={theme} />
            <Stat label="Líderes" value={data?.total_lideres ?? 0} theme={theme} />
          </View>

          <Text style={[styles.section, { color: theme.textSecondary }]}>Top 5 líderes</Text>
          <View style={[styles.card, { backgroundColor: theme.backgroundElement }]}>
            {(data?.top_lideres ?? []).length === 0 ? (
              <Text style={{ color: theme.textSecondary }}>Sem líderes ainda.</Text>
            ) : (
              data?.top_lideres.map((l, i) => (
                <View key={l.id} style={styles.rankRow}>
                  <Text style={[styles.rankPos, { color: theme.textSecondary }]}>{i + 1}º</Text>
                  <Text style={[styles.rankName, { color: theme.text }]} numberOfLines={1}>
                    {l.nome}
                  </Text>
                  <Text style={[styles.rankTotal, { color: PRIMARY }]}>{l.total}</Text>
                </View>
              ))
            )}
          </View>

          <Text style={[styles.section, { color: theme.textSecondary }]}>Metas</Text>
          <View style={[styles.card, { backgroundColor: theme.backgroundElement }]}>
            <Text style={[styles.metaText, { color: theme.text }]}>
              {data?.metas.quantidade ?? 0} meta(s) · alvo total: {metaTotal} liderados
            </Text>
            {progresso != null && (
              <>
                <View style={styles.progressTrack}>
                  <View style={[styles.progressFill, { width: `${progresso}%` }]} />
                </View>
                <Text style={[styles.metaSub, { color: theme.textSecondary }]}>{progresso}% do alvo total</Text>
              </>
            )}
          </View>
        </ScrollView>
      )}
    </View>
  );
}

function Stat({
  label,
  value,
  theme,
}: {
  label: string;
  value: number;
  theme: ReturnType<typeof useTheme>;
}) {
  return (
    <View style={[styles.stat, { backgroundColor: theme.backgroundElement }]}>
      <Text style={[styles.statValue, { color: theme.text }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: theme.textSecondary }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.five },
  error: { color: '#E5484D', fontSize: 14, textAlign: 'center' },
  content: { padding: Spacing.three, gap: Spacing.two },
  statsRow: { flexDirection: 'row', gap: Spacing.two },
  stat: { flex: 1, borderRadius: Spacing.three, paddingVertical: Spacing.four, alignItems: 'center', gap: 2 },
  statValue: { fontSize: 30, fontWeight: '800' },
  statLabel: { fontSize: 13 },
  section: { fontSize: 13, fontWeight: '700', textTransform: 'uppercase', marginTop: Spacing.three },
  card: { borderRadius: Spacing.three, padding: Spacing.three, gap: Spacing.two },
  rankRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  rankPos: { width: 28, fontSize: 14, fontWeight: '700' },
  rankName: { flex: 1, fontSize: 15, fontWeight: '600' },
  rankTotal: { fontSize: 16, fontWeight: '800' },
  metaText: { fontSize: 15, fontWeight: '600' },
  metaSub: { fontSize: 12 },
  progressTrack: { height: 10, borderRadius: 5, backgroundColor: '#00000022', overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: PRIMARY, borderRadius: 5 },
});
