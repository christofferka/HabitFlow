// A habit tracked by the signed-in user. `id` is the Firestore document id.
export interface Habit {
  id: string;
  name: string;
  createdAt?: number;
}

// Completion document for a single day (stored in Firestore under the user).
// `entries` maps habitId → habit name at the moment it was completed. The
// name snapshot means history survives even when a habit is later renamed
// or deleted.
export interface CompletionDoc {
  date: string; // YYYY-MM-DD (local calendar date)
  entries: Record<string, string>;
  // Snapshot of how many habits existed when this day was recorded. Stored
  // so streak logic (US23) can tell whether a past day was fully completed
  // even if habits are later added or removed. Older documents may not
  // contain this field — treat as unknown / not counted.
  totalHabits?: number;
}
