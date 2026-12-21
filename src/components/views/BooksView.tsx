import { useMemo, useState } from 'react';
import { BookOpen, Check, ChevronDown, Search } from 'lucide-react';
import {
  SUBJECTS,
  SUBJECT_LIST,
  type SubjectKey,
  type ThemePalette,
} from '../../data/neetData';
import { getBookChapterKey } from '../../utils/neetLogic';

interface BooksViewProps {
  bookProgress: Record<string, boolean>;
  activeTheme: ThemePalette;
  onToggleBookChapter: (subject: SubjectKey, book: string, chIndex: number) => void;
}

export function BooksView({ bookProgress, activeTheme, onToggleBookChapter }: BooksViewProps) {
  const [subject, setSubject] = useState<SubjectKey>('physics');
  const [search, setSearch] = useState('');
  // Persistent open state per book so toggling chapters NEVER collapses the accordion
  const [openBooks, setOpenBooks] = useState<Record<string, boolean>>({
    physics_Module: true,
  });

  const subjDef = SUBJECTS[subject];

  const toggleOpen = (bookId: string) => {
    setOpenBooks((prev) => ({ ...prev, [bookId]: !prev[bookId] }));
  };

  const query = search.trim().toLowerCase();

  const subjectSummary = useMemo(() => {
    let done = 0;
    const total = subjDef.books.length * subjDef.chapters.length;
    subjDef.books.forEach((book) => {
      subjDef.chapters.forEach((_, ci) => {
        if (bookProgress[getBookChapterKey(subject, book, ci)]) done++;
      });
    });
    return { done, total, pct: total > 0 ? Math.round((done / total) * 100) : 0 };
  }, [bookProgress, subject, subjDef]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-white">Book Tracker</h1>
          <p className="text-sm text-white/55">
            {subjDef.name} · {subjectSummary.done}/{subjectSummary.total} chapter exercises completed ({subjectSummary.pct}%)
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-white/40 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter chapters..."
            aria-label="Filter chapters"
            className="w-full min-h-[42px] pl-10 pr-3 rounded-xl bg-[#0F111A] border border-white/10 text-sm text-white placeholder:text-white/35 outline-none focus:border-white/30"
          />
        </div>
      </div>

      {/* Subject Segmented Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl bg-[#0F111A] border border-white/10 w-fit max-w-full overflow-x-auto">
        {SUBJECT_LIST.map((s) => {
          const active = s.key === subject;
          return (
            <button
              key={s.key}
              type="button"
              onClick={() => setSubject(s.key)}
              className={`px-4 py-2 min-h-[40px] rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                active ? 'text-[#08090F]' : 'text-white/60 hover:text-white'
              }`}
              style={active ? { backgroundColor: s.color } : undefined}
            >
              {s.name}
            </button>
          );
        })}
      </div>

      {/* Expandable Book Accordions */}
      <div className="space-y-3">
        {subjDef.books.map((book) => {
          const bookId = `${subject}_${book}`;
          const isOpen = Boolean(openBooks[bookId]) || Boolean(query);
          let done = 0;
          subjDef.chapters.forEach((_, ci) => {
            if (bookProgress[getBookChapterKey(subject, book, ci)]) done++;
          });
          const total = subjDef.chapters.length;
          const pct = total > 0 ? Math.round((done / total) * 100) : 0;

          const filteredChapters = subjDef.chapters
            .map((ch, ci) => ({ ch, ci }))
            .filter(({ ch }) => !query || ch.toLowerCase().includes(query));

          return (
            <div key={bookId} className="arena-surface rounded-2xl overflow-hidden">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => toggleOpen(bookId)}
                className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-white/[0.02] transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3.5 min-w-0 flex-1">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: `rgba(${activeTheme.rgb}, 0.14)`,
                      color: activeTheme.accent,
                    }}
                  >
                    <BookOpen className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-display text-sm font-bold text-white">{book}</div>
                    <div className="text-xs text-white/50 font-mono-num mt-0.5">
                      {done}/{total} chapters · {pct}%
                    </div>
                    <div className="mt-2 h-1.5 w-full max-w-[200px] rounded-full bg-white/8 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{ width: `${pct}%`, backgroundColor: activeTheme.accent }}
                      />
                    </div>
                  </div>
                </div>
                <ChevronDown
                  className={`w-4 h-4 text-white/45 shrink-0 transition-transform duration-200 ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {isOpen && (
                <div className="border-t border-white/8 divide-y divide-white/[0.04]">
                  {filteredChapters.length === 0 ? (
                    <div className="px-5 py-6 text-xs text-white/45 text-center">
                      No chapters matching “{search}”
                    </div>
                  ) : (
                    filteredChapters.map(({ ch, ci }) => {
                      const key = getBookChapterKey(subject, book, ci);
                      const isDone = Boolean(bookProgress[key]);
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => onToggleBookChapter(subject, book, ci)}
                          className="w-full px-5 py-3 min-h-[44px] flex items-center gap-3.5 text-left hover:bg-white/[0.025] transition-colors cursor-pointer"
                        >
                          <span
                            className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                              isDone ? 'border-transparent text-[#08090F]' : 'border-white/25'
                            }`}
                            style={isDone ? { backgroundColor: activeTheme.accent } : undefined}
                          >
                            {isDone && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                          </span>
                          <span
                            className={`text-sm ${
                              isDone ? 'text-white/40 line-through' : 'text-white/90'
                            }`}
                          >
                            {ch}
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
