
'use client';

import { useEffect, useRef } from 'react';
import { useLanguage } from './LanguageProvider';

type TextTranslationGroup = {
  key: string;
  text: string;
  nodes: Text[];
};

type AttrTranslationGroup = {
  key: string;
  text: string;
  targets: HTMLInputElement[];
};

const BATCH_SIZE = 50;
const CACHE_STORAGE_KEY = 'hia-translation-cache-v1';
const MAX_CLIENT_CACHE_ENTRIES = 3000;

function hashText(value: string): string {
  let hash = 2166136261;

  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  return `dom-${(hash >>> 0).toString(16)}-${value.length}`;
}

function loadPersistentCache(): Map<string, string> {
  try {
    const stored = localStorage.getItem(CACHE_STORAGE_KEY);

    if (!stored) return new Map();

    const parsed: unknown = JSON.parse(stored);

    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return new Map();
    }

    return new Map(
      Object.entries(parsed).filter(
        (entry): entry is [string, string] =>
          typeof entry[0] === 'string' &&
          typeof entry[1] === 'string'
      )
    );
  } catch (error) {
    console.warn('[AutoTranslate] Could not load translation cache:', error);
    return new Map();
  }
}

function savePersistentCache(cache: Map<string, string>) {
  try {
    const entries = Array.from(cache.entries()).slice(
      -MAX_CLIENT_CACHE_ENTRIES
    );

    localStorage.setItem(
      CACHE_STORAGE_KEY,
      JSON.stringify(Object.fromEntries(entries))
    );
  } catch (error) {
    console.warn('[AutoTranslate] Could not save translation cache:', error);
  }
}

export default function AutoTranslate() {
  const { language } = useLanguage();

  // Always retain the original English text for each DOM node.
  const originals = useRef(new Map<Text, string>());

  const attrOriginals = useRef(
    new Map<HTMLInputElement, string>()
  );

  // Track nodes that have already received a translation.
  const translatedNodes = useRef(new WeakSet<Text>());

  const translatedAttrs = useRef(
    new WeakSet<HTMLInputElement>()
  );

  // Cache translations for the lifetime of the component and across reloads.
  const clientCache = useRef(new Map<string, string>());
  const cacheLoaded = useRef(false);

  // Prevent outdated requests from updating the current page.
  const generation = useRef(0);

  useEffect(() => {
    const currentGeneration = ++generation.current;

    let scheduled = false;

    const pendingNodes = new Set<Text>();
    const pendingAttrs = new Set<HTMLInputElement>();

    // Load the persistent cache only once.
    if (!cacheLoaded.current) {
      clientCache.current = loadPersistentCache();
      cacheLoaded.current = true;
    }

    // Reset tracking, but DO NOT reset the visible text to English.
    translatedNodes.current = new WeakSet<Text>();
    translatedAttrs.current = new WeakSet<HTMLInputElement>();

    // English is the original language, so restore the original text.
    if (language === 'en') {
      for (const [node, original] of originals.current) {
        if (node.isConnected) {
          node.data = original;
        } else {
          originals.current.delete(node);
        }
      }

      for (const [element, original] of attrOriginals.current) {
        if (element.isConnected) {
          element.placeholder = original;
        } else {
          attrOriginals.current.delete(element);
        }
      }

      return;
    }

    function collect(root: Node) {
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
            'script, style, noscript, textarea, input, select, option, code, pre, [contenteditable="true"], [data-no-translate]'
          )
        ) {
          continue;
        }

        const original =
          originals.current.get(textNode) ?? textNode.data;

        if (!original.trim()) continue;

        originals.current.set(textNode, original);

        const cacheKey = `${language}:${hashText(original)}`;
        const cached = clientCache.current.get(cacheKey);

        if (cached) {
          // Apply cached translations immediately.
          textNode.data = cached;
          translatedNodes.current.add(textNode);
        } else {
          pendingNodes.add(textNode);
        }
      }

      // 2. Collect input and textarea placeholders.
      if (root instanceof Element || root instanceof DocumentFragment) {
        const inputs =
          root instanceof Element &&
          root.matches('input[placeholder], textarea[placeholder]')
            ? [root as HTMLInputElement]
            : Array.from(
                root.querySelectorAll<HTMLInputElement>(
                  'input[placeholder], textarea[placeholder]'
                )
              );

        for (const input of inputs) {
          if (
            input.type === 'password' ||
            input.closest('[data-no-translate]')
          ) {
            continue;
          }

          const originalPlaceholder =
            attrOriginals.current.get(input) ?? input.placeholder;

          if (!originalPlaceholder.trim()) continue;

          attrOriginals.current.set(input, originalPlaceholder);

          const cacheKey =
            `${language}:${hashText(originalPlaceholder)}`;

          const cached = clientCache.current.get(cacheKey);

          if (cached) {
            input.placeholder = cached;
            translatedAttrs.current.add(input);
          } else {
            pendingAttrs.add(input);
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
          for (const element of attrs) {
            const text =
              attrOriginals.current.get(element) ?? element.placeholder;

            const key = hashText(text);
            const existing = attrGroups.get(key);

            if (existing) {
              existing.targets.push(element);
            } else {
              attrGroups.set(key, {
                key,
                text,
                targets: [element],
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

          const translations: Record<string, string> =
            result.translations || {};

          // Ignore outdated responses.
          if (currentGeneration !== generation.current) {
            return;
          }

          let cacheUpdated = false;

          // Apply translations to text nodes.
          for (const group of textGroups.values()) {
            const translated = translations[group.key];

            if (
              typeof translated !== 'string' ||
              !translated.trim()
            ) {
              continue;
            }

            // The service may return original English when translation
            // fails. Never replace an existing translation with that fallback.
            if (translated.trim() === group.text.trim()) {
              continue;
            }

            clientCache.current.set(
              `${language}:${group.key}`,
              translated
            );

            cacheUpdated = true;

            for (const node of group.nodes) {
              if (!node.isConnected) continue;

              node.data = translated;
              translatedNodes.current.add(node);
            }
          }

          // Apply translations to placeholders.
          for (const group of attrGroups.values()) {
            const translated = translations[group.key];

            if (
              typeof translated !== 'string' ||
              !translated.trim()
            ) {
              continue;
            }

            if (translated.trim() === group.text.trim()) {
              continue;
            }

            clientCache.current.set(
              `${language}:${group.key}`,
              translated
            );

            cacheUpdated = true;

            for (const element of group.targets) {
              if (!element.isConnected) continue;

              element.placeholder = translated;
              translatedAttrs.current.add(element);
            }
          }

          if (cacheUpdated) {
            savePersistentCache(clientCache.current);
          }
        }
      } catch (error) {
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
    });

    return () => {
      observer.disconnect();

      // Invalidate pending requests from the previous language.
      generation.current++;
    };
  }, [language]);

  return null;
}
