import { useWorkoutStore } from "../store/workoutStore";

// Hook para criar exercício
export function useCreateExercise() {
  const createExercise = useWorkoutStore((state) => state.createExercise);

  return {
    mutate: (data: { sessionId: string | number; name?: string }) => {
      return createExercise(String(data.sessionId), data.name);
    },
    mutateAsync: async (data: {
      sessionId: string | number;
      name?: string;
    }) => {
      return createExercise(String(data.sessionId), data.name);
    },
    isPending: false,
  };
}

// Hook para atualizar exercício
export function useUpdateExercise() {
  const updateExercise = useWorkoutStore((state) => state.updateExercise);
  const finishExercise = useWorkoutStore((state) => state.finishExercise);

  return {
    mutate: (data: {
      id: string | number;
      sessionId: string | number;
      finishedAt?: number;
      [key: string]: any;
    }) => {
      const id = String(data.id);
      const sessionId = String(data.sessionId);

      if (data.finishedAt !== undefined) {
        finishExercise(id, sessionId);
      } else {
        const { id: _, sessionId: __, ...updates } = data;
        updateExercise(id, sessionId, updates as any);
      }
    },
    mutateAsync: async (data: any) => {
      const id = String(data.id);
      const sessionId = String(data.sessionId);

      if (data.finishedAt !== undefined) {
        finishExercise(id, sessionId);
      } else {
        const { id: _, sessionId: __, ...updates } = data;
        updateExercise(id, sessionId, updates as any);
      }
      return data;
    },
    isPending: false,
  };
}

// Hook para criar evento (set/rest)
export function useCreateEvent() {
  const createEvent = useWorkoutStore((state) => state.createEvent);

  return {
    mutate: (data: {
      exerciseId: string | number;
      sessionId: string | number;
      type: "set" | "rest";
    }) => {
      return createEvent(
        String(data.exerciseId),
        String(data.sessionId),
        data.type,
      );
    },
    mutateAsync: async (data: {
      exerciseId: string | number;
      sessionId: string | number;
      type: "set" | "rest";
    }) => {
      return createEvent(
        String(data.exerciseId),
        String(data.sessionId),
        data.type,
      );
    },
    isPending: false,
  };
}

// Hook para atualizar evento
export function useUpdateEvent() {
  const updateEvent = useWorkoutStore((state) => state.updateEvent);

  return {
    mutate: (data: {
      id: string | number;
      exerciseId?: string | number;
      sessionId: string | number;
      finishedAt?: number;
      [key: string]: any;
    }) => {
      const { exerciseId, ...rest } = data;
      if (!exerciseId) {
        console.error("exerciseId is required for updateEvent");
        return;
      }
      updateEvent(
        String(data.id),
        String(exerciseId),
        String(data.sessionId),
        rest as any,
      );
    },
    mutateAsync: async (data: {
      id: string | number;
      exerciseId?: string | number;
      sessionId: string | number;
      finishedAt?: number;
      [key: string]: any;
    }) => {
      const { exerciseId, ...rest } = data;
      if (!exerciseId) throw new Error("exerciseId is required");
      updateEvent(
        String(data.id),
        String(exerciseId),
        String(data.sessionId),
        rest as any,
      );
      return data;
    },
    isPending: false,
  };
}

// ✅ NEW: Hook para deletar evento (set/rest)
export function useDeleteEvent() {
  const deleteEvent = useWorkoutStore((state) => state.deleteEvent);

  return {
    mutate: (data: {
      id: string | number;
      exerciseId: string | number;
      sessionId: string | number;
    }) => {
      deleteEvent(
        String(data.id),
        String(data.exerciseId),
        String(data.sessionId),
      );
    },
    mutateAsync: async (data: {
      id: string | number;
      exerciseId: string | number;
      sessionId: string | number;
    }) => {
      deleteEvent(
        String(data.id),
        String(data.exerciseId),
        String(data.sessionId),
      );
      return data;
    },
    isPending: false,
  };
}
