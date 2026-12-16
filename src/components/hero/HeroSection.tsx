import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, MousePointerClick } from 'lucide-react';
import { AlyaOSDesktop } from './AlyaOSDesktop';
import { useContent, useT } from '../../context/preferences';
import { CloudLoader } from '../three/CloudLoader';
import type { DesktopWindowId } from '../three/DesktopOS';
import { playHoverChime, playSoftPop } from '../../utils/sound';

const HeroScene = lazy(() => import('../three/HeroScene'));

interface HeroSectionProps {
  onNavigate: (sectionId: string) => void;
  interactiveMode: boolean;
  soundEnabled: boolean;
  reducedMotion: boolean;
  isMobile: boolean;
  onHoverObjectChange: (hovering: boolean) => void;
}

const SKY_SPARKLES = [
  { top: '12%', left: '14%', size: 12, delay: '0s', dur: '3.2s' },
  { top: '20%', left: '84%', size: 14, delay: '0.8s', dur: '3.9s' },
  { top: '34%', left: '9%', size: 10, delay: '1.4s', dur: '4.1s' },
  { top: '27%', left: '72%', size: 11, delay: '0.4s', dur: '3.5s' },
  { top: '52%', left: '17%', size: 9, delay: '1.9s', dur: '3.7s' },
  { top: '48%', left: '88%', size: 13, delay: '1.1s', dur: '4.4s' },
  { top: '67%', left: '79%', size: 10, delay: '0.5s', dur: '3.3s' },
  { top: '76%', left: '25%', size: 11, delay: '2.2s', dur: '3.8s' },
];

