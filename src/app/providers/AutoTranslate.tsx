
'use client';

import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { useLanguage } from './LanguageProvider';

type TextTranslationGroup = {
  key: string;
  text: string;
  nodes: Text[];
};

type TranslatableAttribute =
  | 'placeholder'
  | 'aria-label'
  | 'title'
  | 'alt'
  | 'value';

type AttrTranslationGroup = {
  key: string;
  text: string;
  targets: Array<{ element: HTMLElement; attribute: TranslatableAttribute }>;
};

const BATCH_SIZE = 50;
const inFlightRequests = new Map<string, Promise<Record<string, string>>>();

function hashText(value: string): string {
  let hash = 2166136261;
  let hash2 = 5381;

  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
    hash2 = ((hash2 << 5) + hash2) ^ value.charCodeAt(i);
  }

  return `dom-${(hash >>> 0).toString(16)}-${(hash2 >>> 0).toString(16)}-${value.length}`;
}

function isUsableTranslation(
  source: string,
  translation: string,
  language: string
): boolean {
  if (!translation.trim() || translation.trim() === source.trim()) return false;
  if (
    language === 'kn' &&
    /[A-Za-z]/.test(source) &&
    !/[\u0C80-\u0CFF]/.test(translation)
  ) {
    return false;
  }
  return true;
}

