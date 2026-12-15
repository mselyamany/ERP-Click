import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Ban,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  Clock,
  Eye,
  FilePlus2,
  Link2,
  Lock,
  MoreHorizontal,
  PanelLeftClose,
  PanelLeftOpen,
  Paperclip,
  Printer,
  RotateCcw,
  Trash2,
  UserCheck,
  Wrench,
  X
} from 'lucide-react';

export interface ErpDropdownItem {
  id: string;
  label: string;
  icon?: React.ComponentType<{ className?: string }>;
  onClick: () => void;
  danger?: boolean;
  disabled?: boolean;
  badge?: string | number;
  dividerBefore?: boolean;
  confirmText?: string;
  confirmYesLabel?: string;
}

export interface ErpToolbarPrimaryCta {
  label: string;
  icon?: React.ComponentType<{ className?: string }>;
  onClick: () => void;
  disabled?: boolean;
  tone?: 'indigo' | 'emerald';
}

export interface ErpToolbarDeleteConfig {
  label?: string;
  confirmLabel?: string;
  onDelete: () => void;
  disabled?: boolean;
}

export interface ErpToolbarPrevNext {
  hasPrev: boolean;
  hasNext: boolean;
  onPrev: () => void;
  onNext: () => void;
  counterText?: string;
}

interface ErpDocToolbarProps {
  viewItems?: ErpDropdownItem[];
  createItems?: ErpDropdownItem[];
  actionItems?: ErpDropdownItem[];
  primaryAction?: ErpToolbarPrimaryCta;
  onPrint?: () => void;
  printLabel?: string;
  sendMenuNode?: React.ReactNode;
  prevNext?: ErpToolbarPrevNext;
  moreItems?: ErpDropdownItem[];
  deleteConfig?: ErpToolbarDeleteConfig;
  sidebarOpen?: boolean;
  onToggleSidebar?: () => void;
  onClose: () => void;
  isAr: boolean;
}

type OpenMenuKey = 'view' | 'create' | 'actions' | 'more' | null;

interface MenuCoords {
  top: number;
  left: number;
  width: number;
}

