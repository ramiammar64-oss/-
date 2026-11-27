import React from 'react';

export type AppView = 'questionnaire' | 'researcher';

export type QuestionnaireStep =
  | 'intro'
  | 'demographics'
  | 'axis_1'
  | 'axis_2'
  | 'axis_3'
  | 'review';

interface HeaderProps {
  activeView: AppView;
  activeStep: QuestionnaireStep;
  onSelectStep: (step: QuestionnaireStep) => void;
  onToggleView: (view: AppView) => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeView,
  activeStep,
  onSelectStep,
  onToggleView,
}) => {
  const navItems: Array<{ step: QuestionnaireStep; label: string }> = [
    { step: 'demographics', label: 'البيانات الأولية' },
    { step: 'axis_1', label: 'نموذج CIPP' },
    { step: 'axis_2', label: 'التحول الرقمي' },
    { step: 'axis_3', label: 'جودة المخرجات' },
  ];

  return (
    <header className="border-b border-slate-800/90 bg-[#0F172A]/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => {
            onToggleView('questionnaire');
            onSelectStep('intro');
          }}
          className="font-display text-lg font-bold tracking-tight text-slate-100 transition-colors hover:text-emerald-400 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-emerald-500"
        >
          استبانة التعلم الرقمي
        </button>

        {/* Zone 2: 4 single-line navigation links */}
        <nav
          className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300"
          aria-label="أقسام الاستبانة"
        >
          {navItems.map((item) => {
            const isActive =
              activeView === 'questionnaire' && activeStep === item.step;
            return (
              <button
                key={item.step}
                type="button"
                onClick={() => {
                  onToggleView('questionnaire');
                  onSelectStep(item.step);
                }}
                className={`relative py-1 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-emerald-500 ${
                  isActive
                    ? 'font-semibold text-emerald-400'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {item.label}
                {isActive && (
                  <span className="absolute inset-x-0 -bottom-1 h-0.5 bg-emerald-400" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 Primary Action for respondents (never showing researcher button) */}
        <div className="flex items-center shrink-0">
          {activeView === 'researcher' ? (
            <button
              type="button"
              onClick={() => onToggleView('questionnaire')}
              className="min-h-[40px] rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-semibold text-slate-100 transition-colors hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500 whitespace-nowrap shrink-0"
            >
              العودة للاستبانة
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onSelectStep('review')}
              className="min-h-[40px] rounded-lg border border-emerald-500/40 bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition-all duration-150 hover:bg-emerald-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500 whitespace-nowrap shrink-0"
            >
              المراجعة والإرسال
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
