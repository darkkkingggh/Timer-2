import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CalendarDays,
  CheckSquare,
  Cloud,
  Download,
  Flame,
  Home,
  LineChart,
  ListChecks,
  LogOut,
  Menu,
  Palette,
  Pause,
  Play,
  RefreshCw,
  ShoppingBag,
  Smartphone,
  Target,
  Timer,
  Upload,
  WifiOff,
  X,
} from 'lucide-react';
import { AmbientBackdrop } from './components/AmbientBackdrop';
import { ErrorBoundary } from './components/ErrorBoundary';
import { NeetOsLogo } from './components/NeetOsLogo';
import { BooksView } from './components/views/BooksView';
import { CalendarView } from './components/views/CalendarView';
import { ClassesView } from './components/views/ClassesView';
import { HomeView, type ViewId } from './components/views/HomeView';
import { ShopView } from './components/views/ShopView';
import { StatsView } from './components/views/StatsView';
import { TestsView } from './components/views/TestsView';
import { TimerView } from './components/views/TimerView';
import { TrackerListView } from './components/views/TrackerListView';
import { useFocusTimer } from './hooks/useFocusTimer';
import { useNeetWorkspace } from './hooks/useNeetWorkspace';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { usePWAInstall } from './hooks/usePWAInstall';
import { getNeetCountdown, getXpProgress } from './utils/neetLogic';
import { formatMmSs } from './utils/timerState';

const VIEW_META: Record<ViewId, { label: string; group: string }> = {
  home: { label: 'Home', group: 'Command Deck' },
  timer: { label: 'Focus Timer', group: 'Command Deck' },
  calendar: { label: 'Calendar', group: 'Command Deck' },
  books: { label: 'Book Tracker', group: 'Syllabus' },
  classes: { label: 'Classes & Revision', group: 'Syllabus' },
  tests: { label: 'Mock Tests', group: 'Assessment' },
  stats: { label: 'Analytics', group: 'Assessment' },
  backlogs: { label: 'Backlogs', group: 'Issues' },
  weak: { label: 'Weak Areas', group: 'Issues' },
  shop: { label: 'XP Shop', group: 'Rewards' },
};

