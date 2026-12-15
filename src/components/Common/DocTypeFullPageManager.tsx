import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, Check, Maximize2, Minimize2, Save, Trash2, X } from 'lucide-react';
import { useErp } from '../../context/ErpContext';

interface DetectedSaveAction {
  key: string;
  label: string;
  variant: 'primary' | 'secondary' | 'rose' | 'emerald';
  disabled: boolean;
  element: HTMLButtonElement;
}

interface ActiveModalState {
  uid: string;
  isFullPage: boolean;
  host: HTMLElement;
  headerHost: HTMLElement | null;
  saveActions: DetectedSaveAction[];
  closeLabel: string;
  hasCloseTarget: boolean;
}

interface FooterTarget {
  container: HTMLElement;
  footerEl: HTMLElement | null;
  isStandalone: boolean;
}

interface HeaderSlot {
  headerEl: HTMLElement;
  slotParent: HTMLElement;
  beforeNode: HTMLElement | null;
  actionsContainer: HTMLElement | null;
  xButton: HTMLButtonElement | null;
}

interface ModalDirtyTracker {
  uid: string;
  baseline: string | null;
  userInteracted: boolean;
  hasEditableForm: boolean;
  baselineTimerId: number | null;
}

interface UnsavedPromptState {
  uid: string;
  targetCloseEl: HTMLElement | null;
  saveEl: HTMLButtonElement | null;
}

const PRINT_ELEMENT_SELECTOR =
  '#printable-document, #printable-invoice, #printable-pos-receipt, #printable-export-sheet, #printable-slip, #printable-report, #printable-pos-report';

const isPrintPreviewOverlay = (el: HTMLElement): boolean => {
  if (el.dataset.printModal === 'true') return true;
  if (typeof el.className === 'string' && el.className.includes('print:bg-white')) return true;
  return Boolean(el.querySelector(PRINT_ELEMENT_SELECTOR));
};

const isEligibleDocTypeZIndex = (zIndex: number): boolean =>
  (zIndex >= 30 && zIndex <= 85) || zIndex === 105;

const isVisibleElement = (el: HTMLElement): boolean => {
  const s = window.getComputedStyle(el);
  return s.display !== 'none' && s.visibility !== 'hidden';
};

const hasReactOnClick = (el: HTMLElement): boolean =>
  Object.keys(el).some(k => {
    if (!k.startsWith('__reactProps')) return false;
    const props = (el as unknown as Record<string, unknown>)[k] as Record<string, unknown> | undefined;
    return Boolean(props && typeof props.onClick === 'function');
  });

const findDialogPanel = (backdrop: HTMLElement): HTMLElement | null => {
  for (const child of Array.from(backdrop.children)) {
    if (!(child instanceof HTMLElement)) continue;
    if (child.getAttribute('aria-hidden') === 'true') continue;
    if (child.dataset.dtDock === 'true' || child.dataset.dtUnsavedDialog === 'true') continue;

    const childStyle = window.getComputedStyle(child);
    if (
      childStyle.display === 'none' ||
      childStyle.visibility === 'hidden' ||
      childStyle.position === 'fixed'
    ) {
      continue;
    }

    const rect = child.getBoundingClientRect();
    if (rect.width < 260 || rect.height < 160) continue;

    const classStr = typeof child.className === 'string' ? child.className : '';
    if (child.dataset.dtDialog !== 'true' && classStr.includes('max-w-none')) {
      continue;
    }

    const hasInteractiveForm = Boolean(child.querySelector('form, input, select, textarea, table'));
    const hasRichActions = rect.height >= 240 && child.querySelectorAll('button').length >= 2;
    if (!hasInteractiveForm && !hasRichActions) continue;

    return child;
  }
  return null;
};

const isActionFooterDiv = (el: HTMLElement): boolean => {
  if (el.tagName !== 'DIV') return false;
  if (el.dataset.dtDock === 'true' || el.dataset.dtHeaderDock === 'true') return false;
  if (el.getAttribute('aria-hidden') === 'true') return false;
  if (!isVisibleElement(el)) return false;

  const style = window.getComputedStyle(el);
  if (style.position === 'fixed') return false;

  const buttons = Array.from(el.querySelectorAll('button')).filter(
    btn => btn instanceof HTMLElement && !btn.closest('[data-dt-dock="true"]') && isVisibleElement(btn)
  );
  if (buttons.length === 0) return false;

  if (el.querySelector('h1, h2, h3, h4')) return false;
  if (el.querySelector('table, form, input:not([type="checkbox"]), select, textarea')) return false;

  return true;
};

const findLastActionFooterIn = (parent: HTMLElement): HTMLElement | null => {
  const children = Array.from(parent.children);
  for (let i = children.length - 1; i >= 0; i--) {
    const child = children[i];
    if (!(child instanceof HTMLElement)) continue;
    if (child.dataset.dtDock === 'true') continue;
    if (!isVisibleElement(child)) continue;
    if (window.getComputedStyle(child).position === 'fixed') continue;
    if (isActionFooterDiv(child)) {
      return child;
    }
    if (
      child.tagName === 'FORM' ||
      child.tagName === 'TABLE' ||
      child.querySelector('table, input:not([type="checkbox"]), select, textarea') ||
      (typeof child.className === 'string' && child.className.includes('overflow-y-auto'))
    ) {
      break;
    }
  }
  return null;
};

