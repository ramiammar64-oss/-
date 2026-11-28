import React, { useEffect, useState, useCallback } from 'react';
import { User } from 'firebase/auth';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Loader2,
  LogOut,
  PlusCircle,
  RefreshCw,
  ShieldCheck,
  Unlink,
  AlertCircle,
} from 'lucide-react';
import {
  AXES,
  ALL_LIKERT_ITEMS,
  DEMOGRAPHIC_QUESTIONS,
} from '../data/questionnaire';
import {
  createAndPopulateGoogleForm,
  encodeEntryIdsParam,
  fetchGoogleFormResponses,
  LinkedFormInfo,
  ParsedFormResponse,
  safeParseJsonResponse,
} from '../services/googleForms';
import { ConfirmModal } from './ConfirmModal';

interface ResearcherDashboardProps {
  user: User | null;
  accessToken: string | null;
  needsAuth: boolean;
  isLoggingIn: boolean;
  authError: string | null;
  onLogin: () => void;
  onLogout: () => void;
  linkedForm: LinkedFormInfo | null;
  onFormLinked: (form: LinkedFormInfo | null) => void;
}

function getEvaluationLevel(mean: number): string {
  if (mean >= 4.2) return 'كبيرة جداً';
  if (mean >= 3.4) return 'كبيرة';
  if (mean >= 2.6) return 'متوسطة';
  if (mean >= 1.8) return 'قليلة';
  return 'قليلة جداً';
}

