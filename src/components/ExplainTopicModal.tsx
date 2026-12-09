import { useEffect, useState } from 'react';
import {
  BookOpenCheck,
  CheckCircle2,
  Lightbulb,
  Loader2,
  Play,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import { AiTopicExplanation } from '../types';

interface ExplainTopicModalProps {
  open: boolean;
  subjectName: string;
  topicTitle: string;
  loading: boolean;
  error: string;
  explanation: AiTopicExplanation | null;
  onClose: () => void;
  onStartFocus: () => void;
}

export function ExplainTopicModal({
  open,
  subjectName,
  topicTitle,
  loading,
  error,
  explanation,
  onClose,
  onStartFocus,
}: ExplainTopicModalProps) {
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});

  useEffect(() => {
    setSelectedAnswers({});
  }, [topicTitle, explanation]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2A1219]/45 dark:bg-black/75 p-4 backdrop-blur-xs">
      <div className="w-full max-w-2xl rounded-2xl border border-[#E6D4CB] bg-[#FFFDF9] p-6 shadow-2xl max-h-[88vh] overflow-y-auto dark:border-[#3E262F] dark:bg-[#211419]">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E6D4CB] dark:border-[#3E262F]">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#7C1D35] dark:text-[#E06B88]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>AI Concept Brief · {subjectName}</span>
            </div>
            <h3 className="mt-1 font-editorial text-xl font-semibold text-[#2A1219] dark:text-[#FBF5EE]">
              {topicTitle}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close AI explanation"
            className="rounded-lg p-1.5 text-[#664851] hover:bg-[#FAF5EE] hover:text-[#2A1219] dark:text-[#C4AAB2] dark:hover:bg-[#160D11] dark:hover:text-[#FBF5EE] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5">
          {loading && (
            <div className="space-y-4 py-4">
              <div className="flex items-center gap-3 rounded-xl border border-[#E8C2CC] bg-[#FBEFF2] px-4 py-3 dark:border-[#E06B88]/35 dark:bg-[#160D11]">
                <Loader2 className="h-5 w-5 animate-spin text-[#7C1D35] dark:text-[#E06B88] shrink-0" />
                <div>
                  <p className="text-sm font-medium text-[#2A1219] dark:text-[#FBF5EE]">
                    Synthesizing 5-bullet exam brief & 2 practice MCQs with Gemini...
                  </p>
                  <p className="text-xs text-[#664851] dark:text-[#C4AAB2]">
                    Structuring formulas, intuition, and self-check answers.
                  </p>
                </div>
              </div>

              <div className="space-y-3 animate-pulse">
                <div className="h-20 rounded-xl border border-[#E6D4CB] bg-[#FAF5EE] dark:border-[#3E262F] dark:bg-[#160D11]" />
                <div className="h-32 rounded-xl border border-[#E6D4CB] bg-[#FAF5EE] dark:border-[#3E262F] dark:bg-[#160D11]" />
                <div className="h-24 rounded-xl border border-[#E6D4CB] bg-[#FAF5EE] dark:border-[#3E262F] dark:bg-[#160D11]" />
              </div>
            </div>
          )}

          {!loading && error && (
            <div className="rounded-xl border border-[#FECACA] bg-[#FEE2E2] p-4 text-sm text-[#B91C1C] dark:border-red-500/40 dark:bg-red-500/10 dark:text-red-200">
              {error}
            </div>
          )}

          {!loading && !error && explanation && (
            <div className="space-y-5">
              <div className="rounded-xl border border-[#E6D4CB] bg-[#FAF5EE] p-4 dark:border-[#3E262F] dark:bg-[#160D11]">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <p className="text-xs font-semibold text-[#7C1D35] dark:text-[#E06B88]">
                    Conceptual Overview
                  </p>
                  {explanation.usedFallback && (
                    <span className="rounded-full bg-[#FEF3C7] px-2 py-0.5 text-[11px] font-mono-tabular font-medium text-[#B45309] dark:bg-[#F59E0B]/15 dark:text-[#F59E0B]">
                      Offline Exam Brief
                    </span>
                  )}
                </div>
                <p className="text-sm text-[#2A1219] dark:text-[#FBF5EE] leading-relaxed">
                  {explanation.summary}
                </p>
              </div>

              {/* 5-Bullet Exam Revision Summary */}
              <div className="rounded-xl border border-[#E6D4CB] bg-[#FAF5EE] p-4 dark:border-[#3E262F] dark:bg-[#160D11]">
                <p className="text-xs font-semibold text-[#7C1D35] dark:text-[#E06B88] mb-2.5">
                  5-Point Exam Revision Summary
                </p>
                <ul className="space-y-2.5 text-xs text-[#2A1219]/90 dark:text-[#FBF5EE]/90 leading-relaxed">
                  {explanation.revisionBullets.slice(0, 5).map((item, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <span className="font-mono-tabular font-semibold text-[#7C1D35] dark:text-[#E06B88] shrink-0">
                        0{i + 1}.
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-xl border border-[#E6D4CB] bg-[#FAF5EE] p-4 dark:border-[#3E262F] dark:bg-[#160D11]">
                  <p className="text-xs font-semibold text-[#7C1D35] dark:text-[#E06B88] mb-2">
                    Key Formulas / Patterns
                  </p>
                  <ul className="space-y-2 font-mono-tabular text-xs text-[#2A1219] dark:text-[#FBF5EE]">
                    {explanation.keyFormulas.map((formula, i) => (
                      <li
                        key={i}
                        className="rounded-lg border border-[#E6D4CB] bg-[#FFFDF9] px-2.5 py-1.5 dark:border-[#3E262F] dark:bg-[#211419]"
                      >
                        {formula}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border border-[#B8DEC5] bg-[#EBF5EE] p-4 flex items-start gap-3 dark:border-[#4ADE80]/30 dark:bg-[#4ADE80]/10">
                  <Lightbulb className="h-4 w-4 text-[#2F6B4B] dark:text-[#4ADE80] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-semibold text-[#2F6B4B] dark:text-[#4ADE80]">
                      High-Yield Exam Tip
                    </p>
                    <p className="mt-1.5 text-xs text-[#2A1219] dark:text-[#FBF5EE]/90 leading-relaxed">
                      {explanation.examTip}
                    </p>
                  </div>
                </div>
              </div>

              {/* 2 Interactive Multiple-Choice Practice Questions */}
              <div className="space-y-3">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#7C1D35] dark:text-[#E06B88]">
                  <BookOpenCheck className="h-3.5 w-3.5" />
                  <span>Practice Checkpoint (2 Multiple-Choice Questions)</span>
                </div>

                {explanation.mcqs.slice(0, 2).map((mcq, qIdx) => {
                  const chosen = selectedAnswers[qIdx];
                  const answered = chosen !== undefined;

                  return (
                    <div
                      key={qIdx}
                      className="rounded-xl border border-[#E6D4CB] bg-[#FAF5EE] p-4 space-y-3 dark:border-[#3E262F] dark:bg-[#160D11]"
                    >
                      <p className="text-sm font-medium text-[#2A1219] dark:text-[#FBF5EE]">
                        <span className="font-mono-tabular text-[#7C1D35] dark:text-[#E06B88] mr-1.5">
                          Q{qIdx + 1}.
                        </span>
                        {mcq.question}
                      </p>

                      <div className="grid grid-cols-1 gap-2">
                        {mcq.options.map((opt, oIdx) => {
                          const isSelected = chosen === oIdx;
                          const isCorrect = oIdx === mcq.correctIndex;

                          let btnStyle =
                            'border-[#E6D4CB] bg-[#FFFDF9] text-[#2A1219] hover:border-[#7C1D35]/50 dark:border-[#3E262F] dark:bg-[#211419] dark:text-[#FBF5EE] dark:hover:border-[#E06B88]/50';
                          if (answered) {
                            if (isCorrect) {
                              btnStyle =
                                'border-[#2F6B4B]/45 bg-[#EBF5EE] text-[#2F6B4B] font-medium dark:border-[#4ADE80]/60 dark:bg-[#4ADE80]/15 dark:text-[#4ADE80]';
                            } else if (isSelected) {
                              btnStyle =
                                'border-[#FCA5A5] bg-[#FEE2E2] text-[#B91C1C] dark:border-red-500/60 dark:bg-red-500/15 dark:text-red-300';
                            } else {
                              btnStyle =
                                'border-[#E6D4CB] bg-[#FFFDF9]/60 text-[#664851]/60 dark:border-[#3E262F] dark:bg-[#211419]/50 dark:text-[#C4AAB2]/55';
                            }
                          }

                          return (
                            <button
                              key={oIdx}
                              type="button"
                              onClick={() =>
                                setSelectedAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))
                              }
                              className={`w-full text-left flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs transition-colors cursor-pointer ${btnStyle}`}
                            >
                              <span>
                                <span className="font-mono-tabular font-semibold mr-2">
                                  {String.fromCharCode(65 + oIdx)}.
                                </span>
                                {opt}
                              </span>
                              {answered && isCorrect && (
                                <CheckCircle2 className="h-3.5 w-3.5 text-[#2F6B4B] dark:text-[#4ADE80] shrink-0" />
                              )}
                              {answered && isSelected && !isCorrect && (
                                <XCircle className="h-3.5 w-3.5 text-[#B91C1C] dark:text-red-300 shrink-0" />
                              )}
                            </button>
                          );
                        })}
                      </div>

                      {answered && (
                        <p className="rounded-lg border border-[#E6D4CB] bg-[#FFFDF9] px-3 py-2 text-xs text-[#664851] dark:border-[#3E262F] dark:bg-[#211419] dark:text-[#C4AAB2] leading-relaxed">
                          <span className="font-semibold text-[#2F6B4B] dark:text-[#4ADE80]">
                            Answer:{' '}
                          </span>
                          {mcq.explanation}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="mt-6 pt-4 border-t border-[#E6D4CB] flex justify-end gap-3 dark:border-[#3E262F]">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#E6D4CB] bg-[#FAF5EE] px-4 py-2 text-sm font-medium text-[#664851] hover:text-[#2A1219] dark:border-[#3E262F] dark:bg-[#160D11] dark:text-[#C4AAB2] dark:hover:text-[#FBF5EE] cursor-pointer"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onStartFocus();
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-[#7C1D35] px-4 py-2 text-sm font-semibold text-white hover:bg-[#641529] dark:bg-[#E06B88] dark:text-[#160D11] dark:hover:bg-[#EA849D] transition-colors cursor-pointer"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>Start Focus on This Topic</span>
          </button>
        </div>
      </div>
    </div>
  );
}
