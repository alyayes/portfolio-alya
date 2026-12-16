import { useId } from 'react';

// Pastel monogram: an "A" and a "P" sharing one spine, on a periwinkle → lilac → pink tile,
// with the little sparkle used across the site.
export function BrandLogo({ className = 'w-7 h-7 sm:w-8 sm:h-8' }: { className?: string }) {
  const uid = useId().replace(/:/g, '');
  const tile = `ap-tile-${uid}`;
  const gloss = `ap-gloss-${uid}`;
  const shade = `ap-shade-${uid}`;

  return (
    <span
      className={`relative inline-flex shrink-0 transition-transform duration-200 group-hover:scale-105 group-hover:-rotate-3 ${className}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 40 40" className="h-full w-full overflow-visible" fill="none">
        <defs>
          <linearGradient id={tile} x1="4" y1="2" x2="36" y2="38" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#6F8CFF" />
            <stop offset="0.55" stopColor="#9B82F5" />
            <stop offset="1" stopColor="#F08CC4" />
          </linearGradient>
          <linearGradient id={gloss} x1="20" y1="1" x2="20" y2="20" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.55" />
            <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
          <filter id={shade} x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="1" stdDeviation="0.8" floodColor="#3B1B7A" floodOpacity="0.35" />
          </filter>
        </defs>

        {/* soft tile with a glossy top and a thin white rim */}
        <rect x="1" y="1" width="38" height="38" rx="12" fill={`url(#${tile})`} />
        <path d="M1 13C1 6.4 6.4 1 13 1H27C33.6 1 39 6.4 39 13V17C28 21 12 21 1 17Z" fill={`url(#${gloss})`} />
        <rect x="1.5" y="1.5" width="37" height="37" rx="11.5" stroke="#FFFFFF" strokeOpacity="0.6" />

        {/* A + P monogram */}
        <g
          filter={`url(#${shade})`}
          stroke="#FFFFFF"
          strokeWidth="3.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M10.5 29.5L19.5 10.5V29.5" />
          <path d="M14.2 22.6H19.5" />
          <path d="M19.5 10.5H24.6C28 10.5 30 12.6 30 15.3C30 18 28 20.1 24.6 20.1H19.5" />
        </g>

        {/* sparkle */}
        <path
          d="M31.2 23.4L32.2 26.2L35 27.2L32.2 28.2L31.2 31L30.2 28.2L27.4 27.2L30.2 26.2Z"
          fill="#FFF4B8"
        />
      </svg>
    </span>
  );
}
