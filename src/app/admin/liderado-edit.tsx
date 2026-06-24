import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import {
  deleteLideradoAdmin,
  getLideradoAdmin,
  listLideresParaMensagem,
  updateLideradoAdmin,
} from '@/lib/admin';
import { apiErrorMessage } from '@/lib/api';

const PRIMARY = '#D0E332';
const DANGER = '#E5484D';

export default function LideradoEditScreen() {
  const theme = useTheme();
  const router = useRouter();
  const qc = useQueryClient();
  const params = useLocalSearchParams<{ id?: string }>();
  const id = typeof params.id === 'string' ? Number(params.id) : 0;

  const detail = useQuery({ queryKey: ['admin-liderado', id], queryFn: () => getLideradoAdmin(id), enabled: id > 0 });
  const lideres = useQuery({ queryKey: ['admin-lideres'], queryFn: listLideresParaMensagem });

  const [f, setF] = useState({ nome: '', whatsapp: '', cpf: '', municipio: '', uf: '', zona: '', secao: '', endereco: '' });
  const [liderId, setLiderId] = useState(0);
  const [erro, setErro] = useState<string | null>(null);
  const set = (k: keyof typeof f) => (v: string) => setF((p) => ({ ...p, [k]: v }));

  useEffect(() => {
    const d = detail.data;
    if (d) {
      setF({
        nome: d.nome ?? '',
        whatsapp: d.whatsapp ?? '',
        cpf: d.cpf ?? '',
        municipio: d.municipio ?? '',
        uf: d.uf ?? '',
        zona: d.zona ?? '',
        secao: d.secao ?? '',
        endereco: d.endereco ?? '',
      });
      setLiderId(d.lider_id);
    }
  }, [detail.data]);

  const salvar = useMutation({
    mutationFn: () =>
      updateLideradoAdmin(id, {
        nome: f.nome.trim(),
        whatsapp: f.whatsapp.trim(),
        cpf: f.cpf.trim() || undefined,
        municipio: f.municipio.trim() || undefined,
        uf: f.uf.trim() || undefined,
        zona: f.zona.trim() || undefined,
        secao: f.secao.trim() || undefined,
        endereco: f.endereco.trim() || undefined,
        lider_id: liderId,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-liderados'] });
      router.back();
    },
    onError: (e) => setErro(apiErrorMessage(e)),
  });

  const excluir = useMutation({
    mutationFn: () => deleteLideradoAdmin(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-liderados'] });
      router.back();
    },
    onError: (e) => setErro(apiErrorMessage(e)),
  });

  const confirmarExcluir = () =>
    Alert.alert('Excluir liderado', 'Tem certeza? Esta ação não pode ser desfeita.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Excluir', style: 'destructive', onPress: () => excluir.mutate() },
    ]);

  if (id > 0 && detail.isLoading) {
    return (
      <View style={[styles.container, styles.center, { backgroundColor: theme.background }]}>
        <Stack.Screen options={{ title: 'Liderado' }} />
        <ActivityIndicator color={PRIMARY} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <Stack.Screen options={{ title: 'Editar liderado' }} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Field label="Nome" value={f.nome} onChange={set('nome')} theme={theme} autoCapitalize="words" />
        <Field label="WhatsApp" value={f.whatsapp} onChange={set('whatsapp')} theme={theme} keyboardType="phone-pad" />
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Field label="CPF" value={f.cpf} onChange={set('cpf')} theme={theme} />
          </View>
          <View style={{ flex: 1 }}>
            <Field label="Município" value={f.municipio} onChange={set('municipio')} theme={theme} />
          </View>
        </View>
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Field label="Zona" value={f.zona} onChange={set('zona')} theme={theme} keyboardType="number-pad" />
          </View>
          <View style={{ flex: 1 }}>
            <Field label="Seção" value={f.secao} onChange={set('secao')} theme={theme} keyboardType="number-pad" />
          </View>
          <View style={{ flex: 1 }}>
            <Field label="UF" value={f.uf} onChange={set('uf')} theme={theme} autoCapitalize="characters" maxLength={2} />
          </View>
        </View>
        <Field label="Endereço" value={f.endereco} onChange={set('endereco')} theme={theme} />

        <Text style={[styles.label, { color: theme.textSecondary }]}>Líder responsável (reatribuir)</Text>
        <View style={styles.chips}>
          {(lideres.data ?? []).map((l) => {
            const active = liderId === l.id;
            return (
              <Pressable
                key={l.id}
                onPress={() => setLiderId(l.id)}
                style={[styles.chip, { borderColor: active ? PRIMARY : theme.backgroundSelected, backgroundColor: active ? PRIMARY : 'transparent' }]}>
                <Text style={{ color: active ? '#0D6343' : theme.text, fontSize: 13, fontWeight: '600' }}>{l.nome}</Text>
              </Pressable>
            );
          })}
        </View>

        {erro && <Text style={styles.erro}>{erro}</Text>}

        <Pressable
          onPress={() => salvar.mutate()}
          disabled={salvar.isPending}
          style={({ pressed }) => [styles.save, { backgroundColor: PRIMARY, opacity: salvar.isPending || pressed ? 0.7 : 1 }]}>
          {salvar.isPending ? <ActivityIndicator color="#0D6343" /> : <Text style={styles.saveText}>Salvar</Text>}
        </Pressable>
        <Pressable onPress={confirmarExcluir} style={styles.delBtn}>
          <Text style={styles.delText}>Excluir liderado</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

function Field({
  label,
  value,
  onChange,
  theme,
  autoCapitalize = 'none',
  keyboardType = 'default',
  maxLength,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  theme: ReturnType<typeof useTheme>;
  autoCapitalize?: 'none' | 'words' | 'characters' | 'sentences';
  keyboardType?: 'default' | 'phone-pad' | 'number-pad';
  maxLength?: number;
}) {
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: theme.textSecondary }]}>{label}</Text>
      <TextInput
        style={[styles.input, { color: theme.text, borderColor: theme.backgroundSelected }]}
        value={value}
        onChangeText={onChange}
        autoCapitalize={autoCapitalize}
        keyboardType={keyboardType}
        maxLength={maxLength}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center' },
  content: { padding: Spacing.four, gap: Spacing.two, paddingBottom: Spacing.six },
  field: { gap: Spacing.one },
  label: { fontSize: 13, fontWeight: '600', marginTop: Spacing.two },
  input: {
    borderWidth: 1,
    borderRadius: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + 2,
    fontSize: 16,
  },
  row: { flexDirection: 'row', gap: Spacing.two },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: Spacing.three, paddingVertical: Spacing.one + 2 },
  erro: { color: DANGER, fontSize: 14, textAlign: 'center', marginTop: Spacing.two },
  save: { borderRadius: Spacing.two, paddingVertical: Spacing.three, alignItems: 'center', marginTop: Spacing.four },
  saveText: { color: '#0D6343', fontSize: 16, fontWeight: '800' },
  delBtn: { alignItems: 'center', padding: Spacing.three, marginTop: Spacing.two },
  delText: { color: DANGER, fontSize: 14, fontWeight: '700' },
});
