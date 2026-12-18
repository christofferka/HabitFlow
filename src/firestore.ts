// Firestore helpers for the signed-in user's habits and completions.
//
// Data model (all under the current user's uid):
//   users/{uid}/habits/{habitId}            → { name, createdAt }
//   users/{uid}/completions/{YYYY-MM-DD}    → { date, entries: { habitId: name } }
//
// Storing the habit *name* inside the completion document means history and
// XP survive even if a habit is later renamed or deleted.
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db } from './firebase';
import { CompletionDoc, Habit } from './types';

// Returns today's date as "YYYY-MM-DD" using local calendar time.
export function todayKey(): string {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

const habitsCol = (uid: string) => collection(db, 'users', uid, 'habits');
const completionsCol = (uid: string) =>
  collection(db, 'users', uid, 'completions');

// ---------- Habits ----------

export async function fetchHabits(uid: string): Promise<Habit[]> {
  const snap = await getDocs(query(habitsCol(uid), orderBy('createdAt', 'asc')));
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Habit, 'id'>) }));
}

export async function createHabit(uid: string, name: string): Promise<void> {
  await addDoc(habitsCol(uid), { name, createdAt: Date.now() });
}

export async function renameHabit(
  uid: string,
  id: string,
  name: string,
): Promise<void> {
  await updateDoc(doc(habitsCol(uid), id), { name });
}

// Deletes a habit AND removes it from every past completion document so it
// disappears from history. Also decrements `totalHabits` on each doc so the
// streak doesn't suddenly mark old "success" days as partial just because
// the habit vanished. Days that end up empty after cleanup are deleted
// entirely.
export async function deleteHabit(uid: string, id: string): Promise<void> {
  await deleteDoc(doc(habitsCol(uid), id));

  const snap = await getDocs(completionsCol(uid));
  for (const docSnap of snap.docs) {
    const data = docSnap.data() as CompletionDoc;
    const entries = { ...(data.entries ?? {}) };
    const hadEntry = id in entries;
    delete entries[id];

    // Only touch totalHabits on days where the habit was actually recorded —
    // otherwise we'd shrink the denominator on days the habit never existed.
    const newTotal = hadEntry
      ? Math.max(0, (data.totalHabits ?? 0) - 1)
      : (data.totalHabits ?? 0);

    if (Object.keys(entries).length === 0 && newTotal === 0) {
      await deleteDoc(docSnap.ref);
    } else if (hadEntry) {
      await setDoc(docSnap.ref, {
        date: data.date,
        entries,
        totalHabits: newTotal,
      });
    }
  }
}

// ---------- Completions ----------

export async function fetchTodayCompletions(
  uid: string,
): Promise<Record<string, string>> {
  const snap = await getDoc(doc(completionsCol(uid), todayKey()));
  if (!snap.exists()) return {};
  return (snap.data() as CompletionDoc).entries ?? {};
}

// Marks a habit done (or undone) for today and writes it to Firestore.
// `totalHabits` is a snapshot of how many habits the user had when the day
// was recorded — used by the streak calculation (US23) so that past days
// are judged against the state they had back then.
export async function setTodayCompletion(
  uid: string,
  habitId: string,
  habitName: string,
  done: boolean,
  totalHabits: number,
): Promise<void> {
  const ref = doc(completionsCol(uid), todayKey());
  const snap = await getDoc(ref);
  const current = snap.exists()
    ? ((snap.data() as CompletionDoc).entries ?? {})
    : {};
  const next = { ...current };
  if (done) {
    next[habitId] = habitName;
  } else {
    delete next[habitId];
  }
  await setDoc(ref, { date: todayKey(), entries: next, totalHabits });
}

// ---------- Journal ----------
// One note per calendar day. Document id IS the date (YYYY-MM-DD).

export interface JournalEntry {
  date: string;
  text: string;
  updatedAt: number;
  // Optional attached photo. Stored as a "data:image/jpeg;base64,…" string
  // directly inside the Firestore document to keep the data model simple
  // (no separate Firebase Storage bucket / download URL to manage). The
  // image is aggressively resized + compressed before saving so the whole
  // document stays under Firestore's 1 MB limit.
  image?: string;
}

const journalCol = (uid: string) => collection(db, 'users', uid, 'journal');

