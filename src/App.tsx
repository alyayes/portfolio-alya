import { useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import { MotionConfig } from 'motion/react';
import { portfolioData } from './data/portfolio';
import { HeroSection } from './components/hero/HeroSection';
import { WorkSection } from './components/sections/WorkSection';
import { AboutSection } from './components/sections/AboutSection';
import { EducationSection } from './components/sections/EducationSection';
import { AchievementsSection } from './components/sections/AchievementsSection';
import { ExperienceSection } from './components/sections/ExperienceSection';
import { ContactSection } from './components/sections/ContactSection';
import { Footer } from './components/sections/Footer';
import { PageCurtain } from './components/ui/PageCurtain';
import { CustomCursor } from './components/ui/CustomCursor';
import { FloatingNav } from './components/ui/FloatingNav';
import { MusicToggle } from './components/ui/MusicToggle';
import { PreferenceToggles } from './components/ui/PreferenceToggles';
import { getStoredSoundPreference, isAudioUnlocked, registerAudioUnlock, setAmbientMusicEnabled } from './utils/sound';

const SPOT_RADIUS = 280;

export default function App() {
  const [isMobile, setIsMobile] = useState(() => (typeof window !== 'undefined' ? window.innerWidth < 768 : false));
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : false,
  );

  // Interactive Mode is always active on desktop
  const interactiveMode = !isMobile;

  // Sound & ambient music enabled by default (toggleable via MusicToggle)
  const [soundEnabled, setSoundEnabled] = useState(getStoredSoundPreference);
  const [audioUnlocked, setAudioUnlocked] = useState(() => isAudioUnlocked());
  const [activeSection, setActiveSection] = useState('home');
  const [hovering3D, setHovering3D] = useState(false);

  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    return registerAudioUnlock(() => {
      setAudioUnlocked(true);
    });
  }, []);

  const handleToggleSound = () => {
    if (soundEnabled && !isAudioUnlocked()) {
      // First click on "Play Music" unlocks audio while keeping sound ON
      setAmbientMusicEnabled(true);
      setAudioUnlocked(true);
      return;
    }
    const next = !soundEnabled;
    setSoundEnabled(next);
    setAmbientMusicEnabled(next);
    if (next) {
      setAudioUnlocked(true);
    }
  };

  useEffect(() => {
    const mqMobile = window.matchMedia('(max-width: 767px)');
    const mqMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    const updateMobile = () => {
      setIsMobile(mqMobile.matches);
    };
    const updateMotion = () => setReducedMotion(mqMotion.matches);

    updateMobile();
    updateMotion();

    mqMobile.addEventListener('change', updateMobile);
    mqMotion.addEventListener('change', updateMotion);
    return () => {
      mqMobile.removeEventListener('change', updateMobile);
      mqMotion.removeEventListener('change', updateMotion);
    };
  }, []);

  // Smooth scroll with Lenis
  useEffect(() => {
    if (reducedMotion) return;
    const lenis = new Lenis({
      duration: 1.1,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    lenisRef.current = lenis;

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [reducedMotion]);

  // Soft spotlight in each section's tint that follows the pointer (desktop only)
  useEffect(() => {
    if (isMobile || reducedMotion) return;

    let current: HTMLElement | null = null;
    let frame = 0;
    let lastEvent: PointerEvent | null = null;

    const clear = (el: HTMLElement | null) => {
      el?.style.removeProperty('--spot-x');
      el?.style.removeProperty('--spot-y');
      el?.style.removeProperty('--spot-fade');
    };

    const apply = () => {
      frame = 0;
      if (!lastEvent) return;
      const target = lastEvent.target instanceof Element ? lastEvent.target : null;
      const section = target?.closest<HTMLElement>('.section-tint') ?? null;
      if (section !== current) {
        clear(current);
        current = section;
      }
      if (!section) return;
      const rect = section.getBoundingClientRect();
      section.style.setProperty('--spot-x', `${lastEvent.clientX - rect.left}px`);
      section.style.setProperty('--spot-y', `${lastEvent.clientY - rect.top}px`);
      // fade the spotlight out as it nears the top/bottom edge so it never gets cut off
      const y = lastEvent.clientY - rect.top;
      const edge = Math.max(0, Math.min(1, Math.min(y, rect.height - y) / SPOT_RADIUS));
      section.style.setProperty('--spot-fade', String(edge * edge));
    };

    const onMove = (e: PointerEvent) => {
      lastEvent = e;
      if (!frame) frame = requestAnimationFrame(apply);
    };
    const onLeave = () => {
      clear(current);
      current = null;
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    return () => {
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      if (frame) cancelAnimationFrame(frame);
      clear(current);
    };
  }, [isMobile, reducedMotion]);

  // Active navigation section tracking
  useEffect(() => {
    const ids = ['home', ...portfolioData.navLinks.map((n) => n.id)];
    const elements = ids.map((id) => document.getElementById(id)).filter((el): el is HTMLElement => Boolean(el));

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        });
      },
      { rootMargin: '-40% 0px -45% 0px', threshold: 0.05 },
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const [curtain, setCurtain] = useState<{ id: string; key: number } | null>(null);
  const curtainTimer = useRef(0);

  const jumpTo = (target: HTMLElement) => {
    // Layout position, not getBoundingClientRect: sections are mid "sheet-rise" transform
    // while off screen, which would make the jump overshoot.
    let top = 0;
    for (let el: HTMLElement | null = target; el; el = el.offsetParent as HTMLElement | null) top += el.offsetTop;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(top, { immediate: true, force: true });
    } else {
      window.scrollTo({ top, behavior: 'auto' });
    }
  };

  const scrollToSection = (sectionId: string) => {
    const target = document.getElementById(sectionId);
    if (!target) return;
    if (reducedMotion) {
      jumpTo(target);
      return;
    }
    // Colour curtain covers the screen, the page jumps underneath, then the curtain lifts.
    window.clearTimeout(curtainTimer.current);
    setCurtain({ id: sectionId, key: Date.now() });
    curtainTimer.current = window.setTimeout(() => jumpTo(target), 450);
  };

  useEffect(() => () => window.clearTimeout(curtainTimer.current), []);

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[var(--color-surface-page)] text-[var(--color-ink-dark)] selection:bg-[#8FA6FF]/30 transition-colors">
        {!isMobile && <CustomCursor forceHover={hovering3D} reducedMotion={reducedMotion} />}

        <FloatingNav activeSection={activeSection} onNavigate={scrollToSection} soundEnabled={soundEnabled} />

        <main>
          <HeroSection
            onNavigate={scrollToSection}
            interactiveMode={interactiveMode}
            soundEnabled={soundEnabled}
            reducedMotion={reducedMotion}
            isMobile={isMobile}
            onHoverObjectChange={setHovering3D}
          />

          <AboutSection />

          <EducationSection />

          <WorkSection soundEnabled={soundEnabled} />

          <ExperienceSection soundEnabled={soundEnabled} />

          <AchievementsSection />

          <ContactSection soundEnabled={soundEnabled} />
        </main>

        <Footer onNavigate={scrollToSection} />

        {curtain && <PageCurtain sectionId={curtain.id} runKey={curtain.key} onDone={() => setCurtain(null)} />}

        <MusicToggle soundEnabled={soundEnabled} audioUnlocked={audioUnlocked} onToggle={handleToggleSound} />

        {/* phones: language + theme switches float opposite the music button */}
        <div className="glitter-glass-nav !fixed bottom-4 right-4 z-40 rounded-full p-1 sm:hidden">
          <PreferenceToggles soundEnabled={soundEnabled} />
        </div>
      </div>
    </MotionConfig>
  );
}
