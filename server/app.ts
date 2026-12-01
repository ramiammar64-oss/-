import express from 'express';
import type { Express, Request, Response } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import {
  ALL_LIKERT_ITEMS,
  DEMOGRAPHIC_QUESTIONS,
} from '../src/data/questionnaire.ts';

const ROOT_DIR = process.cwd();
const PRIMARY_DATA_DIR = path.join(ROOT_DIR, 'data');
const TMP_DATA_DIR = path.join(os.tmpdir(), 'qou-cipp-survey-data');
const FIREBASE_CONFIG_FILE = path.join(ROOT_DIR, 'firebase-applet-config.json');

// Authorized researcher email kept strictly server-side and never exposed to clients
const AUTHORIZED_OWNER_EMAIL = (
  process.env.OWNER_EMAIL || 'ramiammar64@gmail.com'
)
  .trim()
  .toLowerCase();

function getDataFilePath(filename: string): string {
  const primaryPath = path.join(PRIMARY_DATA_DIR, filename);
  if (fs.existsSync(primaryPath)) return primaryPath;
  const tmpPath = path.join(TMP_DATA_DIR, filename);
  if (fs.existsSync(tmpPath)) return tmpPath;
  return primaryPath;
}

function writeJsonFileSafe(filename: string, content: unknown): void {
  const serialized = JSON.stringify(content, null, 2);
  try {
    if (!fs.existsSync(PRIMARY_DATA_DIR)) {
      fs.mkdirSync(PRIMARY_DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(path.join(PRIMARY_DATA_DIR, filename), serialized, 'utf-8');
    return;
  } catch {
    // Read-only filesystem (e.g. Vercel serverless) — fall back to /tmp
  }
  try {
    if (!fs.existsSync(TMP_DATA_DIR)) {
      fs.mkdirSync(TMP_DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(path.join(TMP_DATA_DIR, filename), serialized, 'utf-8');
  } catch (err) {
    console.warn(`Could not persist ${filename}:`, err);
  }
}

function removeFileSafe(filename: string): void {
  for (const dir of [PRIMARY_DATA_DIR, TMP_DATA_DIR]) {
    try {
      const target = path.join(dir, filename);
      if (fs.existsSync(target)) {
        fs.unlinkSync(target);
      }
    } catch {
      // ignore
    }
  }
}

function getSigningSecret(): string {
  if (process.env.FORM_SIGNING_SECRET) {
    return process.env.FORM_SIGNING_SECRET;
  }
  try {
    if (fs.existsSync(FIREBASE_CONFIG_FILE)) {
      const cfg = JSON.parse(fs.readFileSync(FIREBASE_CONFIG_FILE, 'utf-8'));
      return `${cfg.projectId || 'app'}:${cfg.appId || 'id'}:${AUTHORIZED_OWNER_EMAIL}`;
    }
  } catch {
    // ignore
  }
  return `qou-cipp:${AUTHORIZED_OWNER_EMAIL}`;
}

function signResponderId(responderId: string): string {
  return crypto
    .createHmac('sha256', getSigningSecret())
    .update(responderId)
    .digest('hex')
    .slice(0, 24);
}

function verifyResponderSignature(responderId: string, sig: string): boolean {
  if (!responderId || !sig) return false;
  const expected = signResponderId(responderId);
  if (sig.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
}

async function verifyOwnerFromRequest(req: Request): Promise<{
  ok: boolean;
  status: number;
  error?: string;
}> {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ')
    ? authHeader.slice(7).trim()
    : '';

  if (!token) {
    return {
      ok: false,
      status: 401,
      error: 'يرجى تسجيل الدخول بحساب الباحثة المعتمد أولاً.',
    };
  }

  try {
    const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!res.ok) {
      return {
        ok: false,
        status: 401,
        error: 'انتهت صلاحية جلسة جوجل أو تعذر التحقق من الحساب.',
      };
    }

    const profile = (await res.json()) as {
      email?: string;
      email_verified?: boolean;
    };

    const email = (profile.email || '').trim().toLowerCase();
    if (!profile.email_verified || email !== AUTHORIZED_OWNER_EMAIL) {
      return {
        ok: false,
        status: 403,
        error: 'عذراً، هذه الصفحة مخصصة لحساب الباحثة المعتمد فقط.',
      };
    }

    return { ok: true, status: 200 };
  } catch {
    return {
      ok: false,
      status: 500,
      error: 'تعذر التحقق من صلاحية الحساب مع خوادم جوجل.',
    };
  }
}

interface ExtractedField {
  entryId: string;
  title: string;
  options: string[];
  canonicalKey?: string;
}

interface FormConfigRecord {
  formId: string;
  responderId: string;
  responderUri: string;
  editUrl: string;
  title: string;
  linkedAt: string;
  questionCount: number;
  signature: string;
  entryIds?: string[];
}

interface QueuedSubmission {
  id: string;
  submittedAt: string;
  demographics: Record<string, string>;
  items: Record<string, string>;
}

interface ResolvedFormSchema {
  responderId: string;
  fbzx?: string;
  pageHistory: string;
  fields: ExtractedField[];
  keyToEntry: Record<string, { entryId: string; options: string[] }>;
  fetchedAt: number;
}

const formSchemaCache = new Map<string, ResolvedFormSchema>();
let memoryLinkedForm: FormConfigRecord | null = null;
let envFormResolutionError = "";
let memoryQueued: QueuedSubmission[] = [];

function normalizeArabicText(input: string): string {
  return String(input || '')
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/^\d+[\.\-\)]\s*/, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[()«»"':،.؟!]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractResponderIdFromInput(input: string): string {
  const trimmed = String(input || '').trim();
  const match = trimmed.match(/\/forms\/d\/e\/([a-zA-Z0-9_-]+)/);
  if (match && match[1]) return match[1];
  return trimmed;
}

function extractFormIdFromInput(input: string): string {
  const trimmed = String(input || '').trim();
  const match = trimmed.match(/\/forms\/d\/(?!e\/)([a-zA-Z0-9_-]+)/);
  if (match && match[1]) return match[1];
  return trimmed;
}

function readStoredFormConfig(): FormConfigRecord | null {
  if (memoryLinkedForm) return memoryLinkedForm;
  try {
    const filePath = getDataFilePath('linked-form.json');
    if (fs.existsSync(filePath)) {
      const raw = fs.readFileSync(filePath, 'utf-8');
      const parsed = JSON.parse(raw) as FormConfigRecord;
      if (parsed && parsed.responderId) {
        if (!parsed.signature) {
          parsed.signature = signResponderId(parsed.responderId);
        }
        memoryLinkedForm = parsed;
        return parsed;
      }
    }
  } catch (err) {
    console.warn('Could not read linked-form.json:', err);
  }
  return null;
}

function saveStoredFormConfig(record: FormConfigRecord | null): void {
  memoryLinkedForm = record;
  if (!record) {
    removeFileSafe('linked-form.json');
    return;
  }
  writeJsonFileSafe('linked-form.json', record);
}

function readQueuedSubmissions(): QueuedSubmission[] {
  if (memoryQueued.length > 0) return memoryQueued;
  try {
    const filePath = getDataFilePath('queued-responses.json');
    if (fs.existsSync(filePath)) {
      const raw = fs.readFileSync(filePath, 'utf-8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        memoryQueued = parsed;
        return parsed;
      }
    }
  } catch (err) {
    console.warn('Could not read queued-responses.json:', err);
  }
  return [];
}

function saveQueuedSubmissions(list: QueuedSubmission[]): void {
  memoryQueued = list;
  if (list.length === 0) {
    removeFileSafe('queued-responses.json');
    return;
  }
  writeJsonFileSafe('queued-responses.json', list);
}

async function resolvePublicFormSchema(
  responderId: string,
  forceRefresh = false
): Promise<ResolvedFormSchema> {
  const safeId = extractResponderIdFromInput(responderId);
  if (!/^[a-zA-Z0-9_-]{10,}$/.test(safeId)) {
    throw new Error('معرّف نموذج جوجل العام غير صالح.');
  }

  const cached = formSchemaCache.get(safeId);
  if (cached && !forceRefresh && Date.now() - cached.fetchedAt < 10 * 60 * 1000) {
    return cached;
  }

  const viewUrl = `https://docs.google.com/forms/d/e/${encodeURIComponent(safeId)}/viewform`;
  const res = await fetch(viewUrl, {
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
      'Accept-Language': 'ar,en-US;q=0.9,en;q=0.8',
    },
  });

  if (!res.ok) {
    if (res.status === 401 || res.status === 403) {
      throw new Error('نموذج جوجل مقيد بتسجيل الدخول أو النطاق المؤسسي.');
    }
    throw new Error(`تعذر الوصول إلى رابط نموذج جوجل (HTTP ${res.status}).`);
  }

  const html = await res.text();
  const dataMatch = html.match(
    /var\s+FB_PUBLIC_LOAD_DATA_\s*=\s*(\[[\s\S]*?\]);\s*<\/script>/
  );
  if (!dataMatch || !dataMatch[1]) {
    throw new Error(
      'لم يتم العثور على بنية الأسئلة في نموذج جوجل. تأكد من أن النموذج منشور ويقبل الردود.'
    );
  }

  const rawData = JSON.parse(dataMatch[1]);
  const itemsArray = Array.isArray(rawData?.[1]?.[1]) ? rawData[1][1] : [];

  const fbzxMatch = html.match(/name="fbzx"\s+value="([^"]+)"/);
  const fbzx = fbzxMatch ? fbzxMatch[1] : undefined;

  let pageCount = 1;
  const extractedFields: ExtractedField[] = [];

  for (const el of itemsArray) {
    if (!Array.isArray(el)) continue;
    const itemType = el[3];
    if (itemType === 8) {
      pageCount++;
      continue;
    }

    const title = typeof el[1] === 'string' ? el[1] : '';
    const details = el[4];
    if (Array.isArray(details) && details.length > 0 && Array.isArray(details[0])) {
      const entryNum = details[0][0];
      if (
        typeof entryNum === 'number' ||
        (typeof entryNum === 'string' && /^\d+$/.test(entryNum))
      ) {
        const rawOptions = Array.isArray(details[0][1]) ? details[0][1] : [];
        const options = rawOptions
          .map((opt: unknown) =>
            Array.isArray(opt) && typeof opt[0] === 'string' ? opt[0] : null
          )
          .filter((v: string | null): v is string => Boolean(v));

        extractedFields.push({
          entryId: String(entryNum),
          title,
          options,
        });
      }
    }
  }

  const canonicalQuestions = [
    ...DEMOGRAPHIC_QUESTIONS.map((d) => ({
      key: d.id,
      normTitle: normalizeArabicText(d.label),
    })),
    ...ALL_LIKERT_ITEMS.map((q) => ({
      key: q.id,
      normTitle: normalizeArabicText(q.text),
    })),
  ];

  const keyToEntry: Record<string, { entryId: string; options: string[] }> = {};
  const usedEntryIds = new Set<string>();

  for (const cq of canonicalQuestions) {
    const match = extractedFields.find((f) => {
      if (usedEntryIds.has(f.entryId)) return false;
      const normField = normalizeArabicText(f.title);
      return (
        normField === cq.normTitle ||
        normField.includes(cq.normTitle) ||
        cq.normTitle.includes(normField)
      );
    });
    if (match) {
      match.canonicalKey = cq.key;
      keyToEntry[cq.key] = { entryId: match.entryId, options: match.options };
      usedEntryIds.add(match.entryId);
    }
  }

  const remainingFields = extractedFields.filter(
    (f) => !usedEntryIds.has(f.entryId)
  );
  const remainingKeys = canonicalQuestions.filter((cq) => !keyToEntry[cq.key]);
  if (remainingFields.length > 0 && remainingFields.length === remainingKeys.length) {
    remainingKeys.forEach((cq, idx) => {
      const field = remainingFields[idx];
      field.canonicalKey = cq.key;
      keyToEntry[cq.key] = { entryId: field.entryId, options: field.options };
    });
  }

  const pageHistory = Array.from({ length: pageCount }, (_, i) => String(i)).join(',');

  const schema: ResolvedFormSchema = {
    responderId: safeId,
    fbzx,
    pageHistory,
    fields: extractedFields,
    keyToEntry,
    fetchedAt: Date.now(),
  };

  formSchemaCache.set(safeId, schema);
  return schema;
}

function getOrderedEntryIds(schema: ResolvedFormSchema): string[] {
  const orderedKeys = [
    ...DEMOGRAPHIC_QUESTIONS.map((d) => d.id),
    ...ALL_LIKERT_ITEMS.map((q) => q.id),
  ];
  return orderedKeys.map((k) => schema.keyToEntry[k]?.entryId || '');
}

function matchBestOptionValue(
  submittedValue: string,
  formOptions: string[]
): string {
  if (!formOptions || formOptions.length === 0) return submittedValue;
  if (formOptions.includes(submittedValue)) return submittedValue;
  const normSubmitted = normalizeArabicText(submittedValue);
  const found = formOptions.find((opt) => normalizeArabicText(opt) === normSubmitted);
  return found || submittedValue;
}

async function submitToGoogleForm(
  responderId: string,
  demographics: Record<string, string>,
  items: Record<string, string>
): Promise<number> {
  const schema = await resolvePublicFormSchema(responderId);
  const params = new URLSearchParams();
  let mappedFieldsCount = 0;

  if (demographics && typeof demographics === 'object') {
    for (const [key, val] of Object.entries<string>(demographics)) {
      const entry = schema.keyToEntry[key];
      if (entry && typeof val === 'string' && val.trim() !== '') {
        params.append(
          `entry.${entry.entryId}`,
          matchBestOptionValue(val.trim(), entry.options)
        );
        mappedFieldsCount++;
      }
    }
  }

  if (items && typeof items === 'object') {
    for (const [key, val] of Object.entries<string>(items)) {
      const entry = schema.keyToEntry[key];
      if (entry && typeof val === 'string' && val.trim() !== '') {
        params.append(
          `entry.${entry.entryId}`,
          matchBestOptionValue(val.trim(), entry.options)
        );
        mappedFieldsCount++;
      }
    }
  }

  if (mappedFieldsCount === 0) {
    throw new Error('تعذر مطابقة الإجابات مع حقول نموذج جوجل المرتبط.');
  }

  if (schema.pageHistory) {
    params.append('pageHistory', schema.pageHistory);
  }
  if (schema.fbzx) {
    params.append('fbzx', schema.fbzx);
  }

  const submitUrl = `https://docs.google.com/forms/d/e/${encodeURIComponent(
    responderId
  )}/formResponse`;

  const googleRes = await fetch(submitUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
    },
    body: params.toString(),
  });

  if (!googleRes.ok) {
    throw new Error(`رفض نموذج جوجل استلام الرد (HTTP ${googleRes.status}).`);
  }

  return mappedFieldsCount;
}

