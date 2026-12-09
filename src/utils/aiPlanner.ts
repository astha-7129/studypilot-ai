import {
  AiTopicExplanation,
  AvailabilitySettings,
  ParsedSyllabusUnit,
  StudyBlock,
  Subject,
} from '../types';
import {
  addDays,
  daysUntil,
  getMondayOfCurrentWeek,
  getTodayDayIndex,
  toISODate,
} from '../data/seedData';
import {
  buildLocalPrioritySchedule,
  computeSubjectPriorityScore,
  DAY_NAMES,
  formatMinutesToTime,
  getPeakAnchorMinutes,
  insertMandatoryBreaks,
  normalizeScheduleChronologically,
  parseTimeToMinutes,
  replanMissedDay,
  sortBlocksChronologically,
} from './planner';

export {
  formatMinutesToTime,
  getPeakAnchorMinutes,
  insertMandatoryBreaks,
  normalizeScheduleChronologically,
  parseTimeToMinutes,
  sortBlocksChronologically,
};

export interface PlannerPreferences {
  focusGoal?: string;
  includeSpacedRevision?: boolean;
}

const GEMINI_TIMEOUT_MS = 4000;

/**
 * Strict 4-second Promise.race + AbortController timeout wrapper.
 * Ensures slow networks or cold endpoints never hang the Weekly Plan UI.
 */
async function postJsonWithTimeout<T>(
  url: string,
  payload: unknown,
  timeoutMs = GEMINI_TIMEOUT_MS
): Promise<T> {
  const controller = new AbortController();
  let timerId: ReturnType<typeof setTimeout> | undefined;

  const timeoutPromise = new Promise<never>((_, reject) => {
    timerId = setTimeout(() => {
      controller.abort();
      reject(new Error(`Request to ${url} timed out after ${timeoutMs}ms`));
    }, timeoutMs);
  });

  const requestPromise = (async () => {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return (await res.json()) as T;
  })();

  try {
    return await Promise.race([requestPromise, timeoutPromise]);
  } finally {
    if (timerId !== undefined) {
      clearTimeout(timerId);
    }
  }
}

export function computePriorityScore(subject: Subject, refDate = new Date()): number {
  return computeSubjectPriorityScore(subject, refDate);
}

export function getBlockPriorityScore(block: StudyBlock, subjects: Subject[]): number {
  if (typeof block.priorityScore === 'number' && !Number.isNaN(block.priorityScore)) {
    return block.priorityScore;
  }
  const sub = subjects.find((s) => s.id === block.subjectId);
  return sub ? computePriorityScore(sub) : 10;
}

/**
 * 1. Hybrid AI 7-Day Schedule Generator
 * - Sends compact token-efficient subject & daily minute budget payload
 * - Enforces strict 4-second timeout via Promise.race
 * - Inserts Mandatory Recovery Breaks & normalizes timestamps locally in planner.ts
 * - Falls back seamlessly to deterministic priority-weighted schedule on timeout/missing key
 */
