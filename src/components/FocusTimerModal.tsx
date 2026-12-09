import { useEffect, useState } from 'react';
import { Award, Maximize2, Minimize2, Pause, Play, RotateCcw, Star, X } from 'lucide-react';

interface FocusTimerModalProps {
  open: boolean;
  subjectName: string;
  topicTitle: string;
  initialMinutes: number;
  onClose: () => void;
  onCompleteSession: (payload: {
    actualMinutes: number;
    focusRating: number;
    notes: string;
    status: 'completed' | 'skipped';
  }) => void;
}

export function FocusTimerModal({
  open,
  subjectName,
  topicTitle,
  initialMinutes,
  onClose,
  onCompleteSession,
}: FocusTimerModalProps) {
  const [totalSeconds, setTotalSeconds] = useState(initialMinutes * 60);
  const [remainingSeconds, setRemainingSeconds] = useState(initialMinutes * 60);
  const [running, setRunning] = useState(true);
  const [minimized, setMinimized] = useState(false);
  const [notes, setNotes] = useState('');
  const [focusRating, setFocusRating] = useState(5);

  useEffect(() => {
    if (open) {
      const secs = Math.max(1, initialMinutes) * 60;
      setTotalSeconds(secs);
      setRemainingSeconds(secs);
      setRunning(true);
      setMinimized(false);
      setNotes('');
      setFocusRating(5);
    }
  }, [open, initialMinutes, topicTitle]);

  useEffect(() => {
    if (!open || !running) return;
    const id = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          setRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [open, running]);

  if (!open) return null;

  const mins = Math.floor(remainingSeconds / 60);
  const secs = remainingSeconds % 60;
  const formattedTime = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  const progress = totalSeconds > 0 ? (totalSeconds - remainingSeconds) / totalSeconds : 0;
  const radius = 78;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference * (1 - progress);

  const elapsedMinutes = Math.max(
    1,
    Math.round((totalSeconds - remainingSeconds) / 60) || initialMinutes
  );

  const applyPreset = (presetMins: number) => {
    const secs = presetMins * 60;
    setTotalSeconds(secs);
    setRemainingSeconds(secs);
    setRunning(false);
  };

  if (minimized) {
    return (
      <div className="fixed bottom-5 left-5 z-50 flex items-center gap-3 rounded-2xl border border-[#E6D4CB] bg-[#FFFDF9]/95 px-4 py-3 shadow-xl backdrop-blur-md dark:border-[#3E262F] dark:bg-[#211419]/95">
        <div className="min-w-0 max-w-[180px]">
          <p className="text-[11px] font-medium text-[#7C1D35] dark:text-[#E06B88] truncate">
            {subjectName}
          </p>
          <p className="text-xs font-semibold text-[#2A1219] dark:text-[#FBF5EE] truncate">
            {topicTitle}
          </p>
        </div>
        <span className="font-mono-tabular text-base font-semibold text-[#2A1219] dark:text-[#FBF5EE] px-2">
          {formattedTime}
        </span>
        <button
          type="button"
          onClick={() => setRunning((r) => !r)}
          aria-label={running ? 'Pause timer' : 'Resume timer'}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#7C1D35] text-white hover:bg-[#641529] dark:bg-[#E06B88] dark:text-[#160D11] dark:hover:bg-[#EA849D] transition-colors cursor-pointer"
        >
          {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 fill-current" />}
        </button>
        <button
          type="button"
          onClick={() => setMinimized(false)}
          aria-label="Expand focus timer"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E6D4CB] bg-[#FAF5EE] text-[#2A1219] hover:border-[#7C1D35]/50 dark:border-[#3E262F] dark:bg-[#160D11] dark:text-[#FBF5EE] dark:hover:border-[#E06B88]/50 transition-colors cursor-pointer"
        >
          <Maximize2 className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2A1219]/45 dark:bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-3xl border border-[#E6D4CB] bg-[#FFFDF9] p-6 shadow-2xl dark:border-[#3E262F] dark:bg-[#211419]">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E6D4CB] dark:border-[#3E262F]">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#7C1D35] dark:text-[#E06B88]">
              {running ? 'Active Focus Session' : 'Timer Paused'} · {subjectName}
            </p>
            <h3 className="mt-1 font-editorial text-xl font-semibold text-[#2A1219] dark:text-[#FBF5EE] truncate">
              {topicTitle}
            </h3>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setMinimized(true)}
              aria-label="Minimize focus timer"
              title="Minimize to floating widget"
              className="rounded-lg p-1.5 text-[#664851] hover:bg-[#FAF5EE] hover:text-[#2A1219] dark:text-[#C4AAB2] dark:hover:bg-[#160D11] dark:hover:text-[#FBF5EE] cursor-pointer"
            >
              <Minimize2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close focus timer"
              className="rounded-lg p-1.5 text-[#664851] hover:bg-[#FAF5EE] hover:text-[#2A1219] dark:text-[#C4AAB2] dark:hover:bg-[#160D11] dark:hover:text-[#FBF5EE] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="my-6 flex flex-col items-center">
          <div className="relative flex h-48 w-48 items-center justify-center">
            <svg className="h-full w-full -rotate-90" viewBox="0 0 180 180">
              <circle
                cx="90"
                cy="90"
                r={radius}
                fill="none"
                strokeWidth="8"
                className="stroke-[#E6D4CB] dark:stroke-[#3E262F]"
              />
              <circle
                cx="90"
                cy="90"
                r={radius}
                fill="none"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeOffset}
                className="stroke-[#7C1D35] dark:stroke-[#E06B88] transition-all duration-500"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-mono-tabular text-4xl font-semibold tracking-tight text-[#2A1219] dark:text-[#FBF5EE]">
                {formattedTime}
              </span>
              <span className="mt-1 text-xs text-[#664851] dark:text-[#C4AAB2]">
                {Math.round(totalSeconds / 60)}m Deep Work
              </span>
            </div>
          </div>

          <div className="mt-4 flex items-center gap-3">
            <button
              type="button"
              onClick={() => setRunning((r) => !r)}
              className="inline-flex items-center gap-2 rounded-xl border border-[#E6D4CB] bg-[#FAF5EE] px-4 py-2 text-sm font-medium text-[#2A1219] hover:border-[#7C1D35]/50 dark:border-[#3E262F] dark:bg-[#160D11] dark:text-[#FBF5EE] dark:hover:border-[#E06B88]/60 cursor-pointer"
            >
              {running ? (
                <>
                  <Pause className="h-4 w-4 text-[#7C1D35] dark:text-[#E06B88]" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 text-[#7C1D35] dark:text-[#E06B88]" />
                  <span>Resume</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setRemainingSeconds(totalSeconds);
                setRunning(false);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6D4CB] bg-[#FAF5EE] px-3 py-2 text-sm text-[#664851] hover:text-[#2A1219] dark:border-[#3E262F] dark:bg-[#160D11] dark:text-[#C4AAB2] dark:hover:text-[#FBF5EE] cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Reset</span>
            </button>
          </div>

          <div className="mt-3 flex items-center gap-2">
            {[25, 45, 60].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => applyPreset(m)}
                className={`rounded-lg px-2.5 py-1 text-xs font-mono-tabular border transition-colors cursor-pointer ${
                  Math.round(totalSeconds / 60) === m
                    ? 'border-[#E8C2CC] bg-[#FBEFF2] text-[#7C1D35] font-semibold dark:border-[#E06B88]/50 dark:bg-[#E06B88]/15 dark:text-[#E06B88]'
                    : 'border-[#E6D4CB] bg-[#FAF5EE] text-[#664851] dark:border-[#3E262F] dark:bg-[#160D11] dark:text-[#C4AAB2]'
                }`}
              >
                {m}m
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3 border-t border-[#E6D4CB] pt-4 dark:border-[#3E262F]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#664851] dark:text-[#C4AAB2]">
              Focus Rating
            </span>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setFocusRating(star)}
                  aria-label={`Rate focus ${star} out of 5`}
                  className="p-0.5 cursor-pointer"
                >
                  <Star
                    className={`h-4 w-4 ${
                      star <= focusRating
                        ? 'fill-[#D97706] text-[#D97706] dark:fill-[#F59E0B] dark:text-[#F59E0B]'
                        : 'text-[#E6D4CB] dark:text-[#3E262F]'
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Quick takeaway or formulas reviewed during this block..."
            className="w-full rounded-xl border border-[#E6D4CB] bg-[#FAF5EE] p-3 text-xs text-[#2A1219] placeholder:text-[#664851]/60 focus:border-[#7C1D35] focus:outline-none dark:border-[#3E262F] dark:bg-[#160D11] dark:text-[#FBF5EE] dark:placeholder:text-[#C4AAB2]/50 dark:focus:border-[#E06B88]"
          />

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={() =>
                onCompleteSession({
                  actualMinutes: 0,
                  focusRating: 2,
                  notes: notes.trim() || 'Session skipped / postponed.',
                  status: 'skipped',
                })
              }
              className="rounded-xl border border-[#E6D4CB] bg-[#FAF5EE] px-3.5 py-2 text-xs font-medium text-[#664851] hover:border-[#D97706]/50 hover:text-[#B45309] dark:border-[#3E262F] dark:bg-[#160D11] dark:text-[#C4AAB2] dark:hover:border-[#F59E0B]/50 dark:hover:text-[#F59E0B] cursor-pointer"
            >
              Mark Skipped
            </button>

            <button
              type="button"
              onClick={() =>
                onCompleteSession({
                  actualMinutes:
                    remainingSeconds === 0 ? Math.round(totalSeconds / 60) : elapsedMinutes,
                  focusRating,
                  notes: notes.trim() || `Completed focused study on ${topicTitle}.`,
                  status: 'completed',
                })
              }
              className="inline-flex items-center gap-2 rounded-xl bg-[#7C1D35] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#641529] dark:bg-[#E06B88] dark:text-[#160D11] dark:hover:bg-[#EA849D] transition-colors cursor-pointer"
            >
              <Award className="h-4 w-4" />
              <span>Complete & Claim +50 XP</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
