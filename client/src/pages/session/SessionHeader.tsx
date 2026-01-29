import { cn } from "@/lib/utils";
import { useI18n } from "@/i18n/LanguageContext";

type SessionHeaderProps = {
  title: string;
  isPaused: boolean;
  isFinished: boolean;
};

export function SessionHeader({
  title,
  isPaused,
  isFinished,
}: SessionHeaderProps) {
  const { t } = useI18n();

  return (
    <div className="flex items-center justify-between gap-4">
      <div className="flex-1 min-w-0">
        <h1 className="text-3xl md:text-4xl font-bold truncate">{title}</h1>
      </div>

      {!isFinished && (
        <span
          className={cn(
            "px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider",
            isPaused
              ? "bg-yellow-500/10 text-yellow-500 border border-yellow-500/20"
              : "bg-primary/10 text-primary border border-primary/20",
          )}
        >
          {isPaused ? t.common.resting : t.common.working}
        </span>
      )}
    </div>
  );
}
