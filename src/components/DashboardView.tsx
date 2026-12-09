import {
  AlertTriangle,
  ArrowRight,
  BookOpenCheck,
  CalendarClock,
  Check,
  Clock,
  Coffee,
  Flame,
  Leaf,
  Play,
  Sparkles,
  Target,
  TrendingUp,
  Trophy,
  Zap,
} from 'lucide-react';
import { motion } from 'motion/react';
import { NavPage, SessionLog, StudyBlock, Subject, UserProfile } from '../types';
import { daysUntil, getTodayDayIndex } from '../data/seedData';
import { getGreetingPhrase, getNextBestAction, getScholarInfo } from '../utils/planner';
import { getBlockPriorityScore, sortBlocksChronologically } from '../utils/aiPlanner';
import {
  computeExamReadiness,
  getDifficultyBadgeClasses,
  getNormalizedPriorityHundred,
  getSubjectColorTokens,
} from '../utils/subjectTheme';

interface DashboardViewProps {
  user: UserProfile;
  subjects: Subject[];
  schedule: StudyBlock[];
  history: SessionLog[];
  onToggleBlockComplete: (blockId: string) => void;
  onStartFocus: (params: {
    subjectId: string;
    topicId?: string;
    blockId?: string;
    title: string;
    durationMinutes: number;
  }) => void;
  onExplainTopic: (
    subjectName: string,
    topicTitle: string,
    difficulty: string,
    examContext?: string
  ) => void;
  onNavigate: (page: NavPage) => void;
}

