import { AvailabilitySettings, Difficulty, StudyBlock, Subject } from '../types';
import {
  addDays,
  daysUntil,
  getMondayOfCurrentWeek,
  getTodayDayIndex,
  toISODate,
} from '../data/seedData';

const DIFFICULTY_WEIGHT: Record<Difficulty, number> = {
  Easy: 1,
  Medium: 2,
  Hard: 3,
};

export function computeSubjectPriorityScore(subject: Subject, refDate = new Date()): number {
  const difficultyWeight = DIFFICULTY_WEIGHT[subject.difficulty] ?? 2;
  const daysUntilExam = Math.max(daysUntil(subject.examDate, refDate), 1);
  const raw = (difficultyWeight * subject.weightage) / daysUntilExam;
  return Number(raw.toFixed(1));
}

export function parseTimeToMinutes(timeStr: string): number {
  if (!timeStr) return 8 * 60 + 30;
  const trimmed = timeStr.trim();
  const match12 = trimmed.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (match12) {
    let hours = parseInt(match12[1], 10);
    const mins = parseInt(match12[2], 10);
    const period = match12[3].toUpperCase();
    if (period === 'PM' && hours !== 12) hours += 12;
    if (period === 'AM' && hours === 12) hours = 0;
    return hours * 60 + mins;
  }
  const match24 = trimmed.match(/^(\d{1,2}):(\d{2})$/);
  if (match24) {
    const hours = parseInt(match24[1], 10);
    const mins = parseInt(match24[2], 10);
    return hours * 60 + mins;
  }
  return 8 * 60 + 30;
}

