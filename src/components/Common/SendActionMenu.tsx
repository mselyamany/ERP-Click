import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Mail, MessageSquare, Send } from 'lucide-react';
import { useErp } from '../../context/ErpContext';
import { DocTypeCustomField, MessagingChannel, WaPilotDocType } from '../../types/erp';
import { PrintableDocData } from './PrintableDocumentView';
import { WhatsAppIcon } from './WhatsAppIcon';
import {
  getDocTypeAllowedChannels,
  isEmailConfigured,
  isSmsConfigured,
  isWhatsAppProviderConfigured
} from '../../utils/waPilotUtils';

export interface SendActionPayload {
  docData?: Record<string, unknown>;
  printableDoc?: PrintableDocData;
  printFormatId?: string;
  customFieldDefs?: DocTypeCustomField[];
  referenceId?: string;
  referenceName?: string;
  defaultPhone?: string;
  defaultEmail?: string;
  defaultRecipientName?: string;
  defaultMessage?: string;
  printableElementId?: string;
  pdfPaperSize?: 'A4' | 'A5' | 'Letter' | 'Thermal80';
}

interface SendActionMenuProps {
  docType?: WaPilotDocType;
  getPayload: () => SendActionPayload;
  variant?: 'primary' | 'dark' | 'outline';
  compact?: boolean;
  labelAr?: string;
  labelEn?: string;
  className?: string;
}

interface MenuPosition {
  top: number;
  left: number;
  width: number;
}

