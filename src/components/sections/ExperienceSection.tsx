import { useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, ArrowRight, CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import type { ExperienceItem } from '../../data/portfolio';
import { useContent, usePreferences, useT } from '../../context/preferences';
import { SectionReveal } from '../ui/SectionReveal';
import { playHoverChime, playSoftPop } from '../../utils/sound';
import FoldText from '../ui/FoldText';

const TONE: Record<ExperienceItem['nodeTone'], { node: string; soft: string; ink: string; pill: string }> = {
  periwinkle: {
    node: '#8FA6FF',
    soft: 'var(--tone-peri-soft)',
    ink: 'var(--tone-peri-strong)',
    pill: 'bg-[#7A98FF]/25 text-[var(--tone-peri-ink)]',
  },
  pink: {
    node: '#FF9EC7',
    soft: 'var(--tone-pink-soft)',
    ink: 'var(--tone-pink-strong)',
    pill: 'bg-[#FF8EC2]/25 text-[var(--tone-pink-ink)]',
  },
  mint: {
    node: '#8EE3B5',
    soft: 'var(--tone-mint-soft)',
    ink: 'var(--tone-mint-strong)',
    pill: 'bg-[#63D69F]/25 text-[var(--tone-mint-ink)]',
  },
};

const toneOf = (exp: ExperienceItem) => TONE[exp.nodeTone] ?? TONE.periwinkle;

const EASE = [0.16, 1, 0.3, 1] as const;

function CloudNode({ color, active }: { color: string; active: boolean }) {
  return (
    <motion.svg
      viewBox="0 0 64 42"
      className="h-7 w-11 drop-shadow-[0_6px_12px_rgba(59,123,245,0.22)]"
      aria-hidden="true"
      animate={active ? { scale: 1.18, y: [0, -3, 0] } : { scale: 1, y: 0 }}
      transition={
        active
          ? {
              scale: { duration: 0.35, ease: EASE },
              y: { duration: 2.4, repeat: Infinity, ease: 'easeInOut' },
            }
          : { duration: 0.3 }
      }
    >
      <path
        d="M16 38h33c7.2 0 13-5.4 13-12 0-6.1-4.7-11.2-11-11.9C49.2 7.1 42.8 2 35.3 2 28.4 2 22.4 6.5 20 12.8c-1.5-.6-3-.9-4.7-.9C7.9 11.9 2 17.8 2 25.1c0 7.1 6.1 12.9 14 12.9Z"
        fill={active ? color : 'var(--card)'}
        stroke={active ? 'var(--card)' : color}
        strokeWidth="3"
      />
    </motion.svg>
  );
}

function ExperienceMeta({ exp }: { exp: ExperienceItem }) {
  const tone = toneOf(exp);
  if (!exp.period) return null;
  return (
    <div className="flex flex-wrap gap-2 text-xs font-semibold">
      {exp.period && (
        <span
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1"
          style={{ background: tone.soft, color: tone.ink }}
        >
          <CalendarDays className="h-3.5 w-3.5" /> {exp.period}
        </span>
      )}
    </div>
  );
}

/**
 * Small photo slider: arrows, dots and swipe.
 * `fit="contain"` shows the whole picture (e.g. certificates) over a blurred copy of itself.
 */
export function PhotoSlider({
  photos,
  alt,
  aspect = 'aspect-[16/10]',
  fit = 'cover',
}: {
  photos: string[];
  alt: string;
  aspect?: string;
  fit?: 'cover' | 'contain';
}) {
  const t = useT();
  const [[index, dir], setState] = useState<[number, number]>([0, 0]);
  const many = photos.length > 1;
  const go = (step: number) => setState(([i]) => [(i + step + photos.length) % photos.length, step]);

  return (
    <motion.figure
      initial={{ opacity: 0, y: 8, rotate: -1.5 }}
      animate={{ opacity: 1, y: 0, rotate: 0 }}
      transition={{ duration: 0.45, ease: EASE }}
      className="group relative overflow-hidden rounded-[14px] border border-[var(--line)] bg-[var(--surface-soft)] p-1 shadow-[var(--shadow-soft-window)]"
      aria-roledescription={many ? 'carousel' : undefined}
    >
      <div className={`relative ${aspect} overflow-hidden rounded-[10px] bg-[var(--line)]`}>
        {fit === 'contain' && (
          <img
            src={photos[index]}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 h-full w-full scale-110 object-cover opacity-60 blur-xl"
          />
        )}
        <AnimatePresence initial={false} custom={dir}>
          <motion.img
            key={index}
            src={photos[index]}
            alt={many ? `${alt} (${index + 1}/${photos.length})` : alt}
            loading="lazy"
            draggable={false}
            custom={dir}
            initial={{ x: dir === 0 ? 0 : dir > 0 ? '100%' : '-100%', opacity: dir === 0 ? 1 : 0.6 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: dir > 0 ? '-100%' : '100%', opacity: 0.6 }}
            transition={{ duration: 0.4, ease: EASE }}
            drag={many ? 'x' : false}
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.25}
            onDragEnd={(_, info) => {
              if (info.offset.x < -40) go(1);
              else if (info.offset.x > 40) go(-1);
            }}
            className={`absolute inset-0 h-full w-full ${fit === 'contain' ? 'object-contain' : 'object-cover'} ${many ? 'cursor-grab active:cursor-grabbing' : ''}`}
          />
        </AnimatePresence>

        {many && (
          <>
            <button
              type="button"
              aria-label={t.experience.prevPhoto}
              onClick={() => go(-1)}
              className="absolute left-1.5 top-1/2 z-10 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-[#1B1B3A] shadow-sm backdrop-blur transition hover:scale-105 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label={t.experience.nextPhoto}
              onClick={() => go(1)}
              className="absolute right-1.5 top-1/2 z-10 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-[#1B1B3A] shadow-sm backdrop-blur transition hover:scale-105 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <div className="absolute inset-x-0 bottom-1.5 z-10 flex justify-center gap-1" aria-hidden="true">
              {photos.map((_, i) => (
                <span
                  key={i}
                  className="h-1.5 rounded-full bg-white shadow-sm transition-all duration-300"
                  style={{ width: i === index ? 14 : 6, opacity: i === index ? 1 : 0.6 }}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </motion.figure>
  );
}

/** Description and skills of the selected stop. */
function ExperienceDetail({ exp }: { exp: ExperienceItem }) {
  const tone = toneOf(exp);
  const t = useT();
  const photos = (exp.images ?? []).filter(Boolean);
  return (
    <div>
      <div
        className={
          photos.length ? 'mb-5 grid items-start gap-4 sm:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] sm:gap-5' : ''
        }
      >
        {photos.length > 0 && <PhotoSlider photos={photos} alt={exp.imageAlt || `${exp.role} — ${exp.company}`} />}
        <p
          className={`leading-relaxed text-[var(--ink-muted)] ${photos.length ? 'text-[15px]' : 'mb-5'}`}
          style={photos.length ? undefined : { fontSize: 'var(--text-body)' }}
        >
          {exp.description}
        </p>
      </div>
      {exp.skills.length > 0 && (
        <>
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-muted)]/80">
            {t.experience.skills}
          </p>
          <ul className="flex flex-wrap gap-2">
            {exp.skills.map((skill, i) => (
              <motion.li
                key={skill}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  delay: 0.12 + i * 0.05,
                  duration: 0.3,
                  ease: EASE,
                }}
                className={`rounded-full border border-[var(--edge)]/80 px-3 py-1 text-xs font-semibold ${tone.pill}`}
              >
                {skill}
              </motion.li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

export function ExperienceSection({ soundEnabled = false }: { soundEnabled?: boolean }) {
  const items = useContent().experience;
  const t = useT();
  const { lang } = usePreferences();
  const [active, setActive] = useState(0);
  const [direction, setDirection] = useState(1);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const reduceMotion = useReducedMotion();
  const [fillHeight, setFillHeight] = useState(0);

  // Measure how far the coloured line should reach: down to the centre of the selected cloud.
  useLayoutEffect(() => {
    const measure = () => {
      const tab = tabRefs.current[active];
      if (tab) setFillHeight(Math.max(0, tab.offsetTop + tab.offsetHeight / 2 - 40));
    };
    measure();
    const t = window.setTimeout(measure, 400); // after the mobile accordion finishes moving things
    window.addEventListener('resize', measure);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('resize', measure);
    };
  }, [active, items.length]);

  if (items.length === 0) return null;
  const current = items[Math.min(active, items.length - 1)];
  const tone = toneOf(current);

  const select = (index: number, focus = false) => {
    const next = (index + items.length) % items.length;
    if (next === active) return;
    setDirection(next > active ? 1 : -1);
    setActive(next);
    playSoftPop(soundEnabled, 1 + next * 0.08);
    if (focus) tabRefs.current[next]?.focus();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      e.preventDefault();
      select(active + 1, true);
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      e.preventDefault();
      select(active - 1, true);
    } else if (e.key === 'Home') {
      e.preventDefault();
      select(0, true);
    } else if (e.key === 'End') {
      e.preventDefault();
      select(items.length - 1, true);
    }
  };

  const slide = reduceMotion ? 0 : 24;

  return (
    <section
      id="experience"
      aria-labelledby="experience-heading"
      className="section-tint section-tint--experience px-5 py-20 sm:px-8"
    >
      <div className="mx-auto max-w-[1080px]">
        <SectionReveal className="mb-12 text-center">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--accent)]">
            {t.experience.eyebrow}
          </p>
          <h2
            id="experience-heading"
            className="font-display font-medium leading-[1.08] text-[var(--ink)]"
            style={{ fontSize: 'var(--text-section-title)' }}
          >
            <FoldText
              key={lang}
              text={t.experience.title}
              trigger="scroll"
              hoverRefold
              refoldRadius={120}
              refoldAngle={40}
              fontSize="inherit"
              fontWeight="inherit"
              creaseShading={0.35}
              style={{ lineHeight: 'inherit', letterSpacing: 'inherit' }}
            />
          </h2>
          <p className="mx-auto mt-3 max-w-md text-sm text-[var(--ink-muted)]">{t.experience.subtitle}</p>
        </SectionReveal>

        <SectionReveal>
          <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start lg:gap-10">
            {/* ---------- Vertical cloud timeline (tab list) ---------- */}
            <div className="relative">
              {/* dotted track + animated fill, centred on the clouds */}
              <div
                aria-hidden="true"
                className="absolute bottom-10 left-[27px] top-10 w-0 border-l-[3px] border-dotted border-[var(--line)]"
              />
              <motion.div
                aria-hidden="true"
                className="absolute left-[26px] top-10 w-[5px] rounded-full"
                style={{
                  background: 'linear-gradient(180deg, #8FA6FF, #C7A6FF 55%, #FF9EC7)',
                }}
                initial={false}
                animate={{ height: fillHeight }}
                transition={{ duration: 0.6, ease: EASE }}
              />

              <div
                role="tablist"
                aria-orientation="vertical"
                aria-label={t.experience.list}
                className="relative space-y-2"
                onKeyDown={onKeyDown}
              >
                {items.map((exp, i) => {
                  const isActive = i === active;
                  const t = toneOf(exp);
                  return (
                    <div key={exp.id}>
                      <button
                        ref={(el) => {
                          tabRefs.current[i] = el;
                        }}
                        id={`exp-tab-${exp.id}`}
                        role="tab"
                        type="button"
                        aria-selected={isActive}
                        aria-controls={`exp-panel-${exp.id}`}
                        tabIndex={isActive ? 0 : -1}
                        onClick={() => select(i)}
                        onMouseEnter={() => !isActive && playHoverChime(soundEnabled, i)}
                        className="group relative flex w-full items-center gap-4 rounded-[18px] py-3.5 pl-2 pr-4 text-left"
                      >
                        {isActive && (
                          <motion.span
                            layoutId="exp-active-bg"
                            aria-hidden="true"
                            className="absolute inset-0 rounded-[18px] border border-[var(--line)] bg-[var(--card)] shadow-[var(--shadow-soft-window)]"
                            transition={{
                              type: 'spring',
                              stiffness: 380,
                              damping: 34,
                            }}
                          />
                        )}
                        <span className="relative z-10 flex w-11 shrink-0 justify-center">
                          <CloudNode color={t.node} active={isActive} />
                        </span>
                        <span className="relative z-10 min-w-0 flex-1">
                          <span
                            className={`block font-display text-lg font-medium leading-snug transition-colors ${
                              isActive ? 'text-[var(--ink)]' : 'text-[var(--ink-muted)] group-hover:text-[var(--ink)]'
                            }`}
                          >
                            {exp.role || exp.company}
                          </span>
                          {exp.role && exp.company && (
                            <span className="block text-sm text-[var(--ink-soft)]">{exp.company}</span>
                          )}
                        </span>
                      </button>

                      {/* Mobile / tablet: details open right under the selected stop */}
                      <AnimatePresence initial={false}>
                        {isActive && (
                          <motion.div
                            key="mobile-detail"
                            className="overflow-hidden lg:hidden"
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.35, ease: EASE }}
                          >
                            <div className="ml-[60px] mt-2 space-y-4 rounded-[18px] border border-[var(--line)] bg-[var(--card)]/80 p-5">
                              <ExperienceMeta exp={exp} />
                              <ExperienceDetail exp={exp} />
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* ---------- Detail window (desktop, follows the scroll) ---------- */}
            <div className="hidden lg:sticky lg:top-28 lg:block">
              <article
                id={`exp-panel-${current.id}`}
                role="tabpanel"
                aria-labelledby={`exp-tab-${current.id}`}
                className="relative overflow-hidden rounded-[22px] border border-[var(--line)] bg-[var(--card)] shadow-[var(--shadow-soft-window)]"
              >
                {/* soft tinted glow that follows the selected tone */}
                <motion.div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-16 -top-10 h-56 w-56 rounded-full blur-3xl"
                  animate={{ backgroundColor: tone.node, opacity: 0.28 }}
                  transition={{ duration: 0.6 }}
                />

                <div className="relative p-6 sm:p-8">
                  <AnimatePresence mode="wait" custom={direction} initial={false}>
                    <motion.div
                      key={current.id}
                      custom={direction}
                      initial={{ opacity: 0, x: direction * slide }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: direction * -slide }}
                      transition={{ duration: 0.35, ease: EASE }}
                      className="space-y-5"
                    >
                      <div>
                        <h3 className="font-display text-3xl font-medium leading-tight text-[var(--ink)]">
                          {current.role || current.company}
                        </h3>
                        {current.role && current.company && (
                          <p className="mt-1 text-sm font-semibold" style={{ color: tone.ink }}>
                            {current.company}
                          </p>
                        )}
                        <div className="mb-4" />
                        <ExperienceMeta exp={current} />
                      </div>
                      <ExperienceDetail exp={current} />
                    </motion.div>
                  </AnimatePresence>
                </div>

                {items.length > 1 && (
                  <div className="relative flex items-center justify-between border-t border-[var(--line)] px-5 py-3">
                    <button
                      type="button"
                      onClick={() => select(active - 1)}
                      className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold text-[var(--ink-muted)] transition hover:bg-[var(--surface-soft)] hover:text-[var(--ink)]"
                    >
                      <ArrowLeft className="h-4 w-4" /> <span className="hidden sm:inline">{t.experience.prev}</span>
                    </button>
                    <div className="flex max-w-[50%] flex-wrap justify-center gap-1.5" aria-hidden="true">
                      {items.map((exp, i) => (
                        <span
                          key={exp.id}
                          className="h-1.5 rounded-full transition-all duration-300"
                          style={{
                            width: i === active ? 20 : 6,
                            background: i === active ? tone.node : 'var(--line)',
                          }}
                        />
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => select(active + 1)}
                      className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold text-[var(--ink-muted)] transition hover:bg-[var(--surface-soft)] hover:text-[var(--ink)]"
                    >
                      <span className="hidden sm:inline">{t.experience.next}</span> <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </article>
            </div>
          </div>
        </SectionReveal>
      </div>
    </section>
  );
}
