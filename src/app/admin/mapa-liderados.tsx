import { useQuery } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { LeafletMap } from '@/components/leaflet-map';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { getMapaLiderados } from '@/lib/admin';
import { apiErrorMessage } from '@/lib/api';

const PRIMARY = '#D0E332';

export default function MapaLideradosScreen() {
  const theme = useTheme();
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['admin-mapa-liderados'],
    queryFn: getMapaLiderados,
  });

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <Stack.Screen options={{ title: 'Mapa de liderados' }} />
      {isError ? (
        <View style={styles.center}>
          <Text style={styles.error}>{apiErrorMessage(error)}</Text>
        </View>
      ) : isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator color={PRIMARY} />
        </View>
      ) : (
        <LeafletMap pontos={data ?? []} kind="liderado" />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.five },
  error: { color: '#E5484D', fontSize: 14, textAlign: 'center' },
});
