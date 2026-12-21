import { useCallback, useEffect, useRef, useState } from 'react';
import type { StudySubject } from '../data/neetData';
import { type TimerSettings } from '../utils/neetLogic';
import { focusAudio } from '../utils/focusAudio';
import {
  ACTIVE_TIMER_STORAGE_KEY,
  advanceToNextMode,
  createIdleTimerState,
  formatMmSs,
  reconcileTimerState,
  type PersistedTimerState,
} from '../utils/timerState';

interface WakeLockSentinelLike {
  released: boolean;
  release: () => Promise<void>;
}

interface DocumentPiPWindowLike {
  document: Document;
  closed: boolean;
  close: () => void;
  addEventListener: (type: string, cb: () => void) => void;
}

interface DocumentPictureInPictureLike {
  requestWindow: (opts: { width: number; height: number }) => Promise<DocumentPiPWindowLike>;
}

function loadSavedTimer(settings: TimerSettings): PersistedTimerState {
  try {
    const raw = localStorage.getItem(ACTIVE_TIMER_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PersistedTimerState;
      if (
        parsed &&
        typeof parsed.secondsLeft === 'number' &&
        typeof parsed.totalSeconds === 'number' &&
        (parsed.mode === 'study' || parsed.mode === 'break')
      ) {
        return parsed;
      }
    }
  } catch {
    // ignore malformed storage
  }
  return createIdleTimerState(settings);
}

