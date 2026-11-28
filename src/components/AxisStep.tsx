import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Filter, Info } from 'lucide-react';
import {
  Axis,
  LIKERT_OPTIONS,
  LikertOptionValue,
  QUESTIONNAIRE_META,
} from '../data/questionnaire';

interface AxisStepProps {
  axis: Axis;
  values: Record<string, LikertOptionValue>;
  onChange: (itemId: string, value: LikertOptionValue) => void;
  prevLabel: string;
  nextLabel: string;
  onPrev: () => void;
  onNext: () => void;
  showPart2Intro?: boolean;
  validationTrigger?: number;
}

export const AxisStep: React.FC<AxisStepProps> = ({
  axis,
  values,
  onChange,
  prevLabel,
  nextLabel,
  onPrev,
  onNext,
  showPart2Intro = false,
  validationTrigger = 0,
}) => {
  const [selectedDomainId, setSelectedDomainId] = useState<string>('all');
  const [unansweredOnly, setUnansweredOnly] = useState<boolean>(false);
  const [showIncompleteNotice, setShowIncompleteNotice] = useState<boolean>(false);

  const allAxisItems = axis.domains.flatMap((d) => d.items);
  const missingItems = allAxisItems.filter((item) => !values[item.id]);
  const answeredInAxis = allAxisItems.length - missingItems.length;

  // Reset filters and notice when switching axes
  useEffect(() => {
    setSelectedDomainId('all');
    setUnansweredOnly(false);
    setShowIncompleteNotice(false);
  }, [axis.id]);

  // Clear notice automatically as soon as all items are answered
  useEffect(() => {
    if (missingItems.length === 0 && showIncompleteNotice) {
      setShowIncompleteNotice(false);
    }
  }, [missingItems.length, showIncompleteNotice]);

  const scrollToFirstMissing = () => {
    if (missingItems.length === 0) return;
    const first = missingItems[0];
    if (selectedDomainId !== 'all' && selectedDomainId !== first.domainId) {
      setSelectedDomainId('all');
    }
    setTimeout(() => {
      const el = document.getElementById(`field-${first.id}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 70);
  };

  useEffect(() => {
    if (validationTrigger > 0 && missingItems.length > 0) {
      setShowIncompleteNotice(true);
      scrollToFirstMissing();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [validationTrigger]);

  const handleNextClick = () => {
    if (missingItems.length > 0) {
      setShowIncompleteNotice(true);
      scrollToFirstMissing();
      return;
    }
    onNext();
  };

  const visibleDomains = axis.domains
    .filter((d) => selectedDomainId === 'all' || d.id === selectedDomainId)
    .map((d) => ({
      ...d,
      items: unansweredOnly
        ? d.items.filter((item) => !values[item.id])
        : d.items,
    }))
    .filter((d) => d.items.length > 0);

  return (
    <section aria-labelledby={`heading-${axis.id}`} className="space-y-6">
      {showPart2Intro && (
        <div className="rounded-xl border border-slate-800 bg-[#162032]/85 px-6 py-5">
          <h3 className="font-display text-base font-bold text-amber-300/95">
            {QUESTIONNAIRE_META.part2Title}
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
            {QUESTIONNAIRE_META.part2Intro}
          </p>
        </div>
      )}

      <div className="rounded-xl border border-slate-800 bg-[#162032]/90 p-6 shadow-xl sm:p-8">
        {/* Axis Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-5">
          <div className="max-w-3xl">
            <h2
              id={`heading-${axis.id}`}
              className="font-display text-xl font-bold text-slate-50 sm:text-2xl"
            >
              {axis.title}
            </h2>
            {axis.description && (
              <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
                {axis.description}
              </p>
            )}
          </div>
          <div className="text-sm font-semibold text-emerald-400 tabular-nums whitespace-nowrap">
            مكتمل: {answeredInAxis} / {allAxisItems.length}
          </div>
        </div>

        {/* Gentle Incomplete Visual Notice */}
        {showIncompleteNotice && missingItems.length > 0 && (
          <div
            role="status"
            aria-live="polite"
            className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-amber-400/40 bg-amber-500/10 p-4 text-sm text-amber-100"
          >
            <div className="flex items-start gap-3">
              <Info className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
              <div>
                <p className="font-semibold text-amber-200 tabular-nums">
                  لطفاً، تبقّى ({missingItems.length}) فقرة في هذا المحور لم تتم الإجابة عنها بعد
                </p>
                <p className="mt-0.5 text-xs text-amber-200/80">
                  مشاركتك الكاملة تضمن دقة النتائج البحثية. تم تمييز الفقرات المتبقية أدناه.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedDomainId('all');
                  setUnansweredOnly(true);
                }}
                className="min-h-[36px] rounded-lg border border-amber-400/50 bg-[#0F172A] px-3 py-1.5 text-xs font-semibold text-amber-200 transition-colors hover:bg-slate-800 whitespace-nowrap tabular-nums"
              >
                عرض المتبقية فقط ({missingItems.length})
              </button>
              <button
                type="button"
                onClick={scrollToFirstMissing}
                className="min-h-[36px] rounded-lg border border-amber-400/50 bg-[#0F172A] px-3 py-1.5 text-xs font-semibold text-amber-200 transition-colors hover:bg-slate-800 whitespace-nowrap"
              >
                الانتقال لأول فقرة متبقية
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

        {/* Interactive Domain Filter & Unanswered Filter Toolbar */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div
            className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-800 bg-[#0F172A] p-1"
            role="tablist"
            aria-label="تصفية حسب المجال"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedDomainId === 'all'}
              onClick={() => setSelectedDomainId('all')}
              className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                selectedDomainId === 'all'
                  ? 'bg-emerald-600 text-white font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              جميع المجالات ({allAxisItems.length})
            </button>
            {axis.domains.map((domain, idx) => {
              const domainDone = domain.items.filter((i) => Boolean(values[i.id])).length;
              return (
                <button
                  key={domain.id}
                  type="button"
                  role="tab"
                  aria-selected={selectedDomainId === domain.id}
                  onClick={() => setSelectedDomainId(domain.id)}
                  className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                    selectedDomainId === domain.id
                      ? 'bg-emerald-600 text-white font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  المجال {idx + 1} ({domainDone}/{domain.items.length})
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setUnansweredOnly((prev) => !prev)}
            className={`inline-flex min-h-[38px] items-center gap-2 rounded-lg border px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              unansweredOnly
                ? 'border-emerald-400/70 bg-emerald-500/15 text-emerald-300 font-semibold'
                : 'border-slate-700 bg-[#0F172A] text-slate-200 hover:border-slate-500'
            }`}
          >
            <Filter className="h-3.5 w-3.5" />
            <span>
              {unansweredOnly
                ? 'عرض جميع الفقرات'
                : `غير المجاب عنها (${missingItems.length})`}
            </span>
          </button>
        </div>

        {/* Domains & Likert Items */}
        {visibleDomains.length === 0 ? (
          <div className="my-10 rounded-lg border border-slate-800 bg-[#0F172A]/80 p-8 text-center">
            <p className="font-display text-base font-bold text-emerald-400">
              تمت الإجابة على جميع فقرات هذا القسم بنجاح
            </p>
            <p className="mt-1 text-sm text-slate-300">
              يمكنك عرض جميع الفقرات للمراجعة أو الانتقال إلى الخطوة التالية.
            </p>
            <button
              type="button"
              onClick={() => setUnansweredOnly(false)}
              className="mt-4 min-h-[40px] rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700"
            >
              إظهار جميع الفقرات
            </button>
          </div>
        ) : (
          <div className="mt-8 space-y-10">
            {visibleDomains.map((domain) => (
              <div key={domain.id} className="space-y-4">
                <div className="border-b border-slate-800 pb-3">
                  <h3 className="font-display text-lg font-bold text-emerald-400">
                    {domain.title}
                  </h3>
                  {domain.description && (
                    <p className="mt-1 text-sm text-slate-300">
                      {domain.description}
                    </p>
                  )}
                </div>

                {/* Desktop column legend */}
                <div className="hidden lg:grid lg:grid-cols-12 lg:items-center lg:gap-4 lg:px-3 lg:text-xs lg:font-semibold lg:text-slate-400">
                  <div className="lg:col-span-6">الفقرة</div>
                  <div className="lg:col-span-6 grid grid-cols-5 gap-2 text-center">
                    {LIKERT_OPTIONS.map((opt) => (
                      <span key={opt.value}>{opt.value}</span>
                    ))}
                  </div>
                </div>

                <div className="divide-y divide-slate-800/80">
                  {domain.items.map((item) => {
                    const selected = values[item.id];
                    const isMissingHighlight = showIncompleteNotice && !selected;
                    return (
                      <div
                        key={item.id}
                        id={`field-${item.id}`}
                        className={`py-4 px-3 transition-colors rounded-lg ${
                          selected
                            ? 'bg-emerald-950/20'
                            : isMissingHighlight
                            ? 'border border-amber-400/45 bg-amber-500/[0.07]'
                            : 'hover:bg-slate-800/35'
                        }`}
                      >
                        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-center">
                          <div className="lg:col-span-6 flex items-start gap-3">
                            <span
                              className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-xs font-bold tabular-nums transition-colors ${
                                selected
                                  ? 'bg-emerald-600 text-white'
                                  : isMissingHighlight
                                  ? 'bg-amber-500/20 text-amber-200 border border-amber-400/50'
                                  : 'bg-slate-800 text-slate-300'
                              }`}
                            >
                              {item.number}
                            </span>
                            <div className="flex-1">
                              <p className="text-base leading-relaxed tracking-[0.005em] text-slate-100">
                                {item.text}
                              </p>
                              {isMissingHighlight && (
                                <span className="mt-1 inline-block text-xs font-medium text-amber-300">
                                  يرجى اختيار درجة التوافر لهذه الفقرة
                                </span>
                              )}
                            </div>
                          </div>

                          <div
                            role="radiogroup"
                            aria-label={`الفقرة ${item.number}: ${item.text}`}
                            className="lg:col-span-6 grid grid-cols-2 gap-2 sm:grid-cols-5"
                          >
                            {LIKERT_OPTIONS.map((opt) => {
                              const isSelected = selected === opt.value;
                              return (
                                <button
                                  key={opt.value}
                                  type="button"
                                  role="radio"
                                  aria-checked={isSelected}
                                  onClick={() => onChange(item.id, opt.value)}
                                  className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-lg border px-2 py-2 text-center text-xs font-medium transition-all duration-150 focus-visible:outline-2 focus-visible:outline-emerald-400 ${
                                    isSelected
                                      ? 'border-emerald-400 bg-emerald-600 text-white font-semibold shadow-md shadow-emerald-950/50'
                                      : isMissingHighlight
                                      ? 'border-amber-400/35 bg-[#0F172A]/85 text-slate-200 hover:-translate-y-0.5 hover:border-amber-300 hover:bg-slate-800'
                                      : 'border-slate-700/80 bg-[#0F172A]/80 text-slate-200 hover:-translate-y-0.5 hover:border-slate-500 hover:bg-slate-800'
                                  }`}
                                >
                                  <span className="flex items-center gap-1 whitespace-nowrap">
                                    {isSelected && (
                                      <Check className="h-3.5 w-3.5 shrink-0" />
                                    )}
                                    <span>{opt.value}</span>
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Footer Navigation */}
        <div className="mt-8 flex items-center justify-between gap-4 border-t border-slate-800 pt-6">
          <button
            type="button"
            onClick={onPrev}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-700 bg-slate-800/80 px-5 py-2.5 text-sm font-semibold text-slate-200 transition-colors hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-emerald-400 whitespace-nowrap shrink-0"
          >
            <ArrowRight className="h-4 w-4" />
            <span>{prevLabel}</span>
          </button>

          <button
            type="button"
            onClick={handleNextClick}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white transition-all duration-150 hover:bg-emerald-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 whitespace-nowrap shrink-0"
          >
            <span>{nextLabel}</span>
            <ArrowLeft className="h-4 w-4" />
          </button>
        </div>
      </div>
    </section>
  );
};
