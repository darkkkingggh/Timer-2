import type { StudySubject } from '../data/neetData';
import type { TimerSettings } from './neetLogic';

export interface PersistedTimerState {
  running: boolean;
  mode: 'study' | 'break';
  subject: StudySubject;
  sessionCount: number;
  totalSeconds: number;
  secondsLeft: number;
  targetEndMs: number | null;
}

export const ACTIVE_TIMER_STORAGE_KEY = 'neetOS_active_timer_v1';

export function createIdleTimerState(
  settings: TimerSettings,
  subject: StudySubject = 'Physics'
): PersistedTimerState {
  const total = Math.max(1, settings.study) * 60;
  return {
    running: false,
    mode: 'study',
    subject,
    sessionCount: 0,
    totalSeconds: total,
    secondsLeft: total,
    targetEndMs: null,
  };
}

/**
 * Reconciles a persisted timer against the current wall-clock timestamp (`nowMs`).
 * Returns updated state + any session that completed while in the background.
 */
export function reconcileTimerState(
  saved: PersistedTimerState,
  settings: TimerSettings,
  nowMs: number = Date.now()
): {
  next: PersistedTimerState;
  completedSession: { durationMinutes: number; subject: StudySubject; mode: 'study' | 'break' } | null;
} {
  if (!saved.running || !saved.targetEndMs) {
    return { next: saved, completedSession: null };
  }

  const remaining = Math.ceil((saved.targetEndMs - nowMs) / 1000);
  if (remaining > 0) {
    return {
      next: {
        ...saved,
        secondsLeft: Math.min(saved.totalSeconds, remaining),
      },
      completedSession: null,
    };
  }

  // Session finished while backgrounded or closed
  const durationMinutes = Math.max(1, Math.round(saved.totalSeconds / 60));
  const completedSession = {
    durationMinutes,
    subject: saved.subject,
    mode: saved.mode,
  };

  const nextState = advanceToNextMode(saved, settings);
  return { next: nextState, completedSession };
}

/**
 * Advances from Study -> Break (or Long Break) or Break -> next Study session.
 */
export function advanceToNextMode(
  cur: PersistedTimerState,
  settings: TimerSettings
): PersistedTimerState {
  if (cur.mode === 'study') {
    const nextIsLong = (cur.sessionCount + 1) % Math.max(1, settings.sessionsBeforeLong) === 0;
    const breakSec = Math.max(1, nextIsLong ? settings.longBreak : settings.break) * 60;
    return {
      running: false,
      mode: 'break',
      subject: cur.subject,
      sessionCount: cur.sessionCount,
      totalSeconds: breakSec,
      secondsLeft: breakSec,
      targetEndMs: null,
    };
  }
  const studySec = Math.max(1, settings.study) * 60;
  return {
    running: false,
    mode: 'study',
    subject: cur.subject,
    sessionCount: cur.sessionCount + 1,
    totalSeconds: studySec,
    secondsLeft: studySec,
    targetEndMs: null,
  };
}

export function formatMmSs(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const m = String(Math.floor(safe / 60)).padStart(2, '0');
  const s = String(safe % 60).padStart(2, '0');
  return `${m}:${s}`;
}
