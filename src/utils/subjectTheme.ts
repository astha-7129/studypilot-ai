import { Difficulty, SessionLog, StudyBlock, Subject } from '../types';
import { computePriorityScore } from './aiPlanner';

export interface SubjectColorTokens {
  key: 'burgundy' | 'indigo' | 'emerald' | 'amber' | 'rose' | 'teal';
  hex: string;
  darkHex: string;
  stripeBg: string;
  dotBg: string;
  progressBg: string;
  badgeClasses: string;
  tintCardClasses: string;
  iconTextClasses: string;
}

const THEME_MAP: Record<SubjectColorTokens['key'], SubjectColorTokens> = {
  burgundy: {
    key: 'burgundy',
    hex: '#7C1D35',
    darkHex: '#E06B88',
    stripeBg: 'bg-[#7C1D35] dark:bg-[#E06B88]',
    dotBg: 'bg-[#7C1D35] dark:bg-[#E06B88]',
    progressBg: 'bg-gradient-to-r from-[#7C1D35] to-[#A83250] dark:from-[#E06B88] dark:to-[#F299AF]',
    badgeClasses:
      'border-[#E8C2CC] bg-[#FBEFF2] text-[#641529] dark:border-[#E06B88]/35 dark:bg-[#E06B88]/15 dark:text-[#F299AF]',
    tintCardClasses:
      'border-[#7C1D35]/20 bg-[#FBEFF2]/55 dark:border-[#E06B88]/25 dark:bg-[#E06B88]/10',
    iconTextClasses: 'text-[#7C1D35] dark:text-[#E06B88]',
  },
  indigo: {
    key: 'indigo',
    hex: '#4F46E5',
    darkHex: '#818CF8',
    stripeBg: 'bg-indigo-600 dark:bg-indigo-400',
    dotBg: 'bg-indigo-600 dark:bg-indigo-400',
    progressBg: 'bg-gradient-to-r from-indigo-600 to-violet-500 dark:from-indigo-400 dark:to-violet-400',
    badgeClasses:
      'border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-400/30 dark:bg-indigo-500/15 dark:text-indigo-300',
    tintCardClasses:
      'border-indigo-500/20 bg-indigo-50/60 dark:border-indigo-400/25 dark:bg-indigo-500/10',
    iconTextClasses: 'text-indigo-600 dark:text-indigo-400',
  },
  emerald: {
    key: 'emerald',
    hex: '#059669',
    darkHex: '#34D399',
    stripeBg: 'bg-emerald-600 dark:bg-emerald-400',
    dotBg: 'bg-emerald-600 dark:bg-emerald-400',
    progressBg: 'bg-gradient-to-r from-emerald-600 to-teal-500 dark:from-emerald-400 dark:to-teal-300',
    badgeClasses:
      'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-300',
    tintCardClasses:
      'border-emerald-500/20 bg-emerald-50/60 dark:border-emerald-400/25 dark:bg-emerald-500/10',
    iconTextClasses: 'text-emerald-600 dark:text-emerald-400',
  },
  amber: {
    key: 'amber',
    hex: '#D97706',
    darkHex: '#FBBF24',
    stripeBg: 'bg-amber-600 dark:bg-amber-400',
    dotBg: 'bg-amber-600 dark:bg-amber-400',
    progressBg: 'bg-gradient-to-r from-amber-600 to-orange-500 dark:from-amber-400 dark:to-yellow-300',
    badgeClasses:
      'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-400/30 dark:bg-amber-500/15 dark:text-amber-300',
    tintCardClasses:
      'border-amber-500/25 bg-amber-50/65 dark:border-amber-400/25 dark:bg-amber-500/10',
    iconTextClasses: 'text-amber-600 dark:text-amber-400',
  },
  rose: {
    key: 'rose',
    hex: '#E11D48',
    darkHex: '#FB7185',
    stripeBg: 'bg-rose-600 dark:bg-rose-400',
    dotBg: 'bg-rose-600 dark:bg-rose-400',
    progressBg: 'bg-gradient-to-r from-rose-600 to-pink-500 dark:from-rose-400 dark:to-pink-400',
    badgeClasses:
      'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-400/30 dark:bg-rose-500/15 dark:text-rose-300',
    tintCardClasses:
      'border-rose-500/20 bg-rose-50/60 dark:border-rose-400/25 dark:bg-rose-500/10',
    iconTextClasses: 'text-rose-600 dark:text-rose-400',
  },
  teal: {
    key: 'teal',
    hex: '#0D9488',
    darkHex: '#2DD4BF',
    stripeBg: 'bg-teal-600 dark:bg-teal-400',
    dotBg: 'bg-teal-600 dark:bg-teal-400',
    progressBg: 'bg-gradient-to-r from-teal-600 to-cyan-500 dark:from-teal-400 dark:to-cyan-300',
    badgeClasses:
      'border-teal-200 bg-teal-50 text-teal-700 dark:border-teal-400/30 dark:bg-teal-500/15 dark:text-teal-300',
    tintCardClasses:
      'border-teal-500/20 bg-teal-50/60 dark:border-teal-400/25 dark:bg-teal-500/10',
    iconTextClasses: 'text-teal-600 dark:text-teal-400',
  },
};

