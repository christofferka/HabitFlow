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
import { loadHabits, saveHabits } from '../storage';

// This screen is used for BOTH creating a new habit and editing an existing
// one. If a `?id=...` param is present, we're in edit mode.
export default function HabitScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEditing = !!id;

  const [name, setName] = useState('');

  // In edit mode, load the current name once when the screen opens.
  useEffect(() => {
    if (!isEditing) return;
    (async () => {
      const habits = await loadHabits();
      const found = habits.find((h) => h.id === id);
      if (found) setName(found.name);
    })();
  }, [id, isEditing]);

  async function handleSave() {
    const trimmed = name.trim();
    if (trimmed.length === 0) {
      // Alert.alert works on native; fall back to window.alert on web.
      if (Platform.OS === 'web') {
        window.alert('Please enter a habit name');
      } else {
        Alert.alert('Please enter a habit name');
      }
      return;
    }

    const habits = await loadHabits();
    let next;
    if (isEditing) {
      next = habits.map((h) => (h.id === id ? { ...h, name: trimmed } : h));
    } else {
      // Use timestamp as a simple unique id.
      next = [...habits, { id: String(Date.now()), name: trimmed }];
    }
    await saveHabits(next);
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
  label: {
    fontSize: 14,
    color: '#555555',
    marginBottom: 8,
  },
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
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
  },
  button: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#f0f0f0',
  },
  cancelText: {
    color: '#333333',
    fontSize: 16,
    fontWeight: '600',
  },
  saveButton: {
    backgroundColor: '#2e7d32',
  },
  saveText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
