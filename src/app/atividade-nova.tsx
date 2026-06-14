import { useQueryClient } from '@tanstack/react-query';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { Stack, useRouter } from 'expo-router';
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
import { localCreateAtividade } from '@/lib/atividades-local';
import { syncNow } from '@/lib/sync';

const PRIMARY = '#D0E332';
const DANGER = '#E5484D';

type Photo = { uri: string; base64: string };
type Coords = { latitude: number; longitude: number };

export default function AtividadeNovaScreen() {
  const theme = useTheme();
  const router = useRouter();
  const qc = useQueryClient();

  const [photo, setPhoto] = useState<Photo | null>(null);
  const [coords, setCoords] = useState<Coords | null>(null);
  const [locStatus, setLocStatus] = useState('Obtendo localização...');
  const [descricao, setDescricao] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchLocation();
  }, []);

  const fetchLocation = async () => {
    setLocStatus('Obtendo localização...');
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (perm.status !== 'granted') {
        setLocStatus('Permissão de localização negada.');
        return;
      }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setCoords({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
      setLocStatus('');
    } catch {
      setLocStatus('Não foi possível obter a localização.');
    }
  };

  const takePhoto = async () => {
    setError(null);
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (perm.status !== 'granted') {
      setError('Permissão de câmera negada.');
      return;
    }
    const res = await ImagePicker.launchCameraAsync({ base64: true, quality: 0.5 });
    const asset = res.canceled ? null : res.assets[0];
    if (asset?.base64) {
      setPhoto({ uri: asset.uri, base64: asset.base64 });
    }
  };

  const save = async () => {
    if (!photo) {
      setError('Tire uma foto da atividade.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await localCreateAtividade({
        foto_base64: photo.base64,
        foto_uri: photo.uri,
        latitude: coords?.latitude ?? null,
        longitude: coords?.longitude ?? null,
        descricao,
      });
      await syncNow().catch(() => null);
      qc.invalidateQueries({ queryKey: ['atividades'] });
      router.back();
    } catch {
      setError('Não foi possível salvar a atividade.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <Stack.Screen options={{ title: 'Nova atividade' }} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Pressable
          onPress={takePhoto}
          style={[styles.photoBox, { borderColor: theme.backgroundSelected, backgroundColor: theme.backgroundElement }]}>
          {photo ? (
            <Image source={{ uri: photo.uri }} style={styles.photo} contentFit="cover" />
          ) : (
            <View style={styles.photoEmpty}>
              <Text style={styles.photoIcon}>📷</Text>
              <Text style={{ color: theme.textSecondary }}>Toque para tirar a foto</Text>
            </View>
          )}
        </Pressable>
        {photo && (
          <Pressable onPress={takePhoto}>
            <Text style={[styles.link, { color: PRIMARY }]}>Tirar outra foto</Text>
          </Pressable>
        )}

        <View style={[styles.gpsRow, { backgroundColor: theme.backgroundElement }]}>
          <Text style={styles.gpsIcon}>📍</Text>
          {coords ? (
            <Text style={[styles.gpsText, { color: theme.text }]}>
              {coords.latitude.toFixed(5)}, {coords.longitude.toFixed(5)}
            </Text>
          ) : (
            <Text style={[styles.gpsText, { color: theme.textSecondary }]}>{locStatus}</Text>
          )}
          <Pressable onPress={fetchLocation}>
            <Text style={{ color: PRIMARY, fontWeight: '700' }}>Atualizar</Text>
          </Pressable>
        </View>

        <Text style={[styles.label, { color: theme.textSecondary }]}>Descrição (opcional)</Text>
        <TextInput
          style={[styles.input, { color: theme.text, borderColor: theme.backgroundSelected }]}
          placeholder="Ex.: Panfletagem no Centro"
          placeholderTextColor={theme.textSecondary}
          value={descricao}
          onChangeText={setDescricao}
          multiline
        />

        {error && <Text style={styles.error}>{error}</Text>}

        <Pressable
          onPress={save}
          disabled={saving}
          style={({ pressed }) => [styles.submit, { backgroundColor: PRIMARY, opacity: saving || pressed ? 0.7 : 1 }]}>
          {saving ? <ActivityIndicator color="#0D6343" /> : <Text style={styles.submitText}>Salvar atividade</Text>}
        </Pressable>
        <Text style={[styles.hint, { color: theme.textSecondary }]}>
          Funciona offline — a atividade fica pendente e é enviada quando houver internet.
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: Spacing.four, gap: Spacing.three },
  photoBox: {
    height: 240,
    borderRadius: Spacing.three,
    borderWidth: 1,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  photo: { width: '100%', height: '100%' },
  photoEmpty: { alignItems: 'center', gap: Spacing.two },
  photoIcon: { fontSize: 40 },
  link: { textAlign: 'center', fontWeight: '700' },
  gpsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    padding: Spacing.three,
    borderRadius: Spacing.two,
  },
  gpsIcon: { fontSize: 18 },
  gpsText: { flex: 1, fontSize: 14 },
  label: { fontSize: 13, fontWeight: '600' },
  input: {
    borderWidth: 1,
    borderRadius: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + 2,
    fontSize: 16,
    minHeight: 64,
    textAlignVertical: 'top',
  },
  error: { color: DANGER, fontSize: 14, textAlign: 'center' },
  submit: { borderRadius: Spacing.two, paddingVertical: Spacing.three, alignItems: 'center', marginTop: Spacing.two },
  submitText: { color: '#0D6343', fontSize: 16, fontWeight: '700' },
  hint: { fontSize: 12, textAlign: 'center' },
});
