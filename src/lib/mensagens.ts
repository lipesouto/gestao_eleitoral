import { api } from './api';

export type Mensagem = {
  id: number;
  remetente_id: number | null;
  remetente_nome: string | null;
  mensagem: string;
  tipo: 'individual' | 'broadcast';
  lida: boolean;
  data_envio: string | null;
};

export async function listMensagens(): Promise<Mensagem[]> {
  const { data } = await api.get<{ mensagens: Mensagem[] }>('/mensagens.php');
  return data.mensagens;
}

export async function countNaoLidas(): Promise<number> {
  const { data } = await api.get<{ nao_lidas: number }>('/mensagens.php', { params: { count: 1 } });
  return data.nao_lidas;
}

export async function marcarLida(id: number): Promise<void> {
  await api.post('/mensagens.php', { id, lida: true });
}

export async function responderMensagem(responderA: number, mensagem: string): Promise<Mensagem> {
  const { data } = await api.post<{ mensagem: Mensagem }>('/mensagens.php', {
    responder_a: responderA,
    mensagem,
  });
  return data.mensagem;
}
