import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AiTopicExplanation,
  AvailabilitySettings,
  NavPage,
  ParsedSyllabusUnit,
  SessionLog,
  StudyBlock,
  StudyPilotState,
  Subject,
  UserProfile,
} from './types';
import {
  addDays,
  createSeedData,
  DEFAULT_DEMO_USER,
  generateUuid,
  getMondayOfCurrentWeek,
  getTodayDayIndex,
  STORAGE_KEY,
  toISODate,
} from './data/seedData';
import {
  formatMinutesToTime,
  getPeakAnchorMinutes,
  optimizeScheduleByAvailability,
} from './utils/planner';
import {
  computePriorityScore,
  explainTopicWithAI,
  generateAISchedule,
  normalizeScheduleChronologically,
  replanMissedTasks,
} from './utils/aiPlanner';
import { computeExamReadiness } from './utils/subjectTheme';
import { AuthGate } from './components/AuthGate';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { DashboardView } from './components/DashboardView';
import { SubjectsView } from './components/SubjectsView';
import { WeeklyPlanView } from './components/WeeklyPlanView';
import { AvailabilityView } from './components/AvailabilityView';
import { SessionHistoryView } from './components/SessionHistoryView';
import { AnalyticsView } from './components/AnalyticsView';
import { FocusTimerModal } from './components/FocusTimerModal';
import { ExplainTopicModal } from './components/ExplainTopicModal';
import { AddTaskModal } from './components/AddTaskModal';
import { CommandPaletteModal } from './components/CommandPaletteModal';

const THEME_STORAGE_KEY = 'studypilot_theme';

function loadInitialTheme(): 'light' | 'dark' {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

function loadInitialState(): StudyPilotState {
  const seed = createSeedData();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }

    const parsed = JSON.parse(raw) as Partial<StudyPilotState>;
    const missingSubjects =
      !Array.isArray(parsed.subjects) || parsed.subjects.length === 0;
    const missingSchedule =
      !Array.isArray(parsed.schedule) || parsed.schedule.length === 0;

    const restoredUser = parsed.user
      ? {
          ...DEFAULT_DEMO_USER,
          ...parsed.user,
        }
      : null;

    const hydratedState: StudyPilotState = {
      user: restoredUser,
      subjects: missingSubjects ? seed.subjects : parsed.subjects!,
      schedule: missingSchedule ? seed.schedule : parsed.schedule!,
      availability: parsed.availability ?? seed.availability,
      history:
        Array.isArray(parsed.history) && parsed.history.length > 0
          ? parsed.history
          : seed.history,
    };

    if (missingSubjects || missingSchedule) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(hydratedState));
    }

    return hydratedState;
  } catch {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
    } catch {
      // Ignore storage quota issues
    }
    return seed;
  }
}

