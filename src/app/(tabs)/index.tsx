import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { Spacing } from '@/constants/theme';
import { useAutoSync } from '@/hooks/use-sync';
import { useTheme } from '@/hooks/use-theme';
import { isAdminTipo } from '@/lib/admin';
import { countNaoLidas } from '@/lib/mensagens';
import { getResultados } from '@/lib/resultados';
import { useAuthStore } from '@/stores/auth';

const PRIMARY = '#D0E332';

export default function HomeScreen() {
  const theme = useTheme();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const signOut = useAuthStore((s) => s.signOut);

  const resultados = useQuery({ queryKey: ['resultados'], queryFn: getResultados });
  const naoLidas = useQuery({ queryKey: ['mensagens-count'], queryFn: countNaoLidas });
  useAutoSync(() => {
    resultados.refetch();
    naoLidas.refetch();
  });

  const r = resultados.data;

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <SafeAreaView style={styles.safe} edges={['top']}>
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.headerRow}>
            <Text style={[styles.hello, { color: theme.text, flex: 1 }]} numberOfLines={1}>
              Olá, {user?.nome ?? 'líder'} 👋
            </Text>
            <Pressable
              onPress={signOut}
              hitSlop={8}
              accessibilityLabel="Sair"
              style={({ pressed }) => [styles.signoutBtn, { opacity: pressed ? 0.55 : 1 }]}>
              <LogoutIcon color={theme.text} size={24} />
            </Pressable>
          </View>
          <Text style={[styles.sub, { color: theme.textSecondary }]}>
            {user?.municipio ? `${user.municipio}${user.uf ? `/${user.uf}` : ''}` : 'Painel do líder'}
          </Text>

          <Text style={[styles.section, { color: theme.textSecondary }]}>Meus resultados</Text>
          {resultados.isLoading ? (
            <View style={[styles.card, { backgroundColor: theme.backgroundElement }]}>
              <ActivityIndicator color={PRIMARY} />
            </View>
          ) : resultados.isError ? (
            <View style={[styles.card, { backgroundColor: theme.backgroundElement }]}>
              <Text style={{ color: theme.textSecondary }}>Resultados indisponíveis offline.</Text>
            </View>
          ) : (
            <>
              <View style={styles.statsRow}>
                <Stat label="Hoje" value={r?.hoje ?? 0} theme={theme} />
                <Stat label="Semana" value={r?.semana ?? 0} theme={theme} />
                <Stat label="Total" value={r?.total ?? 0} theme={theme} />
              </View>
              {r?.meta_municipio != null && (
                <Text style={[styles.meta, { color: theme.textSecondary }]}>
                  Meta do município ({r.municipio}): {r.meta_municipio} liderados
                </Text>
              )}
            </>
          )}

          {isAdminTipo(user?.tipo) && (
            <Pressable
              onPress={() => router.push('/admin' as never)}
              style={({ pressed }) => [styles.adminCard, { backgroundColor: PRIMARY, opacity: pressed ? 0.85 : 1 }]}>
              <Text style={styles.adminEmoji}>🛠️</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.adminTitle}>Gestão (admin)</Text>
                <Text style={styles.adminSub}>Dashboard, metas, líderes, mensagens, liderados</Text>
              </View>
              <Text style={styles.adminArrow}>›</Text>
            </Pressable>
          )}

          <Text style={[styles.section, { color: theme.textSecondary }]}>Ações</Text>
          <View style={styles.actions}>
            <Action label="Cadastrar liderado" emoji="➕" onPress={() => router.push('/liderado-form')} theme={theme} primary />
            <Action label="Registrar atividade" emoji="📷" onPress={() => router.push('/atividade-nova')} theme={theme} primary />
            <Action label="Meus liderados" emoji="👥" onPress={() => router.push('/liderados')} theme={theme} />
            <Action label="Atividades de campo" emoji="📍" onPress={() => router.push('/atividades')} theme={theme} />
            <Action label="Mensagens" emoji="✉️" onPress={() => router.push('/mensagens')} theme={theme} badge={naoLidas.data ?? 0} />
            <Action label="QR de captação" emoji="🔗" onPress={() => router.push('/qr-captacao')} theme={theme} />
          </View>
        </ScrollView>
      </SafeAreaView>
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

function LogoutIcon({ color, size = 24 }: { color: string; size?: number }) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round">
      <Path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <Path d="M16 17l5-5-5-5" />
      <Path d="M21 12H9" />
    </Svg>
  );
}

function Action({
  label,
  emoji,
  onPress,
  theme,
  primary,
  badge,
}: {
  label: string;
  emoji: string;
  onPress: () => void;
  theme: ReturnType<typeof useTheme>;
  primary?: boolean;
  badge?: number;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.action,
        {
          backgroundColor: primary ? PRIMARY : theme.backgroundElement,
          opacity: pressed ? 0.8 : 1,
        },
      ]}>
      <Text style={styles.actionEmoji}>{emoji}</Text>
      <Text style={[styles.actionLabel, { color: primary ? '#0D6343' : theme.text }]}>{label}</Text>
      {badge != null && badge > 0 && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{badge > 99 ? '99+' : badge}</Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safe: { flex: 1 },
  content: { padding: Spacing.four, gap: Spacing.two },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  signoutBtn: { padding: Spacing.one },
  hello: { fontSize: 26, fontWeight: '700' },
  sub: { fontSize: 15 },
  section: { fontSize: 13, fontWeight: '700', textTransform: 'uppercase', marginTop: Spacing.four },
  adminCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    borderRadius: Spacing.three,
    padding: Spacing.three,
    marginTop: Spacing.three,
  },
  adminEmoji: { fontSize: 26 },
  adminTitle: { color: '#0D6343', fontSize: 16, fontWeight: '800' },
  adminSub: { color: '#0D6343', fontSize: 12, opacity: 0.85 },
  adminArrow: { color: '#0D6343', fontSize: 28, fontWeight: '300' },
  card: { borderRadius: Spacing.three, padding: Spacing.four, alignItems: 'center' },
  statsRow: { flexDirection: 'row', gap: Spacing.two },
  stat: { flex: 1, borderRadius: Spacing.three, paddingVertical: Spacing.four, alignItems: 'center', gap: 2 },
  statValue: { fontSize: 34, fontWeight: '800' },
  statLabel: { fontSize: 13 },
  meta: { fontSize: 13, marginTop: Spacing.two },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  action: {
    width: '48.5%',
    borderRadius: Spacing.three,
    padding: Spacing.three,
    gap: Spacing.one,
    minHeight: 84,
    justifyContent: 'center',
  },
  actionEmoji: { fontSize: 22 },
  actionLabel: { fontSize: 15, fontWeight: '700' },
  badge: {
    position: 'absolute',
    top: Spacing.two,
    right: Spacing.two,
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    paddingHorizontal: 6,
    backgroundColor: '#E5484D',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { color: '#fff', fontSize: 12, fontWeight: '800' },
});
