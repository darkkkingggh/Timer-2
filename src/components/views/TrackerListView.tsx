import { useMemo, useState } from 'react';
import { Check, CheckCircle2, Plus } from 'lucide-react';
import {
  SUBJECT_COLORS,
  type PriorityLevel,
  type SubjectName,
  type ThemePalette,
} from '../../data/neetData';
import type { TrackerItem } from '../../utils/neetLogic';

interface TrackerListViewProps {
  kind: 'backlog' | 'weak';
  items: TrackerItem[];
  activeTheme: ThemePalette;
  onAdd: (kind: 'backlog' | 'weak', subject: SubjectName, text: string, priority: PriorityLevel) => void;
  onClear: (itemId: string) => void;
}

const SUBJECT_NAMES: SubjectName[] = ['Physics', 'Chemistry', 'Botany', 'Zoology'];

export function TrackerListView({
  kind,
  items,
  activeTheme,
  onAdd,
  onClear,
}: TrackerListViewProps) {
  const [subject, setSubject] = useState<SubjectName>('Physics');
  const [priority, setPriority] = useState<PriorityLevel>(kind === 'weak' ? 'high' : 'medium');
  const [text, setText] = useState('');
  const [filterSubj, setFilterSubj] = useState<'All' | SubjectName>('All');

  const filtered = useMemo(() => {
    const byKind = items.filter((i) => i.kind === kind);
    return filterSubj === 'All' ? byKind : byKind.filter((i) => i.subject === filterSubj);
  }, [items, kind, filterSubj]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    onAdd(kind, subject, text, priority);
    setText('');
  };

  const title = kind === 'backlog' ? 'Backlogs' : 'Weak Areas';
  const subtitle =
    kind === 'backlog'
      ? 'Pending lectures, NCERT readings, and module exercises'
      : 'Recurring mistake areas to drill before May 2, 2027';
  const placeholder =
    kind === 'backlog' ? 'What chapter or lecture is pending?' : 'Which concept needs extra drilling?';

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-white">{title}</h1>
        <p className="text-sm text-white/55">{subtitle}</p>
      </div>

      {/* Responsive Form — zero overflow on 390px mobile, Enter-key ready */}
      <form
        onSubmit={handleSubmit}
        className="arena-surface rounded-2xl p-4 space-y-3"
      >
        <div className="grid grid-cols-2 sm:grid-cols-12 gap-2.5">
          <select
            aria-label="Subject"
            value={subject}
            onChange={(e) => setSubject(e.target.value as SubjectName)}
            className="sm:col-span-3 min-h-[44px] rounded-xl bg-[#08090F] border border-white/12 px-3 text-sm text-white outline-none focus:border-white/35"
          >
            {SUBJECT_NAMES.map((s) => (
              <option key={s} value={s} className="bg-[#0F111A]">
                {s}
              </option>
            ))}
          </select>

          <select
            aria-label="Priority"
            value={priority}
            onChange={(e) => setPriority(e.target.value as PriorityLevel)}
            className="sm:col-span-2 min-h-[44px] rounded-xl bg-[#08090F] border border-white/12 px-3 text-sm text-white outline-none focus:border-white/35"
          >
            <option value="high" className="bg-[#0F111A]">High</option>
            <option value="medium" className="bg-[#0F111A]">Medium</option>
            <option value="low" className="bg-[#0F111A]">Low</option>
          </select>

          <input
            type="text"
            maxLength={200}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={placeholder}
            aria-label={placeholder}
            className="col-span-2 sm:col-span-5 min-h-[44px] rounded-xl bg-[#08090F] border border-white/12 px-3.5 text-sm text-white placeholder:text-white/35 outline-none focus:border-white/35"
          />

          <button
            type="submit"
            className="col-span-2 sm:col-span-2 min-h-[44px] rounded-xl text-sm font-bold text-[#08090F] inline-flex items-center justify-center gap-1.5 cursor-pointer accent-transition hover:opacity-90 whitespace-nowrap"
            style={{ backgroundColor: activeTheme.accent }}
          >
            <Plus className="w-4 h-4" />
            Add
          </button>
        </div>
      </form>

      {/* Subject Filter */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl bg-[#0F111A] border border-white/10 w-fit max-w-full overflow-x-auto">
        {(['All', ...SUBJECT_NAMES] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setFilterSubj(s)}
            className={`px-3.5 py-2 min-h-[38px] rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
              filterSubj === s ? 'bg-white/12 text-white' : 'text-white/50 hover:text-white'
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      {/* Safe React-Escaped List */}
      {filtered.length === 0 ? (
        <div className="arena-surface rounded-2xl p-10 text-center space-y-2">
          <CheckCircle2
            className="w-8 h-8 mx-auto opacity-50"
            style={{ color: activeTheme.accent }}
          />
          <div className="font-display text-sm font-semibold text-white">
            {kind === 'backlog' ? 'Zero backlogs pending' : 'No weak areas flagged'}
          </div>
          <p className="text-xs text-white/45">
            {kind === 'backlog'
              ? 'You are completely caught up on your study plan.'
              : 'Log tricky NCERT or PYQ concepts here to track mastery.'}
          </p>
        </div>
      ) : (
        <div className="arena-surface rounded-2xl divide-y divide-white/[0.05] overflow-hidden">
          {filtered.map((item) => {
            const subjColor = SUBJECT_COLORS[item.subject];
            return (
              <div
                key={item.id}
                className="px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-white/[0.02]"
              >
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="text-sm font-medium text-white break-words">{item.text}</div>
                  <div className="text-xs text-white/50 flex items-center gap-2">
                    <span className="font-semibold" style={{ color: subjColor }}>
                      {item.subject}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        item.priority === 'high'
                          ? 'text-rose-400'
                          : item.priority === 'medium'
                            ? 'text-amber-300'
                            : 'text-white/45'
                      }
                    >
                      {item.priority.charAt(0).toUpperCase() + item.priority.slice(1)} priority
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onClear(item.id)}
                  aria-label={`Mark "${item.text}" cleared`}
                  className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl border border-white/10 text-xs font-semibold text-white/80 hover:bg-emerald-500/15 hover:text-emerald-300 hover:border-emerald-500/30 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <Check className="w-3.5 h-3.5" />
                  Clear
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