const findFooterContainer = (dialog: HTMLElement): FooterTarget => {
  const directDialogFooter = findLastActionFooterIn(dialog);
  if (directDialogFooter) {
    return { container: directDialogFooter, footerEl: directDialogFooter, isStandalone: false };
  }

  const forms = Array.from(dialog.querySelectorAll('form')).filter(
    f => f instanceof HTMLElement && isVisibleElement(f) && window.getComputedStyle(f).position !== 'fixed'
  );
  const primaryForm = forms[0] || null;
  if (primaryForm) {
    const formFooter = findLastActionFooterIn(primaryForm);
    if (formFooter) {
      return { container: formFooter, footerEl: formFooter, isStandalone: false };
    }
  }

  const scrollDivs = Array.from(dialog.children).filter(
    (c): c is HTMLElement =>
      c instanceof HTMLElement &&
      c.tagName === 'DIV' &&
      typeof c.className === 'string' &&
      c.className.includes('overflow-y-auto') &&
      isVisibleElement(c)
  );
  for (const scrollDiv of scrollDivs) {
    const scrollFooter = findLastActionFooterIn(scrollDiv);
    if (scrollFooter) {
      return { container: scrollFooter, footerEl: scrollFooter, isStandalone: false };
    }
  }

  if (primaryForm) {
    return { container: primaryForm, footerEl: null, isStandalone: true };
  }
  if (scrollDivs.length > 0) {
    return { container: scrollDivs[scrollDivs.length - 1], footerEl: null, isStandalone: true };
  }
  return { container: dialog, footerEl: null, isStandalone: true };
};

const findHeaderBar = (dialog: HTMLElement): HTMLElement | null => {
  for (const child of Array.from(dialog.children)) {
    if (!(child instanceof HTMLElement)) continue;
    if (child.dataset.dtDock === 'true' || child.dataset.dtFooter === 'true') continue;
    if (child.tagName === 'FORM' || child.tagName === 'TABLE') continue;
    if (!isVisibleElement(child)) continue;
    return child;
  }
  return null;
};

const findHeaderCloseXButton = (topRow: HTMLElement): HTMLButtonElement | null => {
  const buttons = Array.from(topRow.querySelectorAll<HTMLButtonElement>('button')).filter(
    b =>
      !b.closest('[data-dt-header-dock="true"]') &&
      !b.closest('[data-dt-dock="true"]') &&
      isVisibleElement(b)
  );

  for (let i = buttons.length - 1; i >= 0; i--) {
    const btn = buttons[i];
    const aria = (btn.getAttribute('aria-label') || '').trim();
    if (/^(close|إغلاق|اغلاق|dismiss)$/i.test(aria)) {
      return btn;
    }
    const svg = btn.querySelector('svg');
    if (svg) {
      const cls = svg.getAttribute('class') || '';
      const txt = (btn.textContent || '').trim();
      if (cls.includes('lucide-x') || (txt === '' && i === buttons.length - 1)) {
        return btn;
      }
    }
  }
  return null;
};

const inspectHeaderSlot = (dialog: HTMLElement): HeaderSlot | null => {
  const headerEl = findHeaderBar(dialog);
  if (!headerEl) return null;

  const headerStyle = window.getComputedStyle(headerEl);
  let topRow: HTMLElement = headerEl;
  if (!headerStyle.display.includes('flex') || headerStyle.flexDirection === 'column') {
    const flexChild = Array.from(headerEl.children).find(
      (c): c is HTMLElement =>
        c instanceof HTMLElement &&
        isVisibleElement(c) &&
        window.getComputedStyle(c).display.includes('flex') &&
        window.getComputedStyle(c).flexDirection !== 'column'
    );
    if (flexChild) {
      topRow = flexChild;
    }
  }

  const xButton = findHeaderCloseXButton(topRow);
  if (xButton && xButton.parentElement && xButton.parentElement !== topRow) {
    const parentStyle = window.getComputedStyle(xButton.parentElement);
    if (parentStyle.display.includes('flex')) {
      return {
        headerEl,
        slotParent: xButton.parentElement,
        beforeNode: xButton,
        actionsContainer: xButton.parentElement,
        xButton
      };
    }
  }

  if (xButton && xButton.parentElement === topRow) {
    return {
      headerEl,
      slotParent: topRow,
      beforeNode: xButton,
      actionsContainer: null,
      xButton
    };
  }

  return {
    headerEl,
    slotParent: topRow,
    beforeNode: null,
    actionsContainer: null,
    xButton: null
  };
};

const SAVE_TEXT_RE =
  /(save|submit|post|issue|draft|confirm|create|حفظ|اعتماد|ترحيل|إصدار|تأكيد|تنفيذ|إنشاء)/i;
const CLOSE_TEXT_RE =
  /^(close|cancel|discard|back|keep editing|إغلاق|إلغاء|تراجع|رجوع|عودة|إغلاق السند)$/i;
const NON_SAVE_TEXT_RE = /(close|cancel|delete|remove|print|export|إغلاق|إلغاء|حذف|طباعة|تصدير|تراجع)/i;

const inspectFooterActions = (
  dialog: HTMLElement,
  footerEl: HTMLElement | null
): {
  saveActions: DetectedSaveAction[];
  footerSaveButtons: HTMLButtonElement[];
  footerCloseBtn: HTMLButtonElement | null;
  closeLabel: string;
} => {
  const scope = footerEl || dialog.querySelector('form');
  if (!scope) {
    return { saveActions: [], footerSaveButtons: [], footerCloseBtn: null, closeLabel: '' };
  }

  const buttons = Array.from(scope.querySelectorAll<HTMLButtonElement>('button')).filter(
    btn =>
      !btn.closest('[data-dt-dock="true"]') &&
      !btn.closest('[data-dt-header-dock="true"]') &&
      window.getComputedStyle(btn).display !== 'none'
  );

  const saveButtons: HTMLButtonElement[] = [];
  let footerCloseBtn: HTMLButtonElement | null = null;

  for (const btn of buttons) {
    const txt = (btn.textContent || '').replace(/\s+/g, ' ').trim();
    if (btn.type === 'submit') {
      saveButtons.push(btn);
      continue;
    }
    if (footerEl && CLOSE_TEXT_RE.test(txt)) {
      footerCloseBtn = btn;
      continue;
    }
    if (footerEl && SAVE_TEXT_RE.test(txt) && !NON_SAVE_TEXT_RE.test(txt)) {
      saveButtons.push(btn);
    }
  }

  const saveActions: DetectedSaveAction[] = saveButtons.map((btn, idx) => {
    const label = (btn.textContent || '').replace(/\s+/g, ' ').trim() || 'Save';
    const cls = typeof btn.className === 'string' ? btn.className : '';
    let variant: DetectedSaveAction['variant'] = 'primary';
    if (cls.includes('bg-rose-')) variant = 'rose';
    else if (cls.includes('bg-emerald-')) variant = 'emerald';
    else if (
      btn.type !== 'submit' &&
      !cls.includes('bg-indigo-') &&
      idx < saveButtons.length - 1
    ) {
      variant = 'secondary';
    }
    return {
      key: `${idx}:${label}`,
      label,
      variant,
      disabled: btn.disabled,
      element: btn
    };
  });

  const closeLabel = footerCloseBtn
    ? (footerCloseBtn.textContent || '').replace(/\s+/g, ' ').trim()
    : '';

  return { saveActions, footerSaveButtons: saveButtons, footerCloseBtn, closeLabel };
};