export function HeroSection({
  onNavigate,
  interactiveMode,
  soundEnabled,
  reducedMotion,
  isMobile,
  onHoverObjectChange,
}: HeroSectionProps) {
  const portfolioData = useContent();
  const t = useT();
  const heroContainerRef = useRef<HTMLDivElement>(null);
  const [sceneReady, setSceneReady] = useState(false);
  const [isHeroVisible, setIsHeroVisible] = useState(true);
  const [activeOsWindow, setActiveOsWindow] = useState<DesktopWindowId>('welcome');
  const [zoomed, setZoomed] = useState(false);
  // after the camera flies into the CRT we swap the 3D screen for the real (HTML) AlyaOS desktop
  const [entered, setEntered] = useState(false);
  const enterTimer = useRef<number | undefined>(undefined);

  const enterScreen = useCallback(() => {
    setZoomed(true);
    window.clearTimeout(enterTimer.current);
    enterTimer.current = window.setTimeout(() => setEntered(true), reducedMotion ? 0 : 950);
  }, [reducedMotion]);

  // reverse of entering: the page sinks back into the screen first, then the camera flies out
  const exitZoom = useCallback(() => {
    window.clearTimeout(enterTimer.current);
    setEntered(false);
    setActiveOsWindow('welcome');
    enterTimer.current = window.setTimeout(() => setZoomed(false), reducedMotion ? 0 : 300);
  }, [reducedMotion]);

  // Esc also works during the fly-in, before the desktop is shown
  useEffect(() => {
    if (!zoomed || entered) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') exitZoom();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [zoomed, entered, exitZoom]);

  useEffect(() => {
    if (!isHeroVisible && zoomed) exitZoom();
  }, [isHeroVisible, zoomed, exitZoom]);

  useEffect(() => {
    const el = heroContainerRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsHeroVisible(entry.isIntersecting);
      },
      { threshold: 0.05 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Apps on the 3D screen are only previews; the real apps live in the HTML desktop.
  const handleOsSelect = (id: DesktopWindowId) => {
    if (!zoomed) return;
    setActiveOsWindow(id);
  };

  const openSection = (sectionId: string) => {
    exitZoom();
    window.setTimeout(() => onNavigate(sectionId), 450);
  };

  return (
    <section
      id="home"
      aria-label={t.hero.region}
      className="relative w-full min-h-[680px] h-screen p-3 bg-[var(--color-surface-page)]"
    >
      <div
        ref={heroContainerRef}
        className="relative w-full h-full rounded-[28px] overflow-hidden sky-hero-gradient flex flex-col justify-between shadow-[0_24px_60px_-20px_rgba(59,123,245,0.28)]"
      >
        {/* Twinkling CSS sky sparkles */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
          {SKY_SPARKLES.map((star, idx) => (
            <svg
              key={idx}
              viewBox="0 0 24 24"
              className="absolute animate-twinkle"
              style={
                {
                  top: star.top,
                  left: star.left,
                  width: star.size,
                  height: star.size,
                  '--twinkle-delay': star.delay,
                  '--twinkle-duration': star.dur,
                } as React.CSSProperties
              }
            >
              <path
                d="M12 0 L14.6 9.4 L24 12 L14.6 14.6 L12 24 L9.4 14.6 L0 12 L9.4 9.4 Z"
                fill="rgba(255,255,255,0.9)"
              />
            </svg>
          ))}
        </div>

        {/* Giant condensed marquee BEHIND the 3D computer — unclipped with smooth vertical feather */}
        <div
          aria-hidden="true"
          className={`absolute inset-x-0 top-[57%] -translate-y-1/2 z-[2] pointer-events-none select-none overflow-hidden py-6 transition-opacity duration-500 ${zoomed ? 'opacity-0' : 'opacity-100'}`}
          style={{
            maskImage:
              'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.85) 24%, rgba(0,0,0,0.85) 76%, transparent 100%)',
            WebkitMaskImage:
              'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.85) 24%, rgba(0,0,0,0.85) 76%, transparent 100%)',
          }}
        >
          <div className="animate-marquee">
            {[0, 1].map((dup) => (
              <span
                key={dup}
                className="font-marquee font-extralight uppercase tracking-[0.03em] text-white/24 whitespace-nowrap leading-[1.15] antialiased"
                style={{ fontSize: isMobile ? '17vh' : '30vh' }}
              >
                {portfolioData.marqueePhrase}
                {portfolioData.marqueePhrase}
              </span>
            ))}
          </div>
        </div>

        {/* Top-center greeting, giant serif name, and one-line tagline */}
        <div
          className={`relative z-20 pt-24 sm:pt-[100px] pb-1 px-6 text-center pointer-events-none shrink-0 transition-all duration-500 ${zoomed ? 'opacity-0 -translate-y-6' : 'opacity-100'}`}
        >
          <p
            className="font-display italic text-white/95 text-sky-shadow leading-none mb-1"
            style={{ fontSize: 'var(--text-hero-greeting)' }}
          >
            {portfolioData.person.greeting}
          </p>
          <h1
            className="font-display font-medium text-white text-sky-shadow tracking-[-0.025em] leading-[1.04]"
            style={{ fontSize: 'var(--text-hero-name)' }}
          >
            {portfolioData.person.fullName}
          </h1>
          <p className="mt-2.5 mx-auto max-w-[46ch] lg:max-w-[66ch] text-xs sm:text-sm font-medium text-white/85 text-sky-shadow">
            {portfolioData.person.tagline}
          </p>
        </div>

        {/* Full-bleed 3D Diorama Canvas so clouds/mist blend smoothly with zero rectangular clipping */}
        <div
          className="absolute inset-0 w-full h-full z-10 isolate"
          style={{
            maskImage: 'linear-gradient(to bottom, transparent 0%, black 10%, black 100%)',
            WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, black 10%, black 100%)',
          }}
        >
          {!sceneReady && (
            <div className="w-full h-full pt-32 flex items-center justify-center">
              <CloudLoader ready={sceneReady} />
            </div>
          )}
          <Suspense
            fallback={
              <div className="w-full h-full pt-32 flex items-center justify-center">
                <CloudLoader />
              </div>
            }
          >
            <HeroScene
              interactiveMode={interactiveMode}
              isMobile={isMobile}
              isHeroVisible={isHeroVisible}
              reducedMotion={reducedMotion}
              soundEnabled={soundEnabled}
              activeWindow={activeOsWindow}
              onSelectApp={handleOsSelect}
              onSceneReady={() => setSceneReady(true)}
              onHoverObjectChange={onHoverObjectChange}
              zoomed={zoomed}
              onRequestZoom={enterScreen}
            />
          </Suspense>
        </div>

        {/* Zoom hint / exit controls */}
        {sceneReady && !zoomed && (
          <div className="pointer-events-none absolute inset-x-0 bottom-20 z-20 flex justify-center md:bottom-8">
            <button
              type="button"
              onClick={() => {
                playSoftPop(soundEnabled, 1.1);
                enterScreen();
              }}
              className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-white/40 bg-white/25 px-4 py-2 text-xs font-medium text-white text-sky-shadow transition-all hover:-translate-y-0.5 hover:bg-white/35"
            >
              <MousePointerClick className="h-3.5 w-3.5" />
              <span className="md:hidden">{t.hero.tapToEnter}</span>
              <span className="hidden md:inline">{t.hero.clickToEnter}</span>
            </button>
          </div>
        )}
        <AlyaOSDesktop
          open={entered}
          soundEnabled={soundEnabled}
          onExit={() => {
            playSoftPop(soundEnabled, 0.95);
            exitZoom();
          }}
          onOpenSection={openSection}
        />

        {/* Bottom-right "Scroll to explore ↓" pill (Desktop) */}
        <button
          type="button"
          onMouseEnter={() => playHoverChime(soundEnabled, 3)}
          onClick={() => {
            playSoftPop(soundEnabled, 1.0);
            onNavigate('about');
          }}
          className={`${zoomed ? 'md:hidden' : 'md:inline-flex'} hidden items-center gap-2 absolute right-8 bottom-8 z-20 px-4 py-2 rounded-full bg-white/22 hover:bg-white/32 border border-white/35 text-xs font-medium text-white text-sky-shadow transition-all duration-150 hover:-translate-y-0.5 cursor-pointer shadow-[0_6px_18px_rgba(27,45,110,0.12)]`}
        >
          <span>{t.hero.scroll}</span>
          <ArrowDown className="w-3.5 h-3.5" />
        </button>

        {/* Mobile bottom spacing & compact action hint */}
        <div className="md:hidden relative z-20 pb-6 px-4 flex justify-center">
          <button
            type="button"
            onClick={() => onNavigate('about')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/25 border border-white/40 text-xs font-medium text-white text-sky-shadow"
          >
            <span>{t.hero.scroll}</span>
            <ArrowDown className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </section>
  );
}