export default function App() {
  const [state, setState] = useState<StudyPilotState>(loadInitialState);
  const [theme, setTheme] = useState<'light' | 'dark'>(loadInitialTheme);
  const [activePage, setActivePage] = useState<NavPage>('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [addTaskOpen, setAddTaskOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [aiScheduleLoading, setAiScheduleLoading] = useState(false);
  const [replanLoading, setReplanLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Focus Timer Modal State
  const [focusContext, setFocusContext] = useState<{
    open: boolean;
    subjectId: string;
    topicId?: string;
    blockId?: string;
    title: string;
    durationMinutes: number;
  }>({
    open: false,
    subjectId: 'sub-phy',
    title: 'Kinematics: Projectile Motion & Relative Velocity',
    durationMinutes: 45,
  });

  // Explain Topic (Gemini AI) Modal State
  const [explainState, setExplainState] = useState<{
    open: boolean;
    subjectName: string;
    topicTitle: string;
    subjectId?: string;
    topicId?: string;
    durationMinutes: number;
    loading: boolean;
    error: string;
    data: AiTopicExplanation | null;
  }>({
    open: false,
    subjectName: '',
    topicTitle: '',
    durationMinutes: 45,
    loading: false,
    error: '',
    data: null,
  });

  const notify = (msg: string) => setToast(msg);
  const handleToggleTheme = () => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));

  // Sync theme to document root & localStorage
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage quota issues
    }
  }, [theme]);

  // Persist workspace to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues
    }
  }, [state]);

  // Auto-dismiss toast
  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 5000);
    return () => window.clearTimeout(id);
  }, [toast]);

  // Global Cmd/Ctrl+K shortcut for Command Palette
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((o) => !o);
      } else if (e.key === 'Escape') {
        setCommandOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleAuthenticated = (profile: UserProfile) => {
    setState((prev) => ({
      ...prev,
      user: profile,
    }));
    setActivePage('dashboard');
    notify(
      profile.authProvider === 'guest'
        ? `Entered Guest Mode as ${profile.name} (saved locally).`
        : `Welcome, ${profile.name}! Your B.Tech study workspace is ready.`
    );
  };

  const handleSignOut = () => {
    setMobileMenuOpen(false);
    setState((prev) => ({ ...prev, user: null }));
    notify('Signed out of StudyPilot AI.');
  };

  const handleResetDemoData = () => {
    const seed = createSeedData();
    const resetUser: UserProfile = state.user
      ? {
          ...state.user,
          xp: DEFAULT_DEMO_USER.xp,
          streakDays: DEFAULT_DEMO_USER.streakDays,
        }
      : { ...DEFAULT_DEMO_USER };
    const resetState: StudyPilotState = {
      ...seed,
      user: resetUser,
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(resetState));
    } catch {
      // Ignore storage quota issues
    }
    setMobileMenuOpen(false);
    setState(resetState);
    setActivePage('dashboard');
    notify('Demo dataset restored to starter B.Tech semester plan.');
  };

  const handleToggleBlockComplete = (blockId: string) => {
    const target = state.schedule.find((b) => b.id === blockId);
    if (!target || target.type === 'break') return;

    const nextCompleted = !target.completed;
    const xpDelta = nextCompleted ? target.xpValue : -target.xpValue;

    const updatedBlock: StudyBlock = { ...target, completed: nextCompleted };
    const updatedSchedule = state.schedule.map((b) => (b.id === blockId ? updatedBlock : b));

    const updatedSubjects = target.topicId
      ? state.subjects.map((sub) => {
          if (sub.id !== target.subjectId) return sub;
          return {
            ...sub,
            topics: sub.topics.map((t) =>
              t.id === target.topicId ? { ...t, completed: nextCompleted } : t
            ),
          };
        })
      : state.subjects;

    setState((prev) => ({
      ...prev,
      user: prev.user
        ? { ...prev.user, xp: Math.max(0, prev.user.xp + xpDelta) }
        : null,
      schedule: updatedSchedule,
      subjects: updatedSubjects,
    }));
  };

  const handleToggleTopic = (subjectId: string, topicId: string) => {
    let delta = 0;
    const updatedSubjects = state.subjects.map((sub) => {
      if (sub.id !== subjectId) return sub;
      return {
        ...sub,
        topics: sub.topics.map((t) => {
          if (t.id !== topicId) return t;
          const next = !t.completed;
          delta = next ? 25 : -25;
          return { ...t, completed: next };
        }),
      };
    });

    setState((prev) => ({
      ...prev,
      subjects: updatedSubjects,
      user: prev.user
        ? { ...prev.user, xp: Math.max(0, prev.user.xp + delta) }
        : null,
    }));
  };

  const handleExplainTopic = async (
    subjectName: string,
    topicTitle: string,
    difficulty: string,
    examContext?: string
  ) => {
    const matchedSub = state.subjects.find((s) => s.name === subjectName);
    setExplainState({
      open: true,
      subjectName,
      topicTitle,
      subjectId: matchedSub?.id,
      durationMinutes: 45,
      loading: true,
      error: '',
      data: null,
    });

    try {
      const explanation = await explainTopicWithAI(
        subjectName,
        topicTitle,
        difficulty,
        examContext
      );
      setExplainState((prev) => ({
        ...prev,
        loading: false,
        data: explanation,
      }));
    } catch (err: unknown) {
      setExplainState((prev) => ({
        ...prev,
        loading: false,
        error: err instanceof Error ? err.message : 'Unable to reach Gemini AI service.',
      }));
    }
  };

  const handleCompleteFocusSession = (payload: {
    actualMinutes: number;
    focusRating: number;
    notes: string;
    status: 'completed' | 'skipped';
  }) => {
    const sub = state.subjects.find((s) => s.id === focusContext.subjectId);
    const earnedXp = payload.status === 'completed' ? 50 : 0;

    const newLog: SessionLog = {
      id: `log-${Date.now()}`,
      dateStr: toISODate(new Date()),
      timestampLabel: `Today · ${new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      })}`,
      subjectId: focusContext.subjectId,
      subjectName: sub?.name || 'Engineering Study',
      topicTitle: focusContext.title,
      plannedMinutes: focusContext.durationMinutes,
      actualMinutes: payload.actualMinutes,
      focusRating: payload.focusRating,
      status: payload.status,
      xpEarned: earnedXp,
      notes: payload.notes,
    };

    const updatedSchedule =
      payload.status === 'completed' && focusContext.blockId
        ? state.schedule.map((b) =>
            b.id === focusContext.blockId ? { ...b, completed: true } : b
          )
        : state.schedule;

    const updatedSubjects =
      payload.status === 'completed' && focusContext.topicId
        ? state.subjects.map((s) => {
            if (s.id !== focusContext.subjectId) return s;
            return {
              ...s,
              topics: s.topics.map((t) =>
                t.id === focusContext.topicId ? { ...t, completed: true } : t
              ),
            };
          })
        : state.subjects;

    setState((prev) => ({
      ...prev,
      user: prev.user
        ? {
            ...prev.user,
            xp: prev.user.xp + earnedXp,
          }
        : null,
      schedule: updatedSchedule,
      subjects: updatedSubjects,
      history: [newLog, ...prev.history],
    }));

    setFocusContext((prev) => ({ ...prev, open: false }));

    notify(
      payload.status === 'completed'
        ? `Session logged! Claimed +50 XP for "${focusContext.title}".`
        : `Logged skipped session for "${focusContext.title}".`
    );
  };

  const handleGenerateAISchedule = async () => {
    setAiScheduleLoading(true);
    try {
      const result = await generateAISchedule(
        state.subjects,
        state.availability,
        { includeSpacedRevision: true },
        state.schedule
      );

      setState((prev) => ({
        ...prev,
        schedule: result.schedule,
      }));

      notify(
        result.usedFallback
          ? `Heuristic Priority Engine built your 7-day plan: ${result.strategySummary}`
          : `Gemini AI built your 7-day plan: ${result.strategySummary}`
      );
    } finally {
      setAiScheduleLoading(false);
    }
  };

  const handleReplanMissedDay = async () => {
    setReplanLoading(true);
    try {
      const result = await replanMissedTasks(
        state.schedule,
        state.subjects,
        state.availability
      );
      if (result.movedCount === 0) {
        notify(result.summaryMessage);
        return;
      }

      setState((prev) => ({
        ...prev,
        schedule: result.updatedSchedule,
      }));
      notify(result.summaryMessage);
    } finally {
      setReplanLoading(false);
    }
  };

  const handleOptimizeSchedule = () => {
    const optimized = optimizeScheduleByAvailability(
      state.schedule,
      state.availability,
      state.subjects
    );
    setState((prev) => ({
      ...prev,
      schedule: optimized,
    }));

    notify(
      `Weekly plan aligned with your ${
        state.availability.peakEnergy === 'morning'
          ? 'Morning Bird'
          : state.availability.peakEnergy === 'afternoon'
          ? 'Afternoon Grinder'
          : 'Night Owl'
      } focus window.`
    );
  };

  const handleAddSubject = (sub: Subject) => {
    setState((prev) => ({ ...prev, subjects: [...prev.subjects, sub] }));
    notify(`Added ${sub.name} to your subjects.`);
  };

  const handleUpdateSubject = (updated: Subject) => {
    setState((prev) => ({
      ...prev,
      subjects: prev.subjects.map((s) => (s.id === updated.id ? updated : s)),
    }));
  };

  const handleDeleteSubject = (id: string) => {
    setState((prev) => ({
      ...prev,
      subjects: prev.subjects.filter((s) => s.id !== id),
      schedule: prev.schedule.filter((b) => b.subjectId !== id),
    }));
    notify('Removed subject from workspace.');
  };

  const handleAppendParsedUnits = (subjectId: string, units: ParsedSyllabusUnit[]) => {
    const targetSubject = state.subjects.find((s) => s.id === subjectId);
    if (!targetSubject) return;

    const newTopics = units.flatMap((u) =>
      u.topics.map((t) => ({
        id: generateUuid(),
        unitTitle: u.unitTitle,
        title: t.title,
        estimatedMinutes: t.estimatedMinutes || 40,
        completed: false,
      }))
    );

    const updatedSubjects = state.subjects.map((s) =>
      s.id === subjectId ? { ...s, topics: [...s.topics, ...newTopics] } : s
    );

    const monday = getMondayOfCurrentWeek();
    const todayIdx = getTodayDayIndex();
    const anchorMins = getPeakAnchorMinutes(state.availability.peakEnergy);
    const priorityScore = computePriorityScore(targetSubject);

    const candidateBlocks: StudyBlock[] = newTopics.map((topic, idx) => {
      const dayIndex = (todayIdx + idx) % 7;
      const startTime = formatMinutesToTime(anchorMins + (idx % 2) * 55);
      return {
        id: generateUuid(),
        dayIndex,
        dateStr: toISODate(addDays(monday, dayIndex)),
        startTime,
        subjectId: targetSubject.id,
        topicId: topic.id,
        title: topic.title,
        durationMinutes: Math.min(topic.estimatedMinutes, state.availability.maxSessionMinutes),
        type: 'study',
        reasonTag: 'Syllabus Import',
        aiReason: `Imported syllabus topic (${topic.unitTitle}) prioritized at ${priorityScore}.`,
        priorityScore,
        completed: false,
        xpValue: topic.estimatedMinutes >= 45 ? 50 : 40,
      };
    });

    setState((prev) => ({
      ...prev,
      subjects: updatedSubjects,
      schedule: normalizeScheduleChronologically(
        [...prev.schedule, ...candidateBlocks],
        prev.availability
      ),
    }));
    notify(`Imported ${newTopics.length} syllabus topics to your plan.`);
  };

  if (!state.user) {
    return (
      <AuthGate
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onAuthenticated={handleAuthenticated}
      />
    );
  }

  const isErrorToast = Boolean(toast && toast.toLowerCase().includes('error'));
  const readinessScore = computeExamReadiness(state.subjects, state.schedule, state.history);

  return (
    <div className="min-h-screen bg-[#FAF5EE] text-[#2A1219] dark:bg-[#160D11] dark:text-[#FBF5EE] flex transition-colors duration-200">
      <Sidebar
        activePage={activePage}
        onSelectPage={setActivePage}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        user={state.user}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onResetDemoData={handleResetDemoData}
        onSignOut={handleSignOut}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <Header
          activePage={activePage}
          subjects={state.subjects}
          readinessScore={readinessScore}
          replanning={replanLoading}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenAddTask={() => setAddTaskOpen(true)}
          onReplanMissedDay={handleReplanMissedDay}
          onOpenCommandPalette={() => setCommandOpen(true)}
          onNavigate={setActivePage}
        />

        <main className="flex-1 p-6 lg:p-8 max-w-[1400px] w-full mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={activePage}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: 'easeOut' }}
            >
              {activePage === 'dashboard' && (
                <DashboardView
                  user={state.user}
                  subjects={state.subjects}
                  schedule={state.schedule}
                  history={state.history}
                  onToggleBlockComplete={handleToggleBlockComplete}
                  onStartFocus={(params) =>
                    setFocusContext({
                      open: true,
                      ...params,
                    })
                  }
                  onExplainTopic={handleExplainTopic}
                  onNavigate={setActivePage}
                />
              )}

              {activePage === 'subjects' && (
                <SubjectsView
                  subjects={state.subjects}
                  onAddSubject={handleAddSubject}
                  onUpdateSubject={handleUpdateSubject}
                  onDeleteSubject={handleDeleteSubject}
                  onToggleTopic={handleToggleTopic}
                  onAddTopic={(subjectId, title, unitTitle, estimatedMinutes) => {
                    const nextSubjects = state.subjects.map((s) =>
                      s.id === subjectId
                        ? {
                            ...s,
                            topics: [
                              ...s.topics,
                              {
                                id: generateUuid(),
                                title,
                                unitTitle,
                                estimatedMinutes,
                                completed: false,
                              },
                            ],
                          }
                        : s
                    );
                    setState((prev) => ({ ...prev, subjects: nextSubjects }));
                  }}
                  onAppendParsedUnits={handleAppendParsedUnits}
                  onExplainTopic={handleExplainTopic}
                  onNotify={notify}
                />
              )}

              {activePage === 'weekly-plan' && (
                <WeeklyPlanView
                  subjects={state.subjects}
                  schedule={state.schedule}
                  availability={state.availability}
                  aiGenerating={aiScheduleLoading}
                  replanning={replanLoading}
                  onToggleBlockComplete={handleToggleBlockComplete}
                  onDeleteBlock={(blockId) => {
                    setState((prev) => ({
                      ...prev,
                      schedule: prev.schedule.filter((b) => b.id !== blockId),
                    }));
                    notify('Removed study block from weekly plan.');
                  }}
                  onGenerateAISchedule={handleGenerateAISchedule}
                  onReplanMissedDay={handleReplanMissedDay}
                  onOptimizeSchedule={handleOptimizeSchedule}
                  onStartFocus={(params) =>
                    setFocusContext({
                      open: true,
                      ...params,
                    })
                  }
                />
              )}

              {activePage === 'availability' && (
                <AvailabilityView
                  availability={state.availability}
                  aiGenerating={aiScheduleLoading}
                  onUpdateAvailability={(next: AvailabilitySettings) => {
                    setState((prev) => ({ ...prev, availability: next }));
                  }}
                  onApplyToSchedule={async () => {
                    setActivePage('weekly-plan');
                    await handleGenerateAISchedule();
                  }}
                />
              )}

              {activePage === 'history' && (
                <SessionHistoryView
                  history={state.history}
                  subjects={state.subjects}
                  onStartQuickFocus={(subjectId, title, durationMinutes) =>
                    setFocusContext({
                      open: true,
                      subjectId,
                      title,
                      durationMinutes,
                    })
                  }
                />
              )}

              {activePage === 'analytics' && (
                <AnalyticsView
                  user={state.user}
                  subjects={state.subjects}
                  schedule={state.schedule}
                  availability={state.availability}
                  history={state.history}
                  theme={theme}
                  onStartFocus={(params) =>
                    setFocusContext({
                      open: true,
                      ...params,
                    })
                  }
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Modals */}
      <CommandPaletteModal
        open={commandOpen}
        subjects={state.subjects}
        onClose={() => setCommandOpen(false)}
        onNavigate={setActivePage}
        onStartFocus={(params) => setFocusContext({ open: true, ...params })}
        onReplanMissedDay={handleReplanMissedDay}
        onOpenAddTask={() => setAddTaskOpen(true)}
      />
      <FocusTimerModal
        open={focusContext.open}
        subjectName={
          state.subjects.find((s) => s.id === focusContext.subjectId)?.name || 'Engineering'
        }
        topicTitle={focusContext.title}
        initialMinutes={focusContext.durationMinutes}
        onClose={() => setFocusContext((prev) => ({ ...prev, open: false }))}
        onCompleteSession={handleCompleteFocusSession}
      />

      <ExplainTopicModal
        open={explainState.open}
        subjectName={explainState.subjectName}
        topicTitle={explainState.topicTitle}
        loading={explainState.loading}
        error={explainState.error}
        explanation={explainState.data}
        onClose={() => setExplainState((prev) => ({ ...prev, open: false }))}
        onStartFocus={() =>
          setFocusContext({
            open: true,
            subjectId: explainState.subjectId || state.subjects[0]?.id || 'sub-phy',
            title: explainState.topicTitle,
            durationMinutes: explainState.durationMinutes,
          })
        }
      />

      <AddTaskModal
        open={addTaskOpen}
        subjects={state.subjects}
        onClose={() => setAddTaskOpen(false)}
        onCreateTask={(block: StudyBlock) => {
          const nextSchedule = normalizeScheduleChronologically(
            [...state.schedule, block],
            state.availability
          );
          setState((prev) => ({
            ...prev,
            schedule: nextSchedule,
          }));
          notify(`Scheduled "${block.title}" on your Weekly Plan.`);
        }}
      />

      {/* Live Toast Feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed top-20 right-5 z-50 flex items-center gap-3 rounded-2xl border px-4 py-3 text-sm font-medium shadow-xl max-w-md ${
            isErrorToast
              ? 'border-[#FECACA] bg-[#FEE2E2] text-[#B91C1C] dark:border-red-500/40 dark:bg-[#2A1515] dark:text-red-200'
              : 'border-[#E6D4CB] bg-[#FFFDF9] text-[#2A1219] dark:border-[#3E262F] dark:bg-[#211419] dark:text-[#FBF5EE]'
          }`}
        >
          {isErrorToast ? (
            <AlertCircle className="h-4 w-4 shrink-0 text-[#B91C1C] dark:text-red-300" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2F6B4B] dark:text-[#4ADE80]" />
          )}
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