function NeetPrepOsShell() {
  const ws = useNeetWorkspace();
  const isOnline = useOnlineStatus();
  const pwa = usePWAInstall();

  const [view, setView] = useState<ViewId>(() => {
    try {
      const param = new URLSearchParams(window.location.search).get('view');
      if (param && param in VIEW_META) return param as ViewId;
    } catch {
      // ignore
    }
    return 'home';
  });
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [syncModalOpen, setSyncModalOpen] = useState(false);
  const [iosGuideOpen, setIosGuideOpen] = useState(false);
  const [daysLeft, setDaysLeft] = useState(() => getNeetCountdown().days);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const focusTimer = useFocusTimer(
    ws.state.timerSettings,
    ws.logStudySession,
    ws.notify,
    () => setView('timer'),
    ws.activeTheme.accent
  );

  useEffect(() => {
    const id = window.setInterval(() => setDaysLeft(getNeetCountdown().days), 60000);
    return () => window.clearInterval(id);
  }, []);

  const xpInfo = useMemo(() => getXpProgress(ws.state.xp), [ws.state.xp]);
  const backlogCount = useMemo(
    () => ws.state.items.filter((i) => i.kind === 'backlog').length,
    [ws.state.items]
  );
  const weakCount = useMemo(
    () => ws.state.items.filter((i) => i.kind === 'weak').length,
    [ws.state.items]
  );

  const navigate = (next: ViewId) => {
    setView(next);
    setMobileSheetOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navGroups: {
    title: string;
    items: { id: ViewId; label: string; icon: typeof Home; badge?: number }[];
  }[] = [
    {
      title: 'Workspace',
      items: [
        { id: 'home', label: 'Home', icon: Home },
        { id: 'timer', label: 'Focus Timer', icon: Timer },
        { id: 'calendar', label: 'Calendar', icon: CalendarDays },
      ],
    },
    {
      title: 'Syllabus & Tests',
      items: [
        { id: 'books', label: 'Book Tracker', icon: BookOpen },
        { id: 'classes', label: 'Classes', icon: CheckSquare },
        { id: 'tests', label: 'Mock Tests', icon: Target },
        { id: 'stats', label: 'Analytics', icon: LineChart },
      ],
    },
    {
      title: 'Focus Queue',
      items: [
        { id: 'backlogs', label: 'Backlogs', icon: ListChecks, badge: backlogCount },
        { id: 'weak', label: 'Weak Areas', icon: AlertTriangle, badge: weakCount },
      ],
    },
    {
      title: 'Rewards',
      items: [{ id: 'shop', label: 'XP Shop', icon: ShoppingBag }],
    },
  ];

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        ws.importBackup(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const showMiniTimer = focusTimer.isInProgress && view !== 'timer';
  const liveClock = formatMmSs(focusTimer.timer.secondsLeft);

  return (
    <div className="min-h-screen w-full relative bg-[#08090F] text-[#ECEBF4] flex">
      <AmbientBackdrop
        accentRgb={ws.activeTheme.rgb}
        secondaryHex={ws.activeTheme.secondary}
      />

      {/* Desktop Left Sidebar (lg+) */}
      <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 h-screen sticky top-0 z-20 border-r border-white/8 bg-[#0A0B12]/90 backdrop-blur-xl p-4">
        <div className="flex items-center justify-between px-1 pb-4 border-b border-white/8">
          <button
            type="button"
            onClick={() => navigate('home')}
            className="font-display text-base font-extrabold tracking-tight text-white flex items-center gap-2.5 cursor-pointer whitespace-nowrap"
          >
            <NeetOsLogo
              accent={ws.activeTheme.accent}
              secondary={ws.activeTheme.secondary}
              size={30}
            />
            <span className="flex flex-col leading-none text-left">
              <span>Synapse</span>
              <span className="text-[10px] font-medium tracking-wider uppercase text-white/40 mt-0.5">
                NEET 2027
              </span>
            </span>
          </button>
          <button
            type="button"
            onClick={ws.toggleAutoCycleTheme}
            aria-label={
              ws.state.autoCycleTheme ? 'Lock current color theme' : 'Enable color auto-shift'
            }
            title={
              ws.state.autoCycleTheme
                ? 'Color auto-shift on (click to lock)'
                : 'Theme locked (click to auto-shift)'
            }
            className="w-8 h-8 rounded-lg hover:bg-white/8 flex items-center justify-center text-white/60 hover:text-white cursor-pointer"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${ws.state.autoCycleTheme ? 'animate-spin' : ''}`}
              style={{ animationDuration: '9s', color: ws.activeTheme.accent }}
            />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto py-3 space-y-5" aria-label="Main navigation">
          {navGroups.map((group) => (
            <div key={group.title} className="space-y-1">
              <div className="px-2.5 text-[11px] font-semibold text-white/35">{group.title}</div>
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = view === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(item.id)}
                    className={`w-full px-3 py-2.5 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors cursor-pointer ${
                      active
                        ? 'text-white font-semibold'
                        : 'text-white/60 hover:text-white hover:bg-white/[0.04]'
                    }`}
                    style={
                      active
                        ? {
                            backgroundColor: `rgba(${ws.activeTheme.rgb}, 0.14)`,
                            color: ws.activeTheme.accent,
                          }
                        : undefined
                    }
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate flex-1 text-left">{item.label}</span>
                    {item.id === 'timer' && focusTimer.isInProgress ? (
                      <span
                        className="font-mono-num text-xs font-bold shrink-0"
                        style={{ color: ws.activeTheme.accent }}
                      >
                        {liveClock}
                      </span>
                    ) : item.badge ? (
                      <span className="font-mono-num text-xs font-bold text-rose-400">
                        {item.badge}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Sidebar Mini Running Timer Card (when away from Timer view) */}
        {showMiniTimer && (
          <div
            data-testid="sidebar-mini-timer"
            className="mb-3 rounded-xl border p-3 flex items-center justify-between gap-2 accent-transition"
            style={{
              backgroundColor: `rgba(${ws.activeTheme.rgb}, 0.1)`,
              borderColor: `rgba(${ws.activeTheme.rgb}, 0.3)`,
            }}
          >
            <button
              type="button"
              onClick={() => navigate('timer')}
              className="min-w-0 text-left flex-1 cursor-pointer"
            >
              <div
                className="font-mono-num text-sm font-bold leading-tight"
                style={{ color: ws.activeTheme.accent }}
              >
                {liveClock}
              </div>
              <div className="text-[11px] text-white/65 truncate mt-0.5">
                {focusTimer.timer.mode === 'study' ? focusTimer.timer.subject : 'Break'} ·{' '}
                {focusTimer.timer.running ? 'Running' : 'Paused'}
              </div>
            </button>
            <button
              type="button"
              onClick={focusTimer.togglePlay}
              aria-label={focusTimer.timer.running ? 'Pause active timer' : 'Resume active timer'}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-[#08090F] shrink-0 cursor-pointer"
              style={{ backgroundColor: ws.activeTheme.accent }}
            >
              {focusTimer.timer.running ? (
                <Pause className="w-3.5 h-3.5 fill-current" />
              ) : (
                <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
              )}
            </button>
          </div>
        )}

        {/* Sidebar XP & Quick Theme Footer */}
        <div className="pt-3 border-t border-white/8 space-y-3">
          <div className="space-y-1.5 px-1">
            <div className="flex items-center justify-between text-[11px] text-white/45">
              <span>{ws.unlockedThemes.length} palettes unlocked</span>
              <button
                type="button"
                onClick={() => navigate('shop')}
                className="text-white/60 hover:text-white cursor-pointer whitespace-nowrap"
              >
                Studio
              </button>
            </div>
            <div className="grid grid-cols-8 gap-1.5 py-0.5">
              {ws.unlockedThemes.slice(0, 8).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  aria-label={`Select ${t.name} theme`}
                  onClick={() => ws.selectTheme(t.id)}
                  className={`w-4 h-4 rounded-full shrink-0 transition-transform cursor-pointer ${
                    ws.activeTheme.id === t.id
                      ? 'scale-110 ring-2 ring-white/85 ring-offset-1 ring-offset-[#0A0B12]'
                      : 'opacity-70 hover:opacity-100'
                  }`}
                  style={{
                    background: `linear-gradient(135deg, ${t.accent}, ${t.secondary})`,
                  }}
                />
              ))}
            </div>
          </div>

          <div className="rounded-xl bg-white/[0.03] border border-white/8 p-3 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span
                className="font-mono-num font-bold accent-transition"
                style={{ color: ws.activeTheme.accent }}
              >
                Level {xpInfo.level}
              </span>
              <span className="font-mono-num text-white/50">
                {xpInfo.current}/{xpInfo.needed} XP
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-white/8 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{ width: `${xpInfo.pct}%`, backgroundColor: ws.activeTheme.accent }}
              />
            </div>
            <div className="flex items-center justify-between text-xs text-white/55">
              <span className="inline-flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5" style={{ color: ws.activeTheme.accent }} />
                {ws.state.streak} day streak
              </span>
              {ws.state.equippedTitle && (
                <span className="truncate max-w-[100px] text-[11px] text-white/70">
                  {ws.state.equippedTitle}
                </span>
              )}
            </div>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col relative z-10 min-h-screen">
        {/* Top Bar (Desktop 3-Zone Contract / Compact Mobile 52px Bar) */}
        <header className="sticky top-0 z-30 h-[52px] lg:h-16 px-4 lg:px-8 border-b border-white/8 bg-[#08090F]/85 backdrop-blur-xl flex items-center justify-between gap-3">
          {/* Left Zone */}
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => navigate('home')}
              className="lg:hidden flex items-center gap-2 font-display text-sm font-extrabold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              <NeetOsLogo
                accent={ws.activeTheme.accent}
                secondary={ws.activeTheme.secondary}
                size={26}
              />
              <span>Synapse</span>
            </button>
            <div className="hidden lg:flex items-center gap-2 text-sm min-w-0">
              <span className="text-white/45 whitespace-nowrap">{VIEW_META[view].group}</span>
              <span className="text-white/25" aria-hidden="true">
                /
              </span>
              <span className="font-display font-semibold text-white truncate">
                {VIEW_META[view].label}
              </span>
            </div>
          </div>

          {/* Center Zone: Live Mini Timer when active & away, otherwise NEET 2027 Countdown / Mobile XP */}
          <div className="hidden lg:flex items-center gap-3 text-xs whitespace-nowrap">
            {showMiniTimer ? (
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => navigate('timer')}
                  className="inline-flex items-center gap-2 text-white hover:opacity-85 cursor-pointer"
                >
                  <Timer className="w-3.5 h-3.5" style={{ color: ws.activeTheme.accent }} />
                  <span
                    className="font-mono-num font-bold"
                    style={{ color: ws.activeTheme.accent }}
                  >
                    {liveClock}
                  </span>
                  <span className="text-white/60">
                    {focusTimer.timer.mode === 'study' ? focusTimer.timer.subject : 'Break'}
                  </span>
                </button>
                <span className="text-white/25" aria-hidden="true">
                  ·
                </span>
                <button
                  type="button"
                  onClick={focusTimer.togglePlay}
                  className="text-white/75 hover:text-white font-semibold cursor-pointer"
                >
                  {focusTimer.timer.running ? 'Pause' : 'Resume'}
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-white/60">
                <span>NEET 2027 (May 2)</span>
                <span aria-hidden="true">·</span>
                <span
                  className="font-mono-num font-bold accent-transition"
                  style={{ color: ws.activeTheme.accent }}
                >
                  {daysLeft} days left
                </span>
              </div>
            )}
          </div>

          <div className="flex lg:hidden items-center gap-2 text-xs font-mono-num whitespace-nowrap">
            {showMiniTimer ? (
              <button
                type="button"
                data-testid="mobile-mini-timer"
                onClick={() => navigate('timer')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-bold cursor-pointer"
                style={{
                  backgroundColor: `rgba(${ws.activeTheme.rgb}, 0.14)`,
                  borderColor: `rgba(${ws.activeTheme.rgb}, 0.4)`,
                  color: ws.activeTheme.accent,
                }}
              >
                <Timer className="w-3.5 h-3.5" />
                <span>{liveClock}</span>
              </button>
            ) : (
              <>
                <span style={{ color: ws.activeTheme.accent }} className="font-bold">
                  Lv.{xpInfo.level}
                </span>
                <span className="text-white/30" aria-hidden="true">
                  ·
                </span>
                <span className="text-white/75">{ws.state.xp} XP</span>
                <span className="text-white/30" aria-hidden="true">
                  ·
                </span>
                <span className="inline-flex items-center gap-0.5 text-white/80">
                  <Flame className="w-3.5 h-3.5" style={{ color: ws.activeTheme.accent }} />
                  {ws.state.streak}
                </span>
              </>
            )}
          </div>

          {/* Right Zone: Single Primary Utility Action */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              aria-label={ws.user ? 'Cloud Sync settings' : 'Sync and backup'}
              onClick={() => setSyncModalOpen(true)}
              className="inline-flex items-center gap-2 px-3 py-1.5 min-h-[38px] rounded-xl border border-white/10 bg-white/[0.03] hover:bg-white/[0.08] text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Cloud className={`w-4 h-4 ${ws.user ? 'text-emerald-400' : 'text-white/60'}`} />
              <span className="hidden sm:inline">
                {ws.user
                  ? ws.syncStatus === 'syncing'
                    ? 'Syncing…'
                    : 'Cloud Synced'
                  : 'Sync & Backup'}
              </span>
            </button>
          </div>
        </header>

        {/* Main Scrollable Viewport (bottom padding for mobile tab bar) */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 sm:pt-7 pb-24 lg:pb-10">
          {view === 'home' && (
            <HomeView state={ws.state} activeTheme={ws.activeTheme} onNavigate={navigate} />
          )}
          {view === 'timer' && (
            <TimerView
              timer={focusTimer.timer}
              alertsEnabled={focusTimer.alertsEnabled}
              wakeLockEnabled={focusTimer.wakeLockEnabled}
              floatingSupported={focusTimer.floatingSupported}
              floatingOpen={focusTimer.floatingOpen}
              settings={ws.state.timerSettings}
              purchased={ws.state.purchased}
              activeTheme={ws.activeTheme}
              onTogglePlay={focusTimer.togglePlay}
              onResetTimer={focusTimer.resetTimer}
              onSkipTimer={focusTimer.skipTimer}
              onSelectSubject={focusTimer.setSubject}
              onToggleAlerts={focusTimer.toggleAlerts}
              onToggleWakeLock={focusTimer.toggleWakeLock}
              onToggleFloatingTimer={focusTimer.toggleFloatingTimer}
              onUpdateSettings={ws.updateTimerSettings}
              onLogSession={ws.logStudySession}
              onGoToShop={() => navigate('shop')}
            />
          )}
          {view === 'calendar' && (
            <CalendarView
              sessions={ws.state.sessions}
              customTests={ws.state.customTests}
              activeTheme={ws.activeTheme}
            />
          )}
          {view === 'books' && (
            <BooksView
              bookProgress={ws.state.bookProgress}
              activeTheme={ws.activeTheme}
              onToggleBookChapter={ws.toggleBookChapter}
            />
          )}
          {view === 'classes' && (
            <ClassesView
              classDone={ws.state.classDone}
              chapterRevisedAt={ws.state.chapterRevisedAt}
              activeTheme={ws.activeTheme}
              onToggleClassChapter={ws.toggleClassChapter}
              onMarkRevised={ws.markChapterRevised}
            />
          )}
          {view === 'tests' && (
            <TestsView
              testScores={ws.state.testScores}
              customTests={ws.state.customTests}
              activeTheme={ws.activeTheme}
              onSaveScore={ws.saveTestScore}
              onAddCustomTest={ws.addCustomTest}
              onDeleteCustomTest={ws.deleteCustomTest}
            />
          )}
          {view === 'stats' && <StatsView state={ws.state} activeTheme={ws.activeTheme} />}
          {view === 'backlogs' && (
            <TrackerListView
              kind="backlog"
              items={ws.state.items}
              activeTheme={ws.activeTheme}
              onAdd={ws.addTrackerItem}
              onClear={ws.clearTrackerItem}
            />
          )}
          {view === 'weak' && (
            <TrackerListView
              kind="weak"
              items={ws.state.items}
              activeTheme={ws.activeTheme}
              onAdd={ws.addTrackerItem}
              onClear={ws.clearTrackerItem}
            />
          )}
          {view === 'shop' && (
            <ShopView
              state={ws.state}
              activeTheme={ws.activeTheme}
              cycleIntervalSec={ws.cycleIntervalSec}
              onBuyItem={ws.buyShopItem}
              onToggleEquipTitle={ws.toggleEquipTitle}
              onToggleEquipBadge={ws.toggleEquipBadge}
              onSelectTheme={ws.selectTheme}
              onToggleAutoCycle={ws.toggleAutoCycleTheme}
              onSetCycleInterval={ws.setCycleIntervalSec}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Thumb-Zone Navigation (< lg, 60px tall -> total sticky <= 13.3% of 844px) */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-[60px] pb-safe bg-[#0A0B12]/92 backdrop-blur-xl border-t border-white/10 grid grid-cols-5 items-center"
      >
        {(
          [
            { id: 'home', label: 'Home', icon: Home },
            { id: 'timer', label: 'Timer', icon: Timer },
            { id: 'books', label: 'Books', icon: BookOpen },
            { id: 'tests', label: 'Tests', icon: Target },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = view === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => navigate(tab.id)}
              className="h-full min-h-[44px] flex flex-col items-center justify-center gap-0.5 relative cursor-pointer"
              style={{ color: active ? ws.activeTheme.accent : 'rgba(236,235,244,0.52)' }}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-semibold tracking-tight">
                {tab.id === 'timer' && focusTimer.timer.running ? liveClock : tab.label}
              </span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setMobileSheetOpen(true)}
          className="h-full min-h-[44px] flex flex-col items-center justify-center gap-0.5 relative cursor-pointer"
          style={{
            color:
              mobileSheetOpen ||
              ['calendar', 'classes', 'stats', 'backlogs', 'weak', 'shop'].includes(view)
                ? ws.activeTheme.accent
                : 'rgba(236,235,244,0.52)',
          }}
        >
          <Menu className="w-5 h-5" />
          <span className="text-[10px] font-semibold tracking-tight">More</span>
          {backlogCount + weakCount > 0 && (
            <span className="absolute top-2 right-4 w-2 h-2 rounded-full bg-rose-500" />
          )}
        </button>
      </nav>

      {/* Mobile Slide-Up More Drawer */}
      {mobileSheetOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end"
          onClick={() => setMobileSheetOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full rounded-t-3xl bg-[#0F111A] border-t border-white/12 p-5 pb-8 space-y-5 max-h-[82vh] overflow-y-auto"
          >
            <div className="w-10 h-1 rounded-full bg-white/20 mx-auto" />
            <div className="flex items-center justify-between">
              <div className="font-display text-base font-bold text-white flex items-center gap-2">
                <NeetOsLogo
                  accent={ws.activeTheme.accent}
                  secondary={ws.activeTheme.secondary}
                  size={24}
                />
                All Modules
              </div>
              <button
                type="button"
                aria-label="Close menu"
                onClick={() => setMobileSheetOpen(false)}
                className="w-9 h-9 rounded-lg bg-white/6 flex items-center justify-center text-white/70 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {(
                [
                  { id: 'classes', label: 'Classes', icon: CheckSquare },
                  { id: 'calendar', label: 'Calendar', icon: CalendarDays },
                  { id: 'stats', label: 'Analytics', icon: LineChart },
                  { id: 'backlogs', label: 'Backlogs', icon: ListChecks, count: backlogCount },
                  { id: 'weak', label: 'Weak Areas', icon: AlertTriangle, count: weakCount },
                  { id: 'shop', label: 'XP Shop', icon: ShoppingBag },
                ] as { id: ViewId; label: string; icon: typeof Home; count?: number }[]
              ).map((item) => {
                const Icon = item.icon;
                const active = view === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(item.id)}
                    className={`p-3.5 min-h-[54px] rounded-xl border text-left flex items-center gap-3 cursor-pointer ${
                      active
                        ? 'bg-white/10 border-white/25 text-white'
                        : 'bg-white/[0.03] border-white/8 text-white/80'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" style={{ color: ws.activeTheme.accent }} />
                    <span className="text-sm font-semibold flex-1 truncate">{item.label}</span>
                    {item.count ? (
                      <span className="font-mono-num text-xs font-bold text-rose-400">
                        {item.count}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>

            {/* Mobile Quick Color Shifter */}
            <div className="pt-2 border-t border-white/10 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-white/60 inline-flex items-center gap-1.5">
                  <Palette className="w-3.5 h-3.5" style={{ color: ws.activeTheme.accent }} />
                  Theme: {ws.activeTheme.name}
                </span>
                <button
                  type="button"
                  onClick={ws.toggleAutoCycleTheme}
                  className="text-white/80 font-semibold cursor-pointer"
                >
                  {ws.state.autoCycleTheme ? 'Auto-Shift On' : 'Locked'}
                </button>
              </div>
              <div className="flex items-center gap-2.5 flex-wrap py-1">
                {ws.unlockedThemes.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    aria-label={`Select ${t.name}`}
                    onClick={() => ws.selectTheme(t.id)}
                    className={`w-7 h-7 rounded-full cursor-pointer border border-white/15 ${
                      ws.activeTheme.id === t.id
                        ? 'ring-2 ring-white ring-offset-2 ring-offset-[#0F111A]'
                        : 'opacity-75'
                    }`}
                    style={{
                      background: `linear-gradient(135deg, ${t.accent}, ${t.secondary})`,
                    }}
                  />
                ))}
              </div>
              {!pwa.isInstalled && (pwa.isInstallable || pwa.isIOS) && (
                <button
                  type="button"
                  onClick={() => {
                    if (pwa.isInstallable) {
                      void pwa.install();
                    } else {
                      setMobileSheetOpen(false);
                      setIosGuideOpen(true);
                    }
                  }}
                  className="w-full min-h-[44px] rounded-xl text-xs font-bold text-[#08090F] inline-flex items-center justify-center gap-2 cursor-pointer"
                  style={{ backgroundColor: ws.activeTheme.accent }}
                >
                  <Smartphone className="w-4 h-4" />
                  Install App for Better Background Alerts
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Cloud Sync & Local JSON Backup Modal */}
      {syncModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSyncModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-[#0F111A] border border-white/12 p-6 space-y-5 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <NeetOsLogo
                  accent={ws.activeTheme.accent}
                  secondary={ws.activeTheme.secondary}
                  size={28}
                />
                <h2 className="font-display text-lg font-bold text-white">Cloud Sync & Backup</h2>
              </div>
              <button
                type="button"
                aria-label="Close sync modal"
                onClick={() => setSyncModalOpen(false)}
                className="w-9 h-9 rounded-lg hover:bg-white/8 flex items-center justify-center text-white/60 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-xl bg-[#08090F] border border-white/8 p-4 space-y-3">
              <div className="text-sm font-semibold text-white">
                {ws.user
                  ? `Signed in as ${ws.user.displayName || ws.user.email}`
                  : 'Sync across Phone & Computer'}
              </div>
              <p className="text-xs text-white/55 leading-relaxed">
                {ws.user
                  ? 'Your study hours, syllabus checklists, test scores, and XP rewards automatically sync to your private cloud workspace.'
                  : 'Sign in with Google to sync your NEET 2027 progress in real time across devices. Your local progress will merge automatically.'}
              </p>
              {ws.user ? (
                <button
                  type="button"
                  onClick={ws.signOutGoogle}
                  className="w-full min-h-[42px] rounded-xl border border-white/12 text-xs font-semibold text-white/80 hover:bg-white/6 inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  Sign Out (Keep Local Copy)
                </button>
              ) : (
                <button
                  type="button"
                  onClick={ws.signInGoogle}
                  className="w-full min-h-[44px] rounded-xl text-xs font-bold text-[#08090F] inline-flex items-center justify-center gap-2 cursor-pointer hover:opacity-90"
                  style={{ backgroundColor: ws.activeTheme.accent }}
                >
                  <Cloud className="w-4 h-4" />
                  Continue with Google Cloud Sync
                </button>
              )}
            </div>

            <div className="space-y-2.5">
              <div className="text-xs font-semibold text-white/60">Offline JSON Backup</div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={ws.exportBackup}
                  className="min-h-[44px] rounded-xl border border-white/12 text-xs font-semibold text-white hover:bg-white/6 inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  Export JSON
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="min-h-[44px] rounded-xl border border-white/12 text-xs font-semibold text-white hover:bg-white/6 inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  Import JSON
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json"
                  onChange={handleImportFile}
                  className="hidden"
                />
              </div>
            </div>
            {!pwa.isInstalled && (pwa.isInstallable || pwa.isIOS) && (
              <div className="pt-2 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => {
                    if (pwa.isInstallable) {
                      void pwa.install();
                    } else {
                      setSyncModalOpen(false);
                      setIosGuideOpen(true);
                    }
                  }}
                  className="w-full min-h-[42px] rounded-xl border border-white/15 bg-white/[0.04] hover:bg-white/[0.08] text-xs font-semibold text-white inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Smartphone className="w-4 h-4" style={{ color: ws.activeTheme.accent }} />
                  Install Synapse App (Offline & BG Timer)
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* iOS Safari Add-to-Home-Screen Guide */}
      {iosGuideOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setIosGuideOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl bg-[#0F111A] border border-white/12 p-6 space-y-4 shadow-2xl"
          >
            <h2 className="font-display text-lg font-bold text-white">Install on iPhone / iPad</h2>
            <p className="text-xs text-white/65 leading-relaxed">
              1. Tap the <strong className="text-white">Share</strong> button in Safari.
              <br />
              2. Scroll down and tap <strong className="text-white">Add to Home Screen</strong>.
              <br />
              3. Open Synapse from your home screen for smoother background timers and live alerts.
            </p>
            <button
              type="button"
              onClick={() => setIosGuideOpen(false)}
              className="w-full min-h-[42px] rounded-xl text-xs font-bold text-[#08090F] cursor-pointer"
              style={{ backgroundColor: ws.activeTheme.accent }}
            >
              Got it
            </button>
          </div>
        </div>
      )}

      {/* Offline Mode Indicator */}
      {!isOnline && (
        <div
          role="status"
          className="fixed bottom-[76px] lg:bottom-6 left-4 lg:left-[272px] z-50 rounded-xl bg-amber-500/95 px-3.5 py-2 text-xs font-semibold text-[#08090F] shadow-xl flex items-center gap-2"
        >
          <WifiOff className="w-3.5 h-3.5 shrink-0" />
          Offline Mode — Timer & local data active
        </div>
      )}

      {/* Toast Notification */}
      {ws.toast && (
        <div
          role="status"
          className="fixed bottom-[76px] lg:bottom-6 right-4 lg:right-6 z-50 rounded-xl bg-[#151825] border border-white/15 px-4 py-2.5 text-xs font-medium text-white shadow-2xl flex items-center gap-2"
        >
          {ws.toast.accent && (
            <span className="font-mono-num font-bold" style={{ color: ws.activeTheme.accent }}>
              {ws.toast.accent}
            </span>
          )}
          <span>{ws.toast.message}</span>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <NeetPrepOsShell />
    </ErrorBoundary>
  );
}
