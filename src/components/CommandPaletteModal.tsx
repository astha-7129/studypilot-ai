import { useEffect, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  CalendarDays,
  History,
  LayoutDashboard,
  Play,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { NavPage, Subject } from '../types';

interface CommandPaletteModalProps {
  open: boolean;
  subjects: Subject[];
  onClose: () => void;
  onNavigate: (page: NavPage) => void;
  onStartFocus: (params: {
    subjectId: string;
    topicId?: string;
    title: string;
    durationMinutes: number;
  }) => void;
  onReplanMissedDay: () => void;
  onOpenAddTask: () => void;
}

const PAGE_ACTIONS: Array<{ id: NavPage; label: string; hint: string; icon: typeof LayoutDashboard }> = [
  { id: 'dashboard', label: 'Go to Dashboard', hint: 'Overview & AI Suggestion', icon: LayoutDashboard },
  { id: 'subjects', label: 'Go to Subjects & Exams', hint: 'Syllabus & Parser', icon: BookOpen },
  { id: 'weekly-plan', label: 'Go to Weekly Plan', hint: 'Schedule & Replan', icon: CalendarDays },
  { id: 'availability', label: 'Go to Availability', hint: 'Peak Energy & Hours', icon: SlidersHorizontal },
  { id: 'history', label: 'Go to Session History', hint: 'Focus Logs & Notes', icon: History },
  { id: 'analytics', label: 'Go to Progress & Analytics', hint: 'Charts & Readiness', icon: BarChart3 },
];

export function CommandPaletteModal({
  open,
  subjects,
  onClose,
  onNavigate,
  onStartFocus,
  onReplanMissedDay,
  onOpenAddTask,
}: CommandPaletteModalProps) {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (open) setQuery('');
  }, [open]);

  if (!open) return null;

  const q = query.trim().toLowerCase();

  const matchingPages = PAGE_ACTIONS.filter(
    (p) => !q || p.label.toLowerCase().includes(q) || p.hint.toLowerCase().includes(q)
  );

  const pendingTopics = subjects.flatMap((sub) =>
    sub.topics
      .filter((t) => !t.completed)
      .map((t) => ({ subject: sub, topic: t }))
  );

  const matchingTopics = pendingTopics
    .filter(
      ({ subject, topic }) =>
        !q ||
        topic.title.toLowerCase().includes(q) ||
        subject.name.toLowerCase().includes(q) ||
        subject.code.toLowerCase().includes(q)
    )
    .slice(0, 5);

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-[#2A1219]/45 dark:bg-black/75 pt-20 px-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl border border-[#E6D4CB] bg-[#FFFDF9] shadow-2xl overflow-hidden dark:border-[#3E262F] dark:bg-[#211419]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-[#E6D4CB] px-4 py-3.5 dark:border-[#3E262F]">
          <Search className="h-4 w-4 text-[#7C1D35] dark:text-[#E06B88] shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to view, start focus on a topic, or run an action..."
            className="flex-1 bg-transparent text-sm text-[#2A1219] placeholder:text-[#664851]/60 focus:outline-none dark:text-[#FBF5EE] dark:placeholder:text-[#C4AAB2]/50"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command menu"
            className="rounded-lg border border-[#E6D4CB] bg-[#FAF5EE] px-2 py-1 text-[11px] font-mono-tabular text-[#664851] hover:text-[#2A1219] dark:border-[#3E262F] dark:bg-[#160D11] dark:text-[#C4AAB2] dark:hover:text-[#FBF5EE] cursor-pointer"
          >
            ESC
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto p-3 space-y-4">
          {(!q || 'replan add task focus'.includes(q)) && (
            <div>
              <p className="px-2.5 pb-1.5 text-[11px] font-medium text-[#664851] dark:text-[#C4AAB2]">
                Quick Actions
              </p>
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenAddTask();
                  }}
                  className="w-full flex items-center justify-between rounded-xl px-3 py-2 text-left text-sm text-[#2A1219] hover:bg-[#FAF5EE] dark:text-[#FBF5EE] dark:hover:bg-[#160D11] transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2.5">
                    <Sparkles className="h-4 w-4 text-[#7C1D35] dark:text-[#E06B88]" />
                    <span>Schedule New Study Task</span>
                  </span>
                  <span className="text-[11px] font-mono-tabular text-[#664851] dark:text-[#C4AAB2]">
                    Action
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onReplanMissedDay();
                  }}
                  className="w-full flex items-center justify-between rounded-xl px-3 py-2 text-left text-sm text-[#2A1219] hover:bg-[#FAF5EE] dark:text-[#FBF5EE] dark:hover:bg-[#160D11] transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2.5">
                    <RefreshCw className="h-4 w-4 text-[#7C1D35] dark:text-[#E06B88]" />
                    <span>Missed a Day · Auto-Replan Remaining Week</span>
                  </span>
                  <span className="text-[11px] font-mono-tabular text-[#664851] dark:text-[#C4AAB2]">
                    Smart Replan
                  </span>
                </button>
              </div>
            </div>
          )}

          {matchingTopics.length > 0 && (
            <div>
              <p className="px-2.5 pb-1.5 text-[11px] font-medium text-[#664851] dark:text-[#C4AAB2]">
                Start Focus Session
              </p>
              <div className="space-y-1">
                {matchingTopics.map(({ subject, topic }) => (
                  <button
                    key={topic.id}
                    type="button"
                    onClick={() => {
                      onClose();
                      onStartFocus({
                        subjectId: subject.id,
                        topicId: topic.id,
                        title: topic.title,
                        durationMinutes: topic.estimatedMinutes,
                      });
                    }}
                    className="w-full flex items-center justify-between gap-3 rounded-xl px-3 py-2 text-left hover:bg-[#FAF5EE] dark:hover:bg-[#160D11] transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Play className="h-3.5 w-3.5 text-[#7C1D35] dark:text-[#E06B88] shrink-0 fill-current" />
                      <div className="min-w-0">
                        <p className="text-sm text-[#2A1219] dark:text-[#FBF5EE] truncate">
                          {topic.title}
                        </p>
                        <p className="text-[11px] text-[#664851] dark:text-[#C4AAB2] truncate">
                          {subject.code} · {subject.name}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono-tabular text-xs font-medium text-[#7C1D35] dark:text-[#E06B88] shrink-0">
                      {topic.estimatedMinutes}m
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {matchingPages.length > 0 && (
            <div>
              <p className="px-2.5 pb-1.5 text-[11px] font-medium text-[#664851] dark:text-[#C4AAB2]">
                Navigation
              </p>
              <div className="space-y-1">
                {matchingPages.map((p) => {
                  const Icon = p.icon;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        onClose();
                        onNavigate(p.id);
                      }}
                      className="w-full flex items-center justify-between rounded-xl px-3 py-2 text-left hover:bg-[#FAF5EE] dark:hover:bg-[#160D11] transition-colors cursor-pointer"
                    >
                      <span className="flex items-center gap-2.5 text-sm text-[#2A1219] dark:text-[#FBF5EE]">
                        <Icon className="h-4 w-4 text-[#664851] dark:text-[#C4AAB2]" />
                        <span>{p.label}</span>
                      </span>
                      <span className="text-[11px] text-[#664851]/80 dark:text-[#C4AAB2]/80">
                        {p.hint}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {matchingPages.length === 0 && matchingTopics.length === 0 && (
            <div className="py-8 text-center text-xs text-[#664851] dark:text-[#C4AAB2] flex flex-col items-center gap-2">
              <X className="h-4 w-4 text-[#664851]/60 dark:text-[#C4AAB2]/60" />
              <span>No matching views or topics for “{query}”.</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
