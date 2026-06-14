import { zodResolver } from '@hookform/resolvers/zod';
import { Image } from 'expo-image';
import { useState, type ReactNode } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { z } from 'zod';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { apiErrorMessage, loginRequest } from '@/lib/api';
import { APP_VERSION_LABEL } from '@/lib/version';
import { useAuthStore } from '@/stores/auth';

const PRIMARY = '#D0E332';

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
              <Text style={[styles.title, { color: theme.text }]}>Apoiadores</Text>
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
  version: { fontSize: 12, textAlign: 'center', paddingBottom: Spacing.two, opacity: 0.7 },
});
