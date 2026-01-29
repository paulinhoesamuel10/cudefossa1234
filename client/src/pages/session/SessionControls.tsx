import { Button } from "@/components/ui/button";
import { Play, Pause, Square } from "lucide-react";
import { useI18n } from "@/i18n/LanguageContext";

type SessionControlsProps = {
  isFinished: boolean;
  isPaused: boolean;
  onTogglePause: () => void;
  onEndSession: () => void;
};

export function SessionControls({
  isFinished,
  isPaused,
  onTogglePause,
  onEndSession,
}: SessionControlsProps) {
  const { t } = useI18n();

  if (isFinished) return null;

  return (
    <div className="flex flex-wrap gap-3 mb-8">
      <Button
        onClick={onTogglePause}
        size="lg"
        variant="outline"
        className="flex-1 btn-outline"
      >
        {isPaused ? (
          <>
            <Play className="w-5 h-5 mr-2" />
            {t.common.working === "Working" ? "Resume" : "Retomar"}
          </>
        ) : (
          <>
            <Pause className="w-5 h-5 mr-2" />
            {t.common.resting}
          </>
        )}
      </Button>

      <Button
        onClick={onEndSession}
        size="lg"
        variant="outline"
        className="flex-1 btn-danger"
      >
        <Square className="w-5 h-5 mr-2" />
        {t.common.working === "Working" ? "End Session" : "Encerrar Sessão"}
      </Button>
    </div>
  );
}
