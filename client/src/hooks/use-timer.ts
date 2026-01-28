import { useEffect, useState } from "react";
import { getElapsed } from "@/lib/time";

interface UseTimerProps {
  startedAt: number;
  finishedAt: number | null;
  pausedAt: number | null;
  totalPausedTime: number;
}

export function useTimer({
  startedAt,
  finishedAt,
  pausedAt,
  totalPausedTime,
}: UseTimerProps): number {
  const [elapsed, setElapsed] = useState(() =>
    getElapsed(startedAt, finishedAt, pausedAt, totalPausedTime),
  );

  useEffect(() => {
    // If finished or paused, just calculate once and return
    if (finishedAt || pausedAt) {
      setElapsed(getElapsed(startedAt, finishedAt, pausedAt, totalPausedTime));
      return;
    }

    // Otherwise, update every 100ms for smooth display
    const interval = setInterval(() => {
      setElapsed(getElapsed(startedAt, finishedAt, pausedAt, totalPausedTime));
    }, 100);

    return () => clearInterval(interval);
  }, [startedAt, finishedAt, pausedAt, totalPausedTime]);

  return elapsed;
}
