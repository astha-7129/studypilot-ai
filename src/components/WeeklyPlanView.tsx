import { useState } from 'react';
import {
  CalendarDays,
  Check,
  Coffee,
  Columns3,
  Leaf,
  List,
  Loader2,
  Play,
  RefreshCw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { motion } from 'motion/react';
import { AvailabilitySettings, StudyBlock, Subject } from '../types';
import { getTodayDayIndex } from '../data/seedData';
import { DAY_FULL_NAMES, DAY_NAMES } from '../utils/planner';
import { getBlockPriorityScore, sortBlocksChronologically } from '../utils/aiPlanner';
import { getDifficultyBadgeClasses, getSubjectColorTokens } from '../utils/subjectTheme';

interface WeeklyPlanViewProps {
  subjects: Subject[];
  schedule: StudyBlock[];
  availability: AvailabilitySettings;
  aiGenerating: boolean;
  replanning: boolean;
  onToggleBlockComplete: (blockId: string) => void;
  onDeleteBlock: (blockId: string) => void;
  onGenerateAISchedule: () => void;
  onReplanMissedDay: () => void;
  onOptimizeSchedule: () => void;
  onStartFocus: (params: {
    subjectId: string;
    topicId?: string;
    blockId?: string;
    title: string;
    durationMinutes: number;
  }) => void;
}

export function WeeklyPlanView({
  subjects,
  schedule,
  availability,
  aiGenerating,
  replanning,
  onToggleBlockComplete,
  onDeleteBlock,
  onGenerateAISchedule,
  onReplanMissedDay,
  onOptimizeSchedule,
  onStartFocus,
}: WeeklyPlanViewProps) {
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const todayIdx = getTodayDayIndex();
  const subjectMap = new Map(subjects.map((s) => [s.id, s]));
  const subjectIndexMap = new Map(subjects.map((s, idx) => [s.id, idx]));

  const days = [0, 1, 2, 3, 4, 5, 6];
  const isBusy = aiGenerating || replanning;

  const getTagStyle = (tag: string, type: StudyBlock['type']) => {
    if (type === 'break') {
      return 'border-emerald-600/20 bg-white/80 text-emerald-700 dark:border-emerald-400/25 dark:bg-emerald-950/60 dark:text-emerald-300';
    }
    if (tag.toLowerCase().includes('high priority') || tag.toLowerCase().includes('exam')) {
      return 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/35 dark:bg-rose-500/15 dark:text-rose-300';
    }
    if (tag.toLowerCase().includes('revision')) {
      return 'border-[#E8C2CC] bg-[#FBEFF2] text-[#7C1D35] dark:border-[#E06B88]/35 dark:bg-[#E06B88]/15 dark:text-[#F299AF]';
    }
    return 'border-[#7C1D35]/12 bg-[#FFFDF9] text-[#664851] dark:border-[#F3DDE2]/12 dark:bg-[#211419] dark:text-[#C4AAB2]';
  };

  return (
    <div className="space-y-6">
      {/* Header Toolbar */}
      <div className="sp-card p-6 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <h1 className="font-editorial text-2xl font-semibold text-[#2A1219] dark:text-[#FBF5EE]">
            Adaptive Weekly Plan
          </h1>
          <p className="mt-1 text-sm text-[#664851] dark:text-[#C4AAB2]">
            Color-coded engineering blocks prioritized by exam proximity with mandatory sage recovery guardrails.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-xl border border-[#7C1D35]/12 bg-[#FAF5EE] p-1 dark:border-[#F3DDE2]/12 dark:bg-[#160D11]">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-[#FFFDF9] text-[#2A1219] shadow-xs dark:bg-[#211419] dark:text-[#FBF5EE]'
                  : 'text-[#664851] hover:text-[#2A1219] dark:text-[#C4AAB2] dark:hover:text-[#FBF5EE]'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              <span>Day List</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-[#FFFDF9] text-[#2A1219] shadow-xs dark:bg-[#211419] dark:text-[#FBF5EE]'
                  : 'text-[#664851] hover:text-[#2A1219] dark:text-[#C4AAB2] dark:hover:text-[#FBF5EE]'
              }`}
            >
              <Columns3 className="h-3.5 w-3.5" />
              <span>7-Day Grid</span>
            </button>
          </div>

          <button
            type="button"
            disabled={isBusy}
            onClick={onOptimizeSchedule}
            className="inline-flex items-center gap-2 rounded-xl border border-[#7C1D35]/12 bg-[#FAF5EE] px-3.5 py-2 text-xs sm:text-sm font-medium text-[#2A1219] hover:border-[#7C1D35]/45 dark:border-[#F3DDE2]/12 dark:bg-[#160D11] dark:text-[#FBF5EE] dark:hover:border-[#E06B88]/45 disabled:opacity-60 sp-btn-press cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="h-4 w-4 text-[#7C1D35] dark:text-[#E06B88]" />
            <span>Sync Peak Energy</span>
          </button>

          <button
            type="button"
            disabled={isBusy}
            onClick={onGenerateAISchedule}
            className="inline-flex items-center gap-2 rounded-xl border border-[#E8C2CC] bg-[#FBEFF2] px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#7C1D35] hover:bg-[#F6DCE3] dark:border-[#E06B88]/40 dark:bg-[#E06B88]/15 dark:text-[#F299AF] dark:hover:bg-[#E06B88]/25 disabled:opacity-60 sp-btn-press cursor-pointer whitespace-nowrap"
          >
            {aiGenerating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            <span>{aiGenerating ? 'Building AI Plan...' : 'AI Generate 7-Day Plan'}</span>
          </button>

          <button
            type="button"
            disabled={isBusy}
            onClick={onReplanMissedDay}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#7C1D35] to-[#9E2A47] px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:from-[#641529] hover:to-[#7C1D35] dark:from-[#E06B88] dark:to-[#EA849D] dark:text-[#160D11] disabled:opacity-60 sp-btn-press cursor-pointer whitespace-nowrap shadow-xs"
          >
            {replanning ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
            <span>{replanning ? 'Replanning...' : 'Missed a Day / Auto-Replan'}</span>
          </button>
        </div>
      </div>

      {/* Subject Color Legend Strip */}
      <div className="flex flex-wrap items-center gap-2.5 px-1">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#664851] dark:text-[#C4AAB2]">
          Subject Key:
        </span>
        {subjects.map((sub, idx) => {
          const colors = getSubjectColorTokens(sub, idx);
          return (
            <span
              key={sub.id}
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${colors.badgeClasses}`}
            >
              <span className={`h-2 w-2 rounded-full ${colors.dotBg}`} />
              <span>{sub.code}</span>
              <span className="hidden sm:inline font-normal opacity-85">· {sub.name}</span>
            </span>
          );
        })}
        <span className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-emerald-600/35 bg-emerald-50/70 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-950/35 dark:text-emerald-300">
          <Leaf className="h-3 w-3" />
          <span>Recovery Guardrail</span>
        </span>
      </div>

      {/* Crisp Animated Status Indicator while generating or replanning */}
      {isBusy ? (
        <div className="space-y-4">
          <div className="sp-card flex items-center gap-3.5 px-5 py-4 border-[#E8C2CC] bg-gradient-to-r from-[#FBEFF2]/90 via-[#FFFDF9] to-[#FAF5EE] dark:border-[#E06B88]/40 dark:from-[#2D1720]/70 dark:via-[#211419] dark:to-[#160D11]">
            <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#7C1D35]/10 text-[#7C1D35] dark:bg-[#E06B88]/15 dark:text-[#E06B88]">
              <Loader2 className="h-5 w-5 animate-spin" />
              <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-[#7C1D35] dark:bg-[#E06B88] animate-ping" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#2A1219] dark:text-[#FBF5EE]">
                {aiGenerating
                  ? 'Generating priority-weighted 7-day plan...'
                  : 'Replanning unfinished tasks across remaining days...'}
              </p>
              <p className="text-xs text-[#664851] dark:text-[#C4AAB2]">
                Anchoring high-priority exams into peak energy slots with mandatory recovery breaks.
              </p>
            </div>
          </div>

          <div className="space-y-3 animate-pulse">
            {[0, 1, 2].map((skeletonIdx) => (
              <div key={skeletonIdx} className="sp-card p-6 space-y-3">
                <div className="h-5 w-40 rounded-lg bg-[#E6D4CB] dark:bg-[#3E262F]" />
                <div className="h-14 w-full rounded-xl bg-[#FAF5EE] dark:bg-[#160D11]" />
                <div className="h-14 w-full rounded-xl bg-[#FAF5EE] dark:bg-[#160D11]" />
              </div>
            ))}
          </div>
        </div>
      ) : viewMode === 'list' ? (
        <div className="space-y-5">
          {days.map((dayIdx) => {
            const blocks = sortBlocksChronologically(
              schedule.filter((b) => b.dayIndex === dayIdx)
            );
            const plannedMins = blocks
              .filter((b) => b.type !== 'break')
              .reduce((acc, b) => acc + b.durationMinutes, 0);
            const capHours = availability.dailyHours[dayIdx] ?? 3;
            const isToday = dayIdx === todayIdx;

            return (
              <div
                key={dayIdx}
                className={`sp-card p-6 ${
                  isToday ? 'ring-1 ring-[#7C1D35]/30 dark:ring-[#E06B88]/35' : ''
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-[#7C1D35]/12 dark:border-[#F3DDE2]/12">
                  <div className="flex items-center gap-3">
                    <CalendarDays
                      className={`h-4 w-4 ${
                        isToday
                          ? 'text-[#7C1D35] dark:text-[#E06B88]'
                          : 'text-[#664851] dark:text-[#C4AAB2]'
                      }`}
                    />
                    <h3 className="text-base font-semibold text-[#2A1219] dark:text-[#FBF5EE]">
                      {DAY_FULL_NAMES[dayIdx]}
                    </h3>
                    {isToday && (
                      <span className="rounded-full bg-[#FBEFF2] border border-[#E8C2CC] px-2.5 py-0.5 text-[11px] font-semibold text-[#7C1D35] dark:bg-[#E06B88]/15 dark:border-[#E06B88]/40 dark:text-[#E06B88]">
                        Today
                      </span>
                    )}
                  </div>

                  <div className="text-xs text-[#664851] dark:text-[#C4AAB2] font-mono-tabular">
                    Scheduled {(plannedMins / 60).toFixed(1)}h / {capHours}h limit
                  </div>
                </div>

                {blocks.length === 0 ? (
                  <p className="py-6 text-center text-xs text-[#664851] dark:text-[#C4AAB2]">
                    No blocks scheduled for {DAY_FULL_NAMES[dayIdx]}. Use Quick Task to schedule one.
                  </p>
                ) : (
                  <div className="mt-4 space-y-3">
                    {blocks.map((block) => {
                      const sub = subjectMap.get(block.subjectId);
                      const subIdx = subjectIndexMap.get(block.subjectId) ?? 0;
                      const colors = getSubjectColorTokens(sub, subIdx);
                      const isBreak = block.type === 'break';
                      const priorityScore = !isBreak
                        ? getBlockPriorityScore(block, subjects)
                        : null;

                      if (isBreak) {
                        return (
                          <div
                            key={block.id}
                            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border-2 border-dashed border-emerald-600/30 bg-emerald-50/65 px-4 py-3 text-emerald-900 dark:border-emerald-400/25 dark:bg-emerald-950/25 dark:text-emerald-100"
                          >
                            <div className="flex items-start sm:items-center gap-3 min-w-0">
                              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-emerald-600/20 bg-emerald-100/80 text-emerald-700 dark:border-emerald-400/25 dark:bg-emerald-500/15 dark:text-emerald-300 mt-0.5 sm:mt-0">
                                <Coffee className="h-4 w-4" />
                              </div>

                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-mono-tabular text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                                    {block.startTime}
                                  </span>
                                  <span className="text-emerald-600/40 dark:text-emerald-300/30">·</span>
                                  <span className="text-sm font-semibold">{block.title}</span>
                                </div>
                                <p className="mt-0.5 text-[11px] text-emerald-800/80 dark:text-emerald-300/80">
                                  <span className="font-mono-tabular">{block.durationMinutes} min</span>{' '}
                                  · {block.aiReason || 'Cognitive reset enforced between focus blocks.'}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-600/20 bg-white/85 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:border-emerald-400/25 dark:bg-emerald-950/60 dark:text-emerald-300 whitespace-nowrap">
                                <Leaf className="h-3 w-3" />
                                {block.reasonTag}
                              </span>

                              <button
                                type="button"
                                onClick={() => onDeleteBlock(block.id)}
                                aria-label="Remove block"
                                className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-emerald-600/20 text-emerald-800/60 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 dark:border-emerald-400/20 dark:text-emerald-300/60 dark:hover:border-rose-500/40 dark:hover:bg-rose-500/15 dark:hover:text-rose-300 cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      }

                      const diffLabel =
                        sub?.difficulty === 'Hard' ? 'High' : sub?.difficulty || 'Medium';

                      return (
                        <div
                          key={block.id}
                          className="relative overflow-hidden flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[#7C1D35]/12 bg-[#FAF5EE]/90 pl-4 pr-4 py-3.5 hover:-translate-y-0.5 hover:border-[#7C1D35]/24 dark:border-[#F3DDE2]/12 dark:bg-[#160D11]/90 dark:hover:border-[#F3DDE2]/24 transition-all duration-200"
                        >
                          <span className={`absolute left-0 top-0 bottom-0 w-1.5 ${colors.stripeBg}`} />

                          <div className="flex items-start sm:items-center gap-3 min-w-0">
                            <motion.button
                              type="button"
                              whileTap={{ scale: 0.85 }}
                              onClick={() => onToggleBlockComplete(block.id)}
                              aria-label={`Toggle completion for ${block.title}`}
                              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-all duration-200 cursor-pointer mt-0.5 sm:mt-0 ${
                                block.completed
                                  ? 'border-emerald-600 bg-emerald-600 text-white shadow-xs dark:border-emerald-400 dark:bg-emerald-400 dark:text-[#160D11]'
                                  : 'border-[#D5BEC2] bg-[#FFFDF9] hover:border-[#7C1D35] dark:border-[#3E262F] dark:bg-[#211419] dark:hover:border-[#E06B88]'
                              }`}
                            >
                              {block.completed && (
                                <motion.span
                                  initial={{ scale: 0.4, opacity: 0 }}
                                  animate={{ scale: 1, opacity: 1 }}
                                  transition={{ type: 'spring', stiffness: 500, damping: 24 }}
                                >
                                  <Check className="h-3.5 w-3.5 stroke-[3]" />
                                </motion.span>
                              )}
                            </motion.button>

                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-mono-tabular text-xs font-semibold text-[#7C1D35] dark:text-[#E06B88]">
                                  {block.startTime}
                                </span>
                                <span className="text-[#D5BEC2] dark:text-[#3E262F]">·</span>
                                <span
                                  className={`text-sm font-semibold ${
                                    block.completed
                                      ? 'line-through text-[#664851]/60 dark:text-[#C4AAB2]/50'
                                      : 'text-[#2A1219] dark:text-[#FBF5EE]'
                                  }`}
                                >
                                  {block.title}
                                </span>
                              </div>
                              <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-[#664851] dark:text-[#C4AAB2]">
                                <span
                                  className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${colors.badgeClasses}`}
                                >
                                  {sub?.code || 'ENG'}
                                </span>
                                <span className="font-medium text-[#2A1219]/85 dark:text-[#FBF5EE]/85">
                                  {sub?.name || 'Engineering'}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono-tabular">{block.durationMinutes} min</span>
                                <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-mono-tabular font-semibold text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-300">
                                  +{block.xpValue} XP
                                </span>
                                <span
                                  className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${getDifficultyBadgeClasses(
                                    sub?.difficulty || 'Medium'
                                  )}`}
                                >
                                  Difficulty: {diffLabel}
                                </span>
                              </div>
                              {block.aiReason && (
                                <p className="mt-1 text-[11px] text-[#664851]/85 dark:text-[#C4AAB2]/85">
                                  {block.aiReason}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            {priorityScore !== null && (
                              <span
                                title="Heuristic Priority = (Difficulty × Exam Weightage) / Days Until Exam"
                                className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-mono-tabular font-semibold text-amber-800 dark:border-amber-400/35 dark:bg-amber-500/15 dark:text-amber-300 whitespace-nowrap"
                              >
                                AI Priority {priorityScore.toFixed(1)}
                              </span>
                            )}

                            <span
                              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap ${getTagStyle(
                                block.reasonTag,
                                block.type
                              )}`}
                            >
                              {block.reasonTag}
                            </span>

                            {!block.completed && (
                              <button
                                type="button"
                                onClick={() =>
                                  onStartFocus({
                                    subjectId: block.subjectId,
                                    topicId: block.topicId,
                                    blockId: block.id,
                                    title: block.title,
                                    durationMinutes: block.durationMinutes,
                                  })
                                }
                                className="inline-flex items-center gap-1 rounded-lg bg-[#FBEFF2] border border-[#E8C2CC] px-2.5 py-1 text-xs font-semibold text-[#7C1D35] hover:bg-[#7C1D35] hover:text-white dark:bg-[#E06B88]/15 dark:border-[#E06B88]/40 dark:text-[#F299AF] dark:hover:bg-[#E06B88] dark:hover:text-[#160D11] sp-btn-press cursor-pointer"
                              >
                                <Play className="h-3 w-3 fill-current" />
                                <span>Focus</span>
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => onDeleteBlock(block.id)}
                              aria-label="Remove block"
                              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#7C1D35]/12 text-[#664851]/65 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 dark:border-[#F3DDE2]/12 dark:text-[#C4AAB2]/60 dark:hover:border-rose-500/40 dark:hover:bg-rose-500/15 dark:hover:text-rose-300 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-7 gap-4">
          {days.map((dayIdx) => {
            const blocks = sortBlocksChronologically(
              schedule.filter((b) => b.dayIndex === dayIdx)
            );
            const isToday = dayIdx === todayIdx;
            const plannedMins = blocks
              .filter((b) => b.type !== 'break')
              .reduce((acc, b) => acc + b.durationMinutes, 0);

            return (
              <div
                key={dayIdx}
                className={`sp-card p-4 flex flex-col justify-between min-h-[310px] ${
                  isToday ? 'ring-1 ring-[#7C1D35]/35 dark:ring-[#E06B88]/40' : ''
                }`}
              >
                <div>
                  <div className="flex items-center justify-between pb-2.5 border-b border-[#7C1D35]/12 dark:border-[#F3DDE2]/12">
                    <span className="text-sm font-semibold text-[#2A1219] dark:text-[#FBF5EE] flex items-center gap-1.5">
                      <span>{DAY_NAMES[dayIdx]}</span>
                      {isToday && (
                        <span className="h-1.5 w-1.5 rounded-full bg-[#7C1D35] dark:bg-[#E06B88]" />
                      )}
                    </span>
                    <span className="font-mono-tabular text-[11px] font-semibold text-[#7C1D35] dark:text-[#E06B88]">
                      {(plannedMins / 60).toFixed(1)}h
                    </span>
                  </div>

                  <div className="mt-3 space-y-2.5">
                    {blocks.length === 0 ? (
                      <p className="py-8 text-center text-[11px] text-[#664851] dark:text-[#C4AAB2]">
                        Open day
                      </p>
                    ) : (
                      blocks.map((block) => {
                        const sub = subjectMap.get(block.subjectId);
                        const subIdx = subjectIndexMap.get(block.subjectId) ?? 0;
                        const colors = getSubjectColorTokens(sub, subIdx);
                        const isBreak = block.type === 'break';
                        const priorityScore = !isBreak
                          ? getBlockPriorityScore(block, subjects)
                          : null;

                        if (isBreak) {
                          return (
                            <div
                              key={block.id}
                              className="rounded-xl border border-dashed border-emerald-600/35 bg-emerald-50/70 p-2.5 text-xs text-emerald-900 dark:border-emerald-400/25 dark:bg-emerald-950/25 dark:text-emerald-200"
                            >
                              <div className="flex items-center justify-between gap-1">
                                <span className="font-mono-tabular text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                                  {block.startTime}
                                </span>
                                <Coffee className="h-3 w-3 text-emerald-700 dark:text-emerald-300" />
                              </div>
                              <p className="mt-1 font-medium leading-snug">{block.title}</p>
                              <p className="mt-1 text-[10px] text-emerald-800/80 dark:text-emerald-300/80 font-mono-tabular">
                                {block.durationMinutes}m · Break
                              </p>
                            </div>
                          );
                        }

                        return (
                          <div
                            key={block.id}
                            className="relative overflow-hidden rounded-xl border border-[#7C1D35]/12 bg-[#FAF5EE]/90 pl-3 pr-2.5 py-2.5 text-xs dark:border-[#F3DDE2]/12 dark:bg-[#160D11]/90"
                          >
                            <span className={`absolute left-0 top-0 bottom-0 w-1 ${colors.stripeBg}`} />
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-mono-tabular text-[10px] font-semibold text-[#7C1D35] dark:text-[#E06B88]">
                                {block.startTime}
                              </span>
                              <motion.button
                                type="button"
                                whileTap={{ scale: 0.85 }}
                                onClick={() => onToggleBlockComplete(block.id)}
                                className={`h-4 w-4 rounded border flex items-center justify-center cursor-pointer transition-colors ${
                                  block.completed
                                    ? 'bg-emerald-600 border-emerald-600 text-white dark:bg-emerald-400 dark:border-emerald-400 dark:text-[#160D11]'
                                    : 'border-[#D5BEC2] bg-[#FFFDF9] dark:border-[#3E262F] dark:bg-[#211419]'
                                }`}
                              >
                                {block.completed && <Check className="h-3 w-3 stroke-[3]" />}
                              </motion.button>
                            </div>
                            <p
                              className={`mt-1 font-semibold leading-snug ${
                                block.completed
                                  ? 'line-through text-[#664851]/60 dark:text-[#C4AAB2]/50'
                                  : 'text-[#2A1219] dark:text-[#FBF5EE]'
                              }`}
                            >
                              {block.title}
                            </p>
                            <div className="mt-1.5 flex items-center justify-between gap-1 text-[10px] text-[#664851] dark:text-[#C4AAB2] font-mono-tabular">
                              <span className={`font-semibold ${colors.iconTextClasses}`}>
                                {sub?.code}
                              </span>
                              <span>
                                {block.durationMinutes}m
                                {priorityScore !== null ? ` · P${priorityScore.toFixed(0)}` : ''}
                              </span>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
