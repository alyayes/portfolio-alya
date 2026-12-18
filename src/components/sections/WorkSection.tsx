import { useCallback, useState, type KeyboardEvent, type MouseEvent } from 'react';
import { motion, useReducedMotion, useSpring } from 'motion/react';
import { ArrowUpRight, Github, Maximize2 } from 'lucide-react';
import type { ProjectItem } from '../../data/portfolio';
import { useContent, usePreferences, useT } from '../../context/preferences';
import { SectionReveal } from '../ui/SectionReveal';
import SpotlightCard from '../ui/SpotlightCard';
import { playHoverChime, playSoftPop } from '../../utils/sound';
import FoldText from '../ui/FoldText';
import { ProjectModal } from './ProjectModal';

interface WorkSectionProps {
  soundEnabled: boolean;
}

type Tone = ProjectItem['tags'][number]['tone'];

const TAG_PILL_COLORS: Record<Tone, string> = {
  periwinkle: 'bg-[#7A98FF]/30 text-[var(--tone-peri-ink)]',
  pink: 'bg-[#FF8EC2]/30 text-[var(--tone-pink-ink)]',
  mint: 'bg-[#63D69F]/30 text-[var(--tone-mint-ink)]',
  yellow: 'bg-[#F7CA4D]/40 text-[var(--tone-yellow-ink)]',
  lilac: 'bg-[#B99BFF]/30 text-[var(--tone-lilac-ink)]',
};

/** Spotlight colour that follows the cursor, picked from the project's first tag. */
const SPOTLIGHT: Record<Tone, string> = {
  periwinkle: 'rgba(122, 152, 255, 0.22)',
  pink: 'rgba(255, 142, 194, 0.22)',
  mint: 'rgba(99, 214, 159, 0.22)',
  yellow: 'rgba(247, 202, 77, 0.25)',
  lilac: 'rgba(185, 155, 255, 0.24)',
};

const MAX_TAGS = 3;
const TILT = 7; // degrees

const DISABLED_BTN =
  'inline-flex cursor-not-allowed items-center gap-1.5 rounded-full border border-dashed border-[var(--line)] bg-[var(--surface-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-faint)]';

/** "Live Demo" and "GitHub" buttons. Always shown; greyed out when the link is empty. */
function ProjectLinks({ project, soundEnabled }: { project: ProjectItem; soundEnabled: boolean }) {
  const live = project.liveUrl?.trim();
  const repo = project.repoUrl?.trim();
  const t = useT();

  return (
    <div className="flex flex-wrap items-center gap-2" onClick={(e) => e.stopPropagation()}>
      {live ? (
        <a
          href={live}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Live demo ${project.title}`}
          onMouseEnter={() => playHoverChime(soundEnabled, 3)}
          onClick={() => playSoftPop(soundEnabled, 1.1)}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#3B7BF5] px-3 py-1.5 text-xs font-semibold text-white shadow-[0_6px_16px_-6px_rgba(59,123,245,0.5)] transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#2F68D8]"
        >
          <span className="relative flex h-1.5 w-1.5" aria-hidden="true">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#8EE3B5] opacity-75 motion-reduce:hidden" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#8EE3B5]" />
          </span>
          {t.work.liveDemo}
          <ArrowUpRight className="h-3.5 w-3.5" />
        </a>
      ) : (
        <span className={DISABLED_BTN} aria-disabled="true" title={t.work.noLive}>
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--ink-faint)]" aria-hidden="true" />
          {t.work.liveDemo}
          <ArrowUpRight className="h-3.5 w-3.5" />
        </span>
      )}
      {repo ? (
        <a
          href={repo}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Repo GitHub ${project.title}`}
          onMouseEnter={() => playHoverChime(soundEnabled, 4)}
          onClick={() => playSoftPop(soundEnabled, 1.0)}
          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--card)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] transition-all duration-150 hover:-translate-y-0.5 hover:border-[var(--line)] hover:bg-[var(--surface-soft)]"
        >
          <Github className="h-3.5 w-3.5" />
          GitHub
        </a>
      ) : (
        <span className={DISABLED_BTN} aria-disabled="true" title={t.work.noRepo}>
          <Github className="h-3.5 w-3.5" />
          GitHub
        </span>
      )}
    </div>
  );
}

