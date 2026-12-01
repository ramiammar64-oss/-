import React, { useEffect, useState, useCallback } from 'react';
import { User } from 'firebase/auth';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowLeft, CheckCircle2, FileText } from 'lucide-react';
import {
  ALL_LIKERT_ITEMS,
  AXES,
  DEMOGRAPHIC_QUESTIONS,
  LikertOptionValue,
  QUESTIONNAIRE_META,
} from './data/questionnaire';
import {
  getAccessToken,
  googleSignIn,
  initAuth,
  logout,
} from './services/auth';
import {
  decodeEntryIdsParam,
  LinkedFormInfo,
  safeParseJsonResponse,
  submitDirectlyToGoogleForm,
  verifyAuthorizedResearcher,
} from './services/googleForms';
import { Header, AppView, QuestionnaireStep } from './components/Header';
import { AcademicCrest } from './components/AcademicCrest';
import { DemographicsStep } from './components/DemographicsStep';
import { AxisStep } from './components/AxisStep';
import { ReviewStep } from './components/ReviewStep';
import { ResearcherDashboard } from './components/ResearcherDashboard';

const DRAFT_STORAGE_KEY = 'qou_cipp_survey_draft_v1';
const LINKED_FORM_STORAGE_KEY = 'qou_cipp_linked_form_v1';

interface SavedDraft {
  demographics: Record<string, string>;
  items: Record<string, LikertOptionValue>;
}

function loadDraft(): SavedDraft {
  try {
    const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        demographics: parsed?.demographics || {},
        items: parsed?.items || {},
      };
    }
  } catch {
    // ignore storage errors
  }
  return { demographics: {}, items: {} };
}

function isAdminRoute(): boolean {
  const path = window.location.pathname.replace(/\/+$/, '');
  const params = new URLSearchParams(window.location.search);
  return path === '/admin' || params.get('admin') === '1';
}