export function useFocusTimer(
  settings: TimerSettings,
  onLogSession: (durationMinutes: number, subject: StudySubject, type: 'study' | 'break') => void,
  onNotify: (msg: string, accent?: string) => void,
  accentHex: string = '#7C6CFF'
) {
  const [timer, setTimer] = useState<PersistedTimerState>(() => loadSavedTimer(settings));
  const [wakeLockEnabled, setWakeLockEnabled] = useState<boolean>(false);
  const [floatingOpen, setFloatingOpen] = useState<boolean>(false);

  const floatingSupported =
    typeof window !== 'undefined' && 'documentPictureInPicture' in window;

  const wakeLockRef = useRef<WakeLockSentinelLike | null>(null);
  const pipWindowRef = useRef<DocumentPiPWindowLike | null>(null);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const timerRef = useRef(timer);
  timerRef.current = timer;
  const accentRef = useRef(accentHex);
  accentRef.current = accentHex;

  const fireCompletionFeedback = useCallback(
    (completed: { durationMinutes: number; subject: StudySubject; mode: 'study' | 'break' }) => {
      focusAudio.playCompletionChime();
      onLogSession(completed.durationMinutes, completed.subject, completed.mode);
    },
    [onLogSession]
  );

  // Reconcile immediately on mount in case a session finished while app was closed
  useEffect(() => {
    setTimer((prev) => {
      const { next, completedSession } = reconcileTimerState(prev, settingsRef.current, Date.now());
      if (completedSession) {
        window.setTimeout(() => fireCompletionFeedback(completedSession), 0);
      }
      return next;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist active timer state to localStorage & flush cleanly on pagehide/beforeunload
  useEffect(() => {
    try {
      localStorage.setItem(ACTIVE_TIMER_STORAGE_KEY, JSON.stringify(timer));
    } catch {
      // ignore storage quota errors
    }
  }, [timer]);

  useEffect(() => {
    const flush = () => {
      try {
        localStorage.setItem(ACTIVE_TIMER_STORAGE_KEY, JSON.stringify(timerRef.current));
      } catch {
        // ignore
      }
    };
    window.addEventListener('pagehide', flush);
    window.addEventListener('beforeunload', flush);
    return () => {
      window.removeEventListener('pagehide', flush);
      window.removeEventListener('beforeunload', flush);
    };
  }, []);

  // Sync duration when settings change and timer is idle at full duration
  useEffect(() => {
    setTimer((prev) => {
      if (prev.running || prev.secondsLeft !== prev.totalSeconds) return prev;
      const nextSec = Math.max(1, prev.mode === 'study' ? settings.study : settings.break) * 60;
      if (nextSec === prev.totalSeconds) return prev;
      return { ...prev, totalSeconds: nextSec, secondsLeft: nextSec };
    });
  }, [settings.study, settings.break]);

  // Keep browser tab title & lock-screen media session metadata synced
  useEffect(() => {
    const isActive = timer.running || timer.secondsLeft < timer.totalSeconds;
    if (timer.running) {
      const label = timer.mode === 'study' ? timer.subject : 'Break';
      document.title = `${formatMmSs(timer.secondsLeft)} · ${label} — Synapse`;
    } else {
      document.title = 'Synapse — NEET 2027';
    }

    if (isActive) {
      const label = timer.mode === 'study' ? timer.subject : 'Break';
      const elapsed = Math.max(0, timer.totalSeconds - timer.secondsLeft);
      focusAudio.syncTimerMeta(
        `${formatMmSs(timer.secondsLeft)} left · ${label}`,
        elapsed,
        timer.totalSeconds,
        timer.running
      );
    } else {
      focusAudio.syncTimerMeta(null);
    }

    return () => {
      document.title = 'Synapse — NEET 2027';
    };
  }, [timer.running, timer.secondsLeft, timer.totalSeconds, timer.mode, timer.subject]);

  // Live wall-clock ticker + instant catch-up when returning to the app
  useEffect(() => {
    if (!timer.running) return;

    const tick = () => {
      setTimer((prev) => {
        const { next, completedSession } = reconcileTimerState(prev, settingsRef.current, Date.now());
        if (completedSession) {
          window.setTimeout(() => fireCompletionFeedback(completedSession), 0);
        }
        return next;
      });
    };

    const intervalId = window.setInterval(tick, 500);
    const onVisibility = () => {
      if (!document.hidden) {
        tick();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [timer.running, fireCompletionFeedback]);

  // Update floating Document Picture-in-Picture widget whenever timer or accent updates
  useEffect(() => {
    const win = pipWindowRef.current;
    if (!win || win.closed) return;
    const doc = win.document;
    const clockEl = doc.getElementById('pip-clock');
    const labelEl = doc.getElementById('pip-label');
    const barEl = doc.getElementById('pip-bar');
    const btnEl = doc.getElementById('pip-toggle');
    if (clockEl) clockEl.textContent = formatMmSs(timer.secondsLeft);
    if (labelEl) {
      const modeLabel = timer.mode === 'study' ? timer.subject : 'Break';
      labelEl.textContent = `${modeLabel} · ${timer.running ? 'Running' : 'Paused'}`;
      labelEl.style.color = timer.mode === 'study' ? accentHex : '#00D9B5';
    }
    if (barEl) {
      const pct = timer.totalSeconds > 0 ? ((timer.totalSeconds - timer.secondsLeft) / timer.totalSeconds) * 100 : 0;
      barEl.style.width = `${Math.max(0, Math.min(100, pct))}%`;
      barEl.style.backgroundColor = timer.mode === 'study' ? accentHex : '#00D9B5';
    }
    if (btnEl) {
      btnEl.textContent = timer.running ? 'Pause' : 'Resume';
      btnEl.style.backgroundColor = timer.mode === 'study' ? accentHex : '#00D9B5';
    }
  }, [timer, accentHex]);

  // Screen Wake Lock management while timer is running and user enabled it
  const acquireWakeLock = useCallback(async () => {
    const nav = navigator as Navigator & {
      wakeLock?: { request: (type: 'screen') => Promise<WakeLockSentinelLike> };
    };
    if (!nav.wakeLock) return;
    try {
      if (wakeLockRef.current && !wakeLockRef.current.released) return;
      wakeLockRef.current = await nav.wakeLock.request('screen');
    } catch {
      // wake lock may fail if battery saver active
    }
  }, []);

  const releaseWakeLock = useCallback(async () => {
    if (wakeLockRef.current && !wakeLockRef.current.released) {
      try {
        await wakeLockRef.current.release();
      } catch {
        // ignore
      }
      wakeLockRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (wakeLockEnabled && timer.running) {
      void acquireWakeLock();
      const onVis = () => {
        if (!document.hidden) void acquireWakeLock();
      };
      document.addEventListener('visibilitychange', onVis);
      return () => {
        document.removeEventListener('visibilitychange', onVis);
        void releaseWakeLock();
      };
    }
    void releaseWakeLock();
  }, [wakeLockEnabled, timer.running, acquireWakeLock, releaseWakeLock]);

  // ── Controls ──────────────────────────────────────────────────────
  const togglePlay = useCallback(() => {
    setTimer((prev) => {
      if (prev.running) {
        const remaining = prev.targetEndMs
          ? Math.max(0, Math.ceil((prev.targetEndMs - Date.now()) / 1000))
          : prev.secondsLeft;
        return { ...prev, running: false, secondsLeft: remaining, targetEndMs: null };
      }
      return {
        ...prev,
        running: true,
        targetEndMs: Date.now() + prev.secondsLeft * 1000,
      };
    });
  }, []);

  const resetTimer = useCallback(() => {
    setTimer((prev) => {
      const nextSec =
        Math.max(1, prev.mode === 'study' ? settingsRef.current.study : settingsRef.current.break) * 60;
      return {
        ...prev,
        running: false,
        totalSeconds: nextSec,
        secondsLeft: nextSec,
        targetEndMs: null,
      };
    });
  }, []);

  const skipTimer = useCallback(() => {
    setTimer((prev) => {
      const elapsedSec = Math.max(0, prev.totalSeconds - prev.secondsLeft);
      const elapsedMin = Math.floor(elapsedSec / 60);
      if (elapsedMin >= 1) {
        window.setTimeout(() => onLogSession(elapsedMin, prev.subject, prev.mode), 0);
      }
      return advanceToNextMode(prev, settingsRef.current);
    });
  }, [onLogSession]);

  const setSubject = useCallback((subject: StudySubject) => {
    setTimer((prev) => ({ ...prev, subject }));
  }, []);

  const toggleWakeLock = useCallback(() => {
    const supported = typeof navigator !== 'undefined' && 'wakeLock' in navigator;
    if (!supported) {
      onNotify('Screen Wake Lock not supported in this browser');
      return;
    }
    setWakeLockEnabled((prev) => {
      const next = !prev;
      onNotify(next ? 'Screen will stay awake during focus' : 'Screen Wake Lock turned off');
      return next;
    });
  }, [onNotify]);

  const toggleFloatingTimer = useCallback(async () => {
    if (pipWindowRef.current && !pipWindowRef.current.closed) {
      pipWindowRef.current.close();
      pipWindowRef.current = null;
      setFloatingOpen(false);
      return;
    }
    const pip = (window as unknown as { documentPictureInPicture?: DocumentPictureInPictureLike })
      .documentPictureInPicture;
    if (!pip) {
      onNotify('Floating window requires desktop Chrome or Edge');
      return;
    }
    try {
      const win = await pip.requestWindow({ width: 268, height: 158 });
      pipWindowRef.current = win;
      setFloatingOpen(true);

      const cur = timerRef.current;
      const accent = cur.mode === 'study' ? accentRef.current : '#00D9B5';
      const pct = cur.totalSeconds > 0 ? ((cur.totalSeconds - cur.secondsLeft) / cur.totalSeconds) * 100 : 0;

      win.document.body.style.cssText =
        'margin:0;background:#08090F;color:#ECEBF4;font-family:system-ui,-apple-system,sans-serif;display:flex;flex-direction:column;justify-content:space-between;height:100vh;padding:16px;box-sizing:border-box;user-select:none;';

      win.document.body.textContent = '';
      const header = win.document.createElement('div');
      header.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px';
      const labelEl = win.document.createElement('span');
      labelEl.id = 'pip-label';
      labelEl.style.cssText = `font-size:12px;font-weight:700;letter-spacing:0.04em;text-transform:uppercase;color:${accent}`;
      labelEl.textContent = `${cur.mode === 'study' ? cur.subject : 'Break'} · ${cur.running ? 'Running' : 'Paused'}`;
      const brandEl = win.document.createElement('span');
      brandEl.style.cssText = 'font-size:10px;color:rgba(236,235,244,0.45);font-weight:600';
      brandEl.textContent = 'SYNAPSE';
      header.append(labelEl, brandEl);

      const clockEl = win.document.createElement('div');
      clockEl.id = 'pip-clock';
      clockEl.style.cssText = 'font-family:ui-monospace,monospace;font-size:44px;font-weight:800;line-height:1;letter-spacing:-0.02em;color:#fff;margin:6px 0';
      clockEl.textContent = formatMmSs(cur.secondsLeft);

      const track = win.document.createElement('div');
      track.style.cssText = 'height:4px;background:rgba(255,255,255,0.1);border-radius:999px;overflow:hidden;margin-bottom:10px';
      const bar = win.document.createElement('div');
      bar.id = 'pip-bar';
      bar.style.cssText = `height:100%;width:${Math.max(0, Math.min(100, pct))}%;background:${accent};border-radius:999px;transition:width 0.3s linear`;
      track.append(bar);

      const btn = win.document.createElement('button');
      btn.id = 'pip-toggle';
      btn.style.cssText = `width:100%;height:34px;border:none;border-radius:10px;background:${accent};color:#08090F;font-weight:800;font-size:12px;cursor:pointer`;
      btn.textContent = cur.running ? 'Pause' : 'Resume';
      btn.addEventListener('click', () => {
        togglePlay();
      });

      win.document.body.append(header, clockEl, track, btn);
      win.addEventListener('pagehide', () => {
        pipWindowRef.current = null;
        setFloatingOpen(false);
      });
    } catch {
      onNotify('Could not open floating timer window');
    }
  }, [onNotify, togglePlay]);

  const isInProgress = timer.running || timer.secondsLeft < timer.totalSeconds;

  return {
    timer,
    isInProgress,
    wakeLockEnabled,
    floatingSupported,
    floatingOpen,
    togglePlay,
    resetTimer,
    skipTimer,
    setSubject,
    toggleWakeLock,
    toggleFloatingTimer,
  };
}
