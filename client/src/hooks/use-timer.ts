import { useState, useEffect } from "react";
import { getElapsed, UPDATE_INTERVAL } from "@/lib/time";

interface TimerState {
  startedAt: number;
  finishedAt: number | null;
  pausedAt: number | null;
  totalPausedTime: number;
}

export function useTimer(state: TimerState) {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    // Initial calculation
    setElapsed(getElapsed(
      state.startedAt,
      state.finishedAt,
      state.pausedAt,
      state.totalPausedTime
    ));

    // If finished, no need to tick
    if (state.finishedAt) return;

    // If paused, just update once to catch up but don't tick continuously 
    // (though 'getElapsed' handles current pause calculation dynamically)
    // Actually, if paused, the 'elapsed' value stays constant visually,
    // but the 'currentPause' grows. 
    // Visually we want to show the FROZEN elapsed time.
    if (state.pausedAt) return;

    const interval = setInterval(() => {
      setElapsed(getElapsed(
        state.startedAt,
        state.finishedAt,
        state.pausedAt,
        state.totalPausedTime
      ));
    }, UPDATE_INTERVAL);

    return () => clearInterval(interval);
  }, [state.startedAt, state.finishedAt, state.pausedAt, state.totalPausedTime]);

  return elapsed;
}
