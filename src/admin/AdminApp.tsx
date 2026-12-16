import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  Briefcase,
  Trophy,
  Inbox,
  ExternalLink,
  FolderKanban,
  Loader2,
  LogOut,
  Mail,
  StickyNote,
  UserRound,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';
import { BrandLogo } from '../components/ui/BrandLogo';
import { Inbox as InboxPage } from './Inbox';
import { api, getToken, setToken, UnauthorizedError, type AdminContent } from './api';
import {
  AboutEditor,
  AchievementsEditor,
  ContactEditor,
  ExperiencesEditor,
  ProfileEditor,
  ProjectsEditor,
  StickyEditor,
  type Notify,
} from './editors';

type Page = 'inbox' | 'profile' | 'about' | 'experience' | 'achievements' | 'projects' | 'contact' | 'sticky';

const PAGES: { id: Page; label: string; icon: LucideIcon; description: string }[] = [
  { id: 'profile', label: 'Profil & Hero', icon: UserRound, description: 'Nama, tagline, email, dan foto.' },
  { id: 'about', label: 'Tentang', icon: Sparkles, description: 'Bio dan daftar tools favorit.' },
  { id: 'experience', label: 'Pengalaman', icon: Briefcase, description: 'Kerja, magang, organisasi, kepanitiaan.' },
  { id: 'achievements', label: 'Prestasi', icon: Trophy, description: 'Juara, medali, dan penghargaan.' },
  { id: 'projects', label: 'Proyek', icon: FolderKanban, description: 'Kartu proyek dan isi case study.' },
  { id: 'contact', label: 'Kontak', icon: Mail, description: 'Teks ajakan dan link media sosial.' },
  { id: 'sticky', label: 'Sticky notes', icon: StickyNote, description: 'Fakta lucu di sticky note 3D.' },
  { id: 'inbox', label: 'Pesan masuk', icon: Inbox, description: 'Pesan dari form Kirim pesan di website.' },
];

function LoginScreen({ onLogin }: { onLogin: () => void }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const { token } = await api.login(password);
      setToken(token);
      onLogin();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login gagal.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="sky-hero-gradient flex min-h-screen items-center justify-center p-4">
      <form
        onSubmit={submit}
        className="w-full max-w-sm rounded-[24px] border border-white/70 bg-white/90 p-7 shadow-[0_30px_70px_-24px_rgba(27,45,110,0.45)] backdrop-blur"
      >
        <div className="mb-6 flex items-center gap-3">
          <BrandLogo className="h-10 w-10" />
          <div>
            <h1 className="text-lg font-bold text-[#1B1B3A]">Portfolio CMS</h1>
            <p className="text-sm text-[#52527A]">Masuk untuk mengedit konten.</p>
          </div>
        </div>
        <label className="block">
          <span className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.08em] text-[#52527A]">Password</span>
          <input
            type="password"
            autoFocus
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-xl border border-[#E4DEFA] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#3B7BF5] focus:ring-4 focus:ring-[#3B7BF5]/10"
          />
        </label>
        {error && <p className="mt-3 text-sm font-medium text-red-600">{error}</p>}
        <button
          type="submit"
          disabled={busy || !password}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#3B7BF5] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_10px_24px_-10px_rgba(59,123,245,0.8)] hover:bg-[#2F6AE0] disabled:opacity-60"
        >
          {busy && <Loader2 className="h-4 w-4 animate-spin" />}
          Masuk
        </button>
        <a href="/" className="mt-4 block text-center text-sm text-[#52527A] hover:text-[#3B7BF5]">
          ← Kembali ke website
        </a>
      </form>
    </div>
  );
}

