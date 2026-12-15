import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useErp } from '../../context/ErpContext';
import { exportToExcel, triggerPdfExport } from '../../utils/exportUtils';
import {
  AI_PROVIDER_CATALOG,
  AiChatMessage,
  AiChatThread,
  AiProposedAction,
  AiProviderId,
  AiProviderStatus,
  AiStructuredReport
} from './aiTypes';
import { buildErpContextSnapshot, getErpCoverageMetrics } from './erpDataContext';
import { executeAiProposedAction, getActionMeta } from './aiActionExecutor';
import { AiConnectProvidersView } from './AiConnectProvidersView';
import { AiMarkdownRenderer } from './AiMarkdownRenderer';
import { AiProviderLogo } from './AiProviderBrandIcons';
import {
  ArrowUpRight,
  BarChart3,
  Bot,
  Check,
  CheckCircle2,
  Copy,
  FileSpreadsheet,
  FileText,
  Loader2,
  MessageSquarePlus,
  Play,
  Plug,
  Printer,
  Send,
  ShieldCheck,
  Trash2,
  AlertCircle,
  X
} from 'lucide-react';
import { NavTab } from '../../context/ErpContext';

const THREADS_STORAGE_KEY = 'erp_click_ai_threads_v1';
const REPORTS_STORAGE_KEY = 'erp_click_ai_reports_v1';
const ACTIVE_PROVIDER_KEY = 'erp_click_ai_active_provider_v1';

interface SavedProviderPref {
  provider: AiProviderId;
  model: string;
}

async function safeParseApiResponse(
  resp: Response,
  isAr: boolean
): Promise<Record<string, unknown>> {
  const rawText = await resp.text();
  if (!rawText) {
    return {
      ok: false,
      error: isAr
        ? `استجابة فارغة من السيرفر (HTTP ${resp.status})`
        : `Empty response from server (HTTP ${resp.status})`
    };
  }
  try {
    return JSON.parse(rawText) as Record<string, unknown>;
  } catch {
    const snippet = rawText.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 140);
    return {
      ok: false,
      error: isAr
        ? `تعذّر تحليل رد السيرفر (HTTP ${resp.status}): ${snippet || 'استجابة غير صالحة'}`
        : `Invalid server response (HTTP ${resp.status}): ${snippet || 'Non-JSON payload'}`
    };
  }
}

const QUICK_PROMPTS_AR: Array<{ title: string; prompt: string }> = [
  {
    title: 'إنشاء فاتورة أو عرض سعر',
    prompt:
      'أريد إصدار عرض سعر جديد لأحد العملاء الحاليين أو عميل جديد — اسألني أو اعرض لي العملاء والأصناف المتاحة لإعداده فوراً.'
  },
  {
    title: 'جرد وتسوية أو صرف مخزون',
    prompt:
      'اعرض لي كميات الأصناف الحالية والمستودعات المتاحة، وأخبرني بالصيغة المطلوبة لو أردت عمل جرد أو استلام أو صرف أو تحويل مخزني.'
  },
  {
    title: 'كل الريكويستات والطلبات المعلقة',
    prompt:
      'اعرض لي تقريراً تفصيلياً بكل الريكويستات والطلبات المعلقة حالياً في السيستم (طلبات الإجازات، مصروفات الموظفين، بلاغات الصيانة المفتوحة، عروض الأسعار وأوامر البيع والشراء، وحجوزات الاستقبال غير المسددة) مع الأرقام والتواريخ.'
  },
  {
    title: 'الفواتير غير المسددة والمتأخرة',
    prompt:
      'حلل جميع فواتير المبيعات والمشتريات غير المسددة أو المسددة جزئياً أو المتأخرة، ورتبها حسب أعلى قيمة متبقية مع ذكر اسم العميل أو المورد ورقم الفاتورة.'
  },
  {
    title: 'تحليل الربحية والمصروفات',
    prompt:
      'قدّم تحليلاً مالياً شاملاً للإيرادات، التحصيلات، المشتريات، المصروفات حسب التصنيف، وصافي الربح مع أبرز الملاحظات المالية.'
  },
  {
    title: 'أصناف المخزون الحرجة والنواقص',
    prompt:
      'ما هي الأصناف التي وصلت أو اقتربت من حد إعادة الطلب؟ اعرض جدولاً بالكميات المتاحة والحد الأدنى وقيمة التكلفة وسعر البيع.'
  }
];

const QUICK_PROMPTS_EN: Array<{ title: string; prompt: string }> = [
  {
    title: 'Create Quotation or Invoice',
    prompt:
      'Help me prepare a new sales quotation or invoice from current clients and inventory items.'
  },
  {
    title: 'Stock Count, Receipt or Issue',
    prompt:
      'Show current warehouse stock balances so I can execute a stock reconciliation, receipt, issue, or transfer.'
  },
  {
    title: 'All Pending Requests & Tickets',
    prompt:
      'List all pending requests and open items across the entire ERP (HR leave requests, expense claims, maintenance issues, open quotes/orders, and unpaid reception bookings) with IDs and dates.'
  },
  {
    title: 'Unpaid & Overdue Invoices',
    prompt:
      'Analyze all unpaid, partially paid, and overdue sales and purchase invoices ranked by outstanding amount with invoice numbers and party names.'
  },
  {
    title: 'Profitability & Expense Breakdown',
    prompt:
      'Provide a comprehensive financial breakdown of revenue, collections, purchases, expenses by category, and net profit with key financial takeaways.'
  },
  {
    title: 'Low Stock & Reorder Alerts',
    prompt:
      'Which inventory items are at or below their minimum stock threshold? Show a table with available stock, minimum alert, cost, and sale price.'
  }
];

