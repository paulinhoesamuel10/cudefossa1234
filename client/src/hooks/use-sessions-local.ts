import { useWorkoutStore } from "../store/workoutStore";
import { useEffect } from "react";

// Hook para listar todas as sessões
export function useSessions() {
  const sessions = useWorkoutStore((state) => state.sessions);
  const loadFromStorage = useWorkoutStore((state) => state.loadFromStorage);

  useEffect(() => {
    loadFromStorage();
  }, [loadFromStorage]);

  return {
    data: sessions,
    isLoading: false,
    error: null,
  };
}

// Hook para pegar uma sessão específica (reativo)
export function useSession(id: string | number) {
  const session = useWorkoutStore(
    (state) => state.sessions.find((s) => s.id === String(id)) || null,
  );

  return {
    data: session,
    isLoading: false,
    error: null,
  };
}

// Hook para criar sessão
export function useCreateSession() {
  const createSession = useWorkoutStore((state) => state.createSession);

  return {
    mutate: (data: { name?: string }) => {
      return createSession(data.name);
    },
    mutateAsync: async (data: { name?: string }) => {
      return createSession(data.name);
    },
    isPending: false,
  };
}

// Hook para atualizar sessão (aceita campos livres)
export function useUpdateSession() {
  const updateSession = useWorkoutStore((state) => state.updateSession);
  const finishSession = useWorkoutStore((state) => state.finishSession);

  return {
    mutate: (data: { id: string | number; [key: string]: any }) => {
      const id = String(data.id);
      if (data.status === "finished") {
        finishSession(id);
        return;
      }
      const { id: _, ...updates } = data;
      updateSession(id, updates as any);
    },
    mutateAsync: async (data: { id: string | number; [key: string]: any }) => {
      const id = String(data.id);
      if (data.status === "finished") {
        finishSession(id);
        return data;
      }
      const { id: _, ...updates } = data;
      updateSession(id, updates as any);
      return data;
    },
    isPending: false,
  };
}

// Hook para deletar sessão
export function useDeleteSession() {
  const deleteSession = useWorkoutStore((state) => state.deleteSession);

  return {
    mutate: (data: { id: string | number }) => {
      deleteSession(String(data.id));
    },
    mutateAsync: async (data: { id: string | number }) => {
      deleteSession(String(data.id));
      return data;
    },
    isPending: false,
  };
}

// Hook para controles de sessão (pause/resume/finish)
export function useSessionControls(sessionId: string | number) {
  const pauseSession = useWorkoutStore((state) => state.pauseSession);
  const resumeSession = useWorkoutStore((state) => state.resumeSession);
  const finishSession = useWorkoutStore((state) => state.finishSession);

  const id = String(sessionId);

  return {
    pause: () => pauseSession(id),
    resume: () => resumeSession(id),
    finish: () => finishSession(id),
    isPending: false,
  };
}

// ✅ NEW: reorder exercises
export function useReorderExercises() {
  const reorderExercises = useWorkoutStore((state) => state.reorderExercises);

  return {
    mutate: (data: {
      sessionId: string | number;
      orderedExerciseIds: string[];
    }) => {
      reorderExercises(String(data.sessionId), data.orderedExerciseIds);
    },
    mutateAsync: async (data: {
      sessionId: string | number;
      orderedExerciseIds: string[];
    }) => {
      reorderExercises(String(data.sessionId), data.orderedExerciseIds);
      return data;
    },
    isPending: false,
  };
}
