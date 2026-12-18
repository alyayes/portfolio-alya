import { motion, useReducedMotion } from 'motion/react';
import { Award, Building2, CalendarDays, MapPin, Medal, Trophy } from 'lucide-react';
import type { AchievementItem } from '../../data/portfolio';
import { useContent, useT } from '../../context/preferences';
import { SectionReveal } from '../ui/SectionReveal';
import { PhotoSlider } from './ExperienceSection';

const TONE: Record<AchievementItem['tone'], { soft: string; ink: string; glow: string }> = {
  periwinkle: { soft: 'var(--tone-peri-soft)', ink: 'var(--tone-peri-strong)', glow: '#8FA6FF' },
  pink: { soft: 'var(--tone-pink-soft)', ink: 'var(--tone-pink-strong)', glow: '#FF9EC7' },
  mint: { soft: 'var(--tone-mint-soft)', ink: 'var(--tone-mint-strong)', glow: '#7FDDB0' },
  yellow: { soft: 'var(--tone-yellow-soft)', ink: 'var(--tone-yellow-strong)', glow: '#F7CA4D' },
  lilac: { soft: 'var(--tone-lilac-soft)', ink: 'var(--tone-lilac-strong)', glow: '#B99BFF' },
};

/** Metal colours for medal-type awards; anything else uses the card's tone. */
const METALS: { test: RegExp; bg: string; ink: string }[] = [
  { test: /gold|emas|juara 1|1st/i, bg: 'linear-gradient(135deg,#FFE9A8,#F5C445)', ink: '#7A5300' },
  { test: /silver|perak|juara 2|2nd/i, bg: 'linear-gradient(135deg,#F4F6FA,#C5CCD8)', ink: '#4A5468' },
  { test: /bronze|perunggu|juara 3|3rd/i, bg: 'linear-gradient(135deg,#FFDDC2,#E3A06E)', ink: '#7A3F12' },
];

function splitAward(line: string) {
  const [title, ...rest] = line.split('·').map((s) => s.trim());
  return { title, detail: rest.join(' · ') };
}

function AwardBadge({ line, tone }: { line: string; tone: { soft: string; ink: string } }) {
  const { title, detail } = splitAward(line);
  const metal = METALS.find((m) => m.test.test(title));
  const Icon = metal ? Medal : Award;
  return (
    <li className="flex items-center gap-3 rounded-2xl border border-[var(--line)] bg-[var(--card)] p-3 pr-4">
      <span
        className="pastel-3d-badge flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px]"
        style={metal ? { background: metal.bg, color: metal.ink } : { background: tone.soft, color: tone.ink }}
      >
        <Icon className="h-5 w-5" />
      </span>
      <span className="min-w-0">
        <span className="block font-semibold leading-tight text-[var(--ink)]">{title}</span>
        {detail && <span className="block text-sm text-[var(--ink-muted)]">{detail}</span>}
      </span>
    </li>
  );
}

export function AchievementsSection() {
  const { achievements } = useContent();
  const t = useT();
  const reduceMotion = useReducedMotion();
  const items = (achievements ?? []).filter((a) => a.event);
  if (items.length === 0) return null;

  return (
    <section
      id="achievements"
      aria-labelledby="achievements-heading"
      className="section-tint section-tint--achievements flex min-h-[100svh] items-center px-5 pb-16 pt-28 sm:px-8"
    >
      <div className="mx-auto w-full max-w-[1080px]">
        <SectionReveal className="mb-8 text-center lg:mb-10">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--accent)]">
            {t.achievements.eyebrow}
          </p>
          <h2
            id="achievements-heading"
            className="font-display font-medium leading-[1.08] text-[var(--ink)]"
            style={{ fontSize: 'var(--text-section-title)' }}
          >
            {t.achievements.title}
          </h2>
          <p className="mx-auto mt-3 max-w-[46ch] text-[var(--ink-muted)]">{t.achievements.subtitle}</p>
        </SectionReveal>

        <ul className="space-y-8">
          {items.map((a, i) => {
            const tone = TONE[a.tone] ?? TONE.yellow;
            const photos = (a.images ?? []).filter(Boolean);
            return (
              <motion.li
                key={a.id}
                initial={reduceMotion ? false : { opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ delay: i * 0.08, duration: 0.55, ease: 'easeOut' }}
                className="relative overflow-hidden rounded-[28px] border border-[var(--line)] bg-[var(--card)] p-4 shadow-[var(--shadow-soft-window)] sm:p-6"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full opacity-30 blur-3xl"
                  style={{ background: tone.glow }}
                />
                <div
                  className={`relative grid items-center gap-6 ${
                    photos.length ? 'md:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:gap-10' : ''
                  }`}
                >
                  {photos.length > 0 && (
                    <div className="mx-auto w-full max-w-[340px] md:max-w-none">
                      <PhotoSlider photos={photos} alt={a.imageAlt || a.event} aspect="aspect-[4/5]" fit="contain" />
                    </div>
                  )}

                  <div className="min-w-0 px-1 sm:px-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
                        style={{ background: tone.soft, color: tone.ink }}
                      >
                        <Trophy className="h-3.5 w-3.5" /> {t.achievements.eyebrow}
                      </span>
                      {a.date && (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-soft)] px-3 py-1 text-xs font-semibold text-[var(--ink-muted)]">
                          <CalendarDays className="h-3.5 w-3.5" /> {a.date}
                        </span>
                      )}
                    </div>

                    <h3 className="mt-4 font-display text-2xl font-medium leading-tight text-[var(--ink)] sm:text-[2rem]">
                      {a.event}
                    </h3>

                    <div className="mt-3 flex flex-col gap-1.5 text-sm text-[var(--ink-muted)]">
                      {a.organizer && (
                        <span className="inline-flex items-start gap-2">
                          <Building2 className="mt-0.5 h-4 w-4 shrink-0" /> {a.organizer}
                        </span>
                      )}
                      {a.location && (
                        <span className="inline-flex items-start gap-2">
                          <MapPin className="mt-0.5 h-4 w-4 shrink-0" /> {a.location}
                        </span>
                      )}
                    </div>

                    {a.awards?.length > 0 && (
                      <>
                        <p className="mb-2.5 mt-6 text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--ink-soft)]">
                          {t.achievements.awards}
                        </p>
                        <ul className="grid gap-2.5 sm:grid-cols-2">
                          {a.awards.filter(Boolean).map((line) => (
                            <AwardBadge key={line} line={line} tone={tone} />
                          ))}
                        </ul>
                      </>
                    )}

                    {a.description && <p className="mt-5 leading-relaxed text-[var(--ink-muted)]">{a.description}</p>}
                  </div>
                </div>
              </motion.li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
