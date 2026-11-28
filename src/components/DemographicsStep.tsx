import React, { useEffect, useState } from 'react';
import { Check, ArrowLeft, ArrowRight, Info } from 'lucide-react';
import {
  DEMOGRAPHIC_QUESTIONS,
  QUESTIONNAIRE_META,
} from '../data/questionnaire';

interface DemographicsStepProps {
  values: Record<string, string>;
  onChange: (id: string, value: string) => void;
  onPrev: () => void;
  onNext: () => void;
  validationTrigger?: number;
}

export const DemographicsStep: React.FC<DemographicsStepProps> = ({
  values,
  onChange,
  onPrev,
  onNext,
  validationTrigger = 0,
}) => {
  const [showIncompleteNotice, setShowIncompleteNotice] = useState(false);

  const missingQuestions = DEMOGRAPHIC_QUESTIONS.filter(
    (q) => !(values[q.id] || '').trim()
  );
  const answeredCount = DEMOGRAPHIC_QUESTIONS.length - missingQuestions.length;

  const scrollToFirstMissing = () => {
    if (missingQuestions.length === 0) return;
    const first = missingQuestions[0];
    const el = document.getElementById(`field-${first.id}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  useEffect(() => {
    if (missingQuestions.length === 0 && showIncompleteNotice) {
      setShowIncompleteNotice(false);
    }
  }, [missingQuestions.length, showIncompleteNotice]);

  useEffect(() => {
    if (validationTrigger > 0 && missingQuestions.length > 0) {
      setShowIncompleteNotice(true);
      setTimeout(scrollToFirstMissing, 60);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [validationTrigger]);

  const handleNextClick = () => {
    if (missingQuestions.length > 0) {
      setShowIncompleteNotice(true);
      setTimeout(scrollToFirstMissing, 60);
      return;
    }
    onNext();
  };

  return (
    <section aria-labelledby="part1-heading" className="space-y-6">
      <div className="rounded-xl border border-slate-800 bg-[#162032]/90 p-6 shadow-xl sm:p-8">
        <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-slate-800 pb-5">
          <div>
            <h2
              id="part1-heading"
              className="font-display text-xl font-bold text-slate-50 sm:text-2xl"
            >
              {QUESTIONNAIRE_META.part1Title}
            </h2>
            <p className="mt-1.5 text-sm text-slate-300">
              {QUESTIONNAIRE_META.part1Instruction}
            </p>
          </div>
          <div className="text-sm font-semibold text-emerald-400 tabular-nums whitespace-nowrap">
            مكتمل: {answeredCount} / {DEMOGRAPHIC_QUESTIONS.length}
          </div>
        </div>

        {/* Gentle Incomplete Visual Notice */}
        {showIncompleteNotice && missingQuestions.length > 0 && (
          <div
            role="status"
            aria-live="polite"
            className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-amber-400/40 bg-amber-500/10 p-4 text-sm text-amber-100"
          >
            <div className="flex items-start gap-3">
              <Info className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
              <div>
                <p className="font-semibold text-amber-200">
                  لطفاً، تبقّى ({missingQuestions.length}) من حقول البيانات الأولية لم يُستكمل بعد
                </p>
                <p className="mt-0.5 text-xs text-amber-200/80">
                  تم تمييز الحقول المتبقية أدناه باللون الذهبي لتتمكن من إكمالها بسهولة.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={scrollToFirstMissing}
                className="min-h-[36px] rounded-lg border border-amber-400/50 bg-[#0F172A] px-3 py-1.5 text-xs font-semibold text-amber-200 transition-colors hover:bg-slate-800 whitespace-nowrap"
              >
                الانتقال لأول حقل متبقٍ
              </button>
              <button
                type="button"
                onClick={onNext}
                className="min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-medium text-amber-200/90 underline-offset-4 hover:underline whitespace-nowrap"
              >
                المتابعة مؤقتاً
              </button>
            </div>
          </div>
        )}

        <div className="mt-6 grid grid-cols-1 gap-8 md:grid-cols-2">
          {DEMOGRAPHIC_QUESTIONS.map((dq) => {
            const currentVal = values[dq.id] || '';
            const isMissingHighlight =
              showIncompleteNotice && currentVal.trim().length === 0;
            return (
              <div
                key={dq.id}
                id={`field-${dq.id}`}
                className={`space-y-3 rounded-xl p-3.5 -m-3.5 transition-all duration-150 ${
                  isMissingHighlight
                    ? 'border border-amber-400/50 bg-amber-500/[0.06]'
                    : 'border border-transparent'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor={dq.type === 'text' ? `input-${dq.id}` : undefined}
                    className="block text-base font-semibold tracking-[0.005em] text-slate-100"
                  >
                    <span className="ml-1.5 text-emerald-400 tabular-nums">
                      {dq.number}.
                    </span>
                    {dq.label}
                  </label>
                  {isMissingHighlight && (
                    <span className="text-xs font-medium text-amber-300 whitespace-nowrap">
                      مطلوب
                    </span>
                  )}
                </div>

                {dq.type === 'choice' && dq.options ? (
                  <div
                    role="radiogroup"
                    aria-label={dq.label}
                    className="grid grid-cols-1 gap-2.5 sm:grid-cols-2"
                  >
                    {dq.options.map((option) => {
                      const isSelected = currentVal === option;
                      return (
                        <button
                          key={option}
                          type="button"
                          role="radio"
                          aria-checked={isSelected}
                          onClick={() => onChange(dq.id, option)}
                          className={`flex min-h-[46px] items-center justify-between gap-2 rounded-lg border px-4 py-2.5 text-right text-sm font-medium transition-all duration-150 focus-visible:outline-2 focus-visible:outline-emerald-400 ${
                            isSelected
                              ? 'border-emerald-400/80 bg-emerald-500/18 text-emerald-200 font-semibold shadow-sm'
                              : isMissingHighlight
                              ? 'border-amber-400/40 bg-[#0F172A]/80 text-slate-200 hover:-translate-y-0.5 hover:border-amber-300'
                              : 'border-slate-700/80 bg-[#0F172A]/70 text-slate-200 hover:-translate-y-0.5 hover:border-slate-500 hover:bg-slate-800/80'
                          }`}
                        >
                          <span className="leading-snug">{option}</span>
                          <span
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
                              isSelected
                                ? 'border-emerald-400 bg-emerald-500 text-slate-950'
                                : 'border-slate-600 bg-slate-900'
                            }`}
                          >
                            {isSelected && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div>
                    <input
                      id={`input-${dq.id}`}
                      type="text"
                      value={currentVal}
                      onChange={(e) => onChange(dq.id, e.target.value)}
                      placeholder={dq.placeholder}
                      className={`min-h-[46px] w-full rounded-lg border bg-[#0F172A]/80 px-4 py-2.5 text-base text-slate-100 placeholder:text-slate-500 transition-colors focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/25 ${
                        isMissingHighlight
                          ? 'border-amber-400/60'
                          : 'border-slate-700'
                      }`}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-8 flex items-center justify-between gap-4 border-t border-slate-800 pt-6">
          <button
            type="button"
            onClick={onPrev}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-700 bg-slate-800/80 px-5 py-2.5 text-sm font-semibold text-slate-200 transition-colors hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-emerald-400 whitespace-nowrap shrink-0"
          >
            <ArrowRight className="h-4 w-4" />
            <span>المقدمة</span>
          </button>

          <button
            type="button"
            onClick={handleNextClick}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white transition-all duration-150 hover:bg-emerald-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 whitespace-nowrap shrink-0"
          >
            <span>المحور الأول: أبعاد ستيفلبيم (CIPP)</span>
            <ArrowLeft className="h-4 w-4" />
          </button>
        </div>
      </div>
    </section>
  );
};
