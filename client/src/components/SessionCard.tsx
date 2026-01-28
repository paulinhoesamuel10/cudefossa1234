import { useEffect, useState } from "react";
import { type Session } from "../types/workout";
import { formatTime, getElapsed } from "@/lib/time";
import { useLocation } from "wouter";
import { Play, Pause, Clock, CheckCircle2, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { useDeleteSession } from "@/hooks/use-sessions-local";

interface SessionCardProps {
  session: Session;
}

export function SessionCard({ session }: SessionCardProps) {
  const [, setLocation] = useLocation();
  const deleteSession = useDeleteSession();

  const isActive = session.status !== "finished";
  const isPaused = session.status === "paused";

  // Force re-render every second ONLY when session is actively running
  const [, forceTick] = useState(0);
  useEffect(() => {
    if (!isActive || isPaused) return;

    const id = window.setInterval(() => {
      forceTick((t) => t + 1);
    }, 1000);

    return () => window.clearInterval(id);
  }, [isActive, isPaused]);

  const elapsed = getElapsed(
    session.startedAt,
    session.finishedAt,
    session.pausedAt,
    session.totalPausedTime,
  );

  const exerciseCount = session.exercises.length;
  const completedExercises = session.exercises.filter(
    (ex) => ex.finishedAt,
  ).length;

  const handleDelete = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    const ok = window.confirm(
      `Delete session "${session.name}"? This cannot be undone.`,
    );
    if (!ok) return;

    deleteSession.mutate({ id: session.id });
  };

  return (
    <button
      onClick={() => setLocation(`/session/${session.id}`)}
      className={cn(
        "glass-card rounded-2xl p-6 text-left transition-all hover:scale-[1.02] w-full",
        isActive && "border-primary/50",
      )}
    >
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <h3 className="text-xl font-bold mb-1">{session.name}</h3>
          <p className="text-xs text-muted-foreground">
            {format(session.startedAt, "MMM d, yyyy • h:mm a")}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Status */}
          {isActive ? (
            <span
              className={cn(
                "px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-1.5",
                isPaused
                  ? "bg-yellow-500/10 text-yellow-500 border border-yellow-500/20"
                  : "bg-primary/10 text-primary border border-primary/20 animate-pulse",
              )}
            >
              {isPaused ? (
                <>
                  <Pause className="w-3 h-3" />
                  Paused
                </>
              ) : (
                <>
                  <Play className="w-3 h-3 fill-current" />
                  Active
                </>
              )}
            </span>
          ) : (
            <CheckCircle2 className="w-6 h-6 text-green-500" />
          )}

          {/* Delete */}
          <Button
            variant="ghost"
            size="icon"
            onClick={handleDelete}
            className="h-9 w-9 text-red-400 hover:text-red-300 hover:bg-red-500/10"
            title="Delete session"
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <div className="flex items-center gap-4 mb-4">
        <div className="flex items-center gap-2 text-muted-foreground">
          <Clock className="w-4 h-4" />
          <span className="font-mono text-lg font-bold text-foreground">
            {formatTime(elapsed)}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <span>
          {completedExercises} / {exerciseCount} exercises completed
        </span>
      </div>
    </button>
  );
}
