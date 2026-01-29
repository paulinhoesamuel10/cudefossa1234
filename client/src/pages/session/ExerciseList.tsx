import { cn } from "@/lib/utils";
import { formatTime, getElapsed } from "@/lib/time";
import { Dumbbell, CheckCircle2 } from "lucide-react";
import { useI18n } from "@/i18n/LanguageContext";

type Exercise = {
  id: string;
  name: string;
  startedAt: number;
  finishedAt: number | null;
  pausedAt: number | null;
  totalPausedTime: number;
  events: { type: string }[];
};

type ExerciseListProps = {
  exercises: Exercise[];
  onOpenActiveExercise: (exerciseId: string) => void;
  onOpenFinishedExercise: (exerciseId: string) => void;
};

export function ExerciseList({
  exercises,
  onOpenActiveExercise,
  onOpenFinishedExercise,
}: ExerciseListProps) {
  const { t } = useI18n();

  if (exercises.length === 0) {
    return (
      <div className="glass-card rounded-2xl p-8 text-center">
        <Dumbbell className="w-12 h-12 text-muted-foreground/50 mx-auto mb-3" />
        <p className="text-muted-foreground">
          {t.session.emptyExercises}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {exercises.map((exercise) => {
        const exerciseElapsed = getElapsed(
          exercise.startedAt,
          exercise.finishedAt,
          exercise.pausedAt,
          exercise.totalPausedTime,
        );

        const isActive = !exercise.finishedAt;
        const setsCount = exercise.events.filter(
          (e) => e.type === "set",
        ).length;

        return (
          <div
            key={exercise.id}
            className={cn(
              "w-full glass-card rounded-2xl p-6 transition-all",
              "cursor-pointer hover:border-primary/50",
            )}
            onClick={() => {
              if (isActive) {
                onOpenActiveExercise(exercise.id);
              } else {
                onOpenFinishedExercise(exercise.id);
              }
            }}
            role="button"
            tabIndex={0}
          >
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <h3 className="text-lg font-bold">{exercise.name}</h3>

                  {isActive && (
                    <span className="px-2 py-0.5 rounded-full bg-primary/20 text-primary text-xs font-bold uppercase">
                      {t.common.working === "Working" ? "Active" : "Ativo"}
                    </span>
                  )}

                  {exercise.finishedAt && (
                    <CheckCircle2 className="w-5 h-5 text-green-500" />
                  )}
                </div>

                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <span>{setsCount} {t.exercise.sets.toLowerCase()}</span>
                  <span className="font-mono">
                    {formatTime(exerciseElapsed)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
