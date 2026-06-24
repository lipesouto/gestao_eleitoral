import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  ActivityIndicator,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { z } from 'zod';

import { SignatureField } from '@/components/signature-field';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { apiErrorMessage } from '@/lib/api';
import { lookupCep, onlyDigits } from '@/lib/cep';
import { SITUACAO_LABELS, type LideradoInput, type SituacaoEleitoral } from '@/lib/liderados';
import { localCreate, localGet, localUpdate } from '@/lib/liderados-local';
import { buscarLocais, type LocalVotacao } from '@/lib/locais';
import { syncNow } from '@/lib/sync';

const PRIMARY = '#D0E332';

const LGPD_URL = 'https://apoiadoresdrhenriquepaes.com.br/termos_lgpd.php';

const schema = z.object({
  nome: z.string().min(1, 'Informe o nome'),
  whatsapp: z.string().min(8, 'Informe o WhatsApp'),
  cpf: z.string(),
  data_nascimento: z.string(),
  mae: z.string(),
  titulo_eleitoral: z.string(),
  cep: z.string(),
  municipio: z.string(),
  uf: z.string(),
  zona: z.string(),
  secao: z.string(),
  local_votacao: z.string(),
  endereco: z.string(),
  situacao_eleitoral: z.enum(['nao_informado', 'apto', 'inapto', 'pendente_validacao']),
  biometria: z.enum(['Sim', 'Não']),
  assinatura: z.string(),
  lgpd_consent: z.boolean(),
});
type FormData = z.infer<typeof schema>;

const EMPTY: FormData = {
  nome: '',
  whatsapp: '',
  cpf: '',
  data_nascimento: '',
  mae: '',
  titulo_eleitoral: '',
  cep: '',
  municipio: '',
  uf: '',
  zona: '',
  secao: '',
  local_votacao: '',
  endereco: '',
  situacao_eleitoral: 'nao_informado',
  biometria: 'Não',
  assinatura: '',
  lgpd_consent: false,
};

const SITUACAO_OPTIONS = (Object.keys(SITUACAO_LABELS) as SituacaoEleitoral[]).map((v) => ({
  value: v,
  label: SITUACAO_LABELS[v],
}));
const BIOMETRIA_OPTIONS = [
  { value: 'Sim' as const, label: 'Sim' },
  { value: 'Não' as const, label: 'Não' },
];

function toPayload(v: FormData): LideradoInput {
  const opt = (s: string) => (s.trim() === '' ? undefined : s.trim());
  return {
    nome: v.nome.trim(),
    whatsapp: v.whatsapp.trim(),
    cpf: opt(v.cpf),
    data_nascimento: brToIso(v.data_nascimento),
    mae: opt(v.mae),
    titulo_eleitoral: opt(v.titulo_eleitoral),
    cep: opt(v.cep),
    municipio: opt(v.municipio),
    uf: opt(v.uf),
    zona: opt(v.zona),
    secao: opt(v.secao),
    local_votacao: opt(v.local_votacao),
    endereco: opt(v.endereco),
    situacao_eleitoral: v.situacao_eleitoral,
    biometria: v.biometria,
    assinatura: opt(v.assinatura),
    lgpd_consent: v.lgpd_consent,
  };
}

const keyOf = (l: LocalVotacao) => `${l.zona}|${l.secao}|${l.local}`;

// Data no formato brasileiro DD/MM/AAAA <-> ISO YYYY-MM-DD (que o banco espera).
function maskDateBr(v: string): string {
  const d = v.replace(/\D/g, '').slice(0, 8);
  if (d.length <= 2) return d;
  if (d.length <= 4) return `${d.slice(0, 2)}/${d.slice(2)}`;
  return `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}`;
}
function brToIso(br: string): string | undefined {
  const m = br.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : undefined;
}
function isoToBr(iso: string | null): string {
  if (!iso) return '';
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : iso;
}

