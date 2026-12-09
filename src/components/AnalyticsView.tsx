import { useState } from 'react';
import {
  Activity,
  Clock,
  Flame,
  GraduationCap,
  Play,
  Target,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import { AvailabilitySettings, SessionLog, StudyBlock, Subject, UserProfile } from '../types';
import { daysUntil, getTodayDayIndex } from '../data/seedData';
import { DAY_NAMES, getScholarInfo } from '../utils/planner';

interface AnalyticsViewProps {
  user: UserProfile;
  subjects: Subject[];
  schedule: StudyBlock[];
  availability: AvailabilitySettings;
  history: SessionLog[];
  theme: 'light' | 'dark';
  onStartFocus?: (params: {
    subjectId: string;
    topicId?: string;
    title: string;
    durationMinutes: number;
  }) => void;
}

const LIGHT_SUBJECT_PALETTE = ['#7C1D35', '#4F46E5', '#059669', '#D97706', '#0D9488'];
const DARK_SUBJECT_PALETTE = ['#E06B88', '#818CF8', '#34D399', '#FBBF24', '#2DD4BF'];

export function AnalyticsView({
  user,
  subjects,
  schedule,
  availability,
  history,
  theme,
  onStartFocus,
}: AnalyticsViewProps) {
  const [hoveredDayIdx, setHoveredDayIdx] = useState<number | null>(null);
  const [hoveredSubjectIdx, setHoveredSubjectIdx] = useState<number | null>(null);
  const [hoveredPointIdx, setHoveredPointIdx] = useState<number | null>(null);

  const isDark = theme === 'dark';
  const palette = isDark ? DARK_SUBJECT_PALETTE : LIGHT_SUBJECT_PALETTE;
  const gridColor = isDark ? '#3E262F' : '#E6D4CB';
  const axisTextColor = isDark ? '#C4AAB2' : '#664851';
  const chartSurfaceBg = isDark ? '#160D11' : '#FAF5EE';
  const accentPrimary = isDark ? '#E06B88' : '#7C1D35';
  const accentMarigold = isDark ? '#F59E0B' : '#D97706';
  const accentSage = isDark ? '#4ADE80' : '#3E7A5A';

  const scholar = getScholarInfo(user.xp);
  const todayIdx = getTodayDayIndex();

  const totalTopics = subjects.reduce((acc, s) => acc + s.topics.length, 0);
  const completedTopics = subjects.reduce(
    (acc, s) => acc + s.topics.filter((t) => t.completed).length,
    0
  );
  const overallMastery = totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;

  const completedSessions = history.filter((h) => h.status === 'completed');
  const totalStudiedMins = completedSessions.reduce((acc, h) => acc + h.actualMinutes, 0);
  const totalStudiedHours = totalStudiedMins / 60;
  const avgFocus =
    completedSessions.length > 0
      ? (
          completedSessions.reduce((acc, h) => acc + h.focusRating, 0) / completedSessions.length
        ).toFixed(1)
      : '4.5';

  const weeklyBars = [0, 1, 2, 3, 4, 5, 6].map((dayIdx) => {
    const completedDayMins = schedule
      .filter((b) => b.dayIndex === dayIdx && b.type !== 'break' && b.completed)
      .reduce((acc, b) => acc + b.durationMinutes, 0);
    const plannedDayMins = schedule
      .filter((b) => b.dayIndex === dayIdx && b.type !== 'break')
      .reduce((acc, b) => acc + b.durationMinutes, 0);

    return {
      dayIdx,
      label: DAY_NAMES[dayIdx],
      actualHours: Number((completedDayMins / 60).toFixed(2)),
      plannedHours: Number((plannedDayMins / 60).toFixed(2)),
      capHours: availability.dailyHours[dayIdx] ?? 3,
      isToday: dayIdx === todayIdx,
    };
  });

  const maxBarHours = Math.max(
    4,
    ...weeklyBars.map((d) => Math.max(d.capHours, d.plannedHours, d.actualHours))
  );

  const studyBlocks = schedule.filter((b) => b.type !== 'break');
  const completedBlockRatio =
    studyBlocks.length > 0
      ? studyBlocks.filter((b) => b.completed).length / studyBlocks.length
      : 0;
  const readinessScore = Math.min(
    100,
    Math.round(overallMastery * 0.65 + completedBlockRatio * 35)
  );

  const subjectSlices = subjects.map((sub, idx) => {
    const loggedMins = history
      .filter((h) => h.subjectId === sub.id && h.status === 'completed')
      .reduce((sum, h) => sum + h.actualMinutes, 0);
    const plannedMins = schedule
      .filter((b) => b.subjectId === sub.id && b.type !== 'break')
      .reduce((sum, b) => sum + b.durationMinutes, 0);
    const effectiveMins = loggedMins > 0 ? loggedMins : Math.max(30, plannedMins);
    return {
      subject: sub,
      minutes: effectiveMins,
      loggedMins,
      color: palette[idx % palette.length],
    };
  });
  const totalSliceMins = Math.max(
    1,
    subjectSlices.reduce((sum, s) => sum + s.minutes, 0)
  );

  const donutRadius = 64;
  const donutCircumference = 2 * Math.PI * donutRadius;
  let runningOffset = 0;
  const donutSegments = subjectSlices.map((slice) => {
    const fraction = slice.minutes / totalSliceMins;
    const dashLen = fraction * donutCircumference;
    const seg = {
      ...slice,
      fraction,
      pct: Math.round(fraction * 100),
      dashArray: `${Math.max(0, dashLen - 3)} ${donutCircumference}`,
      dashOffset: -runningOffset,
    };
    runningOffset += dashLen;
    return seg;
  });

  const trendSessions = [...history].reverse().slice(-7);
  const trendPoints = trendSessions.map((sess, idx) => {
    const x = trendSessions.length > 1 ? 36 + (idx * 470) / (trendSessions.length - 1) : 270;
    const y = 148 - ((sess.focusRating - 1) / 4) * 110;
    return {
      x,
      y,
      session: sess,
    };
  });

  const linePath =
    trendPoints.length > 0
      ? trendPoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ')
      : '';
  const areaPath =
    trendPoints.length > 1
      ? `${linePath} L ${trendPoints[trendPoints.length - 1].x} 160 L ${trendPoints[0].x} 160 Z`
      : '';

  const heatmapCells = Array.from({ length: 28 }, (_, idx) => {
    const daysFromEnd = 27 - idx;
    if (daysFromEnd === 0) {
      return { idx, level: completedSessions.length > 0 ? 3 : 1, label: 'Today' };
    }
    if (daysFromEnd < user.streakDays) {
      return {
        idx,
        level: daysFromEnd % 2 === 0 ? 3 : 2,
        label: `${daysFromEnd}d ago`,
      };
    }
    const seedVal = (idx * 7 + completedTopics * 3) % 5;
    return {
      idx,
      level: seedVal === 0 ? 0 : seedVal <= 2 ? 1 : 2,
      label: `${daysFromEnd}d ago`,
    };
  });

  const gaugeRadius = 22;
  const gaugeCirc = 2 * Math.PI * gaugeRadius;
  const gaugeOffset = gaugeCirc * (1 - readinessScore / 100);

  return (
    <div className="space-y-6">
      {/* Page Intro Banner */}
      <div className="sp-card flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6">
        <div>
          <h1 className="font-editorial text-2xl font-semibold text-[#2A1219] dark:text-[#FBF5EE]">
            Progress & Performance{' '}
            <span className="text-[#7C1D35] dark:text-[#E06B88] italic font-medium">
              Analytics
            </span>
          </h1>
          <p className="mt-1 text-sm text-[#664851] dark:text-[#C4AAB2]">
            Live syllabus velocity, focus retention curve, and subject time distribution across your B.Tech semester.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="rounded-xl border border-[#E8C2CC] bg-[#FBEFF2] px-3.5 py-2 text-xs dark:border-[#E06B88]/35 dark:bg-[#E06B88]/15">
            <span className="text-[#664851] dark:text-[#C4AAB2]">Weekly Goal: </span>
            <span className="font-mono-tabular font-semibold text-[#7C1D35] dark:text-[#E06B88]">
              {totalStudiedHours.toFixed(1)}h /{' '}
              {Object.values(availability.dailyHours).reduce((a, b) => a + b, 0)}h
            </span>
          </div>
        </div>
      </div>

      {/* Top 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
        <div className="sp-card sp-card-hover p-5 flex items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5 text-xs text-[#664851] dark:text-[#C4AAB2]">
              <Target className="h-3.5 w-3.5 text-[#7C1D35] dark:text-[#E06B88]" />
              <span>Exam Readiness</span>
            </div>
            <p className="mt-2 font-mono-tabular text-3xl font-semibold text-[#2A1219] dark:text-[#FBF5EE]">
              {readinessScore}%
            </p>
            <p className="mt-1 text-xs font-medium text-[#2F6B4B] dark:text-[#4ADE80]">
              {readinessScore >= 60 ? 'On track for mid-sems' : 'Needs focus boost'}
            </p>
          </div>
          <svg width="58" height="58" viewBox="0 0 58 58" className="-rotate-90 shrink-0">
            <circle cx="29" cy="29" r={gaugeRadius} fill="none" stroke={gridColor} strokeWidth="5" />
            <circle
              cx="29"
              cy="29"
              r={gaugeRadius}
              fill="none"
              stroke="url(#warmBurgundyGrad)"
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray={gaugeCirc}
              strokeDashoffset={gaugeOffset}
            />
            <defs>
              <linearGradient id="warmBurgundyGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor={accentPrimary} />
                <stop offset="100%" stopColor={isDark ? '#F299AF' : '#A83250'} />
              </linearGradient>
            </defs>
          </svg>
        </div>

        <div className="sp-card sp-card-hover p-5">
          <div className="flex items-center justify-between text-xs text-[#664851] dark:text-[#C4AAB2]">
            <span>Study Streak</span>
            <Flame className="h-4 w-4 text-[#7C1D35] dark:text-[#E06B88]" />
          </div>
          <p className="mt-2 font-mono-tabular text-3xl font-semibold text-[#7C1D35] dark:text-[#E06B88]">
            {user.streakDays} Days
          </p>
          <div className="mt-2 flex items-center justify-between text-xs text-[#664851] dark:text-[#C4AAB2]">
            <span>Avg focus</span>
            <span className="font-mono-tabular font-semibold text-[#2A1219] dark:text-[#FBF5EE]">
              {avgFocus} / 5.0
            </span>
          </div>
        </div>

        <div className="sp-card sp-card-hover p-5">
          <div className="flex items-center justify-between text-xs text-[#664851] dark:text-[#C4AAB2]">
            <span>Deep Work Logged</span>
            <Clock className="h-4 w-4 text-[#3E7A5A] dark:text-[#4ADE80]" />
          </div>
          <p className="mt-2 font-mono-tabular text-3xl font-semibold text-[#2F6B4B] dark:text-[#4ADE80]">
            {totalStudiedHours.toFixed(1)}h
          </p>
          <p className="mt-2 text-xs text-[#664851] dark:text-[#C4AAB2]">
            <span className="font-mono-tabular font-semibold text-[#2A1219] dark:text-[#FBF5EE]">
              {completedTopics}/{totalTopics}
            </span>{' '}
            syllabus topics mastered
          </p>
        </div>

        <div className="sp-card sp-card-hover p-5">
          <div className="flex items-center justify-between text-xs text-[#664851] dark:text-[#C4AAB2]">
            <span>Scholar Rank</span>
            <Trophy className="h-4 w-4 text-[#D97706] dark:text-[#F59E0B]" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <p className="font-mono-tabular text-3xl font-semibold text-[#2A1219] dark:text-[#FBF5EE]">
              +{user.xp}
            </p>
            <span className="text-xs font-medium text-[#B45309] dark:text-[#FBBF24]">
              {scholar.title}
            </span>
          </div>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#E6D4CB] dark:bg-[#3E262F]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#7C1D35] to-[#A83250] dark:from-[#E06B88] dark:to-[#F299AF]"
              style={{ width: `${scholar.progressPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Primary Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Weekly Study Hours vs Target Capacity */}
        <div className="lg:col-span-7 rounded-2xl border border-[#E6D4CB] bg-[#FFFDF9] p-6 shadow-sm dark:border-[#3E262F] dark:bg-[#211419] dark:shadow-none">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#E6D4CB] dark:border-[#3E262F]">
            <div>
              <h2 className="text-base font-semibold text-[#2A1219] dark:text-[#FBF5EE]">
                Weekly Study Hours vs. Daily Budget
              </h2>
              <p className="text-xs text-[#664851] dark:text-[#C4AAB2]">
                Hover any day to inspect completed vs. planned and target capacity
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs">
              <span className="inline-flex items-center gap-1.5 text-[#2A1219] dark:text-[#FBF5EE]">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#7C1D35] dark:bg-[#E06B88]" />
                Completed
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#664851] dark:text-[#C4AAB2]">
                <span className="h-2.5 w-2.5 rounded-xs border border-[#D5BEC2] bg-[#FAF5EE] dark:border-[#3E262F] dark:bg-[#160D11]" />
                Planned
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#3E7A5A] dark:text-[#4ADE80]">
                <span className="h-0.5 w-4 bg-[#3E7A5A] dark:bg-[#4ADE80]" />
                Daily Limit
              </span>
            </div>
          </div>

          <div className="mt-3 h-6 flex items-center justify-between text-xs">
            {hoveredDayIdx !== null ? (
              <div className="flex items-center gap-3 font-mono-tabular">
                <span className="font-semibold text-[#7C1D35] dark:text-[#E06B88]">
                  {weeklyBars[hoveredDayIdx].label}:
                </span>
                <span className="text-[#7C1D35] dark:text-[#E06B88]">
                  Completed {weeklyBars[hoveredDayIdx].actualHours}h
                </span>
                <span className="text-[#664851] dark:text-[#C4AAB2]">
                  Planned {weeklyBars[hoveredDayIdx].plannedHours}h
                </span>
                <span className="text-[#3E7A5A] dark:text-[#4ADE80]">
                  Limit {weeklyBars[hoveredDayIdx].capHours}h
                </span>
              </div>
            ) : (
              <span className="text-[#664851] dark:text-[#C4AAB2]">
                Dashed line reflects your Availability settings per day.
              </span>
            )}
          </div>

          <div className="mt-2">
            <svg
              viewBox="0 0 560 220"
              className="w-full h-56"
              role="img"
              aria-label="Weekly study hours bar chart with capacity line"
            >
              <defs>
                <linearGradient id="barBurgundy" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={accentPrimary} />
                  <stop offset="100%" stopColor={isDark ? '#F299AF' : '#A83250'} />
                </linearGradient>
              </defs>

              {[0, 0.25, 0.5, 0.75, 1].map((ratio, idx) => {
                const y = 180 - ratio * 150;
                const val = (ratio * maxBarHours).toFixed(0);
                return (
                  <g key={idx}>
                    <line
                      x1="36"
                      y1={y}
                      x2="545"
                      y2={y}
                      stroke={gridColor}
                      strokeDasharray={idx === 0 ? undefined : '4 4'}
                    />
                    <text
                      x="28"
                      y={y + 4}
                      textAnchor="end"
                      fill={axisTextColor}
                      fontSize="10"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {val}h
                    </text>
                  </g>
                );
              })}

              <polyline
                fill="none"
                stroke={accentSage}
                strokeWidth="2"
                strokeDasharray="5 4"
                opacity="0.9"
                points={weeklyBars
                  .map((b, i) => `${72 + i * 70},${180 - (b.capHours / maxBarHours) * 150}`)
                  .join(' ')}
              />

              {weeklyBars.map((bar, idx) => {
                const xBase = 54 + idx * 70;
                const plannedH = Math.max(4, (bar.plannedHours / maxBarHours) * 150);
                const actualH = (bar.actualHours / maxBarHours) * 150;
                const capY = 180 - (bar.capHours / maxBarHours) * 150;
                const isHovered = hoveredDayIdx === idx;

                return (
                  <g
                    key={bar.label}
                    onMouseEnter={() => setHoveredDayIdx(idx)}
                    onMouseLeave={() => setHoveredDayIdx(null)}
                    className="cursor-pointer"
                  >
                    <rect x={xBase - 8} y={20} width="52" height="190" fill="transparent" />

                    <rect
                      x={xBase}
                      y={180 - plannedH}
                      width="36"
                      height={plannedH}
                      rx="6"
                      fill={chartSurfaceBg}
                      stroke={isHovered ? accentPrimary : gridColor}
                    />
                    {bar.actualHours > 0 && (
                      <rect
                        x={xBase}
                        y={180 - actualH}
                        width="36"
                        height={Math.max(6, actualH)}
                        rx="6"
                        fill="url(#barBurgundy)"
                        opacity={isHovered ? 1 : 0.92}
                      />
                    )}
                    <circle cx={xBase + 18} cy={capY} r="3.5" fill={accentSage} />

                    <text
                      x={xBase + 18}
                      y={Math.min(172, 180 - Math.max(plannedH, actualH) - 7)}
                      textAnchor="middle"
                      fill={isHovered ? accentPrimary : axisTextColor}
                      fontSize="10"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {bar.actualHours > 0 ? `${bar.actualHours}h` : `${bar.plannedHours}h`}
                    </text>
                    <text
                      x={xBase + 18}
                      y="202"
                      textAnchor="middle"
                      fill={bar.isToday || isHovered ? accentPrimary : isDark ? '#FBF5EE' : '#2A1219'}
                      fontWeight={bar.isToday ? '600' : '400'}
                      fontSize="11"
                    >
                      {bar.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Subject Time Distribution Donut Chart */}
        <div className="lg:col-span-5 rounded-2xl border border-[#E6D4CB] bg-[#FFFDF9] p-6 shadow-sm flex flex-col justify-between dark:border-[#3E262F] dark:bg-[#211419] dark:shadow-none">
          <div className="pb-4 border-b border-[#E6D4CB] dark:border-[#3E262F]">
            <h2 className="text-base font-semibold text-[#2A1219] dark:text-[#FBF5EE]">
              Subject Time Allocation
            </h2>
            <p className="text-xs text-[#664851] dark:text-[#C4AAB2]">
              Share of deep work invested across your B.Tech courses
            </p>
          </div>

          <div className="my-5 flex flex-col sm:flex-row items-center gap-6">
            <div className="relative h-44 w-44 shrink-0">
              <svg viewBox="0 0 160 160" className="h-full w-full -rotate-90">
                <circle
                  cx="80"
                  cy="80"
                  r={donutRadius}
                  fill="none"
                  stroke={chartSurfaceBg}
                  strokeWidth="18"
                />
                {donutSegments.map((seg, i) => (
                  <circle
                    key={seg.subject.id}
                    cx="80"
                    cy="80"
                    r={donutRadius}
                    fill="none"
                    stroke={seg.color}
                    strokeWidth={hoveredSubjectIdx === i ? 22 : 18}
                    strokeDasharray={seg.dashArray}
                    strokeDashoffset={seg.dashOffset}
                    strokeLinecap="round"
                    onMouseEnter={() => setHoveredSubjectIdx(i)}
                    onMouseLeave={() => setHoveredSubjectIdx(null)}
                    className="transition-all duration-200 cursor-pointer"
                  />
                ))}
              </svg>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-mono-tabular text-2xl font-semibold text-[#2A1219] dark:text-[#FBF5EE]">
                  {hoveredSubjectIdx !== null
                    ? `${donutSegments[hoveredSubjectIdx].pct}%`
                    : `${(totalSliceMins / 60).toFixed(1)}h`}
                </span>
                <span className="text-[11px] text-[#664851] dark:text-[#C4AAB2] max-w-[90px] truncate">
                  {hoveredSubjectIdx !== null
                    ? donutSegments[hoveredSubjectIdx].subject.code
                    : 'Total Focus'}
                </span>
              </div>
            </div>

            <div className="flex-1 w-full space-y-2.5">
              {donutSegments.map((seg, i) => (
                <div
                  key={seg.subject.id}
                  onMouseEnter={() => setHoveredSubjectIdx(i)}
                  onMouseLeave={() => setHoveredSubjectIdx(null)}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs transition-colors cursor-pointer ${
                    hoveredSubjectIdx === i
                      ? 'border-[#7C1D35]/60 bg-[#FAF5EE] dark:border-[#E06B88]/60 dark:bg-[#160D11]'
                      : 'border-[#E6D4CB] bg-[#FAF5EE]/65 dark:border-[#3E262F] dark:bg-[#160D11]/65'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: seg.color }}
                    />
                    <span className="truncate font-medium text-[#2A1219] dark:text-[#FBF5EE]">
                      {seg.subject.code}
                    </span>
                  </div>
                  <span className="font-mono-tabular text-[#664851] dark:text-[#C4AAB2]">
                    {(seg.minutes / 60).toFixed(1)}h ({seg.pct}%)
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Secondary Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Focus Quality Trend */}
        <div className="lg:col-span-7 rounded-2xl border border-[#E6D4CB] bg-[#FFFDF9] p-6 shadow-sm dark:border-[#3E262F] dark:bg-[#211419] dark:shadow-none">
          <div className="flex items-center justify-between pb-4 border-b border-[#E6D4CB] dark:border-[#3E262F]">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-[#7C1D35] dark:text-[#E06B88]" />
              <div>
                <h2 className="text-base font-semibold text-[#2A1219] dark:text-[#FBF5EE]">
                  Focus Quality & Session Trajectory
                </h2>
                <p className="text-xs text-[#664851] dark:text-[#C4AAB2]">
                  Self-rated concentration score across recent logged sessions
                </p>
              </div>
            </div>
            {hoveredPointIdx !== null && trendPoints[hoveredPointIdx] && (
              <span className="rounded-lg border border-[#E8C2CC] bg-[#FBEFF2] px-2.5 py-1 text-xs font-mono-tabular text-[#7C1D35] dark:border-[#E06B88]/35 dark:bg-[#E06B88]/15 dark:text-[#E06B88]">
                {trendPoints[hoveredPointIdx].session.focusRating}/5 ·{' '}
                {trendPoints[hoveredPointIdx].session.actualMinutes}m
              </span>
            )}
          </div>

          <div className="mt-4">
            {trendPoints.length === 0 ? (
              <p className="py-12 text-center text-xs text-[#664851] dark:text-[#C4AAB2]">
                Complete a Focus Timer session to plot your focus trajectory.
              </p>
            ) : (
              <svg viewBox="0 0 540 185" className="w-full h-44">
                <defs>
                  <linearGradient id="focusWarmAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={accentPrimary} stopOpacity="0.28" />
                    <stop offset="55%" stopColor={accentMarigold} stopOpacity="0.10" />
                    <stop offset="100%" stopColor={chartSurfaceBg} stopOpacity="0" />
                  </linearGradient>
                </defs>

                {[1, 2, 3, 4, 5].map((rating) => {
                  const y = 148 - ((rating - 1) / 4) * 110;
                  return (
                    <g key={rating}>
                      <line x1="30" y1={y} x2="520" y2={y} stroke={gridColor} strokeDasharray="3 3" />
                      <text
                        x="22"
                        y={y + 3}
                        textAnchor="end"
                        fill={axisTextColor}
                        fontSize="10"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {rating}
                      </text>
                    </g>
                  );
                })}

                {areaPath && <path d={areaPath} fill="url(#focusWarmAreaGrad)" />}
                {linePath && (
                  <path
                    d={linePath}
                    fill="none"
                    stroke="url(#warmBurgundyGrad)"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                )}

                {trendPoints.map((pt, idx) => (
                  <g
                    key={pt.session.id}
                    onMouseEnter={() => setHoveredPointIdx(idx)}
                    onMouseLeave={() => setHoveredPointIdx(null)}
                    className="cursor-pointer"
                  >
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={hoveredPointIdx === idx ? 6.5 : 4.5}
                      fill={pt.session.status === 'completed' ? accentPrimary : accentMarigold}
                      stroke={chartSurfaceBg}
                      strokeWidth="2"
                    />
                    <text
                      x={pt.x}
                      y="173"
                      textAnchor="middle"
                      fill={axisTextColor}
                      fontSize="9.5"
                    >
                      {pt.session.subjectName.split(' ').pop()?.slice(0, 8)}
                    </text>
                  </g>
                ))}
              </svg>
            )}
          </div>
        </div>

        {/* 28-Day Consistency Matrix */}
        <div className="lg:col-span-5 rounded-2xl border border-[#E6D4CB] bg-[#FFFDF9] p-6 shadow-sm flex flex-col justify-between dark:border-[#3E262F] dark:bg-[#211419] dark:shadow-none">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-[#E6D4CB] dark:border-[#3E262F]">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-[#7C1D35] dark:text-[#E06B88]" />
                <div>
                  <h2 className="text-base font-semibold text-[#2A1219] dark:text-[#FBF5EE]">
                    28-Day Consistency Matrix
                  </h2>
                  <p className="text-xs text-[#664851] dark:text-[#C4AAB2]">Daily deep-work cadence</p>
                </div>
              </div>
              <span className="text-xs font-mono-tabular font-semibold text-[#7C1D35] dark:text-[#E06B88]">
                {user.streakDays}d active streak
              </span>
            </div>

            <div className="mt-5 grid grid-cols-7 gap-2">
              {heatmapCells.map((cell) => {
                const bgClass =
                  cell.level === 0
                    ? 'bg-[#FAF5EE] border-[#E6D4CB] dark:bg-[#160D11] dark:border-[#3E262F]'
                    : cell.level === 1
                    ? 'bg-[#F4DCE2] border-[#E8C2CC] dark:bg-[#3E262F] dark:border-[#E06B88]/25'
                    : cell.level === 2
                    ? 'bg-[#C9738B]/65 border-[#7C1D35]/40 dark:bg-[#E06B88]/55 dark:border-[#E06B88]/45'
                    : 'bg-gradient-to-br from-[#7C1D35] to-[#A83250] border-[#7C1D35] dark:from-[#E06B88] dark:to-[#F299AF] dark:border-[#E06B88]';
                return (
                  <div
                    key={cell.idx}
                    title={`${cell.label}: ${cell.level === 0 ? 'Rest day' : 'Study session logged'}`}
                    className={`h-8 rounded-lg border transition-transform hover:scale-105 ${bgClass}`}
                  />
                );
              })}
            </div>
          </div>

          <div className="mt-5 pt-3 border-t border-[#E6D4CB] dark:border-[#3E262F] flex items-center justify-between text-[11px] text-[#664851] dark:text-[#C4AAB2]">
            <span>Less</span>
            <div className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-xs bg-[#FAF5EE] border border-[#E6D4CB] dark:bg-[#160D11] dark:border-[#3E262F]" />
              <span className="h-3 w-3 rounded-xs bg-[#F4DCE2] dark:bg-[#3E262F]" />
              <span className="h-3 w-3 rounded-xs bg-[#C9738B]/70 dark:bg-[#E06B88]/55" />
              <span className="h-3 w-3 rounded-xs bg-gradient-to-br from-[#7C1D35] to-[#A83250] dark:from-[#E06B88] dark:to-[#F299AF]" />
            </div>
            <span>Peak Focus Day</span>
          </div>
        </div>
      </div>

      {/* Subject-wise Syllabus Mastery & Exam Countdown Matrix */}
      <div className="rounded-2xl border border-[#E6D4CB] bg-[#FFFDF9] p-6 shadow-sm dark:border-[#3E262F] dark:bg-[#211419] dark:shadow-none">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#E6D4CB] dark:border-[#3E262F]">
          <div className="flex items-center gap-2">
            <GraduationCap className="h-4 w-4 text-[#7C1D35] dark:text-[#E06B88]" />
            <h2 className="text-base font-semibold text-[#2A1219] dark:text-[#FBF5EE]">
              Subject Mastery & Exam Countdown Matrix
            </h2>
          </div>
          <span className="text-xs text-[#664851] dark:text-[#C4AAB2]">
            Coral alerts highlight exams arriving within 5 days
          </span>
        </div>

        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-6">
          {subjects.map((sub) => {
            const done = sub.topics.filter((t) => t.completed).length;
            const total = sub.topics.length;
            const pct = total > 0 ? Math.round((done / total) * 100) : 0;
            const days = daysUntil(sub.examDate);
            const remainingMins = sub.topics
              .filter((t) => !t.completed)
              .reduce((acc, t) => acc + t.estimatedMinutes, 0);
            const nextTopic = sub.topics.find((t) => !t.completed);
            const isUrgent = days <= 5;

            return (
              <div
                key={sub.id}
                className={`rounded-xl border p-4 space-y-3 ${
                  isUrgent
                    ? 'border-[#FECACA] bg-[#FEE2E2]/35 dark:border-red-500/35 dark:bg-[#160D11]'
                    : 'border-[#E6D4CB] bg-[#FAF5EE] dark:border-[#3E262F] dark:bg-[#160D11]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-mono-tabular font-semibold text-[#7C1D35] dark:text-[#E06B88]">
                        {sub.code}
                      </span>
                      <span className="text-[#D5BEC2] dark:text-[#3E262F]">·</span>
                      <span
                        className={
                          isUrgent
                            ? 'text-[#B91C1C] dark:text-red-300 font-semibold'
                            : 'text-[#664851] dark:text-[#C4AAB2]'
                        }
                      >
                        {days <= 0 ? 'Exam today' : `Exam in ${days}d`}
                      </span>
                    </div>
                    <p className="mt-0.5 text-sm font-semibold text-[#2A1219] dark:text-[#FBF5EE] truncate">
                      {sub.name}
                    </p>
                  </div>

                  <span className="font-mono-tabular text-sm font-semibold text-[#2A1219] dark:text-[#FBF5EE] shrink-0">
                    {pct}%
                  </span>
                </div>

                <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#E6D4CB] dark:bg-[#3E262F]">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      isUrgent
                        ? 'bg-gradient-to-r from-[#7C1D35] to-[#A83250] dark:from-[#E06B88] dark:to-[#F299AF]'
                        : 'bg-[#3E7A5A] dark:bg-[#4ADE80]'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <div className="flex items-center justify-between gap-2 text-xs text-[#664851] dark:text-[#C4AAB2]">
                  <span className="font-mono-tabular">
                    {done}/{total} topics · {(remainingMins / 60).toFixed(1)}h remaining
                  </span>
                  {nextTopic && onStartFocus && (
                    <button
                      type="button"
                      onClick={() =>
                        onStartFocus({
                          subjectId: sub.id,
                          topicId: nextTopic.id,
                          title: nextTopic.title,
                          durationMinutes: nextTopic.estimatedMinutes,
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-[#E8C2CC] bg-[#FBEFF2] px-2.5 py-1 text-[11px] font-semibold text-[#7C1D35] hover:bg-[#7C1D35] hover:text-white dark:border-[#E06B88]/40 dark:bg-[#E06B88]/15 dark:text-[#E06B88] dark:hover:bg-[#E06B88] dark:hover:text-[#160D11] transition-colors cursor-pointer"
                    >
                      <Play className="h-3 w-3 fill-current" />
                      <span>Study Next</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
