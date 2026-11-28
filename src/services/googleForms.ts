import {
  AXES,
  DEMOGRAPHIC_QUESTIONS,
  LIKERT_OPTIONS,
  QUESTIONNAIRE_META,
  ALL_LIKERT_ITEMS,
  LIKERT_SCORE_MAP,
} from '../data/questionnaire';

// SHA-256 digest of authorized researcher email (plaintext email is never stored in client code)
const AUTHORIZED_OWNER_EMAIL_SHA256 =
  '7e25c2e4d5f5ff260c8e761441a9e5360d903ce06a11ed726e96ab3ffc0a0ca9';

export interface LinkedFormInfo {
  formId: string;
  responderId: string;
  responderUri: string;
  editUrl: string;
  title: string;
  linkedAt?: string;
  questionCount?: number;
  signature?: string;
  entryIds?: string[];
  syncedQueuedCount?: number;
}

export interface ParsedFormResponse {
  responseId: string;
  createTime: string;
  lastSubmittedTime: string;
  demographics: Record<string, string>;
  items: Record<string, string>;
  numericScores: Record<string, number>;
}

export async function safeParseJsonResponse(res: Response): Promise<{
  isJson: boolean;
  data: any;
  rawText: string;
}> {
  const rawText = await res.text();
  try {
    const data = JSON.parse(rawText);
    return { isJson: true, data, rawText };
  } catch {
    return { isJson: false, data: null, rawText };
  }
}

export function encodeEntryIdsParam(entryIds?: string[]): string {
  if (!entryIds || entryIds.length === 0) return '';
  return entryIds.join(',');
}

export function decodeEntryIdsParam(raw?: string | null): string[] | undefined {
  if (!raw) return undefined;
  const parts = raw
    .split(',')
    .map((p) => p.trim())
    .filter((p) => /^\d+$/.test(p));
  return parts.length > 0 ? parts : undefined;
}

async function sha256Hex(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value.trim().toLowerCase());
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function normalizeArabicText(input: string): string {
  return input
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/^\d+[\.\-\)]\s*/, '')
    .replace(/[()«»"':،.؟!]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function extractResponderId(urlOrId: string): string {
  const trimmed = urlOrId.trim();
  const match = trimmed.match(/\/forms\/d\/e\/([a-zA-Z0-9_-]+)/);
  if (match && match[1]) return match[1];
  return trimmed;
}

export function extractFormId(urlOrId: string): string {
  const trimmed = urlOrId.trim();
  const match = trimmed.match(/\/forms\/d\/(?!e\/)([a-zA-Z0-9_-]+)/);
  if (match && match[1]) return match[1];
  return trimmed;
}

export async function verifyAuthorizedResearcher(
  accessToken: string
): Promise<{ authorized: boolean; error?: string }> {
  try {
    const res = await fetch('/api/researcher/verify', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });
    const parsed = await safeParseJsonResponse(res);
    if (parsed.isJson) {
      if (!res.ok || !parsed.data?.authorized) {
        return {
          authorized: false,
          error:
            parsed.data?.error ||
            'عذراً، هذه الصفحة مخصصة لحساب الباحثة المعتمد فقط.',
        };
      }
      return { authorized: true };
    }
  } catch {
    // Fall back to direct Google userinfo + SHA-256 verification when running in static preview
  }

  // Fallback for static Shared App preview where /api/* is not hosted
  try {
    const userInfoRes = await fetch(
      'https://www.googleapis.com/oauth2/v3/userinfo',
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      }
    );
    if (!userInfoRes.ok) {
      return {
        authorized: false,
        error: 'تعذر التحقق من حساب جوجل.',
      };
    }
    const profile = await userInfoRes.json();
    const emailHash = await sha256Hex(profile.email || '');
    if (profile.email_verified && emailHash === AUTHORIZED_OWNER_EMAIL_SHA256) {
      return { authorized: true };
    }
    return {
      authorized: false,
      error: 'عذراً، هذه الصفحة مخصصة لحساب الباحثة المعتمد فقط.',
    };
  } catch {
    return {
      authorized: false,
      error: 'تعذر التحقق من صلاحية الحساب.',
    };
  }
}

export async function submitDirectlyToGoogleForm(
  responderId: string,
  entryIds: string[],
  demographics: Record<string, string>,
  items: Record<string, string>
): Promise<number> {
  const canonicalKeys = [
    ...DEMOGRAPHIC_QUESTIONS.map((d) => d.id),
    ...ALL_LIKERT_ITEMS.map((q) => q.id),
  ];

  const params = new URLSearchParams();
  let mappedCount = 0;

  canonicalKeys.forEach((key, idx) => {
    const entryId = entryIds[idx];
    if (!entryId || !/^\d+$/.test(entryId)) return;
    const val = key.startsWith('demo_') ? demographics[key] : items[key];
    if (typeof val === 'string' && val.trim() !== '') {
      params.append(`entry.${entryId}`, val.trim());
      mappedCount++;
    }
  });

  if (mappedCount === 0) {
    throw new Error('تعذر مطابقة الحقول مع نموذج جوجل.');
  }

  const formUrl = `https://docs.google.com/forms/d/e/${encodeURIComponent(
    responderId
  )}/formResponse`;

  await fetch(formUrl, {
    method: 'POST',
    mode: 'no-cors',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
    },
    body: params.toString(),
  });

  return mappedCount;
}

