import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpen,
  CalendarDays,
  CheckSquare,
  Flame,
  LineChart,
  ListChecks,
  Play,
  Shield,
  ShoppingBag,
  Snowflake,
  Target,
  Timer,
} from 'lucide-react';
import {
  GREETING_SUBTITLES,
  SHOP_ITEMS,
  THOUGHTS,
  type ThemePalette,
} from '../../data/neetData';
import {
  formatLocalDate,
  getAllTests,
  getNeetCountdown,
  getSyllabusOverview,
  type WorkspaceState,
} from '../../utils/neetLogic';

export type ViewId =
  | 'home'
  | 'timer'
  | 'calendar'
  | 'books'
  | 'classes'
  | 'tests'
  | 'stats'
  | 'backlogs'
  | 'weak'
  | 'shop';

interface HomeViewProps {
  state: WorkspaceState;
  activeTheme: ThemePalette;
  onNavigate: (view: ViewId) => void;
}

export function HomeView({ state, activeTheme, onNavigate }: HomeViewProps) {
  const [countdown, setCountdown] = useState(() => getNeetCountdown());

  useEffect(() => {
    const id = window.setInterval(() => {
      setCountdown(getNeetCountdown());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const todayStr = formatLocalDate();
  const greeting = useMemo(() => {
    const h = new Date().getHours();
    if (h < 12) return 'Good Morning';
    if (h < 17) return 'Good Afternoon';
    return 'Good Evening';
  }, []);

  const daySeed = Math.floor(Date.now() / 86400000);
  const subtitle = GREETING_SUBTITLES[daySeed % GREETING_SUBTITLES.length];
  const thought = THOUGHTS[daySeed % THOUGHTS.length];

  const todayMin = useMemo(
    () =>
      state.sessions
        .filter((s) => s.date === todayStr && s.type === 'study')
        .reduce((acc, s) => acc + s.duration, 0),
    [state.sessions, todayStr]
  );

  const totalMin = useMemo(
    () =>
      state.sessions
        .filter((s) => s.type === 'study')
        .reduce((acc, s) => acc + s.duration, 0),
    [state.sessions]
  );

  const syllabus = useMemo(() => getSyllabusOverview(state), [state]);
  const backlogCount = useMemo(
    () => state.items.filter((i) => i.kind === 'backlog').length,
    [state.items]
  );
  const weakCount = useMemo(
    () => state.items.filter((i) => i.kind === 'weak').length,
    [state.items]
  );

  const nextTest = useMemo(() => {
    const all = getAllTests(state.customTests);
    return all.find((t) => t.date >= todayStr) || all[all.length - 1];
  }, [state.customTests, todayStr]);

  const equippedBadgeDefs = useMemo(
    () =>
      state.equippedBadges
        .map((id) => SHOP_ITEMS.find((item) => item.id === id))
        .filter((x): x is NonNullable<typeof x> => Boolean(x)),
    [state.equippedBadges]
  );

  const quickModules: {
    id: ViewId;
    label: string;
    meta: string;
    icon: typeof Timer;
    count?: number;
  }[] = [
    { id: 'timer', label: 'Focus Timer', meta: `${state.timerSettings.study}m block`, icon: Timer },
    { id: 'books', label: 'Book Tracker', meta: `${syllabus.bookPct}% solved`, icon: BookOpen },
    {
      id: 'classes',
      label: 'Classes',
      meta: `${syllabus.completedClasses}/${syllabus.totalChapters} ch`,
      icon: CheckSquare,
    },
    {
      id: 'tests',
      label: 'Mock Tests',
      meta: `${Object.keys(state.testScores).length} logged`,
      icon: Target,
    },
    { id: 'calendar', label: 'Calendar', meta: 'Monthly log', icon: CalendarDays },
    { id: 'stats', label: 'Analytics', meta: 'Trends & radar', icon: LineChart },
    {
      id: 'backlogs',
      label: 'Backlogs',
      meta: backlogCount ? `${backlogCount} pending` : 'All clear',
      icon: ListChecks,
      count: backlogCount,
    },
    {
      id: 'weak',
      label: 'Weak Areas',
      meta: weakCount ? `${weakCount} to fix` : 'No flags',
      icon: AlertTriangle,
      count: weakCount,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Greeting Header */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              {greeting}
            </h1>
            {state.equippedTitle && (
              <span
                className="text-sm font-semibold accent-transition inline-flex items-center gap-1.5"
                style={{ color: activeTheme.accent }}
              >
                <Shield className="w-3.5 h-3.5 shrink-0" />
                {state.equippedTitle}
              </span>
            )}
          </div>
          <p className="text-sm text-white/60">
            {subtitle}
            {equippedBadgeDefs.length > 0 && (
              <>
                <span className="mx-2 text-white/25" aria-hidden="true">
                  ·
                </span>
                <span className="text-white/75">
                  {equippedBadgeDefs.map((b) => b.displayLabel || b.name).join(' · ')}
                </span>
              </>
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('timer')}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl font-semibold text-sm text-[#08090F] shadow-lg accent-transition hover:opacity-90 active:scale-[0.98] cursor-pointer whitespace-nowrap shrink-0 self-start md:self-auto"
          style={{
            backgroundColor: activeTheme.accent,
            boxShadow: `0 8px 24px rgba(${activeTheme.rgb}, 0.25)`,
          }}
        >
          <Play className="w-4 h-4 fill-current" />
          Start Focus Session
        </button>
      </section>

      {/* Primary Focal Anchor: NEET 2027 Live Countdown */}
      <section
        className="arena-surface rounded-2xl p-5 sm:p-6 relative overflow-hidden accent-transition"
        style={{ borderColor: `rgba(${activeTheme.rgb}, 0.24)` }}
        aria-label="NEET 2027 Countdown"
      >
        <div
          className="absolute inset-0 pointer-events-none opacity-90 accent-transition"
          style={{
            background: `radial-gradient(ellipse 65% 90% at 100% 0%, rgba(${activeTheme.rgb}, 0.14) 0%, transparent 70%)`,
          }}
        />
        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-1.5">
            <div className="text-xs font-medium text-white/55 flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="font-semibold accent-transition whitespace-nowrap" style={{ color: activeTheme.accent }}>
                NEET UG 2027 Target
              </span>
              <span aria-hidden="true" className="hidden sm:inline">·</span>
              <span className="whitespace-nowrap">Sun, May 2, 2027 · 2:00 PM IST</span>
            </div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-white">
              {countdown.isPast
                ? 'Exam day has arrived — give it everything.'
                : `${countdown.weeks} weeks left to lock in your rank`}
            </h2>
            <p className="text-sm text-white/60 max-w-xl italic">“{thought}”</p>
          </div>

          <div
            className="grid grid-cols-4 gap-2 sm:gap-3 shrink-0"
            data-testid="neet-countdown"
          >
            {[
              { val: countdown.days, lbl: 'Days' },
              { val: String(countdown.hours).padStart(2, '0'), lbl: 'Hours' },
              { val: String(countdown.minutes).padStart(2, '0'), lbl: 'Mins' },
              { val: String(countdown.seconds).padStart(2, '0'), lbl: 'Secs' },
            ].map((unit) => (
              <div
                key={unit.lbl}
                className="rounded-xl bg-[#08090F]/75 border border-white/10 px-3 py-2.5 sm:px-4 sm:py-3 text-center min-w-[66px] sm:min-w-[78px]"
              >
                <div
                  className="font-mono-num text-xl sm:text-2xl font-bold accent-transition"
                  style={{ color: activeTheme.accent }}
                >
                  {unit.val}
                </div>
                <div className="text-[11px] text-white/45 mt-0.5">{unit.lbl}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4-Column KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="arena-surface rounded-2xl p-4 sm:p-5">
          <div className="text-xs text-white/50">Studied Today</div>
          <div
            className="font-mono-num text-2xl sm:text-3xl font-bold mt-1.5 accent-transition"
            style={{ color: activeTheme.accent }}
          >
            {(todayMin / 60).toFixed(1)}h
          </div>
          <div className="text-xs text-white/45 mt-1">{todayMin} min logged</div>
        </div>

        <div className="arena-surface rounded-2xl p-4 sm:p-5">
          <div className="text-xs text-white/50 flex items-center justify-between">
            <span>Study Streak</span>
            {state.streakFreezes > 0 && (
              <span
                className="inline-flex items-center gap-1 text-[11px] text-sky-300"
                title="Streak Freeze Shields active"
              >
                <Snowflake className="w-3 h-3" />
                {state.streakFreezes}
              </span>
            )}
          </div>
          <div className="font-mono-num text-2xl sm:text-3xl font-bold mt-1.5 text-white flex items-center gap-2">
            <span>{state.streak}</span>
            <Flame className="w-5 h-5 accent-transition" style={{ color: activeTheme.accent }} />
          </div>
          <div className="text-xs text-white/45 mt-1">
            {state.streak > 0 ? 'Consecutive days' : 'Complete a session today'}
          </div>
        </div>

        <div className="arena-surface rounded-2xl p-4 sm:p-5">
          <div className="text-xs text-white/50">Total Focus</div>
          <div className="font-mono-num text-2xl sm:text-3xl font-bold mt-1.5 text-white">
            {(totalMin / 60).toFixed(1)}h
          </div>
          <div className="text-xs text-white/45 mt-1">
            {state.sessions.filter((s) => s.type === 'study').length} study sessions
          </div>
        </div>

        <div className="arena-surface rounded-2xl p-4 sm:p-5">
          <div className="text-xs text-white/50">Syllabus Mastery</div>
          <div className="font-mono-num text-2xl sm:text-3xl font-bold mt-1.5 text-white">
            {syllabus.classPct}%
          </div>
          <div className="text-xs text-white/45 mt-1">
            {syllabus.completedClasses}/{syllabus.totalChapters} chapters · {syllabus.dueForRevisionCount} due
          </div>
        </div>
      </section>

      {/* Workspace Quick Launch (Compact, Balanced Grid — No Oversized Slabs) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-white">Workspace Modules</h2>
          <button
            type="button"
            onClick={() => onNavigate('shop')}
            className="text-xs font-medium text-white/60 hover:text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            XP Shop ({state.xp} XP)
          </button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {quickModules.map((mod) => {
            const Icon = mod.icon;
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => onNavigate(mod.id)}
                className="arena-surface arena-surface-hover rounded-xl p-4 text-left flex items-center gap-3.5 min-h-[72px] transition-all active:scale-[0.98] cursor-pointer group"
              >
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 accent-transition"
                  style={{
                    backgroundColor: `rgba(${activeTheme.rgb}, 0.14)`,
                    color: activeTheme.accent,
                  }}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-sm font-semibold text-white truncate">
                      {mod.label}
                    </span>
                    {mod.count ? (
                      <span className="font-mono-num text-xs font-bold text-rose-400 shrink-0">
                        {mod.count}
                      </span>
                    ) : null}
                  </div>
                  <div className="text-xs text-white/50 truncate mt-0.5">{mod.meta}</div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Next Test & Revision Focus Row */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="arena-surface rounded-2xl p-5 flex items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="text-xs text-white/50">Next Scheduled Mock Test</div>
            <div className="font-display text-base font-bold text-white truncate">
              {nextTest ? nextTest.name : 'No upcoming tests'}
            </div>
            {nextTest && (
              <div className="text-xs text-white/55">
                {nextTest.testType} · {nextTest.date}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => onNavigate('tests')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl border border-white/10 text-xs font-semibold text-white/85 hover:bg-white/5 transition-colors cursor-pointer shrink-0"
          >
            Open Tests
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="arena-surface rounded-2xl p-5 flex items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="text-xs text-white/50 flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5" style={{ color: activeTheme.accent }} />
              <span>Spaced Revision Radar</span>
            </div>
            <div className="font-display text-base font-bold text-white">
              {syllabus.dueForRevisionCount > 0
                ? `${syllabus.dueForRevisionCount} chapters due for revision`
                : 'Revision queue is up to date'}
            </div>
            <div className="text-xs text-white/55">
              Completed chapters older than 7 days surface here
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('classes')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl border border-white/10 text-xs font-semibold text-white/85 hover:bg-white/5 transition-colors cursor-pointer shrink-0"
          >
            Review
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>
    </div>
  );
}
