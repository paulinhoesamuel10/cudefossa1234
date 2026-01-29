import { create } from "zustand";
import { nanoid } from "nanoid";
import { Session, Exercise, Event } from "../types/workout";

interface WorkoutState {
  sessions: Session[];

  // Session actions
  createSession: (name?: string) => Session;
  updateSession: (
    id: string,
    updates: Partial<Omit<Session, "id" | "exercises">>,
  ) => void;
  finishSession: (id: string) => void;
  pauseSession: (id: string) => void;
  resumeSession: (id: string) => void;
  deleteSession: (id: string) => void;

  reorderExercises: (sessionId: string, orderedExerciseIds: string[]) => void;

  // Exercise actions
  createExercise: (sessionId: string, name?: string) => Exercise;
  updateExercise: (
    id: string,
    sessionId: string,
    updates: Partial<Omit<Exercise, "id" | "events">>,
  ) => void;
  finishExercise: (id: string, sessionId: string) => void;

  // Event actions
  createEvent: (
    exerciseId: string,
    sessionId: string,
    type: "set" | "rest",
  ) => Event;
  updateEvent: (
    id: string,
    exerciseId: string,
    sessionId: string,
    updates: Partial<Omit<Event, "id">>,
  ) => void;

  // ✅ NEW: delete a specific event (set/rest)
  deleteEvent: (id: string, exerciseId: string, sessionId: string) => void;

  // Queries
  getSession: (id: string) => Session | null;
  getSessions: () => Session[];

  // Persistence
  loadFromStorage: () => void;
  saveToStorage: () => void;
}

