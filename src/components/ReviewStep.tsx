import React from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Printer,
  RotateCcw,
  Send,
} from 'lucide-react';
import {
  ALL_LIKERT_ITEMS,
  AXES,
  DEMOGRAPHIC_QUESTIONS,
  LikertOptionValue,
  QUESTIONNAIRE_META,
} from '../data/questionnaire';
import { QuestionnaireStep } from './Header';

interface ReviewStepProps {
  demographics: Record<string, string>;
  items: Record<string, LikertOptionValue>;
  isSubmitting: boolean;
  submitError: string | null;
  submittedReceipt: {
    submittedAt: string;
    mappedFieldsCount: number;
  } | null;
  onJumpToField: (step: QuestionnaireStep, fieldId: string) => void;
  onSubmit: () => void;
  onPrev: () => void;
  onResetForm: () => void;
}

export const ReviewStep: React.FC<ReviewStepProps> = ({
  demographics,
  items,
  isSubmitting,
  submitError,
  submittedReceipt,
  onJumpToField,
  onSubmit,
  onPrev,
  onResetForm,
}) => {
  const missingDemographics = DEMOGRAPHIC_QUESTIONS.filter(
    (dq) => !(demographics[dq.id] || '').trim()
  );
  const missingLikert = ALL_LIKERT_ITEMS.filter((q) => !items[q.id]);
  const totalMissing = missingDemographics.length + missingLikert.length;
  const totalQuestions = DEMOGRAPHIC_QUESTIONS.length + ALL_LIKERT_ITEMS.length;
  const totalAnswered = totalQuestions - totalMissing;

  if (submittedReceipt) {
    return (
      <section className="rounded-xl border border-slate-800 bg-[#162032]/90 p-8 text-center shadow-xl sm:p-12">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400">
          <CheckCircle2 className="h-9 w-9" />
        </div>

        <h2 className="mt-5 font-display text-2xl font-bold text-slate-50">
          تم إرسال استجابتكم بنجاح
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-base leading-relaxed text-slate-300">
          {QUESTIONNAIRE_META.finalThankYou}. تم تسجيل كافة بياناتكم وإجاباتكم (
          {submittedReceipt.mappedFieldsCount} حقل) بنجاح. يمكنكم إرسال استجابة أخرى عند الحاجة.
        </p>

        <div className="mx-auto mt-6 flex flex-wrap items-center justify-center gap-3 text-xs text-slate-400 tabular-nums">
          <span>
            تاريخ الإرسال:{' '}
            {new Date(submittedReceipt.submittedAt).toLocaleString('ar-PS')}
          </span>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-700 bg-slate-800 px-5 py-2.5 text-sm font-semibold text-slate-200 transition-colors hover:bg-slate-700 whitespace-nowrap"
          >
            <Printer className="h-4 w-4" />
            <span>طباعة إيصال المشاركة</span>
          </button>

          <button
            type="button"
            onClick={onResetForm}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-500 whitespace-nowrap"
          >
            <RotateCcw className="h-4 w-4" />
            <span>إرسال رد جديد</span>
          </button>
        </div>
      </section>
    );
  }

  return (
    <section aria-labelledby="review-heading" className="space-y-6">
      <div className="rounded-xl border border-slate-800 bg-[#162032]/90 p-6 shadow-xl sm:p-8">
        <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-slate-800 pb-5">
          <div>
            <h2
              id="review-heading"
              className="font-display text-xl font-bold text-slate-50 sm:text-2xl"
            >
              المراجعة النهائية وإرسال الاستبانة
            </h2>
            <p className="mt-1.5 text-sm text-slate-300">
              تحقق من اكتمال جميع الأقسام قبل الإرسال النهائي.
            </p>
          </div>
          <div className="text-sm font-semibold text-emerald-400 tabular-nums whitespace-nowrap">
            الإجمالي: {totalAnswered} / {totalQuestions}
          </div>
        </div>

        {/* Completion Breakdown */}
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <button
            type="button"
            onClick={() => onJumpToField('demographics', 'part1-heading')}
            className="rounded-lg border border-slate-800 bg-[#0F172A]/80 p-4 text-right transition-all duration-150 hover:-translate-y-0.5 hover:border-slate-600"
          >
            <div className="text-xs font-medium text-slate-400">القسم الأول</div>
            <div className="mt-1 font-display text-base font-bold text-slate-100">
              البيانات الأولية
            </div>
            <div
              className={`mt-2 text-sm font-semibold tabular-nums ${
                missingDemographics.length === 0
                  ? 'text-emerald-400'
                  : 'text-amber-300'
              }`}
            >
              {DEMOGRAPHIC_QUESTIONS.length - missingDemographics.length} /{' '}
              {DEMOGRAPHIC_QUESTIONS.length} مكتمل
            </div>
          </button>

          {AXES.map((axis) => {
            const axisItems = axis.domains.flatMap((d) => d.items);
            const axisAnswered = axisItems.filter((i) => Boolean(items[i.id])).length;
            const stepKey = axis.id as QuestionnaireStep;
            return (
              <button
                key={axis.id}
                type="button"
                onClick={() => onJumpToField(stepKey, `heading-${axis.id}`)}
                className="rounded-lg border border-slate-800 bg-[#0F172A]/80 p-4 text-right transition-all duration-150 hover:-translate-y-0.5 hover:border-slate-600"
              >
                <div className="text-xs font-medium text-slate-400">
                  {axis.shortNavTitle}
                </div>
                <div className="mt-1 font-display text-base font-bold text-slate-100 line-clamp-1">
                  {axis.title.replace(/^المحور (الأول|الثاني|الثالث):\s*/, '')}
                </div>
                <div
                  className={`mt-2 text-sm font-semibold tabular-nums ${
                    axisAnswered === axisItems.length
                      ? 'text-emerald-400'
                      : 'text-amber-300'
                  }`}
                >
                  {axisAnswered} / {axisItems.length} مكتمل
                </div>
              </button>
            );
          })}
        </div>

        {/* Missing Items Alert */}
        {totalMissing > 0 && (
          <div className="mt-6 rounded-lg border border-amber-500/30 bg-amber-500/10 p-5">
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
              <div className="flex-1">
                <h3 className="font-display text-sm font-bold text-amber-200">
                  تبقى ({totalMissing}) فقرة لم تتم الإجابة عنها بعد
                </h3>
                <p className="mt-1 text-xs text-amber-200/80">
                  اضغط على أي فقرة أدناه للانتقال إليها مباشرة وإكمالها:
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {missingDemographics.map((dq) => (
                    <button
                      key={dq.id}
                      type="button"
                      onClick={() => onJumpToField('demographics', `field-${dq.id}`)}
                      className="rounded-md border border-amber-400/40 bg-[#0F172A] px-2.5 py-1 text-xs font-medium text-amber-200 hover:bg-slate-800"
                    >
                      بيانات أولية ({dq.number}): {dq.label}
                    </button>
                  ))}
                  {missingLikert.slice(0, 12).map((q) => (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() =>
                        onJumpToField(q.axisId as QuestionnaireStep, `field-${q.id}`)
                      }
                      className="rounded-md border border-amber-400/40 bg-[#0F172A] px-2.5 py-1 text-xs font-medium text-amber-200 hover:bg-slate-800 tabular-nums"
                    >
                      فقرة {q.number}
                    </button>
                  ))}
                  {missingLikert.length > 12 && (
                    <span className="self-center text-xs text-amber-200 tabular-nums">
                      و {missingLikert.length - 12} فقرة أخرى...
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {submitError && (
          <div
            role="alert"
            className="mt-6 flex items-start gap-3 rounded-lg border border-red-500/40 bg-red-500/15 p-4 text-sm text-red-200"
          >
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-400" />
            <span>{submitError}</span>
          </div>
        )}

        {/* Footer Action */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-slate-800 pt-6">
          <button
            type="button"
            onClick={onPrev}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-700 bg-slate-800/80 px-5 py-2.5 text-sm font-semibold text-slate-200 transition-colors hover:bg-slate-700 whitespace-nowrap shrink-0"
          >
            <ArrowRight className="h-4 w-4" />
            <span>العودة للمحور الثالث</span>
          </button>

          <button
            type="button"
            disabled={isSubmitting || totalMissing > 0}
            onClick={onSubmit}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-lg bg-emerald-600 px-7 py-3 text-sm font-bold text-white transition-all duration-150 hover:bg-emerald-500 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400 whitespace-nowrap shrink-0"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>جاري إرسال الاستجابة...</span>
              </>
            ) : (
              <>
                <Send className="h-4 w-4" />
                <span>إرسال الاستبانة</span>
              </>
            )}
          </button>
        </div>
      </div>
    </section>
  );
};
