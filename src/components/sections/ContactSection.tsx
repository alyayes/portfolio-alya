import { Github, Instagram, Linkedin, Mail } from 'lucide-react';
import type { SocialLink } from '../../data/portfolio';
import { useContent, useT } from '../../context/preferences';
import { SectionReveal } from '../ui/SectionReveal';
import { ContactForm } from './ContactForm';
import { playHoverChime, playSoftPop } from '../../utils/sound';

const SOCIAL_BG: Record<SocialLink['tone'], string> = {
  periwinkle: 'bg-[var(--tone-peri-soft)] text-[var(--tone-peri-strong)]',
  mint: 'bg-[var(--tone-mint-soft)] text-[var(--tone-mint-strong)]',
  pink: 'bg-[var(--tone-pink-soft)] text-[var(--tone-pink-strong)]',
  yellow: 'bg-[var(--tone-yellow-soft)] text-[var(--tone-yellow-strong)]',
  lilac: 'bg-[var(--tone-lilac-soft)] text-[var(--tone-lilac-strong)]',
};

function SocialIcon({ id }: { id: string }) {
  switch (id) {
    case 'github':
      return <Github className="w-4 h-4" />;
    case 'linkedin':
      return <Linkedin className="w-4 h-4" />;
    default:
      return <Instagram className="w-4 h-4" />;
  }
}

export function ContactSection({ soundEnabled }: { soundEnabled: boolean }) {
  const portfolioData = useContent();
  const t = useT();
  return (
    <section
      id="contact"
      aria-labelledby="contact-heading"
      className="section-tint section-tint--contact flex min-h-[100svh] items-center px-5 pb-16 pt-28 sm:px-8 lg:pb-12"
    >
      <SectionReveal className="mx-auto grid w-full max-w-[1120px] items-center gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-14">
        <div className="space-y-6 text-center lg:text-left">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--accent)]">
              {t.contact.eyebrow}
            </p>
            <h2
              id="contact-heading"
              className="font-display font-medium italic leading-[1.04] text-[var(--ink)]"
              style={{ fontSize: 'var(--text-section-title)' }}
            >
              {portfolioData.contact.heading}
            </h2>
          </div>

          <p
            className="mx-auto max-w-[44ch] leading-relaxed text-[var(--ink-muted)] lg:mx-0"
            style={{ fontSize: 'var(--text-body)' }}
          >
            {portfolioData.contact.subtext}
          </p>

          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--ink-soft)]">
              {t.contact.orEmail}
            </p>
            <a
              href={`mailto:${portfolioData.person.email}`}
              onMouseEnter={() => playHoverChime(soundEnabled, 0)}
              onClick={() => playSoftPop(soundEnabled, 1.08)}
              className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-full bg-[var(--card)] border border-[var(--line)] text-sm font-semibold text-[var(--ink)] shadow-[var(--shadow-pill)] transition-transform duration-150 hover:-translate-y-0.5"
            >
              <Mail className="w-4 h-4 text-[var(--accent)]" />
              <span>{portfolioData.person.email}</span>
            </a>
          </div>

          <div className="flex items-center justify-center gap-3 lg:justify-start">
            {portfolioData.contact.socials.map((soc, idx) => (
              <a
                key={soc.id}
                href={soc.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={soc.label}
                title={soc.label}
                onMouseEnter={() => playHoverChime(soundEnabled, idx + 1)}
                onClick={() => playSoftPop(soundEnabled, 1.1)}
                className={`flex items-center justify-center w-11 h-11 rounded-full transition-all duration-150 hover:-translate-y-0.5 hover:brightness-95 shadow-sm ${SOCIAL_BG[soc.tone]}`}
              >
                <SocialIcon id={soc.id} />
              </a>
            ))}
          </div>
        </div>

        <ContactForm soundEnabled={soundEnabled} />
      </SectionReveal>
    </section>
  );
}