export function DashboardView({
  user,
  subjects,
  schedule,
  history,
  onToggleBlockComplete,
  onStartFocus,
  onExplainTopic,
  onNavigate,
}: DashboardViewProps) {
  const todayIdx = getTodayDayIndex();
  const todayAllBlocks = sortBlocksChronologically(
    schedule.filter((b) => b.dayIndex === todayIdx)
  );
  const todayStudyBlocks = todayAllBlocks.filter((b) => b.type !== 'break');
  const completedToday = todayStudyBlocks.filter((b) => b.completed).length;

  const totalWeeklyMins = history
    .filter((h) => h.status === 'completed')
    .reduce((sum, h) => sum + h.actualMinutes, 0);
  const weeklyHoursDisplay = (totalWeeklyMins / 60).toFixed(1);
  const weeklyTargetHours = 14;
  const weeklyHoursPct = Math.min(100, Math.round((totalWeeklyMins / (weeklyTargetHours * 60)) * 100));

  const highPriorityPending = schedule.filter((b) => {
    if (b.type === 'break' || b.completed) return false;
    return getBlockPriorityScore(b, subjects) >= 10;
  }).length;

  const nextBest = getNextBestAction(subjects, schedule, todayIdx);
  const scholar = getScholarInfo(user.xp);
  const subjectMap = new Map(subjects.map((s) => [s.id, s]));
  const subjectIndexMap = new Map(subjects.map((s, idx) => [s.id, idx]));

  const sortedDeadlines = [...subjects]
    .map((s) => ({ subject: s, days: daysUntil(s.examDate) }))
    .sort((a, b) => a.days - b.days);

  const nearestExam = sortedDeadlines[0];
  const readinessScore = computeExamReadiness(subjects, schedule, history);

  // Circular Gauge Geometry
  const gaugeSize = 142;
  const gaugeRadius = 56;
  const gaugeCirc = 2 * Math.PI * gaugeRadius;
  const gaugeOffset = gaugeCirc * (1 - readinessScore / 100);

  const firstName = user.name.split(' ')[0] || user.name;
  const spotlightColors = getSubjectColorTokens(
    nextBest.subject,
    nextBest.subject ? subjectIndexMap.get(nextBest.subject.id) ?? 0 : 0
  );
  const spotlightPriorityHundred = getNormalizedPriorityHundred(nextBest.subject);

  const motivationalInsight = nearestExam
    ? `Lock in 1 ${nearestExam.subject.code} focus sprint today to boost readiness by +6% before your exam in ${Math.max(0, nearestExam.days)} days.`
    : 'Consistent 45-minute deep work sprints with 10-minute recovery breaks keep retention above 88%.';

  return (
    <div className="space-y-6">
      {/* 1. Hero Readiness Banner with Animated Circular Gauge, Nearest Exam Countdown & AI Insight Chip */}
      <section className="sp-card p-6 sm:p-8 relative overflow-hidden bg-gradient-to-br from-[#FFFDF9] via-[#F7EFE5] to-[#F4E2E6] dark:from-[#26171D] dark:via-[#1C1015] dark:to-[#2A161E]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-20 h-72 w-72 rounded-full bg-[#7C1D35]/12 blur-3xl dark:bg-[#E06B88]/16"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-amber-500/10 blur-3xl dark:bg-amber-400/8"
        />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-7">
          <div className="space-y-4 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E8C2CC] bg-[#FFFDF9]/90 px-3 py-1 text-xs font-semibold text-[#7C1D35] shadow-2xs dark:border-[#E06B88]/35 dark:bg-[#160D11]/80 dark:text-[#F299AF]">
                <Sparkles className="h-3.5 w-3.5" />
                <span>
                  {getGreetingPhrase()}, {firstName}
                </span>
              </span>

              {nearestExam && (
                <button
                  type="button"
                  onClick={() => onNavigate('subjects')}
                  className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50/95 px-3 py-1 text-xs font-semibold text-rose-700 hover:border-rose-300 dark:border-rose-500/35 dark:bg-rose-500/15 dark:text-rose-300 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <AlertTriangle className="h-3.5 w-3.5" />
                  <span>
                    {nearestExam.subject.name} in{' '}
                    <span className="font-mono-tabular font-bold">
                      {Math.max(0, nearestExam.days)} days
                    </span>
                  </span>
                </button>
              )}
            </div>

            <h1 className="font-editorial text-3xl sm:text-4xl font-semibold leading-[1.1] tracking-tight text-[#2A1219] dark:text-[#FBF5EE] [text-wrap:balance]">
              Exam Readiness &{' '}
              <span className="text-[#7C1D35] dark:text-[#E06B88] italic font-medium">
                Adaptive Focus Command
              </span>
            </h1>

            {/* Motivational AI Insight Chip */}
            <div className="inline-flex items-start gap-2.5 rounded-2xl border border-[#7C1D35]/12 bg-[#FFFDF9]/85 px-4 py-3 text-xs sm:text-sm text-[#4D2C35] shadow-2xs backdrop-blur-xs dark:border-[#F3DDE2]/12 dark:bg-[#160D11]/75 dark:text-[#DEC9CF]">
              <Zap className="h-4 w-4 shrink-0 text-[#7C1D35] dark:text-[#E06B88] mt-0.5" />
              <p className="leading-relaxed">{motivationalInsight}</p>
            </div>
          </div>

          {/* Animated Circular Exam Readiness Gauge */}
          <div className="flex items-center gap-5 self-start lg:self-center rounded-2xl border border-[#7C1D35]/12 bg-[#FFFDF9]/85 px-5 py-4 backdrop-blur-md shadow-xs dark:border-[#F3DDE2]/12 dark:bg-[#160D11]/80 shrink-0">
            <div className="relative flex items-center justify-center">
              <svg
                width={gaugeSize}
                height={gaugeSize}
                viewBox={`0 0 ${gaugeSize} ${gaugeSize}`}
                className="-rotate-90"
                role="img"
                aria-label={`Exam readiness ${readinessScore} percent`}
              >
                <defs>
                  <linearGradient id="heroReadinessGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#7C1D35" />
                    <stop offset="55%" stopColor="#A83250" />
                    <stop offset="100%" stopColor="#059669" />
                  </linearGradient>
                </defs>
                <circle
                  cx={gaugeSize / 2}
                  cy={gaugeSize / 2}
                  r={gaugeRadius}
                  fill="none"
                  stroke="currentColor"
                  className="text-[#E6D4CB] dark:text-[#3E262F]"
                  strokeWidth="10"
                />
                <motion.circle
                  cx={gaugeSize / 2}
                  cy={gaugeSize / 2}
                  r={gaugeRadius}
                  fill="none"
                  stroke="url(#heroReadinessGrad)"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={gaugeCirc}
                  initial={{ strokeDashoffset: gaugeCirc }}
                  animate={{ strokeDashoffset: gaugeOffset }}
                  transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-mono-tabular text-3xl font-bold text-[#2A1219] dark:text-[#FBF5EE]">
                  {readinessScore}%
                </span>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#664851] dark:text-[#C4AAB2]">
                  Readiness
                </span>
              </div>
            </div>

            <div className="space-y-2 min-w-[130px]">
              <p className="text-xs font-semibold text-[#2A1219] dark:text-[#FBF5EE]">
                {readinessScore >= 75
                  ? 'Exam-Ready Pace'
                  : readinessScore >= 55
                  ? 'Steady Momentum'
                  : 'Boost Needed'}
              </p>
              <p className="text-[11px] text-[#664851] dark:text-[#C4AAB2] leading-snug">
                <span className="font-mono-tabular font-semibold text-[#2A1219] dark:text-[#FBF5EE]">
                  {completedToday}/{todayStudyBlocks.length || 1}
                </span>{' '}
                blocks done today
              </p>
              <button
                type="button"
                onClick={() => onNavigate('analytics')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#7C1D35] dark:text-[#E06B88] hover:underline cursor-pointer"
              >
                <span>Breakdown</span>
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 2. 4-Column KPI Stat Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Card 1: XP & Level */}
        <div className="sp-card sp-card-hover p-5 flex flex-col justify-between gap-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E8C2CC] bg-[#FBEFF2] text-[#7C1D35] dark:border-[#E06B88]/35 dark:bg-[#E06B88]/15 dark:text-[#E06B88]">
                <Trophy className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-medium text-[#664851] dark:text-[#C4AAB2]">XP & Level</p>
                <p className="font-mono-tabular text-2xl font-bold text-[#2A1219] dark:text-[#FBF5EE]">
                  {user.xp} XP
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-0.5 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-300">
              <TrendingUp className="h-3 w-3" />
              Lv.{scholar.level}
            </span>
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] text-[#664851] dark:text-[#C4AAB2]">
              <span>{scholar.title}</span>
              <span className="font-mono-tabular">{scholar.progressPct}% to next</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E6D4CB] dark:bg-[#3E262F]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#7C1D35] to-[#A83250] dark:from-[#E06B88] dark:to-[#F299AF]"
                style={{ width: `${Math.max(8, scholar.progressPct)}%` }}
              />
            </div>
          </div>
        </div>

        {/* Card 2: Study Streak */}
        <div className="sp-card sp-card-hover p-5 flex flex-col justify-between gap-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-200 bg-amber-50 text-amber-600 dark:border-amber-400/30 dark:bg-amber-500/15 dark:text-amber-300">
                <Flame className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-medium text-[#664851] dark:text-[#C4AAB2]">
                  Study Streak
                </p>
                <p className="font-mono-tabular text-2xl font-bold text-[#2A1219] dark:text-[#FBF5EE]">
                  {user.streakDays} Days
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-0.5 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-300">
              +18% vs last week
            </span>
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] text-[#664851] dark:text-[#C4AAB2]">
              <span>Weekly consistency goal</span>
              <span className="font-mono-tabular">{Math.min(7, user.streakDays)}/7 days</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E6D4CB] dark:bg-[#3E262F]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-500 to-orange-500 dark:from-amber-400 dark:to-orange-400"
                style={{ width: `${Math.min(100, Math.round((user.streakDays / 7) * 100))}%` }}
              />
            </div>
          </div>
        </div>

        {/* Card 3: Weekly Hours Completed */}
        <div className="sp-card sp-card-hover p-5 flex flex-col justify-between gap-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-300">
                <Clock className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-medium text-[#664851] dark:text-[#C4AAB2]">
                  Weekly Hours
                </p>
                <p className="font-mono-tabular text-2xl font-bold text-[#2A1219] dark:text-[#FBF5EE]">
                  {weeklyHoursDisplay}h
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-0.5 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-300">
              +1.2h today
            </span>
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] text-[#664851] dark:text-[#C4AAB2]">
              <span>Completed vs {weeklyTargetHours}h target</span>
              <span className="font-mono-tabular">{weeklyHoursPct}%</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E6D4CB] dark:bg-[#3E262F]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-600 to-teal-500 dark:from-emerald-400 dark:to-teal-300"
                style={{ width: `${Math.max(8, weeklyHoursPct)}%` }}
              />
            </div>
          </div>
        </div>

        {/* Card 4: High-Priority Tasks */}
        <div className="sp-card sp-card-hover p-5 flex flex-col justify-between gap-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-400/30 dark:bg-indigo-500/15 dark:text-indigo-300">
                <Target className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-medium text-[#664851] dark:text-[#C4AAB2]">
                  High-Priority Tasks
                </p>
                <p className="font-mono-tabular text-2xl font-bold text-[#2A1219] dark:text-[#FBF5EE]">
                  {highPriorityPending} Left
                </p>
              </div>
            </div>
            <span className="inline-flex items-center rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 dark:border-indigo-400/30 dark:bg-indigo-500/15 dark:text-indigo-300">
              PHY · MAT
            </span>
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] text-[#664851] dark:text-[#C4AAB2]">
              <span>Today’s blocks complete</span>
              <span className="font-mono-tabular">
                {completedToday}/{todayStudyBlocks.length || 1}
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E6D4CB] dark:bg-[#3E262F]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-violet-500 dark:from-indigo-400 dark:to-violet-400"
                style={{
                  width: `${
                    todayStudyBlocks.length > 0
                      ? Math.round((completedToday / todayStudyBlocks.length) * 100)
                      : 0
                  }%`,
                }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* 3. "Up Next: Peak Focus Block" Spotlight Card + Upcoming Deadlines */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 sp-card relative overflow-hidden p-6 sm:p-7 flex flex-col justify-between">
          {/* Subject Color Accent Bar */}
          <span
            aria-hidden="true"
            className={`absolute left-0 top-0 bottom-0 w-1.5 ${spotlightColors.stripeBg}`}
          />

          <div className="pl-2">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E8C2CC] bg-[#FBEFF2] px-3 py-1 text-xs font-semibold text-[#7C1D35] dark:border-[#E06B88]/35 dark:bg-[#E06B88]/15 dark:text-[#F299AF]">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Up Next: Peak Focus Block</span>
                </span>
                <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-mono-tabular font-bold text-amber-800 dark:border-amber-400/35 dark:bg-amber-500/15 dark:text-amber-300">
                  Priority {spotlightPriorityHundred}/100
                </span>
              </div>

              <span
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${spotlightColors.badgeClasses}`}
              >
                {nextBest.subject?.code || 'CORE'}
              </span>
            </div>

            <h3 className="mt-4 font-editorial text-2xl sm:text-[1.65rem] font-semibold text-[#2A1219] dark:text-[#FBF5EE] leading-snug">
              {nextBest.title}
            </h3>

            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs sm:text-sm text-[#664851] dark:text-[#C4AAB2]">
              <span className="inline-flex items-center gap-1.5 font-mono-tabular font-semibold text-[#2A1219] dark:text-[#FBF5EE]">
                <Clock className="h-4 w-4 text-[#7C1D35] dark:text-[#E06B88]" />
                {nextBest.durationMinutes} min
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-[#2A1219] dark:text-[#FBF5EE]">
                {nextBest.subject?.name || 'Core Engineering'}
              </span>
              <span aria-hidden="true">·</span>
              <span>{nextBest.reason}</span>
            </div>

            {nextBest.subject && (
              <div className="mt-3.5 flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-[#7C1D35]/12 bg-[#FAF5EE] px-2.5 py-0.5 text-[11px] font-medium text-[#664851] dark:border-[#F3DDE2]/12 dark:bg-[#160D11] dark:text-[#C4AAB2]">
                  Peak Focus (AM)
                </span>
                <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-mono-tabular font-semibold text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-300">
                  +50 XP
                </span>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${getDifficultyBadgeClasses(
                    nextBest.subject.difficulty
                  )}`}
                >
                  Difficulty: {nextBest.subject.difficulty === 'Hard' ? 'High' : nextBest.subject.difficulty}
                </span>
              </div>
            )}
          </div>

          <div className="mt-6 pl-2 pt-5 border-t border-[#7C1D35]/12 dark:border-[#F3DDE2]/12 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() =>
                onStartFocus({
                  subjectId: nextBest.subject?.id || subjects[0]?.id || 'sub-phy',
                  topicId: nextBest.topicId,
                  blockId: nextBest.blockId,
                  title: nextBest.title,
                  durationMinutes: nextBest.durationMinutes,
                })
              }
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#7C1D35] to-[#9E2A47] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_8px_20px_-6px_rgba(124,29,53,0.45)] hover:from-[#641529] hover:to-[#7C1D35] dark:from-[#E06B88] dark:to-[#EA849D] dark:text-[#160D11] sp-btn-press cursor-pointer whitespace-nowrap"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>Start Focus Timer</span>
            </button>

            <button
              type="button"
              onClick={() =>
                onExplainTopic(
                  nextBest.subject?.name || 'Engineering Physics',
                  nextBest.title,
                  nextBest.subject?.difficulty || 'Hard',
                  nextBest.reason
                )
              }
              className="inline-flex items-center gap-2 rounded-xl border border-[#7C1D35]/12 bg-[#FAF5EE] px-4 py-2.5 text-sm font-medium text-[#2A1219] hover:border-[#7C1D35]/45 hover:bg-[#FBEFF2]/55 dark:border-[#F3DDE2]/12 dark:bg-[#160D11] dark:text-[#FBF5EE] dark:hover:border-[#E06B88]/45 dark:hover:bg-[#2B1B22] sp-btn-press cursor-pointer whitespace-nowrap"
            >
              <BookOpenCheck className="h-4 w-4 text-[#7C1D35] dark:text-[#E06B88]" />
              <span>Explain Topic (AI Summary)</span>
            </button>
          </div>
        </div>

        {/* Upcoming Deadlines Card */}
        <div className="lg:col-span-5 sp-card p-6 sm:p-7">
          <div className="flex items-center justify-between pb-4 border-b border-[#7C1D35]/12 dark:border-[#F3DDE2]/12">
            <h3 className="text-base font-semibold text-[#2A1219] dark:text-[#FBF5EE]">
              Upcoming Deadlines
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('subjects')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#7C1D35] dark:text-[#E06B88] hover:underline cursor-pointer"
            >
              <span>Manage exams</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-4 space-y-3">
            {sortedDeadlines.slice(0, 4).map(({ subject, days }) => {
              const doneCount = subject.topics.filter((t) => t.completed).length;
              const totalCount = subject.topics.length;
              const isUrgent = days <= 4;
              const colors = getSubjectColorTokens(
                subject,
                subjectIndexMap.get(subject.id) ?? 0
              );

              return (
                <button
                  key={subject.id}
                  type="button"
                  onClick={() => onNavigate('subjects')}
                  className="relative w-full text-left overflow-hidden flex items-center justify-between gap-3 rounded-xl border border-[#7C1D35]/12 bg-[#FAF5EE]/85 pl-4 pr-3.5 py-3 hover:-translate-y-0.5 hover:border-[#7C1D35]/40 dark:border-[#F3DDE2]/12 dark:bg-[#160D11]/85 dark:hover:border-[#E06B88]/40 transition-all duration-200 cursor-pointer"
                >
                  <span className={`absolute left-0 top-0 bottom-0 w-1 ${colors.stripeBg}`} />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#2A1219] dark:text-[#FBF5EE] truncate">
                      {subject.examTitle}
                    </p>
                    <p className="mt-0.5 text-xs text-[#664851] dark:text-[#C4AAB2] truncate">
                      <span className={`font-mono-tabular font-semibold ${colors.iconTextClasses}`}>
                        {subject.code}
                      </span>{' '}
                      · {subject.name} ·{' '}
                      <span className="font-mono-tabular">
                        {doneCount}/{totalCount} topics
                      </span>
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-semibold font-mono-tabular whitespace-nowrap shrink-0 ${
                      isUrgent
                        ? 'bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/35'
                        : 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30'
                    }`}
                  >
                    {days <= 0 ? 'Today' : `In ${days}d`}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. Today's Tactile Execution Queue & Course Mastery */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 sp-card p-6 sm:p-7">
          <div className="flex items-center justify-between pb-4 border-b border-[#7C1D35]/12 dark:border-[#F3DDE2]/12">
            <div className="flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-[#7C1D35] dark:text-[#E06B88]" />
              <h3 className="text-base font-semibold text-[#2A1219] dark:text-[#FBF5EE]">
                Today’s Execution Queue
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('weekly-plan')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#7C1D35] dark:text-[#E06B88] hover:underline cursor-pointer"
            >
              <span>Full week</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-4 space-y-3">
            {todayAllBlocks.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#664851] dark:text-[#C4AAB2]">
                All of today’s blocks have been completed or replanned.
              </p>
            ) : (
              todayAllBlocks.map((blk) => {
                const sub = subjectMap.get(blk.subjectId);
                const subIdx = subjectIndexMap.get(blk.subjectId) ?? 0;
                const colors = getSubjectColorTokens(sub, subIdx);
                const isBreak = blk.type === 'break';

                if (isBreak) {
                  return (
                    <div
                      key={blk.id}
                      className="flex items-center justify-between gap-3 rounded-xl border-2 border-dashed border-emerald-600/30 bg-emerald-50/65 px-4 py-3 text-emerald-900 dark:border-emerald-400/25 dark:bg-emerald-950/25 dark:text-emerald-100"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-emerald-600/20 bg-emerald-100/80 text-emerald-700 dark:border-emerald-400/25 dark:bg-emerald-500/15 dark:text-emerald-300">
                          <Coffee className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-semibold truncate">{blk.title}</p>
                            <span className="hidden sm:inline-flex items-center gap-1 rounded-full border border-emerald-600/20 bg-white/80 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:border-emerald-400/25 dark:bg-emerald-950/60 dark:text-emerald-300">
                              <Leaf className="h-2.5 w-2.5" />
                              Burnout Guardrail
                            </span>
                          </div>
                          <p className="text-[11px] text-emerald-800/80 dark:text-emerald-300/80 font-mono-tabular">
                            {blk.startTime} · {blk.durationMinutes} min cognitive recharge
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                }

                const diffLabel = sub?.difficulty === 'Hard' ? 'High' : sub?.difficulty || 'Medium';

                return (
                  <div
                    key={blk.id}
                    className="relative overflow-hidden flex items-center justify-between gap-3 rounded-xl border border-[#7C1D35]/12 bg-[#FAF5EE]/90 pl-4 pr-3.5 py-3.5 hover:-translate-y-0.5 hover:border-[#7C1D35]/24 dark:border-[#F3DDE2]/12 dark:bg-[#160D11]/90 dark:hover:border-[#F3DDE2]/24 transition-all duration-200"
                  >
                    <span className={`absolute left-0 top-0 bottom-0 w-1.5 ${colors.stripeBg}`} />

                    <div className="flex items-start sm:items-center gap-3 min-w-0">
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.85 }}
                        onClick={() => onToggleBlockComplete(blk.id)}
                        aria-label={`Toggle ${blk.title}`}
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-all duration-200 cursor-pointer mt-0.5 sm:mt-0 ${
                          blk.completed
                            ? 'border-emerald-600 bg-emerald-600 text-white shadow-xs dark:border-emerald-400 dark:bg-emerald-400 dark:text-[#160D11]'
                            : 'border-[#D5BEC2] bg-[#FFFDF9] hover:border-[#7C1D35] dark:border-[#3E262F] dark:bg-[#211419] dark:hover:border-[#E06B88]'
                        }`}
                      >
                        {blk.completed && (
                          <motion.span
                            initial={{ scale: 0.4, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            transition={{ type: 'spring', stiffness: 500, damping: 24 }}
                          >
                            <Check className="h-3.5 w-3.5 stroke-[3]" />
                          </motion.span>
                        )}
                      </motion.button>

                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono-tabular text-[11px] font-semibold text-[#7C1D35] dark:text-[#E06B88]">
                            {blk.startTime}
                          </span>
                          <p
                            className={`text-sm font-semibold truncate ${
                              blk.completed
                                ? 'line-through text-[#664851]/60 dark:text-[#C4AAB2]/50'
                                : 'text-[#2A1219] dark:text-[#FBF5EE]'
                            }`}
                          >
                            {blk.title}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${colors.badgeClasses}`}
                          >
                            {sub?.code || 'ENG'}
                          </span>
                          <span className="rounded-full border border-[#7C1D35]/12 bg-[#FFFDF9] px-2 py-0.5 text-[10px] font-medium text-[#664851] dark:border-[#F3DDE2]/12 dark:bg-[#211419] dark:text-[#C4AAB2]">
                            {blk.reasonTag}
                          </span>
                          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-mono-tabular font-semibold text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-300">
                            +{blk.xpValue} XP
                          </span>
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${getDifficultyBadgeClasses(
                              sub?.difficulty || 'Medium'
                            )}`}
                          >
                            Difficulty: {diffLabel}
                          </span>
                        </div>
                      </div>
                    </div>

                    {!blk.completed && (
                      <button
                        type="button"
                        onClick={() =>
                          onStartFocus({
                            subjectId: blk.subjectId,
                            topicId: blk.topicId,
                            blockId: blk.id,
                            title: blk.title,
                            durationMinutes: blk.durationMinutes,
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E8C2CC] bg-[#FBEFF2] px-2.5 py-1.5 text-xs font-semibold text-[#7C1D35] hover:bg-[#7C1D35] hover:text-white dark:border-[#E06B88]/40 dark:bg-[#E06B88]/15 dark:text-[#F299AF] dark:hover:bg-[#E06B88] dark:hover:text-[#160D11] sp-btn-press shrink-0 cursor-pointer"
                      >
                        <Play className="h-3 w-3 fill-current" />
                        <span>Focus</span>
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Course Mastery with Harmonious Subject Colors */}
        <div className="lg:col-span-5 sp-card p-6 sm:p-7">
          <div className="flex items-center justify-between pb-4 border-b border-[#7C1D35]/12 dark:border-[#F3DDE2]/12">
            <h3 className="text-base font-semibold text-[#2A1219] dark:text-[#FBF5EE]">
              Course Mastery
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#7C1D35] dark:text-[#E06B88] hover:underline cursor-pointer"
            >
              <span>Analytics</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3.5">
            {subjects.slice(0, 4).map((sub, idx) => {
              const done = sub.topics.filter((t) => t.completed).length;
              const total = sub.topics.length;
              const pct = total > 0 ? Math.round((done / total) * 100) : 0;
              const colors = getSubjectColorTokens(sub, idx);

              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => onNavigate('subjects')}
                  className="relative w-full text-left overflow-hidden rounded-xl border border-[#7C1D35]/12 bg-[#FAF5EE]/90 pl-4 pr-4 py-3.5 hover:-translate-y-0.5 hover:border-[#7C1D35]/24 dark:border-[#F3DDE2]/12 dark:bg-[#160D11]/90 dark:hover:border-[#F3DDE2]/24 transition-all duration-200 cursor-pointer"
                >
                  <span className={`absolute left-0 top-0 bottom-0 w-1 ${colors.stripeBg}`} />
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#2A1219] dark:text-[#FBF5EE] truncate flex items-center gap-2">
                      <span
                        className={`rounded-md border px-1.5 py-0.5 font-mono-tabular text-[10px] font-bold ${colors.badgeClasses}`}
                      >
                        {sub.code}
                      </span>
                      <span className="truncate">{sub.name}</span>
                    </span>
                    <span className="font-mono-tabular font-semibold text-[#2A1219] dark:text-[#FBF5EE] shrink-0">
                      {pct}%
                    </span>
                  </div>
                  <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#E6D4CB] dark:bg-[#3E262F]">
                    <div
                      className={`h-full rounded-full ${colors.progressBg} transition-all duration-300`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
