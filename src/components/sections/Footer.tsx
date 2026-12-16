import { motion, useReducedMotion } from 'motion/react';
import { useContent, usePreferences, useT } from '../../context/preferences';
import { BrandLogo } from '../ui/BrandLogo';
import { ArrowUp, Github, Instagram, Linkedin, Mail } from 'lucide-react';
import type { SocialLink } from '../../data/portfolio';

// one soft family: periwinkle → lilac → pink, on a near-white lavender
const LIGHT = {
  blue: '#B9C6FF',
  lilac: '#D6C4FF',
  pink: '#FFC4DD',
  mist: '#EEF0FF',
  white: '#FFFFFF',
};
// same pattern after dark: deep indigo tones with the pastels dimmed
const DARK = {
  blue: '#3E4A8C',
  lilac: '#54428F',
  pink: '#7A3F6E',
  mist: '#24224A',
  white: '#1C1A38',
};

type Colors = [string, string, string];

function Pinwheel({ c }: { c: Colors }) {
  return (
    <>
      <rect width="60" height="60" fill={c[2]} />
      <path d="M0 0H30V30Z M60 0V30H30Z M60 60H30V30Z M0 60V30H30Z" fill={c[0]} />
    </>
  );
}
function Checker({ c }: { c: Colors }) {
  return (
    <>
      <rect width="60" height="60" fill={c[2]} />
      <rect width="30" height="30" fill={c[0]} />
      <rect x="30" y="30" width="30" height="30" fill={c[1]} />
    </>
  );
}
function Diamond({ c }: { c: Colors }) {
  return (
    <>
      <rect width="60" height="60" fill={c[2]} />
      <path d="M30 6L54 30L30 54L6 30Z" fill={c[0]} />
      <path d="M30 20L40 30L30 40L20 30Z" fill={c[1]} />
    </>
  );
}
function Star({ c }: { c: Colors }) {
  return (
    <>
      <rect width="60" height="60" fill={c[2]} />
      <path d="M30 4L37 23L56 30L37 37L30 56L23 37L4 30L23 23Z" fill={c[0]} />
    </>
  );
}

const BLOCKS = [Diamond, Pinwheel, Star, Checker];
const schemes = (C: typeof LIGHT): Colors[] => [
  [C.blue, C.pink, C.mist],
  [C.lilac, C.blue, C.white],
  [C.pink, C.lilac, C.mist],
  [C.blue, C.lilac, C.white],
];

function QuiltRow() {
  const reduceMotion = useReducedMotion();
  const SCHEMES = schemes(usePreferences().theme === 'dark' ? DARK : LIGHT);
  return (
    <div aria-hidden="true" className="flex overflow-hidden">
      {Array.from({ length: 64 }, (_, i) => {
        const Block = BLOCKS[i % BLOCKS.length];
        const scheme = SCHEMES[(i * 3 + 1) % SCHEMES.length];
        return (
          <motion.svg
            key={i}
            viewBox="0 0 60 60"
            className="h-10 w-10 shrink-0"
            whileHover={reduceMotion ? undefined : { rotate: 90 }}
            transition={{ type: 'spring', stiffness: 200, damping: 14 }}
          >
            <Block c={scheme} />
          </motion.svg>
        );
      })}
    </div>
  );
}

const SOCIAL_STYLE: Record<SocialLink['tone'], string> = {
  periwinkle: 'bg-[var(--tone-peri-soft)] text-[var(--tone-peri-strong)]',
  mint: 'bg-[var(--tone-mint-soft)] text-[var(--tone-mint-strong)]',
  pink: 'bg-[var(--tone-pink-soft)] text-[var(--tone-pink-strong)]',
  yellow: 'bg-[var(--tone-yellow-soft)] text-[var(--tone-yellow-strong)]',
  lilac: 'bg-[var(--tone-lilac-soft)] text-[var(--tone-lilac-strong)]',
};

function SocialIcon({ id }: { id: string }) {
  if (id === 'github') return <Github className="h-4 w-4" />;
  if (id === 'linkedin') return <Linkedin className="h-4 w-4" />;
  return <Instagram className="h-4 w-4" />;
}

export function Footer({ onNavigate }: { onNavigate: (sectionId: string) => void }) {
  const { person, contact } = useContent();
  const t = useT();
  const year = new Date().getFullYear();

  return (
    <footer className="mt-6">
      <div className="border-t border-[var(--line)] bg-[var(--card)]/80">
        <QuiltRow />

        <div className="mx-auto flex max-w-[1120px] flex-col items-center gap-5 px-6 py-8 sm:flex-row sm:justify-between sm:px-8">
          <div className="flex items-center gap-3">
            <BrandLogo className="h-9 w-9" />
            <div>
              <p className="font-display text-xl font-medium italic leading-none text-[var(--ink)]">
                {person.fullName}
              </p>
              <p className="mt-1 text-xs text-[var(--ink-soft)]">{person.role}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <a
              href={`mailto:${person.email}`}
              aria-label={person.email}
              title={person.email}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--tone-lilac-soft)] text-[var(--tone-lilac-strong)] transition hover:-translate-y-0.5"
            >
              <Mail className="h-4 w-4" />
            </a>
            {contact.socials.map((soc) => (
              <a
                key={soc.id}
                href={soc.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={soc.label}
                title={soc.label}
                className={`flex h-9 w-9 items-center justify-center rounded-full transition hover:-translate-y-0.5 ${SOCIAL_STYLE[soc.tone]}`}
              >
                <SocialIcon id={soc.id} />
              </a>
            ))}
            <button
              type="button"
              onClick={() => onNavigate('home')}
              aria-label={t.footer.backToTop}
              title={t.footer.backToTop}
              className="btn-glass ml-1 flex h-9 w-9 items-center justify-center rounded-full transition hover:-translate-y-0.5"
            >
              <ArrowUp className="h-4 w-4" />
            </button>
          </div>
        </div>

        <p className="border-t border-[var(--line)] px-6 py-4 text-center text-xs text-[var(--ink-soft)]">
          © {year} {person.fullName} · {t.footer.rights}
        </p>
      </div>
      {/* room for the floating music button */}
      <div className="h-16 bg-[var(--card)]/80 sm:h-20" aria-hidden="true" />
    </footer>
  );
}
