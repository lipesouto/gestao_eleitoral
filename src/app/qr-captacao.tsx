import { Stack } from 'expo-router';
import { Pressable, Share, StyleSheet, Text, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { CAPTACAO_BASE_URL } from '@/lib/config';
import { useAuthStore } from '@/stores/auth';

const PRIMARY = '#D0E332';

export default function QrCaptacaoScreen() {
  const theme = useTheme();
  const user = useAuthStore((s) => s.user);

  const link = `${CAPTACAO_BASE_URL}?lider=${user?.id ?? ''}`;

  const compartilhar = async () => {
    try {
      await Share.share({
        message: `Cadastre-se como apoiador pelo link: ${link}`,
      });
    } catch {
      // usuário cancelou o compartilhamento
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <Stack.Screen options={{ title: 'QR de captação' }} />
      <View style={styles.content}>
        <Text style={[styles.title, { color: theme.text }]}>Compartilhe sua ficha de captação</Text>
        <Text style={[styles.sub, { color: theme.textSecondary }]}>
          Quem ler o QR Code ou abrir o link vai para a ficha pública já vinculada a você.
        </Text>

        <View style={styles.qrWrap}>
          {user?.id ? (
            <QRCode value={link} size={220} backgroundColor="#ffffff" />
          ) : (
            <Text style={{ color: theme.textSecondary }}>Sessão inválida.</Text>
          )}
        </View>

        <Text style={[styles.link, { color: theme.textSecondary }]} numberOfLines={2}>
          {link}
        </Text>

        <Pressable
          onPress={compartilhar}
          style={({ pressed }) => [styles.btn, { backgroundColor: PRIMARY, opacity: pressed ? 0.8 : 1 }]}>
          <Text style={styles.btnText}>Compartilhar link</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.four, gap: Spacing.three },
  title: { fontSize: 20, fontWeight: '700', textAlign: 'center' },
  sub: { fontSize: 14, textAlign: 'center' },
  qrWrap: { backgroundColor: '#fff', padding: Spacing.three, borderRadius: Spacing.three, marginVertical: Spacing.two },
  link: { fontSize: 13, textAlign: 'center' },
  btn: { borderRadius: Spacing.two, paddingVertical: Spacing.three, paddingHorizontal: Spacing.six, alignItems: 'center', marginTop: Spacing.two },
  btnText: { color: '#0D6343', fontSize: 16, fontWeight: '700' },
});
