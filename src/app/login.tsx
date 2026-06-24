import { zodResolver } from '@hookform/resolvers/zod';
import { Image } from 'expo-image';
import { useState, type ReactNode } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path, Rect } from 'react-native-svg';
import { z } from 'zod';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { apiErrorMessage, loginRequest } from '@/lib/api';
import { APP_VERSION_LABEL } from '@/lib/version';
import { useAuthStore } from '@/stores/auth';

const PRIMARY = '#D0E332';

const INSTAGRAM_URL = 'https://www.instagram.com/drhenriquepaes/';
const FACEBOOK_URL = 'https://www.facebook.com/perfil.henriquepaes';

const schema = z.object({
  email: z.string().min(1, 'Informe o email').email('Email inválido'),
  senha: z.string().min(1, 'Informe a senha'),
});
type FormData = z.infer<typeof schema>;

export default function LoginScreen() {
  const theme = useTheme();
  const setSession = useAuthStore((s) => s.setSession);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', senha: '' },
  });

  const onSubmit = handleSubmit(async ({ email, senha }) => {
    setServerError(null);
    try {
      const res = await loginRequest(email.trim(), senha);
      await setSession(res.token, res.user);
      // O gate em app/_layout.tsx redireciona para a área protegida.
    } catch (err) {
      setServerError(apiErrorMessage(err, 'Não foi possível entrar.'));
    }
  });

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <SafeAreaView style={styles.safe}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={styles.content}>
            <View style={styles.header}>
              <Image
                source={require('@/assets/images/icon.png')}
                style={styles.logo}
                contentFit="contain"
              />
              <Text style={[styles.title, { color: theme.text }]}>Gestão Eleitoral</Text>
              <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
                Acesso do líder de campo
              </Text>
            </View>

            <Field label="Email" error={errors.email?.message} theme={theme}>
              <Controller
                control={control}
                name="email"
                render={({ field: { onChange, onBlur, value } }) => (
                  <TextInput
                    style={[styles.input, { color: theme.text, borderColor: theme.backgroundSelected }]}
                    placeholder="seu@email.com"
                    placeholderTextColor={theme.textSecondary}
                    autoCapitalize="none"
                    autoComplete="email"
                    keyboardType="email-address"
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    editable={!isSubmitting}
                  />
                )}
              />
            </Field>

            <Field label="Senha" error={errors.senha?.message} theme={theme}>
              <Controller
                control={control}
                name="senha"
                render={({ field: { onChange, onBlur, value } }) => (
                  <TextInput
                    style={[styles.input, { color: theme.text, borderColor: theme.backgroundSelected }]}
                    placeholder="••••••••"
                    placeholderTextColor={theme.textSecondary}
                    secureTextEntry
                    autoCapitalize="none"
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    editable={!isSubmitting}
                    onSubmitEditing={onSubmit}
                  />
                )}
              />
            </Field>

            {serverError && <Text style={styles.serverError}>{serverError}</Text>}

            <Pressable
              accessibilityRole="button"
              onPress={onSubmit}
              disabled={isSubmitting}
              style={({ pressed }) => [
                styles.button,
                { backgroundColor: PRIMARY, opacity: isSubmitting || pressed ? 0.7 : 1 },
              ]}>
              {isSubmitting ? (
                <ActivityIndicator color="#0D6343" />
              ) : (
                <Text style={styles.buttonText}>Entrar</Text>
              )}
            </Pressable>

            {__DEV__ && (
              <Text style={[styles.devHint, { color: theme.textSecondary }]}>
                Dev: lider@teste.com / teste123
              </Text>
            )}
          </View>
        </KeyboardAvoidingView>
        <SocialLinks theme={theme} />
        <Text style={[styles.version, { color: theme.textSecondary }]}>{APP_VERSION_LABEL}</Text>
      </SafeAreaView>
    </View>
  );
}

function Field({
  label,
  error,
  theme,
  children,
}: {
  label: string;
  error?: string;
  theme: ReturnType<typeof useTheme>;
  children: ReactNode;
}) {
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: theme.textSecondary }]}>{label}</Text>
      {children}
      {error ? <Text style={styles.fieldError}>{error}</Text> : null}
    </View>
  );
}

function SocialLinks({ theme }: { theme: ReturnType<typeof useTheme> }) {
  const open = (url: string) => {
    void Linking.openURL(url).catch(() => {});
  };
  return (
    <View style={styles.social}>
      <Text style={[styles.socialLabel, { color: theme.textSecondary }]}>Siga o Dr. Henrique Paes</Text>
      <View style={styles.socialRow}>
        <Pressable
          accessibilityRole="link"
          accessibilityLabel="Instagram do Dr. Henrique Paes"
          hitSlop={8}
          onPress={() => open(INSTAGRAM_URL)}
          style={({ pressed }) => [
            styles.socialBtn,
            { borderColor: theme.backgroundSelected, opacity: pressed ? 0.6 : 1 },
          ]}>
          <InstagramIcon color={theme.text} />
        </Pressable>
        <Pressable
          accessibilityRole="link"
          accessibilityLabel="Facebook do Dr. Henrique Paes"
          hitSlop={8}
          onPress={() => open(FACEBOOK_URL)}
          style={({ pressed }) => [
            styles.socialBtn,
            { borderColor: theme.backgroundSelected, opacity: pressed ? 0.6 : 1 },
          ]}>
          <FacebookIcon color={theme.text} />
        </Pressable>
      </View>
    </View>
  );
}

function InstagramIcon({ color, size = 22 }: { color: string; size?: number }) {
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
      <Rect x={2} y={2} width={20} height={20} rx={5} ry={5} />
      <Path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <Path d="M17.5 6.5h.01" />
    </Svg>
  );
}

function FacebookIcon({ color, size = 22 }: { color: string; size?: number }) {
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
      <Path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
    </Svg>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safe: { flex: 1 },
  flex: { flex: 1 },
  content: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
    gap: Spacing.three,
    maxWidth: 480,
    width: '100%',
    alignSelf: 'center',
  },
  header: { gap: Spacing.two, marginBottom: Spacing.three, alignItems: 'center' },
  logo: { width: 104, height: 104, marginBottom: Spacing.two },
  title: { fontSize: 36, fontWeight: '700' },
  subtitle: { fontSize: 16 },
  field: { gap: Spacing.one },
  label: { fontSize: 14, fontWeight: '600' },
  input: {
    borderWidth: 1,
    borderRadius: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + 2,
    fontSize: 16,
  },
  fieldError: { color: '#E5484D', fontSize: 13 },
  serverError: { color: '#E5484D', fontSize: 14, textAlign: 'center' },
  button: {
    borderRadius: Spacing.two,
    paddingVertical: Spacing.three,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.two,
  },
  buttonText: { color: '#0D6343', fontSize: 16, fontWeight: '700' },
  devHint: { fontSize: 12, textAlign: 'center', marginTop: Spacing.two },
  social: { alignItems: 'center', gap: Spacing.two, paddingTop: Spacing.two },
  socialLabel: { fontSize: 13 },
  socialRow: { flexDirection: 'row', gap: Spacing.three },
  socialBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  version: { fontSize: 12, textAlign: 'center', paddingBottom: Spacing.two, opacity: 0.7 },
});
