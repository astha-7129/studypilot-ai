import { useState } from 'react';
import { CheckCircle2, Play, Search, SkipForward, Star } from 'lucide-react';
import { SessionLog, Subject } from '../types';

interface SessionHistoryViewProps {
  history: SessionLog[];
  subjects: Subject[];
  onStartQuickFocus: (subjectId: string, title: string, durationMinutes: number) => void;
}

export function SessionHistoryView({
  history,
  subjects,
  onStartQuickFocus,
}: SessionHistoryViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'completed' | 'skipped'>('all');
  const [subjectFilter, setSubjectFilter] = useState<string>('all');

  const filtered = history.filter((item) => {
    if (statusFilter !== 'all' && item.status !== statusFilter) return false;
    if (subjectFilter !== 'all' && item.subjectId !== subjectFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        item.topicTitle.toLowerCase().includes(q) ||
        item.subjectName.toLowerCase().includes(q) ||
        item.notes.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const totalCompleted = history.filter((h) => h.status === 'completed').length;
  const totalMins = history
    .filter((h) => h.status === 'completed')
    .reduce((acc, h) => acc + h.actualMinutes, 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="sp-card flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6">
        <div>
          <h1 className="font-editorial text-2xl font-semibold text-[#2A1219] dark:text-[#FBF5EE]">
            Session History & Focus Log
          </h1>
          <p className="mt-1 text-sm text-[#664851] dark:text-[#C4AAB2]">
            <span className="font-mono-tabular text-[#7C1D35] dark:text-[#E06B88] font-semibold">
              {totalCompleted}
            </span>{' '}
            completed sessions ·{' '}
            <span className="font-mono-tabular text-[#7C1D35] dark:text-[#E06B88] font-semibold">
              {(totalMins / 60).toFixed(1)}h
            </span>{' '}
            logged deep work.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            const sub = subjects[0];
            onStartQuickFocus(
              sub?.id || 'sub-phy',
              sub?.topics.find((t) => !t.completed)?.title || 'Focused Practice Session',
              45
            );
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-[#7C1D35] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#641529] dark:bg-[#E06B88] dark:text-[#160D11] dark:hover:bg-[#EA849D] transition-colors cursor-pointer whitespace-nowrap shrink-0 shadow-xs"
        >
          <Play className="h-4 w-4 fill-current" />
          <span>Launch Focus Timer</span>
        </button>
      </div>

      {/* Filters */}
      <div className="sp-card flex flex-col md:flex-row md:items-center justify-between gap-4 p-4">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#664851]/65 dark:text-[#C4AAB2]/65" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search topics, subjects, or session notes..."
            className="w-full rounded-xl border border-[#E6D4CB] bg-[#FAF5EE] pl-10 pr-4 py-2 text-sm text-[#2A1219] placeholder:text-[#664851]/45 focus:border-[#7C1D35] focus:outline-none dark:border-[#3E262F] dark:bg-[#160D11] dark:text-[#FBF5EE] dark:placeholder:text-[#C4AAB2]/45 dark:focus:border-[#E06B88]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex rounded-xl border border-[#E6D4CB] bg-[#FAF5EE] p-1 dark:border-[#3E262F] dark:bg-[#160D11]">
            {(['all', 'completed', 'skipped'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition-colors cursor-pointer ${
                  statusFilter === status
                    ? 'bg-[#7C1D35] text-white font-semibold dark:bg-[#E06B88] dark:text-[#160D11]'
                    : 'text-[#664851] hover:text-[#2A1219] dark:text-[#C4AAB2] dark:hover:text-[#FBF5EE]'
                }`}
              >
                {status}
              </button>
            ))}
          </div>

          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="rounded-xl border border-[#E6D4CB] bg-[#FAF5EE] px-3 py-2 text-xs text-[#2A1219] focus:border-[#7C1D35] focus:outline-none dark:border-[#3E262F] dark:bg-[#160D11] dark:text-[#FBF5EE] dark:focus:border-[#E06B88]"
          >
            <option value="all">All Subjects</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.code} · {s.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* History Table */}
      <div className="sp-card overflow-hidden">
        {filtered.length === 0 ? (
          <p className="py-12 text-center text-sm text-[#664851] dark:text-[#C4AAB2]">
            No study sessions match your current filter.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E6D4CB] bg-[#FAF5EE] text-[11px] font-semibold text-[#664851] dark:border-[#3E262F] dark:bg-[#160D11] dark:text-[#C4AAB2]">
                  <th className="py-3.5 px-5">Date & Time</th>
                  <th className="py-3.5 px-5">Subject & Topic</th>
                  <th className="py-3.5 px-5">Planned vs Actual</th>
                  <th className="py-3.5 px-5">Focus</th>
                  <th className="py-3.5 px-5">Status</th>
                  <th className="py-3.5 px-5 text-right">XP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6D4CB] dark:divide-[#3E262F] text-sm">
                {filtered.map((row) => (
                  <tr
                    key={row.id}
                    className="hover:bg-[#FAF5EE]/75 dark:hover:bg-[#2B1B22]/60 transition-colors"
                  >
                    <td className="py-4 px-5 whitespace-nowrap font-mono-tabular text-xs text-[#664851] dark:text-[#C4AAB2]">
                      {row.timestampLabel}
                    </td>
                    <td className="py-4 px-5 min-w-[240px]">
                      <p className="font-medium text-[#2A1219] dark:text-[#FBF5EE]">
                        {row.topicTitle}
                      </p>
                      <p className="text-xs text-[#664851] dark:text-[#C4AAB2]">
                        {row.subjectName}
                      </p>
                      {row.notes && (
                        <p className="mt-1 text-xs text-[#664851]/80 dark:text-[#C4AAB2]/75 line-clamp-1">
                          {row.notes}
                        </p>
                      )}
                    </td>
                    <td className="py-4 px-5 whitespace-nowrap font-mono-tabular text-xs text-[#2A1219] dark:text-[#FBF5EE]">
                      {row.plannedMinutes}m /{' '}
                      <span className="font-semibold text-[#7C1D35] dark:text-[#E06B88]">
                        {row.actualMinutes}m
                      </span>
                    </td>
                    <td className="py-4 px-5 whitespace-nowrap">
                      <div className="inline-flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((i) => (
                          <Star
                            key={i}
                            className={`h-3.5 w-3.5 ${
                              i <= row.focusRating
                                ? 'fill-[#D97706] text-[#D97706] dark:fill-[#F59E0B] dark:text-[#F59E0B]'
                                : 'text-[#E6D4CB] dark:text-[#3E262F]'
                            }`}
                          />
                        ))}
                      </div>
                    </td>
                    <td className="py-4 px-5 whitespace-nowrap">
                      {row.status === 'completed' ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#C8E6D3] bg-[#EBF5EE] px-2.5 py-0.5 text-xs font-medium text-[#2F6B4B] dark:border-[#4ADE80]/30 dark:bg-[#4ADE80]/15 dark:text-[#4ADE80]">
                          <CheckCircle2 className="h-3 w-3" />
                          Completed
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#FDE68A] bg-[#FEF3C7] px-2.5 py-0.5 text-xs font-medium text-[#B45309] dark:border-[#F59E0B]/35 dark:bg-[#F59E0B]/15 dark:text-[#FBBF24]">
                          <SkipForward className="h-3 w-3" />
                          Skipped
                        </span>
                      )}
                    </td>
                    <td className="py-4 px-5 text-right whitespace-nowrap font-mono-tabular text-xs font-semibold text-[#2F6B4B] dark:text-[#4ADE80]">
                      +{row.xpEarned} XP
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
