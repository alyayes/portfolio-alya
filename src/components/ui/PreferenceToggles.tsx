import { useId } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Moon, Sun } from 'lucide-react';
import { usePreferences, useT } from '../../context/preferences';
import type { Lang } from '../../i18n/ui';
import { playHoverChime, playSoftPop, playSparkleChime } from '../../utils/sound';

const LANGS: { id: Lang; label: string }[] = [
  { id: 'id', label: 'ID' },
  { id: 'en', label: 'EN' },
];

/** Language (ID / EN) switch and light / dark theme button. */
export function PreferenceToggles({ soundEnabled, className = '' }: { soundEnabled: boolean; className?: string }) {
  const { lang, setLang, theme, toggleTheme } = usePreferences();
  const t = useT();
  const dark = theme === 'dark';
  const pillId = useId();

  return (
    <div className={`flex items-center gap-1.5 ${className}`}>
      <div role="group" aria-label={t.prefs.language} className="relative flex items-center rounded-full bg-[var(--chip)] p-0.5">
        {LANGS.map((l) => {
          const active = lang === l.id;
          return (
            <button
              key={l.id}
              type="button"
              aria-pressed={active}
              title={active ? undefined : t.prefs.switchTo}
              onMouseEnter={() => !active && playHoverChime(soundEnabled, 2)}
              onClick={() => {
                if (active) return;
                playSoftPop(soundEnabled, l.id === 'id' ? 1.05 : 1.15);
                setLang(l.id);
              }}
              className={`relative z-10 w-8 rounded-full py-1 text-[11px] font-bold tracking-wide transition-colors sm:w-9 sm:text-xs ${
                active ? 'text-[var(--on-accent)]' : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
              }`}
            >
              {active && (
                <motion.span
                  layoutId={`lang-pill-${pillId}`}
                  aria-hidden="true"
                  className="glitter-badge !absolute inset-0 -z-10 rounded-full"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                />
              )}
              {l.label}
            </button>
          );
        })}
      </div>

      <button
        type="button"
        aria-label={dark ? t.prefs.light : t.prefs.dark}
        title={dark ? t.prefs.light : t.prefs.dark}
        onMouseEnter={() => playHoverChime(soundEnabled, 3)}
        onClick={() => {
          playSparkleChime(soundEnabled);
          toggleTheme();
        }}
        className="relative flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-[var(--chip)] text-[var(--ink)] transition-transform hover:-translate-y-0.5 sm:h-9 sm:w-9"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={theme}
            initial={{ y: 14, rotate: -60, opacity: 0 }}
            animate={{ y: 0, rotate: 0, opacity: 1 }}
            exit={{ y: -14, rotate: 60, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="flex"
          >
            {dark ? <Moon className="h-4 w-4 text-[#C7B8FF]" /> : <Sun className="h-4 w-4 text-[#F5A524]" />}
          </motion.span>
        </AnimatePresence>
      </button>
    </div>
  );
}
