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
import { useAuth } from '../auth';
import { fetchAllCompletions } from '../firestore';
import { CompletionDoc } from '../types';

export default function HistoryScreen() {
  const { user } = useAuth();
  const [days, setDays] = useState<CompletionDoc[]>([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      if (!user) return;
      let active = true;
      (async () => {
        const all = await fetchAllCompletions(user.uid);
        // Newest date first.
        all.sort((a, b) => b.date.localeCompare(a.date));
        if (!active) return;
        setDays(all);
        setLoading(false);
      })();
      return () => {
        active = false;
      };
    }, [user]),
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <Text style={styles.info}>Loading…</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        {days.length === 0 && (
          <Text style={styles.info}>No history yet. Complete a habit today!</Text>
        )}
        {days.map((day) => {
          const names = Object.values(day.entries ?? {});
          if (names.length === 0) return null;
          return (
            <TouchableOpacity
              key={day.date}
              style={styles.dayCard}
              onPress={() =>
                router.push({ pathname: '/day', params: { date: day.date } })
              }
            >
              <View style={styles.dayHeader}>
                <Text style={styles.dayDate}>{day.date}</Text>
                <Text style={styles.dayCount}>{names.length} completed ›</Text>
              </View>
              {names.slice(0, 3).map((name, i) => (
                <Text key={i} style={styles.habit}>
                  • {name}
                </Text>
              ))}
              {names.length > 3 && (
                <Text style={styles.more}>+{names.length - 3} more…</Text>
              )}
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#ffffff' },
  content: { padding: 24, gap: 12 },
  info: { textAlign: 'center', color: '#777777', marginTop: 32 },
  dayCard: {
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    padding: 14,
    gap: 4,
  },
  dayHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  dayDate: { fontSize: 16, fontWeight: 'bold', color: '#2e7d32' },
  dayCount: { fontSize: 14, color: '#555555' },
  habit: { fontSize: 15, color: '#333333' },
  more: { fontSize: 13, color: '#777777', fontStyle: 'italic', marginTop: 2 },
});
