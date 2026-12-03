import { useEffect, useState } from 'react';
import { BookOpen, Lock, LogIn, Search } from 'lucide-react';
import type { LearningRecord, UserAccount } from '../types.ts';

interface RecordsViewProps {
  mode: 'records' | 'teacher';
  user: UserAccount | null;
  refreshKey: number;
  onOpenLogin: () => void;
  onStartWriting: () => void;
}

function formatDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

export function RecordsView({
  mode,
  user,
  refreshKey,
  onOpenLogin,
  onStartWriting,
}: RecordsViewProps) {
  const [records, setRecords] = useState<LearningRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [topicFilter, setTopicFilter] = useState('all');

  useEffect(() => {
    if (!user) {
      setRecords([]);
      return;
    }
    if (mode === 'teacher' && !user.isTeacher) {
      setRecords([]);
      return;
    }

    let cancelled = false;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const res = await fetch(`/api/records?email=${encodeURIComponent(user!.email)}`);
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Could not load records.');
        }
        if (!cancelled) {
          setRecords(Array.isArray(data.records) ? data.records : []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load learning records.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [user, mode, refreshKey]);

  if (!user) {
    return (
      <main className="max-w-[720px] mx-auto px-4 sm:px-6 py-14">
        <div className="bg-[#F7F2EB] border border-[#D8CCBD] rounded-2xl p-8 text-center space-y-4">
          <BookOpen className="w-7 h-7 text-[#1D5B79] mx-auto" aria-hidden="true" />
          <h1 className="text-xl font-bold text-[#2B211A]">My Records</h1>
          <button
            type="button"
            onClick={onOpenLogin}
            className="min-h-[44px] inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-[#FAF6F0] bg-[#1D5B79] hover:bg-[#16475F] rounded-xl transition-colors"
          >
            <LogIn className="w-4 h-4" aria-hidden="true" />
            <span>Log in with Google</span>
          </button>
        </div>
      </main>
    );
  }

  if (mode === 'teacher' && !user.isTeacher) {
    return (
      <main className="max-w-[720px] mx-auto px-4 sm:px-6 py-14">
        <div className="bg-[#F7F2EB] border border-[#D8CCBD] rounded-2xl p-8 text-center space-y-2">
          <Lock className="w-6 h-6 text-[#7A6A5E] mx-auto" aria-hidden="true" />
          <h1 className="text-lg font-bold text-[#2B211A]">Teacher access only</h1>
        </div>
      </main>
    );
  }

  const topicsAvailable = Array.from(new Set(records.map((r) => r.topicTitle)));

  const filteredRecords = records.filter((rec) => {
    const matchesTopic = topicFilter === 'all' || rec.topicTitle === topicFilter;
    const q = searchTerm.trim().toLowerCase();
    const matchesSearch =
      !q ||
      rec.studentName.toLowerCase().includes(q) ||
      rec.topicTitle.toLowerCase().includes(q) ||
      rec.finalText.toLowerCase().includes(q);
    return matchesTopic && matchesSearch;
  });

  return (
    <main className="max-w-[1200px] mx-auto px-4 sm:px-6 py-7 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
        <h1 className="text-2xl font-bold text-[#2B211A]">
          {mode === 'teacher' ? 'Teacher View · Read-Only' : 'My Records'}
        </h1>
        <div className="text-sm text-[#5C4D42] font-mono tabular-nums">
          {filteredRecords.length} record{filteredRecords.length === 1 ? '' : 's'}
        </div>
      </div>

      {records.length > 0 && (
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-[#E4D9CB] rounded-xl overflow-x-auto">
            <button
              type="button"
              onClick={() => setTopicFilter('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap transition-colors ${
                topicFilter === 'all'
                  ? 'bg-[#FAF6F0] text-[#2B211A] shadow-sm'
                  : 'text-[#5C4D42] hover:text-[#2B211A]'
              }`}
            >
              All
            </button>
            {topicsAvailable.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTopicFilter(t)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap transition-colors ${
                  topicFilter === t
                    ? 'bg-[#FAF6F0] text-[#2B211A] shadow-sm'
                    : 'text-[#5C4D42] hover:text-[#2B211A]'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="relative sm:w-64">
            <Search
              className="w-4 h-4 text-[#7A6A5E] absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={mode === 'teacher' ? 'Search student or topic...' : 'Search...'}
              className="w-full pl-9 pr-3 py-2 text-sm bg-[#F7F2EB] text-[#2B211A] border border-[#D8CCBD] rounded-xl focus:outline-none focus:border-[#1D5B79]"
            />
          </div>
        </div>
      )}

      {error && (
        <p className="text-sm text-red-800 bg-red-50 border border-red-200 rounded-xl p-4">
          {error}
        </p>
      )}

      {loading ? (
        <div className="bg-[#F7F2EB] border border-[#D8CCBD] rounded-2xl p-8 text-center text-sm text-[#6B5B4E]">
          Loading...
        </div>
      ) : filteredRecords.length === 0 ? (
        <div className="bg-[#F7F2EB] border border-[#D8CCBD] rounded-2xl p-8 text-center space-y-3">
          <p className="text-base font-semibold text-[#2B211A]">No records yet</p>
          {mode === 'records' && (
            <button
              type="button"
              onClick={onStartWriting}
              className="min-h-[44px] px-6 py-2.5 text-sm font-semibold text-[#FAF6F0] bg-[#1D5B79] hover:bg-[#16475F] rounded-xl transition-colors"
            >
              Start Writing
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredRecords.map((rec) => (
            <article
              key={rec.id}
              className="bg-[#F7F2EB] border border-[#D8CCBD] rounded-2xl p-5 space-y-4"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2.5 border-b border-[#E5DACD]">
                <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                  {mode === 'teacher' && (
                    <>
                      <h2 className="text-base font-bold text-[#2B211A]">{rec.studentName}</h2>
                      <span className="text-[#C7B8A6]" aria-hidden="true">·</span>
                    </>
                  )}
                  <span className="text-base font-semibold text-[#2B211A]">{rec.topicTitle}</span>
                  <span className="text-[#C7B8A6]" aria-hidden="true">·</span>
                  <span className="text-xs sm:text-sm text-[#5C4D42] font-mono tabular-nums">
                    Lv.{rec.level}
                  </span>
                  <span className="text-[#C7B8A6]" aria-hidden="true">·</span>
                  <span className="text-xs sm:text-sm text-[#5C4D42] font-mono tabular-nums">
                    {rec.hintsUsed} hint{rec.hintsUsed === 1 ? '' : 's'}
                  </span>
                </div>

                <time className="text-xs text-[#6B5B4E] font-mono tabular-nums">
                  {formatDate(rec.date)}
                </time>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-[#EFE7DC] border border-[#DFD3C3] rounded-xl p-4 space-y-1">
                  <p className="text-xs font-semibold text-[#6B5B4E]">First Draft</p>
                  <p className="text-sm leading-relaxed text-[#4A3B30] whitespace-pre-wrap">
                    {rec.firstDraft}
                  </p>
                </div>

                <div className="bg-[#FAF6F0] border border-[#2F6F4E]/35 rounded-xl p-4 space-y-1">
                  <p className="text-xs font-semibold text-[#245A3E]">Final Text</p>
                  <p className="text-sm leading-relaxed text-[#2B211A] whitespace-pre-wrap">
                    {rec.finalText}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm">
                <div>
                  <span className="font-semibold text-[#3D3027]">Changed: </span>
                  <span className="text-[#5C4D42]">{rec.studentNote}</span>
                </div>
                <div>
                  <span className="font-semibold text-[#3D3027]">AI help: </span>
                  <span className="text-[#5C4D42]">{rec.aiHelpSummary}</span>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
