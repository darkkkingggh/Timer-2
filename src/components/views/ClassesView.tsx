import { useMemo, useState } from 'react';
import { Check, RefreshCw } from 'lucide-react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import {
  SUBJECT_LIST,
  type SubjectKey,
  type ThemePalette,
} from '../../data/neetData';
import { diffCalendarDays, formatLocalDate } from '../../utils/neetLogic';

interface ClassesViewProps {
  classDone: Record<string, boolean>;
  chapterRevisedAt: Record<string, string>;
  activeTheme: ThemePalette;
  onToggleClassChapter: (subject: SubjectKey, chIndex: number) => void;
  onMarkRevised: (subject: SubjectKey, chIndex: number) => void;
}

export function ClassesView({
  classDone,
  chapterRevisedAt,
  activeTheme,
  onToggleClassChapter,
  onMarkRevised,
}: ClassesViewProps) {
  const [filter, setFilter] = useState<'all' | 'pending' | 'revision'>('all');
  const [activeSubj, setActiveSubj] = useState<SubjectKey>('physics');
  const today = formatLocalDate();

  const subjectStats = useMemo(
    () =>
      SUBJECT_LIST.map((s) => {
        const done = s.chapters.filter((_, ci) => classDone[`${s.key}_${ci}`]).length;
        return {
          key: s.key,
          name: s.name,
          color: s.color,
          done,
          total: s.chapters.length,
          pct: Math.round((done / s.chapters.length) * 100),
        };
      }),
    [classDone]
  );

  const totalCompleted = subjectStats.reduce((a, b) => a + b.done, 0);
  const currentSubject = SUBJECT_LIST.find((s) => s.key === activeSubj) || SUBJECT_LIST[0];

  const visibleChapters = useMemo(() => {
    return currentSubject.chapters
      .map((name, idx) => {
        const key = `${currentSubject.key}_${idx}`;
        const done = Boolean(classDone[key]);
        const revDate = chapterRevisedAt[key] || '';
        const daysSince = revDate ? diffCalendarDays(revDate, today) : null;
        const dueRevision = done && (daysSince === null || daysSince >= 7);
        return { name, idx, key, done, revDate, daysSince, dueRevision };
      })
      .filter((row) => {
        if (filter === 'pending') return !row.done;
        if (filter === 'revision') return row.dueRevision;
        return true;
      });
  }, [currentSubject, classDone, chapterRevisedAt, today, filter]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-white">
          Class & Revision Tracker
        </h1>
        <p className="text-sm text-white/55">
          Track lecture completion and 7-day spaced revisions across all 83 NEET chapters
        </p>
      </div>

      {/* Overview Row: Donut + Per-Subject Progress Bars */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="arena-surface rounded-2xl p-5 lg:col-span-5 flex flex-col items-center justify-center">
          <div className="h-48 w-full relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={
                    totalCompleted > 0
                      ? subjectStats
                      : [{ name: 'Not Started', done: 1, color: 'rgba(255,255,255,0.08)' }]
                  }
                  dataKey="done"
                  nameKey="name"
                  innerRadius={56}
                  outerRadius={78}
                  paddingAngle={totalCompleted > 0 ? 3 : 0}
                  stroke="none"
                >
                  {(totalCompleted > 0
                    ? subjectStats
                    : [{ name: 'Not Started', done: 1, color: 'rgba(255,255,255,0.08)' }]
                  ).map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Pie>
                {totalCompleted > 0 && (
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#121420',
                      border: '1px solid rgba(255,255,255,0.12)',
                      borderRadius: '10px',
                      fontSize: '12px',
                      color: '#fff',
                    }}
                    formatter={(val) => [`${val} chapters`, 'Completed']}
                  />
                )}
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <div className="font-mono-num text-2xl font-bold text-white">{totalCompleted}</div>
              <div className="text-[11px] text-white/45">of 83 done</div>
            </div>
          </div>
        </div>

        <div className="arena-surface rounded-2xl p-5 lg:col-span-7 flex flex-col justify-center space-y-4">
          {subjectStats.map((s) => (
            <button
              key={s.key}
              type="button"
              onClick={() => setActiveSubj(s.key)}
              className="text-left group cursor-pointer space-y-1.5"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-white group-hover:opacity-90">{s.name}</span>
                <span className="font-mono-num text-white/60">
                  {s.done}/{s.total} · {s.pct}%
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-white/8 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{ width: `${s.pct}%`, backgroundColor: s.color }}
                />
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Controls: Subject + Status Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl bg-[#0F111A] border border-white/10 w-fit max-w-full overflow-x-auto">
          {SUBJECT_LIST.map((s) => {
            const active = s.key === activeSubj;
            return (
              <button
                key={s.key}
                type="button"
                onClick={() => setActiveSubj(s.key)}
                className={`px-3.5 py-2 min-h-[38px] rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  active ? 'text-[#08090F]' : 'text-white/60 hover:text-white'
                }`}
                style={active ? { backgroundColor: s.color } : undefined}
              >
                {s.name}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#0F111A] border border-white/10 w-fit">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'pending', label: 'Pending' },
              { id: 'revision', label: 'Due Revision' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`px-3 py-1.5 min-h-[34px] rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                filter === f.id ? 'bg-white/12 text-white' : 'text-white/50 hover:text-white'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Chapter Rows */}
      <div className="arena-surface rounded-2xl divide-y divide-white/[0.05] overflow-hidden">
        {visibleChapters.length === 0 ? (
          <div className="p-8 text-center text-sm text-white/45">
            No chapters in this filter view.
          </div>
        ) : (
          visibleChapters.map((row) => (
            <div
              key={row.key}
              className="px-4 sm:px-5 py-3 min-h-[52px] flex items-center justify-between gap-3 hover:bg-white/[0.02]"
            >
              <button
                type="button"
                onClick={() => onToggleClassChapter(currentSubject.key, row.idx)}
                className="flex items-center gap-3.5 text-left flex-1 min-w-0 cursor-pointer"
              >
                <span
                  className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                    row.done ? 'border-transparent text-[#08090F]' : 'border-white/25'
                  }`}
                  style={row.done ? { backgroundColor: activeTheme.accent } : undefined}
                >
                  {row.done && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                </span>
                <div className="min-w-0">
                  <div
                    className={`text-sm truncate ${
                      row.done ? 'text-white/45 line-through' : 'text-white/90'
                    }`}
                  >
                    {row.name}
                  </div>
                  {row.done && (
                    <div className="text-[11px] text-white/40 mt-0.5">
                      {row.revDate
                        ? `Last revised ${row.revDate}${row.dueRevision ? ' · Due for revision' : ''}`
                        : 'Mark a revision date'}
                    </div>
                  )}
                </div>
              </button>

              {row.done && (
                <button
                  type="button"
                  onClick={() => onMarkRevised(currentSubject.key, row.idx)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg border border-white/10 text-xs font-medium text-white/75 hover:bg-white/8 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Revised
                </button>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
