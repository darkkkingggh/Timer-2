import test from 'node:test';
import assert from 'node:assert/strict';
import { buildProgressBar, buildTimerNotificationContent } from './timerNotification';

test('buildProgressBar renders accurate filled and empty segments', () => {
  assert.equal(buildProgressBar(0, 10), '░░░░░░░░░░ 0%');
  assert.equal(buildProgressBar(50, 10), '▓▓▓▓▓░░░░░ 50%');
  assert.equal(buildProgressBar(100, 10), '▓▓▓▓▓▓▓▓▓▓ 100%');
  assert.equal(buildProgressBar(140, 10), '▓▓▓▓▓▓▓▓▓▓ 100%');
});

test('buildTimerNotificationContent formats running study notification cleanly', () => {
  const now = Date.parse('2026-12-21T10:00:00Z');
  const content = buildTimerNotificationContent({
    running: true,
    mode: 'study',
    subject: 'Physics',
    sessionCount: 0,
    totalSeconds: 3600,
    secondsLeft: 1800,
    targetEndMs: now + 1800 * 1000,
  });

  assert.equal(content.title, '30:00 left · Physics (Running)');
  assert.equal(content.progressPct, 50);
  assert.ok(content.body.includes('▓▓▓▓▓░░░░░ 50%'));
  assert.ok(content.endsAtLabel.length > 0);
});

test('buildTimerNotificationContent handles paused break state without end clock', () => {
  const content = buildTimerNotificationContent({
    running: false,
    mode: 'break',
    subject: 'Chemistry',
    sessionCount: 1,
    totalSeconds: 900,
    secondsLeft: 675,
    targetEndMs: null,
  });

  assert.equal(content.title, '11:15 left · Break (Paused)');
  assert.equal(content.progressPct, 25);
  assert.equal(content.endsAtLabel, '');
  assert.ok(!content.body.includes('Ends'));
});