export async function generateAISchedule(
  subjects: Subject[],
  availability: AvailabilitySettings,
  _preferences: PlannerPreferences = {},
  existingSchedule: StudyBlock[] = []
): Promise<{
  schedule: StudyBlock[];
  strategySummary: string;
  usedFallback: boolean;
}> {
  const monday = getMondayOfCurrentWeek();
  const todayIdx = getTodayDayIndex();
  const anchorMins = getPeakAnchorMinutes(availability.peakEnergy);
  const completedExisting = existingSchedule.filter((b) => b.completed && b.type !== 'break');

  const compactSubjects = [...subjects]
    .map((s) => ({
      subjectId: s.id,
      name: s.name,
      daysUntilExam: Math.max(daysUntil(s.examDate), 1),
      weightage: s.weightage,
      difficulty: s.difficulty,
      priorityScore: computePriorityScore(s),
      pendingTopics: s.topics
        .filter((t) => !t.completed)
        .slice(0, 6)
        .map((t) => ({
          title: t.title,
          mins: t.estimatedMinutes,
        })),
    }))
    .sort((a, b) => b.priorityScore - a.priorityScore);

  const dailyMinutes = [0, 1, 2, 3, 4, 5, 6].map((d) => {
    const cap = (availability.dailyHours[d] ?? 3) * 60;
    const done = completedExisting
      .filter((b) => b.dayIndex === d)
      .reduce((sum, b) => sum + b.durationMinutes, 0);
    return Math.max(0, cap - done);
  });

  try {
    const data = await postJsonWithTimeout<{
      strategySummary?: string;
      blocks?: Array<{
        subjectId: string;
        title: string;
        dayIndex: number;
        durationMinutes: number;
        priorityScore: number;
        isPeakFocus: boolean;
      }>;
    }>('/api/ai-schedule', {
      subjects: compactSubjects,
      dailyMinutes,
      maxSessionMinutes: availability.burnoutGuardrail ? availability.maxSessionMinutes : 60,
      peakEnergy: availability.peakEnergy,
      todayIdx,
    });

    if (!Array.isArray(data.blocks) || data.blocks.length === 0) {
      throw new Error('Empty AI schedule returned.');
    }

    const subjectMap = new Map(subjects.map((s) => [s.id, s]));
    const usedDayMinutes: Record<number, number> = {};
    for (let d = 0; d < 7; d++) {
      usedDayMinutes[d] = completedExisting
        .filter((b) => b.dayIndex === d)
        .reduce((sum, b) => sum + b.durationMinutes, 0);
    }

    // Order peak-focus & higher-priority blocks first within each day so anchor slots go to top priorities
    const sortedCompact = [...data.blocks].sort((a, b) => {
      const dayDiff = (a.dayIndex ?? todayIdx) - (b.dayIndex ?? todayIdx);
      if (dayDiff !== 0) return dayDiff;
      if (Boolean(a.isPeakFocus) !== Boolean(b.isPeakFocus)) return a.isPeakFocus ? -1 : 1;
      return (b.priorityScore ?? 0) - (a.priorityScore ?? 0);
    });

    const peakLabel =
      availability.peakEnergy === 'morning'
        ? 'AM'
        : availability.peakEnergy === 'afternoon'
        ? 'PM'
        : 'Night';

    const daySlotCounter: Record<number, number> = {};
    const mappedBlocks: StudyBlock[] = [...completedExisting];

    sortedCompact.forEach((rawBlk, idx) => {
      const dayIdx = Math.min(6, Math.max(0, Math.round(rawBlk.dayIndex ?? todayIdx)));
      const sub = subjectMap.get(rawBlk.subjectId) ?? subjects[0];
      if (!sub) return;

      const duration = availability.burnoutGuardrail
        ? Math.min(Math.max(15, rawBlk.durationMinutes || 45), availability.maxSessionMinutes)
        : Math.max(15, rawBlk.durationMinutes || 45);

      const capMins = (availability.dailyHours[dayIdx] ?? 3) * 60;
      if (usedDayMinutes[dayIdx] + duration > capMins + 15) {
        return;
      }
      usedDayMinutes[dayIdx] += duration;

      const normalizedTitle = (rawBlk.title || '').trim().toLowerCase();
      const matchedTopic = sub.topics.find(
        (t) =>
          t.title.toLowerCase() === normalizedTitle ||
          normalizedTitle.includes(t.title.toLowerCase().slice(0, 18))
      );

      const heuristicScore =
        typeof rawBlk.priorityScore === 'number' && rawBlk.priorityScore > 0
          ? Number(rawBlk.priorityScore.toFixed(1))
          : computePriorityScore(sub);

      const daysLeft = Math.max(daysUntil(sub.examDate), 1);
      const slotIndex = daySlotCounter[dayIdx] ?? 0;
      daySlotCounter[dayIdx] = slotIndex + 1;

      mappedBlocks.push({
        id: `blk-gemini-${dayIdx}-${idx}-${Date.now()}`,
        dayIndex: dayIdx,
        dateStr: toISODate(addDays(monday, dayIdx)),
        startTime: formatMinutesToTime(anchorMins + slotIndex * 55),
        subjectId: sub.id,
        topicId: matchedTopic?.id,
        title: rawBlk.title || matchedTopic?.title || `${sub.name} Focus Session`,
        durationMinutes: duration,
        type: 'study',
        reasonTag: rawBlk.isPeakFocus
          ? `Peak Focus (${peakLabel})`
          : daysLeft <= 5
          ? `High Priority · Exam in ${daysLeft}d`
          : 'AI Scheduled',
        aiReason: `Priority ${heuristicScore} (${sub.code}, exam in ${daysLeft}d) scheduled in ${availability.peakEnergy} cadence.`,
        priorityScore: heuristicScore,
        completed: false,
        xpValue: duration >= 45 ? 50 : 40,
      });
    });

    if (mappedBlocks.length <= completedExisting.length) {
      throw new Error('No valid blocks after constraint validation.');
    }

    return {
      schedule: insertMandatoryBreaks(mappedBlocks, availability),
      strategySummary:
        data.strategySummary ||
        'Generated balanced 7-day plan optimized around exam urgency and peak energy.',
      usedFallback: false,
    };
  } catch {
    const fallback = buildLocalPrioritySchedule(subjects, availability, existingSchedule);
    return {
      schedule: fallback.schedule,
      strategySummary: fallback.strategySummary,
      usedFallback: true,
    };
  }
}

