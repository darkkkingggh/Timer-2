import {
  DEFAULT_TESTS,
  NEET_2027_EXAM_TIMESTAMP,
  SHOP_ITEMS,
  SUBJECTS,
  SUBJECT_LIST,
  THEMES,
  type PriorityLevel,
  type ScheduledTest,
  type StudySubject,
  type SubjectName,
  type TestType,
  type ThemePalette,
} from '../data/neetData';

export interface TimerSettings {
  study: number;
  break: number;
  longBreak: number;
  sessionsBeforeLong: number;
}

export interface StudySession {
  id: string;
  date: string; // Local YYYY-MM-DD
  duration: number; // minutes
  subject: StudySubject;
  type: 'study' | 'break';
  xpEarned: number;
  timestamp: number;
}

export interface TrackerItem {
  id: string;
  kind: 'backlog' | 'weak';
  subject: SubjectName;
  text: string;
  priority: PriorityLevel;
  createdAt: number;
}

export interface TestScore {
  phy: number;
  chem: number;
  bot: number;
  zoo: number;
}

export interface WorkspaceState {
  xp: number;
  streak: number;
  streakFreezes: number;
  lastStudyDate: string; // '' or YYYY-MM-DD
  lastLoginDate: string; // '' or YYYY-MM-DD
  themeId: string;
  autoCycleTheme: boolean;
  equippedTitle: string;
  equippedBadges: string[];
  purchased: string[];
  timerSettings: TimerSettings;
  classDone: Record<string, boolean>;
  bookProgress: Record<string, boolean>;
  chapterRevisedAt: Record<string, string>; // key -> YYYY-MM-DD
  xpAwardedKeys: Record<string, boolean>;
  sessions: StudySession[];
  items: TrackerItem[];
  testScores: Record<string, TestScore>;
  customTests: ScheduledTest[];
}

export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  weeks: number;
  totalMs: number;
  isPast: boolean;
}

export function getDefaultWorkspace(): WorkspaceState {
  return {
    xp: 0,
    streak: 0,
    streakFreezes: 0,
    lastStudyDate: '',
    lastLoginDate: '',
    themeId: 'aurora',
    autoCycleTheme: true,
    equippedTitle: '',
    equippedBadges: [],
    purchased: [],
    timerSettings: {
      study: 90,
      break: 15,
      longBreak: 30,
      sessionsBeforeLong: 4,
    },
    classDone: {},
    bookProgress: {},
    chapterRevisedAt: {},
    xpAwardedKeys: {},
    sessions: [],
    items: [],
    testScores: {},
    customTests: [],
  };
}

/**
 * Formats a Date in the user's LOCAL timezone as YYYY-MM-DD.
 * Avoids the UTC off-by-one bug from toISOString().
 */
export function formatLocalDate(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Parses a local YYYY-MM-DD string into a local midnight Date.
 */
export function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 0, 0, 0, 0);
}

/**
 * Whole calendar days between two local YYYY-MM-DD strings (b - a).
 */
export function diffCalendarDays(aStr: string, bStr: string): number {
  if (!aStr || !bStr) return 0;
  const a = parseLocalDate(aStr);
  const b = parseLocalDate(bStr);
  const utcA = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const utcB = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((utcB - utcA) / 86400000);
}

/**
 * Computes exact countdown parts to NEET UG 2027 (May 2, 2027 14:00 IST).
 */
export function getNeetCountdown(
  nowMs: number = Date.now(),
  targetMs: number = NEET_2027_EXAM_TIMESTAMP
): CountdownParts {
  const diff = targetMs - nowMs;
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, weeks: 0, totalMs: 0, isPast: true };
  }
  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return {
    days,
    hours,
    minutes,
    seconds,
    weeks: Math.floor(days / 7),
    totalMs: diff,
    isPast: false,
  };
}

/**
 * XP Level curve: Level L starts at (L-1)^2 * 50 XP.
 */
export function getLevel(xp: number): number {
  const safeXp = Math.max(0, Math.floor(xp));
  return Math.floor(Math.sqrt(safeXp / 50)) + 1;
}

