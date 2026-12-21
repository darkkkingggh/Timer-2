import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { SUBJECT_LIST, type ThemePalette } from '../../data/neetData';
import { formatLocalDate, type WorkspaceState } from '../../utils/neetLogic';

interface StatsViewProps {
  state: WorkspaceState;
  activeTheme: ThemePalette;
}

const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function StatsView({ state, activeTheme }: StatsViewProps) {
  const studySessions = useMemo(
    () => state.sessions.filter((s) => s.type === 'study'),
    [state.sessions]
  );

  const metrics = useMemo(() => {
    const totalMin = studySessions.reduce((a, s) => a + s.duration, 0);
    const byDate: Record<string, number> = {};
    studySessions.forEach((s) => {
      byDate[s.date] = (byDate[s.date] || 0) + s.duration;
    });
    const activeDays = Object.keys(byDate).length;
    const bestMin = Math.max(0, ...Object.values(byDate));
    return {
      totalHours: (totalMin / 60).toFixed(1),
      avgHours: activeDays > 0 ? (totalMin / 60 / activeDays).toFixed(1) : '0.0',
      bestHours: (bestMin / 60).toFixed(1),
      testsDone: Object.keys(state.testScores).length,
    };
  }, [studySessions, state.testScores]);

  const weeklyData = useMemo(() => {
    const rows: { label: string; hours: number; isToday: boolean }[] = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const ds = formatLocalDate(d);
      const mins = studySessions
        .filter((s) => s.date === ds)
        .reduce((a, s) => a + s.duration, 0);
      rows.push({
        label: WEEKDAY_SHORT[d.getDay()],
        hours: Number((mins / 60).toFixed(1)),
        isToday: i === 0,
      });
    }
    return rows;
  }, [studySessions]);

  const radarData = useMemo(() => {
    return SUBJECT_LIST.map((s) => {
      const done = s.chapters.filter((_, ci) => state.classDone[`${s.key}_${ci}`]).length;
      const hours = Number(
        (
          studySessions
            .filter((sess) => sess.subject === s.name)
            .reduce((a, sess) => a + sess.duration, 0) / 60
        ).toFixed(1)
      );
      return {
        subject: s.name,
        masteryPct: Math.round((done / s.chapters.length) * 100),
        hours,
      };
    });
  }, [state.classDone, studySessions]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-white">Study Analytics</h1>
        <p className="text-sm text-white/55">
          Weekly focus pace and subject-wise syllabus completion
        </p>
      </div>

      {/* 4-Column KPI Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[
          { label: 'Total Focus', val: `${metrics.totalHours}h`, highlight: true },
          { label: 'Active Day Avg', val: `${metrics.avgHours}h` },
          { label: 'Best Single Day', val: `${metrics.bestHours}h` },
          { label: 'Mock Tests Done', val: String(metrics.testsDone) },
        ].map((card) => (
          <div key={card.label} className="arena-surface rounded-2xl p-4 sm:p-5">
            <div className="text-xs text-white/50">{card.label}</div>
            <div
              className="font-mono-num text-2xl sm:text-3xl font-bold mt-1.5 accent-transition"
              style={{ color: card.highlight ? activeTheme.accent : '#FFFFFF' }}
            >
              {card.val}
            </div>
          </div>
        ))}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="arena-surface rounded-2xl p-5 lg:col-span-7 space-y-3">
          <div className="font-display text-sm font-bold text-white">Last 7 Days Focus Hours</div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: 'rgba(255,255,255,0.5)', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: 'rgba(255,255,255,0.45)', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  unit="h"
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#121420',
                    border: '1px solid rgba(255,255,255,0.14)',
                    borderRadius: '10px',
                    fontSize: '12px',
                    color: '#fff',
                  }}
                  formatter={(v) => [`${v}h`, 'Focus']}
                />
                <Bar dataKey="hours" radius={[6, 6, 0, 0]}>
                  {weeklyData.map((entry, idx) => (
                    <Cell
                      key={idx}
                      fill={
                        entry.isToday
                          ? activeTheme.accent
                          : `rgba(${activeTheme.rgb}, 0.42)`
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="arena-surface rounded-2xl p-5 lg:col-span-5 space-y-3">
          <div className="font-display text-sm font-bold text-white">
            Subject Mastery Balance (%)
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData}>
                <PolarGrid stroke="rgba(255,255,255,0.1)" />
                <PolarAngleAxis
                  dataKey="subject"
                  tick={{ fill: 'rgba(255,255,255,0.7)', fontSize: 12 }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#121420',
                    border: '1px solid rgba(255,255,255,0.14)',
                    borderRadius: '10px',
                    fontSize: '12px',
                    color: '#fff',
                  }}
                  formatter={(v) => [`${v}%`, 'Syllabus Done']}
                />
                <Radar
                  name="Mastery"
                  dataKey="masteryPct"
                  stroke={activeTheme.accent}
                  strokeWidth={2}
                  fill={activeTheme.accent}
                  fillOpacity={0.25}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Logged Hours by Subject */}
      <div className="arena-surface rounded-2xl p-5 space-y-3">
        <div className="font-display text-sm font-bold text-white">
          Logged Focus Hours by Subject
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {radarData.map((row) => {
            const subjDef = SUBJECT_LIST.find((s) => s.name === row.subject);
            return (
              <div
                key={row.subject}
                className="rounded-xl bg-[#08090F]/70 border border-white/8 p-3.5"
              >
                <div className="text-xs font-medium" style={{ color: subjDef?.color }}>
                  {row.subject}
                </div>
                <div className="font-mono-num text-xl font-bold text-white mt-1">
                  {row.hours}h
                </div>
                <div className="text-[11px] text-white/45 mt-0.5">
                  {row.masteryPct}% syllabus done
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
