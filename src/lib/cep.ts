// Consulta de CEP via ViaCEP (serviço público, fora da nossa API).

export type CepResult = {
  cep: string;
  logradouro: string;
  bairro: string;
  localidade: string; // município
  uf: string;
};

export function onlyDigits(value: string): string {
  return value.replace(/\D/g, '');
}

export async function lookupCep(cepRaw: string): Promise<CepResult | null> {
  const cep = onlyDigits(cepRaw);
  if (cep.length !== 8) return null;
  try {
    const res = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
    if (!res.ok) return null;
    const data = (await res.json()) as CepResult & { erro?: boolean };
    if (data.erro) return null;
    return data;
  } catch {
    return null;
  }
}
