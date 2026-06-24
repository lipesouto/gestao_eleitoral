import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { createUsuario, getUsuario, updateUsuario, type UsuarioInput } from '@/lib/admin';
import { apiErrorMessage } from '@/lib/api';

const PRIMARY = '#D0E332';
const DANGER = '#E5484D';
const TIPOS: UsuarioInput['tipo'][] = ['lider', 'admin', 'teste'];

export default function UsuarioFormScreen() {
  const theme = useTheme();
  const router = useRouter();
  const qc = useQueryClient();
  const params = useLocalSearchParams<{ id?: string }>();
  const id = typeof params.id === 'string' ? Number(params.id) : null;
  const isEdit = id !== null && !Number.isNaN(id);

  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [tipo, setTipo] = useState<UsuarioInput['tipo']>('lider');
  const [bloqueado, setBloqueado] = useState(false);
  const [telefone, setTelefone] = useState('');
  const [municipio, setMunicipio] = useState('');
  const [uf, setUf] = useState('');
  const [erro, setErro] = useState<string | null>(null);

  const detail = useQuery({ queryKey: ['admin-usuario', id], queryFn: () => getUsuario(id as number), enabled: isEdit });

  useEffect(() => {
    const u = detail.data;
    if (u) {
      setNome(u.nome ?? '');
      setEmail(u.email ?? '');
      setTipo((['lider', 'admin', 'teste'].includes(u.tipo) ? u.tipo : 'lider') as UsuarioInput['tipo']);
      setBloqueado(u.status === 'bloqueado');
      setTelefone(u.telefone ?? '');
      setMunicipio(u.municipio ?? '');
      setUf(u.uf ?? '');
    }
  }, [detail.data]);

  const mutation = useMutation({
    mutationFn: () => {
      const input: UsuarioInput = {
        nome: nome.trim(),
        email: email.trim(),
        tipo,
        status: bloqueado ? 'bloqueado' : 'ativo',
        telefone: telefone.trim() || undefined,
        municipio: municipio.trim() || undefined,
        uf: uf.trim() || undefined,
      };
      if (senha.trim() !== '') input.senha = senha;
      return isEdit ? updateUsuario(id as number, input) : createUsuario(input);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-usuarios'] });
      if (isEdit) qc.invalidateQueries({ queryKey: ['admin-usuario', id] });
      router.back();
    },
    onError: (e) => setErro(apiErrorMessage(e)),
  });

  const onSave = () => {
    setErro(null);
    if (nome.trim() === '' || email.trim() === '') {
      setErro('Nome e email são obrigatórios.');
      return;
    }
    if (!isEdit && senha.trim() === '') {
      setErro('Defina uma senha.');
      return;
    }
    mutation.mutate();
  };

  if (isEdit && detail.isLoading) {
    return (
      <View style={[styles.container, styles.center, { backgroundColor: theme.background }]}>
        <Stack.Screen options={{ title: 'Editar usuário' }} />
        <ActivityIndicator color={PRIMARY} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <Stack.Screen options={{ title: isEdit ? 'Editar usuário' : 'Novo usuário' }} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Field label="Nome *" value={nome} onChange={setNome} theme={theme} autoCapitalize="words" />
        <Field label="E-mail *" value={email} onChange={setEmail} theme={theme} keyboardType="email-address" />
        <Field
          label={isEdit ? 'Senha (deixe em branco para manter)' : 'Senha *'}
          value={senha}
          onChange={setSenha}
          theme={theme}
          secure
        />

        <Text style={[styles.label, { color: theme.textSecondary }]}>Tipo</Text>
        <View style={styles.chips}>
          {TIPOS.map((t) => {
            const active = tipo === t;
            return (
              <Pressable
                key={t}
                onPress={() => setTipo(t)}
                style={[styles.chip, { borderColor: active ? PRIMARY : theme.backgroundSelected, backgroundColor: active ? PRIMARY : 'transparent' }]}>
                <Text style={{ color: active ? '#0D6343' : theme.text, fontWeight: '600' }}>{t}</Text>
              </Pressable>
            );
          })}
        </View>

        <Pressable style={styles.toggle} onPress={() => setBloqueado((b) => !b)}>
          <View style={[styles.checkbox, { borderColor: bloqueado ? DANGER : theme.backgroundSelected, backgroundColor: bloqueado ? DANGER : 'transparent' }]}>
            {bloqueado && <Text style={styles.check}>✓</Text>}
          </View>
          <Text style={{ color: theme.text }}>Bloqueado (sem acesso)</Text>
        </Pressable>

        <Field label="Telefone" value={telefone} onChange={setTelefone} theme={theme} keyboardType="phone-pad" />
        <View style={styles.row}>
          <View style={{ flex: 2 }}>
            <Field label="Município" value={municipio} onChange={setMunicipio} theme={theme} />
          </View>
          <View style={{ flex: 1 }}>
            <Field label="UF" value={uf} onChange={setUf} theme={theme} autoCapitalize="characters" maxLength={2} />
          </View>
        </View>

        {erro && <Text style={styles.erro}>{erro}</Text>}

        <Pressable
          onPress={onSave}
          disabled={mutation.isPending}
          style={({ pressed }) => [styles.save, { backgroundColor: PRIMARY, opacity: mutation.isPending || pressed ? 0.7 : 1 }]}>
          {mutation.isPending ? <ActivityIndicator color="#0D6343" /> : <Text style={styles.saveText}>{isEdit ? 'Salvar' : 'Criar usuário'}</Text>}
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
  secure,
  autoCapitalize = 'none',
  keyboardType = 'default',
  maxLength,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  theme: ReturnType<typeof useTheme>;
  secure?: boolean;
  autoCapitalize?: 'none' | 'words' | 'characters' | 'sentences';
  keyboardType?: 'default' | 'email-address' | 'phone-pad';
  maxLength?: number;
}) {
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: theme.textSecondary }]}>{label}</Text>
      <TextInput
        style={[styles.input, { color: theme.text, borderColor: theme.backgroundSelected }]}
        value={value}
        onChangeText={onChange}
        secureTextEntry={secure}
        autoCapitalize={autoCapitalize}
        keyboardType={keyboardType}
        maxLength={maxLength}
        placeholderTextColor={theme.textSecondary}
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
  row: { flexDirection: 'row', gap: Spacing.three },
  chips: { flexDirection: 'row', gap: Spacing.two },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: Spacing.four, paddingVertical: Spacing.one + 2 },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, marginTop: Spacing.three },
  checkbox: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  check: { color: '#fff', fontSize: 14, fontWeight: '900' },
  erro: { color: DANGER, fontSize: 14, textAlign: 'center', marginTop: Spacing.two },
  save: { borderRadius: Spacing.two, paddingVertical: Spacing.three, alignItems: 'center', marginTop: Spacing.four },
  saveText: { color: '#0D6343', fontSize: 16, fontWeight: '800' },
});