const isTransientNoticeOrConfirm = (el: HTMLElement): boolean => {
  if (
    el.closest('[data-dt-dock="true"]') ||
    el.closest('[data-dt-header-dock="true"]') ||
    el.closest('[data-dt-footer="true"]') ||
    el.closest('[data-dt-unsaved-dialog="true"]')
  ) {
    return true;
  }
  const cls = typeof el.className === 'string' ? el.className : '';
  if (
    cls.includes('bg-emerald-50') ||
    cls.includes('bg-rose-50') ||
    cls.includes('bg-amber-50')
  ) {
    // Ignore transient save confirmation, error alerts, or inline delete confirmations
    return Boolean(el.closest('[data-dt-header="true"]')) || Boolean(el.querySelector('svg'));
  }
  return false;
};

const captureDialogSnapshot = (dialog: HTMLElement): string => {
  const parts: string[] = [];

  const controls = dialog.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(
    'input, select, textarea'
  );
  controls.forEach(ctrl => {
    if (isTransientNoticeOrConfirm(ctrl)) return;
    if (ctrl instanceof HTMLInputElement) {
      if (ctrl.type === 'file') {
        const files = ctrl.files ? Array.from(ctrl.files).map(f => `${f.name}:${f.size}`).join(',') : '';
        parts.push(`F:${files}`);
      } else if (ctrl.type === 'checkbox' || ctrl.type === 'radio') {
        parts.push(`C:${ctrl.name || ''}:${ctrl.value}:${ctrl.checked ? 1 : 0}:${ctrl.disabled ? 1 : 0}`);
      } else {
        parts.push(`I:${ctrl.type}:${ctrl.name || ctrl.placeholder || ''}:${ctrl.value}:${ctrl.disabled ? 1 : 0}`);
      }
    } else if (ctrl instanceof HTMLSelectElement) {
      parts.push(`S:${ctrl.name || ''}:${ctrl.value}:${ctrl.disabled ? 1 : 0}`);
    } else {
      parts.push(`T:${ctrl.name || ctrl.placeholder || ''}:${ctrl.value}:${ctrl.disabled ? 1 : 0}`);
    }
  });

  // Capture non-input state inside forms & SelectOrAdd / PartySearchSelect / toggles
  const bodyButtons = dialog.querySelectorAll<HTMLButtonElement>('button');
  bodyButtons.forEach(btn => {
    if (isTransientNoticeOrConfirm(btn)) return;
    if (
      btn.closest('[data-dt-header-actions="true"]') ||
      btn.dataset.dtHeaderX === 'true'
    ) {
      return;
    }
    const inHeader = Boolean(btn.closest('[data-dt-header="true"]'));
    if (inHeader && !btn.closest('[data-dt-select-control], select, .flex-1')) {
      return;
    }
    const cls = typeof btn.className === 'string' ? btn.className : '';
    const isSelectedToken =
      cls.includes('bg-indigo-600') ||
      cls.includes('bg-emerald-600') ||
      cls.includes('bg-rose-600') ||
      cls.includes('bg-sky-600') ||
      cls.includes('text-indigo-600') ||
      btn.getAttribute('aria-pressed') === 'true' ||
      btn.getAttribute('aria-checked') === 'true'
        ? '1'
        : '0';
    const txt = (btn.textContent || '').replace(/\s+/g, ' ').trim();
    if (txt) {
      parts.push(`B:${txt}:${isSelectedToken}`);
    }
  });

  const rowsCount = dialog.querySelectorAll('tbody tr').length;
  parts.push(`R:${rowsCount}`);

  return parts.join('|');
};

const findValidationBlockingNode = (dialog: HTMLElement): HTMLElement | null => {
  const invalid = dialog.querySelector<HTMLElement>(':invalid');
  if (invalid && isVisibleElement(invalid)) return invalid;

  const alerts = dialog.querySelectorAll<HTMLElement>(
    '[class*="bg-rose-50"], [class*="bg-red-50"]'
  );
  for (const el of Array.from(alerts)) {
    if (el.closest('[data-dt-header="true"]')) continue; // skip header inline confirm-delete
    if (isVisibleElement(el) && (el.textContent || '').trim().length > 0) {
      return el;
    }
  }
  return null;
};

