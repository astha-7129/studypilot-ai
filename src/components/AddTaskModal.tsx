import React, { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { Subject, StudyBlock } from '../types';
import { DAY_FULL_NAMES } from '../utils/planner';
import {
  addDays,
  generateUuid,
  getMondayOfCurrentWeek,
  getTodayDayIndex,
  toISODate,
} from '../data/seedData';

interface AddTaskModalProps {
  open: boolean;
  subjects: Subject[];
  onClose: () => void;
  onCreateTask: (block: StudyBlock) => void;
}

export function AddTaskModal({ open, subjects, onClose, onCreateTask }: AddTaskModalProps) {
  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState(subjects[0]?.id || 'sub-phy');
  const [dayIndex, setDayIndex] = useState(getTodayDayIndex());
  const [startTime, setStartTime] = useState('05:00 PM');
  const [durationMinutes, setDurationMinutes] = useState(45);
  const [type, setType] = useState<'study' | 'revision'>('study');

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const monday = getMondayOfCurrentWeek();
    const newBlock: StudyBlock = {
      id: generateUuid(),
      dayIndex,
      dateStr: toISODate(addDays(monday, dayIndex)),
      startTime,
      subjectId: subjectId || subjects[0]?.id || 'sub-phy',
      title: title.trim(),
      durationMinutes,
      type,
      reasonTag: type === 'revision' ? 'Spaced Revision' : 'Custom Student Task',
      completed: false,
      xpValue: durationMinutes >= 45 ? 50 : 35,
    };

    onCreateTask(newBlock);
    setTitle('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2A1219]/45 dark:bg-black/75 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-2xl border border-[#E6D4CB] bg-[#FFFDF9] p-6 shadow-2xl dark:border-[#3E262F] dark:bg-[#211419]">
        <div className="flex items-center justify-between pb-4 border-b border-[#E6D4CB] dark:border-[#3E262F]">
          <h3 className="font-editorial text-xl font-semibold text-[#2A1219] dark:text-[#FBF5EE]">
            Schedule New Study Task
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-[#664851] hover:bg-[#FAF5EE] hover:text-[#2A1219] dark:text-[#C4AAB2] dark:hover:bg-[#160D11] dark:hover:text-[#FBF5EE] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#664851] dark:text-[#C4AAB2] mb-1.5">
              Task / Topic
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Solve 10 Projectile Motion Numericals"
              className="w-full rounded-xl border border-[#E6D4CB] bg-[#FAF5EE] px-3.5 py-2.5 text-sm text-[#2A1219] placeholder:text-[#664851]/55 focus:border-[#7C1D35] focus:outline-none dark:border-[#3E262F] dark:bg-[#160D11] dark:text-[#FBF5EE] dark:placeholder:text-[#C4AAB2]/45 dark:focus:border-[#E06B88]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#664851] dark:text-[#C4AAB2] mb-1.5">
                Subject
              </label>
              <select
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="w-full rounded-xl border border-[#E6D4CB] bg-[#FAF5EE] px-3 py-2.5 text-sm text-[#2A1219] focus:border-[#7C1D35] focus:outline-none dark:border-[#3E262F] dark:bg-[#160D11] dark:text-[#FBF5EE] dark:focus:border-[#E06B88]"
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id} className="bg-[#FFFDF9] dark:bg-[#211419]">
                    {s.code} · {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#664851] dark:text-[#C4AAB2] mb-1.5">
                Session Type
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as 'study' | 'revision')}
                className="w-full rounded-xl border border-[#E6D4CB] bg-[#FAF5EE] px-3 py-2.5 text-sm text-[#2A1219] focus:border-[#7C1D35] focus:outline-none dark:border-[#3E262F] dark:bg-[#160D11] dark:text-[#FBF5EE] dark:focus:border-[#E06B88]"
              >
                <option value="study" className="bg-[#FFFDF9] dark:bg-[#211419]">
                  Deep Study Block
                </option>
                <option value="revision" className="bg-[#FFFDF9] dark:bg-[#211419]">
                  Spaced Revision
                </option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#664851] dark:text-[#C4AAB2] mb-1.5">
                Day
              </label>
              <select
                value={dayIndex}
                onChange={(e) => setDayIndex(Number(e.target.value))}
                className="w-full rounded-xl border border-[#E6D4CB] bg-[#FAF5EE] px-3 py-2.5 text-sm text-[#2A1219] focus:border-[#7C1D35] focus:outline-none dark:border-[#3E262F] dark:bg-[#160D11] dark:text-[#FBF5EE] dark:focus:border-[#E06B88]"
              >
                {DAY_FULL_NAMES.map((day, idx) => (
                  <option key={day} value={idx} className="bg-[#FFFDF9] dark:bg-[#211419]">
                    {day}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#664851] dark:text-[#C4AAB2] mb-1.5">
                Start Time
              </label>
              <input
                type="text"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full rounded-xl border border-[#E6D4CB] bg-[#FAF5EE] px-3 py-2.5 text-sm font-mono-tabular text-[#2A1219] focus:border-[#7C1D35] focus:outline-none dark:border-[#3E262F] dark:bg-[#160D11] dark:text-[#FBF5EE] dark:focus:border-[#E06B88]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#664851] dark:text-[#C4AAB2] mb-1.5">
                Duration (min)
              </label>
              <select
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="w-full rounded-xl border border-[#E6D4CB] bg-[#FAF5EE] px-3 py-2.5 text-sm font-mono-tabular text-[#2A1219] focus:border-[#7C1D35] focus:outline-none dark:border-[#3E262F] dark:bg-[#160D11] dark:text-[#FBF5EE] dark:focus:border-[#E06B88]"
              >
                <option value={25} className="bg-[#FFFDF9] dark:bg-[#211419]">25 min</option>
                <option value={45} className="bg-[#FFFDF9] dark:bg-[#211419]">45 min</option>
                <option value={60} className="bg-[#FFFDF9] dark:bg-[#211419]">60 min</option>
              </select>
            </div>
          </div>

          <div className="pt-3 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#E6D4CB] bg-[#FAF5EE] px-4 py-2 text-sm font-medium text-[#664851] hover:text-[#2A1219] dark:border-[#3E262F] dark:bg-[#160D11] dark:text-[#C4AAB2] dark:hover:text-[#FBF5EE] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl bg-[#7C1D35] px-4 py-2 text-sm font-semibold text-white hover:bg-[#641529] dark:bg-[#E06B88] dark:text-[#160D11] dark:hover:bg-[#EA849D] transition-colors cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Add to Weekly Plan</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
