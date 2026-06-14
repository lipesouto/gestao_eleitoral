import { api } from './api';

export type Atividade = {
  id: number;
  latitude: number | null;
  longitude: number | null;
  data_hora_registro: string | null;
  descricao: string | null;
  foto_url: string | null;
  created_at: string | null;
};

export type AtividadeInput = {
  foto_base64: string;
  latitude?: number | null;
  longitude?: number | null;
  data_hora_registro?: string;
  descricao?: string;
};

export async function listAtividades(): Promise<Atividade[]> {
  const { data } = await api.get<{ atividades: Atividade[] }>('/atividades.php');
  return data.atividades;
}

export async function createAtividade(input: AtividadeInput): Promise<Atividade> {
  const { data } = await api.post<{ atividade: Atividade }>('/atividades.php', input);
  return data.atividade;
}
