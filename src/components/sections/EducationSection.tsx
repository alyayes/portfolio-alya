import { Fragment } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowDown, ArrowRight, CalendarDays, GraduationCap, MapPin, School } from 'lucide-react';
import type { EducationItem } from '../../data/portfolio';
import { useContent, useT } from '../../context/preferences';
import { SectionReveal } from '../ui/SectionReveal';

const TONE: Record<EducationItem['tone'], { soft: string; ink: string; glow: string }> = {
  periwinkle: { soft: 'var(--tone-peri-soft)', ink: 'var(--tone-peri-strong)', glow: '#8FA6FF' },
  pink: { soft: 'var(--tone-pink-soft)', ink: 'var(--tone-pink-strong)', glow: '#FF9EC7' },
  mint: { soft: 'var(--tone-mint-soft)', ink: 'var(--tone-mint-strong)', glow: '#7FDDB0' },
  yellow: { soft: 'var(--tone-yellow-soft)', ink: 'var(--tone-yellow-strong)', glow: '#F7CA4D' },
  lilac: { soft: 'var(--tone-lilac-soft)', ink: 'var(--tone-lilac-strong)', glow: '#B99BFF' },
};

const isCurrent = (period?: string) => /present|sekarang|now/i.test(period ?? '');
const isCampus = (school?: string) => /univ|institut|politeknik|college|akademi|sekolah tinggi/i.test(school ?? '');

/** Splits "Place · detail" into a location chip and a description line. */
function splitNote(note?: string) {
  if (!note) return { place: '', detail: '' };
  const [first, ...rest] = note.split('·').map((s) => s.trim());
  const detail = rest.length ? rest.join(' · ') : first;
  return { place: rest.length ? first : '', detail: detail.charAt(0).toUpperCase() + detail.slice(1) };
}

function Connector({ vertical }: { vertical?: boolean }) {
  const Arrow = vertical ? ArrowDown : ArrowRight;
  const dash = vertical
    ? 'h-5 border-l-2 border-dashed border-[var(--line)]'
    : 'w-full border-t-2 border-dashed border-[var(--line)]';
  return (
    <li
      aria-hidden="true"
      className={vertical ? 'flex flex-col items-center py-1 md:hidden' : 'hidden items-center md:flex md:w-14 lg:w-20'}
    >
      <span className={dash} />
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--line)] bg-[var(--card)] text-[var(--accent)] shadow-[var(--shadow-pill)]">
        <Arrow className="h-4 w-4" />
      </span>
      <span className={dash} />
    </li>
  );
}

export function EducationSection() {
  const { about } = useContent();
  const t = useT();
  const reduceMotion = useReducedMotion();
  const education = (about.education ?? []).filter((e) => e.school || e.degree);
  if (education.length === 0) return null;

  return (
    <section
      id="education"
      aria-labelledby="education-heading"
      className="section-tint section-tint--education flex min-h-[100svh] items-center px-5 pb-20 pt-28 sm:px-8"
    >
      <div className="mx-auto w-full max-w-[1080px]">
        <SectionReveal className="mb-10 text-center lg:mb-14">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--accent)]">
            {t.education.eyebrow}
          </p>
          <h2
            id="education-heading"
            className="font-display font-medium leading-[1.08] text-[var(--ink)]"
            style={{ fontSize: 'var(--text-section-title)' }}
          >
            {t.education.title}
          </h2>
          <p className="mx-auto mt-3 max-w-[46ch] text-[var(--ink-muted)]">{t.education.subtitle}</p>
        </SectionReveal>

        <ol className="flex flex-col md:flex-row md:items-stretch">
          {education.map((edu, i) => {
            const tone = TONE[edu.tone] ?? TONE.periwinkle;
            const current = isCurrent(edu.period);
            const Icon = isCampus(edu.school) ? GraduationCap : School;
            const { place, detail } = splitNote(edu.note);
            return (
              <Fragment key={`${edu.school}-${i}`}>
                {i > 0 && (
                  <>
                    <Connector />
                    <Connector vertical />
                  </>
                )}
                <motion.li
                  initial={reduceMotion ? false : { opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.3 }}
                  transition={{ delay: i * 0.12, duration: 0.5, ease: 'easeOut' }}
                  whileHover={reduceMotion ? undefined : { y: -4 }}
                  className="relative flex min-w-0 flex-1 flex-col overflow-hidden rounded-[26px] border border-[var(--line)] bg-[var(--card)] p-6 shadow-[var(--shadow-soft-window)] sm:p-7"
                  style={current ? { borderColor: tone.ink } : undefined}
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-14 -top-14 h-44 w-44 rounded-full opacity-25 blur-3xl"
                    style={{ background: tone.glow }}
                  />

                  <div className="relative flex items-start justify-between gap-4">
                    <span
                      className="pastel-3d-badge flex h-14 w-14 shrink-0 items-center justify-center rounded-[18px] border border-[var(--edge)]/75"
                      style={{ background: tone.soft, color: tone.ink }}
                    >
                      <Icon className="h-7 w-7" />
                    </span>
                    <div className="flex flex-col items-end gap-2">
                      <span
                        className="font-display text-3xl font-medium leading-none text-[var(--ink-faint)]"
                        aria-label={`${t.education.step} ${i + 1}`}
                      >
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      {current && (
                        <span
                          className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide"
                          style={{ background: tone.soft, color: tone.ink }}
                        >
                          <span className="relative flex h-1.5 w-1.5">
                            {!reduceMotion && (
                              <span
                                className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-70"
                                style={{ background: tone.ink }}
                              />
                            )}
                            <span
                              className="relative inline-flex h-1.5 w-1.5 rounded-full"
                              style={{ background: tone.ink }}
                            />
                          </span>
                          {t.education.now}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="relative mt-5 flex flex-1 flex-col">
                    <h3 className="font-display text-2xl font-medium leading-tight text-[var(--ink)] sm:text-[1.7rem]">
                      {edu.school}
                    </h3>
                    {edu.degree && (
                      <p className="mt-1.5 font-semibold leading-snug" style={{ color: tone.ink }}>
                        {edu.degree}
                      </p>
                    )}
                    {detail && <p className="mt-3 text-[15px] leading-relaxed text-[var(--ink-muted)]">{detail}</p>}

                    <div className="min-h-5 flex-1" />
                    <div className="flex flex-wrap gap-2 border-t border-[var(--line)] pt-4">
                      {edu.period && (
                        <span
                          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
                          style={{ background: tone.soft, color: tone.ink }}
                        >
                          <CalendarDays className="h-3.5 w-3.5" /> {edu.period}
                        </span>
                      )}
                      {place && (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-soft)] px-3 py-1 text-xs font-semibold text-[var(--ink-muted)]">
                          <MapPin className="h-3.5 w-3.5" /> {place}
                        </span>
                      )}
                    </div>
                  </div>
                </motion.li>
              </Fragment>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
