export type AiProviderId =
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

export interface AiProviderDefinition {
  id: AiProviderId;
  name: string;
  vendor?: string;
  nameAr: string;
  descAr: string;
  descEn: string;
  defaultModel: string;
  models: string[];
  usesServerSecretOnly?: boolean;
}

export interface AiProviderStatus {
  id: AiProviderId;
  name: string;
  vendor: string;
  connected: boolean;
  source: 'env' | 'session' | 'none';
  model: string;
  models: string[];
  baseUrl?: string;
  maskedHint?: string;
  hasEnvSecret?: boolean;
}

export type AiScopeModule =
  | 'all'
  | 'selling'
  | 'buying'
  | 'accounting'
  | 'stock'
  | 'hr'
  | 'healthcare'
  | 'projects'
  | 'manufacturing'
  | 'crm'
  | 'maintenance'
  | 'pos';

export type AiActionType =
  | 'create_client'
  | 'create_supplier'
  | 'create_inventory_item'
  | 'create_sales_invoice'
  | 'convert_quote_to_invoice'
  | 'create_purchase_invoice'
  | 'create_payment_entry'
  | 'create_expense'
  | 'create_journal_entry'
  | 'create_stock_entry'
  | 'create_stock_reconciliation'
  | 'create_attendance_record'
  | 'create_leave_request'
  | 'approve_or_reject_leave'
  | 'create_expense_claim'
  | 'create_penalty_reward'
  | 'sync_biometric_attendance'
  | 'create_project'
  | 'create_project_task'
  | 'create_crm_lead'
  | 'create_maintenance_issue'
  | 'create_patient'
  | 'create_reception_booking'
  | 'navigate_module';

export const ALLOWED_AI_ACTION_TYPES: readonly AiActionType[] = [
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
] as const;

export type AiActionExecutionStatus = 'pending' | 'executing' | 'executed' | 'failed' | 'rejected';

export interface AiProposedAction {
  id: string;
  type: AiActionType;
  titleAr: string;
  titleEn: string;
  summaryAr: string;
  summaryEn: string;
  payload: Record<string, unknown>;
  status?: AiActionExecutionStatus;
  resultMessage?: string;
  createdRef?: string;
  targetModule?: string;
  executedAt?: string;
}

export interface AiChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  provider?: AiProviderId;
  model?: string;
  isError?: boolean;
  actions?: AiProposedAction[];
}

export interface AiChatThread {
  id: string;
  companyId: string;
  title: string;
  scope: AiScopeModule;
  messages: AiChatMessage[];
  updatedAt: string;
}

export interface AiReportKpi {
  label: string;
  value: string;
  note?: string;
}

export interface AiStructuredReport {
  id: string;
  companyId: string;
  title: string;
  executiveSummary: string;
  kpis: AiReportKpi[];
  tableHeaders: string[];
  tableRows: string[][];
  insights: string[];
  recommendations: string[];
  rawMarkdown?: string;
  prompt: string;
  scope: AiScopeModule;
  provider: AiProviderId;
  model: string;
  createdAt: string;
}

export const AI_PROVIDER_CATALOG: AiProviderDefinition[] = [
  {
    id: 'claude',
    name: 'Claude',
    vendor: 'Anthropic',
    nameAr: 'Claude من Anthropic',
    descAr: 'نماذج Claude Sonnet و Haiku للتحليل المالي والتنفيذ الدقيق',
    descEn: 'Anthropic Claude models for deep financial reasoning and execution',
    defaultModel: 'claude-sonnet-4-5',
    models: ['claude-sonnet-4-5', 'claude-3-7-sonnet-latest', 'claude-3-5-haiku-latest'],
  },
  {
    id: 'openai',
    name: 'ChatGPT',
    vendor: 'OpenAI',
    nameAr: 'ChatGPT من OpenAI',
    descAr: 'نماذج GPT-4o و o3-mini لإدارة الفواتير والتقارير والأوامر التنفيذية',
    descEn: 'OpenAI GPT-4o and reasoning models for ERP operations and reports',
    defaultModel: 'gpt-4o-mini',
    models: ['gpt-4o-mini', 'gpt-4o', 'o3-mini'],
  },
  {
    id: 'gemini',
    name: 'Gemini',
    vendor: 'Google',
    nameAr: 'Gemini من Google',
    descAr: 'يعمل مباشرة عبر بيئة السيرفر المدمجة لتحليل وتنفيذ عمليات السيستم',
    descEn: 'Built-in server-side Google Gemini integration for live ERP executive actions',
    defaultModel: 'gemini-4-hydrogen',
    models: ['gemini-4-hydrogen', 'gemini-3.5-flash-lite'],
    usesServerSecretOnly: true,
  },
  {
    id: 'openrouter',
    name: 'OpenRouter',
    vendor: '',
    nameAr: 'OpenRouter',
    descAr: 'بوابة موحدة للوصول إلى مئات النماذج عبر حساب واحد',
    descEn: 'Unified API gateway to multiple leading AI models',
    defaultModel: 'openai/gpt-4o-mini',
    models: ['openai/gpt-4o-mini', 'anthropic/claude-3.7-sonnet', 'google/gemini-2.5-flash'],
  },
  {
    id: 'grok',
    name: 'Grok',
    vendor: 'xAI',
    nameAr: 'Grok من xAI',
    descAr: 'نماذج Grok من xAI للاستعلامات والتحليلات السريعة',
    descEn: 'xAI Grok models for fast analytical responses',
    defaultModel: 'grok-3-mini',
    models: ['grok-3-mini', 'grok-3'],
  },
  {
    id: 'groq',
    name: 'Groq',
    vendor: '',
    nameAr: 'Groq',
    descAr: 'استجابة فائقة السرعة لنماذج Llama المفتوحة',
    descEn: 'Ultra-low-latency inference for Llama models',
    defaultModel: 'llama-3.3-70b-versatile',
    models: ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant'],
  },
  {
    id: 'deepseek',
    name: 'DeepSeek',
    vendor: '',
    nameAr: 'DeepSeek',
    descAr: 'نماذج DeepSeek Chat و Reasoner للتحليل الرقمي الدقيق',
    descEn: 'DeepSeek Chat and Reasoner for structured numeric analysis',
    defaultModel: 'deepseek-chat',
    models: ['deepseek-chat', 'deepseek-reasoner'],
  },
  {
    id: 'mistral',
    name: 'Mistral',
    vendor: '',
    nameAr: 'Mistral',
    descAr: 'نماذج Mistral الأوروبية للغات المتعددة والتلخيص',
    descEn: 'Mistral models for multilingual analysis and summaries',
    defaultModel: 'mistral-small-latest',
    models: ['mistral-small-latest', 'mistral-large-latest'],
  },
  {
    id: 'cerebras',
    name: 'Cerebras',
    vendor: '',
    nameAr: 'Cerebras',
    descAr: 'معالجة عالية السرعة للبيانات والتقارير الضخمة',
    descEn: 'High-speed inference for large ERP contexts',
    defaultModel: 'llama-3.3-70b',
    models: ['llama-3.3-70b', 'llama3.1-8b'],
  },
  {
    id: 'custom',
    name: 'Custom provider',
    vendor: '',
    nameAr: 'مزود مخصص (Custom provider)',
    descAr: 'ربط أي مزود أو بوابة متوافقة مع OpenAI Chat Completions',
    descEn: 'Connect any OpenAI-compatible HTTPS endpoint',
    defaultModel: '',
    models: [],
  },
];