/**
 * 2. Hybrid AI Auto-Replan for Missed Tasks
 * - Strict 4-second timeout via Promise.race
 * - Inserts breaks & normalizes timestamps locally via planner.ts
 * - Falls back seamlessly to deterministic replanMissedDay on timeout/missing key
 */
export async function replanMissedTasks(
  currentPlan: StudyBlock[],
  subjects: Subject[],
  availability: AvailabilitySettings
): Promise<{
  updatedSchedule: StudyBlock[];
  movedCount: number;
  targetDays: string[];
  summaryMessage: string;
  usedFallback: boolean;
}> {
  const todayIdx = getTodayDayIndex();
  const monday = getMondayOfCurrentWeek();
  const anchorMins = getPeakAnchorMinutes(availability.peakEnergy);

  const missedBlocks = currentPlan.filter(
    (b) => b.dayIndex === todayIdx && !b.completed && b.type !== 'break'
  );

  if (missedBlocks.length === 0) {
    return {
      updatedSchedule: currentPlan,
      movedCount: 0,
      targetDays: [],
      summaryMessage: 'All of today’s study blocks are already completed! Nothing to shift.',
      usedFallback: false,
    };
  }

  const usedPerDay: Record<number, number> = {};
  const daySpareMinutes = [0, 1, 2, 3, 4, 5, 6].map((d) => {
    const used = currentPlan
      .filter(
        (b) =>
          b.dayIndex === d &&
          b.type !== 'break' &&
          !(b.dayIndex === todayIdx && !b.completed)
      )
      .reduce((sum, b) => sum + b.durationMinutes, 0);
    usedPerDay[d] = used;
    const cap = (availability.dailyHours[d] ?? 3) * 60;
    return Math.max(0, cap - used);
  });

  try {
    const data = await postJsonWithTimeout<{
      summaryMessage?: string;
      redistributedBlocks?: Array<{
        blockId: string;
        newDayIndex: number;
        isPeakFocus: boolean;
      }>;
    }>('/api/replan-missed', {
      missedBlocks: missedBlocks.map((b) => ({
        blockId: b.id,
        subjectId: b.subjectId,
        durationMinutes: b.durationMinutes,
        priorityScore: getBlockPriorityScore(b, subjects),
      })),
      daySpareMinutes,
      peakEnergy: availability.peakEnergy,
      todayIdx,
    });

    if (!Array.isArray(data.redistributedBlocks) || data.redistributedBlocks.length === 0) {
      throw new Error('No redistributed blocks returned.');
    }

    const remap = new Map(data.redistributedBlocks.map((r) => [r.blockId, r]));
    const movedIds = new Set(missedBlocks.map((b) => b.id));
    const targetDaySet = new Set<string>();
    const peakLabel =
      availability.peakEnergy === 'morning'
        ? 'AM'
        : availability.peakEnergy === 'afternoon'
        ? 'PM'
        : 'Night';

    const movedBlocks: StudyBlock[] = missedBlocks.map((blk, idx) => {
      const aiMove = remap.get(blk.id);
      let targetDay =
        aiMove && aiMove.newDayIndex >= 0 && aiMove.newDayIndex <= 6 && aiMove.newDayIndex !== todayIdx
          ? Math.round(aiMove.newDayIndex)
          : (todayIdx + 1) % 7;

      const cap = (availability.dailyHours[targetDay] ?? 3) * 60;
      if ((usedPerDay[targetDay] ?? 0) + blk.durationMinutes > cap) {
        const bestAlt = [0, 1, 2, 3, 4, 5, 6]
          .filter((d) => d !== todayIdx)
          .sort(
            (a, b) =>
              (usedPerDay[a] ?? 0) -
              (availability.dailyHours[a] ?? 3) * 60 -
              ((usedPerDay[b] ?? 0) - (availability.dailyHours[b] ?? 3) * 60)
          )[0];
        if (bestAlt !== undefined) targetDay = bestAlt;
      }

      usedPerDay[targetDay] = (usedPerDay[targetDay] ?? 0) + blk.durationMinutes;
      targetDaySet.add(DAY_NAMES[targetDay]);

      return {
        ...blk,
        dayIndex: targetDay,
        dateStr: toISODate(addDays(monday, targetDay)),
        startTime: formatMinutesToTime(anchorMins + (idx + 1) * 55),
        reasonTag: aiMove?.isPeakFocus ? `Replanned · Peak (${peakLabel})` : 'AI Replanned',
        aiReason: `Shifted to ${DAY_NAMES[targetDay]} to protect your ${
          availability.dailyHours[targetDay] ?? 3
        }h daily limit.`,
        priorityScore: getBlockPriorityScore(blk, subjects),
      };
    });

    const remaining = currentPlan.filter((b) => {
      if (movedIds.has(b.id)) return false;
      if (b.dayIndex === todayIdx && b.type === 'break' && !b.completed) return false;
      return true;
    });

    return {
      updatedSchedule: insertMandatoryBreaks([...remaining, ...movedBlocks], availability),
      movedCount: movedBlocks.length,
      targetDays: Array.from(targetDaySet),
      summaryMessage:
        data.summaryMessage ||
        `AI redistributed ${movedBlocks.length} tasks across ${Array.from(targetDaySet).join(', ')} without overloading any day.`,
      usedFallback: false,
    };
  } catch {
    const fallback = replanMissedDay(currentPlan, availability, todayIdx);
    const enriched = fallback.updatedSchedule.map((b) =>
      b.type === 'break'
        ? b
        : {
            ...b,
            priorityScore: getBlockPriorityScore(b, subjects),
          }
    );
    return {
      updatedSchedule: insertMandatoryBreaks(enriched, availability),
      movedCount: fallback.movedCount,
      targetDays: fallback.targetDays,
      summaryMessage: `Auto-Replanned ${fallback.movedCount} unfinished task${
        fallback.movedCount > 1 ? 's' : ''
      } across ${fallback.targetDays.join(', ')} within your daily hour limits.`,
      usedFallback: true,
    };
  }
}