export const SendActionMenu: React.FC<SendActionMenuProps> = ({
  docType,
  getPayload,
  variant = 'primary',
  compact = false,
  labelAr = 'إرسال',
  labelEn = 'Send',
  className = ''
}) => {
  const {
    waPilotSettings,
    openWaPilotSendModal,
    isModuleEnabledForCompany,
    hasPermission,
    language
  } = useErp();

  const isAr = language === 'ar';
  const [open, setOpen] = useState(false);
  const [menuPos, setMenuPos] = useState<MenuPosition | null>(null);
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const canUseMessaging = isModuleEnabledForCompany('wa_pilot') && hasPermission('wa_pilot', 'view');
  const { showButton, channels } = getDocTypeAllowedChannels(waPilotSettings, docType);

  const calcPosition = useCallback((): MenuPosition | null => {
    const btn = btnRef.current;
    if (!btn) return null;
    const rect = btn.getBoundingClientRect();
    const menuWidth = 220;
    const estimatedHeight = Math.max(120, channels.length * 46 + 40);
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    // Align dropdown directly under the button's start edge (right edge in RTL, left edge in LTR)
    let left = isAr ? rect.right - menuWidth : rect.left;
    if (left < 8) {
      left = Math.max(8, rect.left);
    }
    if (left + menuWidth > vw - 8) {
      left = Math.max(8, vw - menuWidth - 8);
    }

    let top = rect.bottom + 4;
    if (top + estimatedHeight > vh - 8 && rect.top > estimatedHeight + 12) {
      top = rect.top - estimatedHeight - 4;
    }
    return { top, left, width: menuWidth };
  }, [channels.length, isAr]);

  useLayoutEffect(() => {
    if (!open) return;
    const pos = calcPosition();
    if (pos) setMenuPos(pos);
  }, [open, calcPosition]);

  useEffect(() => {
    if (!open) return;

    const handleReposition = () => {
      const pos = calcPosition();
      if (pos) setMenuPos(pos);
    };

    const handleDocClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (btnRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      setOpen(false);
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };

    document.addEventListener('mousedown', handleDocClick);
    document.addEventListener('keydown', handleEsc);
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);
    return () => {
      document.removeEventListener('mousedown', handleDocClick);
      document.removeEventListener('keydown', handleEsc);
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [open, calcPosition]);

  if (!canUseMessaging || !showButton || channels.length === 0) {
    return null;
  }

  const sizeClasses = compact ? 'px-2 py-1 text-[11px] gap-1' : 'px-3 py-1.5 text-xs gap-1.5';
  const outlineSizeClasses = compact ? 'px-2 py-1 text-[11px] gap-1' : 'px-2.5 py-1.5 text-xs gap-1.5';

  const buttonClasses =
    variant === 'dark'
      ? `inline-flex items-center ${sizeClasses} bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg transition-colors whitespace-nowrap shadow-xs`
      : variant === 'outline'
      ? `inline-flex items-center ${outlineSizeClasses} bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 font-semibold rounded-lg transition-colors whitespace-nowrap`
      : `inline-flex items-center ${sizeClasses} bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg transition-colors whitespace-nowrap shadow-xs`;

  const channelItems: {
    id: MessagingChannel;
    labelAr: string;
    labelEn: string;
    subAr: string;
    subEn: string;
    configured: boolean;
    icon: React.ComponentType<{ className?: string }>;
    iconWrapCls: string;
  }[] = [
    {
      id: 'whatsapp',
      labelAr: 'إرسال عبر واتساب',
      labelEn: 'Send via WhatsApp',
      subAr: 'نص أو PDF أو ملف',
      subEn: 'Text, PDF or file',
      configured: isWhatsAppProviderConfigured(waPilotSettings),
      icon: WhatsAppIcon,
      iconWrapCls: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400'
    },
    {
      id: 'email',
      labelAr: 'إرسال عبر الإيميل',
      labelEn: 'Send via Email',
      subAr: 'رسالة مع إرفاق PDF',
      subEn: 'Email with PDF attachment',
      configured: isEmailConfigured(waPilotSettings),
      icon: Mail,
      iconWrapCls: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-400'
    },
    {
      id: 'sms',
      labelAr: 'إرسال رسالة SMS',
      labelEn: 'Send via SMS',
      subAr: 'رسالة جوال قصيرة',
      subEn: 'Short text message',
      configured: isSmsConfigured(waPilotSettings),
      icon: MessageSquare,
      iconWrapCls: 'bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-400'
    }
  ];

  const visibleChannelItems = channelItems.filter(item => channels.includes(item.id));

  const handleToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (open) {
      setOpen(false);
      return;
    }
    const pos = calcPosition();
    if (pos) {
      setMenuPos(pos);
      setOpen(true);
    }
  };

  const handleSelectChannel = (ch: MessagingChannel) => {
    setOpen(false);
    const payload = getPayload();
    openWaPilotSendModal({
      defaultChannel: ch,
      docType,
      ...payload
    });
  };

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        onClick={handleToggle}
        className={`${buttonClasses} ${className}`}
        aria-expanded={open}
        aria-haspopup="menu"
      >
        <Send className={compact ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
        <span>{isAr ? labelAr : labelEn}</span>
        <ChevronDown className={`${compact ? 'w-3 h-3' : 'w-3.5 h-3.5'} transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open &&
        menuPos &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            dir={isAr ? 'rtl' : 'ltr'}
            style={{
              position: 'fixed',
              top: menuPos.top,
              left: menuPos.left,
              width: menuPos.width,
              zIndex: 120
            }}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl p-1.5 space-y-1 origin-top"
          >
            <div className="px-2.5 py-1 text-[10px] font-bold text-slate-400 dark:text-slate-500">
              {isAr ? 'اختر قناة الإرسال' : 'Choose channel'}
            </div>
            {visibleChannelItems.map(item => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="menuitem"
                  onClick={e => {
                    e.stopPropagation();
                    handleSelectChannel(item.id);
                  }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-start hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${item.iconWrapCls}`}>
                    <Icon className="w-4 h-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                        {isAr ? item.labelAr : item.labelEn}
                      </span>
                      <span
                        className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                          item.configured ? 'bg-emerald-500' : 'bg-amber-400'
                        }`}
                        title={
                          item.configured
                            ? isAr
                              ? 'القناة مهيأة'
                              : 'Configured'
                            : isAr
                            ? 'تحتاج تفعيل من الإعدادات'
                            : 'Needs configuration'
                        }
                      />
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                      {isAr ? item.subAr : item.subEn}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>,
          document.body
        )}
    </>
  );
};
