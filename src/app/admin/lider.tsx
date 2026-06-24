import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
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
import { addCombustivel, getLiderSupervisao } from '@/lib/admin';
import { apiErrorMessage } from '@/lib/api';
import { API_BASE_URL } from '@/lib/config';

const PRIMARY = '#D0E332';
const DANGER = '#E5484D';

function fmtData(s: string | null): string {
  if (!s) return '';
  const d = new Date(s.replace(' ', 'T'));
  return Number.isNaN(d.getTime()) ? s : d.toLocaleDateString('pt-BR');
}

export default function LiderSupervisaoScreen() {
  const theme = useTheme();
  const qc = useQueryClient();
  const params = useLocalSearchParams<{ id?: string }>();
  const id = typeof params.id === 'string' ? Number(params.id) : 0;

  const { data, isLoading, isError, error, refetch, isRefetching } = useQuery({
    queryKey: ['admin-lider', id],
    queryFn: () => getLiderSupervisao(id),
    enabled: id > 0,
  });

  const [valor, setValor] = useState('');
  const [km, setKm] = useState('');
  const [erro, setErro] = useState<string | null>(null);

  const addComb = useMutation({
    mutationFn: () => addCombustivel(id, parseFloat(valor.replace(',', '.')) || 0, parseInt(km, 10) || 0),
    onSuccess: () => {
      setValor('');
      setKm('');
      setErro(null);
      qc.invalidateQueries({ queryKey: ['admin-lider', id] });
    },
    onError: (e) => setErro(apiErrorMessage(e)),
  });

  const onAddComb = () => {
    setErro(null);
    const v = parseFloat(valor.replace(',', '.'));
    const k = parseInt(km, 10);
    if (!(v > 0) || !(k > 0)) {
      setErro('Informe valor e quilometragem válidos.');
      return;
    }
    addComb.mutate();
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <Stack.Screen options={{ title: data?.lider.nome ?? 'Supervisão' }} />
      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator color={PRIMARY} />
        </View>
      ) : isError ? (
        <View style={styles.center}>
          <Text style={styles.erro}>{apiErrorMessage(error)}</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.statsRow}>
            <Stat label="Hoje" value={data?.stats.hoje ?? 0} theme={theme} />
            <Stat label="Semana" value={data?.stats.semana ?? 0} theme={theme} />
            <Stat label="Total" value={data?.stats.total ?? 0} theme={theme} />
          </View>

          <Text style={[styles.section, { color: theme.textSecondary }]}>Atividades de campo</Text>
          {(data?.atividades ?? []).length === 0 ? (
            <Text style={[styles.vazio, { color: theme.textSecondary }]}>Nenhuma atividade registrada.</Text>
          ) : (
            <View style={styles.galeria}>
              {data?.atividades.map((a) => (
                <View key={a.id} style={[styles.ativ, { backgroundColor: theme.backgroundElement }]}>
                  {a.foto_url ? (
                    <Image source={{ uri: `${API_BASE_URL}${a.foto_url}` }} style={styles.thumb} contentFit="cover" />
                  ) : (
                    <View style={[styles.thumb, styles.thumbEmpty]}>
                      <Text>📷</Text>
                    </View>
                  )}
                  <Text style={[styles.ativData, { color: theme.textSecondary }]} numberOfLines={1}>
                    {fmtData(a.data_hora_registro)}
                    {a.latitude != null ? ' · 📍' : ''}
                  </Text>
                </View>
              ))}
            </View>
          )}

          <Text style={[styles.section, { color: theme.textSecondary }]}>Reuniões</Text>
          {(data?.reunioes ?? []).length === 0 ? (
            <Text style={[styles.vazio, { color: theme.textSecondary }]}>Nenhuma reunião.</Text>
          ) : (
            data?.reunioes.map((r) => (
              <View key={r.id} style={[styles.card, { backgroundColor: theme.backgroundElement }]}>
                <View style={styles.cardHead}>
                  <Text style={[styles.cardTitle, { color: theme.text }]} numberOfLines={1}>
                    {r.descricao}
                  </Text>
                  <Text style={[styles.badge, { color: PRIMARY }]}>{r.quantidade_liderados}</Text>
                </View>
                <Text style={[styles.cardSub, { color: theme.textSecondary }]}>{fmtData(r.data_reuniao)}</Text>
              </View>
            ))
          )}

          <Text style={[styles.section, { color: theme.textSecondary }]}>Ajuda de combustível</Text>
          <View style={[styles.combForm, { backgroundColor: theme.backgroundElement }]}>
            <View style={styles.row}>
              <TextInput
                style={[styles.input, { flex: 1, color: theme.text, borderColor: theme.backgroundSelected }]}
                placeholder="Valor (R$)"
                placeholderTextColor={theme.textSecondary}
                value={valor}
                onChangeText={setValor}
                keyboardType="numbers-and-punctuation"
              />
              <TextInput
                style={[styles.input, { flex: 1, color: theme.text, borderColor: theme.backgroundSelected }]}
                placeholder="Km atual"
                placeholderTextColor={theme.textSecondary}
                value={km}
                onChangeText={(t) => setKm(t.replace(/\D/g, ''))}
                keyboardType="number-pad"
              />
              <Pressable
                onPress={onAddComb}
                disabled={addComb.isPending}
                style={({ pressed }) => [styles.addBtn, { backgroundColor: PRIMARY, opacity: addComb.isPending || pressed ? 0.7 : 1 }]}>
                {addComb.isPending ? <ActivityIndicator color="#0D6343" /> : <Text style={styles.addText}>+</Text>}
              </Pressable>
            </View>
            {erro && <Text style={styles.erro}>{erro}</Text>}
          </View>
          {(data?.combustivel ?? []).map((c) => (
            <View key={c.id} style={[styles.card, { backgroundColor: theme.backgroundElement }]}>
              <View style={styles.cardHead}>
                <Text style={[styles.cardTitle, { color: theme.text }]}>R$ {c.valor.toFixed(2)}</Text>
                <Text style={[styles.cardSub, { color: theme.textSecondary }]}>{fmtData(c.data_ajuda)}</Text>
              </View>
              <Text style={[styles.cardSub, { color: theme.textSecondary }]}>
                {c.kilometragem} km {c.km_rodados > 0 ? `· +${c.km_rodados} km rodados` : ''}
              </Text>
            </View>
          ))}
          <View style={{ height: Spacing.four }} />
        </ScrollView>
      )}
    </View>
  );
}

