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
  weightKg?: string;
  weight_kg?: string; // keep for compatibility if it exists somewhere
  rir?: number;
  rpe?: string;
  notes?: string;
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

export interface ExerciseWithEvents extends Exercise {
  events: Event[];
}