export default function LideradoFormScreen() {
  const theme = useTheme();
  const router = useRouter();
  const qc = useQueryClient();
  const params = useLocalSearchParams<{ id?: string }>();
  const id = typeof params.id === 'string' ? Number(params.id) : null;
  const isEdit = id !== null && !Number.isNaN(id);

  const [cepLoading, setCepLoading] = useState(false);
  const [locais, setLocais] = useState<LocalVotacao[]>([]);
  const [locaisLoading, setLocaisLoading] = useState(false);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [scrollEnabled, setScrollEnabled] = useState(true);

  const {
    control,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<FormData>({ resolver: zodResolver(schema), defaultValues: EMPTY });

  const detail = useQuery({
    queryKey: ['liderado', id],
    queryFn: () => localGet(id as number),
    enabled: isEdit,
  });

  useEffect(() => {
    if (detail.data) {
      const d = detail.data;
      reset({
        nome: d.nome ?? '',
        whatsapp: d.whatsapp ?? '',
        cpf: d.cpf ?? '',
        data_nascimento: isoToBr(d.data_nascimento),
        mae: d.mae ?? '',
        titulo_eleitoral: d.titulo_eleitoral ?? '',
        cep: d.cep ?? '',
        municipio: d.municipio ?? '',
        uf: d.uf ?? '',
        zona: d.zona ?? '',
        secao: d.secao ?? '',
        local_votacao: d.local_votacao ?? '',
        endereco: d.endereco ?? '',
        situacao_eleitoral: d.situacao_eleitoral ?? 'nao_informado',
        biometria: d.biometria ?? 'Não',
        assinatura: d.assinatura ?? '',
        lgpd_consent: d.lgpd_consent,
      });
    }
  }, [detail.data, reset]);

  const mutation = useMutation({
    mutationFn: async (values: FormData) => {
      // Grava local (funciona offline). Depois tenta enviar: se offline, fica pendente.
      if (isEdit) await localUpdate(id as number, toPayload(values));
      else await localCreate(toPayload(values));
      await syncNow().catch(() => null);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['liderados'] });
      if (isEdit) qc.invalidateQueries({ queryKey: ['liderado', id] });
      router.back();
    },
    onError: (err) => setFormError(apiErrorMessage(err, 'Não foi possível salvar.')),
  });

  const onSubmit = handleSubmit((values) => {
    setFormError(null);
    if (!isEdit && !values.lgpd_consent) {
      setFormError('É necessário o consentimento LGPD para cadastrar.');
      return;
    }
    mutation.mutate(values);
  });

  const aplicarLocal = (l: LocalVotacao) => {
    setValue('zona', l.zona ?? '');
    setValue('secao', l.secao ?? '');
    setValue('local_votacao', l.local ?? '');
    if (l.municipio) setValue('municipio', l.municipio);
    if (l.uf) setValue('uf', l.uf);
    setSelectedKey(keyOf(l));
  };

  const handleCepBlur = async (cep: string) => {
    if (onlyDigits(cep).length !== 8) return;
    setCepLoading(true);
    const res = await lookupCep(cep);
    setCepLoading(false);

    let municipio = '';
    let bairro = '';
    if (res) {
      municipio = res.localidade ?? '';
      bairro = res.bairro ?? '';
      if (municipio) setValue('municipio', municipio);
      if (res.uf) setValue('uf', res.uf);
      const logr = [res.logradouro, res.bairro, res.localidade].filter(Boolean).join(', ');
      if (logr) setValue('endereco', logr);
    }

    // Sugestões de local de votação (online; offline simplesmente não sugere).
    setLocaisLoading(true);
    try {
      const list = await buscarLocais({ cep: onlyDigits(cep), municipio, bairro });
      setLocais(list);
      if (list.length > 0) aplicarLocal(list[0]); // pré-seleciona o primeiro (como no site)
    } catch {
      setLocais([]);
    } finally {
      setLocaisLoading(false);
    }
  };

  if (isEdit && detail.isLoading) {
    return (
      <View style={[styles.container, styles.center, { backgroundColor: theme.background }]}>
        <Stack.Screen options={{ title: 'Editar liderado' }} />
        <ActivityIndicator color={PRIMARY} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <Stack.Screen options={{ title: isEdit ? 'Editar liderado' : 'Novo liderado' }} />
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        scrollEnabled={scrollEnabled}>
        <Input control={control} name="nome" label="Nome *" theme={theme} error={errors.nome?.message} autoCapitalize="words" />
        <Input control={control} name="whatsapp" label="WhatsApp *" theme={theme} error={errors.whatsapp?.message} keyboardType="phone-pad" placeholder="(21) 90000-0000" />
        <Row>
          <Input control={control} name="cpf" label="CPF" theme={theme} keyboardType="numbers-and-punctuation" placeholder="000.000.000-00" flex />
          <Input control={control} name="data_nascimento" label="Nascimento" theme={theme} placeholder="DD/MM/AAAA" keyboardType="number-pad" mask={maskDateBr} flex />
        </Row>
        <Input control={control} name="mae" label="Nome da mãe" theme={theme} autoCapitalize="words" />

        <Text style={[styles.section, { color: theme.textSecondary }]}>Endereço</Text>
        <Row>
          <View style={{ flex: 1 }}>
            <Input control={control} name="cep" label="CEP" theme={theme} keyboardType="numbers-and-punctuation" placeholder="00000-000" onBlurExtra={handleCepBlur} />
          </View>
          {cepLoading && <ActivityIndicator color={PRIMARY} style={{ marginTop: 24 }} />}
        </Row>
        <Input control={control} name="endereco" label="Endereço" theme={theme} />

        <Text style={[styles.section, { color: theme.textSecondary }]}>Local de votação</Text>
        {locaisLoading && <ActivityIndicator color={PRIMARY} />}
        {locais.length > 0 && (
          <View style={styles.locais}>
            <Text style={[styles.hint, { color: theme.textSecondary }]}>
              Toque no local correto (mais próximos do CEP):
            </Text>
            {locais.map((l, i) => {
              const active = selectedKey === keyOf(l);
              return (
                <Pressable
                  key={`${keyOf(l)}-${i}`}
                  onPress={() => aplicarLocal(l)}
                  style={[
                    styles.localCard,
                    { borderColor: active ? PRIMARY : theme.backgroundSelected, backgroundColor: active ? '#D0E33218' : 'transparent' },
                  ]}>
                  <Text style={[styles.localName, { color: theme.text }]} numberOfLines={2}>
                    {i + 1}. {l.local || 'Local'}
                  </Text>
                  <Text style={[styles.localSub, { color: theme.textSecondary }]}>
                    Zona {l.zona || '-'} · Seção {l.secao || '-'}
                    {l.bairro ? ` · ${l.bairro}` : ''}
                  </Text>
                  {l.endereco ? (
                    <Text style={[styles.localSub, { color: theme.textSecondary }]} numberOfLines={1}>
                      {l.endereco}
                    </Text>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        )}
        <Row>
          <Input control={control} name="zona" label="Zona" theme={theme} keyboardType="number-pad" flex />
          <Input control={control} name="secao" label="Seção" theme={theme} keyboardType="number-pad" flex />
        </Row>
        <Input control={control} name="titulo_eleitoral" label="Título eleitoral (opcional)" theme={theme} keyboardType="number-pad" />

        <Text style={[styles.section, { color: theme.textSecondary }]}>Situação eleitoral</Text>
        <Controller
          control={control}
          name="situacao_eleitoral"
          render={({ field: { value, onChange } }) => (
            <ChipSelect options={SITUACAO_OPTIONS} value={value} onChange={onChange} theme={theme} />
          )}
        />
        <Text style={[styles.label, { color: theme.textSecondary, marginTop: Spacing.two }]}>Biometria completa</Text>
        <Controller
          control={control}
          name="biometria"
          render={({ field: { value, onChange } }) => (
            <ChipSelect options={BIOMETRIA_OPTIONS} value={value} onChange={onChange} theme={theme} />
          )}
        />

        <Text style={[styles.section, { color: theme.textSecondary }]}>Assinatura digital (opcional)</Text>
        <Controller
          control={control}
          name="assinatura"
          render={({ field: { value, onChange } }) => (
            <SignatureField
              value={value}
              onChange={onChange}
              theme={theme}
              onDrawStart={() => setScrollEnabled(false)}
              onDrawEnd={() => setScrollEnabled(true)}
            />
          )}
        />

        <Pressable
          onPress={() => void Linking.openURL(LGPD_URL).catch(() => {})}
          hitSlop={6}
          accessibilityRole="link"
          style={styles.lgpdLink}>
          <Text style={[styles.lgpdLinkText, { color: PRIMARY }]}>
            Ler os termos de tratamento de dados (LGPD)
          </Text>
        </Pressable>

        <Controller
          control={control}
          name="lgpd_consent"
          render={({ field: { value, onChange } }) => (
            <Pressable style={styles.consent} onPress={() => onChange(!value)}>
              <View style={[styles.checkbox, { borderColor: value ? PRIMARY : theme.backgroundSelected, backgroundColor: value ? PRIMARY : 'transparent' }]}>
                {value && <Text style={styles.check}>✓</Text>}
              </View>
              <Text style={[styles.consentText, { color: theme.text }]}>
                O liderado autoriza o uso dos seus dados (LGPD).
              </Text>
            </Pressable>
          )}
        />

        {formError && <Text style={styles.error}>{formError}</Text>}

        <Pressable
          onPress={onSubmit}
          disabled={mutation.isPending}
          style={({ pressed }) => [styles.submit, { backgroundColor: PRIMARY, opacity: mutation.isPending || pressed ? 0.7 : 1 }]}>
          {mutation.isPending ? (
            <ActivityIndicator color="#0D6343" />
          ) : (
            <Text style={styles.submitText}>{isEdit ? 'Salvar alterações' : 'Cadastrar liderado'}</Text>
          )}
        </Pressable>
      </ScrollView>
    </View>
  );
}

function Row({ children }: { children: React.ReactNode }) {
  return <View style={styles.row}>{children}</View>;
}

type InputProps = {
  control: ReturnType<typeof useForm<FormData>>['control'];
  name: keyof FormData;
  label: string;
  theme: ReturnType<typeof useTheme>;
  error?: string;
  flex?: boolean;
  placeholder?: string;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  keyboardType?: 'default' | 'phone-pad' | 'number-pad' | 'numbers-and-punctuation';
  maxLength?: number;
  mask?: (value: string) => string;
  onBlurExtra?: (value: string) => void;
};

function Input({ control, name, label, theme, error, flex, placeholder, autoCapitalize = 'none', keyboardType = 'default', maxLength, mask, onBlurExtra }: InputProps) {
  return (
    <View style={[styles.field, flex && { flex: 1 }]}>
      <Text style={[styles.label, { color: theme.textSecondary }]}>{label}</Text>
      <Controller
        control={control}
        name={name}
        render={({ field: { value, onChange, onBlur } }) => (
          <TextInput
            style={[styles.input, { color: theme.text, borderColor: theme.backgroundSelected }]}
            value={String(value ?? '')}
            onChangeText={(t) => onChange(mask ? mask(t) : t)}
            onBlur={() => {
              onBlur();
              onBlurExtra?.(String(value ?? ''));
            }}
            placeholder={placeholder}
            placeholderTextColor={theme.textSecondary}
            autoCapitalize={autoCapitalize}
            keyboardType={keyboardType}
            maxLength={maxLength}
          />
        )}
      />
      {error ? <Text style={styles.fieldError}>{error}</Text> : null}
    </View>
  );
}

function ChipSelect<T extends string>({
  options,
  value,
  onChange,
  theme,
}: {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  theme: ReturnType<typeof useTheme>;
}) {
  return (
    <View style={styles.chips}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            style={[
              styles.chip,
              {
                borderColor: active ? PRIMARY : theme.backgroundSelected,
                backgroundColor: active ? PRIMARY : 'transparent',
              },
            ]}>
            <Text style={{ color: active ? '#0D6343' : theme.text, fontWeight: active ? '700' : '500', fontSize: 14 }}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  chip: { borderWidth: 1, borderRadius: 999, paddingVertical: Spacing.one + 2, paddingHorizontal: Spacing.three },
  center: { alignItems: 'center', justifyContent: 'center' },
  content: { padding: Spacing.four, gap: Spacing.two, paddingBottom: Spacing.six },
  row: { flexDirection: 'row', gap: Spacing.three, alignItems: 'flex-start' },
  field: { gap: Spacing.one, flexGrow: 1 },
  label: { fontSize: 13, fontWeight: '600' },
  input: {
    borderWidth: 1,
    borderRadius: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + 2,
    fontSize: 16,
  },
  fieldError: { color: '#E5484D', fontSize: 12 },
  section: { fontSize: 13, fontWeight: '700', marginTop: Spacing.three, textTransform: 'uppercase' },
  hint: { fontSize: 13 },
  locais: { gap: Spacing.two },
  localCard: { borderWidth: 1, borderRadius: Spacing.two, padding: Spacing.three, gap: 2 },
  localName: { fontSize: 14, fontWeight: '700' },
  localSub: { fontSize: 12 },
  lgpdLink: { marginTop: Spacing.three },
  lgpdLinkText: { fontSize: 14, fontWeight: '700', textDecorationLine: 'underline' },
  consent: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, marginTop: Spacing.two },
  checkbox: { width: 24, height: 24, borderRadius: 6, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  check: { color: '#0D6343', fontSize: 15, fontWeight: '900' },
  consentText: { flex: 1, fontSize: 14 },
  error: { color: '#E5484D', fontSize: 14, textAlign: 'center', marginTop: Spacing.two },
  submit: { borderRadius: Spacing.two, paddingVertical: Spacing.three, alignItems: 'center', marginTop: Spacing.four },
  submitText: { color: '#0D6343', fontSize: 16, fontWeight: '700' },
});
