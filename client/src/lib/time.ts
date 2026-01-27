/**
 * Calculates elapsed time in milliseconds taking into account pauses.
 */
export function getElapsed(
  startedAt: number, 
  finishedAt: number | null, 
  pausedAt: number | null, 
  totalPausedTime: number
): number {
  const now = finishedAt ?? Date.now();
  const gross = now - startedAt;
  const currentPause = pausedAt ? (now - pausedAt) : 0;
  return Math.max(0, gross - totalPausedTime - currentPause);
}

/**
 * Formats milliseconds into HH:MM:SS or MM:SS
 */
export function formatTime(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  
  if (hours > 0) {
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  }
  return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}

/**
 * Hook logic replacement: Since hooks can't be in utils, 
 * use this logic inside components with useInterval
 */
export const UPDATE_INTERVAL = 1000 / 30; // 30fps update for smooth feel