export function formatMinutesToTime(totalMinutes: number): string {
  const normalized = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const hours24 = Math.floor(normalized / 60);
  const mins = normalized % 60;
  const period = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${String(hours12).padStart(2, '0')}:${String(mins).padStart(2, '0')} ${period}`;
}

export function getPeakAnchorMinutes(peak: AvailabilitySettings['peakEnergy']): number {
  if (peak === 'morning') return 8 * 60 + 30;
  if (peak === 'afternoon') return 13 * 60 + 30;
  return 20 * 60;
}

export function sortBlocksChronologically(blocks: StudyBlock[]): StudyBlock[] {
  return [...blocks].sort((a, b) => {
    if (a.dayIndex !== b.dayIndex) return a.dayIndex - b.dayIndex;
    const diff = parseTimeToMinutes(a.startTime) - parseTimeToMinutes(b.startTime);
    if (diff !== 0) return diff;
    if (a.completed !== b.completed) return a.completed ? -1 : 1;
    if (a.type === 'break' && b.type !== 'break') return -1;
    if (a.type !== 'break' && b.type === 'break') return 1;
    return (b.priorityScore ?? 0) - (a.priorityScore ?? 0);
  });
}

export function normalizeScheduleChronologically(
  blocks: StudyBlock[],
  availability: AvailabilitySettings
): StudyBlock[] {
  const anchorMins = getPeakAnchorMinutes(availability.peakEnergy);
  const normalized: StudyBlock[] = [];

  for (let dayIdx = 0; dayIdx < 7; dayIdx++) {
    const dayBlocks = sortBlocksChronologically(blocks.filter((b) => b.dayIndex === dayIdx));
    let cursorMins = anchorMins;

    dayBlocks.forEach((blk, idx) => {
      const parsed = blk.startTime ? parseTimeToMinutes(blk.startTime) : cursorMins;
      const startMins = idx === 0 ? Math.max(parsed, anchorMins) : Math.max(parsed, cursorMins);
      const duration = Math.max(5, blk.durationMinutes || 30);

      normalized.push({
        ...blk,
        startTime: formatMinutesToTime(startMins),
      });

      cursorMins = startMins + duration;
    });
  }

  return sortBlocksChronologically(normalized);
}

/**
 * Inserts Mandatory 10-min Recovery Break cards locally between consecutive study sessions
 * on every day with 2+ study blocks, and normalizes timestamps around peak energy hours.
 */
export function insertMandatoryBreaks(
  blocks: StudyBlock[],
  availability: AvailabilitySettings
): StudyBlock[] {
  const monday = getMondayOfCurrentWeek();
  const anchorMins = getPeakAnchorMinutes(availability.peakEnergy);
  const breakMins = availability.breakMinutes || 10;
  const shouldInsertBreaks = availability.burnoutGuardrail !== false && breakMins > 0;
  const result: StudyBlock[] = [];

  for (let dayIdx = 0; dayIdx < 7; dayIdx++) {
    const dayDateStr = toISODate(addDays(monday, dayIdx));
    // Keep only non-break study/revision blocks (strip stale breaks so breaks stay 1:1 between sessions)
    const studyBlocks = sortBlocksChronologically(
      blocks.filter((b) => b.dayIndex === dayIdx && b.type !== 'break')
    );

    if (studyBlocks.length === 0) continue;

    let cursorMins = anchorMins;
    studyBlocks.forEach((blk, idx) => {
      if (idx > 0 && shouldInsertBreaks) {
        const breakStart = cursorMins;
        result.push({
          id: `blk-brk-${dayIdx}-${idx}`,
          dayIndex: dayIdx,
          dateStr: blk.dateStr || dayDateStr,
          startTime: formatMinutesToTime(breakStart),
          subjectId: blk.subjectId,
          title: `Mandatory ${breakMins}-min Recovery Break`,
          durationMinutes: breakMins,
          type: 'break',
          reasonTag: 'Burnout Guardrail',
          aiReason: `Enforces a ${breakMins}-minute cognitive reset between focus sessions.`,
          completed: false,
          xpValue: 0,
        });
        cursorMins = breakStart + breakMins;
      }

      const sessionStart = cursorMins;
      const duration = blk.completed
        ? Math.max(10, blk.durationMinutes || 45)
        : availability.burnoutGuardrail
        ? Math.min(Math.max(15, blk.durationMinutes || 45), availability.maxSessionMinutes)
        : Math.max(15, blk.durationMinutes || 45);

      result.push({
        ...blk,
        dateStr: blk.dateStr || dayDateStr,
        startTime: formatMinutesToTime(sessionStart),
        durationMinutes: duration,
      });

      cursorMins = sessionStart + duration;
    });
  }

  return normalizeScheduleChronologically(result, availability);
}

/**
 * Deterministic local priority-weighted 7-day timetable generator.
 * Sorts subjects by heuristic priority (daysUntil, weightage, difficulty),
 * anchors high-priority sessions into getPeakAnchorMinutes, inserts mandatory
 * recovery breaks, and normalizes the Monday–Sunday timetable instantly.
 */
export function buildLocalPrioritySchedule(
  subjects: Subject[],
  availability: AvailabilitySettings,
  existingSchedule: StudyBlock[] = []
): {
  schedule: StudyBlock[];
  strategySummary: string;
} {
  const monday = getMondayOfCurrentWeek();
  const todayIdx = getTodayDayIndex();
  const anchorMins = getPeakAnchorMinutes(availability.peakEnergy);
  const completedExisting = existingSchedule.filter((b) => b.completed && b.type !== 'break');

  const rankedSubjects = [...subjects]
    .map((s) => ({
      subject: s,
      score: computeSubjectPriorityScore(s),
      days: Math.max(daysUntil(s.examDate), 1),
    }))
    .sort((a, b) => b.score - a.score);

  let pendingPool = rankedSubjects.flatMap(({ subject, score, days }) =>
    subject.topics
      .filter((t) => !t.completed)
      .map((topic) => ({
        subject,
        topicId: topic.id as string | undefined,
        title: topic.title,
        estimatedMinutes: topic.estimatedMinutes,
        score,
        days,
        isRevision: false,
      }))
  );

  // If all topics are already checked off, schedule spaced revision blocks across top subjects
  if (pendingPool.length === 0 && rankedSubjects.length > 0) {
    pendingPool = rankedSubjects.slice(0, 4).map(({ subject, score, days }) => ({
      subject,
      topicId: subject.topics[0]?.id,
      title: `${subject.code} High-Yield Exam Revision`,
      estimatedMinutes: Math.min(45, availability.maxSessionMinutes),
      score,
      days,
      isRevision: true,
    }));
  }

  const usedMinutes: Record<number, number> = {};
  const dayBlockCount: Record<number, number> = {};
  for (let d = 0; d < 7; d++) {
    const completedOnDay = completedExisting.filter((b) => b.dayIndex === d);
    usedMinutes[d] = completedOnDay.reduce((sum, b) => sum + b.durationMinutes, 0);
    dayBlockCount[d] = completedOnDay.length;
  }

  const generated: StudyBlock[] = [...completedExisting];
  const orderedDays: number[] = [];
  for (let offset = 0; offset < 7; offset++) {
    orderedDays.push((todayIdx + offset) % 7);
  }

  const peakLabel =
    availability.peakEnergy === 'morning'
      ? 'AM'
      : availability.peakEnergy === 'afternoon'
      ? 'PM'
      : 'Night';

  let topicCursor = 0;
  for (const dayIdx of orderedDays) {
    const capMins = (availability.dailyHours[dayIdx] ?? 3) * 60;
    let sessionsAddedToday = 0;

    while (pendingPool.length > 0) {
      const item = pendingPool[topicCursor % pendingPool.length];
      // Once all unique topics are scheduled once, allow up to 2 spaced revisions per day if capacity remains
      if (topicCursor >= pendingPool.length && sessionsAddedToday >= 2) {
        break;
      }

      const sessionMins = availability.burnoutGuardrail
        ? Math.min(item.estimatedMinutes || 45, availability.maxSessionMinutes)
        : item.estimatedMinutes || 45;

      if (usedMinutes[dayIdx] + sessionMins > capMins) {
        break;
      }

      const isUrgent = item.days <= 5;
      const isSpacedRevision = item.isRevision || topicCursor >= pendingPool.length;
      const slotOffset = dayBlockCount[dayIdx] * (sessionMins + (availability.breakMinutes || 10));

      generated.push({
        id: `blk-local-${dayIdx}-${dayBlockCount[dayIdx]}-${topicCursor}`,
        dayIndex: dayIdx,
        dateStr: toISODate(addDays(monday, dayIdx)),
        startTime: formatMinutesToTime(anchorMins + slotOffset),
        subjectId: item.subject.id,
        topicId: item.topicId,
        title: isSpacedRevision && topicCursor >= pendingPool.length
          ? `${item.title} (Spaced Review)`
          : item.title,
        durationMinutes: sessionMins,
        type: isSpacedRevision ? 'revision' : 'study',
        reasonTag: isUrgent
          ? `High Priority · Exam in ${item.days}d`
          : isSpacedRevision
          ? 'Spaced Revision'
          : `Peak Focus (${peakLabel})`,
        aiReason: `Priority ${item.score} (${item.subject.code}, ${item.subject.weightage}% weight, ${item.days}d left) anchored to ${availability.peakEnergy} peak hours.`,
        priorityScore: item.score,
        completed: false,
        xpValue: sessionMins >= 45 ? 50 : 40,
      });

      usedMinutes[dayIdx] += sessionMins;
      dayBlockCount[dayIdx] += 1;
      sessionsAddedToday += 1;
      topicCursor += 1;

      if (sessionsAddedToday >= 3) break;
    }
  }

  const normalized = insertMandatoryBreaks(generated, availability);
  const top = rankedSubjects[0];
  return {
    schedule: normalized,
    strategySummary: top
      ? `Prioritized ${top.subject.code} (Score ${top.score}, exam in ${top.days}d) in ${availability.peakEnergy} peak slots with ${availability.breakMinutes}-min recovery breaks.`
      : `Balanced 7-day plan scheduled in ${availability.peakEnergy} peak slots.`,
  };
}

export const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const DAY_FULL_NAMES = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

export function getScholarInfo(xp: number): {
  level: number;
  title: string;
  nextLevelXp: number;
  progressPct: number;
} {
  if (xp < 100) {
    return { level: 1, title: 'Freshman Planner', nextLevelXp: 100, progressPct: Math.min(100, xp) };
  }
  if (xp < 250) {
    return {
      level: 2,
      title: 'Scholar Level 2',
      nextLevelXp: 250,
      progressPct: Math.round(((xp - 100) / 150) * 100),
    };
  }
  if (xp < 450) {
    return {
      level: 3,
      title: 'Scholar Level 3',
      nextLevelXp: 450,
      progressPct: Math.round(((xp - 250) / 200) * 100),
    };
  }
  if (xp < 700) {
    return {
      level: 4,
      title: 'Dean’s List Tactician',
      nextLevelXp: 700,
      progressPct: Math.round(((xp - 450) / 250) * 100),
    };
  }
  const level = 5 + Math.floor((xp - 700) / 300);
  const base = 700 + (level - 5) * 300;
  return {
    level,
    title: `Grand Scholar Lv.${level}`,
    nextLevelXp: base + 300,
    progressPct: Math.round(((xp - base) / 300) * 100),
  };
}

export function getGreetingPhrase(date = new Date()): string {
  const hour = date.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function formatHeaderDate(date = new Date()): string {
  return date.toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

export function getPeakSlotTimes(peak: AvailabilitySettings['peakEnergy']): string[] {
  if (peak === 'morning') {
    return ['08:30 AM', '09:25 AM', '10:20 AM', '11:15 AM', '05:30 PM', '06:30 PM'];
  }
  if (peak === 'afternoon') {
    return ['01:30 PM', '02:25 PM', '03:20 PM', '04:15 PM', '06:30 PM', '07:30 PM'];
  }
  return ['08:00 PM', '08:55 PM', '09:50 PM', '10:45 PM', '04:30 PM', '05:30 PM'];
}

export function getNextBestAction(
  subjects: Subject[],
  schedule: StudyBlock[],
  todayIdx: number
): {
  title: string;
  subject: Subject | undefined;
  topicId?: string;
  blockId?: string;
  durationMinutes: number;
  reason: string;
} {
  const subjectMap = new Map(subjects.map((s) => [s.id, s]));
  const pendingToday = schedule
    .filter((b) => b.dayIndex === todayIdx && !b.completed && b.type !== 'break')
    .sort((a, b) => {
      const subA = subjectMap.get(a.subjectId);
      const subB = subjectMap.get(b.subjectId);
      const dA = subA ? daysUntil(subA.examDate) : 99;
      const dB = subB ? daysUntil(subB.examDate) : 99;
      return dA - dB;
    });

  if (pendingToday.length > 0) {
    const top = pendingToday[0];
    const sub = subjectMap.get(top.subjectId);
    const days = sub ? daysUntil(sub.examDate) : null;
    return {
      title: top.title,
      subject: sub,
      topicId: top.topicId,
      blockId: top.id,
      durationMinutes: top.durationMinutes,
      reason:
        days !== null && days >= 0
          ? `${sub?.examTitle || 'Exam'} in ${days === 0 ? 'today' : `${days} days`}`
          : top.reasonTag,
    };
  }

  const sortedSubs = [...subjects].sort(
    (a, b) => daysUntil(a.examDate) - daysUntil(b.examDate)
  );
  for (const sub of sortedSubs) {
    const topic = sub.topics.find((t) => !t.completed);
    if (topic) {
      const d = daysUntil(sub.examDate);
      return {
        title: topic.title,
        subject: sub,
        topicId: topic.id,
        durationMinutes: topic.estimatedMinutes,
        reason: `${sub.examTitle} in ${Math.max(0, d)} days`,
      };
    }
  }

  const firstSub = sortedSubs[0];
  return {
    title: 'Cumulative Spaced Revision Session',
    subject: firstSub,
    durationMinutes: 45,
    reason: 'All topics mastered — keep retention sharp',
  };
}

export function replanMissedDay(
  schedule: StudyBlock[],
  availability: AvailabilitySettings,
  todayIdx: number
): {
  updatedSchedule: StudyBlock[];
  movedCount: number;
  targetDays: string[];
} {
  const monday = getMondayOfCurrentWeek();
  const anchorMins = getPeakAnchorMinutes(availability.peakEnergy);

  const blocksToMove = schedule
    .filter((b) => b.dayIndex === todayIdx && !b.completed && b.type !== 'break')
    .sort((a, b) => (b.priorityScore ?? 0) - (a.priorityScore ?? 0));

  if (blocksToMove.length === 0) {
    return { updatedSchedule: schedule, movedCount: 0, targetDays: [] };
  }

  const candidateDays: number[] = [];
  for (let d = todayIdx + 1; d < 7; d++) {
    candidateDays.push(d);
  }
  if (candidateDays.length === 0) {
    for (let d = 0; d < todayIdx; d++) {
      candidateDays.push(d);
    }
  }

  const usedMinutes: Record<number, number> = {};
  for (let d = 0; d < 7; d++) {
    usedMinutes[d] = schedule
      .filter((b) => b.dayIndex === d && b.type !== 'break' && !(b.dayIndex === todayIdx && !b.completed))
      .reduce((acc, b) => acc + b.durationMinutes, 0);
  }

  const movedIds = new Set(blocksToMove.map((b) => b.id));
  const targetDaySet = new Set<string>();
  const movedBlocks: StudyBlock[] = [];

  for (const blk of blocksToMove) {
    let assignedDay = candidateDays[0] ?? (todayIdx + 1) % 7;
    for (const d of candidateDays) {
      const cap = (availability.dailyHours[d] ?? 3) * 60;
      if (usedMinutes[d] + blk.durationMinutes <= cap) {
        assignedDay = d;
        break;
      }
    }

    const capForAssigned = (availability.dailyHours[assignedDay] ?? 3) * 60;
    if (usedMinutes[assignedDay] + blk.durationMinutes > capForAssigned && candidateDays.length > 0) {
      assignedDay = [...candidateDays].sort(
        (a, b) =>
          usedMinutes[a] -
          (availability.dailyHours[a] ?? 3) * 60 -
          (usedMinutes[b] - (availability.dailyHours[b] ?? 3) * 60)
      )[0];
    }

    const existingCountOnDay =
      schedule.filter((b) => b.dayIndex === assignedDay && b.type !== 'break').length +
      movedBlocks.filter((b) => b.dayIndex === assignedDay).length;

    usedMinutes[assignedDay] += blk.durationMinutes;
    targetDaySet.add(DAY_NAMES[assignedDay]);

    movedBlocks.push({
      ...blk,
      dayIndex: assignedDay,
      dateStr: toISODate(addDays(monday, assignedDay)),
      startTime: formatMinutesToTime(anchorMins + existingCountOnDay * 55),
      reasonTag: 'Replanned · Capacity Fit',
      aiReason: `Balanced into ${DAY_NAMES[assignedDay]} spare capacity under your ${
        availability.dailyHours[assignedDay] ?? 3
      }h daily limit.`,
    });
  }

  const remaining = schedule.filter((b) => {
    if (movedIds.has(b.id)) return false;
    if (b.dayIndex === todayIdx && b.type === 'break' && !b.completed) return false;
    return true;
  });

  return {
    updatedSchedule: insertMandatoryBreaks([...remaining, ...movedBlocks], availability),
    movedCount: movedBlocks.length,
    targetDays: Array.from(targetDaySet),
  };
}

export function optimizeScheduleByAvailability(
  schedule: StudyBlock[],
  availability: AvailabilitySettings,
  subjects: Subject[]
): StudyBlock[] {
  const subjectMap = new Map(subjects.map((s) => [s.id, s]));
  const peakLabel =
    availability.peakEnergy === 'morning'
      ? 'AM'
      : availability.peakEnergy === 'afternoon'
      ? 'PM'
      : 'Night';

  const updated = schedule
    .filter((b) => b.type !== 'break' || b.completed)
    .map((block) => {
      if (block.completed || block.type === 'break') return block;
      const sub = subjectMap.get(block.subjectId);
      const isHard = sub?.difficulty === 'Hard';
      const cappedDuration = availability.burnoutGuardrail
        ? Math.min(block.durationMinutes, availability.maxSessionMinutes)
        : block.durationMinutes;
      return {
        ...block,
        durationMinutes: cappedDuration,
        reasonTag: isHard ? `Peak Focus (${peakLabel})` : block.reasonTag,
      };
    });

  return insertMandatoryBreaks(updated, availability);
}
