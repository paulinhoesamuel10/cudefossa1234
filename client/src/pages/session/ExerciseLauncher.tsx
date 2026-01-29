import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";

type ExerciseLauncherProps = {
  isFinished: boolean;
  hasCurrentExercise: boolean;

  onStartExercise: () => void;
  onContinueExercise: () => void;
};

export function ExerciseLauncher({
  isFinished,
  hasCurrentExercise,
  onStartExercise,
  onContinueExercise,
}: ExerciseLauncherProps) {
  if (isFinished) return null;

  if (!hasCurrentExercise) {
    return (
      <Button
        onClick={onStartExercise}
        size="lg"
        className="w-full h-16 text-lg mb-8 btn-primary"
      >
        <Plus className="w-6 h-6 mr-2" />
        Start Exercise
      </Button>
    );
  }

  return (
    <Button
      onClick={onContinueExercise}
      size="lg"
      className="w-full h-16 text-lg mb-8 btn-primary"
    >
      Continue Active Exercise
    </Button>
  );
}
