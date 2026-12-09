export type NavPage =
  | 'dashboard'
  | 'subjects'
  | 'weekly-plan'
  | 'availability'
  | 'history'
  | 'analytics';

export type Difficulty = 'Easy' | 'Medium' | 'Hard';
export type EnergyProfile = 'morning' | 'afternoon' | 'night';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  branch: string;
  year: string;
  authProvider: 'google' | 'email' | 'guest' | 'local';
  xp: number;
  streakDays: number;
}

export interface TopicItem {
  id: string;
  title: string;
  unitTitle: string;
  estimatedMinutes: number;
  completed: boolean;
}

export interface Subject {
  id: string;
  code: string;
  name: string;
  difficulty: Difficulty;
  examTitle: string;
  examDate: string; // YYYY-MM-DD
  weightage: number; // percentage
  accentHex: string;
  topics: TopicItem[];
}

export interface StudyBlock {
  id: string;
  dayIndex: number; // 0 = Mon ... 6 = Sun
  dateStr: string; // YYYY-MM-DD
  startTime: string; // e.g., "09:00 AM"
  subjectId: string;
  topicId?: string;
  title: string;
  durationMinutes: number;
  type: 'study' | 'revision' | 'break';
  reasonTag: string;
  aiReason?: string;
  priorityScore?: number;
  completed: boolean;
  xpValue: number;
}

export interface AvailabilitySettings {
  dailyHours: Record<number, number>; // 0..6 -> hours
  peakEnergy: EnergyProfile;
  maxSessionMinutes: 25 | 45 | 60;
  breakMinutes: 5 | 10 | 15;
  burnoutGuardrail: boolean;
}

export interface SessionLog {
  id: string;
  dateStr: string;
  timestampLabel: string;
  subjectId: string;
  subjectName: string;
  topicTitle: string;
  plannedMinutes: number;
  actualMinutes: number;
  focusRating: number; // 1..5
  status: 'completed' | 'skipped';
  xpEarned: number;
  notes: string;
}

export interface PracticeMcq {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface AiTopicExplanation {
  summary: string;
  revisionBullets: string[];
  keyFormulas: string[];
  examTip: string;
  mcqs: PracticeMcq[];
  usedFallback?: boolean;
}

export interface ParsedSyllabusUnit {
  unitTitle: string;
  topics: Array<{
    title: string;
    estimatedMinutes: number;
  }>;
}

export interface StudyPilotState {
  user: UserProfile | null;
  subjects: Subject[];
  schedule: StudyBlock[];
  availability: AvailabilitySettings;
  history: SessionLog[];
}
