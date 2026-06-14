import { api } from './api';

export type LocalVotacao = {
  local: string;
  zona: string;
  secao: string;
  secoes: string | null;
  bairro: string | null;
  endereco: string | null;
  municipio: string | null;
  uf: string | null;
};

/**
 * Sugere até 5 locais de votação (com zona/seção) a partir do CEP/município/bairro.
 * Reproduz a base do site (assets/data/locais_votacao_rj_lookup.json) via a API.
 */
export async function buscarLocais(params: {
  cep?: string;
  municipio?: string;
  bairro?: string;
}): Promise<LocalVotacao[]> {
  const { data } = await api.get<{ locais: LocalVotacao[] }>('/locais-votacao.php', {
    params,
  });
  return data.locais;
}
