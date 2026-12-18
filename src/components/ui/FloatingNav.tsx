import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Menu, X } from 'lucide-react';
import { portfolioData } from '../../data/portfolio';
import { playHoverChime, playSoftPop, playSparkleChime } from '../../utils/sound';
import { BrandLogo } from './BrandLogo';
import { PreferenceToggles } from './PreferenceToggles';
import { useT } from '../../context/preferences';

interface FloatingNavProps {
  activeSection: string;
  onNavigate: (sectionId: string) => void;
  soundEnabled: boolean;
}

export function FloatingNav({ activeSection, onNavigate, soundEnabled }: FloatingNavProps) {
  const t = useT();
  const [menuOpen, setMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);

  const labelFor = (id: string) => t.nav[id as keyof typeof t.nav] ?? id;
  const activeLabel = activeSection === 'home' ? t.nav.homeLabel : labelFor(activeSection);

  // Close the phone menu on Escape, on a tap outside it, or when the screen gets wide.
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMenuOpen(false);
    const onDown = (e: PointerEvent) => {
      if (!headerRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    const wide = window.matchMedia('(min-width: 768px)');
    const onWide = () => wide.matches && setMenuOpen(false);
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onDown);
    wide.addEventListener('change', onWide);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onDown);
      wide.removeEventListener('change', onWide);
    };
  }, [menuOpen]);

  const go = (id: string) => {
    setMenuOpen(false);
    onNavigate(id);
  };

  const toggleMenu = () => {
    playSoftPop(soundEnabled, 1.05);
    setMenuOpen((o) => !o);
  };

  return (
    <header
      ref={headerRef}
      className="fixed top-4 md:top-5 inset-x-0 z-40 flex flex-col items-center px-3 pointer-events-none"
    >
      <nav
        aria-label={t.nav.primary}
        className="pointer-events-auto glitter-glass-nav w-full max-w-[920px] flex md:grid md:grid-cols-[auto_1fr_auto] items-center justify-between gap-2 md:gap-3 px-2 md:px-3 lg:px-4 py-1.5 md:py-2 rounded-full"
      >
        {/* Left: logo, returns to the first page */}
        <button
          type="button"
          onMouseEnter={() => playHoverChime(soundEnabled, 0)}
          onClick={() => {
            playSparkleChime(soundEnabled);
            go('home');
          }}
          aria-label={t.nav.home}
          className="group relative z-10 justify-self-start inline-flex items-center gap-2 lg:gap-2.5 pl-1 pr-1.5 lg:pr-3 py-1 rounded-full hover:bg-[var(--chip)] transition-all duration-150 cursor-pointer shrink-0"
        >
          <BrandLogo />
          <span className="hidden lg:inline font-display font-semibold text-lg tracking-[0.04em] text-[var(--ink)] leading-none">
            {portfolioData.person.initials}
          </span>
        </button>

        {/* Tablet / desktop: all links in a row */}
        <div className="relative z-10 hidden md:flex min-w-0 items-center justify-self-center gap-0.5 lg:gap-2">
          {portfolioData.navLinks.map((item, idx) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'true' : undefined}
                onMouseEnter={() => playHoverChime(soundEnabled, idx + 1)}
                onClick={() => {
                  playSoftPop(soundEnabled, 1.05);
                  go(item.id);
                }}
                className={`px-2 lg:px-3 xl:px-4 py-2 rounded-full text-[12.5px] lg:text-sm font-medium whitespace-nowrap shrink-0 transition-all duration-150 cursor-pointer ${
                  isActive
                    ? 'glitter-badge text-[var(--on-accent)] font-semibold'
                    : 'text-[var(--ink)]/82 hover:text-[var(--ink)] hover:bg-[var(--chip)]'
                }`}
              >
                {labelFor(item.id)}
              </button>
            );
          })}
        </div>

        {/* Phone: the page you're on; tapping it opens the menu too */}
        <button
          type="button"
          onClick={toggleMenu}
          aria-hidden="true"
          tabIndex={-1}
          className="relative z-10 md:hidden min-w-0 flex-1 rounded-full glitter-badge px-3 py-1.5 text-center text-[13px] font-semibold text-[var(--on-accent)] cursor-pointer"
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={activeLabel}
              className="block truncate"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
            >
              {activeLabel}
            </motion.span>
          </AnimatePresence>
        </button>

        {/* Right: language + theme, and the menu button on phones */}
        <div className="relative z-10 flex items-center gap-1.5 justify-self-end shrink-0">
          <PreferenceToggles soundEnabled={soundEnabled} />
          <button
            type="button"
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label={menuOpen ? t.nav.closeMenu : t.nav.openMenu}
            onClick={toggleMenu}
            className="md:hidden grid h-8 w-8 place-items-center rounded-full bg-[var(--chip)] text-[var(--ink)] cursor-pointer"
          >
            {menuOpen ? <X size={16} /> : <Menu size={16} />}
          </button>
        </div>
      </nav>

      {/* Phone menu: full page names, the same ones the desktop bar uses */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            id="mobile-menu"
            initial={{ opacity: 0, y: -10, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.97 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="pointer-events-auto glitter-glass-nav mt-2 w-full max-w-[920px] origin-top rounded-3xl p-2 md:hidden"
          >
            <ul className="relative z-10 grid grid-cols-2 gap-1.5">
              {portfolioData.navLinks.map((item, idx) => {
                const isActive = activeSection === item.id;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      aria-current={isActive ? 'true' : undefined}
                      onClick={() => {
                        playSoftPop(soundEnabled, 1 + idx * 0.04);
                        go(item.id);
                      }}
                      className={`w-full rounded-2xl px-3 py-2.5 text-left text-sm font-medium transition-colors cursor-pointer ${
                        isActive
                          ? 'glitter-badge text-[var(--on-accent)] font-semibold'
                          : 'text-[var(--ink)] hover:bg-[var(--chip)]'
                      }`}
                    >
                      {labelFor(item.id)}
                    </button>
                  </li>
                );
              })}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
