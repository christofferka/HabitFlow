// A single habit the user wants to track.
export interface Habit {
  id: string;
  name: string;
}

// Completion status saved to AsyncStorage.
// `date` is the day the status applies to (YYYY-MM-DD).
// `done` maps habit id → true if completed that day.
export interface Completions {
  date: string;
  done: Record<string, boolean>;
}