export const useWorkoutStore = create<WorkoutState>((set, get) => ({
  sessions: [],

  createSession: (name?: string) => {
    const now = Date.now();
    const sessions = get().sessions;

    const newSession: Session = {
      id: nanoid(),
      name: name || `Session ${sessions.length + 1}`,
      startedAt: now,
      finishedAt: null,
      pausedAt: null,
      totalPausedTime: 0,
      status: "running",
      exercises: [],
    };

    set({ sessions: [...sessions, newSession] });
    get().saveToStorage();
    return newSession;
  },

  updateSession: (id, updates) => {
    set((state) => ({
      sessions: state.sessions.map((s) =>
        s.id === id ? { ...s, ...updates } : s,
      ),
    }));
    get().saveToStorage();
  },

  finishSession: (id) => {
    set((state) => ({
      sessions: state.sessions.map((s) =>
        s.id === id
          ? { ...s, finishedAt: Date.now(), status: "finished" as const }
          : s,
      ),
    }));
    get().saveToStorage();
  },

  pauseSession: (id) => {
    const now = Date.now();
    set((state) => ({
      sessions: state.sessions.map((s) => {
        if (s.id !== id) return s;

        const updatedExercises = s.exercises.map((ex) => {
          if (ex.finishedAt) return ex;

          const updatedEvents = ex.events.map((ev) => {
            if (ev.finishedAt || ev.pausedAt) return ev;
            return { ...ev, pausedAt: now };
          });

          return { ...ex, pausedAt: now, events: updatedEvents };
        });

        return {
          ...s,
          pausedAt: now,
          status: "paused" as const,
          exercises: updatedExercises,
        };
      }),
    }));
    get().saveToStorage();
  },

  resumeSession: (id) => {
    const now = Date.now();
    set((state) => ({
      sessions: state.sessions.map((s) => {
        if (s.id !== id || !s.pausedAt) return s;

        const pauseDuration = now - s.pausedAt;

        const updatedExercises = s.exercises.map((ex) => {
          if (ex.finishedAt || !ex.pausedAt) return ex;

          const updatedEvents = ex.events.map((ev) => {
            if (ev.finishedAt || !ev.pausedAt) return ev;
            return {
              ...ev,
              totalPausedTime: ev.totalPausedTime + (now - ev.pausedAt),
              pausedAt: null,
            };
          });

          return {
            ...ex,
            totalPausedTime: ex.totalPausedTime + pauseDuration,
            pausedAt: null,
            events: updatedEvents,
          };
        });

        return {
          ...s,
          totalPausedTime: s.totalPausedTime + pauseDuration,
          pausedAt: null,
          status: "running" as const,
          exercises: updatedExercises,
        };
      }),
    }));
    get().saveToStorage();
  },

  deleteSession: (id) => {
    set((state) => ({
      sessions: state.sessions.filter((s) => s.id !== id),
    }));
    get().saveToStorage();
  },

  reorderExercises: (sessionId, orderedExerciseIds) => {
    set((state) => ({
      sessions: state.sessions.map((s) => {
        if (s.id !== sessionId) return s;

        const byId = new Map(s.exercises.map((ex) => [ex.id, ex] as const));
        const reordered = orderedExerciseIds
          .map((id) => byId.get(id))
          .filter(Boolean) as Exercise[];

        if (reordered.length !== s.exercises.length) {
          const inOrder = new Set(reordered.map((ex) => ex.id));
          const missing = s.exercises.filter((ex) => !inOrder.has(ex.id));
          reordered.push(...missing);
        }

        return { ...s, exercises: reordered };
      }),
    }));
    get().saveToStorage();
  },

  createExercise: (sessionId, name) => {
    const session = get().sessions.find((s) => s.id === sessionId);
    if (!session) throw new Error("Session not found");

    const exerciseNumber = session.exercises.length + 1;

    const newExercise: Exercise = {
      id: nanoid(),
      name: name || `Exercise ${exerciseNumber}`,
      sessionId,
      startedAt: Date.now(),
      finishedAt: null,
      pausedAt: null,
      totalPausedTime: 0,
      events: [],
    };

    set((state) => ({
      sessions: state.sessions.map((s) =>
        s.id === sessionId
          ? { ...s, exercises: [...s.exercises, newExercise] }
          : s,
      ),
    }));
    get().saveToStorage();
    return newExercise;
  },

  updateExercise: (id, sessionId, updates) => {
    set((state) => ({
      sessions: state.sessions.map((s) =>
        s.id === sessionId
          ? {
              ...s,
              exercises: s.exercises.map((ex) =>
                ex.id === id ? { ...ex, ...updates } : ex,
              ),
            }
          : s,
      ),
    }));
    get().saveToStorage();
  },

  finishExercise: (id, sessionId) => {
    set((state) => ({
      sessions: state.sessions.map((s) =>
        s.id === sessionId
          ? {
              ...s,
              exercises: s.exercises.map((ex) =>
                ex.id === id ? { ...ex, finishedAt: Date.now() } : ex,
              ),
            }
          : s,
      ),
    }));
    get().saveToStorage();
  },

  createEvent: (exerciseId, sessionId, type) => {
    const newEvent: Event = {
      id: nanoid(),
      type,
      exerciseId,
      startedAt: Date.now(),
      finishedAt: null,
      pausedAt: null,
      totalPausedTime: 0,
    };

    set((state) => ({
      sessions: state.sessions.map((s) =>
        s.id === sessionId
          ? {
              ...s,
              exercises: s.exercises.map((ex) =>
                ex.id === exerciseId
                  ? { ...ex, events: [...ex.events, newEvent] }
                  : ex,
              ),
            }
          : s,
      ),
    }));
    get().saveToStorage();
    return newEvent;
  },

  updateEvent: (id, exerciseId, sessionId, updates) => {
    set((state) => ({
      sessions: state.sessions.map((s) =>
        s.id === sessionId
          ? {
              ...s,
              exercises: s.exercises.map((ex) =>
                ex.id === exerciseId
                  ? {
                      ...ex,
                      events: ex.events.map((ev) =>
                        ev.id === id ? { ...ev, ...updates } : ev,
                      ),
                    }
                  : ex,
              ),
            }
          : s,
      ),
    }));
    get().saveToStorage();
  },

  // ✅ NEW: delete an event from an exercise
  deleteEvent: (id, exerciseId, sessionId) => {
    set((state) => ({
      sessions: state.sessions.map((s) =>
        s.id === sessionId
          ? {
              ...s,
              exercises: s.exercises.map((ex) =>
                ex.id === exerciseId
                  ? { ...ex, events: ex.events.filter((ev) => ev.id !== id) }
                  : ex,
              ),
            }
          : s,
      ),
    }));
    get().saveToStorage();
  },

  getSession: (id) => {
    return get().sessions.find((s) => s.id === id) || null;
  },

  getSessions: () => {
    return get().sessions;
  },

  loadFromStorage: () => {
    try {
      const stored = localStorage.getItem("workout-timer-data");
      if (stored) {
        const data = JSON.parse(stored);
        set({ sessions: data.sessions || [] });
      }
    } catch (error) {
      console.error("Failed to load from storage:", error);
    }
  },

  saveToStorage: () => {
    try {
      const { sessions } = get();
      localStorage.setItem("workout-timer-data", JSON.stringify({ sessions }));
    } catch (error) {
      console.error("Failed to save to storage:", error);
    }
  },
}));
