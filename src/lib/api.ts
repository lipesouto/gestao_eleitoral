import axios from 'axios';

import { API_BASE_URL, API_PREFIX } from './config';
import { useAuthStore } from '@/stores/auth';

export type ApiUser = {
  id: number;
  nome: string;
  email: string;
  tipo: string;
  status: string;
  telefone?: string | null;
  municipio?: string | null;
  uf?: string | null;
};

export const api = axios.create({
  baseURL: API_BASE_URL + API_PREFIX,
  timeout: 15000,
});

// Injeta o Bearer token (lido do store) em toda requisição.
api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Token inválido/expirado (401): encerra a sessão para forçar novo login.
// Evita o app ficar "logado" com um token que o servidor rejeita — sintoma:
// dashboard vazio e cadastros presos em "Pendente".
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isLogin = (error?.config?.url ?? '').includes('/auth/login');
    if (axios.isAxiosError(error) && error.response?.status === 401 && !isLogin) {
      void useAuthStore.getState().signOut();
    }
    return Promise.reject(error);
  }
);

type LoginResponse = {
  success: boolean;
  token: string;
  expires_in: number;
  user: ApiUser;
};

export async function loginRequest(email: string, senha: string): Promise<LoginResponse> {
  const { data } = await api.post<LoginResponse>('/auth/login.php', { email, senha });
  return data;
}

export async function fetchMe(): Promise<ApiUser> {
  const { data } = await api.get<{ success: boolean; user: ApiUser }>('/me.php');
  return data.user;
}

/** Extrai uma mensagem de erro amigável de uma falha do axios. */
export function apiErrorMessage(err: unknown, fallback = 'Algo deu errado. Tente novamente.'): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as { error?: string } | undefined;
    if (data?.error) return data.error;
    if (err.code === 'ECONNABORTED') return 'Tempo de conexão esgotado.';
    if (!err.response) return 'Sem conexão com o servidor.';
  }
  return fallback;
}
