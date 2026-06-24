import { api, type ApiUser } from './api';
import type { Atividade } from './atividades';
import type { Liderado, LideradoInput, SituacaoEleitoral } from './liderados';

export type TopLider = { id: number; nome: string; total: number };

export type AdminDashboard = {
  total_liderados: number;
  hoje: number;
  semana: number;
  total_lideres: number;
  top_lideres: TopLider[];
  metas: { quantidade: number; meta_total: number };
};

export async function getAdminDashboard(): Promise<AdminDashboard> {
  const { data } = await api.get<{ dashboard: AdminDashboard }>('/admin/dashboard.php');
  return data.dashboard;
}

/** True para admin (e 'teste', que é admin somente-leitura). */
export function isAdminTipo(tipo: string | undefined | null): boolean {
  return tipo === 'admin' || tipo === 'teste';
}

// ---------- Metas ----------
export type Meta = {
  id: number;
  municipio: string;
  quantidade: number;
  total: number;
  percentual: number;
};

export async function listMetas(): Promise<Meta[]> {
  const { data } = await api.get<{ metas: Meta[] }>('/admin/metas.php');
  return data.metas;
}

export async function upsertMeta(municipio: string, quantidade: number): Promise<Meta> {
  const { data } = await api.post<{ meta: Meta }>('/admin/metas.php', { municipio, quantidade });
  return data.meta;
}

export async function deleteMeta(id: number): Promise<void> {
  await api.delete('/admin/metas.php', { params: { id } });
}

// ---------- Mensagens (broadcast) ----------
export type LiderBasic = { id: number; nome: string };

export async function listLideresParaMensagem(): Promise<LiderBasic[]> {
  const { data } = await api.get<{ lideres: LiderBasic[] }>('/admin/mensagens.php');
  return data.lideres;
}

export async function enviarBroadcast(input: {
  tipo_envio: 'todos' | 'especifico';
  lideres: number[];
  mensagem: string;
}): Promise<number> {
  const { data } = await api.post<{ enviados: number }>('/admin/mensagens.php', input);
  return data.enviados;
}

// ---------- Usuários ----------
export type Usuario = ApiUser;

export type UsuarioInput = {
  nome: string;
  email: string;
  senha?: string;
  tipo: 'admin' | 'lider' | 'teste';
  status?: 'ativo' | 'bloqueado';
  telefone?: string;
  municipio?: string;
  uf?: string;
};

export async function listUsuarios(q?: string, tipo?: string): Promise<Usuario[]> {
  const { data } = await api.get<{ usuarios: Usuario[] }>('/admin/usuarios.php', {
    params: { q: q || undefined, tipo: tipo || undefined },
  });
  return data.usuarios;
}

export async function getUsuario(id: number): Promise<Usuario> {
  const { data } = await api.get<{ usuario: Usuario }>('/admin/usuarios.php', { params: { id } });
  return data.usuario;
}

export async function createUsuario(input: UsuarioInput): Promise<Usuario> {
  const { data } = await api.post<{ usuario: Usuario }>('/admin/usuarios.php', input);
  return data.usuario;
}

export async function updateUsuario(id: number, input: Partial<UsuarioInput>): Promise<Usuario> {
  const { data } = await api.put<{ usuario: Usuario }>('/admin/usuarios.php', input, { params: { id } });
  return data.usuario;
}

// ---------- Supervisão do líder ----------
export type Reuniao = { id: number; data_reuniao: string | null; descricao: string; quantidade_liderados: number };
export type Combustivel = { id: number; valor: number; kilometragem: number; km_rodados: number; data_ajuda: string | null };

export type LiderSupervisao = {
  lider: Usuario;
  stats: { hoje: number; semana: number; total: number };
  reunioes: Reuniao[];
  combustivel: Combustivel[];
  atividades: Atividade[];
};

export async function getLiderSupervisao(id: number): Promise<LiderSupervisao> {
  const { data } = await api.get<LiderSupervisao & { success: boolean }>('/admin/lider.php', {
    params: { id },
  });
  return data;
}

export async function addCombustivel(liderId: number, valor: number, kilometragem: number): Promise<void> {
  await api.post('/admin/combustivel.php', { lider_id: liderId, valor, kilometragem });
}

// ---------- Liderados (admin / global) ----------
export type LideradoAdmin = Liderado & { lider_id: number; lider_nome: string | null };

export async function listLideradosAdmin(params: { q?: string; lider?: number; municipio?: string }): Promise<LideradoAdmin[]> {
  const { data } = await api.get<{ liderados: LideradoAdmin[] }>('/admin/liderados.php', { params });
  return data.liderados;
}

export async function getLideradoAdmin(id: number): Promise<LideradoAdmin> {
  const { data } = await api.get<{ liderado: LideradoAdmin }>('/admin/liderados.php', { params: { id } });
  return data.liderado;
}

export async function updateLideradoAdmin(
  id: number,
  input: Partial<LideradoInput> & { lider_id?: number },
): Promise<LideradoAdmin> {
  const { data } = await api.put<{ liderado: LideradoAdmin }>('/admin/liderados.php', input, { params: { id } });
  return data.liderado;
}

export async function deleteLideradoAdmin(id: number): Promise<void> {
  await api.delete('/admin/liderados.php', { params: { id } });
}

// ---------- Situação eleitoral (dos líderes) ----------
export type SituacaoLider = {
  id: number;
  nome: string;
  cpf: string | null;
  municipio: string | null;
  uf: string | null;
  situacao_eleitoral: SituacaoEleitoral;
  validada: boolean;
};

export type SituacaoResumo = Record<'nao_informado' | 'apto' | 'inapto' | 'pendente_validacao', number>;

export async function getSituacao(params: { situacao?: string; validada?: string }): Promise<{
  lideres: SituacaoLider[];
  resumo: SituacaoResumo;
}> {
  const { data } = await api.get<{ lideres: SituacaoLider[]; resumo: SituacaoResumo }>('/admin/situacao.php', {
    params,
  });
  return { lideres: data.lideres, resumo: data.resumo };
}

export async function validarSituacao(
  id: number,
  input: { situacao_eleitoral?: SituacaoEleitoral; validada?: boolean },
): Promise<SituacaoLider> {
  const { data } = await api.put<{ lider: SituacaoLider }>('/admin/situacao.php', input, { params: { id } });
  return data.lider;
}

// ---------- Mapas (admin) ----------
// lat/lng podem vir null quando a base RJ não resolve o CEP — o mapa geocodifica no cliente.
export type MapaPontoLiderado = {
  nome: string;
  lider_nome: string | null;
  municipio: string | null;
  endereco: string | null;
  cep: string | null;
  lat: number | null;
  lng: number | null;
};

export type MapaPontoLider = {
  id: number;
  nome: string;
  municipio: string | null;
  total_liderados: number;
  cep: string | null;
  lat: number | null;
  lng: number | null;
};

export async function getMapaLiderados(): Promise<MapaPontoLiderado[]> {
  const { data } = await api.get<{ pontos: MapaPontoLiderado[] }>('/admin/mapa-liderados.php');
  return data.pontos;
}

export async function getMapaLideres(): Promise<MapaPontoLider[]> {
  const { data } = await api.get<{ pontos: MapaPontoLider[] }>('/admin/mapa-lideres.php');
  return data.pontos;
}
