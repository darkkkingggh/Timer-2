import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceToNextMode,
  createIdleTimerState,
  formatMmSs,
  reconcileTimerState,
} from './timerState';

const settings = { study: 90, break: 15, longBreak: 30, sessionsBeforeLong: 4 };

test('reconcileTimerState computes exact wall-clock remaining time after backgrounding', () => {
  const startMs = 1_700_000_000_000;
  const idle = createIdleTimerState(settings, 'Chemistry');
  const running = {
    ...idle,
    running: true,
    targetEndMs: startMs + 90 * 60 * 1000,
  };

  // 25 minutes elapsed in background
  const { next, completedSession } = reconcileTimerState(
    running,
    settings,
    startMs + 25 * 60 * 1000
  );
  assert.equal(completedSession, null);
  assert.equal(next.running, true);
  assert.equal(next.secondsLeft, 65 * 60);
  assert.equal(formatMmSs(next.secondsLeft), '65:00');
});

test('reconcileTimerState completes session and advances to break if finished in background', () => {
  const startMs = 1_700_000_000_000;
  const idle = createIdleTimerState(settings, 'Botany');
  const running = {
    ...idle,
    running: true,
    targetEndMs: startMs + 90 * 60 * 1000,
  };

  // 92 minutes elapsed while phone was locked
  const { next, completedSession } = reconcileTimerState(
    running,
    settings,
    startMs + 92 * 60 * 1000
  );
  assert.deepEqual(completedSession, {
    durationMinutes: 90,
    subject: 'Botany',
    mode: 'study',
  });
  assert.equal(next.running, false);
  assert.equal(next.mode, 'break');
  assert.equal(next.secondsLeft, 15 * 60);
});

test('advanceToNextMode triggers long break after sessionsBeforeLong cycles', () => {
  const cur = {
    ...createIdleTimerState(settings, 'Physics'),
    sessionCount: 3, // 4th session finishing
  };
  const next = advanceToNextMode(cur, settings);
  assert.equal(next.mode, 'break');
  assert.equal(next.secondsLeft, 30 * 60);

  const afterBreak = advanceToNextMode(next, settings);
  assert.equal(afterBreak.mode, 'study');
  assert.equal(afterBreak.sessionCount, 4);
});
