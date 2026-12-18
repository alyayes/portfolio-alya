import { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import ReflectiveCard from '../ui/ReflectiveCard';
import type { ToolBadge } from '../../data/portfolio';
import { useContent, usePreferences, useT } from '../../context/preferences';
import { SectionReveal } from '../ui/SectionReveal';

const BADGE_BG: Record<ToolBadge['tone'], string> = {
  periwinkle: 'bg-[#7A98FF]/38 text-[var(--tone-peri-ink)]',
  pink: 'bg-[#FF8EC2]/38 text-[var(--tone-pink-ink)]',
  mint: 'bg-[#63D69F]/38 text-[var(--tone-mint-ink)]',
  yellow: 'bg-[#F7CA4D]/46 text-[var(--tone-yellow-ink)]',
  lilac: 'bg-[#B99BFF]/36 text-[var(--tone-lilac-ink)]',
};

/** Profile card: React Bits ReflectiveCard in a bright pastel-silver finish, with photo and sticky note. */
function ProfileCard() {
  const { person } = useContent();
  const dark = usePreferences().theme === 'dark';
  const [imgError, setImgError] = useState(false);
  const reduceMotion = useReducedMotion();

  return (
    <div className="relative mx-auto mb-10 w-[300px] max-w-full sm:w-[320px]">
      {/* bright pastel glow behind the card */}
      <div aria-hidden="true" className="absolute -left-10 top-6 h-48 w-48 rounded-full bg-[#C7A6FF]/45 blur-3xl" />
      <div aria-hidden="true" className="absolute -right-8 bottom-10 h-44 w-44 rounded-full bg-[#8FD3FF]/45 blur-3xl" />
      <div aria-hidden="true" className="absolute bottom-0 left-10 h-32 w-32 rounded-full bg-[#FF9EC7]/35 blur-3xl" />

      <ReflectiveCard
        theme={dark ? 'dark' : 'light'}
        tint={dark ? '#C9C0FF' : '#FFFFFF'}
        metalness={0.35}
        roughness={0.25}
        blurStrength={6}
        shine={1.2}
        glare={0.6}
        tiltStrength={10}
        width="100%"
        height={480}
        radius={26}
        className="relative"
        style={{
          '--rc-base': dark ? '#24214A' : '#F3EEFF',
          '--rc-ink': dark ? '#EEEBFF' : '#1B1B3A',
          '--rc-muted': dark ? 'rgba(180, 176, 216, 0.9)' : 'rgba(82, 82, 122, 0.85)',
          '--rc-shadow': '0 30px 60px -24px rgba(99, 80, 190, 0.45), 0 10px 24px -12px rgba(59, 123, 245, 0.25)',
        }}
      >
        {/* pastel iridescent sheen over the metal, keeps the card bright */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute mix-blend-screen"
          style={{
            inset: 'calc(var(--rc-pad) * -1)',
            opacity: dark ? 0.18 : 0.55,
            background: 'linear-gradient(140deg, #CFE0FF 0%, #E6D9FF 38%, #FFD9EC 70%, #FFF1C9 100%)',
          }}
        />
        <div className="relative flex h-full flex-col">
          <div className="mb-4 min-h-0 flex-1 overflow-hidden rounded-[18px] bg-[var(--surface-soft)] shadow-[0_10px_24px_-12px_rgba(27,27,58,0.45)] ring-[3px] ring-[var(--edge)]/90">
            {!imgError ? (
              <img
                src={person.portraitImage}
                alt={person.portraitAlt}
                referrerPolicy="no-referrer"
                loading="lazy"
                draggable={false}
                onError={() => setImgError(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-sm text-[var(--ink-muted)]">
                {person.fullName}
              </div>
            )}
          </div>

          <h3 className="font-display text-[26px] font-medium leading-tight text-[var(--ink)]">{person.fullName}</h3>
          <p className="mt-0.5 text-[13.5px] leading-snug text-[var(--ink-muted)]">{person.role}</p>
        </div>
      </ReflectiveCard>

      {/* sticky note */}
      {person.polaroidNote && (
        <motion.div
          aria-hidden="true"
          whileHover={reduceMotion ? undefined : { rotate: 2, scale: 1.06 }}
          transition={{ type: 'spring', stiffness: 300, damping: 14 }}
          className="absolute -bottom-12 -right-3 z-10 w-36 rotate-[-5deg] rounded-xl border border-white/80 bg-[#FFE58A] px-3.5 py-2.5 text-[13px] font-semibold leading-snug text-[#1B1B3A] shadow-[0_12px_26px_-8px_rgba(125,94,13,0.3)] sm:-right-10 sm:w-40"
        >
          {person.polaroidNote}
        </motion.div>
      )}
    </div>
  );
}

export function AboutSection() {
  const { about } = useContent();
  const t = useT();
  const reduceMotion = useReducedMotion();

  return (
    <section
      id="about"
      aria-labelledby="about-heading"
      className="section-tint section-tint--about px-5 pb-24 pt-28 sm:px-8"
    >
      <div className="mx-auto max-w-[1120px]">
        <SectionReveal className="mb-12 text-center lg:mb-16">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--accent)]">
            {t.about.eyebrow}
          </p>
          <h2
            id="about-heading"
            className="font-display font-medium leading-[1.08] text-[var(--ink)]"
            style={{ fontSize: 'var(--text-section-title)' }}
          >
            {about.heading}
          </h2>
        </SectionReveal>

        <div className="grid grid-cols-1 items-start gap-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
          {/* Photo */}
          <SectionReveal className="pt-3 lg:sticky lg:top-32">
            <ProfileCard />
          </SectionReveal>

          {/* Bio */}
          <SectionReveal delay={0.08} className="space-y-6">
            <p className="text-justify text-lg font-medium leading-relaxed text-[var(--ink)] sm:text-[1.35rem]">
              {about.lead}
            </p>

            <div className="space-y-4 leading-relaxed text-[var(--ink-muted)]" style={{ fontSize: 'var(--text-body)' }}>
              {about.paragraphs.map((p, i) => (
                <p key={i} className="text-justify">
                  {p}
                </p>
              ))}
            </div>

            {about.tools.length > 0 && (
              <div className="pt-2">
                <h3 className="mb-4 text-sm font-semibold uppercase tracking-[0.12em] text-[var(--ink-muted)]">
                  {t.about.tools}
                </h3>
                <ul className="flex flex-wrap gap-3">
                  {about.tools.map((tool, i) => (
                    <motion.li
                      key={`${tool.name}-${i}`}
                      initial={reduceMotion ? false : { opacity: 0, y: 10, scale: 0.9 }}
                      whileInView={{ opacity: 1, y: 0, scale: 1 }}
                      viewport={{ once: true, amount: 0.2 }}
                      transition={{ delay: i * 0.04, type: 'spring', stiffness: 320, damping: 20 }}
                      whileHover={reduceMotion ? undefined : { y: -4, rotate: i % 2 ? 3 : -3 }}
                      className={`pastel-3d-badge inline-flex cursor-default items-center rounded-full border border-[var(--edge)]/75 px-5 py-2.5 text-sm font-medium sm:text-base ${
                        BADGE_BG[tool.tone] ?? BADGE_BG.periwinkle
                      }`}
                    >
                      {tool.name}
                    </motion.li>
                  ))}
                </ul>
              </div>
            )}
          </SectionReveal>
        </div>
      </div>
    </section>
  );
}
