import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { create } from 'zustand';

import type { ApiUser } from '@/lib/api';

const TOKEN_KEY = 'apoiadores_token';
const USER_KEY = 'apoiadores_user';

// SecureStore não existe na web; usa localStorage como fallback para testes.
const storage = {
  get(key: string): Promise<string | null> {
    if (Platform.OS === 'web') {
      return Promise.resolve(globalThis.localStorage?.getItem(key) ?? null);
    }
    return SecureStore.getItemAsync(key);
  },
  set(key: string, value: string): Promise<void> {
    if (Platform.OS === 'web') {
      globalThis.localStorage?.setItem(key, value);
      return Promise.resolve();
    }
    return SecureStore.setItemAsync(key, value);
  },
  del(key: string): Promise<void> {
    if (Platform.OS === 'web') {
      globalThis.localStorage?.removeItem(key);
      return Promise.resolve();
    }
    return SecureStore.deleteItemAsync(key);
  },
};

type AuthState = {
  token: string | null;
  user: ApiUser | null;
  hydrated: boolean;
  /** Carrega a sessão persistida no início do app. */
  hydrate: () => Promise<void>;
  /** Salva token + usuário após login. */
  setSession: (token: string, user: ApiUser) => Promise<void>;
  /** Limpa a sessão (logout). */
  signOut: () => Promise<void>;
};

export const useAuthStore = create<AuthState>()((set) => ({
  token: null,
  user: null,
  hydrated: false,
  hydrate: async () => {
    try {
      const token = await storage.get(TOKEN_KEY);
      const userRaw = await storage.get(USER_KEY);
      set({
        token: token ?? null,
        user: userRaw ? (JSON.parse(userRaw) as ApiUser) : null,
        hydrated: true,
      });
    } catch {
      set({ token: null, user: null, hydrated: true });
    }
  },
  setSession: async (token, user) => {
    await storage.set(TOKEN_KEY, token);
    await storage.set(USER_KEY, JSON.stringify(user));
    set({ token, user });
  },
  signOut: async () => {
    await storage.del(TOKEN_KEY);
    await storage.del(USER_KEY);
    set({ token: null, user: null });
  },
}));