export default function AdminApp() {
  const [authed, setAuthed] = useState<boolean | null>(getToken() ? null : false);
  const [content, setContent] = useState<AdminContent | null>(null);
  const [loadError, setLoadError] = useState('');
  const [page, setPage] = useState<Page>(() => {
    const fromHash = window.location.hash.slice(1) as Page;
    return PAGES.some((p) => p.id === fromHash) ? fromHash : 'profile';
  });
  const [toast, setToast] = useState<{ message: string; kind: 'ok' | 'error' } | null>(null);
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    document.title = 'Admin · Portfolio CMS';
  }, []);

  const notify: Notify = useCallback((message, kind = 'ok') => {
    setToast({ message, kind });
    window.setTimeout(() => setToast((t) => (t?.message === message ? null : t)), 3200);
  }, []);

  const load = useCallback(async () => {
    setLoadError('');
    try {
      const data = await api.load();
      setContent(data);
      setAuthed(true);
      api.messages().then((list) => setUnread(list.filter((m) => !m.read).length), () => {});
    } catch (err) {
      if (err instanceof UnauthorizedError) {
        setAuthed(false);
        return;
      }
      setLoadError(err instanceof Error ? err.message : 'Gagal memuat konten.');
      setAuthed(true);
    }
  }, []);

  useEffect(() => {
    if (authed !== false) load();
  }, [authed, load]);

  // Any request that comes back 401 clears the token: drop back to the login screen.
  useEffect(() => {
    const onUnauthorized = () => setAuthed(false);
    window.addEventListener('cms-unauthorized', onUnauthorized);
    return () => window.removeEventListener('cms-unauthorized', onUnauthorized);
  }, []);

  const goTo = (id: Page) => {
    setPage(id);
    window.history.replaceState(null, '', `#${id}`);
    window.scrollTo({ top: 0 });
  };

  if (authed === false) return <LoginScreen onLogin={() => setAuthed(null)} />;

  const current = PAGES.find((p) => p.id === page)!;
  const sections = content?.sections;

  return (
    <div className="min-h-screen bg-[#F4F1FF] text-[#1B1B3A]">
      <div className="mx-auto flex max-w-[1320px] flex-col lg:flex-row">
        {/* Sidebar */}
        <aside className="border-b border-[#EAE4FC] bg-white/80 p-4 backdrop-blur lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:shrink-0 lg:border-b-0 lg:border-r lg:p-5">
          <div className="flex items-center gap-2.5 lg:mb-8">
            <BrandLogo />
            <div className="leading-tight">
              <p className="text-sm font-bold">Portfolio CMS</p>
              <p className="text-xs text-[#52527A]">{sections?.person?.fullName ?? '…'}</p>
            </div>
          </div>
          <nav className="no-scrollbar -mx-1 mt-4 flex gap-1 overflow-x-auto lg:mx-0 lg:mt-0 lg:flex-col">
            {PAGES.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => goTo(id)}
                className={`flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold transition ${
                  page === id ? 'bg-[#3B7BF5] text-white shadow-[0_8px_20px_-10px_rgba(59,123,245,0.9)]' : 'text-[#52527A] hover:bg-[#F0ECFC]'
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
                {id === 'inbox' && unread > 0 && (
                  <span className={`ml-auto rounded-full px-1.5 text-[11px] font-bold ${page === id ? 'bg-white/25 text-white' : 'bg-[#3B7BF5] text-white'}`}>
                    {unread}
                  </span>
                )}
              </button>
            ))}
          </nav>
          <div className="mt-4 hidden space-y-1 border-t border-[#EAE4FC] pt-4 lg:block">
            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold text-[#52527A] hover:bg-[#F0ECFC]"
            >
              <ExternalLink className="h-4 w-4" /> Lihat website
            </a>
            <button
              type="button"
              onClick={() => {
                setToken(null);
                setAuthed(false);
              }}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold text-[#52527A] hover:bg-red-50 hover:text-red-600"
            >
              <LogOut className="h-4 w-4" /> Keluar
            </button>
          </div>
        </aside>

        {/* Main */}
        <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-10">
          <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-2xl font-bold sm:text-3xl">{current.label}</h2>
              <p className="mt-1 text-sm text-[#52527A]">{current.description}</p>
            </div>
            <div className="flex gap-2 lg:hidden">
              <a href="/" target="_blank" rel="noreferrer" className="rounded-xl bg-white px-3 py-2 text-sm font-semibold text-[#52527A]">
                Lihat website
              </a>
              <button
                type="button"
                onClick={() => {
                  setToken(null);
                  setAuthed(false);
                }}
                className="rounded-xl bg-white px-3 py-2 text-sm font-semibold text-[#52527A]"
              >
                Keluar
              </button>
            </div>
          </header>

          {loadError && (
            <div className="mb-5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {loadError}{' '}
              <button type="button" className="font-semibold underline" onClick={load}>
                Coba lagi
              </button>
            </div>
          )}

          {!content || !sections ? (
            !loadError && (
              <div className="flex items-center gap-2 text-sm text-[#52527A]">
                <Loader2 className="h-4 w-4 animate-spin" /> Memuat konten…
              </div>
            )
          ) : (
            <>
              {page === 'profile' && (
                <ProfileEditor
                  person={sections.person}
                  hero={sections.hero}
                  notify={notify}
                  onSaved={(person, hero) =>
                    setContent((c) => c && { ...c, sections: { ...c.sections, person, hero } })
                  }
                />
              )}
              {page === 'about' && (
                <AboutEditor
                  initial={sections.about}
                  notify={notify}
                  onSaved={(about) => setContent((c) => c && { ...c, sections: { ...c.sections, about } })}
                />
              )}
              {page === 'achievements' && (
                <AchievementsEditor
                  initial={sections.achievements}
                  notify={notify}
                  onSaved={(achievements) => setContent((c) => c && { ...c, sections: { ...c.sections, achievements } })}
                />
              )}
              {page === 'contact' && (
                <ContactEditor
                  initial={sections.contact}
                  notify={notify}
                  onSaved={(contact) => setContent((c) => c && { ...c, sections: { ...c.sections, contact } })}
                />
              )}
              {page === 'sticky' && (
                <StickyEditor
                  initial={sections.stickyFacts}
                  notify={notify}
                  onSaved={(stickyFacts) =>
                    setContent((c) => c && { ...c, sections: { ...c.sections, stickyFacts } })
                  }
                />
              )}
              {page === 'projects' && (
                <ProjectsEditor
                  items={content.projects}
                  setItems={(projects) => setContent((c) => c && { ...c, projects })}
                  notify={notify}
                />
              )}
              {page === 'inbox' && <InboxPage notify={notify} onUnread={setUnread} />}
              {page === 'experience' && (
                <ExperiencesEditor
                  items={content.experiences}
                  setItems={(experiences) => setContent((c) => c && { ...c, experiences })}
                  notify={notify}
                />
              )}
            </>
          )}
        </main>
      </div>

      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 max-w-sm rounded-2xl px-4 py-3 text-sm font-semibold shadow-xl ${
            toast.kind === 'error' ? 'bg-red-600 text-white' : 'bg-[#1B1B3A] text-white'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
