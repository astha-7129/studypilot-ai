import React, { useState } from 'react';
import {
  BookOpen,
  Calendar,
  CheckCircle2,
  Circle,
  FileText,
  Loader2,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { Difficulty, ParsedSyllabusUnit, Subject } from '../types';
import { daysUntil, toISODate, addDays, generateUuid } from '../data/seedData';
import { computePriorityScore, parseSyllabusWithAI } from '../utils/aiPlanner';
import { getDifficultyBadgeClasses, getSubjectColorTokens } from '../utils/subjectTheme';

interface SubjectsViewProps {
  subjects: Subject[];
  onAddSubject: (subject: Subject) => void;
  onUpdateSubject: (subject: Subject) => void;
  onDeleteSubject: (subjectId: string) => void;
  onToggleTopic: (subjectId: string, topicId: string) => void;
  onAddTopic: (subjectId: string, title: string, unitTitle: string, estimatedMinutes: number) => void;
  onAppendParsedUnits: (subjectId: string, units: ParsedSyllabusUnit[]) => void;
  onExplainTopic: (
    subjectName: string,
    topicTitle: string,
    difficulty: string,
    examContext?: string
  ) => void;
  onNotify: (msg: string) => void;
}

const SAMPLE_SYLLABUS = `Unit 1: Vector Calculus & Differential Equations
- Gradient, Divergence and Curl of vector fields
- Line, Surface and Volume Integrals (Gauss & Stokes Theorems)
- Exact and Linear First-Order Differential Equations

Unit 2: Infinite Series & Laplace Transforms
- Convergence tests for positive term series
- Laplace Transform of standard functions and shifting theorems
- Inverse Laplace Transforms using partial fractions`;

export function SubjectsView({
  subjects,
  onAddSubject,
  onUpdateSubject,
  onDeleteSubject,
  onToggleTopic,
  onAddTopic,
  onAppendParsedUnits,
  onExplainTopic,
  onNotify,
}: SubjectsViewProps) {
  const [subjectModalOpen, setSubjectModalOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [parserModalOpen, setParserModalOpen] = useState(false);
  const [parserTargetId, setParserTargetId] = useState<string>(subjects[0]?.id || '');

  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [difficulty, setDifficulty] = useState<Difficulty>('Medium');
  const [examTitle, setExamTitle] = useState('');
  const [examDate, setExamDate] = useState(toISODate(addDays(new Date(), 10)));
  const [weightage, setWeightage] = useState(25);

  const [rawSyllabus, setRawSyllabus] = useState('');
  const [parsing, setParsing] = useState(false);
  const [parseError, setParseError] = useState('');
  const [parsedUnits, setParsedUnits] = useState<ParsedSyllabusUnit[] | null>(null);

  const [addingTopicFor, setAddingTopicFor] = useState<string | null>(null);
  const [newTopicTitle, setNewTopicTitle] = useState('');
  const [newTopicMins, setNewTopicMins] = useState(40);

  const openCreateModal = () => {
    setEditingSubject(null);
    setCode('');
    setName('');
    setDifficulty('Medium');
    setExamTitle('');
    setExamDate(toISODate(addDays(new Date(), 14)));
    setWeightage(25);
    setSubjectModalOpen(true);
  };

  const openEditModal = (sub: Subject) => {
    setEditingSubject(sub);
    setCode(sub.code);
    setName(sub.name);
    setDifficulty(sub.difficulty);
    setExamTitle(sub.examTitle);
    setExamDate(sub.examDate);
    setWeightage(sub.weightage);
    setSubjectModalOpen(true);
  };

  const handleSaveSubject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    if (editingSubject) {
      onUpdateSubject({
        ...editingSubject,
        code: code.trim().toUpperCase() || editingSubject.code,
        name: name.trim(),
        difficulty,
        examTitle: examTitle.trim() || `${name.trim()} Assessment`,
        examDate,
        weightage: Math.min(100, Math.max(5, Number(weightage) || 20)),
      });
      onNotify(`Updated ${name.trim()}.`);
    } else {
      const newSub: Subject = {
        id: generateUuid(),
        code: code.trim().toUpperCase() || 'ENG102',
        name: name.trim(),
        difficulty,
        examTitle: examTitle.trim() || `${name.trim()} Mid-Sem`,
        examDate,
        weightage: Math.min(100, Math.max(5, Number(weightage) || 20)),
        accentHex: '#7C1D35',
        topics: [
          {
            id: generateUuid(),
            unitTitle: 'Unit 1: Core Foundations',
            title: `${name.trim()} Overview & Core Principles`,
            estimatedMinutes: 45,
            completed: false,
          },
        ],
      };
      onAddSubject(newSub);
      onNotify(`Added ${newSub.name} to your semester tracker.`);
    }
    setSubjectModalOpen(false);
  };

  const handleParseSyllabus = async () => {
    if (rawSyllabus.trim().length < 10) {
      setParseError('Please paste at least 10 characters of syllabus text.');
      return;
    }
    setParsing(true);
    setParseError('');
    setParsedUnits(null);

    const targetSub = subjects.find((s) => s.id === parserTargetId);

    try {
      const result = await parseSyllabusWithAI(
        rawSyllabus,
        targetSub?.name || 'Engineering Subject'
      );
      setParsedUnits(result.units);
      if (result.usedFallback) {
        onNotify('Parsed syllabus using local fallback parser.');
      }
    } catch (err: unknown) {
      setParseError(err instanceof Error ? err.message : 'Unable to parse syllabus right now.');
    } finally {
      setParsing(false);
    }
  };

  const handleCommitParsed = () => {
    if (!parsedUnits || parsedUnits.length === 0 || !parserTargetId) return;
    onAppendParsedUnits(parserTargetId, parsedUnits);
    const totalTopics = parsedUnits.reduce((acc, u) => acc + u.topics.length, 0);
    onNotify(`Imported ${totalTopics} AI-parsed topics into your syllabus.`);
    setParserModalOpen(false);
    setParsedUnits(null);
    setRawSyllabus('');
  };

  return (
    <div className="space-y-6">
      <div className="sp-card flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6">
        <div>
          <h1 className="font-editorial text-2xl font-semibold text-[#2A1219] dark:text-[#FBF5EE]">
            Subjects & Exam Syllabus
          </h1>
          <p className="mt-1 text-sm text-[#664851] dark:text-[#C4AAB2]">
            Track B.Tech 1st-year units, tune exam dates, and parse raw syllabi with Gemini AI.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              setParserTargetId(subjects[0]?.id || '');
              setParseError('');
              setParsedUnits(null);
              setParserModalOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-xl border border-[#E8C2CC] bg-[#FBEFF2] px-4 py-2.5 text-sm font-medium text-[#7C1D35] hover:bg-[#F6DCE3] dark:border-[#E06B88]/40 dark:bg-[#E06B88]/15 dark:text-[#E06B88] dark:hover:bg-[#E06B88]/25 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="h-4 w-4" />
            <span>Syllabus Parser</span>
          </button>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-xl bg-[#7C1D35] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#641529] dark:bg-[#E06B88] dark:text-[#160D11] dark:hover:bg-[#EA849D] transition-colors cursor-pointer whitespace-nowrap shadow-xs"
          >
            <Plus className="h-4 w-4" />
            <span>Add Subject</span>
          </button>
        </div>
      </div>

      {subjects.length === 0 ? (
        <div className="rounded-2xl border border-[#E6D4CB] bg-[#FFFDF9] p-12 text-center shadow-sm dark:border-[#3E262F] dark:bg-[#211419] dark:shadow-none">
          <BookOpen className="mx-auto h-10 w-10 text-[#7C1D35]/70 dark:text-[#E06B88]/70" />
          <h3 className="mt-4 text-lg font-semibold text-[#2A1219] dark:text-[#FBF5EE]">
            No subjects added yet
          </h3>
          <p className="mt-1 text-sm text-[#664851] dark:text-[#C4AAB2]">
            Add your first B.Tech course or parse your semester syllabus to begin scheduling.
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#7C1D35] px-4 py-2 text-sm font-semibold text-white dark:bg-[#E06B88] dark:text-[#160D11]"
          >
            <Plus className="h-4 w-4" />
            <span>Add First Subject</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {subjects.map((sub, idx) => {
            const doneCount = sub.topics.filter((t) => t.completed).length;
            const totalCount = sub.topics.length;
            const pct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;
            const days = daysUntil(sub.examDate);
            const priorityScore = computePriorityScore(sub);
            const colors = getSubjectColorTokens(sub, idx);

            return (
              <div
                key={sub.id}
                className="sp-card relative overflow-hidden p-6 pl-7 flex flex-col justify-between"
              >
                <span className={`absolute left-0 top-0 bottom-0 w-1.5 ${colors.stripeBg}`} />
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#664851] dark:text-[#C4AAB2]">
                        <span
                          className={`rounded-full border px-2.5 py-0.5 font-mono-tabular text-[11px] font-semibold ${colors.badgeClasses}`}
                        >
                          {sub.code}
                        </span>
                        <span>Weightage {sub.weightage}%</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular font-semibold text-amber-700 dark:text-amber-300">
                          AI Priority {priorityScore.toFixed(1)}
                        </span>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${getDifficultyBadgeClasses(
                            sub.difficulty
                          )}`}
                        >
                          {sub.difficulty === 'Hard' ? 'High' : sub.difficulty}
                        </span>
                      </div>
                      <h3 className="mt-2 text-lg font-semibold text-[#2A1219] dark:text-[#FBF5EE]">
                        {sub.name}
                      </h3>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditModal(sub)}
                        aria-label={`Edit ${sub.name}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E6D4CB] bg-[#FAF5EE] text-[#664851] hover:border-[#7C1D35]/50 hover:text-[#2A1219] dark:border-[#3E262F] dark:bg-[#160D11] dark:text-[#C4AAB2] dark:hover:border-[#E06B88]/50 dark:hover:text-[#FBF5EE] cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteSubject(sub.id);
                          onNotify(`Removed ${sub.name}.`);
                        }}
                        aria-label={`Delete ${sub.name}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E6D4CB] bg-[#FAF5EE] text-[#664851]/75 hover:border-[#FECACA] hover:bg-[#FEE2E2] hover:text-[#B91C1C] dark:border-[#3E262F] dark:bg-[#160D11] dark:text-[#C4AAB2]/70 dark:hover:border-red-500/40 dark:hover:text-red-300 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E6D4CB] bg-[#FAF5EE] px-3.5 py-2.5 text-xs dark:border-[#3E262F] dark:bg-[#160D11]">
                    <div className="flex items-center gap-2 text-[#2A1219] dark:text-[#FBF5EE]">
                      <Calendar className="h-3.5 w-3.5 text-[#7C1D35] dark:text-[#E06B88]" />
                      <span className="font-medium">{sub.examTitle}</span>
                    </div>
                    <span className="font-mono-tabular text-[#664851] dark:text-[#C4AAB2]">
                      {sub.examDate} ({days <= 0 ? 'Today' : `In ${days}d`})
                    </span>
                  </div>

                  <div className="mt-4 space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#664851] dark:text-[#C4AAB2]">Syllabus Mastery</span>
                      <span className="font-mono-tabular font-semibold text-[#2A1219] dark:text-[#FBF5EE]">
                        {doneCount}/{totalCount} topics ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#E6D4CB] dark:bg-[#3E262F]">
                      <div
                        className={`h-full rounded-full ${colors.progressBg} transition-all duration-300`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="mt-4 space-y-2.5 max-h-64 overflow-y-auto pr-1">
                    {sub.topics.map((topic) => (
                      <div
                        key={topic.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-[#E6D4CB] bg-[#FAF5EE] px-3.5 py-2.5 dark:border-[#3E262F] dark:bg-[#160D11]"
                      >
                        <button
                          type="button"
                          onClick={() => onToggleTopic(sub.id, topic.id)}
                          className="flex items-start gap-2.5 text-left min-w-0 flex-1 cursor-pointer"
                        >
                          {topic.completed ? (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2F6B4B] dark:text-[#4ADE80] mt-0.5" />
                          ) : (
                            <Circle className="h-4 w-4 shrink-0 text-[#D5BEC2] dark:text-[#C4AAB2]/40 mt-0.5" />
                          )}
                          <div className="min-w-0">
                            <p
                              className={`text-xs sm:text-sm font-medium ${
                                topic.completed
                                  ? 'line-through text-[#664851]/60 dark:text-[#C4AAB2]/50'
                                  : 'text-[#2A1219] dark:text-[#FBF5EE]'
                              }`}
                            >
                              {topic.title}
                            </p>
                            <p className="text-[11px] text-[#664851] dark:text-[#C4AAB2]">
                              {topic.unitTitle} ·{' '}
                              <span className="font-mono-tabular">{topic.estimatedMinutes}m</span>
                            </p>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            onExplainTopic(sub.name, topic.title, sub.difficulty, sub.examTitle)
                          }
                          className="rounded-lg border border-[#E8C2CC] bg-[#FBEFF2] px-2.5 py-1 text-[11px] font-medium text-[#7C1D35] hover:bg-[#7C1D35] hover:text-white dark:border-[#E06B88]/40 dark:bg-[#E06B88]/15 dark:text-[#E06B88] dark:hover:bg-[#E06B88] dark:hover:text-[#160D11] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                        >
                          AI Notes
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-4 pt-3.5 border-t border-[#E6D4CB] dark:border-[#3E262F]">
                  {addingTopicFor === sub.id ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={newTopicTitle}
                        onChange={(e) => setNewTopicTitle(e.target.value)}
                        placeholder="New syllabus topic..."
                        className="flex-1 min-w-[160px] rounded-lg border border-[#E6D4CB] bg-[#FAF5EE] px-3 py-1.5 text-xs text-[#2A1219] focus:border-[#7C1D35] focus:outline-none dark:border-[#3E262F] dark:bg-[#160D11] dark:text-[#FBF5EE] dark:focus:border-[#E06B88]"
                      />
                      <input
                        type="number"
                        min={15}
                        max={120}
                        value={newTopicMins}
                        onChange={(e) => setNewTopicMins(Number(e.target.value) || 40)}
                        className="w-16 rounded-lg border border-[#E6D4CB] bg-[#FAF5EE] px-2 py-1.5 text-xs font-mono-tabular text-[#2A1219] dark:border-[#3E262F] dark:bg-[#160D11] dark:text-[#FBF5EE]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!newTopicTitle.trim()) return;
                          onAddTopic(sub.id, newTopicTitle.trim(), 'Custom Unit', newTopicMins);
                          setNewTopicTitle('');
                          setAddingTopicFor(null);
                        }}
                        className="rounded-lg bg-[#7C1D35] px-3 py-1.5 text-xs font-semibold text-white dark:bg-[#E06B88] dark:text-[#160D11] cursor-pointer"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setAddingTopicFor(null)}
                        className="rounded-lg border border-[#E6D4CB] px-2.5 py-1.5 text-xs text-[#664851] dark:border-[#3E262F] dark:text-[#C4AAB2] cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setAddingTopicFor(sub.id);
                        setNewTopicTitle('');
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#7C1D35] dark:text-[#E06B88] hover:underline cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add Topic to {sub.code}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {subjectModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-[#E6D4CB] bg-[#FFFDF9] p-6 shadow-2xl dark:border-[#3E262F] dark:bg-[#211419]">
            <div className="flex items-center justify-between pb-4 border-b border-[#E6D4CB] dark:border-[#3E262F]">
              <h3 className="font-editorial text-xl font-semibold text-[#2A1219] dark:text-[#FBF5EE]">
                {editingSubject ? 'Edit Subject' : 'Add B.Tech Subject'}
              </h3>
              <button
                type="button"
                onClick={() => setSubjectModalOpen(false)}
                className="rounded-lg p-1.5 text-[#664851] hover:bg-[#FAF5EE] hover:text-[#2A1219] dark:text-[#C4AAB2] dark:hover:bg-[#160D11] dark:hover:text-[#FBF5EE] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveSubject} className="mt-4 space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-1">
                  <label className="block text-xs font-medium text-[#664851] dark:text-[#C4AAB2] mb-1">
                    Code
                  </label>
                  <input
                    type="text"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="PHY101"
                    className="w-full rounded-xl border border-[#E6D4CB] bg-[#FAF5EE] px-3 py-2 text-sm text-[#2A1219] focus:border-[#7C1D35] focus:outline-none dark:border-[#3E262F] dark:bg-[#160D11] dark:text-[#FBF5EE] dark:focus:border-[#E06B88]"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-[#664851] dark:text-[#C4AAB2] mb-1">
                    Subject Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Engineering Mechanics"
                    className="w-full rounded-xl border border-[#E6D4CB] bg-[#FAF5EE] px-3 py-2 text-sm text-[#2A1219] focus:border-[#7C1D35] focus:outline-none dark:border-[#3E262F] dark:bg-[#160D11] dark:text-[#FBF5EE] dark:focus:border-[#E06B88]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#664851] dark:text-[#C4AAB2] mb-1">
                    Difficulty Rating
                  </label>
                  <select
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value as Difficulty)}
                    className="w-full rounded-xl border border-[#E6D4CB] bg-[#FAF5EE] px-3 py-2 text-sm text-[#2A1219] focus:border-[#7C1D35] focus:outline-none dark:border-[#3E262F] dark:bg-[#160D11] dark:text-[#FBF5EE] dark:focus:border-[#E06B88]"
                  >
                    <option value="Easy">Easy</option>
                    <option value="Medium">Medium</option>
                    <option value="Hard">Hard</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#664851] dark:text-[#C4AAB2] mb-1">
                    Weightage (%)
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={100}
                    value={weightage}
                    onChange={(e) => setWeightage(Number(e.target.value))}
                    className="w-full rounded-xl border border-[#E6D4CB] bg-[#FAF5EE] px-3 py-2 text-sm font-mono-tabular text-[#2A1219] focus:border-[#7C1D35] focus:outline-none dark:border-[#3E262F] dark:bg-[#160D11] dark:text-[#FBF5EE] dark:focus:border-[#E06B88]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#664851] dark:text-[#C4AAB2] mb-1">
                    Upcoming Exam / Quiz
                  </label>
                  <input
                    type="text"
                    value={examTitle}
                    onChange={(e) => setExamTitle(e.target.value)}
                    placeholder="Mid-Sem Exam"
                    className="w-full rounded-xl border border-[#E6D4CB] bg-[#FAF5EE] px-3 py-2 text-sm text-[#2A1219] focus:border-[#7C1D35] focus:outline-none dark:border-[#3E262F] dark:bg-[#160D11] dark:text-[#FBF5EE] dark:focus:border-[#E06B88]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#664851] dark:text-[#C4AAB2] mb-1">
                    Exam Date
                  </label>
                  <input
                    type="date"
                    value={examDate}
                    onChange={(e) => setExamDate(e.target.value)}
                    className="w-full rounded-xl border border-[#E6D4CB] bg-[#FAF5EE] px-3 py-2 text-sm font-mono-tabular text-[#2A1219] focus:border-[#7C1D35] focus:outline-none dark:border-[#3E262F] dark:bg-[#160D11] dark:text-[#FBF5EE] dark:focus:border-[#E06B88]"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setSubjectModalOpen(false)}
                  className="rounded-xl border border-[#E6D4CB] bg-[#FAF5EE] px-4 py-2 text-sm font-medium text-[#664851] dark:border-[#3E262F] dark:bg-[#160D11] dark:text-[#C4AAB2] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#7C1D35] px-4 py-2 text-sm font-semibold text-white hover:bg-[#641529] dark:bg-[#E06B88] dark:text-[#160D11] dark:hover:bg-[#EA849D] cursor-pointer"
                >
                  {editingSubject ? 'Save Changes' : 'Create Subject'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {parserModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
          <div className="w-full max-w-2xl rounded-2xl border border-[#E6D4CB] bg-[#FFFDF9] p-6 shadow-2xl max-h-[90vh] overflow-y-auto dark:border-[#3E262F] dark:bg-[#211419]">
            <div className="flex items-center justify-between pb-4 border-b border-[#E6D4CB] dark:border-[#3E262F]">
              <div className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-[#7C1D35] dark:text-[#E06B88]" />
                <h3 className="font-editorial text-xl font-semibold text-[#2A1219] dark:text-[#FBF5EE]">
                  AI Syllabus Parser
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setParserModalOpen(false)}
                className="rounded-lg p-1.5 text-[#664851] hover:bg-[#FAF5EE] hover:text-[#2A1219] dark:text-[#C4AAB2] dark:hover:bg-[#160D11] dark:hover:text-[#FBF5EE] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                <div className="flex-1">
                  <label className="block text-xs font-medium text-[#664851] dark:text-[#C4AAB2] mb-1">
                    Target Subject
                  </label>
                  <select
                    value={parserTargetId}
                    onChange={(e) => setParserTargetId(e.target.value)}
                    className="w-full rounded-xl border border-[#E6D4CB] bg-[#FAF5EE] px-3 py-2 text-sm text-[#2A1219] focus:border-[#7C1D35] focus:outline-none dark:border-[#3E262F] dark:bg-[#160D11] dark:text-[#FBF5EE] dark:focus:border-[#E06B88]"
                  >
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.code} — {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() => setRawSyllabus(SAMPLE_SYLLABUS)}
                  className="rounded-xl border border-[#E6D4CB] bg-[#FAF5EE] px-3 py-2 text-xs font-medium text-[#7C1D35] hover:border-[#7C1D35]/50 dark:border-[#3E262F] dark:bg-[#160D11] dark:text-[#E06B88] dark:hover:border-[#E06B88]/50 cursor-pointer whitespace-nowrap"
                >
                  Load Sample B.Tech Syllabus
                </button>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#664851] dark:text-[#C4AAB2] mb-1">
                  Paste Raw University Syllabus Text
                </label>
                <textarea
                  rows={6}
                  value={rawSyllabus}
                  onChange={(e) => setRawSyllabus(e.target.value)}
                  placeholder="Paste units, modules, or bullet points from your semester syllabus PDF..."
                  className="w-full rounded-xl border border-[#E6D4CB] bg-[#FAF5EE] p-3 text-sm text-[#2A1219] placeholder:text-[#664851]/45 focus:border-[#7C1D35] focus:outline-none dark:border-[#3E262F] dark:bg-[#160D11] dark:text-[#FBF5EE] dark:placeholder:text-[#C4AAB2]/45 dark:focus:border-[#E06B88]"
                />
              </div>

              {parseError && (
                <div className="rounded-xl border border-[#FECACA] bg-[#FEE2E2] p-3 text-xs text-[#B91C1C] dark:border-red-500/35 dark:bg-red-500/10 dark:text-red-200">
                  {parseError}
                </div>
              )}

              {parsing && (
                <div className="space-y-2.5 rounded-xl border border-[#E8C2CC] bg-[#FAF5EE] p-4 animate-pulse dark:border-[#E06B88]/35 dark:bg-[#160D11]">
                  <div className="h-3.5 w-44 rounded bg-[#E6D4CB] dark:bg-[#3E262F]" />
                  <div className="h-8 w-full rounded-lg bg-[#FFFDF9] dark:bg-[#211419]" />
                  <div className="h-8 w-5/6 rounded-lg bg-[#FFFDF9] dark:bg-[#211419]" />
                </div>
              )}

              {parsedUnits && parsedUnits.length > 0 && (
                <div className="rounded-xl border border-[#C8E6D3] bg-[#EBF5EE]/50 p-4 space-y-3 dark:border-[#4ADE80]/30 dark:bg-[#160D11]">
                  <p className="text-xs font-semibold text-[#2F6B4B] dark:text-[#4ADE80]">
                    Extracted Units & Study Blocks ({parsedUnits.length} units)
                  </p>
                  <div className="space-y-3 max-h-52 overflow-y-auto pr-1">
                    {parsedUnits.map((unit, idx) => (
                      <div key={idx} className="space-y-1.5">
                        <p className="text-xs font-semibold text-[#2A1219] dark:text-[#FBF5EE]">
                          {unit.unitTitle}
                        </p>
                        {unit.topics.map((t, tIdx) => (
                          <div
                            key={tIdx}
                            className="flex items-center justify-between rounded-lg border border-[#E6D4CB] bg-[#FFFDF9] px-3 py-1.5 text-xs dark:border-[#3E262F] dark:bg-[#211419]"
                          >
                            <span className="text-[#664851] dark:text-[#C4AAB2]">{t.title}</span>
                            <span className="font-mono-tabular font-semibold text-[#7C1D35] dark:text-[#E06B88]">
                              {t.estimatedMinutes}m
                            </span>
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setParserModalOpen(false)}
                  className="rounded-xl border border-[#E6D4CB] bg-[#FAF5EE] px-4 py-2 text-sm font-medium text-[#664851] dark:border-[#3E262F] dark:bg-[#160D11] dark:text-[#C4AAB2] cursor-pointer"
                >
                  Cancel
                </button>
                {!parsedUnits ? (
                  <button
                    type="button"
                    disabled={parsing}
                    onClick={handleParseSyllabus}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#7C1D35] px-4 py-2 text-sm font-semibold text-white hover:bg-[#641529] dark:bg-[#E06B88] dark:text-[#160D11] dark:hover:bg-[#EA849D] disabled:opacity-60 cursor-pointer"
                  >
                    {parsing ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Parsing with Gemini...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4" />
                        <span>Auto-Split into Topics</span>
                      </>
                    )}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleCommitParsed}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#7C1D35] px-4 py-2 text-sm font-semibold text-white hover:bg-[#641529] dark:bg-[#E06B88] dark:text-[#160D11] dark:hover:bg-[#EA849D] cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Import Topics to Subject</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