export const DocTypeFullPageManager: React.FC = () => {
  const { language, docTypeFullPage } = useErp();
  const isAr = language === 'ar';

  const [activeModal, setActiveModal] = useState<ActiveModalState | null>(null);
  const [justSavedUid, setJustSavedUid] = useState<string | null>(null);
  const [unsavedPrompt, setUnsavedPrompt] = useState<UnsavedPromptState | null>(null);

  const overridesRef = useRef<Map<string, boolean>>(new Map());
  const uidCounterRef = useRef(0);
  const globalFullPageRef = useRef(docTypeFullPage);
  const activeModalRef = useRef<ActiveModalState | null>(null);
  const unsavedPromptRef = useRef<UnsavedPromptState | null>(null);
  const bypassCloseGuardRef = useRef(false);

  const trackerMapRef = useRef<Map<string, ModalDirtyTracker>>(new Map());
  const savedBadgeTimerRef = useRef<number | null>(null);

  const activeDockRef = useRef<{
    dialog: HTMLElement;
    container: HTMLElement;
    footerEl: HTMLElement | null;
    host: HTMLElement;
    headerEl: HTMLElement | null;
    headerSlotParent: HTMLElement | null;
    headerHost: HTMLElement | null;
    headerXBtn: HTMLButtonElement | null;
    headerActionsContainer: HTMLElement | null;
    footerCloseBtn: HTMLButtonElement | null;
    footerSaveButtons: HTMLButtonElement[];
    isStandalone: boolean;
  } | null>(null);
  const rafRef = useRef<number | null>(null);

  globalFullPageRef.current = docTypeFullPage;
  activeModalRef.current = activeModal;
  unsavedPromptRef.current = unsavedPrompt;

  const detachCurrentDock = useCallback(() => {
    const prev = activeDockRef.current;
    if (!prev) return;
    if (prev.footerEl && prev.footerEl.hasAttribute('data-dt-footer')) {
      prev.footerEl.removeAttribute('data-dt-footer');
    }
    if (prev.headerEl && prev.headerEl.hasAttribute('data-dt-header')) {
      prev.headerEl.removeAttribute('data-dt-header');
    }
    if (prev.host.isConnected) {
      prev.host.remove();
    }
    if (prev.headerHost && prev.headerHost.isConnected) {
      prev.headerHost.remove();
    }
    activeDockRef.current = null;
  }, []);

  const scheduleRebaselineAfterSave = useCallback(
    (uid: string, showSavedBadge: boolean) => {
      window.setTimeout(() => {
        const modalEl = document.querySelector<HTMLElement>(`[data-dt-uid="${uid}"]`);
        if (!modalEl) return;
        const dialog = findDialogPanel(modalEl);
        if (!dialog || !dialog.isConnected) return;

        const blocking = findValidationBlockingNode(dialog);
        if (blocking) {
          blocking.scrollIntoView({ behavior: 'smooth', block: 'center' });
          if (typeof (blocking as HTMLInputElement).reportValidity === 'function') {
            (blocking as HTMLInputElement).reportValidity();
          }
          return;
        }

        const tracker = trackerMapRef.current.get(uid);
        if (tracker) {
          tracker.baseline = captureDialogSnapshot(dialog);
          tracker.userInteracted = false;
        }
        if (showSavedBadge) {
          setJustSavedUid(uid);
          if (savedBadgeTimerRef.current !== null) {
            window.clearTimeout(savedBadgeTimerRef.current);
          }
          savedBadgeTimerRef.current = window.setTimeout(() => {
            setJustSavedUid(curr => (curr === uid ? null : curr));
          }, 2600);
        }
      }, 140);
    },
    []
  );

  const scanDom = useCallback(() => {
    const candidates = Array.from(document.querySelectorAll<HTMLElement>('.fixed.inset-0'));
    const eligible: Array<{ el: HTMLElement; dialog: HTMLElement; zIndex: number; order: number; uid: string }> = [];
    const activeUids = new Set<string>();
    const activeDialogSet = new Set<HTMLElement>();
    let highestBlockingZ = -1;

    candidates.forEach((el, index) => {
      if (el.dataset.dtDock === 'true' || el.dataset.dtUnsavedDialog === 'true') return;
      if (el.getAttribute('aria-hidden') === 'true') return;
      if (el.classList.contains('pointer-events-none')) return;

      const style = window.getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden' || style.position !== 'fixed') {
        return;
      }

      const zIndex = Number.parseInt(style.zIndex, 10);
      if (Number.isNaN(zIndex) || zIndex < 30) return;

      const rect = el.getBoundingClientRect();
      if (rect.width < 280 || rect.height < 180) return;

      if (isPrintPreviewOverlay(el) || !isEligibleDocTypeZIndex(zIndex)) {
        if (zIndex > highestBlockingZ) highestBlockingZ = zIndex;
        return;
      }

      const dialog = findDialogPanel(el);
      if (!dialog) return;

      let uid = el.dataset.dtUid;
      if (!uid) {
        uid = String(++uidCounterRef.current);
        el.dataset.dtUid = uid;
      }

      activeUids.add(uid);
      activeDialogSet.add(dialog);
      eligible.push({ el, dialog, zIndex, order: index, uid });
    });

    // Clear stale markers on elements no longer eligible
    document.querySelectorAll<HTMLElement>('[data-dt-modal="true"]').forEach(staleEl => {
      const uid = staleEl.dataset.dtUid;
      if (!uid || !activeUids.has(uid)) {
        staleEl.removeAttribute('data-dt-modal');
        staleEl.removeAttribute('data-dt-fullpage');
      }
    });

    document.querySelectorAll<HTMLElement>('[data-dt-dialog="true"]').forEach(staleDialog => {
      if (!activeDialogSet.has(staleDialog)) {
        staleDialog.removeAttribute('data-dt-dialog');
      }
    });

    // Prune overrides & trackers for unmounted modals
    for (const key of Array.from(overridesRef.current.keys())) {
      if (!activeUids.has(key)) {
        overridesRef.current.delete(key);
      }
    }
    for (const [key, tr] of Array.from(trackerMapRef.current.entries())) {
      if (!activeUids.has(key)) {
        if (tr.baselineTimerId !== null) window.clearTimeout(tr.baselineTimerId);
        trackerMapRef.current.delete(key);
      }
    }

    let topItem: (typeof eligible)[number] | null = null;
    for (const item of eligible) {
      if (item.el.dataset.dtModal !== 'true') {
        item.el.dataset.dtModal = 'true';
      }
      if (item.dialog.dataset.dtDialog !== 'true') {
        item.dialog.dataset.dtDialog = 'true';
      }

      const override = overridesRef.current.get(item.uid);
      const shouldBeFullPage = override !== undefined ? override : globalFullPageRef.current;

      if (shouldBeFullPage) {
        if (item.el.dataset.dtFullpage !== 'true') {
          item.el.dataset.dtFullpage = 'true';
        }
      } else if (item.el.hasAttribute('data-dt-fullpage')) {
        item.el.removeAttribute('data-dt-fullpage');
      }

      if (
        !topItem ||
        item.zIndex > topItem.zIndex ||
        (item.zIndex === topItem.zIndex && item.order > topItem.order)
      ) {
        topItem = item;
      }
    }

    if (!topItem || highestBlockingZ >= topItem.zIndex) {
      detachCurrentDock();
      setActiveModal(prev => (prev === null ? prev : null));
      return;
    }

    const target = findFooterContainer(topItem.dialog);
    const headerSlot = inspectHeaderSlot(topItem.dialog);
    const footerActions = inspectFooterActions(topItem.dialog, target.footerEl);

    // Ensure dirty tracker exists and captures initial settled baseline
    let tracker = trackerMapRef.current.get(topItem.uid);
    const nowEditable = footerActions.saveActions.length > 0;
    if (!tracker) {
      const targetUid = topItem.uid;
      const timerId = window.setTimeout(() => {
        const tr = trackerMapRef.current.get(targetUid);
        const modalEl = document.querySelector<HTMLElement>(`[data-dt-uid="${targetUid}"]`);
        const dlg = modalEl ? findDialogPanel(modalEl) : null;
        if (tr && dlg && dlg.isConnected && !tr.userInteracted) {
          tr.baseline = captureDialogSnapshot(dlg);
          tr.baselineTimerId = null;
        }
      }, 160);
      tracker = {
        uid: topItem.uid,
        baseline: null,
        userInteracted: false,
        hasEditableForm: nowEditable,
        baselineTimerId: timerId
      };
      trackerMapRef.current.set(topItem.uid, tracker);
    } else if (tracker.hasEditableForm !== nowEditable) {
      tracker.hasEditableForm = nowEditable;
      tracker.userInteracted = false;
      tracker.baseline = captureDialogSnapshot(topItem.dialog);
    }

    const currentDock = activeDockRef.current;
    let host: HTMLElement;
    let headerHost: HTMLElement | null = null;

    if (
      currentDock &&
      currentDock.dialog === topItem.dialog &&
      currentDock.container === target.container &&
      currentDock.isStandalone === target.isStandalone &&
      currentDock.host.isConnected &&
      currentDock.host.parentElement === target.container &&
      currentDock.headerSlotParent === (headerSlot?.slotParent || null) &&
      (!currentDock.headerHost || currentDock.headerHost.isConnected)
    ) {
      host = currentDock.host;
      headerHost = currentDock.headerHost;
      if (target.footerEl && target.footerEl.dataset.dtFooter !== 'true') {
        target.footerEl.dataset.dtFooter = 'true';
      }
      if (headerSlot && headerSlot.headerEl.dataset.dtHeader !== 'true') {
        headerSlot.headerEl.dataset.dtHeader = 'true';
      }
      currentDock.footerCloseBtn = footerActions.footerCloseBtn;
      currentDock.footerSaveButtons = footerActions.footerSaveButtons;
      currentDock.headerXBtn = headerSlot?.xButton || null;
      currentDock.headerActionsContainer = headerSlot?.actionsContainer || null;
    } else {
      detachCurrentDock();
      host = document.createElement(target.isStandalone ? 'div' : 'span');
      host.dataset.dtDock = 'true';
      if (target.isStandalone) {
        host.dataset.dtStandaloneDock = 'true';
      }
      if (target.footerEl) {
        target.footerEl.dataset.dtFooter = 'true';
      }
      target.container.appendChild(host);

      if (headerSlot) {
        headerSlot.headerEl.dataset.dtHeader = 'true';
        if (headerSlot.actionsContainer) {
          headerSlot.actionsContainer.dataset.dtHeaderActions = 'true';
        }
        if (headerSlot.xButton) {
          headerSlot.xButton.dataset.dtHeaderX = 'true';
        }
        headerHost = document.createElement('span');
        headerHost.dataset.dtHeaderDock = 'true';
        if (headerSlot.beforeNode && headerSlot.beforeNode.parentElement === headerSlot.slotParent) {
          headerSlot.slotParent.insertBefore(headerHost, headerSlot.beforeNode);
        } else {
          headerSlot.slotParent.appendChild(headerHost);
        }
      }

      activeDockRef.current = {
        dialog: topItem.dialog,
        container: target.container,
        footerEl: target.footerEl,
        host,
        headerEl: headerSlot?.headerEl || null,
        headerSlotParent: headerSlot?.slotParent || null,
        headerHost,
        headerXBtn: headerSlot?.xButton || null,
        headerActionsContainer: headerSlot?.actionsContainer || null,
        footerCloseBtn: footerActions.footerCloseBtn,
        footerSaveButtons: footerActions.footerSaveButtons,
        isStandalone: target.isStandalone
      };
    }

    const topIsFullPage = topItem.el.dataset.dtFullpage === 'true';
    const nextUid = topItem.uid;
    const hasCloseTarget = Boolean(footerActions.footerCloseBtn || headerSlot?.xButton);
    const saveSig = footerActions.saveActions
      .map(s => `${s.key}:${s.disabled ? 1 : 0}:${s.variant}`)
      .join('|');

    setActiveModal(prev => {
      const prevSig = prev
        ? prev.saveActions.map(s => `${s.key}:${s.disabled ? 1 : 0}:${s.variant}`).join('|')
        : '';
      if (
        prev &&
        prev.uid === nextUid &&
        prev.isFullPage === topIsFullPage &&
        prev.host === host &&
        prev.headerHost === headerHost &&
        prev.closeLabel === footerActions.closeLabel &&
        prev.hasCloseTarget === hasCloseTarget &&
        prevSig === saveSig
      ) {
        return prev;
      }
      return {
        uid: nextUid,
        isFullPage: topIsFullPage,
        host,
        headerHost,
        saveActions: footerActions.saveActions,
        closeLabel: footerActions.closeLabel,
        hasCloseTarget
      };
    });
  }, [detachCurrentDock]);

  const scheduleScan = useCallback(() => {
    if (rafRef.current !== null) return;
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null;
      scanDom();
    });
  }, [scanDom]);

  useEffect(() => {
    scanDom();

    const observer = new MutationObserver(mutations => {
      const onlyOwnDock = mutations.every(m => {
        if (
          m.target instanceof HTMLElement &&
          m.target.closest('[data-dt-dock="true"], [data-dt-header-dock="true"], [data-dt-unsaved-dialog="true"]')
        ) {
          return true;
        }
        if (m.type === 'childList') {
          const nodes = [...Array.from(m.addedNodes), ...Array.from(m.removedNodes)];
          const allOwn =
            nodes.length > 0 &&
            nodes.every(
              n =>
                n instanceof HTMLElement &&
                (n.dataset.dtDock === 'true' ||
                  n.dataset.dtHeaderDock === 'true' ||
                  n.dataset.dtUnsavedDialog === 'true')
            );
          if (allOwn) return true;
        }
        return false;
      });
      if (onlyOwnDock) return;
      scheduleScan();
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'style', 'aria-hidden', 'disabled']
    });

    return () => {
      observer.disconnect();
      detachCurrentDock();
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      if (savedBadgeTimerRef.current !== null) {
        window.clearTimeout(savedBadgeTimerRef.current);
      }
    };
  }, [scanDom, scheduleScan, detachCurrentDock]);

  useEffect(() => {
    globalFullPageRef.current = docTypeFullPage;
    scanDom();
  }, [docTypeFullPage, scanDom]);

  // Global form interaction & unsaved changes guard
  useEffect(() => {
    const ensureBaseline = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return;
      const modalEl = target.closest<HTMLElement>('[data-dt-modal="true"]');
      if (!modalEl?.dataset.dtUid) return;
      const tracker = trackerMapRef.current.get(modalEl.dataset.dtUid);
      if (!tracker || tracker.baseline !== null) return;
      const dialog = findDialogPanel(modalEl);
      if (dialog) {
        tracker.baseline = captureDialogSnapshot(dialog);
      }
    };

    const handleFormMutationEvent = (e: Event) => {
      const target = e.target;
      if (!(target instanceof HTMLElement)) return;
      if (
        target.closest('[data-dt-dock="true"]') ||
        target.closest('[data-dt-header-dock="true"]') ||
        target.closest('[data-dt-unsaved-dialog="true"]')
      ) {
        return;
      }
      const modalEl = target.closest<HTMLElement>('[data-dt-modal="true"]');
      if (!modalEl?.dataset.dtUid) return;
      const tracker = trackerMapRef.current.get(modalEl.dataset.dtUid);
      if (!tracker || !tracker.hasEditableForm) return;
      tracker.userInteracted = true;
    };

    const handleFormSubmitCapture = (e: Event) => {
      const target = e.target;
      if (!(target instanceof HTMLElement)) return;
      const modalEl = target.closest<HTMLElement>('[data-dt-modal="true"]');
      if (!modalEl?.dataset.dtUid) return;
      scheduleRebaselineAfterSave(modalEl.dataset.dtUid, true);
    };

    const handleWindowKeyDownCapture = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && unsavedPromptRef.current) {
        e.preventDefault();
        e.stopPropagation();
        setUnsavedPrompt(null);
        return;
      }
      ensureBaseline(e.target);
    };

    const handleWindowMouseDownCapture = (e: MouseEvent) => {
      ensureBaseline(e.target);
    };

    const handleWindowClickCapture = (e: MouseEvent) => {
      const target = e.target;
      if (!(target instanceof HTMLElement)) return;

      // Allow clicks inside the confirmation modal itself
      if (target.closest('[data-dt-unsaved-dialog="true"]')) return;

      const currentActive = activeModalRef.current;
      const dock = activeDockRef.current;
      if (!currentActive || !dock) return;

      const modalEl = document.querySelector<HTMLElement>(`[data-dt-uid="${currentActive.uid}"]`);
      if (!modalEl) return;

      const dialog = findDialogPanel(modalEl);
      if (!dialog) return;

      const tracker = trackerMapRef.current.get(currentActive.uid);

      // 1. Track clicks on footer save / submit buttons or header Confirm actions
      if (
        dock.footerSaveButtons.some(sb => sb === target || sb.contains(target))
      ) {
        scheduleRebaselineAfterSave(currentActive.uid, true);
        return;
      }

      // 2. Check if user clicked a Close Trigger
      const clickedHeaderDockClose = Boolean(target.closest('[data-dt-header-close="true"]'));
      const clickedFooterClose = Boolean(
        dock.footerCloseBtn && (dock.footerCloseBtn === target || dock.footerCloseBtn.contains(target))
      );
      const clickedHeaderX = Boolean(
        dock.headerXBtn && (dock.headerXBtn === target || dock.headerXBtn.contains(target))
      );
      const clickedBackdropDismiss = target === modalEl && hasReactOnClick(modalEl);

      const isCloseTrigger =
        clickedHeaderDockClose || clickedFooterClose || clickedHeaderX || clickedBackdropDismiss;

      if (isCloseTrigger) {
        if (bypassCloseGuardRef.current) return;

        const isDirty = (() => {
          if (!tracker || !tracker.hasEditableForm || !tracker.userInteracted) return false;
          if (tracker.baseline === null) return false;
          const currentSnapshot = captureDialogSnapshot(dialog);
          return currentSnapshot !== tracker.baseline;
        })();

        if (isDirty) {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();

          const primarySave =
            currentActive.saveActions.find(s => s.variant !== 'secondary')?.element ||
            currentActive.saveActions[0]?.element ||
            null;

          let resolvedCloseEl: HTMLElement | null = null;
          if (clickedFooterClose && dock.footerCloseBtn) {
            resolvedCloseEl = dock.footerCloseBtn;
          } else if (clickedHeaderX && dock.headerXBtn) {
            resolvedCloseEl = dock.headerXBtn;
          } else {
            resolvedCloseEl = dock.footerCloseBtn || dock.headerXBtn || null;
          }

          setUnsavedPrompt({
            uid: currentActive.uid,
            targetCloseEl: resolvedCloseEl,
            saveEl: primarySave
          });
          return;
        }
        return;
      }

      // 3. Track interactive form clicks (toggles, add/remove rows, SelectOrAdd triggers)
      if (
        tracker &&
        tracker.hasEditableForm &&
        dialog.contains(target) &&
        !target.closest('[data-dt-dock="true"]') &&
        !target.closest('[data-dt-header-dock="true"]') &&
        !target.closest('[data-dt-footer="true"]')
      ) {
        const clickedHeader = target.closest('[data-dt-header="true"]');
        if (clickedHeader) {
          // Inside header: only treat Company/Branch selectors as form edits; ignore action toolbar buttons
          if (
            target.closest('select, input, textarea') ||
            (!target.closest('[data-dt-header-actions="true"]') &&
              !target.closest('[data-dt-header-x="true"]') &&
              target.closest('button'))
          ) {
            tracker.userInteracted = true;
          } else if (
            target.closest('button') &&
            /(تأكيد|اعتماد|confirm)/i.test(target.closest('button')?.textContent || '') &&
            !/(حذف|delete|إلغاء|cancel)/i.test(target.closest('button')?.textContent || '')
          ) {
            scheduleRebaselineAfterSave(currentActive.uid, false);
          }
        } else if (target.closest('button, input, select, textarea, [role="switch"]')) {
          tracker.userInteracted = true;
        }
      }
    };

    window.addEventListener('keydown', handleWindowKeyDownCapture, true);
    window.addEventListener('mousedown', handleWindowMouseDownCapture, true);
    window.addEventListener('click', handleWindowClickCapture, true);
    document.addEventListener('input', handleFormMutationEvent, true);
    document.addEventListener('change', handleFormMutationEvent, true);
    document.addEventListener('paste', handleFormMutationEvent, true);
    document.addEventListener('drop', handleFormMutationEvent, true);
    document.addEventListener('submit', handleFormSubmitCapture, true);

    return () => {
      window.removeEventListener('keydown', handleWindowKeyDownCapture, true);
      window.removeEventListener('mousedown', handleWindowMouseDownCapture, true);
      window.removeEventListener('click', handleWindowClickCapture, true);
      document.removeEventListener('input', handleFormMutationEvent, true);
      document.removeEventListener('change', handleFormMutationEvent, true);
      document.removeEventListener('paste', handleFormMutationEvent, true);
      document.removeEventListener('drop', handleFormMutationEvent, true);
      document.removeEventListener('submit', handleFormSubmitCapture, true);
    };
  }, [scheduleRebaselineAfterSave]);

  const handleToggleCurrentFullPage = () => {
    if (!activeModal) return;
    const nextState = !activeModal.isFullPage;
    overridesRef.current.set(activeModal.uid, nextState);
    scanDom();
    scheduleScan();
  };

  const handleHeaderCloseClick = () => {
    const dock = activeDockRef.current;
    if (!dock) return;
    const target = dock.footerCloseBtn || dock.headerXBtn;
    if (target) {
      target.click();
    }
  };

  const handleDiscardAndClose = () => {
    const prompt = unsavedPrompt;
    if (!prompt) return;
    const tracker = trackerMapRef.current.get(prompt.uid);
    if (tracker) {
      tracker.userInteracted = false;
    }
    setUnsavedPrompt(null);
    bypassCloseGuardRef.current = true;
    try {
      if (prompt.targetCloseEl && prompt.targetCloseEl.isConnected) {
        prompt.targetCloseEl.click();
      } else {
        const dock = activeDockRef.current;
        const fallback = dock?.footerCloseBtn || dock?.headerXBtn;
        fallback?.click();
      }
    } finally {
      window.setTimeout(() => {
        bypassCloseGuardRef.current = false;
      }, 60);
    }
  };

  const handleSaveAndClose = () => {
    const prompt = unsavedPrompt;
    if (!prompt) return;
    setUnsavedPrompt(null);

    if (!prompt.saveEl || !prompt.saveEl.isConnected) {
      handleDiscardAndClose();
      return;
    }

    prompt.saveEl.click();

    window.setTimeout(() => {
      const modalEl = document.querySelector<HTMLElement>(`[data-dt-uid="${prompt.uid}"]`);
      if (!modalEl) return;
      const dialog = findDialogPanel(modalEl);
      if (!dialog || !dialog.isConnected) return;

      const blocking = findValidationBlockingNode(dialog);
      if (blocking) {
        blocking.scrollIntoView({ behavior: 'smooth', block: 'center' });
        if (typeof (blocking as HTMLInputElement).reportValidity === 'function') {
          (blocking as HTMLInputElement).reportValidity();
        }
        return;
      }

      const tracker = trackerMapRef.current.get(prompt.uid);
      if (tracker) {
        tracker.baseline = captureDialogSnapshot(dialog);
        tracker.userInteracted = false;
      }

      bypassCloseGuardRef.current = true;
      try {
        if (prompt.targetCloseEl && prompt.targetCloseEl.isConnected) {
          prompt.targetCloseEl.click();
        } else {
          const dock = activeDockRef.current;
          const fallback = dock?.footerCloseBtn || dock?.headerXBtn;
          fallback?.click();
        }
      } finally {
        window.setTimeout(() => {
          bypassCloseGuardRef.current = false;
        }, 60);
      }
    }, 150);
  };

  const renderFooterDock = () => {
    if (!activeModal || !activeModal.host.isConnected || activeModal.isFullPage) {
      return null;
    }
    return createPortal(
      <button
        type="button"
        onClick={handleToggleCurrentFullPage}
        style={{ direction: isAr ? 'rtl' : 'ltr' }}
        className="no-print inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 rounded-lg shadow-xs transition-colors whitespace-nowrap shrink-0"
      >
        <Maximize2 className="w-3.5 h-3.5 shrink-0" />
        <span>{isAr ? 'التحرير في صفحة كاملة' : 'Edit in Full Page'}</span>
      </button>,
      activeModal.host
    );
  };

  const renderHeaderDock = () => {
    if (!activeModal || !activeModal.isFullPage || !activeModal.headerHost || !activeModal.headerHost.isConnected) {
      return null;
    }

    const saveVariantClass = (variant: DetectedSaveAction['variant']) => {
      if (variant === 'rose') {
        return 'bg-rose-600 hover:bg-rose-700 active:bg-rose-800 text-white shadow-xs';
      }
      if (variant === 'emerald') {
        return 'bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white shadow-xs';
      }
      if (variant === 'secondary') {
        return 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700';
      }
      return 'bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white shadow-xs';
    };

    return createPortal(
      <div
        className="no-print inline-flex flex-wrap items-center gap-1.5 border-s border-slate-200 dark:border-slate-700 ps-2 ms-1"
        style={{ direction: isAr ? 'rtl' : 'ltr' }}
      >
        {justSavedUid === activeModal.uid && (
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 whitespace-nowrap">
            <Check className="w-3 h-3" />
            <span>{isAr ? 'تم الحفظ' : 'Saved'}</span>
          </span>
        )}

        <button
          type="button"
          onClick={handleToggleCurrentFullPage}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 border border-indigo-200 dark:border-indigo-800 rounded-lg transition-colors whitespace-nowrap"
        >
          <Minimize2 className="w-3.5 h-3.5 shrink-0" />
          <span>{isAr ? 'العودة للنافذة' : 'Exit Full Page'}</span>
        </button>

        {activeModal.hasCloseTarget && (
          <button
            type="button"
            data-dt-header-close="true"
            onClick={handleHeaderCloseClick}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-lg transition-colors whitespace-nowrap"
          >
            <span>{activeModal.closeLabel || (isAr ? 'إغلاق' : 'Close')}</span>
          </button>
        )}

        {activeModal.saveActions.map(action => (
          <button
            key={action.key}
            type="button"
            disabled={action.disabled}
            onClick={() => {
              if (!action.element.isConnected) return;
              action.element.click();
              scheduleRebaselineAfterSave(activeModal.uid, true);
            }}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed ${saveVariantClass(
              action.variant
            )}`}
          >
            <Save className="w-3.5 h-3.5 shrink-0" />
            <span>{action.label}</span>
          </button>
        ))}
      </div>,
      activeModal.headerHost
    );
  };

  const renderUnsavedConfirmDialog = () => {
    if (!unsavedPrompt) return null;
    return createPortal(
      <div
        data-dt-unsaved-dialog="true"
        style={{ direction: isAr ? 'rtl' : 'ltr' }}
        className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-xs"
        onClick={() => setUnsavedPrompt(null)}
      >
        <div
          className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
          onClick={e => e.stopPropagation()}
        >
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800 bg-amber-50/70 dark:bg-amber-950/20">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-amber-100 dark:bg-amber-950/70 text-amber-600 dark:text-amber-400">
                <AlertTriangle className="w-4 h-4" />
              </div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                {isAr ? 'توجد تعديلات غير محفوظة' : 'Unsaved Changes'}
              </h4>
            </div>
            <button
              type="button"
              onClick={() => setUnsavedPrompt(null)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              aria-label={isAr ? 'إغلاق' : 'Close'}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-5 space-y-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            <p className="font-semibold text-slate-800 dark:text-slate-100">
              {isAr
                ? 'لقد قمت بإجراء تعديلات على هذا المستند ولم يتم حفظها بعد.'
                : 'You have made changes to this document that have not been saved yet.'}
            </p>
            <p>
              {isAr
                ? 'هل تريد حفظ التعديلات قبل الإغلاق، أم إغلاق المستند بدون حفظ؟'
                : 'Would you like to save your changes before closing, or discard them?'}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 px-5 py-3.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/30">
            <button
              type="button"
              onClick={() => setUnsavedPrompt(null)}
              className="px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700 rounded-lg transition-colors"
            >
              {isAr ? 'متابعة التحرير' : 'Keep Editing'}
            </button>
            <button
              type="button"
              onClick={handleDiscardAndClose}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100 dark:hover:bg-rose-900/50 border border-rose-200 dark:border-rose-800 rounded-lg transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{isAr ? 'إغلاق بدون حفظ' : 'Discard & Close'}</span>
            </button>
            {unsavedPrompt.saveEl && (
              <button
                type="button"
                onClick={handleSaveAndClose}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 rounded-lg shadow-xs transition-colors"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{isAr ? 'حفظ وإغلاق' : 'Save & Close'}</span>
              </button>
            )}
          </div>
        </div>
      </div>,
      document.body
    );
  };

  return (
    <>
      {renderFooterDock()}
      {renderHeaderDock()}
      {renderUnsavedConfirmDialog()}
    </>
  );
};