export default function AutoTranslate() {
  const { language } = useLanguage();
  const t = useTranslations('common');
  const [fallbackVisible, setFallbackVisible] = useState(false);

  // Retain the source text separately from the last applied translation.
  const originals = useRef(new Map<Text, string>());

  const attrOriginals = useRef(
    new Map<HTMLElement, Map<'placeholder' | 'aria-label' | 'title' | 'alt' | 'value', string>>()
  );

  // Track nodes that have already received a translation.
  const translatedNodes = useRef(new WeakSet<Text>());
  const translatedTextValues = useRef(new WeakMap<Text, string>());
  const translatedAttributeValues = useRef(
    new WeakMap<HTMLElement, Map<TranslatableAttribute, string>>()
  );

  // Prevent outdated requests from updating the current page.
  const generation = useRef(0);

  useEffect(() => {
    const currentGeneration = ++generation.current;

    let scheduled = false;
    setFallbackVisible(false);

    const pendingNodes = new Set<Text>();
    const pendingAttrs = new Set<{
      element: HTMLElement;
      attribute: 'placeholder' | 'aria-label' | 'title' | 'alt' | 'value';
    }>();

    // Reset tracking, but DO NOT reset the visible text to English.
    translatedNodes.current = new WeakSet<Text>();
    // English is the original language, so restore the original text.
    if (language === 'en') {
      for (const [node, original] of originals.current) {
        if (node.isConnected) {
          const translated = translatedTextValues.current.get(node);
          if (translated && node.data === translated) {
            node.data = original;
          } else if (node.data !== original) {
            originals.current.set(node, node.data);
          }
        } else {
          originals.current.delete(node);
        }
        translatedTextValues.current.delete(node);
      }

      for (const [element, originalsMap] of attrOriginals.current) {
        if (element.isConnected) {
          const translatedValues = translatedAttributeValues.current.get(element);
          for (const [attribute, original] of originalsMap) {
            const translated = translatedValues?.get(attribute);
            const current = element.getAttribute(attribute);
            if (translated && current === translated) {
              element.setAttribute(attribute, original);
            } else if (current !== null && current !== original) {
              originalsMap.set(attribute, current);
            }
          }
        } else {
          attrOriginals.current.delete(element);
        }
        translatedAttributeValues.current.delete(element);
      }
    }

    function collect(root: Node) {
      const placeholderSelector =
        'input[placeholder], textarea[placeholder]';
      void placeholderSelector;

      // 1. Collect visible text nodes.
      const walker = document.createTreeWalker(
        root,
        NodeFilter.SHOW_TEXT
      );

      let currentNode: Node | null;

      while ((currentNode = walker.nextNode())) {
        const textNode = currentNode as Text;
        const parent = textNode.parentElement;

        if (
          !parent ||
          parent.closest(
            'script, style, noscript, textarea, input, code, pre, [contenteditable="true"], [data-no-translate]'
          )
        ) {
          continue;
        }

        const currentText = textNode.data;
        const previousOriginal = originals.current.get(textNode);
        const previousTranslation = translatedTextValues.current.get(textNode);
        const original =
          previousOriginal !== undefined && currentText === previousTranslation
            ? previousOriginal
            : currentText;

        if (!original.trim()) continue;

        originals.current.set(textNode, original);
        if (
          (language === 'kn' && /[\u0C80-\u0CFF]/.test(original))
        ) {
          if (previousTranslation && currentText === previousTranslation) {
            textNode.data = original;
            translatedTextValues.current.delete(textNode);
          }
          continue;
        }

        pendingNodes.add(textNode);
      }

      // 2. Collect placeholders and accessible/display attributes.
      if (root instanceof Element || root instanceof DocumentFragment) {
        const elements =
          root instanceof Element
            ? [root as HTMLElement, ...Array.from(root.querySelectorAll<HTMLElement>('*'))]
            : Array.from(root.querySelectorAll<HTMLElement>('*'));

        for (const element of elements) {
          if (element.closest('[data-no-translate]')) continue;

          let originalsMap = attrOriginals.current.get(element);
          if (!originalsMap) {
            originalsMap = new Map();
            attrOriginals.current.set(element, originalsMap);
          }

          const attributes: TranslatableAttribute[] = [
            'placeholder',
            'aria-label',
            'title',
            'alt',
            'value',
          ];

          for (const attribute of attributes) {
            if (attribute === 'value') {
              if (
                !(element instanceof HTMLInputElement) ||
                !['button', 'submit', 'reset'].includes(element.type)
              ) {
                continue;
              }
            }

            if (!element.hasAttribute(attribute)) continue;

            const currentValue = element.getAttribute(attribute) ?? '';
            const previousOriginal = originalsMap.get(attribute);
            const previousTranslation =
              translatedAttributeValues.current.get(element)?.get(attribute);
            const original =
              previousOriginal !== undefined && currentValue === previousTranslation
                ? previousOriginal
                : currentValue;

            if (!original.trim()) continue;

            if (attribute === 'placeholder' && element instanceof HTMLInputElement) {
              const input = element;
              if (input.type === 'password') continue;
            }

            originalsMap.set(attribute, original);
            if (
              (language === 'kn' && /[\u0C80-\u0CFF]/.test(original))
            ) {
              if (previousTranslation && currentValue === previousTranslation) {
                element.setAttribute(attribute, original);
                translatedAttributeValues.current.get(element)?.delete(attribute);
              }
              continue;
            }

            pendingAttrs.add({ element, attribute });
          }
        }
      }
    }

    async function flush() {
      if (scheduled || currentGeneration !== generation.current) {
        return;
      }

      scheduled = true;

      try {
        while (
          (pendingNodes.size > 0 || pendingAttrs.size > 0) &&
          currentGeneration === generation.current
        ) {
          const nodes = Array.from(pendingNodes).slice(0, BATCH_SIZE);
          nodes.forEach((node) => pendingNodes.delete(node));

          const remainingSlots = BATCH_SIZE - nodes.length;

          const attrs =
            remainingSlots > 0
              ? Array.from(pendingAttrs).slice(0, remainingSlots)
              : [];

          attrs.forEach((element) => pendingAttrs.delete(element));

          const textGroups = new Map<string, TextTranslationGroup>();
          const attrGroups = new Map<string, AttrTranslationGroup>();

          // Group identical text nodes.
          for (const node of nodes) {
            const text = originals.current.get(node) ?? node.data;
            const key = hashText(text);

            const existing = textGroups.get(key);

            if (existing) {
              existing.nodes.push(node);
            } else {
              textGroups.set(key, {
                key,
                text,
                nodes: [node],
              });
            }
          }

          // Group identical placeholders.
          for (const target of attrs) {
            const originalsMap = attrOriginals.current.get(target.element);
            const text =
              originalsMap?.get(target.attribute) ??
              target.element.getAttribute(target.attribute) ??
              '';

            const key = hashText(text);
            const existing = attrGroups.get(key);

            if (existing) {
              existing.targets.push(target);
            } else {
              attrGroups.set(key, {
                key,
                text,
                targets: [target],
              });
            }
          }

          const itemsMap = new Map<string, string>();

          for (const group of textGroups.values()) {
            itemsMap.set(group.key, group.text);
          }

          for (const group of attrGroups.values()) {
            itemsMap.set(group.key, group.text);
          }

          const items = Array.from(itemsMap.entries()).map(
            ([key, text]) => ({ key, text })
          );

          if (items.length === 0) continue;

          const requestKey = `${language}:${JSON.stringify(items)}`;
          let request = inFlightRequests.get(requestKey);

          if (!request) {
            request = (async () => {
              const response = await fetch('/api/translate', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                  items,
                  language,
                }),
              });

              if (!response.ok) {
                throw new Error(
                  `Translation API returned ${response.status}`
                );
              }

              const result = await response.json();
              if (
                currentGeneration === generation.current &&
                Array.isArray(result.failedKeys) &&
                result.failedKeys.length > 0
              ) {
                setFallbackVisible(true);
              }
              return (result.translations || {}) as Record<string, string>;
            })();

            inFlightRequests.set(requestKey, request);
            void request.then(
              () => inFlightRequests.delete(requestKey),
              () => inFlightRequests.delete(requestKey)
            );
          }

          const translations = await request;

          // Ignore outdated responses.
          if (currentGeneration !== generation.current) {
            return;
          }

          // Apply translations to text nodes.
          for (const group of textGroups.values()) {
            const translated = translations[group.key];

            if (
              typeof translated !== 'string' ||
              !isUsableTranslation(group.text, translated, language)
            ) {
              continue;
            }

            for (const node of group.nodes) {
              if (!node.isConnected) continue;

              translatedTextValues.current.set(node, translated);
              if (node.data !== translated) node.data = translated;
              translatedNodes.current.add(node);
            }
          }

          // Apply translations to placeholders.
          for (const group of attrGroups.values()) {
            const translated = translations[group.key];

            if (
              typeof translated !== 'string' ||
              !isUsableTranslation(group.text, translated, language)
            ) {
              continue;
            }

            for (const target of group.targets) {
              if (!target.element.isConnected) continue;

              const translatedValues =
                translatedAttributeValues.current.get(target.element) ?? new Map();
              translatedValues.set(target.attribute, translated);
              translatedAttributeValues.current.set(target.element, translatedValues);
              if (target.element.getAttribute(target.attribute) !== translated) {
                target.element.setAttribute(target.attribute, translated);
              }
            }
          }

        }
      } catch (error) {
        if (currentGeneration === generation.current) {
          setFallbackVisible(true);
        }
        console.error(
          '[AutoTranslate] Automatic translation failed:',
          error
        );
      } finally {
        scheduled = false;
      }
    }

    // Translate the current page.
    collect(document.body);
    void flush();

    // Observe dynamically added content.
    const observer = new MutationObserver((records) => {
      if (currentGeneration !== generation.current) return;

      for (const record of records) {
        if (record.type === 'attributes') {
          if (record.target instanceof HTMLElement) {
            collect(record.target);
          }
        }

        if (record.type === 'characterData') {
          const node = record.target as Text;

          if (translatedNodes.current.has(node)) continue;

          collect(node.parentNode ?? node);
        }

        record.addedNodes.forEach((node) => {
          if (
            node.nodeType === Node.ELEMENT_NODE ||
            node.nodeType === Node.DOCUMENT_FRAGMENT_NODE
          ) {
            collect(node);
          } else if (node.nodeType === Node.TEXT_NODE) {
            collect(node.parentNode ?? node);
          }
        });
      }

      void flush();
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['placeholder', 'aria-label', 'title', 'alt', 'value'],
    });

    return () => {
      observer.disconnect();

      // Invalidate pending requests from the previous language.
      generation.current++;
    };
  }, [language]);

  if (!fallbackVisible || language !== 'kn') return null;

  return (
    <div
      role="status"
      className="fixed bottom-3 left-3 right-3 z-[100] mx-auto max-w-xl rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950 shadow-lg"
    >
      {t('translationFallback')}
    </div>
  );
}
