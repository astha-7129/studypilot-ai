import { useState, useRef, useEffect } from 'react';
import {
  Activity,
  AlertTriangle,
  Bell,
  Calendar,
  Loader2,
  Menu,
  Moon,
  Plus,
  RefreshCw,
  Search,
  Sun,
} from 'lucide-react';
import { NavPage, Subject } from '../types';
import { daysUntil } from '../data/seedData';
import { formatHeaderDate } from '../utils/planner';
import { getSubjectColorTokens } from '../utils/subjectTheme';

interface HeaderProps {
  activePage: NavPage;
  subjects: Subject[];
  readinessScore: number;
  replanning: boolean;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenMobileMenu: () => void;
  onOpenAddTask: () => void;
  onReplanMissedDay: () => void;
  onOpenCommandPalette: () => void;
  onNavigate: (page: NavPage) => void;
}

const PAGE_TITLES: Record<NavPage, string> = {
  dashboard: 'Dashboard',
  subjects: 'Subjects & Exams',
  'weekly-plan': 'Weekly Plan',
  availability: 'Availability & Preferences',
  history: 'Session History',
  analytics: 'Progress & Analytics',
};

export function Header({
  activePage,
  subjects,
  readinessScore,
  replanning,
  theme,
  onToggleTheme,
  onOpenMobileMenu,
  onOpenAddTask,
  onReplanMissedDay,
  onOpenCommandPalette,
  onNavigate,
}: HeaderProps) {
  const [notifOpen, setNotifOpen] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const upcomingAlerts = [...subjects]
    .map((s) => ({ subject: s, days: daysUntil(s.examDate) }))
    .filter((item) => item.days >= 0 && item.days <= 14)
    .sort((a, b) => a.days - b.days);

  const urgentCount = upcomingAlerts.filter((a) => a.days <= 5).length;

  const formattedTime = now.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <header className="sticky top-0 z-30 border-b border-[#7C1D35]/12 bg-[#FAF5EE]/85 backdrop-blur-md dark:border-[#F3DDE2]/12 dark:bg-[#160D11]/85">
      <div className="flex items-center justify-between gap-3 px-4 sm:px-6 lg:px-8 py-3">
        {/* Left: Title, Date/Time Context & Live Exam Readiness Pulse */}
        <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="lg:hidden inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#7C1D35]/12 bg-[#FFFDF9] text-[#664851] hover:text-[#2A1219] shadow-xs dark:border-[#F3DDE2]/12 dark:bg-[#211419] dark:text-[#C4AAB2] dark:hover:text-[#FBF5EE] sp-btn-press cursor-pointer"
          >
            <Menu className="h-4 w-4" />
          </button>

          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <h2 className="text-sm sm:text-base font-semibold text-[#2A1219] dark:text-[#FBF5EE] truncate whitespace-nowrap">
              {PAGE_TITLES[activePage]}
            </h2>

            <span className="hidden md:inline-block text-[#D5BEC2] dark:text-[#3E262F]">/</span>

            <div className="hidden md:flex items-center gap-1.5 text-xs text-[#664851] dark:text-[#C4AAB2] whitespace-nowrap shrink-0">
              <Calendar className="h-3.5 w-3.5 text-[#7C1D35] dark:text-[#E06B88]" />
              <span className="font-mono-tabular">
                {formatHeaderDate(now)} · {formattedTime}
              </span>
            </div>

            {/* Live Exam Readiness Pulse Pill */}
            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              title="View detailed exam readiness analytics"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-emerald-600/20 bg-emerald-50/90 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 hover:border-emerald-600/40 dark:border-emerald-400/25 dark:bg-emerald-500/12 dark:text-emerald-300 dark:hover:border-emerald-400/45 transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-60" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-600 dark:bg-emerald-400" />
              </span>
              <Activity className="h-3 w-3 text-emerald-700 dark:text-emerald-300" />
              <span>Readiness Pulse</span>
              <span className="font-mono-tabular font-bold">{readinessScore}%</span>
            </button>
          </div>
        </div>

        {/* Right: Quick Search, Theme Switcher, Notifications, AI Replan, + Quick Task */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenCommandPalette}
            aria-label="Open command palette"
            className="hidden xl:inline-flex items-center gap-2.5 rounded-xl border border-[#7C1D35]/12 bg-[#FFFDF9] px-3 py-2 text-xs text-[#664851] shadow-xs hover:border-[#7C1D35]/45 hover:text-[#2A1219] dark:border-[#F3DDE2]/12 dark:bg-[#211419] dark:text-[#C4AAB2] dark:hover:border-[#E06B88]/45 dark:hover:text-[#FBF5EE] sp-btn-press cursor-pointer whitespace-nowrap shrink-0"
          >
            <Search className="h-3.5 w-3.5 text-[#7C1D35] dark:text-[#E06B88]" />
            <span>Quick jump...</span>
            <kbd className="rounded border border-[#7C1D35]/12 bg-[#FAF5EE] px-1.5 py-0.5 text-[10px] font-mono-tabular text-[#664851] dark:border-[#F3DDE2]/12 dark:bg-[#160D11] dark:text-[#C4AAB2]">
              ⌘K
            </kbd>
          </button>

          {/* Theme Switcher */}
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'light' ? 'Switch to Bordeaux Dark Mode' : 'Switch to Burgundy Cream Light Mode'}
            title={theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#7C1D35]/12 bg-[#FFFDF9] text-[#664851] shadow-xs hover:border-[#7C1D35]/45 hover:text-[#7C1D35] dark:border-[#F3DDE2]/12 dark:bg-[#211419] dark:text-[#C4AAB2] dark:hover:border-[#E06B88]/45 dark:hover:text-[#F59E0B] sp-btn-press cursor-pointer shrink-0"
          >
            {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>

          {/* Notification Bell */}
          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setNotifOpen((prev) => !prev)}
              aria-label="Exam deadline notifications"
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#7C1D35]/12 bg-[#FFFDF9] text-[#664851] shadow-xs hover:border-[#7C1D35]/45 hover:text-[#2A1219] dark:border-[#F3DDE2]/12 dark:bg-[#211419] dark:text-[#C4AAB2] dark:hover:border-[#E06B88]/45 dark:hover:text-[#FBF5EE] sp-btn-press cursor-pointer shrink-0"
            >
              <Bell className="h-4 w-4" />
              {urgentCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#7C1D35] px-1 text-[10px] font-bold text-white font-mono-tabular dark:bg-[#E06B88] dark:text-[#160D11]">
                  {urgentCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 sp-card p-4 shadow-2xl">
                <div className="flex items-center justify-between pb-3 border-b border-[#7C1D35]/12 dark:border-[#F3DDE2]/12">
                  <span className="text-xs font-semibold text-[#2A1219] dark:text-[#FBF5EE]">
                    Deadline Alerts
                  </span>
                  <span className="text-[11px] text-[#664851] dark:text-[#C4AAB2] font-mono-tabular">
                    {upcomingAlerts.length} upcoming
                  </span>
                </div>
                <div className="mt-3 space-y-2.5 max-h-64 overflow-y-auto">
                  {upcomingAlerts.length === 0 ? (
                    <p className="py-4 text-center text-xs text-[#664851] dark:text-[#C4AAB2]">
                      No exams in the next 14 days.
                    </p>
                  ) : (
                    upcomingAlerts.map(({ subject, days }, idx) => {
                      const remaining = subject.topics.filter((t) => !t.completed).length;
                      const colors = getSubjectColorTokens(subject, idx);
                      return (
                        <button
                          key={subject.id}
                          type="button"
                          onClick={() => {
                            setNotifOpen(false);
                            onNavigate('subjects');
                          }}
                          className="relative w-full text-left overflow-hidden rounded-xl border border-[#7C1D35]/12 bg-[#FAF5EE] pl-4 pr-3 py-2.5 hover:border-[#7C1D35]/45 dark:border-[#F3DDE2]/12 dark:bg-[#160D11] dark:hover:border-[#E06B88]/45 transition-colors cursor-pointer"
                        >
                          <span className={`absolute left-0 top-0 bottom-0 w-1 ${colors.stripeBg}`} />
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-[#2A1219] dark:text-[#FBF5EE] truncate">
                              {subject.examTitle}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${
                                days <= 4
                                  ? 'bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/35'
                                  : 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30'
                              }`}
                            >
                              {days <= 4 && <AlertTriangle className="h-3 w-3" />}
                              {days === 0 ? 'Today' : `In ${days}d`}
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] text-[#664851] dark:text-[#C4AAB2]">
                            {subject.name} · {remaining} topics left
                          </p>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Quick Action: AI Replan */}
          <button
            type="button"
            disabled={replanning}
            onClick={onReplanMissedDay}
            className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-[#E8C2CC] bg-[#FBEFF2] px-3 py-2 text-xs font-semibold text-[#7C1D35] hover:bg-[#F6DCE3] dark:border-[#E06B88]/35 dark:bg-[#E06B88]/15 dark:text-[#F299AF] dark:hover:bg-[#E06B88]/25 disabled:opacity-60 sp-btn-press whitespace-nowrap shrink-0 cursor-pointer"
          >
            {replanning ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" />
            )}
            <span>{replanning ? 'Replanning...' : 'AI Replan'}</span>
          </button>

          {/* Primary Quick Action: + Quick Task */}
          <button
            type="button"
            onClick={onOpenAddTask}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#7C1D35] to-[#9E2A47] px-3.5 py-2 text-xs sm:text-sm font-semibold text-white hover:from-[#641529] hover:to-[#7C1D35] dark:from-[#E06B88] dark:to-[#EA849D] dark:text-[#160D11] dark:hover:from-[#EA849D] dark:hover:to-[#F299AF] shadow-xs sp-btn-press whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Quick Task</span>
          </button>
        </div>
      </div>
    </header>
  );
}
