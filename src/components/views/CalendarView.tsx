import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ScheduledTest, ThemePalette } from '../../data/neetData';
import { formatLocalDate, getAllTests, type StudySession } from '../../utils/neetLogic';

interface CalendarViewProps {
  sessions: StudySession[];
  customTests: ScheduledTest[];
  activeTheme: ThemePalette;
}

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

export function CalendarView({ sessions, customTests, activeTheme }: CalendarViewProps) {
  const now = new Date();
  const [calYear, setCalYear] = useState(now.getFullYear());
  const [calMonth, setCalMonth] = useState(now.getMonth());
  const [selectedDate, setSelectedDate] = useState(formatLocalDate(now));

  const todayStr = formatLocalDate(now);
  const allTests = useMemo(() => getAllTests(customTests), [customTests]);

  const studyByDate = useMemo(() => {
    const map: Record<string, number> = {};
    sessions
      .filter((s) => s.type === 'study')
      .forEach((s) => {
        map[s.date] = (map[s.date] || 0) + s.duration;
      });
    return map;
  }, [sessions]);

  const testsByDate = useMemo(() => {
    const map: Record<string, ScheduledTest[]> = {};
    allTests.forEach((t) => {
      if (!map[t.date]) map[t.date] = [];
      map[t.date].push(t);
    });
    return map;
  }, [allTests]);

  const navMonth = (dir: number) => {
    let m = calMonth + dir;
    let y = calYear;
    if (m > 11) {
      m = 0;
      y++;
    } else if (m < 0) {
      m = 11;
      y--;
    }
    setCalMonth(m);
    setCalYear(y);
  };

  const firstDay = new Date(calYear, calMonth, 1).getDay();
  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
  const prevMonthDays = new Date(calYear, calMonth, 0).getDate();

  const cells: { day: number; dateStr: string; inMonth: boolean }[] = [];
  for (let i = firstDay - 1; i >= 0; i--) {
    cells.push({ day: prevMonthDays - i, dateStr: '', inMonth: false });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const ds = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    cells.push({ day: d, dateStr: ds, inMonth: true });
  }
  while (cells.length % 7 !== 0) {
    cells.push({ day: cells.length - firstDay - daysInMonth + 1, dateStr: '', inMonth: false });
  }

  const chartData = useMemo(() => {
    const rows: { day: number; hours: number }[] = [];
    for (let d = 1; d <= daysInMonth; d++) {
      const ds = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const mins = studyByDate[ds] || 0;
      rows.push({ day: d, hours: Number((mins / 60).toFixed(1)) });
    }
    return rows;
  }, [calYear, calMonth, daysInMonth, studyByDate]);

  const selectedMins = studyByDate[selectedDate] || 0;
  const selectedTests = testsByDate[selectedDate] || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-white">Study Calendar</h1>
        <p className="text-sm text-white/55">
          Tap any date to inspect study hours and scheduled NEET tests
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Compact Calendar Grid */}
        <div className="arena-surface rounded-2xl p-4 sm:p-5 lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => navMonth(-1)}
              aria-label="Previous month"
              className="w-10 h-10 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 flex items-center justify-center text-white cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="font-display text-base font-bold text-white">
              {MONTHS[calMonth]} {calYear}
            </div>
            <button
              type="button"
              onClick={() => navMonth(1)}
              aria-label="Next month"
              className="w-10 h-10 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 flex items-center justify-center text-white cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {WEEKDAYS.map((w) => (
              <div key={w} className="text-center text-[11px] font-semibold text-white/40 py-1">
                {w}
              </div>
            ))}
            {cells.map((cell, idx) => {
              if (!cell.inMonth) {
                return (
                  <div
                    key={idx}
                    className="h-11 sm:h-12 rounded-xl flex items-center justify-center text-xs text-white/15 font-mono-num"
                  >
                    {cell.day}
                  </div>
                );
              }
              const isToday = cell.dateStr === todayStr;
              const isSelected = cell.dateStr === selectedDate;
              const hasStudy = (studyByDate[cell.dateStr] || 0) > 0;
              const hasTest = Boolean(testsByDate[cell.dateStr]?.length);
              return (
                <button
                  key={cell.dateStr}
                  type="button"
                  onClick={() => setSelectedDate(cell.dateStr)}
                  className={`h-11 sm:h-12 rounded-xl flex flex-col items-center justify-center relative text-xs font-mono-num transition-colors cursor-pointer ${
                    isSelected
                      ? 'text-white font-bold'
                      : isToday
                        ? 'font-bold text-white bg-white/8'
                        : 'text-white/75 hover:bg-white/5'
                  }`}
                  style={
                    isSelected
                      ? {
                          backgroundColor: `rgba(${activeTheme.rgb}, 0.2)`,
                          borderColor: activeTheme.accent,
                          boxShadow: `inset 0 0 0 1px ${activeTheme.accent}`,
                        }
                      : undefined
                  }
                >
                  <span>{cell.day}</span>
                  {(hasStudy || hasTest) && (
                    <span className="flex items-center gap-1 mt-0.5">
                      {hasStudy && (
                        <span
                          className="w-1.5 h-1.5 rounded-full"
                          style={{ backgroundColor: activeTheme.accent }}
                        />
                      )}
                      {hasTest && <span className="w-1.5 h-1.5 rounded-full bg-rose-400" />}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-4 pt-2 border-t border-white/8 text-xs text-white/50">
            <span className="inline-flex items-center gap-1.5">
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: activeTheme.accent }}
              />
              Study Logged
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-rose-400" />
              Scheduled Test
            </span>
          </div>
        </div>

        {/* Selected Day Details + Monthly Hours Chart */}
        <div className="lg:col-span-5 space-y-4">
          <div className="arena-surface rounded-2xl p-5 space-y-2">
            <div className="text-xs text-white/50">Selected Date</div>
            <div className="font-display text-lg font-bold text-white font-mono-num">
              {selectedDate}
            </div>
            <div className="text-sm text-white/75">
              Focus logged:{' '}
              <span className="font-mono-num font-bold" style={{ color: activeTheme.accent }}>
                {(selectedMins / 60).toFixed(1)}h
              </span>{' '}
              <span className="text-white/45">({selectedMins} min)</span>
            </div>
            {selectedTests.length > 0 ? (
              <div className="pt-2 space-y-1">
                {selectedTests.map((t) => (
                  <div key={t.id} className="text-xs text-rose-300 font-medium">
                    Scheduled Test: {t.name} · {t.testType}
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-xs text-white/40 pt-1">No mock test scheduled on this day</div>
            )}
          </div>

          <div className="arena-surface rounded-2xl p-5 space-y-3">
            <div className="font-display text-sm font-bold text-white">
              Monthly Study Hours ({MONTHS[calMonth]})
            </div>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 4, left: -24, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                  <XAxis
                    dataKey="day"
                    tick={{ fill: 'rgba(255,255,255,0.4)', fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                    interval={4}
                  />
                  <YAxis
                    tick={{ fill: 'rgba(255,255,255,0.4)', fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                    unit="h"
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#121420',
                      border: '1px solid rgba(255,255,255,0.12)',
                      borderRadius: '10px',
                      fontSize: '12px',
                      color: '#fff',
                    }}
                    formatter={(value) => [`${value}h`, 'Studied']}
                  />
                  <Bar dataKey="hours" fill={activeTheme.accent} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
