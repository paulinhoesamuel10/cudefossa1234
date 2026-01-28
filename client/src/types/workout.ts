export interface Event {
  id: string;
  type: "set" | "rest";
  exerciseId: string;
  startedAt: number;
  finishedAt: number | null;
  pausedAt: number | null;
  totalPausedTime: number;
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
  status: "running" | "paused" | "finished";
  exercises: Exercise[];
}

// Helper types para compatibilidade com o código do Agent
export type SessionWithExercises = Session;
export type ExerciseWithEvents = Exercise & { events: Event[] };