/**
 * 3. AI Syllabus Parser (with 4-second timeout & deterministic fallback)
 */
function deterministicSyllabusParse(rawText: string): ParsedSyllabusUnit[] {
  const lines = rawText
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  const units: ParsedSyllabusUnit[] = [];
  let currentUnit: ParsedSyllabusUnit = {
    unitTitle: 'Unit 1: Core Concepts',
    topics: [],
  };

  for (const line of lines) {
    const isHeading = /^(unit|module|chapter|part)\s*\d*[:.\-]?/i.test(line) || line.endsWith(':');
    if (isHeading && line.length < 90) {
      if (currentUnit.topics.length > 0) {
        units.push(currentUnit);
      }
      currentUnit = {
        unitTitle: line.replace(/:$/, ''),
        topics: [],
      };
    } else {
      const cleaned = line.replace(/^[-*•\d.)]+\s*/, '').trim();
      if (cleaned.length >= 4) {
        currentUnit.topics.push({
          title: cleaned,
          estimatedMinutes: cleaned.length > 42 ? 45 : 35,
        });
      }
    }
  }

  if (currentUnit.topics.length > 0) {
    units.push(currentUnit);
  }
  return units.length > 0
    ? units
    : [
        {
          unitTitle: 'Unit 1: Extracted Topics',
          topics: [{ title: rawText.trim().slice(0, 65), estimatedMinutes: 45 }],
        },
      ];
}

