import { useRef, useState, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, ImagePlus, Loader2, Plus, RotateCcw, RotateCw, Trash2, X } from 'lucide-react';
import { api } from './api';

export const TONES = ['periwinkle', 'pink', 'mint', 'yellow', 'lilac'] as const;
export type Tone = (typeof TONES)[number];

export const TONE_HEX: Record<Tone, string> = {
  periwinkle: '#8FA6FF',
  pink: '#FF9EC7',
  mint: '#8EE3B5',
  yellow: '#FFE58A',
  lilac: '#C7A6FF',
};

const inputCls =
  'w-full rounded-xl border border-[#E4DEFA] bg-white px-3.5 py-2.5 text-sm text-[#1B1B3A] placeholder:text-[#52527A]/50 outline-none transition focus:border-[#3B7BF5] focus:ring-4 focus:ring-[#3B7BF5]/10';

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.08em] text-[#52527A]">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-[#52527A]/70">{hint}</span>}
    </label>
  );
}

export function TextInput({
  label,
  value,
  onChange,
  hint,
  placeholder,
  type = 'text',
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  hint?: string;
  placeholder?: string;
  type?: string;
}) {
  return (
    <Field label={label} hint={hint}>
      <input
        type={type}
        className={inputCls}
        value={value ?? ''}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </Field>
  );
}

export function TextArea({
  label,
  value,
  onChange,
  rows = 3,
  hint,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  rows?: number;
  hint?: string;
}) {
  return (
    <Field label={label} hint={hint}>
      <textarea
        rows={rows}
        className={`${inputCls} resize-y leading-relaxed`}
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
      />
    </Field>
  );
}

export function ToneSelect({
  value,
  onChange,
  options = TONES as readonly string[],
}: {
  value: string;
  onChange: (v: string) => void;
  options?: readonly string[];
}) {
  return (
    <div className="flex items-center gap-1.5" role="radiogroup" aria-label="Warna">
      {options.map((tone) => (
        <button
          key={tone}
          type="button"
          role="radio"
          aria-checked={value === tone}
          title={tone}
          onClick={() => onChange(tone)}
          className={`h-6 w-6 rounded-full border-2 transition ${
            value === tone ? 'scale-110 border-[#1B1B3A]' : 'border-white shadow-sm hover:scale-105'
          }`}
          style={{ background: TONE_HEX[tone as Tone] }}
        />
      ))}
    </div>
  );
}

function moveItem<T>(list: T[], from: number, to: number) {
  if (to < 0 || to >= list.length) return list;
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

function RowActions({
  index,
  length,
  onMove,
  onRemove,
}: {
  index: number;
  length: number;
  onMove: (to: number) => void;
  onRemove: () => void;
}) {
  const btn = 'rounded-lg p-1.5 text-[#52527A] hover:bg-[#F0ECFC] disabled:opacity-30 disabled:hover:bg-transparent';
  return (
    <div className="flex shrink-0 items-center">
      <button type="button" className={btn} disabled={index === 0} onClick={() => onMove(index - 1)} aria-label="Naikkan">
        <ArrowUp className="h-4 w-4" />
      </button>
      <button
        type="button"
        className={btn}
        disabled={index === length - 1}
        onClick={() => onMove(index + 1)}
        aria-label="Turunkan"
      >
        <ArrowDown className="h-4 w-4" />
      </button>
      <button type="button" className={`${btn} hover:!bg-red-50 hover:text-red-600`} onClick={onRemove} aria-label="Hapus">
        <Trash2 className="h-4 w-4" />
      </button>
    </div>
  );
}

/** Editable list of plain strings (paragraphs, highlights, skills). */
export function StringList({
  label,
  items,
  onChange,
  multiline = false,
  addLabel = 'Tambah',
  hint,
}: {
  label: string;
  items: string[];
  onChange: (items: string[]) => void;
  multiline?: boolean;
  addLabel?: string;
  hint?: string;
}) {
  const list = items ?? [];
  return (
    <Field label={label} hint={hint}>
      <div className="space-y-2">
        {list.map((item, i) => (
          <div key={i} className="flex items-start gap-2">
            {multiline ? (
              <textarea
                rows={3}
                className={`${inputCls} resize-y leading-relaxed`}
                value={item}
                onChange={(e) => onChange(list.map((v, j) => (j === i ? e.target.value : v)))}
              />
            ) : (
              <input
                className={inputCls}
                value={item}
                onChange={(e) => onChange(list.map((v, j) => (j === i ? e.target.value : v)))}
              />
            )}
            <RowActions
              index={i}
              length={list.length}
              onMove={(to) => onChange(moveItem(list, i, to))}
              onRemove={() => onChange(list.filter((_, j) => j !== i))}
            />
          </div>
        ))}
        <AddButton onClick={() => onChange([...list, ''])}>{addLabel}</AddButton>
      </div>
    </Field>
  );
}

/** Editable list of { text, tone } pairs (tool badges, project tags). */
export function ToneList<T extends Record<string, any>>({
  label,
  items,
  onChange,
  textKey,
  placeholder,
  hint,
}: {
  label: string;
  items: T[];
  onChange: (items: T[]) => void;
  textKey: keyof T & string;
  placeholder?: string;
  hint?: string;
}) {
  const list = items ?? [];
  return (
    <Field label={label} hint={hint}>
      <div className="space-y-2">
        {list.map((item, i) => (
          <div key={i} className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
            <input
              className={inputCls}
              value={item[textKey] ?? ''}
              placeholder={placeholder}
              onChange={(e) => onChange(list.map((v, j) => (j === i ? { ...v, [textKey]: e.target.value } : v)))}
            />
            <ToneSelect
              value={item.tone}
              onChange={(tone) => onChange(list.map((v, j) => (j === i ? { ...v, tone } : v)))}
            />
            <RowActions
              index={i}
              length={list.length}
              onMove={(to) => onChange(moveItem(list, i, to))}
              onRemove={() => onChange(list.filter((_, j) => j !== i))}
            />
          </div>
        ))}
        <AddButton onClick={() => onChange([...list, { [textKey]: '', tone: 'periwinkle' } as unknown as T])}>
          Tambah
        </AddButton>
      </div>
    </Field>
  );
}

export function AddButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-1.5 rounded-xl border border-dashed border-[#C9BFF2] px-3 py-2 text-sm font-semibold text-[#3B7BF5] transition hover:border-[#3B7BF5] hover:bg-[#EEF3FF]"
    >
      <Plus className="h-4 w-4" />
      {children}
    </button>
  );
}