export default function App() {
  const [activeView, setActiveView] = useState<AppView>(() =>
    isAdminRoute() ? 'researcher' : 'questionnaire'
  );
  const [activeStep, setActiveStep] = useState<QuestionnaireStep>('intro');
  const [validationTrigger, setValidationTrigger] = useState<number>(0);

  const initialDraft = loadDraft();
  const [demographics, setDemographics] = useState<Record<string, string>>(
    initialDraft.demographics
  );
  const [items, setItems] = useState<Record<string, LikertOptionValue>>(
    initialDraft.items
  );

  // Auth state for private /admin researcher console
  const [needsAuth, setNeedsAuth] = useState<boolean>(true);
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Linked Google Form state
  const [linkedForm, setLinkedForm] = useState<LinkedFormInfo | null>(null);

  // Submission state
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedReceipt, setSubmittedReceipt] = useState<{
    submittedAt: string;
    mappedFieldsCount: number;
  } | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(
        DRAFT_STORAGE_KEY,
        JSON.stringify({ demographics, items })
      );
    } catch {
      // ignore storage errors
    }
  }, [demographics, items]);

  useEffect(() => {
    if (activeView !== 'researcher') return;
    const unsub = initAuth(
      async (authedUser, token) => {
        const verification = await verifyAuthorizedResearcher(token);
        if (!verification.authorized) {
          await logout();
          setUser(null);
          setAccessToken(null);
          setNeedsAuth(true);
          setAuthError(verification.error || null);
          return;
        }
        setAuthError(null);
        setUser(authedUser);
        setAccessToken(token);
        setNeedsAuth(false);
      },
      () => {
        setUser(null);
        setAccessToken(null);
        setNeedsAuth(true);
      }
    );
    return () => unsub();
  }, [activeView]);

  useEffect(() => {
    const checkStatus = async () => {
      const params = new URLSearchParams(window.location.search);
      const rParam = params.get('r') || '';
      const sigParam = params.get('sig') || '';
      const eParam = decodeEntryIdsParam(params.get('e'));
      const fParam = params.get('f') || '';

      try {
        const query = rParam
          ? `?r=${encodeURIComponent(rParam)}&sig=${encodeURIComponent(
              sigParam
            )}${fParam ? `&f=${encodeURIComponent(fParam)}` : ''}`
          : '';
        const res = await fetch(`/api/google-form/status${query}`);
        const parsed = await safeParseJsonResponse(res);
        if (parsed.isJson && res.ok && parsed.data?.linked && parsed.data?.form) {
          setLinkedForm(parsed.data.form);
          try {
            localStorage.setItem(
              LINKED_FORM_STORAGE_KEY,
              JSON.stringify(parsed.data.form)
            );
          } catch {
            // ignore
          }
          return;
        }
      } catch {
        // fall through to URL / localStorage fallback
      }

      if (rParam && eParam && eParam.length > 0) {
        const urlForm: LinkedFormInfo = {
          formId: fParam,
          responderId: rParam,
          responderUri: `https://docs.google.com/forms/d/e/${rParam}/viewform`,
          editUrl: fParam ? `https://docs.google.com/forms/d/${fParam}/edit` : '',
          title: 'استبانة تقويم سياسات التعلم الرقمي (CIPP)',
          signature: sigParam || undefined,
          entryIds: eParam,
        };
        setLinkedForm(urlForm);
        try {
          localStorage.setItem(LINKED_FORM_STORAGE_KEY, JSON.stringify(urlForm));
        } catch {
          // ignore
        }
        return;
      }

      const envResponder = (
        import.meta.env.VITE_GOOGLE_FORM_RESPONDER_ID || '1FAIpQLSd0njOS_nrSS2lhWMWbmZguwQgGdEgZKzBeVMaPKe06Yv4gSQ'
      ).trim();
      if (envResponder) {
        const envEntries = decodeEntryIdsParam(
          import.meta.env.VITE_GOOGLE_FORM_ENTRY_IDS || ''
        );
        const envForm: LinkedFormInfo = {
          formId: (import.meta.env.VITE_GOOGLE_FORM_ID || '').trim(),
          responderId: envResponder,
          responderUri: `https://docs.google.com/forms/d/e/${envResponder}/viewform`,
          editUrl: '',
          title: 'استبانة تقويم سياسات التعلم الرقمي (CIPP)',
          entryIds: envEntries,
        };
        setLinkedForm(envForm);
        return;
      }

      try {
        const saved = localStorage.getItem(LINKED_FORM_STORAGE_KEY);
        if (saved) {
          const parsedSaved = JSON.parse(saved) as LinkedFormInfo;
          if (parsedSaved?.responderId) {
            setLinkedForm(parsedSaved);
            return;
          }
        }
      } catch {
        // ignore
      }

      setLinkedForm(null);
    };
    checkStatus();
  }, []);

  const handleToggleView = (view: AppView) => {
    setActiveView(view);
    if (view === 'questionnaire' && isAdminRoute()) {
      const params = new URLSearchParams(window.location.search);
      params.delete('admin');
      const qs = params.toString();
      window.history.replaceState({}, '', qs ? `/?${qs}` : '/');
    }
  };

  const handleLogin = async () => {
    setIsLoggingIn(true);
    setAuthError(null);
    try {
      const result = await googleSignIn();
      if (result) {
        const verification = await verifyAuthorizedResearcher(
          result.accessToken
        );
        if (!verification.authorized) {
          await logout();
          setUser(null);
          setAccessToken(null);
          setNeedsAuth(true);
          setAuthError(
            verification.error ||
              'عذراً، هذه الصفحة مخصصة لحساب الباحثة المعتمد فقط.'
          );
          return;
        }
        setUser(result.user);
        setAccessToken(result.accessToken);
        setNeedsAuth(false);
      }
    } catch {
      setAuthError('تعذر إتمام تسجيل الدخول بحساب جوجل.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    setUser(null);
    setAccessToken(null);
    setNeedsAuth(true);
    setAuthError(null);
  };

  const handleDemographicChange = useCallback((id: string, value: string) => {
    setDemographics((prev) => ({ ...prev, [id]: value }));
  }, []);

  const handleLikertChange = useCallback(
    (id: string, value: LikertOptionValue) => {
      setItems((prev) => ({ ...prev, [id]: value }));
    },
    []
  );

  const forceNavigateStep = (step: QuestionnaireStep) => {
    setActiveStep(step);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const isCurrentStepIncomplete = (): boolean => {
    if (activeStep === 'demographics') {
      return DEMOGRAPHIC_QUESTIONS.some((d) => !(demographics[d.id] || '').trim());
    }
    if (activeStep === 'axis_1') {
      return AXES[0].domains.flatMap((d) => d.items).some((i) => !items[i.id]);
    }
    if (activeStep === 'axis_2') {
      return AXES[1].domains.flatMap((d) => d.items).some((i) => !items[i.id]);
    }
    if (activeStep === 'axis_3') {
      return AXES[2].domains.flatMap((d) => d.items).some((i) => !items[i.id]);
    }
    return false;
  };

  const navigateStep = (targetStep: QuestionnaireStep) => {
    const order: QuestionnaireStep[] = [
      'intro',
      'demographics',
      'axis_1',
      'axis_2',
      'axis_3',
      'review',
    ];
    const currentIdx = order.indexOf(activeStep);
    const targetIdx = order.indexOf(targetStep);

    // Gently alert user if moving forward while current section still has unanswered items
    if (targetIdx > currentIdx && isCurrentStepIncomplete()) {
      setValidationTrigger((prev) => prev + 1);
      return;
    }
    forceNavigateStep(targetStep);
  };

  const handleJumpToField = (step: QuestionnaireStep, fieldId: string) => {
    setActiveView('questionnaire');
    setActiveStep(step);
    setTimeout(() => {
      const el = document.getElementById(fieldId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 100);
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const res = await fetch('/api/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          responderId: linkedForm?.responderId,
          signature: linkedForm?.signature,
          demographics,
          items,
        }),
      });
      const parsed = await safeParseJsonResponse(res);

      if (parsed.isJson) {
        if (!res.ok) {
          throw new Error(parsed.data?.error || 'تعذر إرسال الاستبانة.');
        }
        setSubmittedReceipt({
          submittedAt: parsed.data.submittedAt,
          mappedFieldsCount: parsed.data.mappedFieldsCount,
        });
        localStorage.removeItem(DRAFT_STORAGE_KEY);
        return;
      }

      // Fallback when running on static Shared App preview without Express /api/submit
      if (
        linkedForm?.responderId &&
        linkedForm?.entryIds &&
        linkedForm.entryIds.length > 0
      ) {
        const mappedFieldsCount = await submitDirectlyToGoogleForm(
          linkedForm.responderId,
          linkedForm.entryIds,
          demographics,
          items
        );
        setSubmittedReceipt({
          submittedAt: new Date().toISOString(),
          mappedFieldsCount,
        });
        localStorage.removeItem(DRAFT_STORAGE_KEY);
        return;
      }

      throw new Error(
        'تعذر الوصول إلى خادم الاستبانة على هذا الرابط الثابت. يرجى فتح رابط المشاركة الكامل المعتمد من الباحثة لإرسال الرد مباشرة إلى نموذج جوجل.'
      );
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'حدث خطأ أثناء إرسال الاستبانة.';
      setSubmitError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetForm = () => {
    setDemographics({});
    setItems({});
    setSubmittedReceipt(null);
    setSubmitError(null);
    localStorage.removeItem(DRAFT_STORAGE_KEY);
    navigateStep('demographics');
  };

  const totalQuestions = DEMOGRAPHIC_QUESTIONS.length + ALL_LIKERT_ITEMS.length;
  const demoCompleted = DEMOGRAPHIC_QUESTIONS.filter(
    (d) => (demographics[d.id] || '').trim().length > 0
  ).length;
  const likertCompleted = ALL_LIKERT_ITEMS.filter((q) => Boolean(items[q.id])).length;
  const totalCompleted = demoCompleted + likertCompleted;
  const progressPercent = Math.round((totalCompleted / totalQuestions) * 100);

  const stepsMeta: Array<{
    key: QuestionnaireStep;
    label: string;
    countText?: string;
  }> = [
    { key: 'intro', label: 'المقدمة' },
    {
      key: 'demographics',
      label: '1. البيانات الأولية',
      countText: `${demoCompleted}/${DEMOGRAPHIC_QUESTIONS.length}`,
    },
    {
      key: 'axis_1',
      label: '2. نموذج CIPP',
      countText: `${AXES[0].domains
        .flatMap((d) => d.items)
        .filter((i) => Boolean(items[i.id])).length}/28`,
    },
    {
      key: 'axis_2',
      label: '3. التحول الرقمي',
      countText: `${AXES[1].domains
        .flatMap((d) => d.items)
        .filter((i) => Boolean(items[i.id])).length}/16`,
    },
    {
      key: 'axis_3',
      label: '4. جودة المخرجات',
      countText: `${AXES[2].domains
        .flatMap((d) => d.items)
        .filter((i) => Boolean(items[i.id])).length}/14`,
    },
    { key: 'review', label: '5. المراجعة والإرسال' },
  ];

  useEffect(() => {
    if (activeView === 'researcher') {
      getAccessToken().then((tok) => {
        if (!tok) setNeedsAuth(true);
      });
    }
  }, [activeView]);

  return (
    <div className="twilight-canvas min-h-screen flex flex-col text-slate-100">
      <Header
        activeView={activeView}
        activeStep={activeStep}
        onSelectStep={navigateStep}
        onToggleView={handleToggleView}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        {activeView === 'researcher' ? (
          <ResearcherDashboard
            user={user}
            accessToken={accessToken}
            needsAuth={needsAuth}
            isLoggingIn={isLoggingIn}
            authError={authError}
            onLogin={handleLogin}
            onLogout={handleLogout}
            linkedForm={linkedForm}
            onFormLinked={(form) => setLinkedForm(form)}
          />
        ) : (
          <div className="space-y-6">
            {/* Step Navigation & Live Progress Strip */}
            <div className="rounded-xl border border-slate-800 bg-[#162032]/90 p-4 shadow-lg sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
                  <span className="font-semibold text-slate-100">
                    التقدم العام في تعبئة الاستبانة
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums font-semibold text-emerald-400">
                    {totalCompleted} من {totalQuestions} فقرة ({progressPercent}%)
                  </span>
                </div>

                <div className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>حفظ تلقائي · بدون بريد إلكتروني</span>
                </div>
              </div>

              {/* Clean progress bar */}
              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full bg-gradient-to-l from-emerald-400 to-emerald-600 transition-all duration-200"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>

              {/* Step Selector Tabs */}
              <div
                className="mt-4 flex flex-wrap items-center gap-1.5"
                role="navigation"
                aria-label="خطوات الاستبانة"
              >
                {stepsMeta.map((step) => {
                  const isCurrent = activeStep === step.key;
                  return (
                    <button
                      key={step.key}
                      type="button"
                      onClick={() => navigateStep(step.key)}
                      className={`inline-flex min-h-[38px] items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-medium transition-all duration-150 whitespace-nowrap shrink-0 tabular-nums ${
                        isCurrent
                          ? 'bg-emerald-600 text-white font-semibold shadow-sm'
                          : 'bg-[#0F172A] text-slate-300 hover:bg-slate-800 hover:text-white'
                      }`}
                    >
                      <span>{step.label}</span>
                      {step.countText && (
                        <span
                          className={
                            isCurrent ? 'text-emerald-100' : 'text-slate-400'
                          }
                        >
                          ({step.countText})
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Animated Active Step Content */}
            <AnimatePresence mode="wait">
              <motion.div
                key={activeStep}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              >
                {activeStep === 'intro' && (
                  <section className="rounded-xl border border-slate-800 bg-[#162032]/90 p-6 shadow-xl sm:p-10">
                    {/* Academic Institutional Header */}
                    <div className="flex flex-col items-start justify-between gap-6 border-b border-slate-800 pb-8 sm:flex-row sm:items-center">
                      <div className="flex items-center gap-4">
                        <AcademicCrest className="h-20 w-20 shrink-0" />
                        <div>
                          <div className="font-display text-xl font-bold text-slate-50">
                            {QUESTIONNAIRE_META.university}
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-300">
                            <span>{QUESTIONNAIRE_META.college}</span>
                            <span aria-hidden="true">·</span>
                            <span>{QUESTIONNAIRE_META.program}</span>
                          </div>
                        </div>
                      </div>

                      <div className="text-sm text-slate-300">
                        <div className="font-semibold text-amber-300/95">
                          {QUESTIONNAIRE_META.researcher}
                        </div>
                        <div className="mt-0.5">{QUESTIONNAIRE_META.supervisor}</div>
                      </div>
                    </div>

                    {/* Official Letter */}
                    <div className="mt-8 max-w-4xl space-y-5">
                      <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-emerald-400">
                        <FileText className="h-4 w-4" />
                        <span>{QUESTIONNAIRE_META.toolTitle}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">8 متغيرات أولية</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">58 فقرة في 3 محاور</span>
                      </div>

                      <h1 className="font-display text-2xl font-bold leading-snug text-slate-50 sm:text-3xl [text-wrap:balance]">
                        {QUESTIONNAIRE_META.studyHeadline}
                      </h1>

                      <div className="space-y-4 text-base leading-relaxed tracking-[0.005em] text-slate-200">
                        <p className="font-semibold text-slate-50">
                          {QUESTIONNAIRE_META.salutation}
                        </p>
                        <p>{QUESTIONNAIRE_META.greeting}</p>
                        <p>{QUESTIONNAIRE_META.purposeParagraph}</p>
                        <p>{QUESTIONNAIRE_META.instructionsParagraph}</p>
                        <p className="font-medium text-emerald-300">
                          {QUESTIONNAIRE_META.closingThanks}
                        </p>
                      </div>
                    </div>

                    {/* Summary Grid of Questionnaire Structure */}
                    <div className="mt-8 grid grid-cols-1 gap-4 border-t border-slate-800 pt-8 sm:grid-cols-2 lg:grid-cols-4">
                      <button
                        type="button"
                        onClick={() => navigateStep('demographics')}
                        className="rounded-lg border border-slate-800 bg-[#0F172A]/80 p-4 text-right transition-all duration-150 hover:-translate-y-0.5 hover:border-emerald-500/50"
                      >
                        <div className="text-xs font-medium text-slate-400">
                          القسم الأول
                        </div>
                        <div className="mt-1 font-display text-base font-bold text-slate-100">
                          البيانات الأولية
                        </div>
                        <div className="mt-1 text-xs text-slate-300 tabular-nums">
                          8 متغيرات ديموغرافية وضابطة
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => navigateStep('axis_1')}
                        className="rounded-lg border border-slate-800 bg-[#0F172A]/80 p-4 text-right transition-all duration-150 hover:-translate-y-0.5 hover:border-emerald-500/50"
                      >
                        <div className="text-xs font-medium text-slate-400">
                          المحور الأول
                        </div>
                        <div className="mt-1 font-display text-base font-bold text-slate-100">
                          أبعاد نموذج ستيفلبيم (CIPP)
                        </div>
                        <div className="mt-1 text-xs text-slate-300 tabular-nums">
                          28 فقرة · 4 مجالات
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => navigateStep('axis_2')}
                        className="rounded-lg border border-slate-800 bg-[#0F172A]/80 p-4 text-right transition-all duration-150 hover:-translate-y-0.5 hover:border-emerald-500/50"
                      >
                        <div className="text-xs font-medium text-slate-400">
                          المحور الثاني
                        </div>
                        <div className="mt-1 font-display text-base font-bold text-slate-100">
                          معايير التحول الرقمي
                        </div>
                        <div className="mt-1 text-xs text-slate-300 tabular-nums">
                          16 فقرة · 3 مجالات
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => navigateStep('axis_3')}
                        className="rounded-lg border border-slate-800 bg-[#0F172A]/80 p-4 text-right transition-all duration-150 hover:-translate-y-0.5 hover:border-emerald-500/50"
                      >
                        <div className="text-xs font-medium text-slate-400">
                          المحور الثالث
                        </div>
                        <div className="mt-1 font-display text-base font-bold text-slate-100">
                          جودة المخرجات التعليمية
                        </div>
                        <div className="mt-1 text-xs text-slate-300 tabular-nums">
                          14 فقرة · 3 مجالات
                        </div>
                      </button>
                    </div>

                    {/* Primary CTA */}
                    <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-slate-800 pt-6">
                      <div className="text-xs text-slate-400">
                        يُحفظ تقدمك تلقائياً أثناء التعبئة حتى الإرسال النهائي، ولا يُطلب إدخال أي بريد إلكتروني.
                      </div>
                      <button
                        type="button"
                        onClick={() => navigateStep('demographics')}
                        className="inline-flex min-h-[48px] items-center gap-2 rounded-lg bg-emerald-600 px-7 py-3 text-sm font-bold text-white transition-all duration-150 hover:-translate-y-0.5 hover:bg-emerald-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 whitespace-nowrap"
                      >
                        <span>
                          {totalCompleted > 0
                            ? 'متابعة تعبئة الاستبانة'
                            : 'بدء تعبئة الاستبانة'}
                        </span>
                        <ArrowLeft className="h-4 w-4" />
                      </button>
                    </div>
                  </section>
                )}

                {activeStep === 'demographics' && (
                  <DemographicsStep
                    values={demographics}
                    onChange={handleDemographicChange}
                    onPrev={() => forceNavigateStep('intro')}
                    onNext={() => forceNavigateStep('axis_1')}
                    validationTrigger={validationTrigger}
                  />
                )}

                {activeStep === 'axis_1' && (
                  <AxisStep
                    axis={AXES[0]}
                    values={items}
                    onChange={handleLikertChange}
                    prevLabel="البيانات الأولية"
                    nextLabel="المحور الثاني: معايير التحول الرقمي"
                    onPrev={() => forceNavigateStep('demographics')}
                    onNext={() => forceNavigateStep('axis_2')}
                    showPart2Intro
                    validationTrigger={validationTrigger}
                  />
                )}

                {activeStep === 'axis_2' && (
                  <AxisStep
                    axis={AXES[1]}
                    values={items}
                    onChange={handleLikertChange}
                    prevLabel="المحور الأول (CIPP)"
                    nextLabel="المحور الثالث: جودة المخرجات التعليمية"
                    onPrev={() => forceNavigateStep('axis_1')}
                    onNext={() => forceNavigateStep('axis_3')}
                    validationTrigger={validationTrigger}
                  />
                )}

                {activeStep === 'axis_3' && (
                  <AxisStep
                    axis={AXES[2]}
                    values={items}
                    onChange={handleLikertChange}
                    prevLabel="المحور الثاني (التحول الرقمي)"
                    nextLabel="المراجعة النهائية والإرسال"
                    onPrev={() => forceNavigateStep('axis_2')}
                    onNext={() => forceNavigateStep('review')}
                    validationTrigger={validationTrigger}
                  />
                )}

                {activeStep === 'review' && (
                  <ReviewStep
                    demographics={demographics}
                    items={items}
                    isSubmitting={isSubmitting}
                    submitError={submitError}
                    submittedReceipt={submittedReceipt}
                    onJumpToField={handleJumpToField}
                    onSubmit={handleSubmit}
                    onPrev={() => navigateStep('axis_3')}
                    onResetForm={handleResetForm}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        )}
      </main>

      <footer className="border-t border-slate-800/90 bg-[#0F172A]/85 py-5">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 text-xs text-slate-400 sm:px-6">
          <div>
            {QUESTIONNAIRE_META.university} · {QUESTIONNAIRE_META.college}
          </div>
          <div>
            {QUESTIONNAIRE_META.researcher} · {QUESTIONNAIRE_META.supervisor}
          </div>
        </div>
      </footer>
    </div>
  );
}