function ProjectCard({
  project,
  index,
  soundEnabled,
  onOpen,
}: {
  project: ProjectItem;
  index: number;
  soundEnabled: boolean;
  onOpen: (project: ProjectItem) => void;
}) {
  const t = useT();
  const [imgError, setImgError] = useState(false);
  const reduceMotion = useReducedMotion();
  const rotateX = useSpring(0, { stiffness: 220, damping: 18 });
  const rotateY = useSpring(0, { stiffness: 220, damping: 18 });
  const tone = project.tags[0]?.tone ?? 'periwinkle';
  const extraTags = project.tags.length - MAX_TAGS;

  const onMove = (e: MouseEvent<HTMLDivElement>) => {
    if (reduceMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    rotateY.set(px * TILT * 2);
    rotateX.set(-py * TILT * 2);
  };
  const onLeave = () => {
    rotateX.set(0);
    rotateY.set(0);
  };
  const open = () => {
    playSoftPop(soundEnabled, 1.05);
    onOpen(project);
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      open();
    }
  };

  return (
    <SectionReveal
      delay={(index % 3) * 0.07}
      className="w-full [perspective:1000px] sm:w-[calc(50%-12px)] lg:w-[calc((100%-48px)/3)]"
    >
      <motion.div
        style={{ rotateX, rotateY, transformStyle: 'preserve-3d' }}
        onMouseMove={onMove}
        onMouseEnter={() => playHoverChime(soundEnabled, (index % 5) + 1)}
        onMouseLeave={onLeave}
        onClick={open}
        onKeyDown={onKey}
        role="button"
        tabIndex={0}
        aria-label={`${t.work.viewDetails}: ${project.title}`}
        className="h-full cursor-pointer rounded-[20px] outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-4 focus-visible:ring-offset-[var(--bg,transparent)]"
      >
        <SpotlightCard
          spotlightColor={SPOTLIGHT[tone]}
          className="group flex h-full flex-col rounded-[20px] border border-[var(--line)] bg-[var(--card)] shadow-[var(--shadow-soft-window)] transition-shadow duration-300 hover:shadow-[0_26px_50px_-18px_rgba(59,123,245,0.3)]"
        >
          {/* Cover */}
          <div className="relative aspect-[16/10] w-full shrink-0 overflow-hidden bg-gradient-to-br from-[#E9EEFF] via-[#F6F4FF] to-[#FFEAF3]">
            {!imgError ? (
              <img
                src={project.coverImage}
                alt={project.coverAlt}
                referrerPolicy="no-referrer"
                loading="lazy"
                onError={() => setImgError(true)}
                className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.06]"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center p-6 text-center">
                <span className="font-display text-2xl text-[var(--ink)]/70">{project.title}</span>
              </div>
            )}

            {/* window chrome + meta floating on the image */}
            <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between p-3">
              <span className="flex items-center gap-1 rounded-full bg-[var(--card)]/80 px-2 py-1.5 shadow-sm backdrop-blur">
                <span className="h-2 w-2 rounded-full bg-[#FF9EC7]" />
                <span className="h-2 w-2 rounded-full bg-[#FFE58A]" />
                <span className="h-2 w-2 rounded-full bg-[#8EE3B5]" />
              </span>
              <span className="rounded-full bg-[var(--card)]/85 px-2.5 py-1 text-[11px] font-semibold tabular-nums text-[var(--ink-muted)] shadow-sm backdrop-blur">
                {project.year}
              </span>
            </div>
            <span className="btn-glass pointer-events-none absolute bottom-3 right-3 inline-flex translate-y-1 items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
              <Maximize2 className="h-3 w-3" />
              {t.work.viewDetails}
            </span>
            {project.category && (
              <span className="pointer-events-none absolute bottom-3 left-3 translate-y-1 rounded-full bg-[#1B1B3A]/75 px-2.5 py-1 text-[11px] font-semibold text-white opacity-0 backdrop-blur transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
                {project.category}
              </span>
            )}
          </div>

          {/* Body */}
          <div className="relative z-[3] flex flex-1 flex-col gap-4 p-5" style={{ transform: 'translateZ(24px)' }}>
            <div>
              <h3 className="font-display text-xl font-medium leading-snug text-[var(--ink)]">{project.title}</h3>
              <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-[var(--ink-muted)]">{project.summary}</p>
            </div>

            <div className="mt-auto space-y-4">
              <div className="flex flex-wrap gap-1.5">
                {project.tags.slice(0, MAX_TAGS).map((tag) => (
                  <span
                    key={tag.label}
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${TAG_PILL_COLORS[tag.tone]}`}
                  >
                    {tag.label}
                  </span>
                ))}
                {extraTags > 0 && (
                  <span className="rounded-full bg-[var(--surface-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--ink-soft)]">
                    +{extraTags}
                  </span>
                )}
              </div>
              <ProjectLinks project={project} soundEnabled={soundEnabled} />
            </div>
          </div>
        </SpotlightCard>
      </motion.div>
    </SectionReveal>
  );
}

export function WorkSection({ soundEnabled }: WorkSectionProps) {
  const { projects } = useContent();
  const t = useT();
  const { lang } = usePreferences();
  const [openId, setOpenId] = useState<string | null>(null);
  const openProject = projects.find((p) => p.id === openId) ?? null;
  const close = useCallback(() => setOpenId(null), []);

  return (
    <section id="work" aria-labelledby="work-heading" className="section-tint section-tint--work px-5 py-20 sm:px-8">
      <div className="mx-auto max-w-[1120px]">
        <SectionReveal className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--accent)]">
              {t.work.eyebrow}
            </p>
            <h2
              id="work-heading"
              className="text-balance font-display font-medium leading-[1.08] text-[var(--ink)]"
              style={{ fontSize: 'var(--text-section-title)' }}
            >
              <FoldText
                key={lang}
                text={t.work.title}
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
          </div>
          <p className="max-w-[38ch] text-sm text-[var(--ink-muted)] sm:text-base">{t.work.subtitle}</p>
        </SectionReveal>

        {/* flex-wrap so an unfinished last row stays centred */}
        <div className="flex flex-wrap items-stretch justify-center gap-6">
          {projects.map((project, index) => (
            <ProjectCard
              key={project.id}
              project={project}
              index={index}
              soundEnabled={soundEnabled}
              onOpen={(p) => setOpenId(p.id)}
            />
          ))}
        </div>
      </div>
      <ProjectModal project={openProject} onClose={close} soundEnabled={soundEnabled} />
    </section>
  );
}