const REPORT_TEMPLATES_AR: Array<{ id: string; title: string; prompt: string }> = [
  {
    id: 'exec_finance',
    title: 'تقرير الأداء المالي والمصروفات',
    prompt: 'أنشئ تقريراً تحليلياً شاملاً للأداء المالي للشركة يشمل الإيرادات والمصروفات حسب الفئة والتحصيل وصافي الربح ومؤشرات السيولة.'
  },
  {
    id: 'ar_ap_aging',
    title: 'تقرير الفواتير المستحقة والذمم',
    prompt: 'أنشئ جدولاً تحليلياً للفواتير غير المسددة والمتأخرة وأرصدة العملاء المستحقة مرتبة من الأعلى مديونية.'
  },
  {
    id: 'requests_audit',
    title: 'تقرير تدقيق الريكويستات والطلبات',
    prompt: 'أنشئ تقريراً موحداً بجميع الطلبات والريكويستات المفتوحة والمعلقة في السيستم (إجازات، مطالبات مصروفات، صيانة، عروض، وحجوزات غير مسددة).'
  },
  {
    id: 'healthcare_ops',
    title: 'تقرير العيادات والاستقبال والأطباء',
    prompt: 'أنشئ تقريراً تفصيلياً لإيرادات وحجوزات الاستقبال والعيادات والأطباء والخصومات والمبالغ المتبقية.'
  },
  {
    id: 'stock_risk',
    title: 'تقرير نواقص المخزون وقيمة البضاعة',
    prompt: 'أنشئ تقريراً بالأصناف الحرجة والمنخفضة المخزون وتقييم المخزون الحالي وتكلفة إعادة التزويد.'
  },
  {
    id: 'projects_status',
    title: 'تقرير المشاريع والعقود والمستخلصات',
    prompt: 'أنشئ تقريراً لحالة المشاريع والميزانيات والمصروف الفعلي ونسب الإنجاز والمستخلصات.'
  }
];

const REPORT_TEMPLATES_EN: Array<{ id: string; title: string; prompt: string }> = [
  {
    id: 'exec_finance',
    title: 'Financial Performance & Expenses',
    prompt: 'Generate an executive financial report covering revenue, collections, expenses by category, and net profitability.'
  },
  {
    id: 'ar_ap_aging',
    title: 'Receivables & Unpaid Invoices',
    prompt: 'Generate an analytical report of unpaid and overdue invoices and top customer balances ranked by outstanding due.'
  },
  {
    id: 'requests_audit',
    title: 'Pending Requests & Approvals Audit',
    prompt: 'Generate a consolidated report of all open and pending requests across HR leaves, expense claims, maintenance tickets, quotes, and unpaid reception bookings.'
  },
  {
    id: 'healthcare_ops',
    title: 'Healthcare Reception & Doctors',
    prompt: 'Generate an operational report for clinic reception bookings, doctor revenue, service units, and outstanding amounts.'
  },
  {
    id: 'stock_risk',
    title: 'Inventory Valuation & Reorder Risk',
    prompt: 'Generate a report on low-stock items, inventory valuation, and recommended replenishment priorities.'
  },
  {
    id: 'projects_status',
    title: 'Projects, Contracts & Certificates',
    prompt: 'Generate a portfolio report of projects, budgets vs spent, progress percentages, and certificates.'
  }
];

