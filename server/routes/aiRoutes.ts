import type express from 'express';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { maskSecretHint, normalizeBaseUrl } from '../utils/networkSecurity';

type AiProviderId =
  | 'gemini'
  | 'claude'
  | 'openai'
  | 'openrouter'
  | 'grok'
  | 'groq'
  | 'deepseek'
  | 'mistral'
  | 'cerebras'
  | 'custom';

interface SessionAiProviderCreds {
  apiKey: string;
  baseUrl?: string;
  model?: string;
  headerName?: string;
  authScheme?: 'bearer' | 'x-api-key' | 'none';
  updatedAt: string;
}

const aiSessionCredentials = new Map<string, SessionAiProviderCreds>();

const AI_PROVIDER_SPECS: Record<
  AiProviderId,
  {
    name: string;
    vendor: string;
    envKey: string;
    defaultBaseUrl: string;
    defaultModel: string;
    models: string[];
  }
> = {
  gemini: {
    name: 'Gemini',
    vendor: 'Google',
    envKey: 'GEMINI_API_KEY',
    defaultBaseUrl: 'https://generativelanguage.googleapis.com',
    defaultModel: 'gemini-4-hydrogen',
    models: ['gemini-4-hydrogen', 'gemini-3.5-flash-lite'],
  },
  claude: {
    name: 'Claude',
    vendor: 'Anthropic',
    envKey: 'ANTHROPIC_API_KEY',
    defaultBaseUrl: 'https://api.anthropic.com/v1',
    defaultModel: 'claude-sonnet-4-5',
    models: ['claude-sonnet-4-5', 'claude-3-7-sonnet-latest', 'claude-3-5-haiku-latest'],
  },
  openai: {
    name: 'ChatGPT',
    vendor: 'OpenAI',
    envKey: 'OPENAI_API_KEY',
    defaultBaseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4o-mini',
    models: ['gpt-4o-mini', 'gpt-4o', 'o3-mini'],
  },
  openrouter: {
    name: 'OpenRouter',
    vendor: 'OpenRouter',
    envKey: 'OPENROUTER_API_KEY',
    defaultBaseUrl: 'https://openrouter.ai/api/v1',
    defaultModel: 'openai/gpt-4o-mini',
    models: ['openai/gpt-4o-mini', 'anthropic/claude-3.7-sonnet', 'google/gemini-2.5-flash'],
  },
  grok: {
    name: 'Grok',
    vendor: 'xAI',
    envKey: 'XAI_API_KEY',
    defaultBaseUrl: 'https://api.x.ai/v1',
    defaultModel: 'grok-3-mini',
    models: ['grok-3-mini', 'grok-3'],
  },
  groq: {
    name: 'Groq',
    vendor: 'Groq',
    envKey: 'GROQ_API_KEY',
    defaultBaseUrl: 'https://api.groq.com/openai/v1',
    defaultModel: 'llama-3.3-70b-versatile',
    models: ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant'],
  },
  deepseek: {
    name: 'DeepSeek',
    vendor: 'DeepSeek',
    envKey: 'DEEPSEEK_API_KEY',
    defaultBaseUrl: 'https://api.deepseek.com/v1',
    defaultModel: 'deepseek-chat',
    models: ['deepseek-chat', 'deepseek-reasoner'],
  },
  mistral: {
    name: 'Mistral',
    vendor: 'Mistral AI',
    envKey: 'MISTRAL_API_KEY',
    defaultBaseUrl: 'https://api.mistral.ai/v1',
    defaultModel: 'mistral-small-latest',
    models: ['mistral-small-latest', 'mistral-large-latest'],
  },
  cerebras: {
    name: 'Cerebras',
    vendor: 'Cerebras',
    envKey: 'CEREBRAS_API_KEY',
    defaultBaseUrl: 'https://api.cerebras.ai/v1',
    defaultModel: 'llama-3.3-70b',
    models: ['llama-3.3-70b', 'llama3.1-8b'],
  },
  custom: {
    name: 'Custom provider',
    vendor: 'OpenAI-Compatible',
    envKey: 'AI_CUSTOM_API_KEY',
    defaultBaseUrl: '',
    defaultModel: '',
    models: [],
  },
};

function isValidAiProvider(val: unknown): val is AiProviderId {
  return typeof val === 'string' && Object.prototype.hasOwnProperty.call(AI_PROVIDER_SPECS, val);
}

function getEnvSecretForProvider(provider: AiProviderId): string {
  const spec = AI_PROVIDER_SPECS[provider];
  const val = (process.env[spec.envKey] || '').trim();
  if (!val || val === 'MY_GEMINI_API_KEY') return '';
  return val;
}

