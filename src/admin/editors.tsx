import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, Loader2, Plus, Save, Trash2 } from 'lucide-react';
import type { AchievementItem, EducationItem, ExperienceItem, ProjectItem } from '../data/portfolio';
import { api, type SectionKey } from './api';
import {
  Card,
  ImageField,
  ImageList,
  StringList,
  TextArea,
  TextInput,
  ToneList,
  ToneSelect,
  TONE_HEX,
  type Tone,
} from './fields';

export type Notify = (message: string, kind?: 'ok' | 'error') => void;

/* ------------------------------------------------------------------ */
/* Save bar                                                            */
/* ------------------------------------------------------------------ */

function SaveBar({
  dirty,
  saving,
  onSave,
  onReset,
  label = 'Simpan perubahan',
}: {
  dirty: boolean;
  saving: boolean;
  onSave: () => void;
  onReset?: () => void;
  label?: string;
}) {
  return (
    <div className="sticky bottom-0 z-10 -mx-1 mt-6 flex items-center justify-end gap-3 rounded-2xl border border-[#EAE4FC] bg-white/90 px-4 py-3 shadow-[0_-10px_30px_-20px_rgba(27,27,58,0.35)] backdrop-blur">
      <span className="mr-auto text-sm text-[#52527A]">
        {dirty ? 'Ada perubahan yang belum disimpan.' : 'Semua perubahan sudah tersimpan.'}
      </span>
      {onReset && dirty && (
        <button
          type="button"
          onClick={onReset}
          className="rounded-xl px-3.5 py-2 text-sm font-semibold text-[#52527A] hover:bg-[#F0ECFC]"
        >
          Batalkan
        </button>
      )}
      <button
        type="button"
        disabled={!dirty || saving}
        onClick={onSave}
        className="inline-flex items-center gap-2 rounded-xl bg-[#3B7BF5] px-4 py-2 text-sm font-semibold text-white shadow-[0_10px_24px_-10px_rgba(59,123,245,0.8)] transition hover:bg-[#2F6AE0] disabled:cursor-not-allowed disabled:opacity-50"
      >
        {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
        {label}
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Single-document sections                                            */
/* ------------------------------------------------------------------ */

function useSectionDraft<T>(sectionKey: SectionKey, initial: T, onSaved: (data: T) => void, notify: Notify) {
  const [draft, setDraft] = useState<T>(initial);
  const [saving, setSaving] = useState(false);
  useEffect(() => setDraft(initial), [initial]);
  const dirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(initial), [draft, initial]);

  const save = async () => {
    setSaving(true);
    try {
      await api.saveSection(sectionKey, draft);
      onSaved(draft);
      notify('Perubahan tersimpan. Refresh website untuk melihatnya.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal menyimpan.', 'error');
    } finally {
      setSaving(false);
    }
  };
  return { draft, setDraft, dirty, saving, save, reset: () => setDraft(initial) };
}

interface SectionProps<T> {
  initial: T;
  onSaved: (data: T) => void;
  notify: Notify;
}

export function ProfileEditor({
  person,
  hero,
  onSaved,
  notify,
}: {
  person: any;
  hero: any;
  onSaved: (person: any, hero: any) => void;
  notify: Notify;
}) {
  const initial = useMemo(() => ({ person, hero }), [person, hero]);
  const [draft, setDraft] = useState(initial);
  const [saving, setSaving] = useState(false);
  useEffect(() => setDraft(initial), [initial]);
  const dirty = JSON.stringify(draft) !== JSON.stringify(initial);
  const p = draft.person;
  const setP = (k: string) => (v: string) => setDraft((d) => ({ ...d, person: { ...d.person, [k]: v } }));

  const save = async () => {
    setSaving(true);
    try {
      await api.saveSection('person', draft.person);
      await api.saveSection('hero', draft.hero);
      onSaved(draft.person, draft.hero);
      notify('Profil tersimpan. Refresh website untuk melihatnya.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal menyimpan.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <Card title="Hero" description="Teks besar di bagian paling atas website.">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextInput label="Sapaan" value={p.greeting} onChange={setP('greeting')} placeholder="Hi, I'm" />
          <TextInput label="Nama lengkap" value={p.fullName} onChange={setP('fullName')} />
        </div>
        <TextArea label="Tagline" value={p.tagline} onChange={setP('tagline')} rows={2} />
        <TextInput
          label="Teks berjalan (marquee)"
          value={draft.hero.marqueePhrase}
          onChange={(v) => setDraft((d) => ({ ...d, hero: { ...d.hero, marqueePhrase: v } }))}
          hint="Teks besar transparan di belakang komputer. Pisahkan dengan ·"
        />
      </Card>

      <Card title="Identitas" description="Dipakai di navbar, About, Contact, dan layar komputer 3D.">
        <div className="grid gap-4 sm:grid-cols-3">
          <TextInput label="Nama panggilan" value={p.firstName} onChange={setP('firstName')} />
          <TextInput label="Inisial (logo)" value={p.initials} onChange={setP('initials')} />
          <TextInput label="Lokasi" value={p.location} onChange={setP('location')} />
        </div>
        <TextInput label="Peran / jabatan" value={p.role} onChange={setP('role')} />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextInput label="Email" type="email" value={p.email} onChange={setP('email')} />
          <TextInput label="Status ketersediaan" value={p.availability} onChange={setP('availability')} />
        </div>
      </Card>

      <Card title="Foto polaroid" description="Foto di section About.">
        <ImageField label="Foto" value={p.portraitImage} onChange={setP('portraitImage')} />
        <TextInput label="Deskripsi foto (alt)" value={p.portraitAlt} onChange={setP('portraitAlt')} />
        <TextInput label="Catatan di sticky note kuning" value={p.polaroidNote} onChange={setP('polaroidNote')} />
      </Card>

      <SaveBar dirty={dirty} saving={saving} onSave={save} onReset={() => setDraft(initial)} />
    </div>
  );
}

export function AboutEditor({ initial, onSaved, notify }: SectionProps<any>) {
  const { draft, setDraft, dirty, saving, save, reset } = useSectionDraft('about', initial, onSaved, notify);
  const set = (k: string) => (v: unknown) => setDraft((d: any) => ({ ...d, [k]: v }));
  return (
    <div className="space-y-5">
      <Card title="Teks About">
        <TextInput label="Judul" value={draft.heading} onChange={set('heading')} />
        <TextArea label="Kalimat pembuka (besar)" value={draft.lead} onChange={set('lead')} rows={2} />
        <StringList
          label="Paragraf"
          items={draft.paragraphs}
          onChange={set('paragraphs')}
          multiline
          addLabel="Tambah paragraf"
        />
      </Card>
      <Card title="Favorite tools & stack" description="Badge warna-warni di bawah bio.">
        <ToneList label="Tools" items={draft.tools} onChange={set('tools')} textKey="name" placeholder="React" />
      </Card>
      <EducationCard items={draft.education ?? []} onChange={set('education')} />
      <SaveBar dirty={dirty} saving={saving} onSave={save} onReset={reset} />
    </div>
  );
}

function EducationCard({ items, onChange }: { items: EducationItem[]; onChange: (v: EducationItem[]) => void }) {
  const patch = (i: number, p: Partial<EducationItem>) => onChange(items.map((e, j) => (j === i ? { ...e, ...p } : e)));
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  const iconBtn = 'rounded-lg p-2 text-[#52527A] hover:bg-[#F3F0FF] disabled:opacity-30';

  return (
    <Card title="Pendidikan" description="Ditampilkan di bagian About, di bawah Favorite Tools.">
      {items.map((e, i) => (
        <div key={i} className="space-y-3 rounded-xl border border-[#F0ECFC] p-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <TextInput label="Kampus / sekolah" value={e.school} onChange={(v) => patch(i, { school: v })} placeholder="Universitas …" />
            <TextInput label="Jurusan / gelar" value={e.degree} onChange={(v) => patch(i, { degree: v })} placeholder="S1 Teknik Informatika" />
            <TextInput label="Periode" value={e.period} onChange={(v) => patch(i, { period: v })} placeholder="2018 — 2022" />
            <TextInput label="Catatan (opsional)" value={e.note} onChange={(v) => patch(i, { note: v })} placeholder="IPK 3.8 · Cum laude" />
          </div>
          <div className="flex items-center justify-between">
            <ToneSelect value={e.tone} onChange={(tone) => patch(i, { tone: tone as EducationItem['tone'] })} />
            <div className="flex items-center gap-1">
              <button type="button" className={iconBtn} disabled={i === 0} onClick={() => move(i, -1)} aria-label="Naikkan">
                <ArrowUp className="h-4 w-4" />
              </button>
              <button type="button" className={iconBtn} disabled={i === items.length - 1} onClick={() => move(i, 1)} aria-label="Turunkan">
                <ArrowDown className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onChange(items.filter((_, j) => j !== i))}
                className="rounded-lg p-2 text-[#52527A] hover:bg-red-50 hover:text-red-600"
                aria-label="Hapus"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      ))}
      <button
        type="button"
        onClick={() => onChange([...items, { school: '', degree: '', period: '', note: '', tone: 'periwinkle' }])}
        className="inline-flex items-center gap-1.5 rounded-xl border border-dashed border-[#C9BFF2] px-3 py-2 text-sm font-semibold text-[#3B7BF5] hover:border-[#3B7BF5] hover:bg-[#EEF3FF]"
      >
        <Plus className="h-4 w-4" /> Tambah pendidikan
      </button>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Achievements (stored as one section: { items: AchievementItem[] })   */
/* ------------------------------------------------------------------ */

const blankAchievement = (): AchievementItem => ({
  id: `achievement-${Date.now().toString(36)}`,
  event: '',
  awards: [],
  organizer: '',
  location: '',
  date: '',
  description: '',
  images: [],
  imageAlt: '',
  tone: 'yellow',
});

export function AchievementsEditor({ initial, onSaved, notify }: SectionProps<any>) {
  const { draft, setDraft, dirty, saving, save, reset } = useSectionDraft('achievements', initial ?? { items: [] }, onSaved, notify);
  const items: AchievementItem[] = draft?.items ?? [];
  const setItems = (next: AchievementItem[]) => setDraft((d: any) => ({ ...d, items: next }));
  const patch = (i: number, p: Partial<AchievementItem>) => setItems(items.map((a, j) => (j === i ? { ...a, ...p } : a)));
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j], next[i]];
    setItems(next);
  };
  const iconBtn = 'rounded-lg p-2 text-[#52527A] hover:bg-[#F3F0FF] disabled:opacity-30';

  return (
    <div className="space-y-5">
      {items.map((a, i) => (
        <Card key={a.id} title={a.event || 'Prestasi baru'} description="Tampil di bagian Prestasi / Achievements.">
          <TextInput label="Nama lomba / ajang" value={a.event} onChange={(v) => patch(i, { event: v })} placeholder="5th International Youth Conference" />
          <StringList
            label="Penghargaan"
            items={a.awards ?? []}
            onChange={(v) => patch(i, { awards: v })}
            addLabel="Tambah penghargaan"
            hint="Satu baris per penghargaan. Pakai · untuk keterangan, misalnya: Silver Medal · Food category"
          />
          <div className="grid gap-3 sm:grid-cols-3">
            <TextInput label="Penyelenggara" value={a.organizer} onChange={(v) => patch(i, { organizer: v })} />
            <TextInput label="Lokasi" value={a.location} onChange={(v) => patch(i, { location: v })} placeholder="Kuala Lumpur, Malaysia" />
            <TextInput label="Tanggal" value={a.date} onChange={(v) => patch(i, { date: v })} placeholder="Nov 21–22, 2026" />
          </div>
          <TextArea label="Cerita singkat" value={a.description} onChange={(v) => patch(i, { description: v })} rows={3} />
          <ImageList
            label="Foto & sertifikat"
            items={a.images ?? []}
            onChange={(v) => patch(i, { images: v })}
            hint="Foto dan sertifikat ditampilkan utuh (tidak terpotong) di slider."
          />
          {(a.images ?? []).length > 0 && (
            <TextInput label="Deskripsi foto (alt)" value={a.imageAlt} onChange={(v) => patch(i, { imageAlt: v })} />
          )}
          <div className="flex items-center justify-between">
            <ToneSelect value={a.tone} onChange={(tone) => patch(i, { tone: tone as AchievementItem['tone'] })} />
            <div className="flex items-center gap-1">
              <button type="button" className={iconBtn} disabled={i === 0} onClick={() => move(i, -1)} aria-label="Naikkan">
                <ArrowUp className="h-4 w-4" />
              </button>
              <button type="button" className={iconBtn} disabled={i === items.length - 1} onClick={() => move(i, 1)} aria-label="Turunkan">
                <ArrowDown className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => confirm(`Hapus "${a.event || 'prestasi ini'}"?`) && setItems(items.filter((_, j) => j !== i))}
                className="rounded-lg p-2 text-[#52527A] hover:bg-red-50 hover:text-red-600"
                aria-label="Hapus"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        </Card>
      ))}
      <button
        type="button"
        onClick={() => setItems([...items, blankAchievement()])}
        className="inline-flex items-center gap-1.5 rounded-xl border border-dashed border-[#C9BFF2] px-3 py-2 text-sm font-semibold text-[#3B7BF5] hover:border-[#3B7BF5] hover:bg-[#EEF3FF]"
      >
        <Plus className="h-4 w-4" /> Tambah prestasi
      </button>
      <SaveBar dirty={dirty} saving={saving} onSave={save} onReset={reset} />
    </div>
  );
}

const SOCIAL_IDS = [
  { id: 'github', label: 'GitHub' },
  { id: 'linkedin', label: 'LinkedIn' },
  { id: 'instagram', label: 'Instagram' },
];

export function ContactEditor({ initial, onSaved, notify }: SectionProps<any>) {
  const { draft, setDraft, dirty, saving, save, reset } = useSectionDraft('contact', initial, onSaved, notify);
  const set = (k: string) => (v: unknown) => setDraft((d: any) => ({ ...d, [k]: v }));
  const socials: any[] = draft.socials ?? [];
  const setSocial = (i: number, patch: Record<string, string>) =>
    set('socials')(socials.map((s, j) => (j === i ? { ...s, ...patch } : s)));

  return (
    <div className="space-y-5">
      <Card title="Teks Contact">
        <TextInput label="Judul" value={draft.heading} onChange={set('heading')} />
        <TextArea label="Subteks" value={draft.subtext} onChange={set('subtext')} rows={2} />
        <p className="text-xs text-[#52527A]">Alamat email diatur di menu Profil.</p>
      </Card>
      <Card title="Media sosial" description="Ikon bulat di bawah tombol email.">
        {socials.map((s, i) => (
          <div key={i} className="grid gap-3 rounded-xl border border-[#F0ECFC] p-3 sm:grid-cols-[150px_1fr_auto_auto] sm:items-end">
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.08em] text-[#52527A]">Platform</span>
              <select
                className="w-full rounded-xl border border-[#E4DEFA] bg-white px-3 py-2.5 text-sm"
                value={s.id}
                onChange={(e) =>
                  setSocial(i, {
                    id: e.target.value,
                    label: SOCIAL_IDS.find((o) => o.id === e.target.value)?.label ?? s.label,
                  })
                }
              >
                {SOCIAL_IDS.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
            <TextInput label="Link" value={s.href} onChange={(v) => setSocial(i, { href: v })} placeholder="https://" />
            <div className="pb-2.5">
              <ToneSelect value={s.tone} onChange={(tone) => setSocial(i, { tone })} />
            </div>
            <button
              type="button"
              onClick={() => set('socials')(socials.filter((_, j) => j !== i))}
              className="mb-1 rounded-lg p-2 text-[#52527A] hover:bg-red-50 hover:text-red-600"
              aria-label="Hapus"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={() => set('socials')([...socials, { id: 'github', label: 'GitHub', href: '', tone: 'periwinkle' }])}
          className="inline-flex items-center gap-1.5 rounded-xl border border-dashed border-[#C9BFF2] px-3 py-2 text-sm font-semibold text-[#3B7BF5] hover:border-[#3B7BF5] hover:bg-[#EEF3FF]"
        >
          <Plus className="h-4 w-4" /> Tambah media sosial
        </button>
      </Card>
      <SaveBar dirty={dirty} saving={saving} onSave={save} onReset={reset} />
    </div>
  );
}

export function StickyEditor({ initial, onSaved, notify }: SectionProps<any>) {
  const { draft, setDraft, dirty, saving, save, reset } = useSectionDraft('stickyFacts', initial, onSaved, notify);
  return (
    <div className="space-y-5">
      <Card title="Sticky notes 3D" description="Fakta lucu yang muncul saat sticky note di hero diklik.">
        <TextArea
          label="Sticky note kuning"
          value={draft.yellow}
          onChange={(v) => setDraft((d: any) => ({ ...d, yellow: v }))}
          rows={2}
        />
        <TextArea
          label="Sticky note hijau"
          value={draft.mint}
          onChange={(v) => setDraft((d: any) => ({ ...d, mint: v }))}
          rows={2}
        />
      </Card>
      <SaveBar dirty={dirty} saving={saving} onSave={save} onReset={reset} />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Collections (projects, experiences)                                 */
/* ------------------------------------------------------------------ */

type Kind = 'projects' | 'experiences';

function CollectionEditor<T extends { id: string }>({
  kind,
  items,
  setItems,
  notify,
  blank,
  itemTitle,
  itemSubtitle,
  itemAccent,
  renderForm,
  noun,
}: {
  kind: Kind;
  items: T[];
  setItems: (items: T[]) => void;
  notify: Notify;
  blank: () => Omit<T, 'id'>;
  itemTitle: (item: T) => string;
  itemSubtitle: (item: T) => string;
  itemAccent?: (item: T) => string;
  renderForm: (draft: T, update: (patch: Partial<T>) => void) => ReactNode;
  noun: string;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(items[0]?.id ?? null);
  const [draft, setDraft] = useState<T | null>(null);
  const [saving, setSaving] = useState(false);
  const isNew = draft?.id === '__new__';

  const selected = items.find((it) => it.id === selectedId) ?? null;
  useEffect(() => {
    if (!isNew) setDraft(selected ? structuredClone(selected) : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, items]);

  const dirty = isNew || (draft && selected ? JSON.stringify(draft) !== JSON.stringify(selected) : false);

  const startNew = () => {
    setSelectedId(null);
    setDraft({ ...(blank() as object), id: '__new__' } as T);
  };

  const save = async () => {
    if (!draft) return;
    setSaving(true);
    try {
      const { id, ...data } = draft;
      if (isNew) {
        const res = await api.createItem(kind, data);
        const created = { ...draft, id: res.id } as T;
        setItems([...items, created]);
        setDraft(created);
        setSelectedId(res.id);
        notify(`${noun} baru ditambahkan.`);
      } else {
        await api.updateItem(kind, id, data);
        setItems(items.map((it) => (it.id === id ? draft : it)));
        notify(`${noun} tersimpan. Refresh website untuk melihatnya.`);
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal menyimpan.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (item: T) => {
    if (!window.confirm(`Hapus "${itemTitle(item)}"? Tindakan ini tidak bisa dibatalkan.`)) return;
    try {
      await api.deleteItem(kind, item.id);
      const next = items.filter((it) => it.id !== item.id);
      setItems(next);
      if (selectedId === item.id) setSelectedId(next[0]?.id ?? null);
      notify(`${noun} dihapus.`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal menghapus.', 'error');
    }
  };

  const move = async (index: number, to: number) => {
    if (to < 0 || to >= items.length) return;
    const next = [...items];
    const [it] = next.splice(index, 1);
    next.splice(to, 0, it);
    setItems(next);
    try {
      await api.reorder(kind, next.map((x) => x.id));
    } catch (err) {
      setItems(items);
      notify(err instanceof Error ? err.message : 'Gagal mengubah urutan.', 'error');
    }
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[300px_1fr] lg:items-start">
      <div className="space-y-2 lg:sticky lg:top-6">
        <button
          type="button"
          onClick={startNew}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#3B7BF5] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_10px_24px_-10px_rgba(59,123,245,0.8)] hover:bg-[#2F6AE0]"
        >
          <Plus className="h-4 w-4" /> Tambah {noun.toLowerCase()}
        </button>
        <p className="px-1 pt-2 text-xs text-[#52527A]">Urutan di sini = urutan di website.</p>
        <ul className="space-y-1.5">
          {isNew && (
            <li className="rounded-xl border-2 border-[#3B7BF5] bg-white px-3 py-2.5 text-sm font-semibold text-[#3B7BF5]">
              + {noun} baru (belum disimpan)
            </li>
          )}
          {items.map((item, i) => {
            const active = !isNew && item.id === selectedId;
            return (
              <li
                key={item.id}
                className={`group flex items-center gap-2 rounded-xl border px-3 py-2 transition ${
                  active ? 'border-[#3B7BF5] bg-white shadow-sm' : 'border-transparent bg-white/60 hover:bg-white'
                }`}
              >
                {itemAccent && (
                  <span className="h-8 w-1 shrink-0 rounded-full" style={{ background: itemAccent(item) }} />
                )}
                <button type="button" onClick={() => setSelectedId(item.id)} className="min-w-0 flex-1 text-left">
                  <span className="block truncate text-sm font-semibold text-[#1B1B3A]">{itemTitle(item)}</span>
                  <span className="block truncate text-xs text-[#52527A]">{itemSubtitle(item)}</span>
                </button>
                <div className="flex shrink-0 opacity-60 group-hover:opacity-100">
                  <button
                    type="button"
                    onClick={() => move(i, i - 1)}
                    disabled={i === 0}
                    className="rounded-md p-1 hover:bg-[#F0ECFC] disabled:opacity-30"
                    aria-label="Naikkan"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => move(i, i + 1)}
                    disabled={i === items.length - 1}
                    className="rounded-md p-1 hover:bg-[#F0ECFC] disabled:opacity-30"
                    aria-label="Turunkan"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(item)}
                    className="rounded-md p-1 hover:bg-red-50 hover:text-red-600"
                    aria-label="Hapus"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      <div>
        {draft ? (
          <>
            {renderForm(draft, (patch) => setDraft((d) => (d ? { ...d, ...patch } : d)))}
            <SaveBar
              dirty={Boolean(dirty)}
              saving={saving}
              onSave={save}
              onReset={
                isNew
                  ? () => {
                      setDraft(null);
                      setSelectedId(items[0]?.id ?? null);
                    }
                  : () => setDraft(selected ? structuredClone(selected) : null)
              }
              label={isNew ? `Tambahkan ${noun.toLowerCase()}` : 'Simpan perubahan'}
            />
          </>
        ) : (
          <Card>
            <p className="text-sm text-[#52527A]">Belum ada {noun.toLowerCase()}. Klik “Tambah” untuk membuat.</p>
          </Card>
        )}
      </div>
    </div>
  );
}

export function ProjectsEditor({
  items,
  setItems,
  notify,
}: {
  items: ProjectItem[];
  setItems: (items: ProjectItem[]) => void;
  notify: Notify;
}) {
  return (
    <CollectionEditor<ProjectItem>
      kind="projects"
      noun="Proyek"
      items={items}
      setItems={setItems}
      notify={notify}
      blank={() => ({
        title: '',
        year: String(new Date().getFullYear()),
        category: '',
        summary: '',
        coverImage: '',
        coverAlt: '',
        tags: [],
        role: '',
        duration: '',
        challenge: '',
        solution: '',
        highlights: [],
        liveUrl: '',
        repoUrl: '',
      })}
      itemTitle={(p) => p.title || 'Tanpa judul'}
      itemSubtitle={(p) => [p.category, p.year].filter(Boolean).join(' · ')}
      renderForm={(p, update) => (
        <div className="space-y-5">
          <Card title="Kartu proyek" description="Yang tampil di grid section Proyek.">
            <TextInput label="Judul" value={p.title} onChange={(v) => update({ title: v })} />
            <div className="grid gap-4 sm:grid-cols-2">
              <TextInput label="Kategori" value={p.category} onChange={(v) => update({ category: v })} placeholder="Full Stack Web App" />
              <TextInput label="Tahun" value={p.year} onChange={(v) => update({ year: v })} />
            </div>
            <TextArea label="Ringkasan" value={p.summary} onChange={(v) => update({ summary: v })} rows={3} />
            <ImageField label="Gambar cover" value={p.coverImage} onChange={(v) => update({ coverImage: v })} />
            <TextInput label="Deskripsi gambar (alt)" value={p.coverAlt} onChange={(v) => update({ coverAlt: v })} />
            <ImageList
              label="Galeri pop up"
              items={p.gallery ?? []}
              onChange={(v) => update({ gallery: v })}
              hint="Screenshot tambahan yang tampil di slider pop up setelah gambar cover."
            />
            <ToneList
              label="Tag teknologi"
              items={p.tags}
              onChange={(tags) => update({ tags: tags as ProjectItem['tags'] })}
              textKey="label"
              placeholder="React"
            />
          </Card>
          <Card title="Case study" description="Isi pop up yang terbuka saat kartu diklik.">
            <div className="grid gap-4 sm:grid-cols-2">
              <TextInput label="Peran" value={p.role} onChange={(v) => update({ role: v })} placeholder="Full Stack Developer" />
              <TextInput label="Durasi" value={p.duration} onChange={(v) => update({ duration: v })} placeholder="3 bulan" />
            </div>
            <TextArea label="Tantangan" value={p.challenge} onChange={(v) => update({ challenge: v })} rows={3} />
            <TextArea label="Solusi" value={p.solution} onChange={(v) => update({ solution: v })} rows={3} />
            <StringList label="Highlight / hasil" items={p.highlights} onChange={(v) => update({ highlights: v })} addLabel="Tambah highlight" />
            <div className="grid gap-4 sm:grid-cols-2">
              <TextInput label="Link demo" value={p.liveUrl} onChange={(v) => update({ liveUrl: v })} placeholder="https://" />
              <TextInput label="Link repo" value={p.repoUrl} onChange={(v) => update({ repoUrl: v })} placeholder="https://github.com/..." />
            </div>
          </Card>
        </div>
      )}
    />
  );
}

export function ExperiencesEditor({
  items,
  setItems,
  notify,
}: {
  items: ExperienceItem[];
  setItems: (items: ExperienceItem[]) => void;
  notify: Notify;
}) {
  return (
    <CollectionEditor<ExperienceItem>
      kind="experiences"
      noun="Pengalaman"
      items={items}
      setItems={setItems}
      notify={notify}
      blank={() => ({
        role: '',
        company: '',
        period: '',
        location: '',
        description: '',
        nodeTone: 'periwinkle',
        skills: [],
        images: [],
        imageAlt: '',
      })}
      itemTitle={(e) => e.role || 'Tanpa judul'}
      itemSubtitle={(e) => [e.company, e.period].filter(Boolean).join(' · ')}
      itemAccent={(e) => TONE_HEX[e.nodeTone as Tone] ?? '#8FA6FF'}
      renderForm={(e, update) => (
        <Card title="Detail pengalaman" description="Bisa untuk kerja, magang, organisasi/UKM, atau kepanitiaan.">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextInput label="Peran / jabatan" value={e.role} onChange={(v) => update({ role: v })} placeholder="Frontend Intern" />
            <TextInput label="Perusahaan / organisasi" value={e.company} onChange={(v) => update({ company: v })} />
            <TextInput label="Periode" value={e.period} onChange={(v) => update({ period: v })} placeholder="2024 — Sekarang" />
            <TextInput label="Lokasi" value={e.location} onChange={(v) => update({ location: v })} placeholder="Remote" />
          </div>
          <TextArea label="Deskripsi" value={e.description} onChange={(v) => update({ description: v })} rows={3} />
          <StringList label="Skill" items={e.skills} onChange={(v) => update({ skills: v })} addLabel="Tambah skill" />
          <ImageList
            label="Foto dokumentasi (opsional)"
            items={e.images ?? []}
            onChange={(v) => update({ images: v })}
            hint="Tampil sebagai slider kecil di panel detail. Urutan pertama tampil duluan."
          />
          {(e.images ?? []).length > 0 && (
            <TextInput label="Deskripsi foto (alt)" value={e.imageAlt ?? ''} onChange={(v) => update({ imageAlt: v })} />
          )}
          <div>
            <span className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.08em] text-[#52527A]">
              Warna awan di timeline
            </span>
            <ToneSelect
              value={e.nodeTone}
              options={['periwinkle', 'pink', 'mint']}
              onChange={(v) => update({ nodeTone: v as ExperienceItem['nodeTone'] })}
            />
          </div>
        </Card>
      )}
    />
  );
}

