import { Stack, useRouter } from 'expo-router';
import { useEffect } from 'react';

import { isAdminTipo } from '@/lib/admin';
import { useAuthStore } from '@/stores/auth';

export default function AdminLayout() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);

  // Defesa em profundidade: usuário não-admin é mandado de volta (o backend também bloqueia).
  useEffect(() => {
    if (user && !isAdminTipo(user.tipo)) {
      router.replace('/');
    }
  }, [user, router]);

  return <Stack screenOptions={{ headerShown: true }} />;
}