export const AiModule: React.FC = () => {
  const erp = useErp();
  const {
    aiSubTab,
    setAiSubTab,
    language,
    activeCompany,
    activeCompanyId,
    settings,
    currentUser,
    hasPermission
  } = erp;

  const isAr = language === 'ar';
  const canViewReports = hasPermission('ai', 'reports');
  const canManageProviders = hasPermission('ai', 'settings');

  // Active provider/model preference (non-secret)
  const [providerPref, setProviderPref] = useState<SavedProviderPref>(() => {
    try {
      const raw = localStorage.getItem(ACTIVE_PROVIDER_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<SavedProviderPref>;
        if (parsed.provider) {
          return {
            provider: parsed.provider,
            model: parsed.model || 'gemini-4-hydrogen'
          };
        }
      }
    } catch {
      // ignore storage error
    }
    return { provider: 'gemini', model: 'gemini-4-hydrogen' };
  });

  useEffect(() => {
    try {
      localStorage.setItem(ACTIVE_PROVIDER_KEY, JSON.stringify(providerPref));
    } catch {
      // ignore storage error
    }
  }, [providerPref]);

  const [statuses, setStatuses] = useState<Partial<Record<AiProviderId, AiProviderStatus>>>({});
  const [statusesLoaded, setStatusesLoaded] = useState(false);

  const fetchProviderStatuses = useCallback(async () => {
    try {
      const resp = await fetch('/api/ai/providers/status');
      const data = await resp.json();
      if (resp.ok && data.ok && data.providers) {
        setStatuses(data.providers);
      }
    } catch {
      // ignore transient network check
    } finally {
      setStatusesLoaded(true);
    }
  }, []);

  useEffect(() => {
    fetchProviderStatuses();
  }, [fetchProviderStatuses]);

  // Keep selected provider aligned with an active connected one if default isn't connected
  useEffect(() => {
    if (!statusesLoaded) return;
    const currentStatus = statuses[providerPref.provider];
    if (currentStatus?.connected) return;
    const firstConnected = (Object.values(statuses) as Array<AiProviderStatus | undefined>).find(
      s => s && s.connected
    );
    if (firstConnected) {
      setProviderPref({
        provider: firstConnected.id,
        model: firstConnected.model || 'gemini-4-hydrogen'
      });
    }
  }, [statusesLoaded, statuses, providerPref.provider]);

  const anyProviderConnected = useMemo(
    () => Object.values(statuses).some(s => Boolean(s?.connected)),
    [statuses]
  );

  // Threads state persisted per company
  const [allThreads, setAllThreads] = useState<AiChatThread[]>(() => {
    try {
      const raw = localStorage.getItem(THREADS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore storage error
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem(THREADS_STORAGE_KEY, JSON.stringify(allThreads.slice(0, 40)));
    } catch {
      // ignore storage error
    }
  }, [allThreads]);

  const companyThreads = useMemo(
    () => allThreads.filter(t => t.companyId === activeCompanyId),
    [allThreads, activeCompanyId]
  );

  const [activeThreadId, setActiveThreadId] = useState<string>('');
  const [promptInput, setPromptInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [executingActionIds, setExecutingActionIds] = useState<Record<string, boolean>>({});
  const chatBottomRef = useRef<HTMLDivElement>(null);

  const activeThread = useMemo(
    () => companyThreads.find(t => t.id === activeThreadId) || null,
    [companyThreads, activeThreadId]
  );

  useEffect(() => {
    if (!activeThreadId && companyThreads.length > 0) {
      setActiveThreadId(companyThreads[0].id);
    } else if (activeThreadId && !companyThreads.some(t => t.id === activeThreadId)) {
      setActiveThreadId(companyThreads[0]?.id || '');
    }
  }, [companyThreads, activeThreadId]);

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeThread?.messages.length, isSending]);

  // Saved Reports persisted per company
  const [allReports, setAllReports] = useState<AiStructuredReport[]>(() => {
    try {
      const raw = localStorage.getItem(REPORTS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore storage error
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem(REPORTS_STORAGE_KEY, JSON.stringify(allReports.slice(0, 30)));
    } catch {
      // ignore storage error
    }
  }, [allReports]);

  const companyReports = useMemo(
    () => allReports.filter(r => r.companyId === activeCompanyId),
    [allReports, activeCompanyId]
  );

  const [selectedReportId, setSelectedReportId] = useState<string>('');
  const [reportPrompt, setReportPrompt] = useState('');
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);

  const activeReport = useMemo(
    () => companyReports.find(r => r.id === selectedReportId) || companyReports[0] || null,
    [companyReports, selectedReportId]
  );

  const coverage = useMemo(() => getErpCoverageMetrics(erp), [erp]);

  const activeProviderMeta = useMemo(
    () => AI_PROVIDER_CATALOG.find(p => p.id === providerPref.provider) || AI_PROVIDER_CATALOG[2],
    [providerPref.provider]
  );
  const activeProviderConnected = Boolean(statuses[providerPref.provider]?.connected);

  const startNewThread = () => {
    const newId = `ai-th-${Date.now()}`;
    const thread: AiChatThread = {
      id: newId,
      companyId: activeCompanyId,
      title: isAr ? 'محادثة جديدة' : 'New Conversation',
      scope: 'all',
      messages: [],
      updatedAt: new Date().toISOString()
    };
    setAllThreads(prev => [thread, ...prev]);
    setActiveThreadId(newId);
  };

  const deleteThread = (threadId: string) => {
    setAllThreads(prev => prev.filter(t => t.id !== threadId));
    if (activeThreadId === threadId) {
      setActiveThreadId('');
    }
  };

  const patchActionState = useCallback(
    (threadId: string, msgId: string, actionId: string, patch: Partial<AiProposedAction>) => {
      setAllThreads(prev =>
        prev.map(th =>
          th.id === threadId
            ? {
                ...th,
                messages: th.messages.map(m =>
                  m.id === msgId && Array.isArray(m.actions)
                    ? {
                        ...m,
                        actions: m.actions.map(act =>
                          act.id === actionId ? { ...act, ...patch } : act
                        )
                      }
                    : m
                ),
                updatedAt: new Date().toISOString()
              }
            : th
        )
      );
    },
    []
  );

  const executeSingleAction = useCallback(
    async (threadId: string, msgId: string, action: AiProposedAction) => {
      if (action.status === 'executed' || executingActionIds[action.id]) return;
      setExecutingActionIds(prev => ({ ...prev, [action.id]: true }));
      patchActionState(threadId, msgId, action.id, { status: 'executing' });
      try {
        const res = await executeAiProposedAction(action, erp, isAr);
        patchActionState(threadId, msgId, action.id, {
          status: res.ok ? 'executed' : 'failed',
          resultMessage: res.message,
          createdRef: res.createdRef,
          targetModule: res.targetModule,
          executedAt: new Date().toISOString()
        });
      } finally {
        setExecutingActionIds(prev => {
          const next = { ...prev };
          delete next[action.id];
          return next;
        });
      }
    },
    [erp, executingActionIds, isAr, patchActionState]
  );

  const executeAllMessageActions = useCallback(
    async (threadId: string, msgId: string, actions: AiProposedAction[]) => {
      const pending = actions.filter(a => a.status !== 'executed' && a.status !== 'rejected');
      for (const act of pending) {
        await executeSingleAction(threadId, msgId, act);
      }
    },
    [executeSingleAction]
  );

  const dismissSingleAction = useCallback(
    (threadId: string, msgId: string, actionId: string) => {
      patchActionState(threadId, msgId, actionId, {
        status: 'rejected',
        resultMessage: isAr ? 'تم تجاهل الإجراء بناءً على طلبك.' : 'Action dismissed.'
      });
    },
    [isAr, patchActionState]
  );

  const handleSendMessage = async (customText?: string) => {
    const text = (customText ?? promptInput).trim();
    if (!text || isSending) return;

    let targetThreadId = activeThread?.id;
    if (!targetThreadId) {
      targetThreadId = `ai-th-${Date.now()}`;
      const created: AiChatThread = {
        id: targetThreadId,
        companyId: activeCompanyId,
        title: text.slice(0, 48),
        scope: 'all',
        messages: [],
        updatedAt: new Date().toISOString()
      };
      setAllThreads(prev => [created, ...prev]);
      setActiveThreadId(targetThreadId);
    }

    const userMsg: AiChatMessage = {
      id: `msg-${Date.now()}-u`,
      role: 'user',
      content: text,
      timestamp: new Date().toISOString()
    };

    const existingMsgs = activeThread?.id === targetThreadId ? activeThread.messages : [];
    const nextHistory = [...existingMsgs, userMsg];

    setAllThreads(prev =>
      prev.map(t =>
        t.id === targetThreadId
          ? {
              ...t,
              title: t.messages.length === 0 ? text.slice(0, 48) : t.title,
              scope: 'all',
              messages: nextHistory,
              updatedAt: new Date().toISOString()
            }
          : t
      )
    );

    if (!customText) setPromptInput('');
    setIsSending(true);

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 70000);

    try {
      const erpContextJson = buildErpContextSnapshot(erp, {
        scope: 'all',
        query: text
      });

      const resp = await fetch('/api/ai/chat', {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: providerPref.provider,
          model: providerPref.model,
          mode: 'chat',
          language,
          companyName: isAr ? settings.name : settings.nameEn || settings.name,
          currency: settings.currency,
          erpContextJson,
          messages: nextHistory
            .filter(m => !m.isError)
            .map(m => ({ role: m.role, content: m.content }))
        })
      });

      const data = await safeParseApiResponse(resp, isAr);
      const isOk = Boolean(resp.ok && data.ok);
      const parsedActions: AiProposedAction[] =
        isOk && Array.isArray(data.actions)
          ? (data.actions as AiProposedAction[]).map((a, idx) => ({
              ...a,
              id: a.id || `act-${Date.now()}-${idx}`,
              status: 'pending'
            }))
          : [];

      const assistantMsgId = `msg-${Date.now()}-a`;
      const assistantMsg: AiChatMessage = {
        id: assistantMsgId,
        role: 'assistant',
        content: isOk
          ? (typeof data.reply === 'string' && data.reply) ||
            (isAr ? 'لم يتم إرجاع نص من المزود.' : 'No response returned.')
          : (typeof data.error === 'string' && data.error) ||
            (isAr ? 'تعذر إتمام الطلب من المزود.' : 'AI request failed.'),
        timestamp: new Date().toISOString(),
        provider: (data.provider as AiProviderId) || providerPref.provider,
        model: (typeof data.model === 'string' && data.model) || providerPref.model,
        isError: !isOk,
        actions: parsedActions.length > 0 ? parsedActions : undefined
      };

      setAllThreads(prev =>
        prev.map(t =>
          t.id === targetThreadId
            ? {
                ...t,
                messages: [...nextHistory, assistantMsg],
                updatedAt: new Date().toISOString()
              }
            : t
        )
      );
    } catch (err) {
      const isAbort = err instanceof DOMException && err.name === 'AbortError';
      const detail = err instanceof Error ? err.message : '';
      const errorMsg: AiChatMessage = {
        id: `msg-${Date.now()}-err`,
        role: 'assistant',
        content: isAbort
          ? isAr
            ? 'انتهت مهلة انتظار استجابة الذكاء الاصطناعي. يمكنك المحاولة مرة أخرى أو اختيار نموذج gemini-3.5-flash-lite لاستجابة أسرع.'
            : 'AI request timed out. Please retry or switch to gemini-3.5-flash-lite for faster replies.'
          : isAr
          ? `حدث خطأ في الاتصال بخادم النظام أثناء استدعاء الذكاء الاصطناعي.${detail ? ` (${detail})` : ''}`
          : `Network error reaching the AI backend endpoint.${detail ? ` (${detail})` : ''}`,
        timestamp: new Date().toISOString(),
        isError: true
      };
      setAllThreads(prev =>
        prev.map(t =>
          t.id === targetThreadId
            ? { ...t, messages: [...nextHistory, errorMsg], updatedAt: new Date().toISOString() }
            : t
        )
      );
    } finally {
      window.clearTimeout(timeoutId);
      setIsSending(false);
    }
  };

  const handleGenerateReport = async (customPromptText?: string) => {
    const text = (customPromptText ?? reportPrompt).trim();
    if (!text || isGeneratingReport) return;

    if (customPromptText) setReportPrompt(customPromptText);

    setIsGeneratingReport(true);
    setReportError(null);

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 75000);

    try {
      const erpContextJson = buildErpContextSnapshot(erp, {
        scope: 'all',
        query: text
      });

      const resp = await fetch('/api/ai/chat', {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: providerPref.provider,
          model: providerPref.model,
          mode: 'report',
          language,
          companyName: isAr ? settings.name : settings.nameEn || settings.name,
          currency: settings.currency,
          erpContextJson,
          messages: [{ role: 'user', content: text }]
        })
      });

      const data = await safeParseApiResponse(resp, isAr);
      if (!resp.ok || !data.ok) {
        setReportError(
          (typeof data.error === 'string' && data.error) ||
            (isAr ? 'تعذر إنشاء التقرير الذكي.' : 'Failed to generate AI report.')
        );
        return;
      }

      const r = data.report as Record<string, unknown> | null;
      const newReport: AiStructuredReport = {
        id: `ai-rep-${Date.now()}`,
        companyId: activeCompanyId,
        title:
          r && typeof r.title === 'string' && r.title.trim()
            ? r.title.trim()
            : text.slice(0, 60),
        executiveSummary:
          r && typeof r.executiveSummary === 'string'
            ? r.executiveSummary
            : typeof data.reply === 'string'
            ? data.reply
            : '',
        kpis:
          r && Array.isArray(r.kpis)
            ? r.kpis
                .filter((k): k is { label: string; value: string; note?: string } => Boolean(k && typeof k === 'object'))
                .map(k => ({
                  label: String(k.label || ''),
                  value: String(k.value || ''),
                  note: k.note ? String(k.note) : undefined
                }))
            : [],
        tableHeaders:
          r && Array.isArray(r.tableHeaders) ? r.tableHeaders.map(h => String(h)) : [],
        tableRows:
          r && Array.isArray(r.tableRows)
            ? r.tableRows.map(row => (Array.isArray(row) ? row.map(cell => String(cell ?? '')) : []))
            : [],
        insights: r && Array.isArray(r.insights) ? r.insights.map(x => String(x)) : [],
        recommendations:
          r && Array.isArray(r.recommendations) ? r.recommendations.map(x => String(x)) : [],
        rawMarkdown: !r && typeof data.reply === 'string' ? data.reply : undefined,
        prompt: text,
        scope: 'all',
        provider: (data.provider as AiProviderId) || providerPref.provider,
        model: (typeof data.model === 'string' && data.model) || providerPref.model,
        createdAt: new Date().toISOString()
      };

      setAllReports(prev => [newReport, ...prev]);
      setSelectedReportId(newReport.id);
    } catch (err) {
      const isAbort = err instanceof DOMException && err.name === 'AbortError';
      setReportError(
        isAbort
          ? isAr
            ? 'انتهت مهلة انتظار توليد التقرير. جرّب استخدام نموذج gemini-3.5-flash-lite.'
            : 'Report generation timed out. Try using gemini-3.5-flash-lite.'
          : isAr
          ? 'حدث خطأ في الاتصال أثناء توليد التقرير.'
          : 'Network error generating report.'
      );
    } finally {
      window.clearTimeout(timeoutId);
      setIsGeneratingReport(false);
    }
  };

  const handleExportReportExcel = (rep: AiStructuredReport) => {
    const headers = rep.tableHeaders.length > 0 ? rep.tableHeaders : [isAr ? 'البند' : 'Item', isAr ? 'القيمة' : 'Value'];
    const columns = headers.map((h, idx) => ({ header: h, key: `col_${idx}` }));
    const rawRows =
      rep.tableRows.length > 0
        ? rep.tableRows
        : rep.kpis.map(k => [k.label, `${k.value}${k.note ? ` (${k.note})` : ''}`]);
    const rows = rawRows.map(r => {
      const obj: Record<string, string> = {};
      headers.forEach((_, idx) => {
        obj[`col_${idx}`] = r[idx] ?? '';
      });
      return obj;
    });

    exportToExcel({
      fileName: `ai_report_${new Date().toISOString().split('T')[0]}`,
      sheetName: rep.title.slice(0, 28) || 'AI Report',
      columns,
      rows,
      isAr
    });
  };

  const handleExportReportPdf = (rep: AiStructuredReport) => {
    const headers = rep.tableHeaders.length > 0 ? rep.tableHeaders : [isAr ? 'البند' : 'Item', isAr ? 'القيمة' : 'Value'];
    const columns = headers.map((h, idx) => ({ header: h, key: `col_${idx}` }));
    const rawRows =
      rep.tableRows.length > 0
        ? rep.tableRows
        : rep.kpis.map(k => [k.label, `${k.value}${k.note ? ` (${k.note})` : ''}`]);
    const rows = rawRows.map(r => {
      const obj: Record<string, string> = {};
      headers.forEach((_, idx) => {
        obj[`col_${idx}`] = r[idx] ?? '';
      });
      return obj;
    });

    triggerPdfExport({
      title: rep.title,
      subtitle: rep.executiveSummary.slice(0, 140),
      companyName: settings.name,
      companyNameEn: settings.nameEn,
      taxNumber: settings.taxNumber,
      isAr,
      columns,
      rows
    });
  };

  const handleCopyText = (id: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => undefined);
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1800);
  };

  const quickPrompts = isAr ? QUICK_PROMPTS_AR : QUICK_PROMPTS_EN;
  const reportTemplates = isAr ? REPORT_TEMPLATES_AR : REPORT_TEMPLATES_EN;

  const effectiveTab =
    aiSubTab === 'reports' && !canViewReports
      ? 'assistant'
      : aiSubTab === 'providers' && !canManageProviders
      ? 'assistant'
      : aiSubTab;

  return (
    <div className="space-y-4">
      {/* Top Workspace Control Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Segmented Sub-Tab Controls */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl">
            <button
              type="button"
              onClick={() => setAiSubTab('assistant')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                effectiveTab === 'assistant'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Bot className="w-3.5 h-3.5" />
              <span>{isAr ? 'المساعد التنفيذي الذكي' : 'Executive AI Assistant'}</span>
            </button>

            {canViewReports && (
              <button
                type="button"
                onClick={() => setAiSubTab('reports')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  effectiveTab === 'reports'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5" />
                <span>{isAr ? 'مولد التقارير الذكية' : 'Smart Reports'}</span>
              </button>
            )}

            {canManageProviders && (
              <button
                type="button"
                onClick={() => setAiSubTab('providers')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  effectiveTab === 'providers'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Plug className="w-3.5 h-3.5" />
                <span>{isAr ? 'ربط المزودين' : 'Connect Providers'}</span>
              </button>
            )}
          </div>

          {/* Active Provider Indicator Button */}
          <button
            type="button"
            onClick={() => {
              if (canManageProviders) setAiSubTab('providers');
            }}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/50 hover:border-slate-300 dark:hover:border-slate-600 text-xs transition-colors whitespace-nowrap shrink-0"
          >
            <AiProviderLogo providerId={providerPref.provider} className="w-4 h-4" />
            <span className="font-semibold text-slate-800 dark:text-slate-100">
              {activeProviderMeta.name}
            </span>
            <span className="text-slate-400">·</span>
            <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
              {providerPref.model || activeProviderMeta.defaultModel}
            </span>
            <span className="text-slate-400">·</span>
            <span
              className={`text-[11px] font-medium ${
                activeProviderConnected
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-amber-600 dark:text-amber-400'
              }`}
            >
              {activeProviderConnected
                ? isAr
                  ? 'متصل'
                  : 'Connected'
                : isAr
                ? 'غير مربوط'
                : 'Connect'}
            </span>
          </button>
        </div>

        {/* Clean Unboxed Live System Coverage Metadata Strip */}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800 pt-2.5 tabular-nums">
          <span className="font-semibold text-slate-700 dark:text-slate-300">
            {isAr ? `نطاق الرؤية المباشر (${settings.name}):` : `Live Visibility (${settings.nameEn || settings.name}):`}
          </span>
          <span>
            {coverage.salesInvoicesCount} {isAr ? 'فواتير بيع' : 'Sales Invoices'}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {coverage.purchaseInvoicesCount} {isAr ? 'فواتير شراء' : 'Purchase Bills'}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {coverage.quotesAndOrdersCount} {isAr ? 'عروض وأوامر' : 'Quotes & Orders'}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {coverage.receptionBookingsCount} {isAr ? 'حجوزات استقبال' : 'Bookings'}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {coverage.pendingRequestsCount} {isAr ? 'طلبات ومعلقات' : 'Open Requests'}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {coverage.inventoryItemsCount} {isAr ? 'أصناف مخزون' : 'Items'}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {coverage.employeesCount} {isAr ? 'موظفين' : 'Employees'}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {coverage.projectsCount} {isAr ? 'مشاريع' : 'Projects'}
          </span>
        </div>
      </div>

      {/* TAB 1: PROVIDERS */}
      {effectiveTab === 'providers' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl">
          <AiConnectProvidersView
            isAr={isAr}
            userName={currentUser.name || (isAr ? 'المدير' : 'Administrator')}
            activeProvider={providerPref.provider}
            activeModel={providerPref.model}
            statuses={statuses}
            onRefreshStatuses={fetchProviderStatuses}
            onSelectActiveProvider={(provider, model) => {
              setProviderPref({ provider, model });
            }}
            onStartChatting={() => setAiSubTab('assistant')}
          />
        </div>
      )}

      {/* TAB 2: AI ANALYST & CHAT */}
      {effectiveTab === 'assistant' && (
        <>
          {statusesLoaded && !anyProviderConnected && (!activeThread || activeThread.messages.length === 0) ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl">
              <AiConnectProvidersView
                isAr={isAr}
                userName={currentUser.name || (isAr ? 'المدير' : 'Administrator')}
                activeProvider={providerPref.provider}
                activeModel={providerPref.model}
                statuses={statuses}
                onRefreshStatuses={fetchProviderStatuses}
                onSelectActiveProvider={(provider, model) => {
                  setProviderPref({ provider, model });
                }}
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
              {/* Threads Sidebar */}
              <div className="lg:col-span-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 flex flex-col gap-3 min-h-[540px]">
                <button
                  type="button"
                  onClick={startNewThread}
                  className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  <MessageSquarePlus className="w-4 h-4 shrink-0" />
                  <span>{isAr ? 'محادثة جديدة' : 'New Chat'}</span>
                </button>

                {activeProviderMeta.models.length > 0 && (
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                      {isAr ? 'النموذج النشط' : 'Active Model'}
                    </label>
                    <select
                      dir="ltr"
                      value={providerPref.model || activeProviderMeta.defaultModel}
                      onChange={e =>
                        setProviderPref(prev => ({
                          ...prev,
                          model: e.target.value
                        }))
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                    >
                      {activeProviderMeta.models.map(m => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="flex-1 overflow-y-auto space-y-1 border-t border-slate-100 dark:border-slate-800 pt-2">
                  <div className="px-1.5 pb-1 text-[11px] font-semibold text-slate-400 dark:text-slate-500">
                    {isAr ? 'سجل المحادثات' : 'Conversations'} ({companyThreads.length})
                  </div>
                  {companyThreads.length === 0 ? (
                    <p className="text-[11px] text-slate-400 px-1.5 py-3">
                      {isAr ? 'لا توجد محادثات سابقة لهذه الشركة.' : 'No conversations yet.'}
                    </p>
                  ) : (
                    companyThreads.map(th => {
                      const selected = activeThread?.id === th.id;
                      return (
                        <div
                          key={th.id}
                          className={`group flex items-center justify-between gap-1.5 px-2.5 py-2 rounded-xl text-xs transition-colors ${
                            selected
                              ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-semibold'
                              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => setActiveThreadId(th.id)}
                            className="flex-1 text-start truncate"
                          >
                            {th.title}
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteThread(th.id)}
                            title={isAr ? 'حذف' : 'Delete'}
                            className="opacity-0 group-hover:opacity-100 p-1 rounded text-slate-400 hover:text-rose-600 transition-opacity"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Chat Workspace */}
              <div className="lg:col-span-9 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl flex flex-col min-h-[540px] max-h-[calc(100vh-14rem)]">
                {/* Scrollable Messages */}
                <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
                  {(!activeThread || activeThread.messages.length === 0) && (
                    <div className="max-w-2xl mx-auto py-4 space-y-6">
                      <div className="text-center space-y-1.5">
                        <h3 className="text-lg font-bold text-slate-900 dark:text-white text-balance">
                          {isAr
                            ? `مساعدك التنفيذي الشامل في ${settings.name}`
                            : `Your Executive AI Assistant in ${settings.nameEn || settings.name}`}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {isAr
                            ? 'اطلب منه أي شيء في أي وقت — تحليل وتقارير، إنشاء فواتير وعروض أسعار، سداد موردين وتحصيل عملاء، جرد وتسوية مخزون، أو إجراءات شؤون الموظفين.'
                            : 'Ask anything or command ERP tasks across sales, purchases, payments, inventory, stock reconciliations, HR, projects, CRM, and clinics.'}
                        </p>
                        {canManageProviders && (
                          <button
                            type="button"
                            onClick={() => setAiSubTab('providers')}
                            className="inline-block text-[11px] font-medium text-indigo-600 dark:text-indigo-400 hover:underline pt-1"
                          >
                            {isAr
                              ? 'تبديل المزود أو ربط Claude / ChatGPT / DeepSeek / OpenRouter'
                              : 'Switch or connect Claude, ChatGPT, DeepSeek, OpenRouter...'}
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {quickPrompts.map((qp, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => handleSendMessage(qp.prompt)}
                            className="text-start p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-700 bg-slate-50/50 dark:bg-slate-800/30 transition-colors space-y-1"
                          >
                            <div className="text-xs font-semibold text-slate-900 dark:text-white">
                              {qp.title}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">
                              {qp.prompt}
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {activeThread?.messages.map((msg, mIdx) => {
                    const isUser = msg.role === 'user';
                    const prevUserPrompt =
                      !isUser && mIdx > 0 ? activeThread.messages[mIdx - 1]?.content : '';
                    const msgActions = Array.isArray(msg.actions) ? msg.actions : [];
                    const pendingActions = msgActions.filter(
                      a => a.status !== 'executed' && a.status !== 'rejected'
                    );

                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                      >
                        <div
                          className={`max-w-[92%] sm:max-w-[85%] rounded-2xl px-4 py-3 ${
                            isUser
                              ? 'bg-slate-900 dark:bg-indigo-600 text-white text-xs sm:text-[13px]'
                              : msg.isError
                              ? 'bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
                              : 'bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/80 w-full'
                          }`}
                        >
                          {isUser ? (
                            <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                          ) : msg.isError ? (
                            <div className="flex items-start gap-2 text-xs">
                              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                              <span>{msg.content}</span>
                            </div>
                          ) : (
                            <div className="space-y-3">
                              <AiMarkdownRenderer content={msg.content} />

                              {msgActions.length > 0 && activeThread && (
                                <div className="pt-2 border-t border-slate-200/70 dark:border-slate-700/70 space-y-2">
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-200">
                                      <ShieldCheck className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                                      <span>
                                        {isAr
                                          ? `الإجراءات التنفيذية المقترحة (${msgActions.length})`
                                          : `Proposed Executive Actions (${msgActions.length})`}
                                      </span>
                                    </div>
                                    {pendingActions.length > 1 && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          executeAllMessageActions(activeThread.id, msg.id, msgActions)
                                        }
                                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-semibold transition-colors whitespace-nowrap"
                                      >
                                        <Play className="w-3 h-3" />
                                        <span>
                                          {isAr
                                            ? `تنفيذ الكل (${pendingActions.length})`
                                            : `Execute All (${pendingActions.length})`}
                                        </span>
                                      </button>
                                    )}
                                  </div>

                                  <div className="space-y-2">
                                    {msgActions.map(act => {
                                      const meta = getActionMeta(act.type);
                                      const hasPerm = erp.hasPermission(
                                        meta.permissionModule,
                                        meta.permissionAction
                                      );
                                      const isBusy =
                                        Boolean(executingActionIds[act.id]) ||
                                        act.status === 'executing';
                                      const isDone = act.status === 'executed';
                                      const isRejected = act.status === 'rejected';
                                      const isFailed = act.status === 'failed';

                                      const payloadEntries = Object.entries(act.payload || {}).slice(
                                        0,
                                        6
                                      );

                                      return (
                                        <div
                                          key={act.id}
                                          className={`rounded-xl border p-3 text-xs space-y-2 transition-colors ${
                                            isDone
                                              ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/70'
                                              : isFailed
                                              ? 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800/70'
                                              : isRejected
                                              ? 'bg-slate-100/70 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 opacity-70'
                                              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700'
                                          }`}
                                        >
                                          <div className="flex flex-wrap items-start justify-between gap-2">
                                            <div className="space-y-0.5 min-w-0">
                                              <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                                                {isDone && (
                                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                                )}
                                                <span>{isAr ? act.titleAr : act.titleEn}</span>
                                              </div>
                                              {(isAr ? act.summaryAr : act.summaryEn) && (
                                                <p className="text-[11px] text-slate-600 dark:text-slate-300">
                                                  {isAr ? act.summaryAr : act.summaryEn}
                                                </p>
                                              )}
                                            </div>

                                            <div className="flex items-center gap-1.5 shrink-0">
                                              {!isDone && !isRejected && (
                                                <>
                                                  <button
                                                    type="button"
                                                    disabled={isBusy || !hasPerm}
                                                    onClick={() =>
                                                      executeSingleAction(
                                                        activeThread.id,
                                                        msg.id,
                                                        act
                                                      )
                                                    }
                                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white text-[11px] font-semibold transition-colors disabled:opacity-50 whitespace-nowrap"
                                                  >
                                                    {isBusy ? (
                                                      <Loader2 className="w-3 h-3 animate-spin" />
                                                    ) : (
                                                      <Play className="w-3 h-3" />
                                                    )}
                                                    <span>
                                                      {isAr
                                                        ? isFailed
                                                          ? 'إعادة المحاولة'
                                                          : 'تأكيد وتنفيذ'
                                                        : isFailed
                                                        ? 'Retry'
                                                        : 'Confirm & Execute'}
                                                    </span>
                                                  </button>
                                                  <button
                                                    type="button"
                                                    disabled={isBusy}
                                                    onClick={() =>
                                                      dismissSingleAction(
                                                        activeThread.id,
                                                        msg.id,
                                                        act.id
                                                      )
                                                    }
                                                    title={isAr ? 'تجاهل' : 'Dismiss'}
                                                    className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
                                                  >
                                                    <X className="w-3.5 h-3.5" />
                                                  </button>
                                                </>
                                              )}

                                              {isDone && (act.targetModule || meta.targetModule) && (
                                                <button
                                                  type="button"
                                                  onClick={() =>
                                                    erp.setActiveTab(
                                                      (act.targetModule || meta.targetModule) as NavTab
                                                    )
                                                  }
                                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100/60 dark:hover:bg-emerald-900/40 text-[11px] font-semibold whitespace-nowrap"
                                                >
                                                  <span>{isAr ? 'فتح الشاشة' : 'Open Module'}</span>
                                                  <ArrowUpRight className="w-3 h-3" />
                                                </button>
                                              )}
                                            </div>
                                          </div>

                                          {!isDone && !isRejected && payloadEntries.length > 0 && (
                                            <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/50 rounded-lg px-2.5 py-1.5 tabular-nums">
                                              {payloadEntries.map(([k, v]) => {
                                                const formatted = Array.isArray(v)
                                                  ? `${v.length} ${isAr ? 'بنود' : 'items'}`
                                                  : typeof v === 'object' && v !== null
                                                  ? JSON.stringify(v).slice(0, 40)
                                                  : String(v ?? '');
                                                return (
                                                  <span key={k}>
                                                    <span className="font-semibold text-slate-600 dark:text-slate-300">
                                                      {k}:
                                                    </span>{' '}
                                                    {formatted}
                                                  </span>
                                                );
                                              })}
                                            </div>
                                          )}

                                          {!hasPerm && !isDone && (
                                            <div className="text-[11px] text-amber-700 dark:text-amber-300">
                                              {isAr
                                                ? `صلاحيتك الحالية لا تسمح بالتعديل في (${meta.permissionModule}).`
                                                : `Missing permission in "${meta.permissionModule}".`}
                                            </div>
                                          )}

                                          {act.resultMessage && (
                                            <div
                                              className={`text-[11px] font-medium ${
                                                isDone
                                                  ? 'text-emerald-700 dark:text-emerald-300'
                                                  : isFailed
                                                  ? 'text-rose-700 dark:text-rose-300'
                                                  : 'text-slate-500 dark:text-slate-400'
                                              }`}
                                            >
                                              {act.resultMessage}
                                              {act.createdRef ? ` (${act.createdRef})` : ''}
                                            </div>
                                          )}
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>

                        {!isUser && !msg.isError && (
                          <div className="flex flex-wrap items-center gap-3 mt-1.5 px-1 text-[11px] text-slate-400">
                            <span>
                              {msg.provider || providerPref.provider} · {msg.model || providerPref.model}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopyText(msg.id, msg.content)}
                              className="inline-flex items-center gap-1 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
                            >
                              {copiedId === msg.id ? (
                                <Check className="w-3 h-3 text-emerald-500" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                              <span>{copiedId === msg.id ? (isAr ? 'تم النسخ' : 'Copied') : isAr ? 'نسخ' : 'Copy'}</span>
                            </button>
                            {canViewReports && prevUserPrompt && (
                              <button
                                type="button"
                                onClick={() => {
                                  setAiSubTab('reports');
                                  handleGenerateReport(prevUserPrompt);
                                }}
                                className="inline-flex items-center gap-1 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                              >
                                <BarChart3 className="w-3 h-3" />
                                <span>{isAr ? 'توليد كتقرير Excel / PDF' : 'Convert to Excel/PDF Report'}</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {isSending && (
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 px-2 py-2">
                      <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
                      <span>
                        {isAr ? 'جارٍ قراءة بيانات السيستم وتجهيز الإجراء...' : 'Analyzing live ERP data & preparing response...'}
                      </span>
                    </div>
                  )}
                  <div ref={chatBottomRef} />
                </div>

                {/* Chat Composer */}
                <div className="p-3 sm:p-4 border-t border-slate-200 dark:border-slate-800">
                  <div className="flex items-end gap-2">
                    <textarea
                      rows={2}
                      value={promptInput}
                      onChange={e => setPromptInput(e.target.value)}
                      onKeyDown={e => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          handleSendMessage();
                        }
                      }}
                      placeholder={
                        isAr
                          ? 'اطلب أي شيء في أي وقت: اعمل فاتورة أو عرض سعر، سجل دفعة لمورد، اعمل جرد مخزون، أو اسأل عن أي تقرير...'
                          : 'Command or ask anything: create an invoice/quote, pay a supplier, reconcile stock, or run any financial query...'
                      }
                      className="flex-1 resize-none px-3.5 py-2.5 text-xs sm:text-[13px] bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                    />
                    <button
                      type="button"
                      disabled={isSending || !promptInput.trim()}
                      onClick={() => handleSendMessage()}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white text-xs font-semibold transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
                    >
                      {isSending ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Send className="w-4 h-4" />
                      )}
                      <span>{isAr ? 'إرسال' : 'Send'}</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* TAB 3: SMART AI REPORTS BUILDER */}
      {effectiveTab === 'reports' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Report Generator & Saved History */}
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
              <div className="text-sm font-bold text-slate-900 dark:text-white">
                {isAr ? 'إنشاء تقرير وتحليل جديد' : 'Generate New AI Report'}
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  {isAr ? 'قوالب التقارير السريعة' : 'Quick Report Templates'}
                </label>
                <div className="space-y-1.5">
                  {reportTemplates.map(tpl => (
                    <button
                      key={tpl.id}
                      type="button"
                      disabled={isGeneratingReport}
                      onClick={() => handleGenerateReport(tpl.prompt)}
                      className="w-full text-start px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-indigo-400 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50/50 dark:bg-slate-800/30 transition-colors"
                    >
                      {tpl.title}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2.5">

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    {isAr ? 'وصف التقرير المطلوب' : 'Custom Report Prompt'}
                  </label>
                  <textarea
                    rows={3}
                    value={reportPrompt}
                    onChange={e => setReportPrompt(e.target.value)}
                    placeholder={
                      isAr
                        ? 'مثال: اعمل تقرير مقارنة لأعلى 10 عملاء في الفواتير والتحصيل ونسب السداد...'
                        : 'e.g. Compare top 10 clients by billed revenue, collections, and outstanding balance...'
                    }
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                {reportError && (
                  <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-[11px] text-rose-700 dark:text-rose-300">
                    {reportError}
                  </div>
                )}

                <button
                  type="button"
                  disabled={isGeneratingReport || !reportPrompt.trim()}
                  onClick={() => handleGenerateReport()}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white text-xs font-semibold transition-colors disabled:opacity-50 whitespace-nowrap"
                >
                  {isGeneratingReport ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <BarChart3 className="w-4 h-4" />
                  )}
                  <span>{isAr ? 'توليد التقرير بالذكاء الاصطناعي' : 'Generate AI Report'}</span>
                </button>
              </div>
            </div>

            {/* Saved Reports List */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-2">
              <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
                {isAr ? 'التقارير المحفوظة' : 'Saved Reports'} ({companyReports.length})
              </div>
              {companyReports.length === 0 ? (
                <p className="text-[11px] text-slate-400 py-2">
                  {isAr ? 'لم يتم توليد تقارير بعد.' : 'No reports generated yet.'}
                </p>
              ) : (
                <div className="space-y-1 max-h-60 overflow-y-auto">
                  {companyReports.map(rep => {
                    const selected = activeReport?.id === rep.id;
                    return (
                      <div
                        key={rep.id}
                        className={`group flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-xs transition-colors ${
                          selected
                            ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-semibold'
                            : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedReportId(rep.id)}
                          className="flex-1 text-start truncate"
                        >
                          {rep.title}
                        </button>
                        <button
                          type="button"
                          onClick={() => setAllReports(prev => prev.filter(x => x.id !== rep.id))}
                          className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Active Report Viewport */}
          <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 min-h-[520px]">
            {isGeneratingReport ? (
              <div className="h-96 flex flex-col items-center justify-center gap-3 text-slate-500">
                <Loader2 className="w-7 h-7 animate-spin text-indigo-600" />
                <p className="text-xs font-medium">
                  {isAr
                    ? 'جارٍ تحليل بيانات السيستم وبناء التقرير والجدول...'
                    : 'Analyzing ERP data and building structured report...'}
                </p>
              </div>
            ) : !activeReport ? (
              <div className="h-96 flex flex-col items-center justify-center text-center gap-2 px-4">
                <FileText className="w-9 h-9 text-slate-300 dark:text-slate-700" />
                <div className="text-sm font-bold text-slate-800 dark:text-slate-200">
                  {isAr ? 'اختر قالباً أو اكتب وصف التقرير المطلوب' : 'Select a template or describe your report'}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md">
                  {isAr
                    ? 'سيقوم النظام بتحليل الفواتير والطلبات والمخزون والحسابات وإنتاج تقرير احترافي قابل للتصدير إلى Excel و PDF.'
                    : 'The AI engine analyzes live invoices, requests, inventory, and ledgers to produce exportable Excel & PDF reports.'}
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                {/* Report Header & Export Buttons */}
                <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
                  <div className="space-y-1">
                    <h3 className="text-base font-bold text-slate-900 dark:text-white text-balance">
                      {activeReport.title}
                    </h3>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                      <span>{new Date(activeReport.createdAt).toLocaleString(isAr ? 'ar-EG' : 'en-US')}</span>
                      <span className="mx-1.5">·</span>
                      <span>
                        {activeReport.provider} ({activeReport.model})
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleExportReportExcel(activeReport)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Excel</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleExportReportPdf(activeReport)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                    >
                      <Printer className="w-3.5 h-3.5 text-indigo-600" />
                      <span>{isAr ? 'PDF / طباعة' : 'PDF / Print'}</span>
                    </button>
                  </div>
                </div>

                {/* Executive Summary */}
                {activeReport.executiveSummary && (
                  <div className="space-y-1">
                    <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      {isAr ? 'الملخص التنفيذي' : 'Executive Summary'}
                    </div>
                    {activeReport.rawMarkdown ? (
                      <AiMarkdownRenderer content={activeReport.rawMarkdown} />
                    ) : (
                      <p className="text-xs sm:text-[13px] leading-relaxed text-slate-600 dark:text-slate-300">
                        {activeReport.executiveSummary}
                      </p>
                    )}
                  </div>
                )}

                {/* KPI Strip */}
                {activeReport.kpis.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {activeReport.kpis.map((kpi, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 space-y-1"
                      >
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {kpi.label}
                        </div>
                        <div className="text-sm font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                          {kpi.value}
                        </div>
                        {kpi.note && (
                          <div className="text-[10px] text-slate-400 truncate">{kpi.note}</div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Structured Table */}
                {activeReport.tableHeaders.length > 0 && activeReport.tableRows.length > 0 && (
                  <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                    <table className="w-full text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800">
                          {activeReport.tableHeaders.map((h, idx) => (
                            <th
                              key={idx}
                              className="px-3 py-2.5 text-start font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap"
                            >
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {activeReport.tableRows.map((row, rIdx) => (
                          <tr
                            key={rIdx}
                            className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30"
                          >
                            {activeReport.tableHeaders.map((_, cIdx) => {
                              const val = row[cIdx] ?? '';
                              const isNum = /^[\d,.\-%+() ]+$/.test(val.trim()) && /\d/.test(val);
                              return (
                                <td
                                  key={cIdx}
                                  className={`px-3 py-2 text-slate-700 dark:text-slate-300 ${
                                    isNum ? 'font-mono tabular-nums whitespace-nowrap' : ''
                                  }`}
                                >
                                  {val}
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Insights & Recommendations */}
                {(activeReport.insights.length > 0 || activeReport.recommendations.length > 0) && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                    {activeReport.insights.length > 0 && (
                      <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                        <div className="text-xs font-bold text-slate-900 dark:text-white">
                          {isAr ? 'أبرز المؤشرات والاستنتاجات' : 'Key Insights'}
                        </div>
                        <ul className="list-disc ps-4 space-y-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                          {activeReport.insights.map((ins, i) => (
                            <li key={i}>{ins}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {activeReport.recommendations.length > 0 && (
                      <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                        <div className="text-xs font-bold text-slate-900 dark:text-white">
                          {isAr ? 'التوصيات والإجراءات المقترحة' : 'Recommendations'}
                        </div>
                        <ul className="list-disc ps-4 space-y-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                          {activeReport.recommendations.map((rec, i) => (
                            <li key={i}>{rec}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