export async function createAndPopulateGoogleForm(
  accessToken: string
): Promise<LinkedFormInfo> {
  // 1. Create empty Google Form
  const createRes = await fetch('https://forms.googleapis.com/v1/forms', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      info: {
        title:
          'أداة الاستبانة: تقويم سياسات التعلم الرقمي في ضوء أبعاد ستيفلبيم (CIPP) ومعايير التحول الرقمي',
        documentTitle:
          'استبانة تقويم سياسات التعلم الرقمي - الباحثة أسماء سمير قريناوي',
      },
    }),
  });

  if (!createRes.ok) {
    const errText = await createRes.text();
    throw new Error(`فشل إنشاء نموذج جوجل: ${errText}`);
  }

  const createdForm = await createRes.json();
  const formId: string = createdForm.formId;
  const safeFormId = encodeURIComponent(formId.trim());

  // 2. Build batchUpdate requests for description, demographics, and all 58 items
  const requests: Array<Record<string, unknown>> = [];
  let index = 0;

  requests.push({
    updateFormInfo: {
      info: {
        description: `${QUESTIONNAIRE_META.university} - ${QUESTIONNAIRE_META.college}\n${QUESTIONNAIRE_META.program}\n\n${QUESTIONNAIRE_META.purposeParagraph}\n\n${QUESTIONNAIRE_META.researcher} | ${QUESTIONNAIRE_META.supervisor}`,
      },
      updateMask: 'description',
    },
  });

  requests.push({
    createItem: {
      item: {
        title: QUESTIONNAIRE_META.part1Title,
        description: QUESTIONNAIRE_META.part1Instruction,
        textItem: {},
      },
      location: { index: index++ },
    },
  });

  for (const dq of DEMOGRAPHIC_QUESTIONS) {
    if (dq.type === 'choice' && dq.options) {
      requests.push({
        createItem: {
          item: {
            title: `${dq.number}. ${dq.label}`,
            questionItem: {
              question: {
                required: false,
                choiceQuestion: {
                  type: 'RADIO',
                  options: dq.options.map((opt) => ({ value: opt })),
                },
              },
            },
          },
          location: { index: index++ },
        },
      });
    } else {
      requests.push({
        createItem: {
          item: {
            title: `${dq.number}. ${dq.label}`,
            questionItem: {
              question: {
                required: false,
                textQuestion: { paragraph: false },
              },
            },
          },
          location: { index: index++ },
        },
      });
    }
  }

  requests.push({
    createItem: {
      item: {
        title: QUESTIONNAIRE_META.part2Title,
        description: QUESTIONNAIRE_META.part2Intro,
        textItem: {},
      },
      location: { index: index++ },
    },
  });

  const likertChoiceOptions = LIKERT_OPTIONS.map((opt) => ({ value: opt.value }));

  for (const axis of AXES) {
    for (const domain of axis.domains) {
      requests.push({
        createItem: {
          item: {
            title: `${axis.title} — ${domain.title}`,
            description: domain.description ?? axis.description ?? '',
            textItem: {},
          },
          location: { index: index++ },
        },
      });

      for (const item of domain.items) {
        requests.push({
          createItem: {
            item: {
              title: `${item.number}. ${item.text}`,
              questionItem: {
                question: {
                  required: false,
                  choiceQuestion: {
                    type: 'RADIO',
                    options: likertChoiceOptions,
                  },
                },
              },
            },
            location: { index: index++ },
          },
        });
      }
    }
  }

  const batchRes = await fetch(
    `https://forms.googleapis.com/v1/forms/${safeFormId}:batchUpdate`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ requests }),
    }
  );

  if (!batchRes.ok) {
    const errText = await batchRes.text();
    throw new Error(`فشل إضافة فقرات الاستبانة إلى نموذج جوجل: ${errText}`);
  }

  // 3. Publish the form so respondents can submit immediately
  try {
    await fetch(
      `https://forms.googleapis.com/v1/forms/${safeFormId}:setPublishSettings`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          publishSettings: {
            publishState: {
              isPublished: true,
              isAcceptingResponses: true,
            },
          },
        }),
      }
    );
  } catch (e) {
    console.warn('setPublishSettings skipped or unsupported:', e);
  }

  // 4. Fetch updated form metadata to get responderUri
  const getRes = await fetch(
    `https://forms.googleapis.com/v1/forms/${safeFormId}`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );

  if (!getRes.ok) {
    const errText = await getRes.text();
    throw new Error(`تعذر قراءة بيانات النموذج بعد إنشائه: ${errText}`);
  }

  const fullForm = await getRes.json();
  const responderUri: string = fullForm.responderUri || '';
  const responderId = extractResponderId(responderUri);
  const editUrl = `https://docs.google.com/forms/d/${formId}/edit`;

  const linkedInfo: LinkedFormInfo = {
    formId,
    responderId,
    responderUri,
    editUrl,
    title:
      fullForm.info?.title ||
      createdForm.info?.title ||
      'استبانة تقويم سياسات التعلم الرقمي',
    linkedAt: new Date().toISOString(),
  };

  // Register on backend with authenticated owner token (when server.ts is active)
  const regRes = await fetch('/api/google-form/register', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(linkedInfo),
  });

  const parsedReg = await safeParseJsonResponse(regRes);
  if (!parsedReg.isJson) {
    // Static preview environment without server.ts backend
    return linkedInfo;
  }

  if (!regRes.ok) {
    throw new Error(parsedReg.data?.error || 'تعذر ربط النموذج بالخادم.');
  }

  return {
    ...(parsedReg.data?.form || linkedInfo),
    syncedQueuedCount: parsedReg.data?.syncedQueuedCount || 0,
  };
}

