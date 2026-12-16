import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { portfolioData, type ContentOverlay } from '../data/portfolio';
import { UI, type Lang, type UIStrings } from '../i18n/ui';

export type Theme = 'light' | 'dark';

interface Preferences {
  lang: Lang;
  theme: Theme;
  setLang: (lang: Lang) => void;
  toggleTheme: () => void;
}

const PreferencesContext = createContext<Preferences | null>(null);

const LANG_KEY = 'alya-lang';
const THEME_KEY = 'alya-theme';

function initialLang(): Lang {
  const saved = localStorage.getItem(LANG_KEY);
  if (saved === 'id' || saved === 'en') return saved;
  return navigator.language?.toLowerCase().startsWith('id') ? 'id' : 'en';
}

function initialTheme(): Theme {
  const saved = localStorage.getItem(THEME_KEY);
  if (saved === 'light' || saved === 'dark') return saved;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

/** Apply the theme class before React renders so the page never flashes the wrong colours. */
export function applyInitialTheme() {
  document.documentElement.classList.toggle('dark', initialTheme() === 'dark');
}

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initialLang);
  const [theme, setTheme] = useState<Theme>(initialTheme);

  useEffect(() => {
    document.documentElement.lang = lang;
    localStorage.setItem(LANG_KEY, lang);
  }, [lang]);

  useEffect(() => {
    const root = document.documentElement;
    // brief colour transition only while switching, so normal hovers stay snappy
    root.classList.add('theme-switching');
    root.classList.toggle('dark', theme === 'dark');
    localStorage.setItem(THEME_KEY, theme);
    const t = window.setTimeout(() => root.classList.remove('theme-switching'), 450);
    return () => window.clearTimeout(t);
  }, [theme]);

  const setLang = useCallback((next: Lang) => setLangState(next), []);
  const toggleTheme = useCallback(() => setTheme((t) => (t === 'dark' ? 'light' : 'dark')), []);

  const value = useMemo(() => ({ lang, theme, setLang, toggleTheme }), [lang, theme, setLang, toggleTheme]);
  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences() {
  const ctx = useContext(PreferencesContext);
  if (!ctx) throw new Error('usePreferences must be used inside PreferencesProvider');
  return ctx;
}

/** UI strings (buttons, labels, small helper text) in the current language. */
export function useT(): UIStrings {
  return UI[usePreferences().lang];
}

/** Merge an overlay onto a base object; arrays and primitives are replaced when the overlay has a non-empty value. */
function overlay<T>(base: T, patch: unknown): T {
  if (patch === undefined || patch === null || patch === '') return base;
  if (Array.isArray(patch)) return (patch.length ? patch : base) as T;
  if (typeof patch !== 'object' || typeof base !== 'object' || base === null || Array.isArray(base)) return patch as T;
  const out: Record<string, unknown> = { ...(base as Record<string, unknown>) };
  for (const [k, v] of Object.entries(patch as Record<string, unknown>)) out[k] = overlay(out[k], v);
  return out as T;
}

/**
 * Portfolio content in the current language. English is what the CMS stores;
 * Indonesian comes from the `translations.id` overlay, matched per project/experience id.
 */
export function useContent() {
  const { lang } = usePreferences();
  return useMemo(() => {
    const data = portfolioData;
    if (lang !== 'id') return data;
    const tr: ContentOverlay = data.translations?.id ?? {};
    const education = data.about.education ?? [];
    return {
      ...data,
      person: overlay(data.person, tr.person),
      marqueePhrase: tr.marqueePhrase || data.marqueePhrase,
      stickyFacts: overlay(data.stickyFacts, tr.stickyFacts),
      contact: overlay(data.contact, tr.contact),
      about: {
        ...overlay(data.about, { ...tr.about, education: undefined }),
        education: education.map((e, i) => overlay(e, tr.about?.education?.[i])),
      },
      projects: data.projects.map((p) => overlay(p, tr.projects?.[p.id])),
      experience: data.experience.map((e) => overlay(e, tr.experience?.[e.id])),
      achievements: (data.achievements ?? []).map((a) => overlay(a, tr.achievements?.[a.id])),
    };
  }, [lang]);
}
