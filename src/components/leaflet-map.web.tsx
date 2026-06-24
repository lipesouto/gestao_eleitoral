import { StyleSheet, Text, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

// Stub web: react-native-webview não roda bem na web e o mapa (Leaflet em WebView) é nativo.
// Mantém `expo export --platform web` verde — mesmo padrão de `db.web.ts`.
type Props = { pontos?: unknown[]; kind?: string; loading?: boolean };

export type MapaKind = 'liderado' | 'lider';
export type MapaPonto = Record<string, unknown>;

export function LeafletMap(_props: Props) {
  const theme = useTheme();
  return (
    <View style={[styles.fill, styles.center, { backgroundColor: theme.background }]}>
      <Text style={[styles.text, { color: theme.textSecondary }]}>
        O mapa está disponível no aplicativo (Android/iOS).
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center' },
  text: { padding: Spacing.four, textAlign: 'center', fontSize: 14 },
});
