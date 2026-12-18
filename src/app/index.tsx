/* eslint-disable react-hooks/refs */
// The react-hooks/refs lint rule warns about reading `xpAnim` (an
// Animated.Value stored via useRef().current) during render. That is the
// intended React Native Animated API pattern, so we disable the rule here.
import { useCallback, useRef, useState } from 'react';
import {
  Animated,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useFocusEffect } from 'expo-router';
import { useAuth } from '../auth';
import { CompletionDoc, Habit } from './../types';
import {
  calcStreak,
  calcXpAndLevel,
  deleteHabit as deleteHabitDoc,
  fetchAllCompletions,
  fetchHabits,
  fetchTodayCompletions,
  setTodayCompletion,
  todayKey,
} from '../firestore';

export default function HomeScreen() {
  const { user, logout } = useAuth();
  const [habits, setHabits] = useState<Habit[]>([]);
  // Map habitId → habit name snapshot for today.
  const [done, setDone] = useState<Record<string, string>>({});
  // Full completion history (used for XP, level and streak).
  const [allCompletions, setAllCompletions] = useState<CompletionDoc[]>([]);
  const [loading, setLoading] = useState(true);

  // US24: Animated value for the "+10 XP" overlay. useRef keeps the same
  // Animated.Value instance across re-renders — if we created a new one each
  // render the animation would break.
  const xpAnim = useRef(new Animated.Value(0)).current;

  // Reload all data each time Home comes into focus.
  useFocusEffect(
    useCallback(() => {
      if (!user) return;
      let active = true;
      (async () => {
        const [h, d, all] = await Promise.all([
          fetchHabits(user.uid),
          fetchTodayCompletions(user.uid),
          fetchAllCompletions(user.uid),
        ]);
        if (!active) return;
        setHabits(h);
        setDone(d);
        setAllCompletions(all);
        setLoading(false);
      })();
      return () => {
        active = false;
      };
    }, [user]),
  );

  function playXpAnimation() {
    // Reset then run: fade in + float up + fade out. ~900 ms total.
    xpAnim.setValue(0);
    Animated.timing(xpAnim, {
      toValue: 1,
      duration: 900,
      useNativeDriver: true,
    }).start();
  }

  async function toggleHabit(habit: Habit) {
    if (!user) return;
    const wasDone = !!done[habit.id];
    const nowDone = !wasDone;

    // US24: only animate when going from incomplete → completed.
    if (nowDone) playXpAnimation();

    // Optimistic UI update.
    const nextDone = { ...done };
    if (nowDone) nextDone[habit.id] = habit.name;
    else delete nextDone[habit.id];
    setDone(nextDone);

    // Patch the local completions cache so XP + streak update immediately.
    const today = todayKey();
    const nextAll = allCompletions.filter((c) => c.date !== today);
    nextAll.push({
      date: today,
      entries: nextDone,
      totalHabits: habits.length,
    });
    setAllCompletions(nextAll);

    await setTodayCompletion(
      user.uid,
      habit.id,
      habit.name,
      nowDone,
      habits.length,
    );
  }

  async function removeHabit(id: string) {
    if (!user) return;
    setHabits((hs) => hs.filter((h) => h.id !== id));
    // Also drop any optimistic "done today" entry for this habit.
    if (done[id]) {
      const nextDone = { ...done };
      delete nextDone[id];
      setDone(nextDone);
    }
    // Firestore cleanup: removes the habit from past completion docs too.
    await deleteHabitDoc(user.uid, id);
    // Re-fetch completions so XP, level, streak and history all reflect
    // the cleaned-up data.
    const all = await fetchAllCompletions(user.uid);
    setAllCompletions(all);
  }

  const today = new Date().toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  // ----- Derived values (recomputed every render) -----
  const completedCount = habits.filter((h) => done[h.id]).length;
  const total = habits.length;
  const percent = total === 0 ? 0 : Math.round((completedCount / total) * 100);

  const { xp, level, xpInLevel, xpToNext } = calcXpAndLevel(allCompletions);
  const streak = calcStreak(allCompletions);

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <Text style={styles.date}>Loading…</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <Text style={styles.date}>{today}</Text>

      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={styles.statLabel}>Level</Text>
          <Text style={styles.statValue}>{level}</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statLabel}>XP</Text>
          <Text style={styles.statValue}>{xp}</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statLabel}>Streak</Text>
          <Text style={styles.statValue}>🔥 {streak}</Text>
        </View>
      </View>

      {/* US22: XP within current level + remaining to next. */}
      <Text style={styles.progressText}>
        {xpInLevel} / 100 XP ({xpToNext} to level {level + 1})
      </Text>
      <View style={styles.progressBar}>
        <View style={[styles.progressFill, { width: `${xpInLevel}%` }]} />
      </View>

      <Text style={styles.progressText}>
        {completedCount} of {total} completed ({percent}%)
      </Text>
      <View style={styles.progressBar}>
        <View style={[styles.progressFill, { width: `${percent}%` }]} />
      </View>

      <ScrollView style={styles.list} contentContainerStyle={styles.listContent}>
        {habits.length === 0 && (
          <Text style={styles.empty}>No habits yet. Add one below!</Text>
        )}
        {habits.map((habit) => {
          const isDone = !!done[habit.id];
          return (
            <View key={habit.id} style={styles.habitCard}>
              <TouchableOpacity
                style={[styles.checkbox, isDone && styles.checkboxChecked]}
                onPress={() => toggleHabit(habit)}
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
                  router.push({ pathname: '/habit', params: { id: habit.id } })
                }
              >
                <Text style={styles.actionEdit}>Edit</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => removeHabit(habit.id)}>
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

      <View style={styles.bottomRow}>
        <TouchableOpacity
          style={styles.secondaryButton}
          onPress={() => router.push('/history')}
        >
          <Text style={styles.secondaryText}>History</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.secondaryButton}
          onPress={() => router.push('/journal')}
        >
          <Text style={styles.secondaryText}>Journal</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.secondaryButton, styles.logoutButton]}
          onPress={logout}
        >
          <Text style={[styles.secondaryText, styles.logoutText]}>Log out</Text>
        </TouchableOpacity>
      </View>

      {/* US24: "+10 XP" animated overlay — floats up and fades out. */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.xpBadge,
          {
            opacity: xpAnim.interpolate({
              inputRange: [0, 0.15, 1],
              outputRange: [0, 1, 0],
            }),
            transform: [
              {
                translateY: xpAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, -60],
                }),
              },
              {
                scale: xpAnim.interpolate({
                  inputRange: [0, 0.3, 1],
                  outputRange: [0.8, 1.1, 1],
                }),
              },
            ],
          },
        ]}
      >
        <Text style={styles.xpBadgeText}>+10 XP</Text>
      </Animated.View>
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
  date: { fontSize: 16, color: '#555555', textAlign: 'center', marginBottom: 12 },
  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  statCard: {
    flex: 1,
    backgroundColor: '#f1f8f2',
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
  },
  statLabel: { fontSize: 12, color: '#555555' },
  statValue: { fontSize: 20, fontWeight: 'bold', color: '#2e7d32' },
  progressText: { fontSize: 14, color: '#333333', marginBottom: 6 },
  progressBar: {
    height: 10,
    backgroundColor: '#e0e0e0',
    borderRadius: 5,
    overflow: 'hidden',
    marginBottom: 14,
  },
  progressFill: { height: '100%', backgroundColor: '#2e7d32' },
  list: { flex: 1 },
  listContent: { gap: 12, paddingBottom: 12 },
  empty: { textAlign: 'center', color: '#777777', marginTop: 24 },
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
  checkboxChecked: { backgroundColor: '#2e7d32' },
  checkmark: { color: '#ffffff', fontSize: 16, fontWeight: 'bold' },
  habitText: { flex: 1, fontSize: 16, color: '#333333' },
  habitTextDone: { textDecorationLine: 'line-through', color: '#9e9e9e' },
  actionEdit: { color: '#2e7d32', fontWeight: '600', paddingHorizontal: 4 },
  actionDelete: { color: '#c62828', fontWeight: '600', paddingHorizontal: 4 },
  addButton: {
    backgroundColor: '#2e7d32',
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 4,
  },
  addButtonText: { color: '#ffffff', fontSize: 16, fontWeight: 'bold' },
  bottomRow: { flexDirection: 'row', gap: 12, marginTop: 10, marginBottom: 12 },
  secondaryButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    backgroundColor: '#f0f0f0',
  },
  secondaryText: { color: '#333333', fontSize: 14, fontWeight: '600' },
  logoutButton: { backgroundColor: '#fdecea' },
  logoutText: { color: '#c62828' },
  xpBadge: {
    position: 'absolute',
    top: '45%',
    alignSelf: 'center',
    backgroundColor: '#2e7d32',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 24,
  },
  xpBadgeText: { color: '#ffffff', fontSize: 22, fontWeight: 'bold' },
});
