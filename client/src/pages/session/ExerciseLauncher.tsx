import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { useI18n } from "@/i18n/LanguageContext";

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
  const { t } = useI18n();

  if (isFinished) return null;

  if (!hasCurrentExercise) {
    return (
      <Button
        onClick={onStartExercise}
        size="lg"
        className="w-full h-16 text-lg mb-8 btn-primary"
      >
        <Plus className="w-6 h-6 mr-2" />
        {t.exercise.startSet === "Start Set" ? "Start Exercise" : "Iniciar Exercício"}
      </Button>
    );
  }

  return (
    <Button
      onClick={onContinueExercise}
      size="lg"
      className="w-full h-16 text-lg mb-8 btn-primary"
    >
      {t.exercise.startSet === "Start Set" ? "Continue Active Exercise" : "Continuar Exercício Ativo"}
    </Button>
  );
}