export function xpForLevel(level: number): number {
  const safeLvl = Math.max(1, Math.floor(level));
  return (safeLvl - 1) * (safeLvl - 1) * 50;
}

export function getXpProgress(xp: number): {
  level: number;
  current: number;
  needed: number;
  pct: number;
} {
  const safeXp = Math.max(0, Math.floor(xp));
  const level = getLevel(safeXp);
  const curStart = xpForLevel(level);
  const nextStart = xpForLevel(level + 1);
  const needed = Math.max(1, nextStart - curStart);
  const current = safeXp - curStart;
  return {
    level,
    current,
    needed,
    pct: Math.min(100, Math.round((current / needed) * 100)),
  };
}

/**
 * Balanced XP rate for study sessions: 2 XP per full study minute (e.g., 90 min = 180 XP).
 */
export function calculateStudySessionXp(durationMinutes: number): number {
  const safeMin = Math.max(0, Math.min(720, Math.floor(durationMinutes)));
  return safeMin * 2;
}

/**
 * Clamps a single NEET subject score to [0, 180] integer.
 */
export function clampSubjectScore(val: number): number {
  if (!Number.isFinite(val)) return 0;
  return Math.max(0, Math.min(180, Math.round(val)));
}

/**
 * Official NEET +4 / -1 score calculator for a subject (max 45 questions -> 180 marks).
 */
export function calculateNeetMarks(correct: number, incorrect: number): number {
  const c = Math.max(0, Math.min(45, Math.floor(correct)));
  const w = Math.max(0, Math.min(45 - c, Math.floor(incorrect)));
  return Math.max(0, Math.min(180, c * 4 - w));
}

export function getTotalScore(score: TestScore): number {
  return (
    clampSubjectScore(score.phy) +
    clampSubjectScore(score.chem) +
    clampSubjectScore(score.bot) +
    clampSubjectScore(score.zoo)
  );
}

/**
 * Applies daily login check + streak freeze shield protection.
 */
export function applyDailyCheck(
  state: WorkspaceState,
  todayStr: string = formatLocalDate()
): { nextState: WorkspaceState; loginBonusAwarded: boolean; freezeUsed: boolean } {
  let xp = state.xp;
  let streak = state.streak;
  let streakFreezes = state.streakFreezes;
  let lastLoginDate = state.lastLoginDate;
  let lastStudyDate = state.lastStudyDate;
  let loginBonusAwarded = false;
  let freezeUsed = false;

  if (lastLoginDate !== todayStr) {
    lastLoginDate = todayStr;
    xp += 25;
    loginBonusAwarded = true;
  }

  if (lastStudyDate) {
    const gap = diffCalendarDays(lastStudyDate, todayStr);
    if (gap === 2 && streak > 0 && streakFreezes > 0) {
      // Missed 1 full day, automatically consume Streak Freeze Shield
      streakFreezes -= 1;
      const yesterday = new Date(parseLocalDate(todayStr).getTime() - 86400000);
      lastStudyDate = formatLocalDate(yesterday);
      freezeUsed = true;
    } else if (gap > 1) {
      streak = 0;
    }
  }

  return {
    nextState: {
      ...state,
      xp,
      streak,
      streakFreezes,
      lastLoginDate,
      lastStudyDate,
    },
    loginBonusAwarded,
    freezeUsed,
  };
}

/**
 * Updates streak when a study session is logged on todayStr.
 */
export function applyStudyStreak(
  state: WorkspaceState,
  sessionDate: string = formatLocalDate()
): { streak: number; lastStudyDate: string } {
  if (!state.lastStudyDate) {
    return { streak: 1, lastStudyDate: sessionDate };
  }
  const gap = diffCalendarDays(state.lastStudyDate, sessionDate);
  if (gap <= 0) {
    return { streak: Math.max(1, state.streak), lastStudyDate: state.lastStudyDate };
  }
  if (gap === 1) {
    return { streak: state.streak + 1, lastStudyDate: sessionDate };
  }
  return { streak: 1, lastStudyDate: sessionDate };
}

