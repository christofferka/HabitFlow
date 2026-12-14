import { useCallback, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useFocusEffect } from 'expo-router';
import { Habit } from '../types';
import {
  loadCompletions,
  loadHabits,
  saveCompletions,
  saveHabits,
} from '../storage';

export default function HomeScreen() {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [done, setDone] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);

  // Reload data every time the screen comes back into focus, so changes
  // made on the add/edit screen show up immediately.
  useFocusEffect(
    useCallback(() => {
      let active = true;
      (async () => {
        const [h, d] = await Promise.all([loadHabits(), loadCompletions()]);
        if (!active) return;
        setHabits(h);
        setDone(d);
        setLoading(false);
      })();
      return () => {
        active = false;
      };
    }, []),
  );

  async function toggleHabit(id: string) {
    const next = { ...done, [id]: !done[id] };
    setDone(next);
    await saveCompletions(next);
  }

  async function deleteHabit(id: string) {
    const nextHabits = habits.filter((h) => h.id !== id);
    setHabits(nextHabits);
    await saveHabits(nextHabits);
    // Also drop its completion entry.
    const nextDone = { ...done };
    delete nextDone[id];
    setDone(nextDone);
    await saveCompletions(nextDone);
  }

  const today = new Date().toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  // Progress calculation: how many of today's habits are completed.
  const completedCount = habits.filter((h) => done[h.id]).length;
  const total = habits.length;
  const progress = total === 0 ? 0 : completedCount / total;

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <Text style={styles.date}>Loading...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <Text style={styles.date}>{today}</Text>

      <Text style={styles.progressText}>
        {completedCount} of {total} completed
      </Text>
      <View style={styles.progressBar}>
        <View
          style={[styles.progressFill, { width: `${progress * 100}%` }]}
        />
      </View>

      <ScrollView
        style={styles.list}
        contentContainerStyle={styles.listContent}
      >
        {habits.length === 0 && (
          <Text style={styles.empty}>No habits yet. Add one below!</Text>
        )}
        {habits.map((habit) => {
          const isDone = !!done[habit.id];
          return (
            <View key={habit.id} style={styles.habitCard}>
              <TouchableOpacity
                style={[styles.checkbox, isDone && styles.checkboxChecked]}
                onPress={() => toggleHabit(habit.id)}
              >
                {isDone && <Text style={styles.checkmark}>✓</Text>}
              </TouchableOpacity>
              <Text
                style={[styles.habitText, isDone && styles.habitTextDone]}
                numberOfLines={1}
              >
                {habit.name}
              </Text>
              <TouchableOpacity
                onPress={() =>
                  router.push({
                    pathname: '/habit',
                    params: { id: habit.id },
                  })
                }
              >
                <Text style={styles.actionEdit}>Edit</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => deleteHabit(habit.id)}>
                <Text style={styles.actionDelete}>Delete</Text>
              </TouchableOpacity>
            </View>
          );
        })}
      </ScrollView>

      <TouchableOpacity
        style={styles.addButton}
        onPress={() => router.push('/habit')}
      >
        <Text style={styles.addButtonText}>+ New habit</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
    paddingHorizontal: 24,
    paddingTop: 16,
  },
  date: {
    fontSize: 16,
    color: '#555555',
    textAlign: 'center',
    marginBottom: 16,
  },
  progressText: {
    fontSize: 14,
    color: '#333333',
    marginBottom: 6,
  },
  progressBar: {
    height: 10,
    backgroundColor: '#e0e0e0',
    borderRadius: 5,
    overflow: 'hidden',
    marginBottom: 20,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#2e7d32',
  },
  list: {
    flex: 1,
  },
  listContent: {
    gap: 12,
    paddingBottom: 12,
  },
  empty: {
    textAlign: 'center',
    color: '#777777',
    marginTop: 24,
  },
  habitCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
  },
  checkbox: {
    width: 28,
    height: 28,
    borderWidth: 2,
    borderColor: '#2e7d32',
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: '#2e7d32',
  },
  checkmark: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  habitText: {
    flex: 1,
    fontSize: 16,
    color: '#333333',
  },
  habitTextDone: {
    textDecorationLine: 'line-through',
    color: '#9e9e9e',
  },
  actionEdit: {
    color: '#2e7d32',
    fontWeight: '600',
    paddingHorizontal: 4,
  },
  actionDelete: {
    color: '#c62828',
    fontWeight: '600',
    paddingHorizontal: 4,
  },
  addButton: {
    backgroundColor: '#2e7d32',
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginVertical: 12,
  },
  addButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