export async function parseSyllabusWithAI(
  rawText: string,
  subjectName = 'Engineering Subject'
): Promise<{ units: ParsedSyllabusUnit[]; usedFallback: boolean }> {
  try {
    const data = await postJsonWithTimeout<{ units?: ParsedSyllabusUnit[] }>(
      '/api/parse-syllabus',
      {
        subjectName,
        rawText,
      }
    );
    if (!Array.isArray(data.units) || data.units.length === 0) {
      throw new Error('No units returned.');
    }
    return { units: data.units, usedFallback: false };
  } catch {
    return {
      units: deterministicSyllabusParse(rawText),
      usedFallback: true,
    };
  }
}

/**
 * 4. AI Topic Revision Brief (with 4-second timeout & deterministic fallback)
 */
export async function explainTopicWithAI(
  subject: string,
  topic: string,
  difficulty = 'Medium',
  examContext?: string
): Promise<AiTopicExplanation> {
  try {
    const data = await postJsonWithTimeout<AiTopicExplanation>('/api/explain-topic', {
      subject,
      topic,
      difficulty,
      examContext,
    });
    if (!data.summary || !Array.isArray(data.revisionBullets) || !Array.isArray(data.mcqs)) {
      throw new Error('Malformed explanation payload.');
    }
    return {
      ...data,
      usedFallback: false,
    };
  } catch {
    return {
      summary: `${topic} is a foundational concept in ${subject} frequently tested through multi-step derivations and numerical problem-solving in B.Tech 1st-year exams.`,
      revisionBullets: [
        `State the formal governing definitions, boundary conditions, and physical/mathematical assumptions behind ${topic}.`,
        `Keep SI units or variable types consistent before substituting values into multi-part equations.`,
        `Master the standard derivation sequence so you can quickly recover intermediate steps under exam time pressure.`,
        `Practice edge cases (zero initial conditions, limiting behavior, and symmetry reductions) often used in 2-mark objective questions.`,
        `Verify final answers using dimensional analysis or simple numerical sanity checks.`,
      ],
      keyFormulas: [
        'Primary governing relation: identify knowns → isolate unknown variable',
        'Boundary & limiting check: evaluate at t = 0 and steady-state limits',
      ],
      examTip: `Always draw a clean labeled diagram or state your coordinate sign convention first—university examiners award partial step marks for clear setup.`,
      mcqs: [
        {
          question: `When solving a 1st-year university numerical on ${topic}, what should be verified before substituting numbers into the final formula?`,
          options: [
            'Convert all given parameters to consistent SI / base units and check assumptions',
            'Round intermediate constants to 1 significant figure immediately',
            'Ignore boundary conditions until the final step',
            'Assume all variables are dimensionless',
          ],
          correctIndex: 0,
          explanation:
            'Consistent base units and valid boundary assumptions prevent scale-factor errors across multi-step engineering calculations.',
        },
        {
          question: `Which study strategy yields the highest exam retention for ${topic} during a 45-minute block?`,
          options: [
            'Passively re-reading textbook definitions twice',
            'Deriving the key relation from scratch and solving 3 varied numericals',
            'Memorizing only final boxed numbers without units',
            'Skipping edge-case conceptual questions',
          ],
          correctIndex: 1,
          explanation:
            'Active derivation followed by varied problem application reinforces both conceptual marks and numerical accuracy.',
        },
      ],
      usedFallback: true,
    };
  }
}