/* ---------- Image helpers: resize big photos and rotate on a canvas ---------- */

const MAX_SIDE = 2400; // px, long side — plenty for the site, keeps files small
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

const isAlphaPath = (src: string) => /\.(png|webp|avif)(\?|$)/i.test(src);

/** Draw an image (optionally rotated 90° left/right), scaled to MAX_SIDE, and return it as a file. */
async function renderImage(img: HTMLImageElement, rotate: 0 | 1 | -1, keepAlpha: boolean) {
  const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.round(img.naturalWidth * scale);
  const h = Math.round(img.naturalHeight * scale);
  const canvas = document.createElement('canvas');
  canvas.width = rotate ? h : w;
  canvas.height = rotate ? w : h;
  const ctx = canvas.getContext('2d')!;
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate((rotate * Math.PI) / 2);
  ctx.drawImage(img, -w / 2, -h / 2, w, h);
  const type = keepAlpha ? 'image/webp' : 'image/jpeg';
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.9));
  if (!blob) throw new Error('Gagal memproses gambar.');
  return new File([blob], keepAlpha ? 'image.webp' : 'image.jpg', { type });
}

/** Shrink large photos (e.g. straight from a phone) before uploading. GIFs are left untouched. */
async function shrinkImageFile(file: File) {
  if (file.type === 'image/gif') return file;
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImage(objectUrl);
    const tooBig = Math.max(img.naturalWidth, img.naturalHeight) > MAX_SIDE || file.size > 3 * 1024 * 1024;
    if (!tooBig) return file;
    const keepAlpha = file.type !== 'image/jpeg';
    const resized = await renderImage(img, 0, keepAlpha);
    return resized.size < file.size ? resized : file;
  } catch {
    return file; // let the server decide
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/** Image path field with upload button and preview. */
export function ImageField({
  label,
  value,
  onChange,
  hint,
}: {
  label: string;
  value: string;
  onChange: (url: string) => void;
  hint?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleFile = async (file?: File) => {
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      const prepared = await shrinkImageFile(file);
      if (prepared.size > MAX_UPLOAD_BYTES) throw new Error('Ukuran gambar maksimal 10 MB.');
      const { url } = await api.upload(prepared);
      onChange(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload gagal.');
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  /** Rotate the current image 90° on a canvas and upload the result as a new file. */
  const rotate = async (direction: 1 | -1) => {
    if (!value) return;
    setBusy(true);
    setError('');
    try {
      let file: File;
      try {
        const img = await loadImage(value);
        file = await renderImage(img, direction, isAlphaPath(value));
      } catch {
        throw new Error('Gambar ini tidak bisa diputar (mungkin dari situs lain). Upload ulang filenya dulu.');
      }
      const { url } = await api.upload(file);
      onChange(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memutar gambar.');
    } finally {
      setBusy(false);
    }
  };

  const toolBtn =
    'inline-flex items-center gap-1.5 rounded-xl bg-[#EEF3FF] px-3 py-2 text-sm font-semibold text-[#2B46A3] transition hover:bg-[#DDE7FF] disabled:opacity-60';

  return (
    <Field label={label} hint={hint ?? 'Upload gambar (maks 10 MB, foto besar otomatis diperkecil) atau tempel URL/path gambar.'}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <div className="relative flex h-28 w-full shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#E4DEFA] bg-[#F6F4FF] sm:w-40">
          {value ? (
            <img src={value} alt="" className="h-full w-full object-contain" />
          ) : (
            <ImagePlus className="h-6 w-6 text-[#52527A]/50" />
          )}
          {value && (
            <button
              type="button"
              onClick={() => onChange('')}
              aria-label="Hapus gambar"
              className="absolute right-1.5 top-1.5 rounded-full bg-white/90 p-1 text-[#52527A] shadow hover:text-red-600"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        <div className="flex-1 space-y-2">
          <input className={inputCls} value={value ?? ''} onChange={(e) => onChange(e.target.value)} placeholder="/api/uploads/..." />
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
            className="hidden"
            onChange={(e) => handleFile(e.target.files?.[0])}
          />
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={busy} onClick={() => inputRef.current?.click()} className={toolBtn}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
              {busy ? 'Memproses…' : 'Upload gambar'}
            </button>
            {value && (
              <>
                <button type="button" disabled={busy} onClick={() => rotate(-1)} className={toolBtn} title="Putar ke kiri 90°">
                  <RotateCcw className="h-4 w-4" /> Putar kiri
                </button>
                <button type="button" disabled={busy} onClick={() => rotate(1)} className={toolBtn} title="Putar ke kanan 90°">
                  <RotateCw className="h-4 w-4" /> Putar kanan
                </button>
              </>
            )}
          </div>
          {error && <p className="text-xs font-medium text-red-600">{error}</p>}
        </div>
      </div>
    </Field>
  );
}

export function Card({ title, description, children }: { title?: string; description?: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-[#EAE4FC] bg-white p-5 shadow-[0_12px_32px_-20px_rgba(59,123,245,0.25)] sm:p-6">
      {title && <h3 className="text-base font-bold text-[#1B1B3A]">{title}</h3>}
      {description && <p className="mt-0.5 text-sm text-[#52527A]">{description}</p>}
      <div className={title || description ? 'mt-5 space-y-4' : 'space-y-4'}>{children}</div>
    </section>
  );
}

/** Several images in order, each with upload / remove / move controls. */
export function ImageList({
  label,
  items,
  onChange,
  hint,
}: {
  label: string;
  items: string[];
  onChange: (items: string[]) => void;
  hint?: string;
}) {
  const move = (from: number, to: number) => {
    if (to < 0 || to >= items.length) return;
    const next = [...items];
    const [it] = next.splice(from, 1);
    next.splice(to, 0, it);
    onChange(next);
  };
  const smallBtn =
    'rounded-lg px-2 py-1 text-xs font-semibold text-[#52527A] transition hover:bg-[#EEF3FF] disabled:opacity-40';

  return (
    <div>
      <span className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.08em] text-[#52527A]">{label}</span>
      {hint && <span className="-mt-1 mb-2 block text-xs text-[#52527A]/70">{hint}</span>}
      <div className="space-y-3">
        {items.map((url, i) => (
          <div key={i} className="rounded-2xl border border-[#E4DEFA] bg-white/60 p-3">
            <ImageField
              label={`Foto ${i + 1}`}
              value={url}
              onChange={(v) => onChange(items.map((x, j) => (j === i ? v : x)))}
            />
            <div className="mt-2 flex flex-wrap gap-1">
              <button type="button" className={smallBtn} disabled={i === 0} onClick={() => move(i, i - 1)}>
                ↑ Naik
              </button>
              <button type="button" className={smallBtn} disabled={i === items.length - 1} onClick={() => move(i, i + 1)}>
                ↓ Turun
              </button>
              <button
                type="button"
                className="rounded-lg px-2 py-1 text-xs font-semibold text-[#C0396B] transition hover:bg-[#FFE5F1]"
                onClick={() => onChange(items.filter((_, j) => j !== i))}
              >
                Hapus foto
              </button>
            </div>
          </div>
        ))}
        <AddButton onClick={() => onChange([...items, ''])}>Tambah foto</AddButton>
      </div>
    </div>
  );
}
