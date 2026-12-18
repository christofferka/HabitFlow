import { useCallback, useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useAuth } from '../auth';
import {
  fetchCompletionForDate,
  fetchJournalForDate,
} from '../firestore';
import { CompletionDoc } from '../types';

// Shows the full details for one day: completed habits + journal note.
// The date (YYYY-MM-DD) is passed as a URL parameter.
export default function DayScreen() {
  const { user } = useAuth();
  const { date } = useLocalSearchParams<{ date: string }>();
  const [completion, setCompletion] = useState<CompletionDoc | null>(null);
  const [journal, setJournal] = useState('');
  const [journalImage, setJournalImage] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      if (!user || !date) return;
      let active = true;
      (async () => {
        const [c, j] = await Promise.all([
          fetchCompletionForDate(user.uid, date),
          fetchJournalForDate(user.uid, date),
        ]);
        if (!active) return;
        setCompletion(c);
        setJournal(j.text);
        setJournalImage(j.image);
        setLoading(false);
      })();
      return () => {
        active = false;
      };
    }, [user, date]),
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <Text style={styles.info}>Loading…</Text>
      </SafeAreaView>
    );
  }

  const names = completion ? Object.values(completion.entries ?? {}) : [];
  const total = completion?.totalHabits ?? names.length;
  const xpEarned = names.length * 10;

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.date}>{date}</Text>

        <View style={styles.summaryCard}>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Completed</Text>
            <Text style={styles.summaryValue}>
              {names.length} of {total}
            </Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>XP earned</Text>
            <Text style={styles.summaryValue}>+{xpEarned} XP</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Habits completed</Text>
        {names.length === 0 ? (
          <Text style={styles.info}>No habits were completed this day.</Text>
        ) : (
          names.map((name, i) => (
            <View key={i} style={styles.habitCard}>
              <Text style={styles.checkmark}>✓</Text>
              <Text style={styles.habitText}>{name}</Text>
            </View>
          ))
        )}

        <Text style={styles.sectionTitle}>Journal note</Text>
        <View style={styles.journalCard}>
          {journalImage && (
            <Image source={{ uri: journalImage }} style={styles.journalImage} />
          )}
          <Text style={journal ? styles.journalText : styles.journalEmpty}>
            {journal || 'No journal note for this day.'}
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#ffffff' },
  content: { padding: 24, gap: 12 },
  date: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2e7d32',
    textAlign: 'center',
    marginBottom: 6,
  },
  info: { textAlign: 'center', color: '#777777', marginTop: 16 },
  summaryCard: {
    backgroundColor: '#f1f8f2',
    borderRadius: 8,
    padding: 14,
    gap: 6,
  },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between' },
  summaryLabel: { fontSize: 14, color: '#555555' },
  summaryValue: { fontSize: 14, fontWeight: 'bold', color: '#2e7d32' },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2e7d32',
    marginTop: 12,
  },
  habitCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    padding: 12,
  },
  checkmark: {
    color: '#ffffff',
    backgroundColor: '#2e7d32',
    width: 24,
    height: 24,
    borderRadius: 4,
    textAlign: 'center',
    lineHeight: 24,
    fontWeight: 'bold',
  },
  habitText: { flex: 1, fontSize: 15, color: '#333333' },
  journalCard: {
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    padding: 14,
    minHeight: 80,
    gap: 10,
  },
  journalImage: {
    width: 180,
    height: 180,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  journalText: { fontSize: 15, color: '#333333' },
  journalEmpty: { fontSize: 15, color: '#9e9e9e', fontStyle: 'italic' },
});
