import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight, ChevronLeft, ChevronRight, Github, X } from 'lucide-react';
import type { ProjectItem } from '../../data/portfolio';
import { useT } from '../../context/preferences';
import { playHoverChime, playSoftPop } from '../../utils/sound';

interface ProjectModalProps {
  project: ProjectItem | null;
  onClose: () => void;
  soundEnabled: boolean;
}

type Tone = ProjectItem['tags'][number]['tone'];

const TAG_PILL_COLORS: Record<Tone, string> = {
  periwinkle: 'bg-[#7A98FF]/25 text-[var(--tone-peri-ink)]',
  pink: 'bg-[#FF8EC2]/25 text-[var(--tone-pink-ink)]',
  mint: 'bg-[#63D69F]/25 text-[var(--tone-mint-ink)]',
  yellow: 'bg-[#F7CA4D]/35 text-[var(--tone-yellow-ink)]',
  lilac: 'bg-[#B99BFF]/25 text-[var(--tone-lilac-ink)]',
};

const EASE = [0.22, 1, 0.36, 1] as const;

/** Big screenshot slider on the left side of the pop-up. */
function ScreenshotSlider({ photos, alt }: { photos: string[]; alt: string }) {
  const t = useT();
  const [[index, dir], setState] = useState<[number, number]>([0, 0]);
  const many = photos.length > 1;
  const go = (step: number) => setState(([i]) => [(i + step + photos.length) % photos.length, step]);

  useEffect(() => {
    if (!many) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') setState(([i]) => [(i + 1) % photos.length, 1]);
      if (e.key === 'ArrowLeft') setState(([i]) => [(i - 1 + photos.length) % photos.length, -1]);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [many, photos.length]);

  return (
    <div className="relative flex h-full min-h-[220px] w-full items-center justify-center overflow-hidden bg-gradient-to-br from-[#DCE6FF] via-[#EEE8FF] to-[#FFE9F3] dark:from-[#1E2350] dark:via-[#251F4A] dark:to-[#2D1F42]">
      <div className="relative aspect-[16/10] w-full">
        <AnimatePresence initial={false} custom={dir}>
          <motion.img
            key={index}
            src={photos[index]}
            alt={many ? `${alt} (${index + 1}/${photos.length})` : alt}
            draggable={false}
            initial={{ x: dir === 0 ? 0 : dir > 0 ? '100%' : '-100%', opacity: dir === 0 ? 1 : 0.5 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: dir > 0 ? '-100%' : '100%', opacity: 0.5 }}
            transition={{ duration: 0.45, ease: EASE }}
            drag={many ? 'x' : false}
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.25}
            onDragEnd={(_, info) => {
              if (info.offset.x < -50) go(1);
              else if (info.offset.x > 50) go(-1);
            }}
            className={`absolute inset-0 h-full w-full object-contain ${many ? 'cursor-grab active:cursor-grabbing' : ''}`}
          />
        </AnimatePresence>
      </div>

      {many && (
        <>
          <button
            type="button"
            aria-label={t.work.prevShot}
            onClick={() => go(-1)}
            className="btn-glass absolute left-2 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full transition hover:scale-105 sm:left-4 sm:h-12 sm:w-12"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            aria-label={t.work.nextShot}
            onClick={() => go(1)}
            className="btn-glass absolute right-2 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full transition hover:scale-105 sm:right-4 sm:h-12 sm:w-12"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
          <div className="absolute inset-x-0 bottom-3 z-10 flex justify-center gap-1.5 sm:bottom-4">
            {photos.map((_, i) => (
              <button
                key={i}
                type="button"
                aria-label={`${i + 1} / ${photos.length}`}
                aria-current={i === index}
                onClick={() => setState(([cur]) => [i, i > cur ? 1 : -1])}
                className="h-2 rounded-full bg-[#3B4BA8] shadow-sm transition-all duration-300 dark:bg-white"
                style={{ width: i === index ? 22 : 8, opacity: i === index ? 0.9 : 0.3 }}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

/** Full-size pop-up with screenshots and the story behind a project. */
export function ProjectModal({ project, onClose, soundEnabled }: ProjectModalProps) {
  const t = useT();
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!project) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const previous = document.activeElement as HTMLElement | null;
    window.addEventListener('keydown', onKeyDown);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(() => closeRef.current?.focus());
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = overflow;
      previous?.focus?.();
    };
  }, [project, onClose]);

  const photos = project ? [project.coverImage, ...(project.gallery ?? [])].filter(Boolean) : [];
  const live = project?.liveUrl?.trim();
  const repo = project?.repoUrl?.trim();
  const meta = project ? [project.year, project.role, project.duration].filter(Boolean) : [];

  return createPortal(
    <AnimatePresence>
      {project && (
        <motion.div
          key="project-modal"
          className="fixed inset-0 z-[90] flex items-center justify-center p-3 sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
        >
          <div className="absolute inset-0 bg-[#141733]/55 backdrop-blur-md" onClick={onClose} aria-hidden="true" />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="project-modal-title"
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.4, ease: EASE }}
            className="relative grid max-h-[92svh] w-full max-w-[1180px] grid-rows-[auto_minmax(0,1fr)] overflow-hidden rounded-[24px] border border-[var(--line)] bg-[var(--card)] shadow-[0_40px_90px_-30px_rgba(20,23,51,0.6)] md:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] md:grid-rows-1"
          >
            <ScreenshotSlider key={project.id} photos={photos} alt={project.coverAlt || project.title} />

            <div className="overflow-y-auto overscroll-contain px-6 pb-7 pt-6 sm:px-9 sm:pb-9 sm:pt-9">
              <button
                ref={closeRef}
                type="button"
                onClick={onClose}
                aria-label={t.work.close}
                className="btn-glass absolute right-3 top-3 z-20 flex h-10 w-10 items-center justify-center rounded-full transition hover:scale-105 sm:right-5 sm:top-5"
              >
                <X className="h-4 w-4" />
              </button>

              <p className="pr-12 text-xs font-bold uppercase tracking-[0.16em] text-[var(--accent)]">
                {project.category}
              </p>
              <h3
                id="project-modal-title"
                className="mt-2 pr-12 font-display text-[clamp(30px,4vw,46px)] font-medium leading-[1.05] text-[var(--ink)]"
              >
                {project.title}
              </h3>

              {meta.length > 0 && (
                <p className="mt-3 text-sm font-medium text-[var(--ink-soft)]">
                  {meta.map((m, i) => (
                    <span key={m}>
                      {i > 0 && <span className="mx-2 opacity-50">·</span>}
                      <span className={i === 0 ? 'tabular-nums' : undefined}>{m}</span>
                    </span>
                  ))}
                </p>
              )}

              <p className="mt-5 text-[16px] leading-relaxed text-[var(--ink)]/85 sm:text-[17px]">{project.summary}</p>

              {project.highlights.length > 0 && (
                <div className="mt-5">
                  <ul className="space-y-2.5">
                    {project.highlights.map((h) => (
                      <li key={h} className="flex gap-3 text-[15px] leading-relaxed text-[var(--ink-muted)]">
                        <span className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-gradient-to-br from-[#7A98FF] to-[#B99BFF]" />
                        {h}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {project.tags.length > 0 && (
                <div className="mt-6 flex flex-wrap gap-1.5" aria-label="Tech stack">
                  {project.tags.map((tag) => (
                    <span
                      key={tag.label}
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${TAG_PILL_COLORS[tag.tone]}`}
                    >
                      {tag.label}
                    </span>
                  ))}
                </div>
              )}

              <div className="mt-8 flex flex-wrap gap-3">
                {live ? (
                  <a
                    href={live}
                    target="_blank"
                    rel="noopener noreferrer"
                    onMouseEnter={() => playHoverChime(soundEnabled, 3)}
                    onClick={() => playSoftPop(soundEnabled, 1.1)}
                    className="btn-glass inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold transition hover:-translate-y-0.5"
                  >
                    {t.work.openSite}
                    <ArrowUpRight className="h-4 w-4" />
                  </a>
                ) : (
                  <span className="inline-flex cursor-not-allowed items-center gap-2 rounded-full border border-dashed border-[var(--line)] px-6 py-3 text-sm font-semibold text-[var(--ink-faint)]">
                    {t.work.noLive}
                  </span>
                )}
                {repo && (
                  <a
                    href={repo}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => playSoftPop(soundEnabled, 1.0)}
                    className="inline-flex items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--card)] px-6 py-3 text-sm font-semibold text-[var(--ink)] transition hover:-translate-y-0.5 hover:bg-[var(--surface-soft)]"
                  >
                    <Github className="h-4 w-4" />
                    GitHub
                  </a>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
