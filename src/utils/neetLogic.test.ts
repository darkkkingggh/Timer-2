import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyDailyCheck,
  applyStudyStreak,
  calculateNeetMarks,
  calculateStudySessionXp,
  clampSubjectScore,
  diffCalendarDays,
  getDefaultWorkspace,
  getLevel,
  getNeetCountdown,
  getSyllabusOverview,
  getUnlockedThemes,
  getXpProgress,
  purchaseShopItem,
} from './neetLogic';
import { NEET_2027_EXAM_TIMESTAMP } from '../data/neetData';

test('NEET 2027 countdown accurately computes time remaining to May 2, 2027 14:00 IST', () => {
  // Exactly 10 days, 3 hours, 20 minutes, 15 seconds before exam
  const offsetMs = (10 * 86400 + 3 * 3600 + 20 * 60 + 15) * 1000;
  const parts = getNeetCountdown(NEET_2027_EXAM_TIMESTAMP - offsetMs);
  assert.equal(parts.isPast, false);
  assert.equal(parts.days, 10);
  assert.equal(parts.hours, 3);
  assert.equal(parts.minutes, 20);
  assert.equal(parts.seconds, 15);
  assert.equal(parts.weeks, 1);

  // After exam date floors cleanly to zero
  const past = getNeetCountdown(NEET_2027_EXAM_TIMESTAMP + 5000);
  assert.equal(past.isPast, true);
  assert.equal(past.days, 0);
  assert.equal(past.seconds, 0);
});

test('Local calendar day diffs and streak transitions work without UTC drift', () => {
  assert.equal(diffCalendarDays('2026-12-12', '2026-12-13'), 1);
  assert.equal(diffCalendarDays('2026-12-13', '2026-12-13'), 0);
  assert.equal(diffCalendarDays('2026-12-11', '2026-12-13'), 2);

  const base = getDefaultWorkspace();
  const s1 = applyStudyStreak(base, '2026-12-12');
  assert.equal(s1.streak, 1);
  const s2 = applyStudyStreak({ ...base, ...s1 }, '2026-12-13');
  assert.equal(s2.streak, 2);
  const sameDay = applyStudyStreak({ ...base, ...s2 }, '2026-12-13');
  assert.equal(sameDay.streak, 2);
});

test('Streak Freeze Shield protects streak across a 1-day miss', () => {
  const state = {
    ...getDefaultWorkspace(),
    streak: 9,
    streakFreezes: 1,
    lastStudyDate: '2026-12-11',
    lastLoginDate: '2026-12-11',
  };
  const { nextState, freezeUsed, loginBonusAwarded } = applyDailyCheck(state, '2026-12-13');
  assert.equal(loginBonusAwarded, true);
  assert.equal(freezeUsed, true);
  assert.equal(nextState.streak, 9);
  assert.equal(nextState.streakFreezes, 0);
  assert.equal(nextState.lastStudyDate, '2026-12-12');

  // Without freeze shield, a 2-day gap resets streak to 0
  const noFreeze = { ...state, streakFreezes: 0 };
  const res2 = applyDailyCheck(noFreeze, '2026-12-13');
  assert.equal(res2.freezeUsed, false);
  assert.equal(res2.nextState.streak, 0);
});

test('XP math, study session XP, score clamping, and NEET +4/-1 calculator', () => {
  assert.equal(getLevel(0), 1);
  assert.equal(getLevel(50), 2);
  assert.equal(getLevel(200), 3);
  assert.equal(getXpProgress(125).pct, 50);

  assert.equal(calculateStudySessionXp(90), 180);
  assert.equal(calculateStudySessionXp(-10), 0);

  assert.equal(clampSubjectScore(210), 180);
  assert.equal(clampSubjectScore(-5), 0);
  assert.equal(clampSubjectScore(165.4), 165);

  assert.equal(calculateNeetMarks(40, 5), 155);
  assert.equal(calculateNeetMarks(45, 0), 180);
  assert.equal(calculateNeetMarks(0, 10), 0);
});

test('Shop purchases deduct XP, equip items, unlock themes, and handle consumables', () => {
  const rich = { ...getDefaultWorkspace(), xp: 2000 };
  assert.equal(getUnlockedThemes(rich.purchased).length, 8);

  const buyPack = purchaseShopItem(rich, 'theme_all');
  assert.equal(buyPack.ok, true);
  assert.equal(buyPack.nextState.xp, 1400);
  assert.equal(getUnlockedThemes(buyPack.nextState.purchased).length, 13);

  const buyTitle = purchaseShopItem(buyPack.nextState, 'title_air');
  assert.equal(buyTitle.ok, true);
  assert.equal(buyTitle.nextState.equippedTitle, 'AIR Contender');

  const buyFreeze = purchaseShopItem(buyTitle.nextState, 'powerup_freeze');
  assert.equal(buyFreeze.ok, true);
  assert.equal(buyFreeze.nextState.streakFreezes, 1);

  // Buying a non-consumable twice fails
  const buyAgain = purchaseShopItem(buyFreeze.nextState, 'title_air');
  assert.equal(buyAgain.ok, false);
});

test('Syllabus overview counts completed chapters and flags 7+ day revision due', () => {
  const state = {
    ...getDefaultWorkspace(),
    classDone: { physics_0: true, physics_1: true },
    chapterRevisedAt: { physics_0: '2026-12-01' },
  };
  const overview = getSyllabusOverview(state);
  assert.equal(overview.completedClasses, 2);
  assert.ok(overview.totalChapters > 70);
  assert.equal(overview.dueForRevisionCount, 2);
});
