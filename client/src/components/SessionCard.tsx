import { useEffect, useState } from "react";
import type { MouseEvent } from "react";
import { type Session } from "../types/workout";
import { formatTime, getElapsed } from "@/lib/time";
import { useLocation } from "wouter";
import { Play, Pause, Clock, CheckCircle2, Trash2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { useDeleteSession } from "@/hooks/use-sessions-local";
import { useI18n } from "@/i18n/LanguageContext";

interface SessionCardProps {
  session: Session;
}

export function SessionCard({ session }: SessionCardProps) {
  const [, setLocation] = useLocation();
  const deleteSession = useDeleteSession();

  const { t } = useI18n();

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

  // --- iOS-like confirm modal state ---
  const [confirmOpen, setConfirmOpen] = useState(false);

  // Close on Escape (desktop)
  useEffect(() => {
    if (!confirmOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setConfirmOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [confirmOpen]);

  const openConfirm = (e: MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setConfirmOpen(true);
  };

  const closeConfirm = (e?: MouseEvent) => {
    e?.preventDefault();
    e?.stopPropagation();
    setConfirmOpen(false);
  };

  const confirmDelete = (e: MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    deleteSession.mutate({ id: session.id });
    setConfirmOpen(false);
  };

  const goToSession = () => setLocation(`/session/${session.id}`);

  return (
    <>
      {/* IMPORTANT: this is a DIV (not a button) to avoid nested button issues on iOS */}
      <div
        role="button"
        tabIndex={0}
        onClick={goToSession}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") goToSession();
        }}
        className={cn(
          "glass-card rounded-2xl p-6 text-left transition-all hover:scale-[1.02] w-full cursor-pointer",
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
                    {t.common.resting}
                  </>
                ) : (
                  <>
                    <Play className="w-3 h-3 fill-current" />
                    {t.common.working}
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
              onClick={openConfirm}
              className="h-9 w-9 text-red-400 hover:text-red-300 hover:bg-red-500/10"
              title={t.aria.deleteSession}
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
            {t.session.completedExercises(completedExercises, exerciseCount)}
          </span>
        </div>
      </div>

      {/* iOS-like confirm modal */}
      {confirmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4"
          onClick={closeConfirm}
        >
          {/* Overlay */}
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />

          {/* Modal card */}
          <div
            className="relative w-full max-w-sm rounded-3xl bg-background border border-white/10 shadow-2xl p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 mb-3">
              <div>
                <div className="text-base font-semibold text-foreground">
                  {t.confirmations.deleteSessionTitle}
                </div>
                <div className="text-sm text-muted-foreground mt-1">
                  {t.confirmations.deleteSessionDescription}
                </div>
              </div>

              <button
                onClick={closeConfirm}
                className="p-2 rounded-full hover:bg-white/5 text-muted-foreground"
                aria-label={t.aria.close}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="text-sm text-muted-foreground mb-4">
              <span className="font-medium text-foreground">
                {session.name}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Button
                variant="outline"
                onClick={closeConfirm}
                className="h-12 rounded-2xl"
              >
                {t.common.cancel}
              </Button>
              <Button
                onClick={confirmDelete}
                className="h-12 rounded-2xl bg-red-500 hover:bg-red-600 text-white"
              >
                {t.common.delete}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
