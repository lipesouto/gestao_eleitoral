import Constants from 'expo-constants';
import { Platform } from 'react-native';

/**
 * URL base da API (origem, SEM `/api/v1`). Ordem de resolução:
 *  1. `EXPO_PUBLIC_API_BASE_URL` (definida por perfil de build no eas.json, ou .env local)
 *  2. `extra.apiBaseUrl` no app.json
 *  3. default de desenvolvimento (servidor PHP local em :8787):
 *     - Web / iOS Simulator -> 127.0.0.1
 *     - Android Emulator    -> 10.0.2.2 (alias do host)
 *     - Dispositivo físico (dev) -> IP da máquina (host do Metro), automático
 */
const fromExtra = (Constants.expoConfig?.extra as { apiBaseUrl?: string } | undefined)?.apiBaseUrl;

// Em desenvolvimento, descobre o IP do servidor Metro (o mesmo a que o dispositivo já está
// conectado), para que o app funcione em celular físico sem configurar .env.local.
function devMetroHost(): string | null {
  const c = Constants as unknown as {
    expoConfig?: { hostUri?: string };
    expoGoConfig?: { debuggerHost?: string };
  };
  const hostUri = c.expoConfig?.hostUri ?? c.expoGoConfig?.debuggerHost;
  const host = hostUri?.split(':')[0];
  return host && host !== 'localhost' && host !== '127.0.0.1' ? host : null;
}

function resolveBaseUrl(): string {
  const fromEnv = process.env.EXPO_PUBLIC_API_BASE_URL;
  if (fromEnv) return fromEnv.replace(/\/+$/, '');
  if (fromExtra) return fromExtra.replace(/\/+$/, '');

  // Dev: usa o IP da máquina (host do Metro) — funciona em dispositivo físico.
  const metroHost = devMetroHost();
  if (metroHost) return `http://${metroHost}:8787`;

  // Fallback: emulador Android (10.0.2.2) / iOS Simulator e web (127.0.0.1).
  return Platform.OS === 'android' ? 'http://10.0.2.2:8787' : 'http://127.0.0.1:8787';
}

export const API_BASE_URL = resolveBaseUrl();
export const API_PREFIX = '/api/v1';

/**
 * URL pública da ficha de captação (para o QR Code / link compartilhável).
 * Resolução: `EXPO_PUBLIC_CAPTACAO_BASE_URL` -> `extra.captacaoBaseUrl` -> placeholder.
 * O link final fica: `${CAPTACAO_BASE_URL}?lider=<id>`.
 */
const captacaoExtra = (Constants.expoConfig?.extra as { captacaoBaseUrl?: string } | undefined)
  ?.captacaoBaseUrl;

export const CAPTACAO_BASE_URL =
  process.env.EXPO_PUBLIC_CAPTACAO_BASE_URL ??
  captacaoExtra ??
  'https://apoiadoresdrhenriquepaes.com.br/cadastro_liderado.php';
