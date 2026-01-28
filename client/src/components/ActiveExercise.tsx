import { useState } from "react";
import {
  useUpdateExercise,
  useCreateEvent,
  useUpdateEvent,
} from "@/hooks/use-exercises-local";
import { TimerDisplay } from "./TimerDisplay";
import { type ExerciseWithEvents, type Event } from "../types/workout";
import { Play, Pause, Square, SkipForward, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { formatTime, getElapsed } from "@/lib/time";

interface ActiveExerciseProps {
  exercise: ExerciseWithEvents;
  sessionId: string | number;
}

export function ActiveExercise({ exercise, sessionId }: ActiveExerciseProps) {
  const updateExercise = useUpdateExercise();
  const createEvent = useCreateEvent();
  const updateEvent = useUpdateEvent();

  // Find if there's an active event (not finished)
  const activeEvent = exercise.events.find((e) => !e.finishedAt);
  const lastEvent = exercise.events[exercise.events.length - 1];

  const isExerciseFinished = !!exercise.finishedAt;

  const handleFinishExercise = () => {
    // Finish active event if any
    if (activeEvent) {
      updateEvent.mutate({
        id: activeEvent.id,
        exerciseId: exercise.id,
        sessionId,
        finishedAt: Date.now(),
      });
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
      });

      // If it was a set, start a rest automatically
      if (activeEvent.type === "set") {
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
        <h2 className="text-3xl font-bold mb-2">{exercise.name} Completed</h2>
        <div className="text-muted-foreground mb-6">
          Total Time:{" "}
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
            Set {completedSets + (activeEvent?.type === "set" ? 1 : 1)}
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
              {activeEvent.type === "set" ? "Working" : "Resting"}
            </span>
          ) : (
            <span className="px-4 py-1.5 rounded-full bg-secondary text-muted-foreground text-sm font-bold tracking-widest uppercase border border-white/5">
              Ready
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
                {activeEvent.type === "set" ? "Finish Set" : "Finish Rest"}
              </>
            ) : (
              <>
                <Play className="w-6 h-6 mr-3 fill-current" />
                Start Set
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Footer Controls */}
      <div className="flex justify-center">
        <Button
          variant="outline"
          size="lg"
          onClick={handleFinishExercise}
          className="text-muted-foreground hover:text-red-400 hover:bg-red-500/10 border-white/10"
        >
          <CheckCircle2 className="w-5 h-5 mr-2" />
          Complete Exercise
        </Button>
      </div>

      {/* History List (Small) */}
      {exercise.events.length > 0 && (
        <div className="mt-8 border-t border-white/10 pt-8">
          <h4 className="text-sm font-bold text-muted-foreground uppercase tracking-widest mb-4">
            Current Session Log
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
                    {event.type}
                  </span>
                </div>
                <div className="font-mono text-muted-foreground">
                  {event.finishedAt
                    ? formatTime(
                        getElapsed(
                          event.startedAt,
                          event.finishedAt,
                          event.pausedAt,
                          event.totalPausedTime,
                        ),
                      )
                    : "In Progress..."}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
