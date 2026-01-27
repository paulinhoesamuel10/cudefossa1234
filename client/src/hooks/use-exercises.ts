import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { type InsertExercise, type InsertEvent } from "@shared/schema";

export function useCreateExercise() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ sessionId, name }: { sessionId: number, name: string }) => {
      const url = buildUrl(api.exercises.create.path, { sessionId });
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, startedAt: Date.now() }), // Auto-start on creation
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to create exercise");
      return api.exercises.create.responses[201].parse(await res.json());
    },
    onSuccess: (_, vars) => {
      // Invalidate the session to refresh the list
      queryClient.invalidateQueries({ queryKey: [api.sessions.get.path, vars.sessionId] });
    },
  });
}

export function useUpdateExercise() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, sessionId, ...data }: { id: number, sessionId: number } & Partial<InsertExercise>) => {
      const url = buildUrl(api.exercises.update.path, { id });
      const res = await fetch(url, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to update exercise");
      return api.exercises.update.responses[200].parse(await res.json());
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: [api.sessions.get.path, vars.sessionId] });
    },
  });
}

// --- Events (Sets/Rests) ---

export function useCreateEvent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ sessionId, exerciseId, type }: { sessionId: number, exerciseId: number, type: 'set' | 'rest' }) => {
      const url = buildUrl(api.events.create.path, { exerciseId });
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, startedAt: Date.now() }),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to create event");
      return api.events.create.responses[201].parse(await res.json());
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: [api.sessions.get.path, vars.sessionId] });
    },
  });
}

export function useUpdateEvent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, sessionId, ...data }: { id: number, sessionId: number } & Partial<InsertEvent>) => {
      const url = buildUrl(api.events.update.path, { id });
      const res = await fetch(url, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to update event");
      return api.events.update.responses[200].parse(await res.json());
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: [api.sessions.get.path, vars.sessionId] });
    },
  });
}
