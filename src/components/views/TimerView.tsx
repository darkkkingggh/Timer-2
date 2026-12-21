import { useEffect, useState } from 'react';
import {
  Bell,
  BellOff,
  FastForward,
  Headphones,
  Lock,
  Maximize2,
  Minimize2,
  Pause,
  PictureInPicture2,
  Play,
  Plus,
  RotateCcw,
  Smartphone,
  Volume2,
} from 'lucide-react';
import {
  SUBJECT_COLORS,
  type StudySubject,
  type ThemePalette,
} from '../../data/neetData';
import { focusAudio, SOUNDSCAPES, type SoundscapeId } from '../../utils/focusAudio';
import { calculateStudySessionXp, type TimerSettings } from '../../utils/neetLogic';
import { formatEndClock } from '../../utils/timerNotification';
import type { PersistedTimerState } from '../../utils/timerState';

interface TimerViewProps {
  timer: PersistedTimerState;
  alertsEnabled: boolean;
  wakeLockEnabled: boolean;
  floatingSupported: boolean;
  floatingOpen: boolean;
  settings: TimerSettings;
  purchased: string[];
  activeTheme: ThemePalette;
  onTogglePlay: () => void;
  onResetTimer: () => void;
  onSkipTimer: () => void;
  onSelectSubject: (subject: StudySubject) => void;
  onToggleAlerts: () => void;
  onToggleWakeLock: () => void;
  onToggleFloatingTimer: () => void;
  onUpdateSettings: (s: TimerSettings) => void;
  onLogSession: (durationMinutes: number, subject: StudySubject, type: 'study' | 'break') => void;
  onGoToShop: () => void;
}

