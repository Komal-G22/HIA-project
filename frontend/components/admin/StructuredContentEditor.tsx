'use client';

import React, { createContext, useContext, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, ImagePlus, Plus, Trash2, Upload } from 'lucide-react';

type Props = {
  label: string;
  value: unknown;
  onChange: (value: unknown) => void;
  inImageList?: boolean;
};

export type MediaLibraryAsset = { id: string; url: string; originalName?: string; altText?: string | null };

type MediaLibrary = {
  assets: MediaLibraryAsset[];
  onUploaded?: (asset: MediaLibraryAsset) => void;
};

const MediaLibraryContext = createContext<MediaLibrary>({ assets: [] });

export function MediaLibraryProvider({
  assets,
  onUploaded,
  children,
}: MediaLibrary & { children: React.ReactNode }) {
  return (
    <MediaLibraryContext.Provider value={{ assets, onUploaded }}>
      {children}
    </MediaLibraryContext.Provider>
  );
}

/** Arrays such as `descriptionImages`, `gallery` or `photos` are edited as an image gallery. */
function isImageListLabel(label: string) {
  return /(images|gallery|photos)$/i.test(label);
}

/** Single image fields such as `image`, `bannerImage`, `logo` or `photoUrl`. */
function isImageFieldLabel(label: string) {
  return /(image|photo|banner|logo)(url)?$/i.test(label);
}

const EMPTY_IMAGE_ITEM = { url: '', alt: '', caption: '' };

function ImageField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const { assets, onUploaded } = useContext(MediaLibraryContext);
  const fileInput = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const url = value.trim();
  const [failedPreviewUrl, setFailedPreviewUrl] = useState<string | null>(null);
  const previewFailed = failedPreviewUrl === url;

  const upload = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const form = new FormData();
      form.append('file', file);
      form.append('key', 'cms-images');
      form.append('altText', file.name);
      const res = await fetch('/api/media', { method: 'POST', body: form });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.asset?.url) throw new Error(data.error || 'Failed to upload image.');
      onUploaded?.(data.asset);
      setFailedPreviewUrl(null);
      onChange(data.asset.url);
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : 'Failed to upload image.');
    } finally {
      setUploading(false);
      if (fileInput.current) fileInput.current.value = '';
    }
  };

  return (
    <div className="space-y-2">
      <span className="text-[11px] font-bold text-slate-600">{label}</span>
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="flex h-28 w-full shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-white sm:w-44">
          {url && !previewFailed ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={url} alt="" className="h-full w-full bg-white object-contain p-1" onError={() => setFailedPreviewUrl(url)} />
          ) : (
            <span className="px-2 text-center text-[11px] text-slate-400">
              {url ? 'Preview unavailable' : 'No image selected'}
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap gap-2">
            <input
              ref={fileInput}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(event) => upload(event.target.files?.[0])}
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInput.current?.click()}
              className="inline-flex items-center gap-1 rounded-lg bg-royal-700 px-3 py-1.5 text-[11px] font-bold text-white disabled:opacity-50"
            >
              <Upload className="h-3.5 w-3.5" /> {uploading ? 'Uploading…' : url ? 'Replace image' : 'Upload image'}
            </button>
            {assets.length > 0 && (
              <select
                value=""
                aria-label={`Choose ${label} from media library`}
                onChange={(event) => {
                  if (!event.target.value) return;
                  setFailedPreviewUrl(null);
                  onChange(event.target.value);
                }}
                className="min-w-0 max-w-full rounded-lg border border-slate-300 px-2 py-1.5 text-[11px]"
              >
                <option value="">Choose from media library…</option>
                {assets.map((asset) => (
                  <option key={asset.id} value={asset.url}>
                    {asset.altText || asset.originalName || asset.url}
                  </option>
                ))}
              </select>
            )}
            {url && (
              <button
                type="button"
                onClick={() => onChange('')}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-[11px] font-bold text-slate-600 hover:bg-white"
              >
                Clear
              </button>
            )}
          </div>
          <input
            type="text"
            value={value}
            onChange={(event) => {
              setFailedPreviewUrl(null);
              onChange(event.target.value);
            }}
            placeholder="Image address (https://… or /images/…)"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
          />
          <p className="text-[10px] text-slate-500">JPG, PNG or WebP, up to 5 MB.</p>
          {error && <p role="alert" className="text-[11px] font-semibold text-red-600">{error}</p>}
        </div>
      </div>
    </div>
  );
}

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

function StructuredNode({ label, value, onChange, inImageList = false }: Props) {
  const [newProperty, setNewProperty] = useState('');
  const displayLabel = formatLabel(label);

  if (Array.isArray(value)) {
    const imageList = isImageListLabel(label);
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
            {imageList && typeof item === 'string' ? (
              <ImageField
                label="Image"
                value={item}
                onChange={(nextItem) =>
                  onChange(value.map((current, itemIndex) => itemIndex === index ? nextItem : current))
                }
              />
            ) : (
              <StructuredNode
                label={`Item ${index + 1}`}
                value={item}
                inImageList={imageList}
                onChange={(nextItem) =>
                  onChange(value.map((current, itemIndex) => itemIndex === index ? nextItem : current))
                }
              />
            )}
          </div>
        ))}
        <button
          type="button"
          onClick={() =>
            onChange([
              ...value,
              value.length ? emptyLike(value[0]) : imageList ? { ...EMPTY_IMAGE_ITEM } : '',
            ])
          }
          className="inline-flex items-center gap-1 rounded-lg border border-dashed border-slate-300 px-3 py-2 text-[11px] font-bold text-slate-600 hover:bg-slate-50"
        >
          {imageList ? <ImagePlus className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
          {imageList ? 'Add image' : `Add ${displayLabel}`}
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
            {typeof nestedValue === 'string' &&
            (isImageFieldLabel(key) || (inImageList && key === 'url')) ? (
              <ImageField
                label={formatLabel(key)}
                value={nestedValue}
                onChange={(nextValue) => onChange({ ...value, [key]: nextValue })}
              />
            ) : (
              <StructuredNode
                label={key}
                value={nestedValue}
                onChange={(nextValue) => onChange({ ...value, [key]: nextValue })}
              />
            )}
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
