import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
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
import { deleteMeta, listMetas, upsertMeta } from '@/lib/admin';
import { apiErrorMessage } from '@/lib/api';

const PRIMARY = '#D0E332';
const DANGER = '#E5484D';

export default function AdminMetasScreen() {
  const theme = useTheme();
  const qc = useQueryClient();
  const [municipio, setMunicipio] = useState('');
  const [quantidade, setQuantidade] = useState('');
  const [erro, setErro] = useState<string | null>(null);

  const metas = useQuery({ queryKey: ['admin-metas'], queryFn: listMetas });

  const salvar = useMutation({
    mutationFn: () => upsertMeta(municipio.trim(), parseInt(quantidade, 10) || 0),
    onSuccess: () => {
      setMunicipio('');
      setQuantidade('');
      setErro(null);
      qc.invalidateQueries({ queryKey: ['admin-metas'] });
    },
    onError: (e) => setErro(apiErrorMessage(e)),
  });

  const excluir = useMutation({
    mutationFn: (id: number) => deleteMeta(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-metas'] }),
  });

  const onSalvar = () => {
    setErro(null);
    if (municipio.trim() === '') {
      setErro('Informe o município.');
      return;
    }
    salvar.mutate();
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <Stack.Screen options={{ title: 'Metas' }} />

      <View style={[styles.form, { backgroundColor: theme.backgroundElement }]}>
        <Text style={[styles.formTitle, { color: theme.text }]}>Definir meta por município</Text>
        <TextInput
          style={[styles.input, { color: theme.text, borderColor: theme.backgroundSelected }]}
          placeholder="Município"
          placeholderTextColor={theme.textSecondary}
          value={municipio}
          onChangeText={setMunicipio}
          autoCapitalize="words"
        />
        <View style={styles.row}>
          <TextInput
            style={[styles.input, { flex: 1, color: theme.text, borderColor: theme.backgroundSelected }]}
            placeholder="Meta (quantidade)"
            placeholderTextColor={theme.textSecondary}
            value={quantidade}
            onChangeText={(t) => setQuantidade(t.replace(/\D/g, ''))}
            keyboardType="number-pad"
          />
          <Pressable
            onPress={onSalvar}
            disabled={salvar.isPending}
            style={({ pressed }) => [styles.salvar, { backgroundColor: PRIMARY, opacity: salvar.isPending || pressed ? 0.7 : 1 }]}>
            {salvar.isPending ? <ActivityIndicator color="#0D6343" /> : <Text style={styles.salvarText}>Salvar</Text>}
          </Pressable>
        </View>
        {erro && <Text style={styles.erro}>{erro}</Text>}
        <Text style={[styles.hint, { color: theme.textSecondary }]}>
          Salvar atualiza a meta do município (toque numa meta abaixo para editar).
        </Text>
      </View>

      {metas.isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator color={PRIMARY} />
        </View>
      ) : metas.isError ? (
        <View style={styles.center}>
          <Text style={styles.erro}>{apiErrorMessage(metas.error)}</Text>
        </View>
      ) : (
        <FlatList
          data={metas.data}
          keyExtractor={(m) => String(m.id)}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <View style={styles.center}>
              <Text style={{ color: theme.textSecondary }}>Nenhuma meta definida ainda.</Text>
            </View>
          }
          renderItem={({ item }) => (
            <Pressable
              onPress={() => {
                setMunicipio(item.municipio);
                setQuantidade(String(item.quantidade));
              }}
              style={[styles.card, { backgroundColor: theme.backgroundElement }]}>
              <View style={styles.cardHead}>
                <Text style={[styles.cardMun, { color: theme.text }]} numberOfLines={1}>
                  {item.municipio}
                </Text>
                <Text style={[styles.cardNums, { color: theme.textSecondary }]}>
                  {item.total}/{item.quantidade}
                </Text>
              </View>
              <View style={styles.track}>
                <View style={[styles.fill, { width: `${item.percentual}%` }]} />
              </View>
              <View style={styles.cardFoot}>
                <Text style={[styles.pct, { color: theme.textSecondary }]}>{item.percentual}%</Text>
                <Pressable onPress={() => excluir.mutate(item.id)} hitSlop={8}>
                  <Text style={styles.del}>Excluir</Text>
                </Pressable>
              </View>
            </Pressable>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  form: { margin: Spacing.three, padding: Spacing.three, borderRadius: Spacing.three, gap: Spacing.two },
  formTitle: { fontSize: 15, fontWeight: '700' },
  row: { flexDirection: 'row', gap: Spacing.two },
  input: {
    borderWidth: 1,
    borderRadius: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + 2,
    fontSize: 16,
  },
  salvar: { borderRadius: Spacing.two, paddingHorizontal: Spacing.four, justifyContent: 'center', alignItems: 'center' },
  salvarText: { color: '#0D6343', fontWeight: '800' },
  hint: { fontSize: 12 },
  erro: { color: DANGER, fontSize: 13 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.five },
  list: { paddingHorizontal: Spacing.three, paddingBottom: Spacing.four, gap: Spacing.two },
  card: { borderRadius: Spacing.three, padding: Spacing.three, gap: Spacing.two },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  cardMun: { flex: 1, fontSize: 16, fontWeight: '600' },
  cardNums: { fontSize: 14, fontWeight: '700' },
  track: { height: 10, borderRadius: 5, backgroundColor: '#00000022', overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: PRIMARY, borderRadius: 5 },
  cardFoot: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  pct: { fontSize: 12 },
  del: { color: DANGER, fontSize: 13, fontWeight: '700' },
});