const STUDY_SUBJECTS: StudySubject[] = ['Physics', 'Chemistry', 'Botany', 'Zoology', 'Mixed'];
const RADIUS = 92;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function TimerView({
  timer,
  alertsEnabled,
  wakeLockEnabled,
  floatingSupported,
  floatingOpen,
  settings,
  purchased,
  activeTheme,
  onTogglePlay,
  onResetTimer,
  onSkipTimer,
  onSelectSubject,
  onToggleAlerts,
  onToggleWakeLock,
  onToggleFloatingTimer,
  onUpdateSettings,
  onLogSession,
  onGoToShop,
}: TimerViewProps) {
  const [zenMode, setZenMode] = useState(false);

  // Manual offline session log state
  const [manualMin, setManualMin] = useState('45');
  const [manualSubj, setManualSubj] = useState<StudySubject>('Physics');

  // Built-in Web Audio + Media Session soundscapes
  const [soundId, setSoundId] = useState<SoundscapeId>(() => focusAudio.getCurrentId());
  const [audioPlaying, setAudioPlaying] = useState(() => focusAudio.isPlaying());
  const [volume, setVolume] = useState(() => Math.round(focusAudio.getVolume() * 100));
  const hasProAudio = purchased.includes('audio_pro');

  useEffect(() => {
    return focusAudio.subscribe((playing, id) => {
      setAudioPlaying(playing);
      setSoundId(id);
    });
  }, []);

  const handleToggleAudio = () => {
    if (audioPlaying) {
      focusAudio.stop();
    } else {
      focusAudio.setVolume(volume / 100);
      focusAudio.start(soundId);
    }
  };

  const handleSelectSound = (id: SoundscapeId, requiresPro?: boolean) => {
    if (requiresPro && !hasProAudio) {
      onGoToShop();
      return;
    }
    setSoundId(id);
    if (audioPlaying) {
      focusAudio.start(id);
    }
  };

  const handleManualLog = (e: React.FormEvent) => {
    e.preventDefault();
    const mins = parseInt(manualMin, 10);
    if (!Number.isFinite(mins) || mins < 1) return;
    onLogSession(mins, manualSubj, 'study');
    setManualMin('45');
  };

  const elapsedMin = Math.floor(Math.max(0, timer.totalSeconds - timer.secondsLeft) / 60);
  const earnedXpPreview = timer.mode === 'study' ? calculateStudySessionXp(elapsedMin) : 0;
  const pct = timer.totalSeconds > 0 ? 1 - timer.secondsLeft / timer.totalSeconds : 0;
  const displayMin = String(Math.floor(timer.secondsLeft / 60)).padStart(2, '0');
  const displaySec = String(timer.secondsLeft % 60).padStart(2, '0');
  const ringStroke = timer.mode === 'study' ? activeTheme.accent : '#00D9B5';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-white">Focus Timer</h1>
          <p className="text-sm text-white/55">
            Runs seamlessly across tabs & reloads · 2 XP per completed study minute
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToggleAlerts}
            aria-pressed={alertsEnabled}
            className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              alertsEnabled
                ? 'bg-white/10 border-white/25 text-white'
                : 'border-white/10 text-white/65 hover:bg-white/5 hover:text-white'
            }`}
          >
            {alertsEnabled ? (
              <Bell className="w-3.5 h-3.5" style={{ color: activeTheme.accent }} />
            ) : (
              <BellOff className="w-3.5 h-3.5" />
            )}
            {alertsEnabled ? 'Live Alert On' : 'Live Alert'}
          </button>

          <button
            type="button"
            onClick={onToggleWakeLock}
            aria-pressed={wakeLockEnabled}
            className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              wakeLockEnabled
                ? 'bg-white/10 border-white/25 text-white'
                : 'border-white/10 text-white/65 hover:bg-white/5 hover:text-white'
            }`}
          >
            <Smartphone
              className="w-3.5 h-3.5"
              style={wakeLockEnabled ? { color: activeTheme.accent } : undefined}
            />
            {wakeLockEnabled ? 'Keep Awake On' : 'Keep Awake'}
          </button>

          {floatingSupported && (
            <button
              type="button"
              onClick={onToggleFloatingTimer}
              aria-pressed={floatingOpen}
              className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                floatingOpen
                  ? 'bg-white/10 border-white/25 text-white'
                  : 'border-white/10 text-white/65 hover:bg-white/5 hover:text-white'
              }`}
            >
              <PictureInPicture2
                className="w-3.5 h-3.5"
                style={floatingOpen ? { color: activeTheme.accent } : undefined}
              />
              {floatingOpen ? 'Close Float' : 'Float Timer'}
            </button>
          )}

          <button
            type="button"
            onClick={() => setZenMode((z) => !z)}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl border border-white/10 text-xs font-semibold text-white/75 hover:bg-white/5 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            {zenMode ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            {zenMode ? 'Exit Zen' : 'Zen Focus'}
          </button>
        </div>
      </div>

      {/* Subject Segmented Selector */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl bg-[#0F111A] border border-white/10 w-fit max-w-full overflow-x-auto">
        {STUDY_SUBJECTS.map((subj) => {
          const active = subj === timer.subject;
          return (
            <button
              key={subj}
              type="button"
              onClick={() => onSelectSubject(subj)}
              className={`px-3.5 py-2 min-h-[38px] rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                active ? 'text-[#08090F]' : 'text-white/60 hover:text-white'
              }`}
              style={active ? { backgroundColor: SUBJECT_COLORS[subj] } : undefined}
            >
              {subj}
            </button>
          );
        })}
      </div>

      <div
        className={`grid gap-6 ${
          zenMode ? 'grid-cols-1 max-w-xl mx-auto' : 'grid-cols-1 lg:grid-cols-12'
        }`}
      >
        {/* Timer Ring Card */}
        <div
          className={`arena-surface rounded-2xl p-6 sm:p-8 flex flex-col items-center justify-center gap-6 ${
            zenMode ? '' : 'lg:col-span-6'
          }`}
        >
          <div className="relative w-56 h-56 sm:w-64 sm:h-64">
            <svg viewBox="0 0 216 216" className="w-full h-full -rotate-90">
              <circle
                cx="108"
                cy="108"
                r={RADIUS}
                fill="none"
                stroke="rgba(255,255,255,0.07)"
                strokeWidth="9"
              />
              <circle
                cx="108"
                cy="108"
                r={RADIUS}
                fill="none"
                stroke={ringStroke}
                strokeWidth="9"
                strokeLinecap="round"
                strokeDasharray={CIRCUMFERENCE}
                strokeDashoffset={CIRCUMFERENCE * (1 - pct)}
                className="transition-[stroke-dashoffset] duration-300 ease-linear"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <div
                className="font-mono-num text-5xl font-bold tracking-tight text-white"
                data-testid="timer-display"
              >
                {displayMin}:{displaySec}
              </div>
              <div
                className="text-xs font-bold tracking-widest uppercase mt-2 accent-transition"
                style={{ color: ringStroke }}
              >
                {timer.mode === 'study' ? `${timer.subject} · Study` : 'Recovery Break'}
              </div>
              <div className="text-xs text-white/45 mt-1 font-mono-num">
                Session {timer.sessionCount + 1} · +{earnedXpPreview} XP pending
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onResetTimer}
              aria-label="Reset timer"
              className="w-12 h-12 rounded-full border border-white/10 bg-white/5 text-white/80 hover:bg-white/10 flex items-center justify-center transition-colors cursor-pointer"
            >
              <RotateCcw className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={timer.running ? 'Pause timer' : 'Start timer'}
              className="w-16 h-16 rounded-full text-[#08090F] flex items-center justify-center shadow-xl accent-transition hover:opacity-90 active:scale-95 cursor-pointer"
              style={{
                backgroundColor: ringStroke,
                boxShadow: `0 8px 28px rgba(${activeTheme.rgb}, 0.35)`,
              }}
            >
              {timer.running ? (
                <Pause className="w-7 h-7 fill-current" />
              ) : (
                <Play className="w-7 h-7 fill-current ml-0.5" />
              )}
            </button>

            <button
              type="button"
              onClick={onSkipTimer}
              aria-label="Complete and switch mode"
              className="w-12 h-12 rounded-full border border-white/10 bg-white/5 text-white/80 hover:bg-white/10 flex items-center justify-center transition-colors cursor-pointer"
            >
              <FastForward className="w-5 h-5" />
            </button>
          </div>

          <p className="text-xs text-white/45 text-center max-w-xs leading-relaxed">
            {timer.running && timer.targetEndMs
              ? `Ends at ${formatEndClock(timer.targetEndMs)} · ${
                  alertsEnabled
                    ? 'Live countdown notification active in background'
                    : 'Enable Live Alert to see time left in notification shade'
                }`
              : 'Enable Live Alert for background countdown notifications or Float Timer to pin on top'}
          </p>
        </div>

        {/* Audio, Manual Log & Settings Column */}
        {!zenMode && (
          <div className="lg:col-span-6 space-y-4">
            {/* Built-in Offline Focus Soundscapes */}
            <div className="arena-surface rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex items-end gap-0.5 h-6 w-8 shrink-0">
                    {[0.4, 0.85, 0.6, 1, 0.5, 0.75].map((h, i) => (
                      <span
                        key={i}
                        className={`w-1 rounded-full sound-bar ${audioPlaying ? '' : 'paused'}`}
                        style={{
                          height: `${h * 100}%`,
                          backgroundColor: activeTheme.accent,
                          animationDelay: `${i * 0.14}s`,
                        }}
                      />
                    ))}
                  </div>
                  <div className="min-w-0">
                    <div className="font-display text-sm font-bold text-white flex items-center gap-2">
                      <Headphones
                        className="w-4 h-4 shrink-0"
                        style={{ color: activeTheme.accent }}
                      />
                      <span className="truncate">Focus Soundscape</span>
                    </div>
                    <div className="text-xs text-white/50 truncate">
                      Offline audio · lock-screen controls enabled
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleToggleAudio}
                  aria-label={audioPlaying ? 'Pause focus audio' : 'Play focus audio'}
                  className="w-11 h-11 rounded-full text-[#08090F] flex items-center justify-center shrink-0 cursor-pointer accent-transition hover:opacity-90"
                  style={{ backgroundColor: activeTheme.accent }}
                >
                  {audioPlaying ? (
                    <Pause className="w-4 h-4 fill-current" />
                  ) : (
                    <Play className="w-4 h-4 fill-current ml-0.5" />
                  )}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {SOUNDSCAPES.map((sc) => {
                  const locked = Boolean(sc.requiresPro && !hasProAudio);
                  const active = soundId === sc.id;
                  return (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => handleSelectSound(sc.id, sc.requiresPro)}
                      className={`p-3 rounded-xl border text-left transition-colors cursor-pointer min-h-[54px] ${
                        active
                          ? 'bg-white/8 text-white'
                          : 'bg-white/[0.02] border-white/8 text-white/65 hover:text-white'
                      }`}
                      style={
                        active ? { borderColor: `rgba(${activeTheme.rgb}, 0.55)` } : undefined
                      }
                    >
                      <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                        <span className="truncate">{sc.name}</span>
                        {locked && <Lock className="w-3.5 h-3.5 text-white/45 shrink-0" />}
                      </div>
                      <div className="text-[11px] text-white/45 truncate mt-0.5">
                        {sc.subtitle}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-3">
                <Volume2 className="w-4 h-4 text-white/50 shrink-0" />
                <input
                  type="range"
                  aria-label="Soundscape volume"
                  min={0}
                  max={100}
                  value={volume}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setVolume(v);
                    focusAudio.setVolume(v / 100);
                  }}
                  className="w-full accent-current cursor-pointer"
                  style={{ color: activeTheme.accent }}
                />
                <span className="font-mono-num text-xs text-white/50 w-9 text-right">
                  {volume}%
                </span>
              </div>
            </div>

            {/* Manual Offline Study Logger */}
            <form onSubmit={handleManualLog} className="arena-surface rounded-2xl p-5 space-y-3">
              <div className="font-display text-sm font-bold text-white">
                Log Offline Study Session
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                <select
                  aria-label="Offline study subject"
                  value={manualSubj}
                  onChange={(e) => setManualSubj(e.target.value as StudySubject)}
                  className="sm:col-span-5 min-h-[44px] rounded-xl bg-[#08090F] border border-white/10 px-3 text-sm text-white outline-none focus:border-white/30"
                >
                  {STUDY_SUBJECTS.map((s) => (
                    <option key={s} value={s} className="bg-[#0F111A]">
                      {s}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  aria-label="Minutes studied"
                  min={1}
                  max={720}
                  value={manualMin}
                  onChange={(e) => setManualMin(e.target.value)}
                  placeholder="Minutes"
                  className="sm:col-span-4 min-h-[44px] rounded-xl bg-[#08090F] border border-white/10 px-3 text-sm text-white font-mono-num outline-none focus:border-white/30"
                />
                <button
                  type="submit"
                  className="sm:col-span-3 min-h-[44px] rounded-xl text-[#08090F] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer accent-transition hover:opacity-90"
                  style={{ backgroundColor: activeTheme.accent }}
                >
                  <Plus className="w-4 h-4" />
                  Log
                </button>
              </div>
            </form>

            {/* Timer Durations */}
            <div className="arena-surface rounded-2xl p-5 space-y-3">
              <div className="font-display text-sm font-bold text-white">Session Durations</div>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { key: 'study' as const, label: 'Study (min)', min: 1, max: 180 },
                  { key: 'break' as const, label: 'Break (min)', min: 1, max: 60 },
                  { key: 'longBreak' as const, label: 'Long Break', min: 1, max: 90 },
                  { key: 'sessionsBeforeLong' as const, label: 'Cycles / Long', min: 1, max: 10 },
                ].map((field) => (
                  <label key={field.key} className="block space-y-1">
                    <span className="text-xs text-white/55">{field.label}</span>
                    <input
                      type="number"
                      min={field.min}
                      max={field.max}
                      value={settings[field.key]}
                      onChange={(e) => {
                        const raw = parseInt(e.target.value, 10);
                        const clamped = Number.isFinite(raw)
                          ? Math.max(field.min, Math.min(field.max, raw))
                          : field.min;
                        onUpdateSettings({
                          ...settings,
                          [field.key]: clamped,
                        });
                      }}
                      className="w-full min-h-[42px] rounded-xl bg-[#08090F] border border-white/10 px-3 text-sm text-white font-mono-num outline-none focus:border-white/30"
                    />
                  </label>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
