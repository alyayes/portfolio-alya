import { useT } from '../../context/preferences';

interface PageCurtainProps {
  /** Section being navigated to; the curtain takes that section's colour and name. */
  sectionId: string;
  /** Changes on every navigation so the animation restarts. */
  runKey: number;
  onDone: () => void;
}

/**
 * Full-screen colour sheet that wipes up over the page when you jump to another section
 * from the menu. The page jumps while the sheet covers it, then the sheet carries on
 * upward and reveals the new section.
 */
export function PageCurtain({ sectionId, runKey, onDone }: PageCurtainProps) {
  const t = useT();
  const label = sectionId === 'home' ? 'Alya Permata' : (t.nav[sectionId as keyof typeof t.nav] ?? '');

  return (
    <div
      key={runKey}
      aria-hidden="true"
      className={`page-curtain page-curtain--${sectionId}`}
      onAnimationEnd={(e) => {
        if (e.target === e.currentTarget) onDone();
      }}
    >
      <span className="page-curtain__label font-display">{label}</span>
    </div>
  );
}
