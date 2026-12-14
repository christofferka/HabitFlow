import { Stack } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';

// Root layout: a stack navigator with two screens (home + add/edit).
export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: '#ffffff' },
          headerTintColor: '#2e7d32',
          headerTitleStyle: { fontWeight: 'bold' },
        }}
      >
        <Stack.Screen name="index" options={{ title: 'HabitFlow' }} />
        <Stack.Screen name="habit" options={{ title: 'Habit' }} />
      </Stack>
    </SafeAreaProvider>
  );
}
