import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { apiErrorMessage } from '@/lib/api';
import { listMensagens, marcarLida, responderMensagem, type Mensagem } from '@/lib/mensagens';

const PRIMARY = '#D0E332';
const DANGER = '#E5484D';

function formatWhen(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso.replace(' ', 'T'));
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
}

export default function MensagensScreen() {
  const theme = useTheme();
  const qc = useQueryClient();
  const [expanded, setExpanded] = useState<number | null>(null);
  const [replyText, setReplyText] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const { data, isLoading, isError, error, refetch, isRefetching } = useQuery({
    queryKey: ['mensagens'],
    queryFn: listMensagens,
  });

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['mensagens'] });
    qc.invalidateQueries({ queryKey: ['mensagens-count'] });
  };

  const markRead = useMutation({
    mutationFn: (id: number) => marcarLida(id),
    onSuccess: invalidate,
  });

  const reply = useMutation({
    mutationFn: ({ id, text }: { id: number; text: string }) => responderMensagem(id, text),
    onSuccess: () => {
      setReplyText('');
      setExpanded(null);
      setFeedback('Resposta enviada.');
      invalidate();
    },
    onError: (err) => setFeedback(apiErrorMessage(err, 'Não foi possível responder.')),
  });

  const onPressMessage = (m: Mensagem) => {
    setFeedback(null);
    setExpanded((cur) => (cur === m.id ? null : m.id));
    if (!m.lida) markRead.mutate(m.id);
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <Stack.Screen options={{ title: 'Mensagens' }} />
      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator color={PRIMARY} />
        </View>
      ) : isError ? (
        <View style={styles.center}>
          <Text style={styles.error}>{apiErrorMessage(error, 'Mensagens indisponíveis offline.')}</Text>
          <Pressable onPress={() => refetch()} style={{ padding: Spacing.two }}>
            <Text style={{ color: PRIMARY, fontWeight: '700' }}>Tentar novamente</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={data}
          keyExtractor={(m) => String(m.id)}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={PRIMARY} />}
          ListEmptyComponent={
            <View style={styles.center}>
              <Text style={{ color: theme.textSecondary }}>Nenhuma mensagem.</Text>
            </View>
          }
          renderItem={({ item }) => {
            const open = expanded === item.id;
            return (
              <View style={[styles.card, { backgroundColor: theme.backgroundElement }]}>
                <Pressable onPress={() => onPressMessage(item)}>
                  <View style={styles.cardHeader}>
                    {!item.lida && <View style={styles.unreadDot} />}
                    <Text style={[styles.from, { color: theme.text }]} numberOfLines={1}>
                      {item.remetente_nome ?? 'Coordenação'}
                    </Text>
                    <Text style={[styles.when, { color: theme.textSecondary }]}>{formatWhen(item.data_envio)}</Text>
                  </View>
                  <Text
                    style={[styles.body, { color: theme.textSecondary }]}
                    numberOfLines={open ? undefined : 2}>
                    {item.mensagem}
                  </Text>
                </Pressable>

                {open && item.remetente_id != null && (
                  <View style={styles.replyBox}>
                    <TextInput
                      style={[styles.replyInput, { color: theme.text, borderColor: theme.backgroundSelected }]}
                      placeholder="Escreva uma resposta..."
                      placeholderTextColor={theme.textSecondary}
                      value={replyText}
                      onChangeText={setReplyText}
                      multiline
                    />
                    <Pressable
                      onPress={() => replyText.trim() && reply.mutate({ id: item.id, text: replyText.trim() })}
                      disabled={reply.isPending || replyText.trim() === ''}
                      style={({ pressed }) => [
                        styles.replyBtn,
                        { backgroundColor: PRIMARY, opacity: reply.isPending || replyText.trim() === '' || pressed ? 0.6 : 1 },
                      ]}>
                      {reply.isPending ? (
                        <ActivityIndicator color="#0D6343" size="small" />
                      ) : (
                        <Text style={styles.replyBtnText}>Enviar</Text>
                      )}
                    </Pressable>
                  </View>
                )}
              </View>
            );
          }}
          ListHeaderComponent={
            feedback ? (
              <Text style={[styles.feedback, { color: theme.textSecondary }]}>{feedback}</Text>
            ) : null
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.five, gap: Spacing.two },
  error: { color: DANGER, fontSize: 14, textAlign: 'center' },
  list: { padding: Spacing.three, gap: Spacing.two, flexGrow: 1 },
  feedback: { textAlign: 'center', paddingBottom: Spacing.two },
  card: { borderRadius: Spacing.three, padding: Spacing.three, gap: Spacing.two },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  unreadDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: PRIMARY },
  from: { flex: 1, fontSize: 15, fontWeight: '700' },
  when: { fontSize: 12 },
  body: { fontSize: 14, lineHeight: 20 },
  replyBox: { gap: Spacing.two, marginTop: Spacing.one },
  replyInput: {
    borderWidth: 1,
    borderRadius: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    fontSize: 15,
    minHeight: 48,
    textAlignVertical: 'top',
  },
  replyBtn: { alignSelf: 'flex-end', borderRadius: Spacing.two, paddingHorizontal: Spacing.four, paddingVertical: Spacing.two },
  replyBtnText: { color: '#0D6343', fontWeight: '700' },
});
