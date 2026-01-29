import { useTimer } from "@/hooks/use-timer";
import { formatTime } from "@/lib/time";
import { cn } from "@/lib/utils";
import { useI18n } from "@/i18n/LanguageContext";

interface TimerDisplayProps {
  startedAt: number;
  finishedAt: number | null;
  pausedAt: number | null;
  totalPausedTime: number;
  className?: string;
  variant?: "small" | "large" | "huge";
}

export function TimerDisplay({ 
  startedAt, 
  finishedAt, 
  pausedAt, 
  totalPausedTime,
  className,
  variant = "large"
}: TimerDisplayProps) {
  const elapsed = useTimer({ startedAt, finishedAt, pausedAt, totalPausedTime });
  const formatted = formatTime(elapsed);
  const { t } = useI18n();

  const sizeClasses = {
    small: "text-lg md:text-xl",
    large: "text-4xl md:text-5xl",
    huge: "text-6xl md:text-8xl",
  };

  return (
    <div className={cn("timer-display font-bold text-foreground", sizeClasses[variant], className)}>
      {formatted}
      {pausedAt && !finishedAt && (
        <span className="ml-3 inline-flex items-center justify-center rounded-full bg-yellow-500/10 px-3 py-1 text-xs md:text-sm font-medium text-yellow-500 uppercase tracking-widest align-middle">
          {t.common.resting}
        </span>
      )}
    </div>
  );
}