/**
 * Returns unlocked themes for the user based on their purchased shop items.
 */
export function getUnlockedThemes(purchased: string[]): ThemePalette[] {
  return THEMES.filter((theme) => {
    if (theme.tier === 'starter') return true;
    if (theme.shopItemId && purchased.includes(theme.shopItemId)) return true;
    return false;
  });
}

export function isThemeUnlocked(themeId: string, purchased: string[]): boolean {
  return getUnlockedThemes(purchased).some((t) => t.id === themeId);
}

/**
 * Purchases an item from the XP Shop cleanly with bounds and consumable support.
 */
export function purchaseShopItem(
  state: WorkspaceState,
  itemId: string
): { nextState: WorkspaceState; ok: boolean; reason?: string } {
  const item = SHOP_ITEMS.find((i) => i.id === itemId);
  if (!item) return { nextState: state, ok: false, reason: 'Item not found.' };
  if (state.xp < item.price) return { nextState: state, ok: false, reason: 'Not enough XP.' };

  if (item.consumable && item.id === 'powerup_freeze') {
    if (state.streakFreezes >= 10) {
      return { nextState: state, ok: false, reason: 'Maximum 10 Streak Freeze Shields held.' };
    }
    return {
      ok: true,
      nextState: {
        ...state,
        xp: state.xp - item.price,
        streakFreezes: state.streakFreezes + 1,
      },
    };
  }

  if (state.purchased.includes(item.id)) {
    return { nextState: state, ok: false, reason: 'Already owned.' };
  }

  const nextPurchased = [...state.purchased, item.id];
  let equippedTitle = state.equippedTitle;
  let equippedBadges = state.equippedBadges;
  let themeId = state.themeId;

  // Auto-equip newly bought title / first badge / premium theme for immediate delight
  if (item.category === 'title' && item.displayLabel) {
    equippedTitle = item.displayLabel;
  } else if (item.category === 'badge' && equippedBadges.length < 3) {
    equippedBadges = [...equippedBadges, item.id];
  } else if (item.category === 'theme') {
    const matched = THEMES.find((t) => t.shopItemId === item.id);
    if (matched) themeId = matched.id;
  }

  return {
    ok: true,
    nextState: {
      ...state,
      xp: state.xp - item.price,
      purchased: nextPurchased,
      equippedTitle,
      equippedBadges,
      themeId,
    },
  };
}

/**
 * Computes overall NEET syllabus completion across Classes and Books.
 */
export function getSyllabusOverview(state: WorkspaceState): {
  totalChapters: number;
  completedClasses: number;
  classPct: number;
  totalBookChapters: number;
  completedBookChapters: number;
  bookPct: number;
  dueForRevisionCount: number;
} {
  let totalChapters = 0;
  let completedClasses = 0;
  let totalBookChapters = 0;
  let completedBookChapters = 0;
  let dueForRevisionCount = 0;
  const today = formatLocalDate();

  for (const subj of SUBJECT_LIST) {
    totalChapters += subj.chapters.length;
    totalBookChapters += subj.books.length * subj.chapters.length;

    subj.chapters.forEach((_, ci) => {
      const ck = `${subj.key}_${ci}`;
      if (state.classDone[ck]) {
        completedClasses++;
        const revDate = state.chapterRevisedAt[ck];
        if (!revDate || diffCalendarDays(revDate, today) >= 7) {
          dueForRevisionCount++;
        }
      }
    });

    for (const book of subj.books) {
      const slug = book.toLowerCase().replace(/\s+/g, '');
      subj.chapters.forEach((_, ci) => {
        if (state.bookProgress[`${subj.key}_${slug}_${ci}`]) {
          completedBookChapters++;
        }
      });
    }
  }

  return {
    totalChapters,
    completedClasses,
    classPct: totalChapters > 0 ? Math.round((completedClasses / totalChapters) * 100) : 0,
    totalBookChapters,
    completedBookChapters,
    bookPct:
      totalBookChapters > 0 ? Math.round((completedBookChapters / totalBookChapters) * 100) : 0,
    dueForRevisionCount,
  };
}