export async function fetchGoogleFormInfo(
  accessToken: string,
  formId: string
): Promise<any> {
  const safeFormId = encodeURIComponent(formId.trim());
  const res = await fetch(`https://forms.googleapis.com/v1/forms/${safeFormId}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`تعذر الوصول إلى نموذج جوجل (${res.status}): ${errText}`);
  }
  return res.json();
}

export async function fetchGoogleFormResponses(
  accessToken: string,
  formId: string
): Promise<ParsedFormResponse[]> {
  const safeFormId = encodeURIComponent(formId.trim());
  const [formDoc, responsesData] = await Promise.all([
    fetchGoogleFormInfo(accessToken, formId),
    fetch(`https://forms.googleapis.com/v1/forms/${safeFormId}/responses`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    }).then(async (r) => {
      if (!r.ok) {
        const txt = await r.text();
        throw new Error(`تعذر جلب الردود من جوجل (${r.status}): ${txt}`);
      }
      return r.json();
    }),
  ]);

  const questionIdToKey = new Map<string, string>();
  const normDemographics = DEMOGRAPHIC_QUESTIONS.map((dq) => ({
    key: dq.id,
    norm: normalizeArabicText(dq.label),
  }));
  const normItems = ALL_LIKERT_ITEMS.map((item) => ({
    key: item.id,
    norm: normalizeArabicText(item.text),
  }));

  const items: any[] = formDoc.items || [];
  let fallbackIndex = 0;
  const canonicalOrder = [
    ...DEMOGRAPHIC_QUESTIONS.map((d) => d.id),
    ...ALL_LIKERT_ITEMS.map((q) => q.id),
  ];

  for (const item of items) {
    const qId = item?.questionItem?.question?.questionId;
    if (!qId) continue;

    const normTitle = normalizeArabicText(item.title || '');
    const matchedDemo = normDemographics.find(
      (d) => normTitle === d.norm || normTitle.includes(d.norm)
    );
    if (matchedDemo) {
      questionIdToKey.set(qId, matchedDemo.key);
      fallbackIndex++;
      continue;
    }

    const matchedLikert = normItems.find(
      (q) => normTitle === q.norm || normTitle.includes(q.norm)
    );
    if (matchedLikert) {
      questionIdToKey.set(qId, matchedLikert.key);
      fallbackIndex++;
      continue;
    }

    if (fallbackIndex < canonicalOrder.length) {
      questionIdToKey.set(qId, canonicalOrder[fallbackIndex]);
    }
    fallbackIndex++;
  }

  const rawResponses: any[] = responsesData.responses || [];
  return rawResponses
    .map((resp) => {
      const demographics: Record<string, string> = {};
      const itemAnswers: Record<string, string> = {};
      const numericScores: Record<string, number> = {};

      const answersObj = resp.answers || {};
      for (const [qId, ansVal] of Object.entries<any>(answersObj)) {
        const canonicalKey = questionIdToKey.get(qId);
        if (!canonicalKey) continue;

        const textVal =
          ansVal?.textAnswers?.answers?.[0]?.value ?? '';
        if (!textVal) continue;

        if (canonicalKey.startsWith('demo_')) {
          demographics[canonicalKey] = textVal;
        } else if (canonicalKey.startsWith('q_')) {
          itemAnswers[canonicalKey] = textVal;
          if (LIKERT_SCORE_MAP[textVal] !== undefined) {
            numericScores[canonicalKey] = LIKERT_SCORE_MAP[textVal];
          }
        }
      }

      return {
        responseId: resp.responseId,
        createTime: resp.createTime,
        lastSubmittedTime: resp.lastSubmittedTime,
        demographics,
        items: itemAnswers,
        numericScores,
      };
    })
    .sort(
      (a, b) =>
        new Date(b.lastSubmittedTime).getTime() -
        new Date(a.lastSubmittedTime).getTime()
    );
}
