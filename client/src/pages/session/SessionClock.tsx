import { TimerDisplay } from "@/components/TimerDisplay";

type SessionClockProps = {
  startedAt: number;
  finishedAt: number | null;
  pausedAt: number | null;
  totalPausedTime: number;
};

export function SessionClock({
  startedAt,
  finishedAt,
  pausedAt,
  totalPausedTime,
}: SessionClockProps) {
  return (
    <div className="glass-card rounded-3xl p-8 md:p-12 mb-6">
      <div className="text-center space-y-4">
        <p className="text-sm text-muted-foreground uppercase tracking-widest font-bold">
          Session Time
        </p>

        <TimerDisplay
          startedAt={startedAt}
          finishedAt={finishedAt}
          pausedAt={pausedAt}
          totalPausedTime={totalPausedTime}
          variant="huge"
        />
      </div>
    </div>
  );
}
