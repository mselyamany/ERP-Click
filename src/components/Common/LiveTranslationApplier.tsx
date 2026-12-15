import React, { useEffect, useMemo } from 'react';
import { useErp } from '../../context/ErpContext';

interface CompiledRule {
  sourceAr: string;
  sourceEn: string;
  target: string;
  matchMode: 'exact' | 'contains';
}

const originalTextMap = new WeakMap<Text, string>();
const appliedTextMap = new WeakMap<Text, string>();

const originalAttrMap = new WeakMap<Element, Record<string, string>>();
const appliedAttrMap = new WeakMap<Element, Record<string, string>>();

const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'CODE', 'PRE', 'TEXTAREA', 'INPUT', 'SVG']);

function isInsideSkippedElement(node: Node | null): boolean {
  let curr: Node | null = node;
  while (curr) {
    if (curr.nodeType === Node.ELEMENT_NODE) {
      const el = curr as HTMLElement;
      if (SKIP_TAGS.has(el.tagName)) return true;
      if (el.getAttribute('data-no-translate') === 'true') return true;
      if (el.isContentEditable) return true;
    }
    curr = curr.parentNode;
  }
  return false;
}

function isAttrSkippedElement(el: Element): boolean {
  let curr: Node | null = el;
  while (curr) {
    if (curr.nodeType === Node.ELEMENT_NODE) {
      const htmlEl = curr as HTMLElement;
      if (htmlEl.getAttribute('data-no-translate') === 'true') return true;
      if (SKIP_TAGS.has(htmlEl.tagName) && htmlEl.tagName !== 'INPUT' && htmlEl.tagName !== 'TEXTAREA') {
        return true;
      }
    }
    curr = curr.parentNode;
  }
  return false;
}

export const LiveTranslationApplier: React.FC = () => {
  const { customTranslations, language, activeTab } = useErp();

  const { exactMap, containsRules, hasActiveRules } = useMemo(() => {
    const exact = new Map<string, string>();
    const contains: CompiledRule[] = [];

    for (const entry of customTranslations) {
      const target = (language === 'ar' ? entry.targetAr : entry.targetEn)?.trim();
      if (!target) continue;

      const sAr = entry.sourceAr?.trim();
      const sEn = entry.sourceEn?.trim();

      if (language === 'ar' && sAr && target === sAr && !entry.isCustom) {
        // Still allow matching sEn -> target if different
        if (!sEn || sEn === target) continue;
      }
      if (language === 'en' && sEn && target === sEn && !entry.isCustom) {
        if (!sAr || sAr === target) continue;
      }

      if (entry.matchMode === 'contains') {
        contains.push({
          sourceAr: sAr || '',
          sourceEn: sEn || '',
          target,
          matchMode: 'contains'
        });
      } else {
        if (sAr && sAr !== target) exact.set(sAr, target);
        if (sEn && sEn !== target) exact.set(sEn, target);
      }
    }

    return {
      exactMap: exact,
      containsRules: contains,
      hasActiveRules: exact.size > 0 || contains.length > 0
    };
  }, [customTranslations, language]);

  useEffect(() => {
    const root = document.getElementById('root') || document.body;
    if (!root) return;

    let isApplying = false;

    const translateString = (raw: string): string => {
      if (!raw || !hasActiveRules) return raw;
      const trimmed = raw.trim();
      if (!trimmed) return raw;

      const exactHit = exactMap.get(trimmed);
      if (exactHit !== undefined) {
        const leading = raw.slice(0, raw.indexOf(trimmed));
        const trailing = raw.slice(raw.indexOf(trimmed) + trimmed.length);
        return `${leading}${exactHit}${trailing}`;
      }

      if (containsRules.length > 0) {
        let out = raw;
        for (const r of containsRules) {
          if (r.sourceAr && r.sourceAr !== r.target && out.includes(r.sourceAr)) {
            out = out.split(r.sourceAr).join(r.target);
          }
          if (r.sourceEn && r.sourceEn !== r.target && out.includes(r.sourceEn)) {
            out = out.split(r.sourceEn).join(r.target);
          }
        }
        return out;
      }

      return raw;
    };

    const processTextNode = (node: Text) => {
      if (isInsideSkippedElement(node.parentNode)) return;
      const currentVal = node.nodeValue ?? '';
      const lastApplied = appliedTextMap.get(node);

      // If React or code updated this node externally, capture the new original source
      if (lastApplied === undefined || currentVal !== lastApplied) {
        originalTextMap.set(node, currentVal);
      }

      const orig = originalTextMap.get(node) ?? currentVal;
      const translated = translateString(orig);

      if (translated !== currentVal) {
        appliedTextMap.set(node, translated);
        node.nodeValue = translated;
      } else if (lastApplied !== undefined && orig === currentVal) {
        appliedTextMap.delete(node);
      }
    };

    const processElementAttrs = (el: Element) => {
      if (isAttrSkippedElement(el)) return;
      const attrs = ['placeholder', 'title', 'aria-label'] as const;
      let origRec = originalAttrMap.get(el);
      let appRec = appliedAttrMap.get(el);

      for (const attr of attrs) {
        const val = el.getAttribute(attr);
        if (val === null) continue;

        if (!origRec) {
          origRec = {};
          originalAttrMap.set(el, origRec);
        }
        if (!appRec) {
          appRec = {};
          appliedAttrMap.set(el, appRec);
        }

        if (appRec[attr] === undefined || val !== appRec[attr]) {
          origRec[attr] = val;
        }

        const origVal = origRec[attr] ?? val;
        const nextVal = translateString(origVal);

        if (nextVal !== val) {
          appRec[attr] = nextVal;
          el.setAttribute(attr, nextVal);
        } else if (origVal === val && appRec[attr] !== undefined) {
          delete appRec[attr];
        }
      }
    };

    const scanSubtree = (targetNode: Node) => {
      if (targetNode.nodeType === Node.TEXT_NODE) {
        processTextNode(targetNode as Text);
        return;
      }
      if (targetNode.nodeType !== Node.ELEMENT_NODE) return;

      const el = targetNode as Element;
      processElementAttrs(el);

      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
      let curr: Node | null = walker.currentNode;
      while (curr) {
        if (curr.nodeType === Node.TEXT_NODE) {
          processTextNode(curr as Text);
        } else if (curr.nodeType === Node.ELEMENT_NODE) {
          processElementAttrs(curr as Element);
        }
        curr = walker.nextNode();
      }
    };

    const runPass = (nodes?: Node[]) => {
      if (isApplying) return;
      isApplying = true;
      try {
        if (nodes && nodes.length > 0) {
          for (const n of nodes) scanSubtree(n);
        } else {
          scanSubtree(root);
        }
      } finally {
        isApplying = false;
      }
    };

    runPass();

    const observer = new MutationObserver(mutations => {
      if (isApplying) return;
      const toProcess: Node[] = [];
      for (const m of mutations) {
        if (m.type === 'characterData' && m.target) {
          toProcess.push(m.target);
        } else if (m.type === 'childList') {
          m.addedNodes.forEach(n => toProcess.push(n));
        } else if (m.type === 'attributes' && m.target) {
          toProcess.push(m.target);
        }
      }
      if (toProcess.length > 0) {
        runPass(toProcess);
      }
    });

    observer.observe(root, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['placeholder', 'title', 'aria-label']
    });

    return () => {
      observer.disconnect();
    };
  }, [exactMap, containsRules, hasActiveRules, language, activeTab]);

  return null;
};
