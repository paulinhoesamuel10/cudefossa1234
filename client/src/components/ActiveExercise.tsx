import { useState } from "react";
import {
  useUpdateExercise,
  useCreateEvent,
  useUpdateEvent,
} from "@/hooks/use-exercises-local";
import { TimerDisplay } from "./TimerDisplay";
import { type ExerciseWithEvents } from "../types/workout";
import { Play, SkipForward, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { formatTime, getElapsed } from "@/lib/time";
import { useI18n } from "@/i18n/LanguageContext";

interface ActiveExerciseProps {
  exercise: ExerciseWithEvents;
  sessionId: string | number;
}

export function ActiveExercise({ exercise, sessionId }: ActiveExerciseProps) {
  const { t } = useI18n();

  const updateExercise = useUpdateExercise();
  const createEvent = useCreateEvent();
  const updateEvent = useUpdateEvent();

  // Find if there's an active event (not finished)
  const activeEvent = exercise.events.find((e) => !e.finishedAt);

  const isExerciseFinished = !!exercise.finishedAt;

  // --- Execution Capture (Set logging) ---
  const [editingSetId, setEditingSetId] = useState<string | number | null>(
    null,
  );
  const [setReps, setSetReps] = useState<string>("");
  const [setWeightKg, setSetWeightKg] = useState<string>("");
  const [setRir, setSetRir] = useState<string>("");
  const [setRpe, setSetRpe] = useState<string>("");
  const [setNotes, setSetNotes] = useState<string>("");

  const openSetEditor = (eventId: string | number) => {
    const ev = exercise.events.find((e) => e.id === eventId);
    setEditingSetId(eventId);

    // Prefill if already exists (support both camelCase and snake_case)
    setSetReps(
      ev && (ev as any).reps !== undefined && (ev as any).reps !== null
        ? String((ev as any).reps)
        : "",
    );
    setSetWeightKg(
      ev ? String((ev as any).weightKg ?? (ev as any).weight_kg ?? "") : "",
    );
    setSetRir(
      ev && (ev as any).rir !== undefined && (ev as any).rir !== null
        ? String((ev as any).rir)
        : "",
    );
    setSetRpe(ev ? String((ev as any).rpe ?? "") : "");
    setSetNotes(ev ? String((ev as any).notes ?? "") : "");
  };

  const closeSetEditor = () => {
    setEditingSetId(null);
    setSetReps("");
    setSetWeightKg("");
    setSetRir("");
    setSetRpe("");
    setSetNotes("");
  };

  const handleSaveSetExecution = () => {
    if (!editingSetId) return;

    const reps =
      setReps.trim() === "" ? undefined : Number.parseInt(setReps, 10);
    const rir = setRir.trim() === "" ? undefined : Number.parseInt(setRir, 10);

    // Keep weightKg + rpe as strings (allow decimals like 22.5 / 7.5)
    const weightKg = setWeightKg.trim() === "" ? undefined : setWeightKg.trim();
    const rpe = setRpe.trim() === "" ? undefined : setRpe.trim();
    const notes = setNotes.trim() === "" ? undefined : setNotes.trim();

    // Send both camelCase and snake_case for safety until we confirm the exact field name
    updateEvent.mutate({
      id: editingSetId,
      exerciseId: exercise.id,
      sessionId,
      reps,
      rir,
      rpe,
      notes,
      weightKg,
      weight_kg: weightKg,
    } as any);

    closeSetEditor();
  };
  // --- end Execution Capture ---

  const handleFinishExercise = () => {
    // Finish active event if any
    if (activeEvent) {
      updateEvent.mutate({
        id: activeEvent.id,
        exerciseId: exercise.id,
        sessionId,
        finishedAt: Date.now(),
      } as any);
    }

    updateExercise.mutate({
      id: exercise.id,
      sessionId,
      finishedAt: Date.now(),
    });
  };

  const handleToggleEvent = async () => {
    const now = Date.now();

    // If there is an active event, finish it
    if (activeEvent) {
      await updateEvent.mutateAsync({
        id: activeEvent.id,
        exerciseId: exercise.id,
        sessionId,
        finishedAt: now,
      } as any);

      // If it was a set, start a rest automatically AND open set editor
      if (activeEvent.type === "set") {
        // Open editor for the set that just finished
        openSetEditor(activeEvent.id);

        createEvent.mutate({
          sessionId,
          exerciseId: exercise.id,
          type: "rest",
        });
      }
    } else {
      // No active event, start a new SET
      createEvent.mutate({
        sessionId,
        exerciseId: exercise.id,
        type: "set",
      });
    }
  };

  if (isExerciseFinished) {
    return (
      <div className="bg-card/50 rounded-2xl p-8 text-center border border-white/5">
        <CheckCircle2 className="w-16 h-16 text-green-500 mx-auto mb-4" />
        <h2 className="text-3xl font-bold mb-2">{exercise.name} {t.common.inProgress === "In progress" ? "Completed" : "Concluído"}</h2>
        <div className="text-muted-foreground mb-6">
          {t.exercise.totalTime}:{" "}
          <TimerDisplay
            startedAt={exercise.startedAt}
            finishedAt={exercise.finishedAt}
            pausedAt={exercise.pausedAt}
            totalPausedTime={exercise.totalPausedTime}
            variant="small"
            className="inline text-foreground"
          />
        </div>
      </div>
    );
  }

  // Calculate stats
  const completedSets = exercise.events.filter(
    (e) => e.type === "set" && e.finishedAt,
  ).length;

  return (
    <div className="space-y-8">
      {/* Exercise Header */}
      <div className="text-center space-y-2">
        <h2 className="text-2xl md:text-3xl font-bold text-foreground">
          {exercise.name}
        </h2>
        <div className="flex items-center justify-center gap-2 text-muted-foreground font-mono uppercase tracking-widest text-sm">
          <span>
            {t.exercise.setNumber(completedSets + (activeEvent?.type === "set" ? 1 : 1))}
          </span>
          <span>•</span>
          <TimerDisplay
            startedAt={exercise.startedAt}
            finishedAt={exercise.finishedAt}
            pausedAt={exercise.pausedAt}
            totalPausedTime={exercise.totalPausedTime}
            variant="small"
            className="text-primary"
          />
        </div>
      </div>

      {/* Main Action Area */}
      <div className="relative py-12 md:py-16 flex flex-col items-center justify-center bg-gradient-to-b from-secondary/20 to-transparent rounded-3xl border border-white/5">
        {/* Active Event Status */}
        <div className="mb-6">
          {activeEvent ? (
            <span
              className={cn(
                "px-4 py-1.5 rounded-full text-sm font-bold tracking-widest uppercase",
                activeEvent.type === "set"
                  ? "bg-primary/20 text-primary border border-primary/20"
                  : "bg-orange-500/20 text-orange-400 border border-orange-500/20",
              )}
            >
              {activeEvent.type === "set" ? t.common.working : t.common.resting}
            </span>
          ) : (
            <span className="px-4 py-1.5 rounded-full bg-secondary text-muted-foreground text-sm font-bold tracking-widest uppercase border border-white/5">
              {t.common.ready}
            </span>
          )}
        </div>

        {/* BIG TIMER */}
        {activeEvent ? (
          <TimerDisplay
            startedAt={activeEvent.startedAt}
            finishedAt={activeEvent.finishedAt}
            pausedAt={activeEvent.pausedAt}
            totalPausedTime={activeEvent.totalPausedTime}
            variant="huge"
            className={
              activeEvent.type === "set" ? "text-white" : "text-orange-400"
            }
          />
        ) : (
          <div className="text-6xl md:text-8xl font-mono text-muted-foreground/30 font-bold tracking-tighter">
            00:00
          </div>
        )}

        {/* Controls */}
        <div className="mt-12 flex flex-wrap justify-center gap-4 w-full px-4">
          <Button
            size="lg"
            onClick={handleToggleEvent}
            className={cn(
              "h-20 px-12 rounded-2xl text-xl font-bold transition-all shadow-xl hover:-translate-y-1",
              activeEvent
                ? "bg-secondary hover:bg-secondary/80 text-white"
                : "bg-primary hover:bg-primary/90 text-white shadow-primary/25",
            )}
          >
            {activeEvent ? (
              <>
                <SkipForward className="w-6 h-6 mr-3" />
                {activeEvent.type === "set" ? t.exercise.finishSet : t.exercise.finishRest}
              </>
            ) : (
              <>
                <Play className="w-6 h-6 mr-3 fill-current" />
                {t.exercise.startSet}
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Set Execution Editor (Minimal MVP UI) */}
      {editingSetId && (
        <div className="rounded-2xl border border-white/10 bg-secondary/20 p-5">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <h4 className="text-sm font-bold uppercase tracking-widest text-muted-foreground">
                {t.exercise.logSetTitle}
              </h4>
              <div className="text-xs text-muted-foreground">
                {t.exercise.logSetSubtitle}
              </div>
            </div>
            <Button variant="ghost" onClick={closeSetEditor}>
              {t.aria.close}
            </Button>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">{t.common.reps}</label>
              <input
                className="w-full rounded-lg bg-background/60 border border-white/10 px-3 py-2 text-sm"
                inputMode="numeric"
                placeholder={t.placeholders.reps}
                value={setReps}
                onChange={(e) => setSetReps(e.target.value)}
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">
                {t.common.weightKg}
              </label>
              <input
                className="w-full rounded-lg bg-background/60 border border-white/10 px-3 py-2 text-sm"
                inputMode="decimal"
                placeholder={t.placeholders.weight}
                value={setWeightKg}
                onChange={(e) => setSetWeightKg(e.target.value)}
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">{t.common.rir}</label>
              <input
                className="w-full rounded-lg bg-background/60 border border-white/10 px-3 py-2 text-sm"
                inputMode="numeric"
                placeholder={t.placeholders.rir}
                value={setRir}
                onChange={(e) => setSetRir(e.target.value)}
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">{t.common.rpe}</label>
              <input
                className="w-full rounded-lg bg-background/60 border border-white/10 px-3 py-2 text-sm"
                inputMode="decimal"
                placeholder={t.placeholders.rpe}
                value={setRpe}
                onChange={(e) => setSetRpe(e.target.value)}
              />
            </div>
          </div>

          <div className="mt-3 space-y-1">
            <label className="text-xs text-muted-foreground">{t.common.notes}</label>
            <textarea
              className="w-full min-h-[70px] rounded-lg bg-background/60 border border-white/10 px-3 py-2 text-sm"
              placeholder={t.placeholders.optionalNotes}
              value={setNotes}
              onChange={(e) => setSetNotes(e.target.value)}
            />
          </div>

          <div className="mt-4 flex gap-3">
            <Button onClick={handleSaveSetExecution} className="flex-1">
              {t.common.save}
            </Button>
            <Button
              variant="outline"
              onClick={closeSetEditor}
              className="flex-1"
            >
              {t.common.cancel}
            </Button>
          </div>
        </div>
      )}

      {/* Footer Controls */}
      <div className="flex justify-center">
        <Button
          variant="outline"
          size="lg"
          onClick={handleFinishExercise}
          className="text-muted-foreground hover:text-red-400 hover:bg-red-500/10 border-white/10"
        >
          <CheckCircle2 className="w-5 h-5 mr-2" />
          {t.exercise.completeExercise}
        </Button>
      </div>

      {/* History List (Small) */}
      {exercise.events.length > 0 && (
        <div className="mt-8 border-t border-white/10 pt-8">
          <h4 className="text-sm font-bold text-muted-foreground uppercase tracking-widest mb-4">
            {t.exercise.currentSessionLog}
          </h4>
          <div className="space-y-2">
            {[...exercise.events].reverse().map((event) => (
              <div
                key={event.id}
                className="flex items-center justify-between p-3 rounded-lg bg-secondary/30 text-sm"
              >
                <div className="flex items-center gap-3">
                  <span
                    className={cn(
                      "w-2 h-2 rounded-full",
                      event.type === "set" ? "bg-primary" : "bg-orange-400",
                    )}
                  />
                  <span className="font-medium text-foreground capitalize">
                    {event.type === "set" ? t.exercise.setNumber("").trim() : t.common.resting}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <div className="font-mono text-muted-foreground text-right">
                    <div>
                      {event.finishedAt
                        ? formatTime(
                            getElapsed(
                              event.startedAt,
                              event.finishedAt,
                              event.pausedAt,
                              event.totalPausedTime,
                            ),
                          )
                        : t.common.inProgress}
                    </div>

                    {event.type === "set" && event.finishedAt && (
                      <div className="text-xs text-muted-foreground/80 mt-1">
                        {(() => {
                          const reps = (event as any).reps;
                          const weight =
                            (event as any).weightKg ?? (event as any).weight_kg;
                          const rir = (event as any).rir;
                          const rpe = (event as any).rpe;

                          const parts: string[] = [];
                          if (
                            reps !== undefined &&
                            reps !== null &&
                            reps !== ""
                          ) {
                            parts.push(`${reps} ${t.common.reps}`);
                          }
                          if (
                            weight !== undefined &&
                            weight !== null &&
                            String(weight).trim() !== ""
                          ) {
                            parts.push(`@ ${weight}${t.common.weightKg}`);
                          }
                          if (rir !== undefined && rir !== null && rir !== "") {
                            parts.push(`${t.common.rir} ${rir}`);
                          }
                          if (
                            rpe !== undefined &&
                            rpe !== null &&
                            String(rpe).trim() !== ""
                          ) {
                            parts.push(`${t.common.rpe} ${rpe}`);
                          }

                          return parts.length > 0
                            ? parts.join(" • ")
                            : t.exercise.noExecutionData;
                        })()}
                      </div>
                    )}
                  </div>

                  {event.type === "set" && event.finishedAt && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => openSetEditor(event.id)}
                      className="h-8 px-2 text-muted-foreground hover:text-foreground"
                      title={t.aria.editSet}
                    >
                      {t.common.edit}
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
