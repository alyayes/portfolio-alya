import { useEffect, useRef } from 'react';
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
  const linksRef = useRef<HTMLDivElement>(null);

  // On narrow screens the links scroll sideways: keep the active one in view.
  useEffect(() => {
    const box = linksRef.current;
    const active = box?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!box || !active || box.scrollWidth <= box.clientWidth) return;
    const target = active.offsetLeft - (box.clientWidth - active.offsetWidth) / 2;
    box.scrollTo({ left: Math.max(0, target), behavior: 'smooth' });
  }, [activeSection]);

  return (
    <header className="fixed top-4 sm:top-5 inset-x-0 z-40 flex justify-center px-3 pointer-events-none">
      <nav
        aria-label={t.nav.primary}
        className="pointer-events-auto glitter-glass-nav w-full max-w-[920px] flex sm:grid sm:grid-cols-[1fr_auto_1fr] items-center justify-between gap-1.5 sm:gap-3 px-2 sm:px-4 py-1.5 sm:py-2 rounded-full"
      >
        {/* Left: Brand Name Logo (click returns to first page #home) */}
        <button
          type="button"
          onMouseEnter={() => playHoverChime(soundEnabled, 0)}
          onClick={() => {
            playSparkleChime(soundEnabled);
            onNavigate('home');
          }}
          aria-label={t.nav.home}
          className="group relative z-10 justify-self-start inline-flex items-center gap-2 sm:gap-2.5 pl-1 pr-1.5 sm:pr-3 py-1 rounded-full hover:bg-[var(--chip)] transition-all duration-150 cursor-pointer shrink-0"
        >
          <BrandLogo />
          <span className="hidden min-[400px]:inline font-display font-semibold text-base sm:text-lg tracking-[0.04em] text-[var(--ink)] leading-none">
            {portfolioData.person.initials}
          </span>
        </button>

        {/* Center: Navigation Links */}
        <div
          ref={linksRef}
          className="relative z-10 flex min-w-0 items-center gap-0.5 overflow-x-auto [scrollbar-width:none] sm:justify-self-center sm:gap-1 lg:gap-2 [&::-webkit-scrollbar]:hidden"
        >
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
                  onNavigate(item.id);
                }}
                className={`px-[7px] sm:px-2.5 lg:px-4 py-1.5 sm:py-2 rounded-full text-[11px] sm:text-sm font-medium whitespace-nowrap shrink-0 transition-all duration-150 cursor-pointer ${
                  isActive
                    ? 'glitter-badge text-[var(--on-accent)] font-semibold'
                    : 'text-[var(--ink)]/82 hover:text-[var(--ink)] hover:bg-[var(--chip)]'
                }`}
              >
                <span className="hidden sm:inline">{t.nav[item.id as keyof typeof t.nav] ?? item.label}</span>
                <span className="sm:hidden">{t.navShort[item.id] ?? t.nav[item.id as keyof typeof t.nav] ?? item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Right: language + theme switches (desktop). On phones they float at the bottom-right. */}
        <PreferenceToggles soundEnabled={soundEnabled} className="relative z-10 hidden justify-self-end sm:flex" />
      </nav>
    </header>
  );
}
