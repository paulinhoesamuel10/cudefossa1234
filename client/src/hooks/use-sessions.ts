import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { type InsertSession, type SessionWithExercises, type Session } from "@shared/schema";

// --- Queries ---

export function useSessions() {
  return useQuery({
    queryKey: [api.sessions.list.path],
    queryFn: async () => {
      const res = await fetch(api.sessions.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch sessions");
      return api.sessions.list.responses[200].parse(await res.json());
    },
  });
}

export function useSession(id: number) {
  return useQuery({
    queryKey: [api.sessions.get.path, id],
    queryFn: async () => {
      const url = buildUrl(api.sessions.get.path, { id });
      const res = await fetch(url, { credentials: "include" });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error("Failed to fetch session");
      return api.sessions.get.responses[200].parse(await res.json());
    },
    // Poll active session frequently for status updates if needed, 
    // though optimistically updating is better.
    refetchInterval: (query) => {
      const data = query.state.data as SessionWithExercises | undefined;
      return data && data.status === 'running' ? 5000 : false; 
    }
  });
}

// --- Mutations ---

export function useCreateSession() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: InsertSession) => {
      const res = await fetch(api.sessions.create.path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to create session");
      return api.sessions.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.sessions.list.path] });
    },
  });
}

export function useUpdateSession() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...data }: { id: number } & Partial<InsertSession>) => {
      const url = buildUrl(api.sessions.update.path, { id });
      const res = await fetch(url, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to update session");
      return api.sessions.update.responses[200].parse(await res.json());
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [api.sessions.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.sessions.get.path, data.id] });
    },
  });
}

// Helper to pause/resume/finish session
export function useSessionControls(sessionId: number) {
  const update = useUpdateSession();
  
  const pause = () => update.mutate({ 
    id: sessionId, 
    status: 'paused', 
    pausedAt: Date.now() 
  });
  
  // Resuming requires calculating new totalPausedTime on the backend typically, 
  // or we can pass the logic here. Let's assume the backend handles complex logic 
  // OR we follow the simple contract: send raw fields.
  // The backend should ideally handle the "add to totalPausedTime" logic if we just send status='running'.
  // But our schema is raw. Let's send the raw updates needed.
  // We need the current session state to calculate correctly, so this is best done in component logic 
  // or a smarter hook that reads current state.
  
  const finish = () => update.mutate({ 
    id: sessionId, 
    status: 'finished', 
    finishedAt: Date.now() 
  });

  return { pause, finish, isPending: update.isPending };
}
