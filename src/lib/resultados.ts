import { api } from './api';

export type Resultados = {
  hoje: number;
  semana: number;
  total: number;
  municipio: string | null;
  meta_municipio: number | null;
};

export async function getResultados(): Promise<Resultados> {
  const { data } = await api.get<{ resultados: Resultados }>('/resultados.php');
  return data.resultados;
}