export async function fetchTodayJournal(
  uid: string,
): Promise<{ text: string; image?: string }> {
  const snap = await getDoc(doc(journalCol(uid), todayKey()));
  if (!snap.exists()) return { text: '' };
  const data = snap.data() as JournalEntry;
  return { text: data.text ?? '', image: data.image };
}

export async function saveJournal(
  uid: string,
  text: string,
  image?: string,
): Promise<void> {
  // Firestore doesn't allow `undefined` values — omit the field entirely
  // when the user hasn't attached a photo.
  const data: Omit<JournalEntry, 'image'> & { image?: string } = {
    date: todayKey(),
    text,
    updatedAt: Date.now(),
  };
  if (image) data.image = image;
  await setDoc(doc(journalCol(uid), todayKey()), data);
}

export async function fetchAllJournal(uid: string): Promise<JournalEntry[]> {
  const snap = await getDocs(journalCol(uid));
  return snap.docs.map((d) => d.data() as JournalEntry);
}

// Reads the journal note for a specific date (used by the Day detail view).
export async function fetchJournalForDate(
  uid: string,
  date: string,
): Promise<{ text: string; image?: string }> {
  const snap = await getDoc(doc(journalCol(uid), date));
  if (!snap.exists()) return { text: '' };
  const data = snap.data() as JournalEntry;
  return { text: data.text ?? '', image: data.image };
}

// Reads the completion document for a specific date (used by the Day
// detail view).
export async function fetchCompletionForDate(
  uid: string,
  date: string,
): Promise<CompletionDoc | null> {
  const snap = await getDoc(doc(completionsCol(uid), date));
  if (!snap.exists()) return null;
  return snap.data() as CompletionDoc;
}

// Reads every completion document for the user (used by History + XP).
export async function fetchAllCompletions(uid: string): Promise<CompletionDoc[]> {
  const snap = await getDocs(completionsCol(uid));
  return snap.docs.map((d) => d.data() as CompletionDoc);
}

// Sums all completions ever and converts to XP + level + progress within
// the current level (US22). 10 XP per completed habit; 100 XP per level.
export function calcXpAndLevel(completions: CompletionDoc[]): {
  xp: number;
  level: number;
  xpInLevel: number;
  xpToNext: number;
} {
  let count = 0;
  for (const c of completions) count += Object.keys(c.entries ?? {}).length;
  const xp = count * 10;
  const level = Math.floor(xp / 100) + 1;
  const xpInLevel = xp % 100;
  const xpToNext = 100 - xpInLevel;
  return { xp, level, xpInLevel, xpToNext };
}

// Returns the ISO date (YYYY-MM-DD) that is `offsetDays` before `fromDate`.
// Positive offset = further in the past.
function offsetDate(fromDate: string, offsetDays: number): string {
  const [y, m, d] = fromDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() - offsetDays);
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${dt.getFullYear()}-${mm}-${dd}`;
}

// Streak rules (US23):
// - A "successful" day has totalHabits > 0 AND every habit completed.
// - Streak = consecutive successful days ending today (or yesterday if
//   today is still in progress).
// - Missing an entire day resets the streak.
// - Today being unfinished must NOT reset an existing streak.
// Historical limitation: completion documents created before this feature
// shipped don't carry `totalHabits`, so they are treated as "unknown" and
// stop the walk. Reliable streak tracking therefore begins the first day
// the user toggles a habit after this update.
export function calcStreak(
  completions: CompletionDoc[],
  today: string = todayKey(),
): number {
  // Build a lookup: date → "success" | "partial" (we only distinguish between
  // these two; anything else → day missing).
  const byDate = new Map<string, 'success' | 'partial'>();
  for (const c of completions) {
    const total = c.totalHabits ?? 0;
    const done = Object.keys(c.entries ?? {}).length;
    if (total > 0 && done === total) byDate.set(c.date, 'success');
    else if (total > 0) byDate.set(c.date, 'partial');
  }

  // Decide where to start counting. If today isn't a success yet, we start
  // at yesterday so an in-progress day never cancels the streak.
  let cursor = byDate.get(today) === 'success' ? today : offsetDate(today, 1);

  let streak = 0;
  while (byDate.get(cursor) === 'success') {
    streak++;
    cursor = offsetDate(cursor, 1);
  }
  return streak;
}