async function resolveEnvConfiguredForm(): Promise<FormConfigRecord | null> {
  envFormResolutionError = '';
  const envResponderRaw =
    process.env.GOOGLE_FORM_RESPONDER_ID ||
    process.env.VITE_GOOGLE_FORM_RESPONDER_ID ||
    '1FAIpQLSd0njOS_nrSS2lhWMWbmZguwQgGdEgZKzBeVMaPKe06Yv4gSQ';
  const responderId = extractResponderIdFromInput(envResponderRaw);
  if (!responderId) return null;

  const formId = extractFormIdFromInput(process.env.GOOGLE_FORM_ID || '');
  try {
    const schema = await resolvePublicFormSchema(responderId);
    const record: FormConfigRecord = {
      formId,
      responderId,
      responderUri: `https://docs.google.com/forms/d/e/${responderId}/viewform`,
      editUrl: formId ? `https://docs.google.com/forms/d/${formId}/edit` : '',
      title: 'استبانة تقويم سياسات التعلم الرقمي (CIPP)',
      linkedAt: new Date().toISOString(),
      questionCount: schema.fields.length,
      signature: signResponderId(responderId),
      entryIds: getOrderedEntryIds(schema),
    };
    memoryLinkedForm = record;
    return record;
  } catch (err) {
    envFormResolutionError = err instanceof Error ? err.message : 'تعذر التحقق من نموذج جوجل.';
    console.warn('Google Form environment configuration could not be resolved:', envFormResolutionError);
    return null;
  }
}