export const ErpDocToolbar: React.FC<ErpDocToolbarProps> = ({
  viewItems = [],
  createItems = [],
  actionItems = [],
  primaryAction,
  onPrint,
  printLabel,
  sendMenuNode,
  prevNext,
  moreItems = [],
  deleteConfig,
  sidebarOpen,
  onToggleSidebar,
  onClose,
  isAr
}) => {
  const [openMenu, setOpenMenu] = useState<OpenMenuKey>(null);
  const [menuCoords, setMenuCoords] = useState<MenuCoords | null>(null);
  const [pendingDelete, setPendingDelete] = useState(false);
  const [pendingItemId, setPendingItemId] = useState<string | null>(null);

  const viewBtnRef = useRef<HTMLButtonElement | null>(null);
  const createBtnRef = useRef<HTMLButtonElement | null>(null);
  const actionsBtnRef = useRef<HTMLButtonElement | null>(null);
  const moreBtnRef = useRef<HTMLButtonElement | null>(null);
  const menuPortalRef = useRef<HTMLDivElement | null>(null);

  const getBtnRef = (key: OpenMenuKey) => {
    if (key === 'view') return viewBtnRef.current;
    if (key === 'create') return createBtnRef.current;
    if (key === 'actions') return actionsBtnRef.current;
    if (key === 'more') return moreBtnRef.current;
    return null;
  };

  const computeMenuCoords = useCallback(
    (key: OpenMenuKey, itemCount: number): MenuCoords | null => {
      const btn = getBtnRef(key);
      if (!btn) return null;
      const rect = btn.getBoundingClientRect();
      const width = key === 'more' ? 215 : 228;
      const estHeight = Math.max(90, itemCount * 38 + 20);
      const vw = window.innerWidth;
      const vh = window.innerHeight;

      let left = isAr ? rect.right - width : rect.left;
      if (left < 8) left = Math.max(8, rect.left);
      if (left + width > vw - 8) left = Math.max(8, vw - width - 8);

      let top = rect.bottom + 5;
      if (top + estHeight > vh - 8 && rect.top > estHeight + 12) {
        top = rect.top - estHeight - 5;
      }
      return { top, left, width };
    },
    [isAr]
  );

  const allMoreItems: ErpDropdownItem[] = [
    ...moreItems,
    ...(onToggleSidebar
      ? [
          {
            id: '__toggle_sidebar',
            label: sidebarOpen
              ? isAr
                ? 'إخفاء اللوحة الجانبية'
                : 'Hide Side Panel'
              : isAr
              ? 'إظهار اللوحة الجانبية'
              : 'Show Side Panel',
            icon: sidebarOpen ? PanelLeftClose : PanelLeftOpen,
            onClick: onToggleSidebar,
            dividerBefore: moreItems.length > 0
          }
        ]
      : [])
  ];

  const getActiveItems = (key: OpenMenuKey): ErpDropdownItem[] => {
    if (key === 'view') return viewItems;
    if (key === 'create') return createItems;
    if (key === 'actions') return actionItems;
    if (key === 'more') return allMoreItems;
    return [];
  };

  useLayoutEffect(() => {
    if (!openMenu) return;
    const count = getActiveItems(openMenu).length + (openMenu === 'actions' && deleteConfig ? 1 : 0);
    const coords = computeMenuCoords(openMenu, count);
    if (coords) setMenuCoords(coords);
  }, [openMenu, computeMenuCoords]);

  useEffect(() => {
    if (!openMenu) {
      setPendingDelete(false);
      setPendingItemId(null);
      return;
    }

    const handleReposition = () => {
      const count = getActiveItems(openMenu).length + (openMenu === 'actions' && deleteConfig ? 1 : 0);
      const coords = computeMenuCoords(openMenu, count);
      if (coords) setMenuCoords(coords);
    };

    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      const btn = getBtnRef(openMenu);
      if (btn?.contains(target) || menuPortalRef.current?.contains(target)) return;
      setOpenMenu(null);
    };

    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenu(null);
    };

    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [openMenu, computeMenuCoords]);

  useEffect(() => {
    setPendingItemId(null);
    setPendingDelete(false);
    setOpenMenu(null);
  }, [deleteConfig?.label]);

  const toggleMenu = (key: OpenMenuKey) => (e: React.MouseEvent) => {
    e.stopPropagation();
    if (openMenu === key) {
      setOpenMenu(null);
      return;
    }
    const count = getActiveItems(key).length + (key === 'actions' && deleteConfig ? 1 : 0);
    const coords = computeMenuCoords(key, count);
    if (coords) setMenuCoords(coords);
    setOpenMenu(key);
  };

  const activeItems = getActiveItems(openMenu);
  const showActionsMenu = actionItems.length > 0 || Boolean(deleteConfig);
  const showMoreMenu = allMoreItems.length > 0;
  const PrimaryIcon = primaryAction?.icon;

  return (
    <div
      data-dt-header-actions="true"
      className="flex flex-wrap items-center justify-end gap-1.5 shrink-0"
    >
      {/* View Dropdown (عرض) */}
      {viewItems.length > 0 && (
        <button
          ref={viewBtnRef}
          type="button"
          onClick={toggleMenu('view')}
          aria-expanded={openMenu === 'view'}
          aria-haspopup="menu"
          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap"
        >
          <Eye className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
          <span>{isAr ? 'عرض' : 'View'}</span>
          <ChevronsUpDown className="w-3 h-3 text-slate-400" />
        </button>
      )}

      {/* Create Dropdown (إنشاء - Dark Primary Pill matching ERPNext reference) */}
      {createItems.length > 0 && (
        <button
          ref={createBtnRef}
          type="button"
          onClick={toggleMenu('create')}
          aria-expanded={openMenu === 'create'}
          aria-haspopup="menu"
          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white dark:text-slate-900 bg-slate-900 dark:bg-white hover:bg-slate-800 dark:hover:bg-slate-100 rounded-lg shadow-xs transition-colors whitespace-nowrap"
        >
          <FilePlus2 className="w-3.5 h-3.5" />
          <span>{isAr ? 'إنشاء' : 'Create'}</span>
          <ChevronsUpDown className="w-3 h-3 opacity-80" />
        </button>
      )}

      {/* Actions Dropdown (الإجراءات) */}
      {showActionsMenu && (
        <button
          ref={actionsBtnRef}
          type="button"
          onClick={toggleMenu('actions')}
          aria-expanded={openMenu === 'actions'}
          aria-haspopup="menu"
          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap"
        >
          <Wrench className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
          <span>{isAr ? 'الإجراءات' : 'Actions'}</span>
          <ChevronsUpDown className="w-3 h-3 text-slate-400" />
        </button>
      )}

      {/* Primary Quick Action (e.g. اعتماد / تأكيد on Draft) */}
      {primaryAction && (
        <button
          type="button"
          disabled={primaryAction.disabled}
          onClick={primaryAction.onClick}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white rounded-lg shadow-xs transition-colors whitespace-nowrap disabled:opacity-50 ${
            primaryAction.tone === 'emerald'
              ? 'bg-emerald-600 hover:bg-emerald-700'
              : 'bg-indigo-600 hover:bg-indigo-700'
          }`}
        >
          {PrimaryIcon && <PrimaryIcon className="w-3.5 h-3.5" />}
          <span>{primaryAction.label}</span>
        </button>
      )}

      {/* Print + Organized Send Menu */}
      {onPrint && (
        <button
          type="button"
          onClick={onPrint}
          title={printLabel || (isAr ? 'معاينة وطباعة المستند' : 'Print Preview')}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap"
        >
          <Printer className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300" />
          <span className="hidden sm:inline">{printLabel || (isAr ? 'طباعة' : 'Print')}</span>
        </button>
      )}

      {sendMenuNode}

      {/* Prev / Next Record Navigation */}
      {prevNext && (
        <div
          className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 overflow-hidden"
          title={prevNext.counterText}
        >
          <button
            type="button"
            disabled={!prevNext.hasPrev}
            onClick={prevNext.onPrev}
            aria-label={isAr ? 'السجل السابق' : 'Previous record'}
            className="p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-30 disabled:pointer-events-none transition-colors"
          >
            {isAr ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
          </button>
          <span className="w-px h-4 bg-slate-200 dark:bg-slate-700" />
          <button
            type="button"
            disabled={!prevNext.hasNext}
            onClick={prevNext.onNext}
            aria-label={isAr ? 'السجل التالي' : 'Next record'}
            className="p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-30 disabled:pointer-events-none transition-colors"
          >
            {isAr ? <ChevronLeft className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
          </button>
        </div>
      )}

      {/* Overflow Menu (...) */}
      {showMoreMenu && (
        <button
          ref={moreBtnRef}
          type="button"
          onClick={toggleMenu('more')}
          aria-expanded={openMenu === 'more'}
          aria-haspopup="menu"
          aria-label={isAr ? 'المزيد من الخيارات' : 'More options'}
          className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
        >
          <MoreHorizontal className="w-4 h-4" />
        </button>
      )}

      {/* Header X Close button (DocTypeFullPageManager detects this and anchors Full Page dock before it) */}
      <button
        type="button"
        onClick={onClose}
        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-700/60 transition-colors shrink-0"
        aria-label={isAr ? 'إغلاق' : 'Close'}
      >
        <X className="w-4 h-4" />
      </button>

      {/* Dropdown Portal */}
      {openMenu &&
        menuCoords &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuPortalRef}
            role="menu"
            dir={isAr ? 'rtl' : 'ltr'}
            style={{
              position: 'fixed',
              top: menuCoords.top,
              left: menuCoords.left,
              width: menuCoords.width,
              zIndex: 120
            }}
            onClick={e => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl p-1.5 space-y-0.5"
          >
            {activeItems.map((item, idx) => {
              const Icon = item.icon;
              const isConfirmingItem = pendingItemId === item.id && Boolean(item.confirmText);
              return (
                <React.Fragment key={item.id}>
                  {item.dividerBefore && idx > 0 && (
                    <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
                  )}
                  {isConfirmingItem ? (
                    <div className="p-2 rounded-lg bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 space-y-1.5">
                      <div className="text-[11px] font-bold text-rose-700 dark:text-rose-300">
                        {item.confirmText}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setPendingItemId(null);
                            setOpenMenu(null);
                            item.onClick();
                          }}
                          className="flex-1 px-2 py-1 rounded bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold"
                        >
                          {item.confirmYesLabel || (isAr ? 'نعم، تأكيد' : 'Yes, Confirm')}
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingItemId(null)}
                          className="px-2 py-1 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-[11px]"
                        >
                          {isAr ? 'تراجع' : 'Keep'}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      role="menuitem"
                      disabled={item.disabled}
                      onClick={() => {
                        if (item.confirmText) {
                          setPendingDelete(false);
                          setPendingItemId(item.id);
                          return;
                        }
                        setOpenMenu(null);
                        item.onClick();
                      }}
                      className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs font-medium text-start transition-colors disabled:opacity-40 disabled:pointer-events-none ${
                        item.danger
                          ? 'text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/50'
                          : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        {Icon && <Icon className="w-3.5 h-3.5 shrink-0 opacity-80" />}
                        <span className="truncate">{item.label}</span>
                      </span>
                      {item.badge !== undefined && (
                        <span className="px-1.5 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 font-mono text-[10px] font-semibold">
                          {item.badge}
                        </span>
                      )}
                    </button>
                  )}
                </React.Fragment>
              );
            })}

            {openMenu === 'actions' && deleteConfig && (
              <>
                {activeItems.length > 0 && (
                  <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
                )}
                {!pendingDelete ? (
                  <button
                    type="button"
                    role="menuitem"
                    disabled={deleteConfig.disabled}
                    onClick={() => {
                      setPendingItemId(null);
                      setPendingDelete(true);
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 disabled:opacity-40 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5 shrink-0" />
                    <span>{deleteConfig.label || (isAr ? 'حذف المستند' : 'Delete')}</span>
                  </button>
                ) : (
                  <div className="p-2 rounded-lg bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 space-y-1.5">
                    <div className="text-[11px] font-bold text-rose-700 dark:text-rose-300">
                      {isAr ? 'تأكيد حذف هذا المستند نهائياً؟' : 'Confirm permanent delete?'}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setPendingDelete(false);
                          setOpenMenu(null);
                          deleteConfig.onDelete();
                        }}
                        className="flex-1 px-2 py-1 rounded bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold"
                      >
                        {deleteConfig.confirmLabel || (isAr ? 'نعم، احذف' : 'Yes, Delete')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingDelete(false)}
                        className="px-2 py-1 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-[11px]"
                      >
                        {isAr ? 'تراجع' : 'Keep'}
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>,
          document.body
        )}
    </div>
  );
};

export interface ErpSidebarLinkChip {
  id: string;
  label: string;
  tone?: 'sky' | 'indigo' | 'emerald' | 'rose' | 'slate';
  onClick?: () => void;
}

interface ErpDocSidebarProps {
  open: boolean;
  title: string;
  docNumber?: string;
  statusBadge?: React.ReactNode;
  isLocked: boolean;
  onPrint?: () => void;
  attachmentsCount: number;
  linkedChips?: ErpSidebarLinkChip[];
  createdByName?: string;
  createdAt?: string;
  docDate?: string;
  isAr: boolean;
}

export const ErpDocSidebar: React.FC<ErpDocSidebarProps> = ({
  open,
  title,
  docNumber,
  statusBadge,
  isLocked,
  onPrint,
  attachmentsCount,
  linkedChips = [],
  createdByName,
  createdAt,
  docDate,
  isAr
}) => {
  if (!open) return null;

  const formattedDate = createdAt ? createdAt.split('T')[0] : docDate || '';
  const chipToneClass = (tone?: ErpSidebarLinkChip['tone']) => {
    if (tone === 'sky') {
      return 'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800 hover:bg-sky-100';
    }
    if (tone === 'emerald') {
      return 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100';
    }
    if (tone === 'rose') {
      return 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800 hover:bg-rose-100';
    }
    if (tone === 'indigo') {
      return 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100';
    }
    return 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100';
  };

  return (
    <aside className="w-full md:w-64 shrink-0 border-b md:border-b-0 md:border-e border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-4 space-y-4">
      {/* Top Identity Header (matches ERPNext screenshot) */}
      <div className="space-y-1.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
              {title || (isAr ? 'مستند جديد' : 'New Document')}
            </div>
            {docNumber && (
              <div className="text-xs font-mono font-semibold text-slate-500 dark:text-slate-400 mt-0.5">
                {docNumber}
              </div>
            )}
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {onPrint && (
              <button
                type="button"
                onClick={onPrint}
                title={isAr ? 'طباعة' : 'Print'}
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors"
              >
                <Printer className="w-3.5 h-3.5" />
              </button>
            )}
            <span
              title={isLocked ? (isAr ? 'مستند مقفل' : 'Locked') : (isAr ? 'قابل للتعديل' : 'Editable')}
              className={`p-1.5 rounded-lg ${
                isLocked
                  ? 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50'
                  : 'text-slate-400 bg-slate-100 dark:bg-slate-800'
              }`}
            >
              <Lock className="w-3.5 h-3.5" />
            </span>
          </div>
        </div>
        {statusBadge && <div className="pt-1">{statusBadge}</div>}
      </div>

      {/* Metadata Rows matching ERPNext */}
      <div className="border-t border-slate-200/80 dark:border-slate-800 pt-3 space-y-3 text-xs">
        <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
          <span className="flex items-center gap-2 font-medium">
            <Paperclip className="w-3.5 h-3.5 text-slate-400" />
            <span>{isAr ? 'المرفقات' : 'Attachments'}</span>
          </span>
          <span className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-mono text-[11px] font-bold">
            {attachmentsCount}
          </span>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
            <span className="flex items-center gap-2 font-medium">
              <Link2 className="w-3.5 h-3.5 text-slate-400" />
              <span>{isAr ? 'المستندات المرتبطة' : 'Connections'}</span>
            </span>
            <span className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-mono text-[11px] font-bold">
              {linkedChips.length}
            </span>
          </div>
          {linkedChips.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {linkedChips.map(chip => (
                <button
                  key={chip.id}
                  type="button"
                  onClick={chip.onClick}
                  className={`px-2 py-0.5 rounded-md border text-[11px] font-semibold transition-colors ${chipToneClass(
                    chip.tone
                  )}`}
                >
                  {chip.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Audit Block matching ERPNext bottom sidebar */}
      <div className="border-t border-slate-200/80 dark:border-slate-800 pt-3 space-y-2 text-[11px] text-slate-500 dark:text-slate-400">
        {createdByName && (
          <div className="flex items-start gap-2">
            <UserCheck className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold text-slate-700 dark:text-slate-300">
                {isAr ? `تم إنشاؤه بواسطة ${createdByName}` : `Created by ${createdByName}`}
              </div>
              {formattedDate && <div className="font-mono text-[10px] mt-0.5">{formattedDate}</div>}
            </div>
          </div>
        )}
        {formattedDate && !createdByName && (
          <div className="flex items-center gap-2">
            <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="font-mono">{formattedDate}</span>
          </div>
        )}
      </div>
    </aside>
  );
};

interface ErpDocLockBannerProps {
  status?: string;
  isAr: boolean;
  onAmend?: () => void;
  amendLabel?: string;
}

export const ErpDocLockBanner: React.FC<ErpDocLockBannerProps> = ({
  status,
  isAr,
  onAmend,
  amendLabel
}) => {
  if (!status || status === 'draft') return null;
  const isCancelled = status === 'cancelled';

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border text-xs ${
        isCancelled
          ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
          : 'bg-amber-50 dark:bg-amber-950/35 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200'
      }`}
    >
      <div className="flex items-center gap-2 font-semibold">
        {isCancelled ? <Ban className="w-4 h-4 shrink-0" /> : <Lock className="w-4 h-4 shrink-0" />}
        <span>
          {isCancelled
            ? isAr
              ? 'هذا المستند ملغي ومقفل ولا يمكن التعديل عليه أو إعادة حفظه.'
              : 'This document is cancelled and locked from further editing.'
            : isAr
            ? 'هذا المستند معتمد ومقفل للحفاظ على دقة المخزون والحسابات — للتصحيح اضغط «إلغاء» ثم أنشئ نسخة معدلة.'
            : 'This document is submitted and locked. Cancel first and create an amended draft to make changes.'}
        </span>
      </div>
      {isCancelled && onAmend && (
        <button
          type="button"
          onClick={onAmend}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-slate-100 text-[11px] font-bold transition-colors shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{amendLabel || (isAr ? 'إنشاء نسخة معدلة (مسودة)' : 'Amend as New Draft')}</span>
        </button>
      )}
    </div>
  );
};