function createGeminiAiClient(): GoogleGenAI | null {
  const apiKey = getEnvSecretForProvider('gemini');
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function getEffectiveProviderConfig(provider: AiProviderId) {
  const spec = AI_PROVIDER_SPECS[provider];
  const sessionCreds = aiSessionCredentials.get(provider);
  const envSecret = getEnvSecretForProvider(provider);

  if (provider === 'gemini') {
    return {
      connected: Boolean(envSecret),
      source: envSecret ? ('env' as const) : ('none' as const),
      apiKey: envSecret,
      baseUrl: spec.defaultBaseUrl,
      model: sessionCreds?.model || spec.defaultModel,
      maskedHint: envSecret ? 'Server Environment' : '',
      headerName: undefined,
      authScheme: 'bearer' as const,
    };
  }

  const effectiveKey = sessionCreds?.apiKey || envSecret;
  const rawCustomBase =
    provider === 'custom'
      ? sessionCreds?.baseUrl || (process.env.AI_CUSTOM_BASE_URL || '').trim()
      : spec.defaultBaseUrl;
  const isConnected =
    provider === 'custom'
      ? Boolean(rawCustomBase && (effectiveKey || sessionCreds?.authScheme === 'none'))
      : Boolean(effectiveKey);

  return {
    connected: isConnected,
    source: sessionCreds?.apiKey
      ? ('session' as const)
      : envSecret
      ? ('env' as const)
      : provider === 'custom' && rawCustomBase && sessionCreds?.authScheme === 'none'
      ? ('session' as const)
      : ('none' as const),
    apiKey: effectiveKey,
    baseUrl: rawCustomBase,
    model: sessionCreds?.model || spec.defaultModel,
    maskedHint: sessionCreds?.apiKey
      ? maskSecretHint(sessionCreds.apiKey)
      : envSecret
      ? 'Server Environment'
      : '',
    headerName: sessionCreds?.headerName,
    authScheme: sessionCreds?.authScheme || 'bearer',
  };
}

function formatUpstreamAiError(status: number, bodyText: string, provider: AiProviderId): string {
  if (provider === 'gemini') {
    if (status === 400 || status === 403 || /API_KEY_INVALID|PERMISSION_DENIED/i.test(bodyText)) {
      return 'Gemini API key is invalid or unauthorized. Please verify GEMINI_API_KEY in Settings > Secrets.';
    }
    if (status === 429 || /RESOURCE_EXHAUSTED/i.test(bodyText)) {
      return 'Gemini API rate limit or quota exceeded. Please try again shortly or upgrade your key in Settings > Secrets.';
    }
    if (status === 404 || /NOT_FOUND/i.test(bodyText)) {
      return 'Requested Gemini model was not found. Switching back to gemini-4-hydrogen is recommended.';
    }
  }
  try {
    const parsed = JSON.parse(bodyText);
    const msg =
      parsed?.error?.message ||
      parsed?.message ||
      (typeof parsed?.error === 'string' ? parsed.error : '');
    if (msg) return String(msg);
  } catch {
    // ignore non-JSON upstream error body
  }
  return bodyText ? bodyText.slice(0, 260) : `Upstream AI request failed (HTTP ${status})`;
}

const ALLOWED_AI_ACTION_SET = new Set([
  'create_client',
  'create_supplier',
  'create_inventory_item',
  'create_sales_invoice',
  'convert_quote_to_invoice',
  'create_purchase_invoice',
  'create_payment_entry',
  'create_expense',
  'create_journal_entry',
  'create_stock_entry',
  'create_stock_reconciliation',
  'create_attendance_record',
  'create_leave_request',
  'approve_or_reject_leave',
  'create_expense_claim',
  'create_penalty_reward',
  'sync_biometric_attendance',
  'create_project',
  'create_project_task',
  'create_crm_lead',
  'create_maintenance_issue',
  'create_patient',
  'create_reception_booking',
  'navigate_module',
]);

const stripUnsafeKeys = (val: unknown, depth = 0): unknown => {
  if (depth > 5 || val === null || val === undefined) return val;
  if (typeof val === 'string') return val.slice(0, 2000);
  if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
  if (typeof val === 'boolean') return val;
  if (Array.isArray(val)) return val.slice(0, 50).map(item => stripUnsafeKeys(item, depth + 1));
  if (typeof val === 'object') {
    const clean: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
      clean[String(k).slice(0, 64)] = stripUnsafeKeys(v, depth + 1);
    }
    return clean;
  }
  return undefined;
};