function Stat({
  label,
  value,
  theme,
}: {
  label: string;
  value: number;
  theme: ReturnType<typeof useTheme>;
}) {
  return (
    <View style={[styles.stat, { backgroundColor: theme.backgroundElement }]}>
      <Text style={[styles.statValue, { color: theme.text }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: theme.textSecondary }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.five },
  content: { padding: Spacing.three, gap: Spacing.two },
  statsRow: { flexDirection: 'row', gap: Spacing.two },
  stat: { flex: 1, borderRadius: Spacing.three, paddingVertical: Spacing.three, alignItems: 'center', gap: 2 },
  statValue: { fontSize: 26, fontWeight: '800' },
  statLabel: { fontSize: 12 },
  section: { fontSize: 13, fontWeight: '700', textTransform: 'uppercase', marginTop: Spacing.three },
  vazio: { fontSize: 13, fontStyle: 'italic' },
  galeria: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  ativ: { width: '31%', borderRadius: Spacing.two, padding: Spacing.one, gap: 2 },
  thumb: { width: '100%', aspectRatio: 1, borderRadius: Spacing.one },
  thumbEmpty: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#0002' },
  ativData: { fontSize: 10, textAlign: 'center' },
  card: { borderRadius: Spacing.two, padding: Spacing.three, gap: 2 },
  cardHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two },
  cardTitle: { flex: 1, fontSize: 15, fontWeight: '600' },
  cardSub: { fontSize: 12 },
  badge: { fontSize: 16, fontWeight: '800' },
  combForm: { borderRadius: Spacing.three, padding: Spacing.two, gap: Spacing.two },
  row: { flexDirection: 'row', gap: Spacing.two },
  input: {
    borderWidth: 1,
    borderRadius: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    fontSize: 15,
  },
  addBtn: { width: 48, borderRadius: Spacing.two, alignItems: 'center', justifyContent: 'center' },
  addText: { color: '#0D6343', fontSize: 24, fontWeight: '800' },
  erro: { color: DANGER, fontSize: 13, textAlign: 'center' },
});
