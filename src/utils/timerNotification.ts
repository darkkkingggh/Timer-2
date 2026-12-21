import { formatMmSs, type PersistedTimerState } from './timerState';

export const LIVE_TIMER_NOTIFICATION_TAG = 'neet-focus-timer';

export interface TimerNotificationContent {
  title: string;
  body: string;
  progressPct: number;
  endsAtLabel: string;
}

export function buildProgressBar(pct: number, width: number = 10): string {
  const safePct = Math.max(0, Math.min(100, Math.round(pct)));
  const filled = Math.round((safePct / 100) * width);
  return '▓'.repeat(filled) + '░'.repeat(Math.max(0, width - filled)) + ` ${safePct}%`;
}

export function formatEndClock(targetEndMs: number | null): string {
  if (!targetEndMs || !Number.isFinite(targetEndMs)) return '';
  try {
    return new Date(targetEndMs).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export function buildTimerNotificationContent(
  timer: PersistedTimerState
): TimerNotificationContent {
  const total = Math.max(1, timer.totalSeconds);
  const clampedLeft = Math.max(0, Math.min(total, timer.secondsLeft));
  const progressPct = Math.round(((total - clampedLeft) / total) * 100);
  const label = timer.mode === 'study' ? timer.subject : 'Break';
  const status = timer.running ? 'Running' : 'Paused';
  const endsAtLabel = timer.running ? formatEndClock(timer.targetEndMs) : '';

  const title = `${formatMmSs(clampedLeft)} left · ${label} (${status})`;
  const endsPart = endsAtLabel ? ` · Ends ${endsAtLabel}` : '';
  const body = `${buildProgressBar(progressPct)}${endsPart}`;

  return { title, body, progressPct, endsAtLabel };
}