const sanitizeAiActions = (rawActions: unknown) => {
  if (!Array.isArray(rawActions)) return [];
  const result: Array<{
    id: string;
    type: string;
    titleAr: string;
    titleEn: string;
    summaryAr: string;
    summaryEn: string;
    payload: Record<string, unknown>;
  }> = [];
  for (let i = 0; i < Math.min(rawActions.length, 10); i++) {
    const item = rawActions[i];
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const actionType = typeof obj.type === 'string' ? obj.type.trim() : '';
    if (!ALLOWED_AI_ACTION_SET.has(actionType)) continue;

    let parsedPayload: Record<string, unknown> = {};
    if (obj.payload && typeof obj.payload === 'object' && !Array.isArray(obj.payload)) {
      parsedPayload = (stripUnsafeKeys(obj.payload) as Record<string, unknown>) || {};
    } else if (typeof obj.payloadJson === 'string' && obj.payloadJson.trim()) {
      try {
        const decoded = JSON.parse(obj.payloadJson.slice(0, 24000));
        if (decoded && typeof decoded === 'object' && !Array.isArray(decoded)) {
          parsedPayload = (stripUnsafeKeys(decoded) as Record<string, unknown>) || {};
        }
      } catch {
        parsedPayload = {};
      }
    }

    result.push({
      id:
        typeof obj.id === 'string' && obj.id.trim()
          ? obj.id.trim().slice(0, 64)
          : `act-${Date.now()}-${i}`,
      type: actionType,
      titleAr: typeof obj.titleAr === 'string' ? obj.titleAr.slice(0, 140) : actionType,
      titleEn: typeof obj.titleEn === 'string' ? obj.titleEn.slice(0, 140) : actionType,
      summaryAr: typeof obj.summaryAr === 'string' ? obj.summaryAr.slice(0, 320) : '',
      summaryEn: typeof obj.summaryEn === 'string' ? obj.summaryEn.slice(0, 320) : '',
      payload: parsedPayload,
    });
  }
  return result;
};

const extractChatEnvelope = (rawText: string) => {
  const trimmed = (rawText || '').trim();
  if (!trimmed) {
    return { reply: '', actions: [] as ReturnType<typeof sanitizeAiActions> };
  }
  const stripped = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  if (stripped.startsWith('{') && stripped.endsWith('}')) {
    try {
      const parsed = JSON.parse(stripped) as Record<string, unknown>;
      if (typeof parsed.reply === 'string' || Array.isArray(parsed.actions)) {
        return {
          reply: typeof parsed.reply === 'string' ? parsed.reply : trimmed,
          actions: sanitizeAiActions(parsed.actions),
        };
      }
    } catch {
      // Fallback cleanly to plain markdown reply
    }
  }
  return { reply: trimmed, actions: [] as ReturnType<typeof sanitizeAiActions> };
};

