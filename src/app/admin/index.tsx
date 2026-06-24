import { Stack, useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type HubItem = {
  emoji: string;
  title: string;
  desc: string;
  route?: string; // sem route = "em breve"
};

const ITEMS: HubItem[] = [
  { emoji: '📊', title: 'Dashboard', desc: 'Panorama global e ranking de líderes', route: '/admin/dashboard' },
  { emoji: '🎯', title: 'Metas', desc: 'Metas por município e progresso', route: '/admin/metas' },
  { emoji: '👤', title: 'Líderes e usuários', desc: 'Criar/editar, supervisionar líderes', route: '/admin/usuarios' },
  { emoji: '📣', title: 'Mensagens', desc: 'Enviar broadcast aos líderes', route: '/admin/mensagens' },
  { emoji: '🗂️', title: 'Liderados', desc: 'Ver/editar/atribuir de qualquer líder', route: '/admin/liderados' },
  { emoji: '🗳️', title: 'Situação eleitoral', desc: 'Validar situação dos líderes', route: '/admin/situacao' },
  { emoji: '🗺️', title: 'Mapa de liderados', desc: 'Pontos dos liderados por CEP', route: '/admin/mapa-liderados' },
  { emoji: '📍', title: 'Mapa de líderes', desc: 'Líderes e total de liderados', route: '/admin/mapa-lideres' },
];

export default function AdminHubScreen() {
  const theme = useTheme();
  const router = useRouter();

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <Stack.Screen options={{ title: 'Gestão' }} />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.intro, { color: theme.textSecondary }]}>
          Área administrativa. Funções pesadas (relatórios, configurações) seguem no site.
        </Text>
        {ITEMS.map((item) => {
          const enabled = !!item.route;
          return (
            <Pressable
              key={item.title}
              disabled={!enabled}
              onPress={() => item.route && router.push(item.route as never)}
              style={({ pressed }) => [
                styles.card,
                { backgroundColor: theme.backgroundElement, opacity: !enabled ? 0.55 : pressed ? 0.8 : 1 },
              ]}>
              <Text style={styles.emoji}>{item.emoji}</Text>
              <View style={styles.cardBody}>
                <Text style={[styles.cardTitle, { color: theme.text }]}>{item.title}</Text>
                <Text style={[styles.cardDesc, { color: theme.textSecondary }]}>{item.desc}</Text>
              </View>
              {enabled ? (
                <Text style={[styles.arrow, { color: theme.textSecondary }]}>›</Text>
              ) : (
                <Text style={[styles.soon, { color: theme.textSecondary }]}>em breve</Text>
              )}
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: Spacing.three, gap: Spacing.two },
  intro: { fontSize: 13, paddingHorizontal: Spacing.one, paddingBottom: Spacing.two },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    borderRadius: Spacing.three,
    padding: Spacing.three,
  },
  emoji: { fontSize: 26 },
  cardBody: { flex: 1, gap: 2 },
  cardTitle: { fontSize: 16, fontWeight: '700' },
  cardDesc: { fontSize: 13 },
  arrow: { fontSize: 26, fontWeight: '300' },
  soon: { fontSize: 11, fontStyle: 'italic' },
});