export function createApiApp(): Express {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  // Strictly verifies on the server that the signed-in Google user is the authorized owner
  app.post('/api/researcher/verify', async (req: Request, res: Response) => {
    const check = await verifyOwnerFromRequest(req);
    if (!check.ok) {
      return res.status(check.status).json({
        authorized: false,
        error: check.error,
      });
    }
    return res.json({ authorized: true });
  });

  // Public status check — returns only non-sensitive form status (never owner email)
  app.get('/api/google-form/status', async (req: Request, res: Response) => {
    try {
      const stored = readStoredFormConfig() || (await resolveEnvConfiguredForm());
      const queryResponderId =
        typeof req.query.r === 'string'
          ? extractResponderIdFromInput(req.query.r)
          : '';
      const querySig = typeof req.query.sig === 'string' ? req.query.sig : '';

      if (stored) {
        return res.json({
          linked: true,
          form: {
            formId: stored.formId,
            responderId: stored.responderId,
            responderUri: stored.responderUri,
            editUrl: stored.editUrl,
            title: stored.title,
            linkedAt: stored.linkedAt,
            questionCount: stored.questionCount,
            signature: stored.signature,
            entryIds: stored.entryIds,
          },
        });
      }

      if (queryResponderId && verifyResponderSignature(queryResponderId, querySig)) {
        try {
          const schema = await resolvePublicFormSchema(queryResponderId);
          return res.json({
            linked: true,
            form: {
              formId:
                typeof req.query.f === 'string'
                  ? extractFormIdFromInput(req.query.f)
                  : '',
              responderId: queryResponderId,
              responderUri: `https://docs.google.com/forms/d/e/${queryResponderId}/viewform`,
              editUrl: '',
              title: 'استبانة تقويم سياسات التعلم الرقمي (CIPP)',
              linkedAt: new Date().toISOString(),
              questionCount: schema.fields.length,
              signature: querySig,
              entryIds: getOrderedEntryIds(schema),
            },
          });
        } catch (err: unknown) {
          const message =
            err instanceof Error ? err.message : 'تعذر التحقق من رابط النموذج';
          return res.status(400).json({ linked: false, error: message });
        }
      }

      return res.json({
        linked: false,
        form: null,
        error: envFormResolutionError || 'لم يتم ضبط GOOGLE_FORM_RESPONDER_ID في إعدادات البيئة.',
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'خطأ غير متوقع';
      res.status(500).json({ linked: false, error: message });
    }
  });

  // Protected: register linked form and auto-flush any queued submissions
  app.post('/api/google-form/register', async (req: Request, res: Response) => {
    const authCheck = await verifyOwnerFromRequest(req);
    if (!authCheck.ok) {
      return res.status(authCheck.status).json({ error: authCheck.error });
    }

    try {
      const { formId, responderUri, responderId, editUrl, title } = req.body || {};
      const resolvedResponderId = extractResponderIdFromInput(
        responderId || responderUri || ''
      );
      if (!resolvedResponderId) {
        return res.status(400).json({
          error: 'يرجى توفير رابط الاستجابة العام لنموذج جوجل.',
        });
      }

      const schema = await resolvePublicFormSchema(resolvedResponderId, true);
      if (schema.fields.length === 0) {
        return res.status(400).json({
          error: 'لم يتم العثور على حقول أسئلة في هذا النموذج.',
        });
      }

      const cleanFormId = extractFormIdFromInput(formId || editUrl || '');
      const record: FormConfigRecord = {
        formId: cleanFormId,
        responderId: resolvedResponderId,
        responderUri: `https://docs.google.com/forms/d/e/${resolvedResponderId}/viewform`,
        editUrl: cleanFormId
          ? `https://docs.google.com/forms/d/${cleanFormId}/edit`
          : '',
        title: title || 'استبانة تقويم سياسات التعلم الرقمي (CIPP)',
        linkedAt: new Date().toISOString(),
        questionCount: schema.fields.length,
        signature: signResponderId(resolvedResponderId),
        entryIds: getOrderedEntryIds(schema),
      };

      saveStoredFormConfig(record);

      // Flush any queued responses directly into Google Forms
      const queued = readQueuedSubmissions();
      let syncedCount = 0;
      const remaining: QueuedSubmission[] = [];
      for (const item of queued) {
        try {
          await submitToGoogleForm(
            record.responderId,
            item.demographics,
            item.items
          );
          syncedCount++;
        } catch {
          remaining.push(item);
        }
      }
      if (queued.length > 0) {
        saveQueuedSubmissions(remaining);
      }

      return res.json({
        ok: true,
        form: record,
        mappedCount: Object.keys(schema.keyToEntry).length,
        syncedQueuedCount: syncedCount,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'فشل ربط نموذج جوجل.';
      return res.status(400).json({ error: message });
    }
  });

  // Protected: unlink form
  app.delete('/api/google-form/register', async (req: Request, res: Response) => {
    const authCheck = await verifyOwnerFromRequest(req);
    if (!authCheck.ok) {
      return res.status(authCheck.status).json({ error: authCheck.error });
    }

    saveStoredFormConfig(null);
    res.json({ ok: true });
  });

  // Protected: check queued responses count
  app.get('/api/google-form/queued-count', async (req: Request, res: Response) => {
    const authCheck = await verifyOwnerFromRequest(req);
    if (!authCheck.ok) {
      return res.status(authCheck.status).json({ error: authCheck.error });
    }
    const queued = readQueuedSubmissions();
    res.json({ count: queued.length });
  });

  // Public submission endpoint — allows multiple submissions, never asks for email
  app.post('/api/submit', async (req: Request, res: Response) => {
    try {
      const { responderId: bodyResponderId, signature: bodySig, demographics, items } =
        req.body || {};
      const stored = readStoredFormConfig() || (await resolveEnvConfiguredForm());

      let targetResponderId = '';
      if (stored?.responderId) {
        targetResponderId = stored.responderId;
      } else if (typeof bodyResponderId === 'string' && bodyResponderId.trim()) {
        const cleanBodyId = extractResponderIdFromInput(bodyResponderId);
        if (
          typeof bodySig === 'string' &&
          verifyResponderSignature(cleanBodyId, bodySig)
        ) {
          targetResponderId = cleanBodyId;
        } else if (/^[a-zA-Z0-9_-]{20,}$/.test(cleanBodyId)) {
          // Verify that the target form actually exists and matches our questionnaire schema
          const schema = await resolvePublicFormSchema(cleanBodyId);
          if (Object.keys(schema.keyToEntry).length >= 50) {
            targetResponderId = cleanBodyId;
          }
        }
      }

      if (!targetResponderId) {
        // Check if running on ephemeral Vercel serverless without configured form ID
        const isServerless = Boolean(process.env.VERCEL);
        if (isServerless) {
          return res.status(400).json({
            error:
              'لم يتم ربط معرّف نموذج جوجل في إعدادات الاستضافة بعد. يرجى إضافة GOOGLE_FORM_RESPONDER_ID في إعدادات Vercel أو استخدام رابط المشاركة الكامل المولّد من لوحة الباحثة.',
          });
        }

        // Queue submission safely on stateful server so owner syncs on activation
        const demoCount = demographics ? Object.keys(demographics).length : 0;
        const itemCount = items ? Object.keys(items).length : 0;
        const queued = readQueuedSubmissions();
        queued.push({
          id: crypto.randomUUID(),
          submittedAt: new Date().toISOString(),
          demographics: demographics || {},
          items: items || {},
        });
        saveQueuedSubmissions(queued);
        return res.json({
          ok: true,
          queued: true,
          submittedAt: new Date().toISOString(),
          mappedFieldsCount: demoCount + itemCount,
        });
      }

      const mappedFieldsCount = await submitToGoogleForm(
        targetResponderId,
        demographics || {},
        items || {}
      );

      return res.json({
        ok: true,
        submittedAt: new Date().toISOString(),
        mappedFieldsCount,
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'حدث خطأ أثناء إرسال الاستبانة.';
      return res.status(500).json({ error: message });
    }
  });

  return app;
}