export function registerAiRoutes(app: express.Express) {
  app.get('/api/ai/providers/status', (_req, res) => {
    const providers = (Object.keys(AI_PROVIDER_SPECS) as AiProviderId[]).reduce(
      (acc, pid) => {
        const eff = getEffectiveProviderConfig(pid);
        acc[pid] = {
          id: pid,
          name: AI_PROVIDER_SPECS[pid].name,
          vendor: AI_PROVIDER_SPECS[pid].vendor,
          connected: eff.connected,
          source: eff.source,
          model: eff.model,
          models: AI_PROVIDER_SPECS[pid].models,
          baseUrl: pid === 'custom' ? eff.baseUrl : undefined,
          maskedHint: eff.maskedHint,
          hasEnvSecret: Boolean(getEnvSecretForProvider(pid)),
        };
        return acc;
      },
      {} as Record<string, unknown>
    );
    res.json({ ok: true, providers });
  });

  app.post('/api/ai/providers/connect', async (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const provider = body.provider;
    if (!isValidAiProvider(provider)) {
      return res.status(400).json({ ok: false, error: 'Unsupported AI provider.' });
    }

    const spec = AI_PROVIDER_SPECS[provider];
    const requestedModel =
      typeof body.model === 'string' && body.model.trim() ? body.model.trim() : spec.defaultModel;

    if (provider === 'gemini') {
      const geminiModel = spec.models.includes(requestedModel) ? requestedModel : spec.defaultModel;
      const ai = createGeminiAiClient();
      if (!ai) {
        return res.status(400).json({
          ok: false,
          errorCode: 'MISSING_GEMINI_KEY',
          error: 'GEMINI_API_KEY is not configured in Settings > Secrets.',
        });
      }
      try {
        const modelsToTry =
          geminiModel === 'gemini-4-hydrogen'
            ? ['gemini-4-hydrogen', 'gemini-3.5-flash-lite']
            : [geminiModel];
        let verifiedModel = geminiModel;
        let lastErr: unknown = null;

        for (const candidateModel of modelsToTry) {
          try {
            await Promise.race([
              ai.models.generateContent({
                model: candidateModel,
                contents: 'Reply with OK',
                config:
                  candidateModel === 'gemini-4-hydrogen'
                    ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
                    : undefined,
              }),
              new Promise((_, reject) =>
                setTimeout(() => reject(new Error('GEMINI_CONNECT_TIMEOUT')), 15000)
              ),
            ]);
            verifiedModel = candidateModel;
            lastErr = null;
            break;
          } catch (attemptErr) {
            lastErr = attemptErr;
          }
        }

        if (lastErr) throw lastErr;

        aiSessionCredentials.set('gemini', {
          apiKey: '',
          model: verifiedModel,
          updatedAt: new Date().toISOString(),
        });
        return res.json({
          ok: true,
          provider: 'gemini',
          connected: true,
          source: 'env',
          model: verifiedModel,
          maskedHint: 'Server Environment',
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        return res.status(502).json({
          ok: false,
          error: formatUpstreamAiError(502, msg, 'gemini'),
        });
      }
    }

    const suppliedKey = typeof body.apiKey === 'string' ? body.apiKey.trim() : '';
    const existingSession = aiSessionCredentials.get(provider);
    const effectiveKey = suppliedKey || existingSession?.apiKey || getEnvSecretForProvider(provider);
    const authScheme =
      body.authScheme === 'x-api-key' || body.authScheme === 'none'
        ? body.authScheme
        : existingSession?.authScheme || 'bearer';
    const headerName =
      typeof body.headerName === 'string' && body.headerName.trim()
        ? body.headerName.trim()
        : existingSession?.headerName;

    let targetBaseUrl = spec.defaultBaseUrl;
    if (provider === 'custom') {
      const rawBase =
        typeof body.baseUrl === 'string' && body.baseUrl.trim()
          ? body.baseUrl.trim()
          : existingSession?.baseUrl || (process.env.AI_CUSTOM_BASE_URL || '').trim();
      if (!rawBase) {
        return res.status(400).json({ ok: false, error: 'Custom provider Base URL is required.' });
      }
      const normalized = normalizeBaseUrl(rawBase, rawBase);
      if (!normalized.ok) {
        return res.status(400).json({ ok: false, error: normalized.error });
      }
      targetBaseUrl = normalized.url;
      if (!requestedModel) {
        return res.status(400).json({ ok: false, error: 'Model ID is required for custom provider.' });
      }
    }

    if (!effectiveKey && authScheme !== 'none') {
      return res.status(400).json({
        ok: false,
        error: `Credential is required to connect ${spec.name}.`,
      });
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    try {
      if (provider === 'claude') {
        const resp = await fetch(`${targetBaseUrl}/messages`, {
          method: 'POST',
          signal: controller.signal,
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': effectiveKey,
            'anthropic-version': '2023-06-01',
          },
          body: JSON.stringify({
            model: requestedModel,
            max_tokens: 12,
            messages: [{ role: 'user', content: 'Reply OK' }],
          }),
        });
        if (!resp.ok) {
          const errText = await resp.text();
          return res.status(resp.status).json({
            ok: false,
            error: formatUpstreamAiError(resp.status, errText, 'claude'),
          });
        }
      } else {
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
        };
        if (effectiveKey && authScheme !== 'none') {
          if (authScheme === 'x-api-key') {
            headers[headerName || 'X-API-Key'] = effectiveKey;
          } else {
            headers[headerName || 'Authorization'] = `Bearer ${effectiveKey}`;
          }
        }
        if (provider === 'openrouter') {
          headers['HTTP-Referer'] = process.env.APP_URL || 'https://erp-click.app';
          headers['X-Title'] = 'ERP Click AI';
        }
        const endpoint = /\/chat\/completions$/i.test(targetBaseUrl)
          ? targetBaseUrl
          : `${targetBaseUrl}/chat/completions`;
        const resp = await fetch(endpoint, {
          method: 'POST',
          signal: controller.signal,
          headers,
          body: JSON.stringify({
            model: requestedModel,
            max_tokens: 12,
            messages: [{ role: 'user', content: 'Reply OK' }],
          }),
        });
        if (!resp.ok) {
          const errText = await resp.text();
          return res.status(resp.status).json({
            ok: false,
            error: formatUpstreamAiError(resp.status, errText, provider),
          });
        }
      }

      aiSessionCredentials.set(provider, {
        apiKey: suppliedKey || existingSession?.apiKey || '',
        baseUrl: provider === 'custom' ? targetBaseUrl : undefined,
        model: requestedModel,
        headerName,
        authScheme,
        updatedAt: new Date().toISOString(),
      });

      const eff = getEffectiveProviderConfig(provider);
      return res.json({
        ok: true,
        provider,
        connected: true,
        source: eff.source,
        model: eff.model,
        maskedHint: eff.maskedHint,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Network error connecting to AI provider.';
      return res.status(502).json({ ok: false, error: msg });
    } finally {
      clearTimeout(timer);
    }
  });

  app.post('/api/ai/providers/disconnect', (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const provider = body.provider;
    if (!isValidAiProvider(provider)) {
      return res.status(400).json({ ok: false, error: 'Unsupported AI provider.' });
    }
    aiSessionCredentials.delete(provider);
    const eff = getEffectiveProviderConfig(provider);
    return res.json({
      ok: true,
      provider,
      connected: eff.connected,
      source: eff.source,
      maskedHint: eff.maskedHint,
    });
  });

  app.post('/api/ai/chat', async (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const provider = isValidAiProvider(body.provider) ? body.provider : 'gemini';
    const mode = body.mode === 'report' ? 'report' : 'chat';
    const language = body.language === 'en' ? 'en' : 'ar';
    const companyName =
      typeof body.companyName === 'string' && body.companyName.trim()
        ? body.companyName.trim()
        : 'Active Company';
    const currency =
      typeof body.currency === 'string' && body.currency.trim() ? body.currency.trim() : 'EGP';
    const requestedModel = typeof body.model === 'string' ? body.model.trim() : '';

    const rawMessages = Array.isArray(body.messages) ? body.messages : [];
    const messages = rawMessages
      .filter(
        (m): m is { role: 'user' | 'assistant'; content: string } =>
          Boolean(m && typeof m === 'object' && typeof (m as Record<string, unknown>).content === 'string')
      )
      .slice(-16)
      .map(m => ({
        role: (m.role === 'assistant' ? 'assistant' : 'user') as 'user' | 'assistant',
        content: m.content.trim(),
      }))
      .filter(m => m.content.length > 0);

    if (messages.length === 0) {
      return res.status(400).json({ ok: false, error: 'At least one message is required.' });
    }

    let erpContextText = '';
    if (typeof body.erpContextJson === 'string') {
      erpContextText = body.erpContextJson.slice(0, 180000);
    } else if (body.erpContextJson && typeof body.erpContextJson === 'object') {
      erpContextText = JSON.stringify(body.erpContextJson).slice(0, 180000);
    }

    const eff = getEffectiveProviderConfig(provider);
    const spec = AI_PROVIDER_SPECS[provider];
    const model = requestedModel || eff.model || spec.defaultModel;

    const actionContractsPrompt = [
      `When the user asks to PERFORM, CREATE, RECORD, ISSUE, RECEIVE, TRANSFER, RECONCILE, PAY, COLLECT, APPROVE, or SYNC an ERP operation, return structured action objects in the "actions" array alongside a clear executive explanation in "reply". When the user asks a pure question/analysis/report, return "actions": [].`,
      `Supported action "type" values and their payloadJson JSON shapes (use exact existing names/IDs/prices from LIVE ERP SNAPSHOT whenever matched):`,
      `- create_client: {"name","phone?","email?","companyName?","city?","address?","taxNumber?","clientType":"company"|"individual"}`,
      `- create_supplier: {"name","phone?","email?","companyName?","city?","category?","supplierType":"company"|"individual"}`,
      `- create_inventory_item: {"name","sku?","type":"product"|"raw_material"|"service","category?","unit?","salePrice":number,"costPrice":number,"stockQuantity":number,"minStockAlert?":number,"warehouseName?"}`,
      `- create_sales_invoice: {"docType":"invoice"|"quote"|"sales_order","clientId?","clientName","issueDate?","dueDate?","warehouseName?","status":"sent"|"draft","amountPaid?":number,"applyTax?":boolean,"notes?","items":[{"itemId?","itemName","sku?","quantity":number,"unitPrice":number,"discountPercent?":number,"taxPercent?":number}]}`,
      `- convert_quote_to_invoice: {"quoteId?","quoteNumber?","targetDocType":"invoice"|"sales_order"}`,
      `- create_purchase_invoice: {"docType":"purchase_invoice"|"purchase_order","supplierId?","supplierName","billDate?","dueDate?","warehouseName?","status":"submitted"|"draft","applyTax?":boolean,"notes?","items":[{"itemId?","itemName","sku?","quantity":number,"unitPrice":number,"discountPercent?":number}]}`,
      `- create_payment_entry: {"paymentType":"receive"|"pay","partyType":"client"|"supplier"|"employee"|"other","partyId?","partyName","amount":number,"date?","modeOfPayment?","linkedInvoiceNumber?","remarks?"}`,
      `- create_expense: {"title","category?","amount":number,"date?","paymentMethod?","payee?","notes?","taxDeductible?":boolean}`,
      `- create_journal_entry: {"date?","remarks","reference?","status":"submitted"|"draft","lines":[{"accountCode?","accountName","debit":number,"credit":number,"notes?"}]}`,
      `- create_stock_entry: {"entryType":"receipt"|"issue"|"transfer","date?","warehouseName?","sourceWarehouseName?","targetWarehouseName?","notes?","items":[{"itemId?","itemName","sku?","quantity":number,"unitCost?":number}]}`,
      `- create_stock_reconciliation: {"purpose":"stock_reconciliation"|"opening_stock","postingDate?","warehouseName?","status":"submitted"|"draft","remarks?","items":[{"itemId?","itemName","sku?","warehouseName?","countedQty":number,"valuationRate?":number}]}`,
      `- create_attendance_record: {"employeeId?","employeeName","date?","status":"present"|"absent"|"half_day"|"leave"|"remote","checkIn?","checkOut?","notes?"}`,
      `- create_leave_request: {"employeeId?","employeeName","leaveType":"annual"|"sick"|"casual"|"unpaid","fromDate","toDate","days?":number,"reason"}`,
      `- approve_or_reject_leave: {"leaveId?","employeeName","decision":"approved"|"rejected"}`,
      `- create_expense_claim: {"employeeId?","employeeName","category?","description","amount":number,"date?","reimburseViaPayroll?":boolean}`,
      `- create_penalty_reward: {"employeeId?","employeeName","recordType":"penalty"|"bonus","category?","amount":number,"daysCount?":number,"calculationMode?":"fixed"|"days","reason","date?"}`,
      `- sync_biometric_attendance: {"deviceName?","fromDate?","toDate?"}`,
      `- create_project: {"title","clientName?","budget":number,"startDate?","deadline?","status?","description?"}`,
      `- create_project_task: {"title","projectName?","employeeName?","priority":"low"|"medium"|"high","dueDate?","description?"}`,
      `- create_crm_lead: {"leadName","companyName?","phone?","email?","source?","estimatedValue?":number,"notes?"}`,
      `- create_maintenance_issue: {"subject","assetName","customerName?","priority":"low"|"medium"|"high"|"critical","warrantyStatus?":"under_warranty"|"out_of_warranty","notes?"}`,
      `- create_patient: {"patientName","mobile","sex":"ذكر"|"أنثى","locality?","fullAddress?","staffCategory?","notes?"}`,
      `- create_reception_booking: {"patientId?","patientName","patientMobile?","practitionerName","serviceName","bookingDate?","bookingTime?","paidAmount?":number,"modeOfPayment?","notes?"}`,
      `- navigate_module: {"targetTab":"dashboard"|"accounting"|"selling"|"pos"|"buying"|"stock"|"manufacturing"|"crm"|"maintenance"|"projects"|"hr"|"payroll"|"healthcare"|"wa_pilot"|"users"|"build"|"settings"}`,
      `Important execution rules:`,
      `- If the user asks to issue an invoice/quote/purchase/payment/booking for a NEW client/supplier/patient that does NOT exist in the snapshot yet, FIRST add a "create_client" / "create_supplier" / "create_patient" action (or pass their name directly if simple) BEFORE the transaction action, and make sure items/amounts are consistent.`,
      `- If critical mandatory info is completely missing (e.g., no item or amount at all), explain politely in "reply" what details are needed and leave "actions": []. Do NOT invent fake customer/item prices unless using catalog prices from the snapshot or explicit numbers provided by the user.`,
      `- For journal entries, ensure total debit equals total credit strictly.`,
      `- In "reply", summarize the proposed operation clearly in Markdown and inform the user they can click "تأكيد وتنفيذ" (or execute directly if auto-mode is active).`,
    ].join('\n');

    const systemInstruction = [
      `You are the embedded Executive ERP AI Assistant for "${companyName}" (Currency: ${currency}).`,
      `You have full visibility across ALL ERP modules in the live snapshot: sales invoices, quotes, sales orders, POS, purchase orders/bills, clients, suppliers, chart of accounts, journal entries, payment vouchers, expenses, fixed assets, cost centers, inventory items, warehouses, stock entries & reconciliations, HR employees, attendance, biometric devices, leave requests, expense claims, penalties/rewards, payroll, projects, contracts, manufacturing, CRM leads/opportunities, maintenance tickets, and healthcare bookings/patients/doctors.`,
      `Strict factual & operational rules:`,
      `1. Base EVERY number, count, balance, document code, price, and record detail strictly on the provided LIVE ERP JSON snapshot or explicit numbers provided by the user. Never fabricate records.`,
      `2. Reply in ${language === 'ar' ? 'clear, natural, executive Arabic (matching Arabic ERP terms while preserving exact codes/numbers)' : 'clear, concise executive English'}.`,
      mode === 'report'
        ? `3. Return ONLY valid JSON matching the requested analytical report schema with accurate KPIs, structured comparison table, actionable insights, and concrete recommendations.`
        : `3. Format "reply" cleanly with Markdown headings, bullet points, or tables.\n4. Return ONLY valid JSON object {"reply": string, "actions": [...]}.\n${actionContractsPrompt}`,
    ].join('\n');

    const latestUserContent = messages[messages.length - 1].content;
    const contextEnvelope = erpContextText
      ? `[LIVE ERP SYSTEM DATA SNAPSHOT]\n${erpContextText}\n\n[USER REQUEST]\n${latestUserContent}`
      : latestUserContent;

    if (provider === 'gemini') {
      const ai = createGeminiAiClient();
      if (!ai) {
        return res.status(400).json({
          ok: false,
          errorCode: 'MISSING_GEMINI_KEY',
          error: 'GEMINI_API_KEY is not configured. Please add it in Settings > Secrets.',
        });
      }

      const validGeminiModel = spec.models.includes(model) ? model : spec.defaultModel;
      const geminiContents = [
        ...messages.slice(0, -1).map(m => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: m.content }],
        })),
        {
          role: 'user',
          parts: [{ text: contextEnvelope }],
        },
      ];

      const isTransientGeminiFailure = (err: unknown): boolean => {
        const status = Number((err as { status?: unknown })?.status || 0);
        const msg = err instanceof Error ? err.message : String(err);
        return (
          status === 503 ||
          status === 502 ||
          status === 504 ||
          /503|UNAVAILABLE|high demand|GEMINI_TIMEOUT|ECONNRESET|ETIMEDOUT|fetch failed/i.test(msg)
        );
      };

      const callGeminiModelWithTimeout = async (targetModel: string) => {
        const config: Record<string, unknown> = {
          systemInstruction,
        };
        if (targetModel === 'gemini-4-hydrogen') {
          config.thinkingConfig = {
            thinkingLevel: ThinkingLevel.LOW,
          };
        }
        if (mode === 'report') {
          config.responseMimeType = 'application/json';
          config.responseSchema = {
            type: Type.OBJECT,
            required: [
              'title',
              'executiveSummary',
              'kpis',
              'tableHeaders',
              'tableRows',
              'insights',
              'recommendations',
            ],
            properties: {
              title: { type: Type.STRING },
              executiveSummary: { type: Type.STRING },
              kpis: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  required: ['label', 'value'],
                  properties: {
                    label: { type: Type.STRING },
                    value: { type: Type.STRING },
                    note: { type: Type.STRING },
                  },
                },
              },
              tableHeaders: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              tableRows: {
                type: Type.ARRAY,
                items: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
              },
              insights: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              recommendations: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
          };
        } else {
          config.responseMimeType = 'application/json';
          config.responseSchema = {
            type: Type.OBJECT,
            required: ['reply', 'actions'],
            properties: {
              reply: { type: Type.STRING },
              actions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  required: ['id', 'type', 'titleAr', 'titleEn', 'summaryAr', 'summaryEn', 'payloadJson'],
                  properties: {
                    id: { type: Type.STRING },
                    type: { type: Type.STRING },
                    titleAr: { type: Type.STRING },
                    titleEn: { type: Type.STRING },
                    summaryAr: { type: Type.STRING },
                    summaryEn: { type: Type.STRING },
                    payloadJson: { type: Type.STRING },
                  },
                },
              },
            },
          };
        }

        const timeoutMs = targetModel === 'gemini-4-hydrogen' ? 30000 : 35000;
        let timeoutHandle: ReturnType<typeof setTimeout> | undefined;
        try {
          return await Promise.race([
            ai.models.generateContent({
              model: targetModel,
              contents: geminiContents,
              config,
            }),
            new Promise<never>((_, reject) => {
              timeoutHandle = setTimeout(() => reject(new Error('GEMINI_TIMEOUT')), timeoutMs);
            }),
          ]);
        } finally {
          if (timeoutHandle) clearTimeout(timeoutHandle);
        }
      };

      try {
        const candidateModels =
          validGeminiModel === 'gemini-4-hydrogen'
            ? ['gemini-4-hydrogen', 'gemini-3.5-flash-lite']
            : ['gemini-3.5-flash-lite'];

        let finalModelUsed = validGeminiModel;
        let responseText = '';
        let lastErr: unknown = null;

        for (let i = 0; i < candidateModels.length; i++) {
          const candidateModel = candidateModels[i];
          try {
            const response = await callGeminiModelWithTimeout(candidateModel);
            finalModelUsed = candidateModel;
            responseText = (response.text || '').trim();
            lastErr = null;
            break;
          } catch (attemptErr) {
            lastErr = attemptErr;
            if (isTransientGeminiFailure(attemptErr) && i < candidateModels.length - 1) {
              await new Promise(r => setTimeout(r, 350));
              continue;
            }
            if (candidateModel === 'gemini-3.5-flash-lite' && isTransientGeminiFailure(attemptErr)) {
              await new Promise(r => setTimeout(r, 800));
              try {
                const retryResp = await callGeminiModelWithTimeout(candidateModel);
                finalModelUsed = candidateModel;
                responseText = (retryResp.text || '').trim();
                lastErr = null;
                break;
              } catch (retryErr) {
                lastErr = retryErr;
              }
            }
            break;
          }
        }

        if (lastErr) {
          throw lastErr;
        }

        if (mode === 'report') {
          const rawText = responseText || '{}';
          let structuredReport: unknown = null;
          try {
            structuredReport = JSON.parse(rawText);
          } catch {
            structuredReport = null;
          }
          return res.json({
            ok: true,
            provider,
            model: finalModelUsed,
            reply: rawText,
            report: structuredReport,
          });
        }

        const envelope = extractChatEnvelope(responseText);
        return res.json({
          ok: true,
          provider,
          model: finalModelUsed,
          reply: envelope.reply,
          actions: envelope.actions,
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        const status = Number((err as { status?: unknown })?.status || 502);
        const httpCode = status >= 400 && status < 600 ? status : 502;
        return res.status(httpCode).json({
          ok: false,
          error: formatUpstreamAiError(httpCode, msg, 'gemini'),
        });
      }
    }

    if (!eff.connected) {
      return res.status(400).json({
        ok: false,
        errorCode: 'PROVIDER_NOT_CONNECTED',
        error: `${spec.name} is not connected. Please connect it in Providers settings.`,
      });
    }

    const modeJsonInstruction =
      mode === 'report'
        ? '\nRespond with a valid JSON object containing keys: title (string), executiveSummary (string), kpis (array of {label, value, note}), tableHeaders (string[]), tableRows (string[][]), insights (string[]), recommendations (string[]).'
        : '\nRespond with a valid JSON object: {"reply": "<markdown explanation>", "actions": [{"id": "act-1", "type": "<action_type>", "titleAr": "...", "titleEn": "...", "summaryAr": "...", "summaryEn": "...", "payload": {...}}]}. Use empty "actions": [] when only answering a question.';

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 60000);
    try {
      let replyText = '';

      if (provider === 'claude') {
        const resp = await fetch(`${eff.baseUrl}/messages`, {
          method: 'POST',
          signal: controller.signal,
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': eff.apiKey,
            'anthropic-version': '2023-06-01',
          },
          body: JSON.stringify({
            model,
            max_tokens: 4096,
            system: `${systemInstruction}${modeJsonInstruction}`,
            messages: [
              ...messages.slice(0, -1).map(m => ({ role: m.role, content: m.content })),
              { role: 'user', content: contextEnvelope },
            ],
          }),
        });
        const text = await resp.text();
        if (!resp.ok) {
          return res.status(resp.status).json({
            ok: false,
            error: formatUpstreamAiError(resp.status, text, 'claude'),
          });
        }
        const parsed = JSON.parse(text) as { content?: Array<{ type?: string; text?: string }> };
        replyText = (parsed.content || [])
          .filter(c => c.type === 'text' && typeof c.text === 'string')
          .map(c => c.text)
          .join('\n')
          .trim();
      } else {
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
        };
        if (eff.apiKey && eff.authScheme !== 'none') {
          if (eff.authScheme === 'x-api-key') {
            headers[eff.headerName || 'X-API-Key'] = eff.apiKey;
          } else {
            headers[eff.headerName || 'Authorization'] = `Bearer ${eff.apiKey}`;
          }
        }
        if (provider === 'openrouter') {
          headers['HTTP-Referer'] = process.env.APP_URL || 'https://erp-click.app';
          headers['X-Title'] = 'ERP Click AI';
        }
        const endpoint = /\/chat\/completions$/i.test(eff.baseUrl)
          ? eff.baseUrl
          : `${eff.baseUrl}/chat/completions`;

        const payload: Record<string, unknown> = {
          model,
          messages: [
            { role: 'system', content: `${systemInstruction}${modeJsonInstruction}` },
            ...messages.slice(0, -1).map(m => ({ role: m.role, content: m.content })),
            { role: 'user', content: contextEnvelope },
          ],
        };
        if (provider === 'openai' || provider === 'groq' || provider === 'deepseek') {
          payload.response_format = { type: 'json_object' };
        }

        const resp = await fetch(endpoint, {
          method: 'POST',
          signal: controller.signal,
          headers,
          body: JSON.stringify(payload),
        });
        const text = await resp.text();
        if (!resp.ok) {
          return res.status(resp.status).json({
            ok: false,
            error: formatUpstreamAiError(resp.status, text, provider),
          });
        }
        const parsed = JSON.parse(text) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        replyText = (parsed.choices?.[0]?.message?.content || '').trim();
      }

      if (mode === 'report') {
        let structuredReport: unknown = null;
        if (replyText) {
          const stripped = replyText
            .replace(/^```(?:json)?\s*/i, '')
            .replace(/\s*```$/i, '')
            .trim();
          try {
            structuredReport = JSON.parse(stripped);
          } catch {
            structuredReport = null;
          }
        }
        return res.json({
          ok: true,
          provider,
          model,
          reply: replyText,
          report: structuredReport,
        });
      }

      const envelope = extractChatEnvelope(replyText);
      return res.json({
        ok: true,
        provider,
        model,
        reply: envelope.reply,
        actions: envelope.actions,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Network error calling AI provider.';
      return res.status(502).json({ ok: false, error: msg });
    } finally {
      clearTimeout(timer);
    }
  });
}
