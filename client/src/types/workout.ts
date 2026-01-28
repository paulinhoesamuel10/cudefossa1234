export type SessionStatus = "running" | "paused" | "finished";

export type EventType = "set" | "rest";

export interface Event {
  id: string;
  type: EventType;
  exerciseId: string;

  startedAt: number;
  finishedAt: number | null;

  pausedAt: number | null;
  totalPausedTime: number;

  // Execution capture (only meaningful for type === "set")
  reps?: number;
  rir?: number;
  rpe?: string; // allow "7.5"
  notes?: string;

  // weight field: support both camelCase & snake_case for compatibility
  weightKg?: string; // allow "22.5"
  weight_kg?: string; // legacy/DB naming compatibility
}

export interface Exercise {
  id: string;
  name: string;
  sessionId: string;

  startedAt: number;
  finishedAt: number | null;

  pausedAt: number | null;
  totalPausedTime: number;

  events: Event[];
}

export interface Session {
  id: string;
  name: string;

  startedAt: number;
  finishedAt: number | null;

  pausedAt: number | null;
  totalPausedTime: number;

  status: SessionStatus;
  exercises: Exercise[];
}

// For your current app, Exercise already includes events
export type ExerciseWithEvents = Exercise;
