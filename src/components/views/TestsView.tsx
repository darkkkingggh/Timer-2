import { useEffect, useMemo, useState } from 'react';
import { Calculator, Plus, Trash2, TrendingUp, X } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ScheduledTest, TestType, ThemePalette } from '../../data/neetData';
import {
  calculateNeetMarks,
  clampSubjectScore,
  formatLocalDate,
  getAllTests,
  getTotalScore,
  type TestScore,
} from '../../utils/neetLogic';

interface TestsViewProps {
  testScores: Record<string, TestScore>;
  customTests: ScheduledTest[];
  activeTheme: ThemePalette;
  onSaveScore: (test: ScheduledTest, score: TestScore) => void;
  onAddCustomTest: (name: string, date: string, testType: TestType) => void;
  onDeleteCustomTest: (testId: string) => void;
}

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const TEST_TYPES: TestType[] = ['Part Test', 'RBT', 'AITS', 'Full Test', 'Custom'];

export function TestsView({
  testScores,
  customTests,
  activeTheme,
  onSaveScore,
  onAddCustomTest,
  onDeleteCustomTest,
}: TestsViewProps) {
  const [typeFilter, setTypeFilter] = useState<'All' | TestType>('All');
  const [activeTest, setActiveTest] = useState<ScheduledTest | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);

  // Score modal fields
  const [phy, setPhy] = useState('');
  const [chem, setChem] = useState('');
  const [bot, setBot] = useState('');
  const [zoo, setZoo] = useState('');
  const [showCalc, setShowCalc] = useState(false);
  const [calcTarget, setCalcTarget] = useState<'phy' | 'chem' | 'bot' | 'zoo'>('phy');
  const [calcCorrect, setCalcCorrect] = useState('');
  const [calcWrong, setCalcWrong] = useState('');

  // Custom test fields
  const [newName, setNewName] = useState('');
  const [newDate, setNewDate] = useState(formatLocalDate());
  const [newType, setNewType] = useState<TestType>('Full Test');

  const allTests = useMemo(() => getAllTests(customTests), [customTests]);
  const filteredTests = useMemo(
    () => (typeFilter === 'All' ? allTests : allTests.filter((t) => t.testType === typeFilter)),
    [allTests, typeFilter]
  );

  // Build trend chart data cleanly without ever mutating/destroying the chart DOM!
  const trendData = useMemo(() => {
    return allTests
      .filter((t) => Boolean(testScores[t.id]))
      .map((t) => {
        const sc = testScores[t.id];
        return {
          name: t.name,
          total: getTotalScore(sc),
          phy: sc.phy,
          chem: sc.chem,
          bot: sc.bot,
          zoo: sc.zoo,
        };
      });
  }, [allTests, testScores]);

  const bestScore = useMemo(
    () => trendData.reduce((max, row) => Math.max(max, row.total), 0),
    [trendData]
  );
  const avgScore = useMemo(
    () =>
      trendData.length > 0
        ? Math.round(trendData.reduce((a, r) => a + r.total, 0) / trendData.length)
        : 0,
    [trendData]
  );

  // Escape key closes modals cleanly
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveTest(null);
        setShowAddModal(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const openScoreModal = (test: ScheduledTest) => {
    const existing = testScores[test.id];
    setPhy(existing ? String(existing.phy) : '');
    setChem(existing ? String(existing.chem) : '');
    setBot(existing ? String(existing.bot) : '');
    setZoo(existing ? String(existing.zoo) : '');
    setShowCalc(false);
    setActiveTest(test);
  };

  const handleSaveScore = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTest) return;
    onSaveScore(activeTest, {
      phy: clampSubjectScore(Number(phy) || 0),
      chem: clampSubjectScore(Number(chem) || 0),
      bot: clampSubjectScore(Number(bot) || 0),
      zoo: clampSubjectScore(Number(zoo) || 0),
    });
    setActiveTest(null);
  };

  const applyCalcMarks = () => {
    const marks = calculateNeetMarks(Number(calcCorrect) || 0, Number(calcWrong) || 0);
    if (calcTarget === 'phy') setPhy(String(marks));
    if (calcTarget === 'chem') setChem(String(marks));
    if (calcTarget === 'bot') setBot(String(marks));
    if (calcTarget === 'zoo') setZoo(String(marks));
    setCalcCorrect('');
    setCalcWrong('');
  };

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    onAddCustomTest(newName, newDate, newType);
    setNewName('');
    setShowAddModal(false);
  };

  const livePreviewTotal =
    clampSubjectScore(Number(phy) || 0) +
    clampSubjectScore(Number(chem) || 0) +
    clampSubjectScore(Number(bot) || 0) +
    clampSubjectScore(Number(zoo) || 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-white">Mock Test Schedule</h1>
          <p className="text-sm text-white/55">
            {trendData.length} tests scored · Best {bestScore}/720 · Average {avgScore}/720
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-xl text-xs font-bold text-[#08090F] cursor-pointer accent-transition hover:opacity-90 whitespace-nowrap shrink-0 self-start sm:self-auto"
          style={{ backgroundColor: activeTheme.accent }}
        >
          <Plus className="w-4 h-4" />
          Add Custom Test
        </button>
      </div>

      {/* Performance Trend Chart (Recharts — never breaks after empty state!) */}
      <div className="arena-surface rounded-2xl p-5 space-y-3" data-testid="test-trend-card">
        <div className="flex items-center justify-between">
          <div className="font-display text-sm font-bold text-white flex items-center gap-2">
            <TrendingUp className="w-4 h-4" style={{ color: activeTheme.accent }} />
            Score Trend (/720)
          </div>
          {trendData.length > 0 && (
            <span className="font-mono-num text-xs text-white/55">
              Latest: {trendData[trendData.length - 1].total}/720
            </span>
          )}
        </div>

        {trendData.length === 0 ? (
          <div className="h-44 flex flex-col items-center justify-center text-center text-sm text-white/45 border border-dashed border-white/10 rounded-xl p-4">
            <p>Log your first mock test score below to plot your NEET 2027 trajectory.</p>
          </div>
        ) : (
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData} margin={{ top: 10, right: 8, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="scoreFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={activeTheme.accent} stopOpacity={0.32} />
                    <stop offset="95%" stopColor={activeTheme.accent} stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fill: 'rgba(255,255,255,0.45)', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 720]}
                  tick={{ fill: 'rgba(255,255,255,0.45)', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#121420',
                    border: '1px solid rgba(255,255,255,0.14)',
                    borderRadius: '10px',
                    fontSize: '12px',
                    color: '#fff',
                  }}
                  formatter={(value) => [`${value} / 720`, 'Total Score']}
                />
                <Area
                  type="monotone"
                  dataKey="total"
                  stroke={activeTheme.accent}
                  strokeWidth={2.5}
                  fill="url(#scoreFill)"
                  dot={{ r: 4, fill: activeTheme.accent, strokeWidth: 0 }}
                  activeDot={{ r: 6, fill: '#fff', stroke: activeTheme.accent, strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl bg-[#0F111A] border border-white/10 w-fit max-w-full overflow-x-auto">
        {(['All', ...TEST_TYPES] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTypeFilter(t)}
            className={`px-3.5 py-2 min-h-[38px] rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
              typeFilter === t ? 'bg-white/12 text-white' : 'text-white/50 hover:text-white'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Test List */}
      <div className="arena-surface rounded-2xl divide-y divide-white/[0.05] overflow-hidden">
        {filteredTests.map((t) => {
          const [, mm, dd] = t.date.split('-').map(Number);
          const sc = testScores[t.id];
          const total = sc ? getTotalScore(sc) : null;
          return (
            <div
              key={t.id}
              className="px-4 sm:px-5 py-3.5 flex items-center gap-3.5 hover:bg-white/[0.02]"
            >
              <div className="w-11 text-center shrink-0">
                <div
                  className="font-mono-num text-lg font-bold leading-tight accent-transition"
                  style={{ color: activeTheme.accent }}
                >
                  {String(dd).padStart(2, '0')}
                </div>
                <div className="text-[10px] font-semibold uppercase tracking-wider text-white/45">
                  {SHORT_MONTHS[(mm || 1) - 1]}
                </div>
              </div>

              <div className="min-w-0 flex-1">
                <div className="font-display text-sm font-semibold text-white truncate">
                  {t.name}
                </div>
                <div className="text-xs text-white/50 mt-0.5">
                  {t.testType} · {t.date}
                  {sc && (
                    <span className="hidden sm:inline font-mono-num text-white/45">
                      {' '}
                      · P:{sc.phy} C:{sc.chem} B:{sc.bot} Z:{sc.zoo}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => openScoreModal(t)}
                  className={`px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-semibold font-mono-num transition-colors cursor-pointer whitespace-nowrap ${
                    total !== null
                      ? 'text-white border'
                      : 'bg-white/6 border border-white/10 text-white/80 hover:bg-white/10'
                  }`}
                  style={
                    total !== null
                      ? {
                          backgroundColor: `rgba(${activeTheme.rgb}, 0.16)`,
                          borderColor: `rgba(${activeTheme.rgb}, 0.4)`,
                          color: activeTheme.accent,
                        }
                      : undefined
                  }
                >
                  {total !== null ? `${total}/720` : '+ Score'}
                </button>
                {t.isCustom && (
                  <button
                    type="button"
                    aria-label={`Delete ${t.name}`}
                    onClick={() => onDeleteCustomTest(t.id)}
                    className="w-10 h-10 rounded-xl bg-rose-500/12 text-rose-400 hover:bg-rose-500/20 flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Score Entry Modal */}
      {activeTest && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setActiveTest(null)}
        >
          <form
            onSubmit={handleSaveScore}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-[#0F111A] border border-white/12 p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-bold text-white">{activeTest.name}</h2>
                <p className="text-xs text-white/50">
                  Enter marks per subject (0–180) · Total:{' '}
                  <span className="font-mono-num font-bold" style={{ color: activeTheme.accent }}>
                    {livePreviewTotal}/720
                  </span>
                </p>
              </div>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setActiveTest(null)}
                className="w-9 h-9 rounded-lg hover:bg-white/8 flex items-center justify-center text-white/60 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {[
                { id: 'score-phy', label: 'Physics (/180)', val: phy, set: setPhy },
                { id: 'score-chem', label: 'Chemistry (/180)', val: chem, set: setChem },
                { id: 'score-bot', label: 'Botany (/180)', val: bot, set: setBot },
                { id: 'score-zoo', label: 'Zoology (/180)', val: zoo, set: setZoo },
              ].map((field) => (
                <label key={field.id} className="block space-y-1">
                  <span className="text-xs text-white/60">{field.label}</span>
                  <input
                    id={field.id}
                    type="number"
                    min={0}
                    max={180}
                    value={field.val}
                    onChange={(e) => field.set(e.target.value)}
                    placeholder="0"
                    className="w-full min-h-[44px] rounded-xl bg-[#08090F] border border-white/12 px-3 text-sm text-white font-mono-num outline-none focus:border-white/35"
                  />
                </label>
              ))}
            </div>

            {/* Optional +4 / -1 NEET Mark Calculator */}
            <div className="pt-1">
              <button
                type="button"
                onClick={() => setShowCalc((c) => !c)}
                className="text-xs font-medium text-white/60 hover:text-white inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Calculator className="w-3.5 h-3.5" />
                {showCalc ? 'Hide +4 / -1 Calculator' : 'Use +4 / -1 NEET Mark Calculator'}
              </button>

              {showCalc && (
                <div className="mt-3 p-3.5 rounded-xl bg-[#08090F] border border-white/10 space-y-2.5">
                  <div className="grid grid-cols-3 gap-2">
                    <select
                      aria-label="Calculator subject"
                      value={calcTarget}
                      onChange={(e) => setCalcTarget(e.target.value as 'phy' | 'chem' | 'bot' | 'zoo')}
                      className="min-h-[38px] rounded-lg bg-[#0F111A] border border-white/10 px-2 text-xs text-white"
                    >
                      <option value="phy">Physics</option>
                      <option value="chem">Chemistry</option>
                      <option value="bot">Botany</option>
                      <option value="zoo">Zoology</option>
                    </select>
                    <input
                      type="number"
                      aria-label="Correct answers"
                      min={0}
                      max={45}
                      value={calcCorrect}
                      onChange={(e) => setCalcCorrect(e.target.value)}
                      placeholder="Right"
                      className="min-h-[38px] rounded-lg bg-[#0F111A] border border-white/10 px-2.5 text-xs text-white font-mono-num"
                    />
                    <input
                      type="number"
                      aria-label="Incorrect answers"
                      min={0}
                      max={45}
                      value={calcWrong}
                      onChange={(e) => setCalcWrong(e.target.value)}
                      placeholder="Wrong"
                      className="min-h-[38px] rounded-lg bg-[#0F111A] border border-white/10 px-2.5 text-xs text-white font-mono-num"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={applyCalcMarks}
                    className="w-full py-2 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold text-white cursor-pointer"
                  >
                    Apply Calculated Score (
                    {calculateNeetMarks(Number(calcCorrect) || 0, Number(calcWrong) || 0)}/180)
                  </button>
                </div>
              )}
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setActiveTest(null)}
                className="flex-1 min-h-[44px] rounded-xl border border-white/12 text-sm font-semibold text-white/80 hover:bg-white/5 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 min-h-[44px] rounded-xl text-sm font-bold text-[#08090F] cursor-pointer hover:opacity-90"
                style={{ backgroundColor: activeTheme.accent }}
              >
                Save Score
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add Custom Mock Test Modal */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowAddModal(false)}
        >
          <form
            onSubmit={handleAddCustom}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-[#0F111A] border border-white/12 p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-white">Add Custom Mock Test</h2>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setShowAddModal(false)}
                className="w-9 h-9 rounded-lg hover:bg-white/8 flex items-center justify-center text-white/60 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <label className="block space-y-1">
              <span className="text-xs text-white/60">Test Name</span>
              <input
                type="text"
                required
                maxLength={80}
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Allen Major Test 1"
                className="w-full min-h-[44px] rounded-xl bg-[#08090F] border border-white/12 px-3 text-sm text-white outline-none focus:border-white/35"
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-xs text-white/60">Date</span>
                <input
                  type="date"
                  required
                  value={newDate}
                  onChange={(e) => setNewDate(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl bg-[#08090F] border border-white/12 px-3 text-sm text-white font-mono-num outline-none"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs text-white/60">Type</span>
                <select
                  value={newType}
                  onChange={(e) => setNewType(e.target.value as TestType)}
                  className="w-full min-h-[44px] rounded-xl bg-[#08090F] border border-white/12 px-3 text-sm text-white outline-none"
                >
                  {TEST_TYPES.map((tt) => (
                    <option key={tt} value={tt} className="bg-[#0F111A]">
                      {tt}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="flex-1 min-h-[44px] rounded-xl border border-white/12 text-sm font-semibold text-white/80 hover:bg-white/5 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 min-h-[44px] rounded-xl text-sm font-bold text-[#08090F] cursor-pointer hover:opacity-90"
                style={{ backgroundColor: activeTheme.accent }}
              >
                Add Test
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
