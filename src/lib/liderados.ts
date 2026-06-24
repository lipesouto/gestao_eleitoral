import { api } from './api';

export type SituacaoEleitoral = 'nao_informado' | 'apto' | 'inapto' | 'pendente_validacao';

export const SITUACAO_LABELS: Record<SituacaoEleitoral, string> = {
  nao_informado: 'Não informado',
  apto: 'Apto',
  inapto: 'Inapto',
  pendente_validacao: 'Pendente',
};

export type Liderado = {
  id: number;
  nome: string;
  whatsapp: string;
  cpf: string | null;
  data_nascimento: string | null;
  pai: string | null;
  mae: string | null;
  titulo_eleitoral: string | null;
  biometria: 'Sim' | 'Não';
  municipio: string | null;
  zona: string | null;
  secao: string | null;
  local_votacao: string | null;
  situacao_eleitoral: SituacaoEleitoral;
  uf: string | null;
  cep: string | null;
  endereco: string | null;
  lgpd_consent: boolean;
  created_at: string | null;
  assinatura?: string | null;
};

export type LideradoInput = {
  nome: string;
  whatsapp: string;
  cpf?: string;
  data_nascimento?: string;
  mae?: string;
  titulo_eleitoral?: string;
  municipio?: string;
  zona?: string;
  secao?: string;
  local_votacao?: string;
  situacao_eleitoral?: SituacaoEleitoral;
  biometria?: 'Sim' | 'Não';
  uf?: string;
  cep?: string;
  endereco?: string;
  assinatura?: string;
  lgpd_consent: boolean;
};

export async function listLiderados(q?: string): Promise<Liderado[]> {
  const { data } = await api.get<{ liderados: Liderado[] }>('/liderados.php', {
    params: q ? { q } : undefined,
  });
  return data.liderados;
}

export async function getLiderado(id: number): Promise<Liderado> {
  const { data } = await api.get<{ liderado: Liderado }>('/liderados.php', { params: { id } });
  return data.liderado;
}

export async function createLiderado(input: LideradoInput): Promise<Liderado> {
  const { data } = await api.post<{ liderado: Liderado }>('/liderados.php', input);
  return data.liderado;
}

export async function updateLiderado(id: number, input: Partial<LideradoInput>): Promise<Liderado> {
  const { data } = await api.put<{ liderado: Liderado }>('/liderados.php', input, {
    params: { id },
  });
  return data.liderado;
}
