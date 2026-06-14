import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from '@expo-google-fonts/inter';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { DarkTheme, Stack, ThemeProvider, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { cloneElement, useEffect } from 'react';
import { Text, TextInput } from 'react-native';

import { Brand, Colors } from '@/constants/theme';
import { useAuthStore } from '@/stores/auth';

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

// Tema verde da campanha para o header/navegação (react-navigation).
const navTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: Brand.accent,
    background: Colors.dark.background,
    card: Colors.dark.background,
    text: Colors.dark.text,
    border: Colors.dark.backgroundSelected,
    notification: Brand.danger,
  },
};

// Define Inter como fonte padrão de todo Text/TextInput do app.
// React 19 ignora `defaultProps` em componentes de função, então fazemos patch no
// `render` (Text/TextInput são forwardRef) injetando o fontFamily como base do estilo.
function applyInterFont() {
  const patch = (Comp: any) => {
    if (!Comp || Comp.__interPatched) return;
    const orig = Comp.render;
    if (typeof orig !== 'function') return;
    Comp.render = function (props: any, ref: any) {
      const el = orig.call(this, props, ref);
      if (!el) return el;
      return cloneElement(el, {
        style: [{ fontFamily: 'Inter_400Regular' }, el.props?.style],
      });
    };
    Comp.__interPatched = true;
  };
  patch(Text);
  patch(TextInput);
}
applyInterFont();

/** Redireciona entre área protegida e login conforme o estado da sessão. */
function useAuthGate() {
  const router = useRouter();
  const segments = useSegments();
  const token = useAuthStore((s) => s.token);
  const hydrated = useAuthStore((s) => s.hydrated);

  useEffect(() => {
    if (!hydrated) return;
    const inLogin = segments[0] === 'login';
    if (!token && !inLogin) {
      router.replace('/login');
    } else if (token && inLogin) {
      router.replace('/');
    }
  }, [hydrated, token, segments, router]);
}

export default function RootLayout() {
  const hydrate = useAuthStore((s) => s.hydrate);
  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (fontsLoaded) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [fontsLoaded]);

  useAuthGate();

  if (!fontsLoaded) {
    return null; // mantém o splash até a fonte carregar
  }

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider value={navTheme}>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="login" />
          <Stack.Screen name="liderado-form" options={{ headerShown: true, title: 'Liderado' }} />
          <Stack.Screen name="atividades" options={{ headerShown: true, title: 'Atividades' }} />
          <Stack.Screen name="atividade-nova" options={{ headerShown: true, title: 'Nova atividade' }} />
          <Stack.Screen name="mensagens" options={{ headerShown: true, title: 'Mensagens' }} />
          <Stack.Screen name="qr-captacao" options={{ headerShown: true, title: 'QR de captação' }} />
        </Stack>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
