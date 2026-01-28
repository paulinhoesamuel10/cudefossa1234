/**
 * Calculate elapsed time considering pauses
 */
export function getElapsed(
  startedAt: number,
  finishedAt: number | null,
  pausedAt: number | null,
  totalPausedTime: number,
): number {
  const endTime = finishedAt || Date.now();
  const rawElapsed = endTime - startedAt;

  // If currently paused, add the current pause duration
  const currentPauseDuration =
    pausedAt && !finishedAt ? Date.now() - pausedAt : 0;

  return Math.max(0, rawElapsed - totalPausedTime - currentPauseDuration);
}

/**
 * Format milliseconds to MM:SS or HH:MM:SS
 */
export function formatTime(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
  }

  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

/**
 * Format date for display
 */
export function formatDate(timestamp: number): string {
  return new Date(timestamp).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/**
 * Format time of day
 */
export function formatTimeOfDay(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}
