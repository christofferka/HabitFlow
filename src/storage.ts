import AsyncStorage from '@react-native-async-storage/async-storage';
import { Completions, Habit } from './types';

const HABITS_KEY = 'habitflow:habits';
const COMPLETIONS_KEY = 'habitflow:completions';

// Example habits shown on first launch only.
const DEFAULT_HABITS: Habit[] = [
  { id: '1', name: 'Read 10 pages' },
  { id: '2', name: 'Go for a run' },
  { id: '3', name: 'Wake up at 7 AM' },
  { id: '4', name: 'Study for 1 hour' },
];

// Returns today's date as "YYYY-MM-DD".
export function todayKey(): string {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

export async function loadHabits(): Promise<Habit[]> {
  const raw = await AsyncStorage.getItem(HABITS_KEY);
  // First launch: seed with defaults and save them.
  if (raw === null) {
    await AsyncStorage.setItem(HABITS_KEY, JSON.stringify(DEFAULT_HABITS));
    return DEFAULT_HABITS;
  }
  return JSON.parse(raw) as Habit[];
}

export async function saveHabits(habits: Habit[]): Promise<void> {
  await AsyncStorage.setItem(HABITS_KEY, JSON.stringify(habits));
}

// Loads completion status for today. If the saved date is from a previous
// day, we return an empty object → completions reset automatically.
export async function loadCompletions(): Promise<Record<string, boolean>> {
  const raw = await AsyncStorage.getItem(COMPLETIONS_KEY);
  if (raw === null) return {};
  const parsed = JSON.parse(raw) as Completions;
  if (parsed.date !== todayKey()) return {};
  return parsed.done;
}

export async function saveCompletions(done: Record<string, boolean>): Promise<void> {
  const data: Completions = { date: todayKey(), done };
  await AsyncStorage.setItem(COMPLETIONS_KEY, JSON.stringify(data));
}
