import React, { useState } from 'react';
import {
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  Check,
  Loader2,
  Unplug,
  AlertCircle
} from 'lucide-react';
import {
  AI_PROVIDER_CATALOG,
  AiProviderDefinition,
  AiProviderId,
  AiProviderStatus
} from './aiTypes';
import { AiHeaderBotIcon, AiProviderLogo } from './AiProviderBrandIcons';

interface AiConnectProvidersViewProps {
  isAr: boolean;
  userName: string;
  activeProvider: AiProviderId;
  activeModel: string;
  statuses: Partial<Record<AiProviderId, AiProviderStatus>>;
  onRefreshStatuses: () => Promise<void>;
  onSelectActiveProvider: (provider: AiProviderId, model: string) => void;
  onStartChatting?: () => void;
}

export const AiConnectProvidersView: React.FC<AiConnectProvidersViewProps> = ({
  isAr,
  userName,
  activeProvider,
  activeModel,
  statuses,
  onRefreshStatuses,
  onSelectActiveProvider,
  onStartChatting
}) => {
  const [expandedProviderId, setExpandedProviderId] = useState<AiProviderId | null>(null);
  const [selectedModel, setSelectedModel] = useState<string>('');
  const [credentialInput, setCredentialInput] = useState<string>('');
  const [customBaseUrl, setCustomBaseUrl] = useState<string>('');
  const [customAuthScheme, setCustomAuthScheme] = useState<'bearer' | 'x-api-key' | 'none'>('bearer');
  const [customHeaderName, setCustomHeaderName] = useState<string>('');
  const [connecting, setConnecting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; message: string } | null>(null);

  const hour = new Date().getHours();
  const greeting = isAr
    ? hour < 12
      ? `صباح الخير، ${userName}`
      : `مساء الخير، ${userName}`
    : hour < 12
    ? `Good morning, ${userName}`
    : hour < 18
    ? `Good afternoon, ${userName}`
    : `Good evening, ${userName}`;

  const handleOpenProvider = (def: AiProviderDefinition) => {
    setFeedback(null);
    if (expandedProviderId === def.id) {
      setExpandedProviderId(null);
      return;
    }
    const st = statuses[def.id];
    setExpandedProviderId(def.id);
    setSelectedModel(
      (activeProvider === def.id && activeModel) || st?.model || def.defaultModel || ''
    );
    setCredentialInput('');
    setCustomBaseUrl(st?.baseUrl || '');
  };

  const handleConnectProvider = async (def: AiProviderDefinition) => {
    setConnecting(true);
    setFeedback(null);
    const chosenModel = selectedModel.trim() || def.defaultModel;

    try {
      const payload: Record<string, unknown> = {
        provider: def.id,
        model: chosenModel
      };

      if (!def.usesServerSecretOnly) {
        if (credentialInput.trim()) {
          payload.apiKey = credentialInput.trim();
        }
        if (def.id === 'custom') {
          payload.baseUrl = customBaseUrl.trim();
          payload.authScheme = customAuthScheme;
          if (customHeaderName.trim()) {
            payload.headerName = customHeaderName.trim();
          }
        }
      }

      const resp = await fetch('/api/ai/providers/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const rawText = await resp.text();
      let data: Record<string, unknown> = {};
      try {
        data = rawText ? (JSON.parse(rawText) as Record<string, unknown>) : {};
      } catch {
        data = {
          ok: false,
          error: isAr
            ? `استجابة غير صالحة من الخادم (HTTP ${resp.status})`
            : `Invalid server response (HTTP ${resp.status})`
        };
      }

      if (!resp.ok || !data.ok) {
        setFeedback({
          type: 'error',
          message:
            (typeof data.error === 'string' && data.error) ||
            (isAr ? 'تعذر التحقق من الاتصال بالمزود.' : 'Failed to verify provider connection.')
        });
        return;
      }

      setCredentialInput('');
      await onRefreshStatuses();
      onSelectActiveProvider(
        def.id,
        (typeof data.model === 'string' && data.model) || chosenModel
      );
      setFeedback({
        type: 'success',
        message: isAr
          ? `تم ربط وتفعيل ${def.name} بنجاح.`
          : `${def.name} connected and activated.`
      });
    } catch {
      setFeedback({
        type: 'error',
        message: isAr ? 'حدث خطأ أثناء الاتصال بالسيرفر.' : 'Network error connecting to server.'
      });
    } finally {
      setConnecting(false);
    }
  };

  const handleDisconnectProvider = async (def: AiProviderDefinition) => {
    setConnecting(true);
    setFeedback(null);
    try {
      await fetch('/api/ai/providers/disconnect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider: def.id })
      });
      await onRefreshStatuses();
      setFeedback({
        type: 'success',
        message: isAr ? `تم فصل جلسة ${def.name}.` : `Disconnected ${def.name} session.`
      });
    } catch {
      setFeedback({
        type: 'error',
        message: isAr ? 'تعذر فصل الاتصال.' : 'Failed to disconnect provider.'
      });
    } finally {
      setConnecting(false);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto py-8 px-4">
      {/* Minimal Greeting Header matching attached design */}
      <div className="flex flex-col items-center text-center mb-8">
        <div className="text-slate-700 dark:text-slate-200 mb-3">
          <AiHeaderBotIcon className="w-9 h-9" />
        </div>
        <h2 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white text-balance">
          {greeting}
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          {isAr ? 'قم بربط مزود الذكاء الاصطناعي للبدء.' : 'Connect a provider to get started.'}
        </p>
      </div>

      {/* Choose a provider list */}
      <div className="space-y-1">
        <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 px-2 pb-2">
          {isAr ? 'اختر مزوداً' : 'Choose a provider'}
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800/80 border-t border-b border-slate-100 dark:border-slate-800/80">
          {AI_PROVIDER_CATALOG.map(def => {
            const st = statuses[def.id];
            const isConnected = Boolean(st?.connected);
            const isSelected = activeProvider === def.id;
            const isExpanded = expandedProviderId === def.id;

            return (
              <div key={def.id}>
                <button
                  type="button"
                  onClick={() => handleOpenProvider(def)}
                  className={`w-full flex items-center justify-between px-2.5 py-3 text-start transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50 ${
                    isExpanded ? 'bg-slate-50/90 dark:bg-slate-800/60' : ''
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {isExpanded ? (
                      <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    ) : isAr ? (
                      <ChevronLeft className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    )}
                    <div className="flex items-baseline gap-1.5 min-w-0 truncate">
                      <span className="text-[13px] font-medium text-slate-900 dark:text-slate-100">
                        {def.name}
                      </span>
                      {def.vendor && (
                        <span className="text-xs text-slate-400 dark:text-slate-500">
                          {isAr ? `من ${def.vendor}` : `by ${def.vendor}`}
                        </span>
                      )}
                      {isConnected && (
                        <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium ms-1.5">
                          · {isSelected ? (isAr ? 'مفعّل' : 'Active') : isAr ? 'جاهز' : 'Connected'}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="shrink-0 ms-3">
                    <AiProviderLogo providerId={def.id} className="w-5 h-5" />
                  </div>
                </button>

                {isExpanded && (
                  <div className="px-4 py-3.5 bg-slate-50/70 dark:bg-slate-900/60 border-t border-slate-100 dark:border-slate-800 space-y-3">
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                      {isAr ? def.descAr : def.descEn}
                    </p>

                    {/* Model selection */}
                    {def.models.length > 0 ? (
                      <div>
                        <label className="block text-[11px] font-medium text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'النموذج (Model)' : 'Model'}
                        </label>
                        <select
                          value={selectedModel || def.defaultModel}
                          onChange={e => setSelectedModel(e.target.value)}
                          dir="ltr"
                          className="w-full px-2.5 py-1.5 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                        >
                          {def.models.map(m => (
                            <option key={m} value={m}>
                              {m}
                            </option>
                          ))}
                        </select>
                      </div>
                    ) : (
                      <div>
                        <label className="block text-[11px] font-medium text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'اسم النموذج (Model ID) *' : 'Model ID *'}
                        </label>
                        <input
                          type="text"
                          dir="ltr"
                          value={selectedModel}
                          onChange={e => setSelectedModel(e.target.value)}
                          placeholder="e.g. llama-3.3-70b-instruct"
                          className="w-full px-2.5 py-1.5 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>
                    )}

                    {/* Custom provider endpoint URL & auth mode */}
                    {def.id === 'custom' && (
                      <div className="space-y-2.5">
                        <div>
                          <label className="block text-[11px] font-medium text-slate-700 dark:text-slate-300 mb-1">
                            {isAr ? 'رابط المزود (Base URL) *' : 'Endpoint Base URL *'}
                          </label>
                          <input
                            type="url"
                            dir="ltr"
                            value={customBaseUrl}
                            onChange={e => setCustomBaseUrl(e.target.value)}
                            placeholder="https://api.example.com/v1"
                            className="w-full px-2.5 py-1.5 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[11px] font-medium text-slate-700 dark:text-slate-300 mb-1">
                              {isAr ? 'نوع المصادقة' : 'Auth Scheme'}
                            </label>
                            <select
                              value={customAuthScheme}
                              onChange={e =>
                                setCustomAuthScheme(e.target.value as 'bearer' | 'x-api-key' | 'none')
                              }
                              className="w-full px-2 py-1.5 text-xs bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
                            >
                              <option value="bearer">Bearer Token</option>
                              <option value="x-api-key">X-API-Key Header</option>
                              <option value="none">No Auth</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-[11px] font-medium text-slate-700 dark:text-slate-300 mb-1">
                              {isAr ? 'اسم الهيدر (اختياري)' : 'Header Name (optional)'}
                            </label>
                            <input
                              type="text"
                              dir="ltr"
                              value={customHeaderName}
                              onChange={e => setCustomHeaderName(e.target.value)}
                              placeholder="Authorization"
                              className="w-full px-2.5 py-1.5 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Gemini uses built-in Server Environment exclusively — zero key input UI */}
                    {def.usesServerSecretOnly ? (
                      <div className="p-2.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-300">
                        {st?.hasEnvSecret
                          ? isAr
                            ? 'يتم الربط تلقائياً عبر إعدادات السيرفر المدمجة دون الحاجة لإدخال أي مفتاح.'
                            : 'Connected automatically via built-in server environment credentials.'
                          : isAr
                          ? 'مفتاح Gemini يُدار خارجياً من لوحة إعدادات السيرفر (Settings > Secrets).'
                          : 'Gemini credentials are managed externally in Settings > Secrets.'}
                      </div>
                    ) : customAuthScheme !== 'none' || def.id !== 'custom' ? (
                      <div>
                        <label className="block text-[11px] font-medium text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'رمز الربط للمزود الخارجي' : 'Provider Access Credential'}
                          {st?.maskedHint && (
                            <span className="text-slate-400 font-mono ms-1.5">({st.maskedHint})</span>
                          )}
                        </label>
                        <input
                          type="password"
                          dir="ltr"
                          value={credentialInput}
                          onChange={e => setCredentialInput(e.target.value)}
                          placeholder={
                            st?.hasEnvSecret
                              ? isAr
                                ? 'مُعرّف مسبقاً على السيرفر (أو أدخل بديلاً للجلسة)'
                                : 'Configured on server (or enter override for session)'
                              : st?.connected
                              ? isAr
                                ? 'متصل للجلسة الحالية (أدخل رمزاً جديداً للتحديث)'
                                : 'Connected for session (enter new credential to update)'
                              : '••••••••••••••••'
                          }
                          className="w-full px-2.5 py-1.5 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>
                    ) : null}

                    {feedback && (
                      <div
                        className={`flex items-start gap-2 p-2.5 rounded-lg text-[11px] border ${
                          feedback.type === 'error'
                            ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                            : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                        }`}
                      >
                        {feedback.type === 'error' ? (
                          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        ) : (
                          <Check className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        )}
                        <span>{feedback.message}</span>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        disabled={connecting}
                        onClick={() => handleConnectProvider(def)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white text-xs font-medium transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
                      >
                        {connecting ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Check className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {isConnected
                            ? isAr
                              ? 'تفعيل واستخدام الآن'
                              : 'Activate & Use'
                            : isAr
                            ? 'ربط وتفعيل'
                            : 'Connect & Activate'}
                        </span>
                      </button>

                      {isConnected && st?.source === 'session' && !def.usesServerSecretOnly && (
                        <button
                          type="button"
                          disabled={connecting}
                          onClick={() => handleDisconnectProvider(def)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                        >
                          <Unplug className="w-3.5 h-3.5" />
                          <span>{isAr ? 'فصل الجلسة' : 'Disconnect'}</span>
                        </button>
                      )}

                      {isConnected && onStartChatting && (
                        <button
                          type="button"
                          onClick={() => {
                            onSelectActiveProvider(def.id, selectedModel || def.defaultModel);
                            onStartChatting();
                          }}
                          className="ms-auto text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap shrink-0"
                        >
                          {isAr ? 'فتح المحادثة ←' : 'Open Chat →'}
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