const FALLBACK_KEYS: SubjectColorTokens['key'][] = [
  'burgundy',
  'indigo',
  'emerald',
  'amber',
  'teal',
  'rose',
];

export function getSubjectColorTokens(subject?: Subject | null, index = 0): SubjectColorTokens {
  if (!subject) return THEME_MAP.burgundy;
  const code = subject.code.toUpperCase();
  const name = subject.name.toLowerCase();

  if (subject.id === 'sub-phy' || code.startsWith('PHY') || name.includes('physics')) {
    return THEME_MAP.burgundy;
  }
  if (subject.id === 'sub-mth' || code.startsWith('MAT') || name.includes('math')) {
    return THEME_MAP.indigo;
  }
  if (
    subject.id === 'sub-cse' ||
    code.startsWith('CSE') ||
    name.includes('programming') ||
    name.includes('computer')
  ) {
    return THEME_MAP.emerald;
  }
  if (subject.id === 'sub-eee' || code.startsWith('EEE') || name.includes('electrical')) {
    return THEME_MAP.amber;
  }

  const hex = (subject.accentHex || '').toLowerCase();
  if (hex === '#4f46e5' || hex === '#6366f1') return THEME_MAP.indigo;
  if (hex === '#059669' || hex === '#2f6b4b' || hex === '#3e7a5a') return THEME_MAP.emerald;
  if (hex === '#d97706') return THEME_MAP.amber;
  if (hex === '#0d9488') return THEME_MAP.teal;
  if (hex === '#e11d48') return THEME_MAP.rose;

  let hash = index;
  for (let i = 0; i < subject.code.length; i++) {
    hash += subject.code.charCodeAt(i);
  }
  return THEME_MAP[FALLBACK_KEYS[Math.abs(hash) % FALLBACK_KEYS.length]];
}

export function getDifficultyBadgeClasses(difficulty: Difficulty): string {
  if (difficulty === 'Hard') {
    return 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/35 dark:bg-rose-500/15 dark:text-rose-300';
  }
  if (difficulty === 'Medium') {
    return 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-300';
  }
  return 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-300';
}

/**
 * Computes a clean 0..100 priority index for spotlight cards & badges.
 */
export function getNormalizedPriorityHundred(subject?: Subject): number {
  if (!subject) return 86;
  const raw = computePriorityScore(subject);
  // Maps heuristic score (e.g. 1.7..30.0) smoothly into an intuitive 64..98 / 100 urgency rating
  const scaled = Math.round(62 + Math.min(36, raw * 1.1));
  return Math.max(60, Math.min(99, scaled));
}

/**
 * Computes live Exam Readiness % from topic mastery, scheduled block completion, and focus consistency.
 */
export function computeExamReadiness(
  subjects: Subject[],
  schedule: StudyBlock[],
  history: SessionLog[]
): number {
  const totalTopics = subjects.reduce((sum, s) => sum + s.topics.length, 0);
  const doneTopics = subjects.reduce(
    (sum, s) => sum + s.topics.filter((t) => t.completed).length,
    0
  );
  const masteryRatio = totalTopics > 0 ? doneTopics / totalTopics : 0.4;

  const studyBlocks = schedule.filter((b) => b.type !== 'break');
  const completedBlocks = studyBlocks.filter((b) => b.completed).length;
  const planRatio = studyBlocks.length > 0 ? completedBlocks / studyBlocks.length : 0.3;

  const completedSessions = history.filter((h) => h.status === 'completed');
  const avgFocus =
    completedSessions.length > 0
      ? completedSessions.reduce((sum, h) => sum + h.focusRating, 0) / completedSessions.length
      : 4.2;
  const focusBonus = (avgFocus / 5) * 26;

  const score = Math.round(32 + masteryRatio * 34 + planRatio * 18 + focusBonus);
  return Math.max(24, Math.min(98, score));
}