export const ResearcherDashboard: React.FC<ResearcherDashboardProps> = ({
  user,
  accessToken,
  needsAuth,
  isLoggingIn,
  authError,
  onLogin,
  onLogout,
  linkedForm,
  onFormLinked,
}) => {
  const [isCreating, setIsCreating] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [copiedShareLink, setCopiedShareLink] = useState(false);
  const [copiedEnvId, setCopiedEnvId] = useState(false);

  const [responses, setResponses] = useState<ParsedFormResponse[]>([]);
  const [isLoadingResponses, setIsLoadingResponses] = useState(false);
  const [responsesError, setResponsesError] = useState<string | null>(null);

  const [confirmAction, setConfirmAction] = useState<
    null | 'unlink' | 'replace_create'
  >(null);

  const encodedEntries = encodeEntryIdsParam(linkedForm?.entryIds);
  const shareableUrl = linkedForm
    ? `${window.location.origin}/?r=${encodeURIComponent(
        linkedForm.responderId
      )}${
        linkedForm.signature
          ? `&sig=${encodeURIComponent(linkedForm.signature)}`
          : ''
      }${
        encodedEntries ? `&e=${encodeURIComponent(encodedEntries)}` : ''
      }${
        linkedForm.formId
          ? `&f=${encodeURIComponent(linkedForm.formId)}`
          : ''
      }`
    : '';

  const loadResponses = useCallback(async () => {
    if (!accessToken || !linkedForm?.formId) return;
    setIsLoadingResponses(true);
    setResponsesError(null);
    try {
      const data = await fetchGoogleFormResponses(
        accessToken,
        linkedForm.formId
      );
      setResponses(data);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'تعذر تحميل الردود من نموذج جوجل.';
      setResponsesError(msg);
    } finally {
      setIsLoadingResponses(false);
    }
  }, [accessToken, linkedForm?.formId]);

  useEffect(() => {
    if (accessToken && linkedForm?.formId) {
      loadResponses();
    }
  }, [accessToken, linkedForm?.formId, loadResponses]);

  const executeCreateForm = async () => {
    if (!accessToken) return;
    setIsCreating(true);
    setActionError(null);
    setActionSuccess(null);
    try {
      const created = await createAndPopulateGoogleForm(accessToken);
      onFormLinked(created);
      const syncedNote =
        created.syncedQueuedCount && created.syncedQueuedCount > 0
          ? ` كما تم ترحيل (${created.syncedQueuedCount}) رد محفوظ مسبقاً إلى نموذج جوجل تلقائياً.`
          : '';
      setActionSuccess(
        `تم إنشاء نموذج جوجل بجميع الفقرات الـ 58 والبيانات الأولية ونشره وربطه بحسابك بنجاح.${syncedNote}`
      );
      setResponses([]);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'حدث خطأ أثناء إنشاء نموذج جوجل.';
      setActionError(msg);
    } finally {
      setIsCreating(false);
    }
  };

  const handleCreateClick = () => {
    if (linkedForm) {
      setConfirmAction('replace_create');
    } else {
      executeCreateForm();
    }
  };

  const executeUnlink = async () => {
    if (!accessToken) return;
    setActionError(null);
    setActionSuccess(null);
    try {
      const res = await fetch('/api/google-form/register', {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });
      const parsed = await safeParseJsonResponse(res);
      if (parsed.isJson && !res.ok) {
        throw new Error(parsed.data?.error || 'تعذر فك ارتباط النموذج.');
      }
      onFormLinked(null);
      setResponses([]);
      setActionSuccess('تم فك ارتباط نموذج جوجل بنجاح.');
    } catch (err: unknown) {
      setActionError(
        err instanceof Error ? err.message : 'تعذر فك ارتباط النموذج.'
      );
    }
  };

  const handleCopyShareLink = async () => {
    if (!shareableUrl) return;
    try {
      await navigator.clipboard.writeText(shareableUrl);
      setCopiedShareLink(true);
      setTimeout(() => setCopiedShareLink(false), 2500);
    } catch {
      setActionError('تعذر النسخ التلقائي. يمكنك تحديد الرابط ونسخه يدوياً.');
    }
  };

  const handleCopyEnvId = async () => {
    if (!linkedForm?.responderId) return;
    try {
      await navigator.clipboard.writeText(linkedForm.responderId);
      setCopiedEnvId(true);
      setTimeout(() => setCopiedEnvId(false), 2500);
    } catch {
      setActionError('تعذر النسخ التلقائي.');
    }
  };

  const handleExportCsv = () => {
    if (responses.length === 0) return;

    const headers = [
      'Response ID',
      'Submitted At',
      ...DEMOGRAPHIC_QUESTIONS.map((d) => d.label),
      ...ALL_LIKERT_ITEMS.map((q) => `Q${q.number}`),
    ];

    const escapeCell = (val: string | number) => {
      const str = String(val ?? '');
      if (str.includes(',') || str.includes('"') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const rows = responses.map((resp) => [
      resp.responseId,
      resp.lastSubmittedTime,
      ...DEMOGRAPHIC_QUESTIONS.map((d) => resp.demographics[d.id] || ''),
      ...ALL_LIKERT_ITEMS.map((q) => resp.numericScores[q.id] ?? ''),
    ]);

    const csvContent =
      '\uFEFF' +
      [
        headers.map(escapeCell).join(','),
        ...rows.map((r) => r.map(escapeCell).join(',')),
      ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `digital-education-cipp-spss-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const computeItemsMean = (itemIds: string[]): number | null => {
    const scores: number[] = [];
    for (const resp of responses) {
      for (const id of itemIds) {
        if (typeof resp.numericScores[id] === 'number') {
          scores.push(resp.numericScores[id]);
        }
      }
    }
    if (scores.length === 0) return null;
    return scores.reduce((a, b) => a + b, 0) / scores.length;
  };

  return (
    <div className="space-y-6">
      {/* Auth & Account Card */}
      <div className="rounded-xl border border-slate-800 bg-[#162032]/90 p-6 shadow-xl sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-50">
              إدارة الباحثة وربط نموذج جوجل
            </h1>
            <p className="mt-1.5 text-sm text-slate-300">
              الوصول إلى هذه اللوحة مقتصر على الحساب المعتمد للباحثة لضمان وصول جميع الردود حصرياً إلى حسابك في جوجل.
            </p>
          </div>

          {!needsAuth && user ? (
            <div className="flex items-center gap-4">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-400">
                <ShieldCheck className="h-4 w-4" />
                <span>حساب الباحثة المعتمد</span>
              </div>
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-200 transition-colors hover:bg-slate-700 whitespace-nowrap"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>تسجيل الخروج</span>
              </button>
            </div>
          ) : null}
        </div>

        {authError && (
          <div
            role="alert"
            className="mt-5 flex items-start gap-3 rounded-lg border border-red-500/40 bg-red-500/15 p-4 text-sm text-red-200"
          >
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-400" />
            <span>{authError}</span>
          </div>
        )}

        {needsAuth && (
          <div className="mt-6 rounded-lg border border-slate-800 bg-[#0F172A]/80 p-6">
            <div className="max-w-xl space-y-4">
              <h2 className="font-display text-lg font-bold text-slate-100">
                تسجيل الدخول بحساب الباحثة المعتمد
              </h2>
              <p className="text-sm leading-relaxed text-slate-300">
                سجّل الدخول بحساب جوجل المعتمد للباحثة لإنشاء نموذج جوجل الرسمي بجميع الفقرات الـ 58، والحصول على رابط المشاركة، واستعراض الردود المباشرة وتصديرها.
              </p>
              <div className="pt-1" dir="ltr">
                <button
                  type="button"
                  onClick={onLogin}
                  disabled={isLoggingIn}
                  className="gsi-material-button"
                >
                  <div className="gsi-material-button-state" />
                  <div className="gsi-material-button-content-wrapper">
                    <div className="gsi-material-button-icon">
                      <svg
                        version="1.1"
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 48 48"
                        style={{ display: 'block' }}
                      >
                        <path
                          fill="#EA4335"
                          d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                        />
                        <path
                          fill="#4285F4"
                          d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                        />
                        <path
                          fill="#34A853"
                          d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                        />
                        <path fill="none" d="M0 0h48v48H0z" />
                      </svg>
                    </div>
                    <span className="gsi-material-button-contents">
                      {isLoggingIn ? 'Signing in...' : 'Sign in with Google'}
                    </span>
                  </div>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Authorized Researcher Controls */}
      {!needsAuth && (
        <>
          {actionError && (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-xl border border-red-500/40 bg-red-500/15 p-4 text-sm text-red-200"
            >
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-400" />
              <span>{actionError}</span>
            </div>
          )}

          {actionSuccess && (
            <div className="flex items-start gap-3 rounded-xl border border-emerald-500/40 bg-emerald-500/15 p-4 text-sm text-emerald-200">
              <Check className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
              <span>{actionSuccess}</span>
            </div>
          )}

          {/* Google Form Linking & Share Card */}
          <div className="rounded-xl border border-slate-800 bg-[#162032]/90 p-6 shadow-xl sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-5">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-50">
                  إعداد نموذج جوجل ورابط المشاركة
                </h2>
                <p className="mt-1 text-sm text-slate-300">
                  جميع ردود المشاركين تُرسل مباشرة إلى نموذج جوجل في حسابك، ويمكن للمشارك إرسال أكثر من رد دون إدخال أي بريد إلكتروني.
                </p>
              </div>
              {linkedForm && (
                <div className="text-xs font-semibold text-emerald-400 tabular-nums">
                  متصل بنموذج جوجل · {linkedForm.questionCount || 66} حقل
                </div>
              )}
            </div>

            {linkedForm ? (
              <div className="mt-6 space-y-6">
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                  {/* Shareable Respondent Link */}
                  <div className="rounded-lg border border-slate-800 bg-[#0F172A]/80 p-5">
                    <div className="text-xs font-semibold text-slate-400">
                      للمشاركة مع مديري المدارس
                    </div>
                    <h3 className="mt-1 font-display text-base font-bold text-slate-100">
                      رابط الاستبانة التفاعلية
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-300">
                      شارك هذا الرابط مع المشاركين. لا يظهر بريدك الإلكتروني لأي مستخدم، ويمكن إرسال أكثر من استجابة بسهولة.
                    </p>

                    <div className="mt-4 flex items-center gap-2">
                      <input
                        type="text"
                        readOnly
                        dir="ltr"
                        value={shareableUrl}
                        onClick={(e) => (e.target as HTMLInputElement).select()}
                        className="min-h-[42px] flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-slate-200"
                      />
                      <button
                        type="button"
                        onClick={handleCopyShareLink}
                        className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-500 whitespace-nowrap shrink-0"
                      >
                        {copiedShareLink ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            <span>تم النسخ</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            <span>نسخ الرابط</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Direct Google Form Links */}
                  <div className="rounded-lg border border-slate-800 bg-[#0F172A]/80 p-5">
                    <div className="text-xs font-semibold text-slate-400">
                      نموذج جوجل المرتبط في حسابك
                    </div>
                    <h3 className="mt-1 font-display text-base font-bold text-slate-100">
                      {linkedForm.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-300">
                      افتح النموذج في حسابك لتلقي تنبيهات البريد الإلكتروني للردود الجديدة أو ربطه بملف Google Sheets.
                    </p>

                    <div className="mt-4 flex flex-wrap items-center gap-2.5">
                      {linkedForm.editUrl && (
                        <a
                          href={`${linkedForm.editUrl}#responses`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-100 transition-colors hover:bg-slate-700 whitespace-nowrap"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          <span>فتح الردود في Google Forms</span>
                        </a>
                      )}
                      <a
                        href={linkedForm.responderUri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-100 transition-colors hover:bg-slate-700 whitespace-nowrap"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        <span>معاينة النموذج الأصلي</span>
                      </a>
                    </div>
                  </div>
                </div>

                {/* Vercel / External Serverless Environment Variable Helper */}
                <div className="rounded-lg border border-slate-800 bg-[#0F172A]/80 p-5">
                  <div className="text-xs font-semibold text-amber-400">
                    للاستضافة الخارجية (مثل Vercel)
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-300">
                    في حال استضافة المشروع على Vercel، أضيفي المتغير التالي في إعدادات البيئة (<span dir="ltr" className="font-mono text-slate-200">Environment Variables</span>) ثم أعيدي النشر (<span dir="ltr" className="font-mono text-slate-200">Redeploy</span>) ليعمل الرابط الرئيسي مباشرةً دون الحاجة لمعاملات إضافية:
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <span
                      dir="ltr"
                      className="rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono text-xs text-emerald-400"
                    >
                      GOOGLE_FORM_RESPONDER_ID
                    </span>
                    <input
                      type="text"
                      readOnly
                      dir="ltr"
                      value={linkedForm.responderId}
                      onClick={(e) => (e.target as HTMLInputElement).select()}
                      className="min-h-[38px] flex-1 min-w-[200px] rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 font-mono text-xs text-slate-200"
                    />
                    <button
                      type="button"
                      onClick={handleCopyEnvId}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-1.5 text-xs font-semibold text-slate-100 transition-colors hover:bg-slate-700 whitespace-nowrap shrink-0"
                    >
                      {copiedEnvId ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                          <span>تم النسخ</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>نسخ القيمة</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-5">
                  <button
                    type="button"
                    disabled={isCreating}
                    onClick={handleCreateClick}
                    className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-200 transition-colors hover:bg-slate-700 whitespace-nowrap"
                  >
                    <PlusCircle className="h-3.5 w-3.5" />
                    <span>إنشاء نموذج جوجل جديد</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setConfirmAction('unlink')}
                    className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-red-500/40 bg-red-950/30 px-4 py-2 text-xs font-semibold text-red-300 transition-colors hover:bg-red-950/60 whitespace-nowrap"
                  >
                    <Unlink className="h-3.5 w-3.5" />
                    <span>فك الارتباط</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-6">
                <button
                  type="button"
                  disabled={isCreating}
                  onClick={handleCreateClick}
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-lg bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-500 disabled:cursor-not-allowed disabled:bg-slate-700 whitespace-nowrap"
                >
                  {isCreating ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>جاري إنشاء النموذج وإضافة 66 فقرة إلى حسابك...</span>
                    </>
                  ) : (
                    <>
                      <PlusCircle className="h-4 w-4" />
                      <span>إنشاء نموذج جوجل وربطه بحسابي تلقائياً (66 فقرة)</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>

          {/* Live Responses & Statistical Summary */}
          {linkedForm?.formId && (
            <div className="rounded-xl border border-slate-800 bg-[#162032]/90 p-6 shadow-xl sm:p-8 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-5">
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-50">
                    الردود المستلمة والتحليل الإحصائي المباشر
                  </h2>
                  <p className="mt-1 text-sm text-slate-300">
                    تُقرأ البيانات مباشرةً من ردود نموذج جوجل في حسابك مع حساب المتوسطات الحسابية (من 5).
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={loadResponses}
                    disabled={isLoadingResponses}
                    className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-200 transition-colors hover:bg-slate-700 whitespace-nowrap"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${
                        isLoadingResponses ? 'animate-spin' : ''
                      }`}
                    />
                    <span>تحديث الردود</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleExportCsv}
                    disabled={responses.length === 0}
                    className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-500 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400 whitespace-nowrap"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>تصدير ملف SPSS (CSV)</span>
                  </button>
                </div>
              </div>

              {responsesError && (
                <div className="flex items-start gap-3 rounded-lg border border-red-500/40 bg-red-500/15 p-4 text-sm text-red-200">
                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-400" />
                  <span>{responsesError}</span>
                </div>
              )}

              {/* 4-Column KPI Strip */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-lg border border-slate-800 bg-[#0F172A]/80 p-4">
                  <div className="text-xs font-medium text-slate-400">
                    إجمالي الردود المستلمة
                  </div>
                  <div className="mt-2 font-display text-3xl font-bold text-slate-50 tabular-nums">
                    {responses.length}
                  </div>
                  <div className="mt-1 text-xs text-slate-400">
                    استجابة في حساب جوجل
                  </div>
                </div>

                {AXES.map((axis) => {
                  const ids = axis.domains.flatMap((d) =>
                    d.items.map((i) => i.id)
                  );
                  const mean = computeItemsMean(ids);
                  return (
                    <div
                      key={axis.id}
                      className="rounded-lg border border-slate-800 bg-[#0F172A]/80 p-4"
                    >
                      <div className="text-xs font-medium text-slate-400">
                        {axis.shortNavTitle}
                      </div>
                      <div className="mt-2 font-display text-3xl font-bold text-emerald-400 tabular-nums">
                        {mean !== null ? mean.toFixed(2) : '—'}
                      </div>
                      <div className="mt-1 text-xs text-slate-400">
                        {mean !== null
                          ? `المتوسط: ${getEvaluationLevel(mean)}`
                          : 'بانتظار الردود'}
                      </div>
                    </div>
                  );
                })}
              </div>

              {responses.length === 0 ? (
                <div className="rounded-lg border border-slate-800 bg-[#0F172A]/70 p-8 text-center">
                  <FileSpreadsheet className="mx-auto h-9 w-9 text-slate-500" />
                  <p className="mt-3 font-display text-base font-bold text-slate-200">
                    لا توجد ردود مسجلة في النموذج حتى الآن
                  </p>
                  <p className="mt-1 text-sm text-slate-400">
                    انسخ رابط المشاركة أعلاه وأرسله لمديري المدارس لتلقي الردود مباشرة في حسابك.
                  </p>
                </div>
              ) : (
                <div className="space-y-8">
                  {/* Domain Breakdown Table */}
                  <div className="overflow-x-auto rounded-lg border border-slate-800">
                    <table className="w-full text-right text-sm">
                      <thead className="border-b border-slate-800 bg-[#0F172A] text-xs font-semibold text-slate-300">
                        <tr>
                          <th className="px-4 py-3">المحور / المجال</th>
                          <th className="px-4 py-3 text-center">عدد الفقرات</th>
                          <th className="px-4 py-3 text-center">المتوسط الحسابي</th>
                          <th className="px-4 py-3 text-center">درجة التوافر</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/70">
                        {AXES.flatMap((axis) =>
                          axis.domains.map((domain) => {
                            const mean = computeItemsMean(
                              domain.items.map((i) => i.id)
                            );
                            return (
                              <tr
                                key={domain.id}
                                className="hover:bg-slate-800/40"
                              >
                                <td className="px-4 py-3">
                                  <div className="font-semibold text-slate-100">
                                    {domain.title}
                                  </div>
                                  <div className="text-xs text-slate-400">
                                    {axis.title}
                                  </div>
                                </td>
                                <td className="px-4 py-3 text-center tabular-nums text-slate-300">
                                  {domain.items.length}
                                </td>
                                <td className="px-4 py-3 text-center font-semibold tabular-nums text-emerald-400">
                                  {mean !== null ? mean.toFixed(2) : '—'}
                                </td>
                                <td className="px-4 py-3 text-center text-slate-200">
                                  {mean !== null
                                    ? getEvaluationLevel(mean)
                                    : '—'}
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Individual Responses List */}
                  <div>
                    <h3 className="font-display text-base font-bold text-slate-100 mb-3">
                      أحدث الاستجابات الواردة ({responses.length})
                    </h3>
                    <div className="overflow-x-auto rounded-lg border border-slate-800">
                      <table className="w-full text-right text-xs sm:text-sm">
                        <thead className="border-b border-slate-800 bg-[#0F172A] text-xs font-semibold text-slate-300">
                          <tr>
                            <th className="px-4 py-3">التاريخ</th>
                            <th className="px-4 py-3">الجنس</th>
                            <th className="px-4 py-3">المؤهل</th>
                            <th className="px-4 py-3">المرحلة</th>
                            <th className="px-4 py-3">المديرية</th>
                            <th className="px-4 py-3 text-center">المتوسط العام</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/70">
                          {responses.map((resp) => {
                            const vals = Object.values(resp.numericScores);
                            const respMean =
                              vals.length > 0
                                ? vals.reduce((a, b) => a + b, 0) / vals.length
                                : null;
                            return (
                              <tr
                                key={resp.responseId}
                                className="hover:bg-slate-800/40"
                              >
                                <td className="px-4 py-3 text-slate-300 tabular-nums whitespace-nowrap">
                                  {new Date(
                                    resp.lastSubmittedTime
                                  ).toLocaleString('ar-PS')}
                                </td>
                                <td className="px-4 py-3 text-slate-200">
                                  {resp.demographics.demo_1 || '—'}
                                </td>
                                <td className="px-4 py-3 text-slate-200">
                                  {resp.demographics.demo_3 || '—'}
                                </td>
                                <td className="px-4 py-3 text-slate-200">
                                  {resp.demographics.demo_6 || '—'}
                                </td>
                                <td className="px-4 py-3 text-slate-200">
                                  {resp.demographics.demo_8 || '—'}
                                </td>
                                <td className="px-4 py-3 text-center font-semibold text-emerald-400 tabular-nums">
                                  {respMean !== null
                                    ? respMean.toFixed(2)
                                    : '—'}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* Confirmation Dialogs */}
      <ConfirmModal
        open={confirmAction === 'unlink'}
        isDanger
        title="فك ارتباط نموذج جوجل؟"
        description="سيؤدي فك الارتباط إلى إيقاف إرسال الردود الجديدة من هذا التطبيق إلى نموذج جوجل الحالي (لن يتم حذف النموذج أو الردود المحفوظة في حسابك بجوجل)."
        confirmLabel="نعم، فك الارتباط"
        onCancel={() => setConfirmAction(null)}
        onConfirm={() => {
          setConfirmAction(null);
          executeUnlink();
        }}
      />

      <ConfirmModal
        open={confirmAction === 'replace_create'}
        title="إنشاء نموذج جوجل جديد بدلاً من الحالي؟"
        description="يوجد نموذج جوجل مرتبط حالياً. سيؤدي إنشاء نموذج جديد إلى تحويل رابط المشاركة واستقبال الردود الجديدة إلى النموذج الجديد، مع بقاء النموذج السابق محفوظاً في حسابك."
        confirmLabel="إنشاء وربط النموذج الجديد"
        onCancel={() => setConfirmAction(null)}
        onConfirm={() => {
          setConfirmAction(null);
          executeCreateForm();
        }}
      />
    </div>
  );
};
