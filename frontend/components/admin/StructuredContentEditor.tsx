'use client';

import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Plus, Trash2 } from 'lucide-react';

type Props = {
  label: string;
  value: unknown;
  onChange: (value: unknown) => void;
};

function formatLabel(value: string) {
  return value
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function emptyLike(value: unknown): unknown {
  if (Array.isArray(value)) return [];
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, nestedValue]) => [key, emptyLike(nestedValue)])
    );
  }
  if (typeof value === 'number') return 0;
  if (typeof value === 'boolean') return false;
  return '';
}

function isLongText(label: string, value: string) {
  return (
    value.length > 100 ||
    /description|paragraph|content|history|mission|vision|objective|intro|body|text/i.test(label)
  );
}

function StructuredNode({ label, value, onChange }: Props) {
  const [newProperty, setNewProperty] = useState('');
  const displayLabel = formatLabel(label);

  if (Array.isArray(value)) {
    return (
      <fieldset className="space-y-3 rounded-xl border border-slate-200 p-4">
        <legend className="px-2 text-xs font-bold text-slate-700">{displayLabel}</legend>
        {value.map((item, index) => (
          <div key={index} className="rounded-lg border border-slate-100 bg-slate-50 p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[11px] font-semibold text-slate-500">
                {displayLabel} {index + 1}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label={`Move ${displayLabel} ${index + 1} up`}
                  disabled={index === 0}
                  onClick={() => {
                    const next = [...value];
                    [next[index - 1], next[index]] = [next[index], next[index - 1]];
                    onChange(next);
                  }}
                  className="rounded p-1 text-slate-500 hover:bg-white disabled:opacity-30"
                >
                  <ChevronUp className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label={`Move ${displayLabel} ${index + 1} down`}
                  disabled={index === value.length - 1}
                  onClick={() => {
                    const next = [...value];
                    [next[index], next[index + 1]] = [next[index + 1], next[index]];
                    onChange(next);
                  }}
                  className="rounded p-1 text-slate-500 hover:bg-white disabled:opacity-30"
                >
                  <ChevronDown className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label={`Remove ${displayLabel} ${index + 1}`}
                  onClick={() => {
                    if (!window.confirm(`Remove ${displayLabel} ${index + 1}?`)) return;
                    onChange(value.filter((_, itemIndex) => itemIndex !== index));
                  }}
                  className="rounded p-1 text-red-600 hover:bg-white"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
            <StructuredNode
              label={`Item ${index + 1}`}
              value={item}
              onChange={(nextItem) =>
                onChange(value.map((current, itemIndex) => itemIndex === index ? nextItem : current))
              }
            />
          </div>
        ))}
        <button
          type="button"
          onClick={() => onChange([...value, value.length ? emptyLike(value[0]) : ''])}
          className="inline-flex items-center gap-1 rounded-lg border border-dashed border-slate-300 px-3 py-2 text-[11px] font-bold text-slate-600 hover:bg-slate-50"
        >
          <Plus className="h-3.5 w-3.5" /> Add {displayLabel}
        </button>
      </fieldset>
    );
  }

  if (value && typeof value === 'object') {
    const entries = Object.entries(value);
    return (
      <fieldset className="space-y-3 rounded-xl border border-slate-200 p-4">
        <legend className="px-2 text-xs font-bold text-slate-700">{displayLabel}</legend>
        {entries.map(([key, nestedValue]) => (
          <div key={key} className="relative rounded-lg bg-slate-50 p-3">
            <button
              type="button"
              aria-label={`Remove ${formatLabel(key)}`}
              onClick={() => {
                if (!window.confirm(`Remove ${formatLabel(key)}?`)) return;
                const next = { ...value };
                delete next[key];
                onChange(next);
              }}
              className="absolute right-2 top-2 rounded p-1 text-red-600 hover:bg-white"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
            <StructuredNode
              label={key}
              value={nestedValue}
              onChange={(nextValue) => onChange({ ...value, [key]: nextValue })}
            />
          </div>
        ))}
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            value={newProperty}
            onChange={(event) => setNewProperty(event.target.value)}
            placeholder="New field name"
            className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs"
          />
          <button
            type="button"
            disabled={!newProperty.trim() || Object.prototype.hasOwnProperty.call(value, newProperty.trim())}
            onClick={() => {
              const key = newProperty.trim();
              if (!key || Object.prototype.hasOwnProperty.call(value, key)) return;
              onChange({ ...value, [key]: '' });
              setNewProperty('');
            }}
            className="inline-flex items-center justify-center gap-1 rounded-lg bg-slate-800 px-3 py-2 text-[11px] font-bold text-white disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" /> Add field
          </button>
        </div>
      </fieldset>
    );
  }

  return (
    <label className="block space-y-1">
      <span className="text-[11px] font-bold text-slate-600">{displayLabel}</span>
      {typeof value === 'boolean' ? (
        <input
          type="checkbox"
          checked={value}
          onChange={(event) => onChange(event.target.checked)}
          className="h-4 w-4 rounded border-slate-300 text-royal-700"
        />
      ) : typeof value === 'number' ? (
        <input
          type="number"
          value={value}
          onChange={(event) => onChange(Number(event.target.value))}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
        />
      ) : typeof value === 'string' && isLongText(label, value) ? (
        <textarea
          value={value}
          onChange={(event) => onChange(event.target.value)}
          rows={4}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
        />
      ) : (
        <input
          type="text"
          value={typeof value === 'string' ? value : ''}
          onChange={(event) => onChange(event.target.value)}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
        />
      )}
    </label>
  );
}

export default function StructuredContentEditor(props: Props) {
  return <StructuredNode {...props} />;
}
