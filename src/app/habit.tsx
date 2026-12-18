import { useEffect, useState } from 'react';
import {
  Alert,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { useAuth } from '../auth';
import { createHabit, fetchHabits, renameHabit } from '../firestore';

// Used for BOTH creating a new habit and renaming an existing one. If an
// `?id=...` param is present we're editing.
export default function HabitScreen() {
  const { user } = useAuth();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEditing = !!id;

  const [name, setName] = useState('');

  useEffect(() => {
    if (!isEditing || !user) return;
    (async () => {
      const habits = await fetchHabits(user.uid);
      const found = habits.find((h) => h.id === id);
      if (found) setName(found.name);
    })();
  }, [id, isEditing, user]);

  function showError(msg: string) {
    if (Platform.OS === 'web') window.alert(msg);
    else Alert.alert(msg);
  }

  async function handleSave() {
    if (!user) return;
    const trimmed = name.trim();
    if (trimmed.length === 0) {
      showError('Please enter a habit name');
      return;
    }
    if (isEditing && id) {
      await renameHabit(user.uid, id, trimmed);
    } else {
      await createHabit(user.uid, trimmed);
    }
    router.back();
  }

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <Text style={styles.label}>Habit name</Text>
      <TextInput
        style={styles.input}
        value={name}
        onChangeText={setName}
        placeholder="e.g. Drink water"
        autoFocus
        returnKeyType="done"
        onSubmitEditing={handleSave}
      />

      <View style={styles.buttonRow}>
        <TouchableOpacity
          style={[styles.button, styles.cancelButton]}
          onPress={() => router.back()}
        >
          <Text style={styles.cancelText}>Cancel</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.button, styles.saveButton]}
          onPress={handleSave}
        >
          <Text style={styles.saveText}>{isEditing ? 'Save' : 'Create'}</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
    paddingHorizontal: 24,
    paddingTop: 24,
  },
  label: { fontSize: 14, color: '#555555', marginBottom: 8 },
  input: {
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: '#333333',
    marginBottom: 24,
  },
  buttonRow: { flexDirection: 'row', gap: 12 },
  button: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButton: { backgroundColor: '#f0f0f0' },
  cancelText: { color: '#333333', fontSize: 16, fontWeight: '600' },
  saveButton: { backgroundColor: '#2e7d32' },
  saveText: { color: '#ffffff', fontSize: 16, fontWeight: 'bold' },
});
