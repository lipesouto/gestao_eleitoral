import { useMutation, useQuery } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { enviarBroadcast, listLideresParaMensagem } from '@/lib/admin';
import { apiErrorMessage } from '@/lib/api';

const PRIMARY = '#D0E332';

export default function AdminMensagensScreen() {
  const theme = useTheme();
  const [todos, setTodos] = useState(true);
  const [sel, setSel] = useState<Set<number>>(new Set());
  const [msg, setMsg] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const lideres = useQuery({ queryKey: ['admin-lideres'], queryFn: listLideresParaMensagem });

  const enviar = useMutation({
    mutationFn: () =>
      enviarBroadcast({
        tipo_envio: todos ? 'todos' : 'especifico',
        lideres: [...sel],
        mensagem: msg.trim(),
      }),
    onSuccess: (n) => {
      setFeedback(`✅ Enviado para ${n} líder(es).`);
      setMsg('');
      setSel(new Set());
    },
    onError: (e) => setFeedback(apiErrorMessage(e)),
  });

  const toggle = (id: number) =>
    setSel((prev) => {
      const n = new Set(prev);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  const onEnviar = () => {
    setFeedback(null);
    if (msg.trim() === '') {
      setFeedback('Escreva a mensagem.');
      return;
    }
    if (!todos && sel.size === 0) {
      setFeedback('Escolha ao menos um líder.');
      return;
    }
    enviar.mutate();
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <Stack.Screen options={{ title: 'Mensagens' }} />

      <View style={styles.segment}>
        <Seg label="Todos os líderes" active={todos} onPress={() => setTodos(true)} theme={theme} />
        <Seg label="Escolher líderes" active={!todos} onPress={() => setTodos(false)} theme={theme} />
      </View>

      {!todos && (
        <View style={styles.lideresBox}>
          {lideres.isLoading ? (
            <ActivityIndicator color={PRIMARY} />
          ) : (
            <FlatList
              data={lideres.data}
              keyExtractor={(l) => String(l.id)}
              style={{ maxHeight: 260 }}
              ListEmptyComponent={<Text style={{ color: theme.textSecondary }}>Nenhum líder.</Text>}
              renderItem={({ item }) => {
                const checked = sel.has(item.id);
                return (
                  <Pressable onPress={() => toggle(item.id)} style={styles.liderRow}>
                    <View style={[styles.checkbox, { borderColor: checked ? PRIMARY : theme.backgroundSelected, backgroundColor: checked ? PRIMARY : 'transparent' }]}>
                      {checked && <Text style={styles.check}>✓</Text>}
                    </View>
                    <Text style={[styles.liderNome, { color: theme.text }]}>{item.nome}</Text>
                  </Pressable>
                );
              }}
            />
          )}
          <Text style={[styles.selCount, { color: theme.textSecondary }]}>{sel.size} selecionado(s)</Text>
        </View>
      )}

      <Text style={[styles.label, { color: theme.textSecondary }]}>Mensagem</Text>
      <TextInput
        style={[styles.input, { color: theme.text, borderColor: theme.backgroundSelected }]}
        placeholder="Escreva a mensagem para os líderes..."
        placeholderTextColor={theme.textSecondary}
        value={msg}
        onChangeText={setMsg}
        multiline
      />

      {feedback && <Text style={[styles.feedback, { color: theme.text }]}>{feedback}</Text>}

      <Pressable
        onPress={onEnviar}
        disabled={enviar.isPending}
        style={({ pressed }) => [styles.enviar, { backgroundColor: PRIMARY, opacity: enviar.isPending || pressed ? 0.7 : 1 }]}>
        {enviar.isPending ? (
          <ActivityIndicator color="#0D6343" />
        ) : (
          <Text style={styles.enviarText}>{todos ? 'Enviar para todos' : 'Enviar aos selecionados'}</Text>
        )}
      </Pressable>
    </View>
  );
}

function Seg({
  label,
  active,
  onPress,
  theme,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
  theme: ReturnType<typeof useTheme>;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.seg, { backgroundColor: active ? PRIMARY : theme.backgroundElement }]}>
      <Text style={{ color: active ? '#0D6343' : theme.text, fontWeight: '700', fontSize: 13 }}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: Spacing.three, gap: Spacing.two },
  segment: { flexDirection: 'row', gap: Spacing.two },
  seg: { flex: 1, paddingVertical: Spacing.two + 2, borderRadius: Spacing.two, alignItems: 'center' },
  lideresBox: { gap: Spacing.one },
  liderRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingVertical: Spacing.two },
  checkbox: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  check: { color: '#0D6343', fontSize: 14, fontWeight: '900' },
  liderNome: { fontSize: 15 },
  selCount: { fontSize: 12, textAlign: 'right' },
  label: { fontSize: 13, fontWeight: '600', marginTop: Spacing.two },
  input: {
    borderWidth: 1,
    borderRadius: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + 2,
    fontSize: 16,
    minHeight: 96,
    textAlignVertical: 'top',
  },
  feedback: { fontSize: 14, textAlign: 'center' },
  enviar: { borderRadius: Spacing.two, paddingVertical: Spacing.three, alignItems: 'center', marginTop: Spacing.two },
  enviarText: { color: '#0D6343', fontSize: 16, fontWeight: '800' },
});
