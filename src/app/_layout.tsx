import { useEffect } from 'react';
import { Text, View } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from '../auth';

// Routes that unauthenticated users are allowed to visit.
const PUBLIC_ROUTES = ['login', 'register'];

function AuthGate() {
  const { user, loading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  // Redirect to login if signed out, or away from login when signed in.
  useEffect(() => {
    if (loading) return;
    const current = segments[0];
    const inPublicRoute = PUBLIC_ROUTES.includes(current ?? '');
    if (!user && !inPublicRoute) {
      router.replace('/login');
    } else if (user && inPublicRoute) {
      router.replace('/');
    }
  }, [user, loading, segments, router]);

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <Text>Loading…</Text>
      </View>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: '#ffffff' },
        headerTintColor: '#2e7d32',
        headerTitleStyle: { fontWeight: 'bold' },
      }}
    >
      <Stack.Screen name="index" options={{ title: 'HabitFlow' }} />
      <Stack.Screen name="habit" options={{ title: 'Habit' }} />
      <Stack.Screen name="history" options={{ title: 'History' }} />
      <Stack.Screen name="journal" options={{ title: 'Journal' }} />
      <Stack.Screen name="day" options={{ title: 'Day details' }} />
      <Stack.Screen name="login" options={{ headerShown: false }} />
      <Stack.Screen name="register" options={{ headerShown: false }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <AuthGate />
      </AuthProvider>
    </SafeAreaProvider>
  );
}
