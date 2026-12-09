import {
  AvailabilitySettings,
  SessionLog,
  StudyBlock,
  StudyPilotState,
  Subject,
  UserProfile,
} from '../types';

export const STORAGE_KEY = 'studypilot_ai_state_v1';

export const DEFAULT_DEMO_USER: UserProfile = {
  id: 'usr-local-demo',
  name: 'Aarav Sharma',
  email: 'aarav.sharma@nit.ac.in',
  branch: 'B.Tech CSE',
  year: '1st Year',
  authProvider: 'local',
  xp: 150,
  streakDays: 4,
};

export function generateUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

// Format YYYY-MM-DD in local time
export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(base: Date, days: number): Date {
  const copy = new Date(base);
  copy.setDate(copy.getDate() + days);
  return copy;
}

export function getMondayOfCurrentWeek(refDate = new Date()): Date {
  const d = new Date(refDate);
  const day = d.getDay(); // 0=Sun, 1=Mon
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function getTodayDayIndex(refDate = new Date()): number {
  const day = refDate.getDay();
  return day === 0 ? 6 : day - 1; // 0=Mon .. 6=Sun
}

export function daysUntil(isoDate: string, refDate = new Date()): number {
  const start = new Date(refDate);
  start.setHours(0, 0, 0, 0);
  const [y, m, d] = isoDate.split('-').map(Number);
  const target = new Date(y, (m || 1) - 1, d || 1);
  target.setHours(0, 0, 0, 0);
  return Math.round((target.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
}

export function createSeedData(now = new Date()): StudyPilotState {
  const monday = getMondayOfCurrentWeek(now);
  const todayIdx = getTodayDayIndex(now);

  const dayDate = (idx: number) => toISODate(addDays(monday, idx));
  const relDate = (offset: number) => toISODate(addDays(now, offset));

  const subjects: Subject[] = [
    {
      id: 'sub-phy',
      code: 'PHY101',
      name: 'Engineering Physics',
      difficulty: 'Hard',
      examTitle: 'Physics Quiz · Kinematics & Optics',
      examDate: relDate(3),
      weightage: 30,
      accentHex: '#7C1D35',
      topics: [
        {
          id: 'top-phy-1',
          unitTitle: 'Unit 1: Mechanics & Kinematics',
          title: 'Kinematics: Projectile Motion & Relative Velocity',
          estimatedMinutes: 45,
          completed: false,
        },
        {
          id: 'top-phy-2',
          unitTitle: 'Unit 1: Mechanics & Kinematics',
          title: 'Simple Harmonic Motion & Damped Oscillations',
          estimatedMinutes: 45,
          completed: false,
        },
        {
          id: 'top-phy-3',
          unitTitle: 'Unit 2: Wave Optics',
          title: 'Interference in Thin Films & Newton Rings',
          estimatedMinutes: 40,
          completed: true,
        },
        {
          id: 'top-phy-4',
          unitTitle: 'Unit 2: Wave Optics',
          title: 'Fraunhofer Diffraction & Resolving Power',
          estimatedMinutes: 45,
          completed: false,
        },
        {
          id: 'top-phy-5',
          unitTitle: 'Unit 3: Lasers & Fiber Optics',
          title: 'Einstein Coefficients & Optical Fiber Attenuation',
          estimatedMinutes: 35,
          completed: false,
        },
      ],
    },
    {
      id: 'sub-mth',
      code: 'MAT101',
      name: 'Engineering Mathematics-I',
      difficulty: 'Hard',
      examTitle: 'Mid-Sem Exam · Matrices & Calculus',
      examDate: relDate(6),
      weightage: 25,
      accentHex: '#4F46E5',
      topics: [
        {
          id: 'top-mth-1',
          unitTitle: 'Unit 1: Linear Algebra',
          title: 'Matrices, Eigenvalues & Cayley-Hamilton Theorem',
          estimatedMinutes: 45,
          completed: true,
        },
        {
          id: 'top-mth-2',
          unitTitle: 'Unit 1: Linear Algebra',
          title: 'Rank of Matrix & Linear Systems',
          estimatedMinutes: 45,
          completed: true,
        },
        {
          id: 'top-mth-3',
          unitTitle: 'Unit 2: Differential Calculus',
          title: "Rolle's, Lagrange & Cauchy Mean Value Theorems",
          estimatedMinutes: 45,
          completed: false,
        },
        {
          id: 'top-mth-4',
          unitTitle: 'Unit 2: Differential Calculus',
          title: "Taylor's & Maclaurin's Series Expansions",
          estimatedMinutes: 45,
          completed: false,
        },
        {
          id: 'top-mth-5',
          unitTitle: 'Unit 3: Multivariable Calculus',
          title: 'Partial Derivatives, Euler Theorem & Jacobians',
          estimatedMinutes: 45,
          completed: false,
        },
      ],
    },
    {
      id: 'sub-cse',
      code: 'CSE101',
      name: 'Programming for Problem Solving (C)',
      difficulty: 'Medium',
      examTitle: 'C Programming Lab Viva & Practical',
      examDate: relDate(9),
      weightage: 20,
      accentHex: '#059669',
      topics: [
        {
          id: 'top-cse-1',
          unitTitle: 'Unit 1: Functions & Recursion',
          title: 'Recursion & Function Call Stack Trace',
          estimatedMinutes: 45,
          completed: true,
        },
        {
          id: 'top-cse-2',
          unitTitle: 'Unit 2: Pointers & Memory',
          title: 'Pointers, Pointer Arithmetic & Dynamic Allocation',
          estimatedMinutes: 45,
          completed: false,
        },
        {
          id: 'top-cse-3',
          unitTitle: 'Unit 2: Pointers & Memory',
          title: '2D Arrays, Strings & Passing Arrays to Functions',
          estimatedMinutes: 40,
          completed: false,
        },
        {
          id: 'top-cse-4',
          unitTitle: 'Unit 3: Structures & Files',
          title: 'Structures, Unions & Sequential File Handling',
          estimatedMinutes: 45,
          completed: false,
        },
      ],
    },
    {
      id: 'sub-eee',
      code: 'EEE101',
      name: 'Basic Electrical Engineering',
      difficulty: 'Medium',
      examTitle: 'Unit Test · DC & AC Circuits',
      examDate: relDate(12),
      weightage: 10,
      accentHex: '#D97706',
      topics: [
        {
          id: 'top-eee-1',
          unitTitle: 'Unit 1: DC Networks',
          title: 'KVL, KCL, Nodal & Mesh Analysis',
          estimatedMinutes: 35,
          completed: false,
        },
        {
          id: 'top-eee-2',
          unitTitle: 'Unit 1: DC Networks',
          title: 'Thevenin, Norton & Superposition Theorems',
          estimatedMinutes: 40,
          completed: false,
        },
        {
          id: 'top-eee-3',
          unitTitle: 'Unit 2: Single-Phase AC Circuits',
          title: 'RLC Series Resonance & Power Factor',
          estimatedMinutes: 45,
          completed: false,
        },
      ],
    },
  ];

  // Assign day templates so all 7 days (Mon..Sun) are cleanly populated regardless of todayIdx
  const dayTemplates: Array<{
    key: string;
    blocks: Omit<StudyBlock, 'dayIndex' | 'dateStr'>[];
  }> = [
    {
      key: 'today',
      blocks: [
        {
          id: 'blk-today-1',
          startTime: '08:30 AM',
          subjectId: 'sub-mth',
          topicId: 'top-mth-2',
          title: 'Rank of Matrix & Linear Systems',
          durationMinutes: 45,
          type: 'study',
          reasonTag: 'Peak Focus (AM)',
          aiReason: 'Heavy matrix reduction proofs placed in your peak morning cognitive window.',
          priorityScore: 12.5,
          completed: true,
          xpValue: 50,
        },
        {
          id: 'blk-today-break-1',
          startTime: '09:15 AM',
          subjectId: 'sub-phy',
          title: 'Mandatory 10-min Recovery Break',
          durationMinutes: 10,
          type: 'break',
          reasonTag: 'Burnout Guardrail',
          aiReason: '10-minute cognitive reset enforced between deep focus blocks.',
          completed: false,
          xpValue: 0,
        },
        {
          id: 'blk-today-2',
          startTime: '09:25 AM',
          subjectId: 'sub-phy',
          topicId: 'top-phy-1',
          title: 'Kinematics: Projectile Motion & Relative Velocity',
          durationMinutes: 45,
          type: 'study',
          reasonTag: 'Peak Focus (AM)',
          aiReason: 'Highest urgency score (30.0) ahead of Physics quiz in 3 days.',
          priorityScore: 30.0,
          completed: false,
          xpValue: 50,
        },
        {
          id: 'blk-today-break-2',
          startTime: '10:10 AM',
          subjectId: 'sub-cse',
          title: 'Mandatory 10-min Recovery Break',
          durationMinutes: 10,
          type: 'break',
          reasonTag: 'Burnout Guardrail',
          aiReason: 'Prevents fatigue before shifting into C pointer tracing.',
          completed: false,
          xpValue: 0,
        },
        {
          id: 'blk-today-3',
          startTime: '10:20 AM',
          subjectId: 'sub-cse',
          topicId: 'top-cse-2',
          title: 'Pointers, Pointer Arithmetic & Dynamic Allocation',
          durationMinutes: 45,
          type: 'study',
          reasonTag: 'Peak Focus (AM)',
          aiReason: 'Interleaved C coding drill after Physics to keep focus sharp.',
          priorityScore: 4.4,
          completed: false,
          xpValue: 50,
        },
      ],
    },
    {
      key: 'offset-1',
      blocks: [
        {
          id: 'blk-d1-1',
          startTime: '08:30 AM',
          subjectId: 'sub-phy',
          topicId: 'top-phy-4',
          title: 'Fraunhofer Diffraction & Resolving Power',
          durationMinutes: 45,
          type: 'study',
          reasonTag: 'Peak Focus (AM)',
          aiReason: 'Urgent wave optics derivation prioritized for exam in 3 days.',
          priorityScore: 30.0,
          completed: false,
          xpValue: 50,
        },
        {
          id: 'blk-d1-break',
          startTime: '09:15 AM',
          subjectId: 'sub-phy',
          title: 'Mandatory 10-min Recovery Break',
          durationMinutes: 10,
          type: 'break',
          reasonTag: 'Burnout Guardrail',
          aiReason: 'Mandatory 10-minute recovery pause before Calculus session.',
          completed: false,
          xpValue: 0,
        },
        {
          id: 'blk-d1-2',
          startTime: '09:25 AM',
          subjectId: 'sub-mth',
          topicId: 'top-mth-3',
          title: "Rolle's, Lagrange & Cauchy Mean Value Theorems",
          durationMinutes: 45,
          type: 'study',
          reasonTag: 'Peak Focus (AM)',
          aiReason: 'Mid-Sem high-difficulty theorem proofs aligned with morning energy.',
          priorityScore: 12.5,
          completed: false,
          xpValue: 50,
        },
      ],
    },
    {
      key: 'offset-2',
      blocks: [
        {
          id: 'blk-d2-1',
          startTime: '08:30 AM',
          subjectId: 'sub-phy',
          topicId: 'top-phy-2',
          title: 'Simple Harmonic Motion & Damped Oscillations',
          durationMinutes: 45,
          type: 'revision',
          reasonTag: 'Peak Focus (AM)',
          aiReason: 'Final pre-quiz spaced revision for top-priority Physics exam.',
          priorityScore: 30.0,
          completed: false,
          xpValue: 50,
        },
        {
          id: 'blk-d2-break',
          startTime: '09:15 AM',
          subjectId: 'sub-eee',
          title: 'Mandatory 10-min Recovery Break',
          durationMinutes: 10,
          type: 'break',
          reasonTag: 'Burnout Guardrail',
          aiReason: '10-minute reset before switching to DC circuit theorems.',
          completed: false,
          xpValue: 0,
        },
        {
          id: 'blk-d2-2',
          startTime: '09:25 AM',
          subjectId: 'sub-eee',
          topicId: 'top-eee-2',
          title: 'Thevenin, Norton & Superposition Theorems',
          durationMinutes: 40,
          type: 'study',
          reasonTag: 'Peak Focus (AM)',
          aiReason: 'Balanced electrical network theorem practice ahead of unit test.',
          priorityScore: 1.7,
          completed: false,
          xpValue: 45,
        },
      ],
    },
    {
      key: 'offset-3',
      blocks: [
        {
          id: 'blk-d3-1',
          startTime: '08:30 AM',
          subjectId: 'sub-mth',
          topicId: 'top-mth-4',
          title: "Taylor's & Maclaurin's Series Expansions",
          durationMinutes: 45,
          type: 'study',
          reasonTag: 'Peak Focus (AM)',
          aiReason: 'Series expansion practice timed ahead of MAT101 Mid-Sem.',
          priorityScore: 12.5,
          completed: false,
          xpValue: 50,
        },
        {
          id: 'blk-d3-break',
          startTime: '09:15 AM',
          subjectId: 'sub-cse',
          title: 'Mandatory 10-min Recovery Break',
          durationMinutes: 10,
          type: 'break',
          reasonTag: 'Burnout Guardrail',
          aiReason: 'Protects sustained retention across consecutive morning sessions.',
          completed: false,
          xpValue: 0,
        },
        {
          id: 'blk-d3-2',
          startTime: '09:25 AM',
          subjectId: 'sub-cse',
          topicId: 'top-cse-3',
          title: '2D Arrays, Strings & Passing Arrays to Functions',
          durationMinutes: 40,
          type: 'study',
          reasonTag: 'Peak Focus (AM)',
          aiReason: 'Prepares core array & pointer patterns for upcoming C Lab Viva.',
          priorityScore: 4.4,
          completed: false,
          xpValue: 45,
        },
      ],
    },
    {
      key: 'offset-4',
      blocks: [
        {
          id: 'blk-d4-1',
          startTime: '08:30 AM',
          subjectId: 'sub-mth',
          topicId: 'top-mth-5',
          title: 'Partial Derivatives, Euler Theorem & Jacobians',
          durationMinutes: 45,
          type: 'study',
          reasonTag: 'Peak Focus (AM)',
          aiReason: 'Multivariable calculus drill scheduled during peak morning slot.',
          priorityScore: 12.5,
          completed: false,
          xpValue: 50,
        },
        {
          id: 'blk-d4-break',
          startTime: '09:15 AM',
          subjectId: 'sub-phy',
          title: 'Mandatory 10-min Recovery Break',
          durationMinutes: 10,
          type: 'break',
          reasonTag: 'Burnout Guardrail',
          aiReason: '10-minute cognitive recovery before optics recap.',
          completed: false,
          xpValue: 0,
        },
        {
          id: 'blk-d4-2',
          startTime: '09:25 AM',
          subjectId: 'sub-phy',
          topicId: 'top-phy-5',
          title: 'Einstein Coefficients & Optical Fiber Attenuation',
          durationMinutes: 35,
          type: 'revision',
          reasonTag: 'Spaced Revision',
          aiReason: 'Spaced repetition on Unit 3 Lasers & Fiber Optics.',
          priorityScore: 30.0,
          completed: false,
          xpValue: 45,
        },
      ],
    },
    {
      key: 'offset-5',
      blocks: [
        {
          id: 'blk-d5-1',
          startTime: '08:30 AM',
          subjectId: 'sub-cse',
          topicId: 'top-cse-4',
          title: 'Structures, Unions & Sequential File Handling',
          durationMinutes: 45,
          type: 'study',
          reasonTag: 'Peak Focus (AM)',
          aiReason: 'Completes final CSE101 syllabus unit ahead of lab viva.',
          priorityScore: 4.4,
          completed: false,
          xpValue: 50,
        },
        {
          id: 'blk-d5-break',
          startTime: '09:15 AM',
          subjectId: 'sub-eee',
          title: 'Mandatory 10-min Recovery Break',
          durationMinutes: 10,
          type: 'break',
          reasonTag: 'Burnout Guardrail',
          aiReason: 'Mandatory 10-min recovery interval between modules.',
          completed: false,
          xpValue: 0,
        },
        {
          id: 'blk-d5-2',
          startTime: '09:25 AM',
          subjectId: 'sub-eee',
          topicId: 'top-eee-1',
          title: 'KVL, KCL, Nodal & Mesh Analysis',
          durationMinutes: 35,
          type: 'study',
          reasonTag: 'Peak Focus (AM)',
          aiReason: 'Builds circuit equation speed using weekend availability.',
          priorityScore: 1.7,
          completed: false,
          xpValue: 40,
        },
      ],
    },
    {
      key: 'offset-6',
      blocks: [
        {
          id: 'blk-d6-1',
          startTime: '08:30 AM',
          subjectId: 'sub-mth',
          topicId: 'top-mth-1',
          title: 'Matrices, Eigenvalues & Cayley-Hamilton Theorem',
          durationMinutes: 45,
          type: 'revision',
          reasonTag: 'Peak Focus (AM)',
          aiReason: 'High-yield weekend past-paper revision for MAT101.',
          priorityScore: 12.5,
          completed: true,
          xpValue: 50,
        },
        {
          id: 'blk-d6-break',
          startTime: '09:15 AM',
          subjectId: 'sub-eee',
          title: 'Mandatory 10-min Recovery Break',
          durationMinutes: 10,
          type: 'break',
          reasonTag: 'Burnout Guardrail',
          aiReason: '10-minute cognitive reset before AC circuits.',
          completed: false,
          xpValue: 0,
        },
        {
          id: 'blk-d6-2',
          startTime: '09:25 AM',
          subjectId: 'sub-eee',
          topicId: 'top-eee-3',
          title: 'RLC Series Resonance & Power Factor',
          durationMinutes: 45,
          type: 'study',
          reasonTag: 'Peak Focus (AM)',
          aiReason: 'Covers Unit 2 AC circuits smoothly within weekend hour budget.',
          priorityScore: 1.7,
          completed: false,
          xpValue: 50,
        },
      ],
    },
  ];

  // Map templates onto all 7 days (0=Mon .. 6=Sun) starting from todayIdx
  const schedule: StudyBlock[] = [];
  for (let offset = 0; offset < 7; offset++) {
    const dayIndex = (todayIdx + offset) % 7;
    const template = dayTemplates[offset];
    const dateStr = dayDate(dayIndex);
    for (const blk of template.blocks) {
      schedule.push({
        ...blk,
        dayIndex,
        dateStr,
      });
    }
  }

  // Sort Mon -> Sun cleanly
  schedule.sort((a, b) => a.dayIndex - b.dayIndex);

  const availability: AvailabilitySettings = {
    dailyHours: {
      0: 3,
      1: 3,
      2: 3,
      3: 3,
      4: 3,
      5: 6,
      6: 6,
    },
    peakEnergy: 'morning',
    maxSessionMinutes: 45,
    breakMinutes: 10,
    burnoutGuardrail: true,
  };

  const history: SessionLog[] = [
    {
      id: 'log-1',
      dateStr: dayDate(todayIdx),
      timestampLabel: 'Today · 08:30 AM',
      subjectId: 'sub-mth',
      subjectName: 'Engineering Mathematics-I',
      topicTitle: 'Rank of Matrix & Linear Systems',
      plannedMinutes: 45,
      actualMinutes: 45,
      focusRating: 5,
      status: 'completed',
      xpEarned: 50,
      notes: 'Practiced echelon form and verified consistency conditions for linear systems.',
    },
    {
      id: 'log-2',
      dateStr: relDate(-1),
      timestampLabel: 'Yesterday · 07:30 PM',
      subjectId: 'sub-phy',
      subjectName: 'Engineering Physics',
      topicTitle: 'Interference in Thin Films & Newton Rings',
      plannedMinutes: 60,
      actualMinutes: 58,
      focusRating: 4,
      status: 'completed',
      xpEarned: 50,
      notes: 'Derived path difference 2μt cos(r) and memorized dark/bright fringe conditions.',
    },
    {
      id: 'log-3',
      dateStr: relDate(-2),
      timestampLabel: '2 days ago · 09:00 AM',
      subjectId: 'sub-cse',
      subjectName: 'Programming for Problem Solving (C)',
      topicTitle: 'Recursion & Function Call Stack Trace',
      plannedMinutes: 60,
      actualMinutes: 65,
      focusRating: 5,
      status: 'completed',
      xpEarned: 50,
      notes: 'Traced Tower of Hanoi & tail recursion stack frames in GCC.',
    },
    {
      id: 'log-4',
      dateStr: relDate(-3),
      timestampLabel: '3 days ago · 08:30 AM',
      subjectId: 'sub-mth',
      subjectName: 'Engineering Mathematics-I',
      topicTitle: 'Matrices, Eigenvalues & Cayley-Hamilton Theorem',
      plannedMinutes: 60,
      actualMinutes: 60,
      focusRating: 4,
      status: 'completed',
      xpEarned: 45,
      notes: 'Solved 6 characteristic polynomial problems and verified Cayley-Hamilton inverse trick.',
    },
    {
      id: 'log-5',
      dateStr: relDate(-4),
      timestampLabel: '4 days ago · 04:00 PM',
      subjectId: 'sub-eee',
      subjectName: 'Basic Electrical Engineering',
      topicTitle: 'KVL, KCL & Mesh Analysis',
      plannedMinutes: 60,
      actualMinutes: 60,
      focusRating: 3,
      status: 'completed',
      xpEarned: 40,
      notes: 'Completed supermesh examples; need more practice on dependent sources.',
    },
    {
      id: 'log-6',
      dateStr: relDate(-5),
      timestampLabel: '5 days ago · 09:15 PM',
      subjectId: 'sub-phy',
      subjectName: 'Engineering Physics',
      topicTitle: 'Laser Pumping & Optical Fibers',
      plannedMinutes: 40,
      actualMinutes: 0,
      focusRating: 2,
      status: 'skipped',
      xpEarned: 0,
      notes: 'Skipped due to workshop lab assignment submission.',
    },
  ];

  return {
    user: null,
    subjects,
    schedule,
    availability,
    history,
  };
}