/**
 * Returns combined sorted test list (default 30 + custom tests).
 */
export function getAllTests(customTests: ScheduledTest[]): ScheduledTest[] {
  return [...DEFAULT_TESTS, ...customTests].sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Generates safe alphanumeric document/item IDs matching Firestore's ^[a-zA-Z0-9_\-]+$ rule.
 */
export function createSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

/**
 * Safely validates and merges an imported JSON backup.
 */
export function parseBackupJson(raw: string): WorkspaceState | null {
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    const base = getDefaultWorkspace();
    return {
      ...base,
      xp: typeof parsed.xp === 'number' && parsed.xp >= 0 ? Math.floor(parsed.xp) : 0,
      streak: typeof parsed.streak === 'number' && parsed.streak >= 0 ? Math.floor(parsed.streak) : 0,
      streakFreezes:
        typeof parsed.streakFreezes === 'number' && parsed.streakFreezes >= 0
          ? Math.min(10, Math.floor(parsed.streakFreezes))
          : 0,
      lastStudyDate: typeof parsed.lastStudyDate === 'string' ? parsed.lastStudyDate.slice(0, 10) : '',
      lastLoginDate: typeof parsed.lastLoginDate === 'string' ? parsed.lastLoginDate.slice(0, 10) : '',
      themeId: typeof parsed.themeId === 'string' ? parsed.themeId.slice(0, 40) : 'aurora',
      autoCycleTheme: typeof parsed.autoCycleTheme === 'boolean' ? parsed.autoCycleTheme : true,
      equippedTitle: typeof parsed.equippedTitle === 'string' ? parsed.equippedTitle.slice(0, 64) : '',
      equippedBadges: Array.isArray(parsed.equippedBadges)
        ? parsed.equippedBadges.filter((x: unknown) => typeof x === 'string').slice(0, 5)
        : [],
      purchased: Array.isArray(parsed.purchased)
        ? parsed.purchased.filter((x: unknown) => typeof x === 'string').slice(0, 30)
        : [],
      timerSettings: {
        study: clampInt(parsed.timerSettings?.study, 1, 180, 90),
        break: clampInt(parsed.timerSettings?.break, 1, 60, 15),
        longBreak: clampInt(parsed.timerSettings?.longBreak, 1, 90, 30),
        sessionsBeforeLong: clampInt(parsed.timerSettings?.sessionsBeforeLong, 1, 10, 4),
      },
      classDone: isBoolRecord(parsed.classDone) ? parsed.classDone : {},
      bookProgress: isBoolRecord(parsed.bookProgress) ? parsed.bookProgress : {},
      chapterRevisedAt: isStringRecord(parsed.chapterRevisedAt) ? parsed.chapterRevisedAt : {},
      xpAwardedKeys: isBoolRecord(parsed.xpAwardedKeys) ? parsed.xpAwardedKeys : {},
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions.slice(-500) : [],
      items: Array.isArray(parsed.items) ? parsed.items.slice(-200) : [],
      testScores:
        parsed.testScores && typeof parsed.testScores === 'object' ? parsed.testScores : {},
      customTests: Array.isArray(parsed.customTests) ? parsed.customTests.slice(-50) : [],
    };
  } catch {
    return null;
  }
}

function clampInt(v: unknown, min: number, max: number, fallback: number): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return fallback;
  return Math.max(min, Math.min(max, Math.round(v)));
}

function isBoolRecord(val: unknown): val is Record<string, boolean> {
  return !!val && typeof val === 'object' && !Array.isArray(val);
}

function isStringRecord(val: unknown): val is Record<string, string> {
  return !!val && typeof val === 'object' && !Array.isArray(val);
}

export function getBookChapterKey(subject: keyof typeof SUBJECTS, book: string, chIndex: number): string {
  const slug = book.toLowerCase().replace(/\s+/g, '');
  return `${subject}_${slug}_${chIndex}`;
}

export function isValidTestType(val: string): val is TestType {
  return ['Part Test', 'RBT', 'AITS', 'Full Test', 'Custom'].includes(val);
}
