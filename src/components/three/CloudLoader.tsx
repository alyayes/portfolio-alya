import { useEffect, useState } from 'react';
import { useT } from '../../context/preferences';

interface CloudLoaderProps {
  ready?: boolean;
}

export function CloudLoader({ ready = false }: CloudLoaderProps) {
  const t = useT();
  const [progress, setProgress] = useState(12);

  useEffect(() => {
    if (ready) {
      setProgress(100);
      return;
    }
    const timer = window.setInterval(() => {
      setProgress((prev) => {
        if (prev >= 92) return prev;
        const step = Math.max(2, Math.round((95 - prev) * 0.18));
        return Math.min(92, prev + step);
      });
    }, 90);
    return () => window.clearInterval(timer);
  }, [ready]);

  return (
    <div
      className="absolute inset-0 z-10 flex flex-col items-center justify-center pointer-events-none select-none"
      role="status"
      aria-label={`${t.hero.loadingAria} ${progress}%`}
    >
      <div className="relative w-36 h-24 flex items-center justify-center">
        <svg viewBox="0 0 180 110" className="w-full h-full drop-shadow-[0_14px_26px_rgba(59,123,245,0.28)]">
          <defs>
            <clipPath id="cloud-fill-clip">
              <path d="M44 92h94c17.7 0 32-13.4 32-30 0-15.4-11.8-28-27.2-29.8C138.2 14.8 122.4 4 104 4 86.8 4 72 13.7 66.2 28.4 62.7 26.9 58.9 26 55 26 36.2 26 21 40.8 21 59c0 1.4.1 2.8.3 4.2C11.4 66.5 5 74.6 5 84c0 4.4 3.6 8 8 8h31Z" />
            </clipPath>
            <linearGradient id="cloud-pastel-fill" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="55%" stopColor="#F6F4FF" />
              <stop offset="100%" stopColor="#FFE58A" />
            </linearGradient>
          </defs>

          {/* Soft translucent cloud outline */}
          <path
            d="M44 92h94c17.7 0 32-13.4 32-30 0-15.4-11.8-28-27.2-29.8C138.2 14.8 122.4 4 104 4 86.8 4 72 13.7 66.2 28.4 62.7 26.9 58.9 26 55 26 36.2 26 21 40.8 21 59c0 1.4.1 2.8.3 4.2C11.4 66.5 5 74.6 5 84c0 4.4 3.6 8 8 8h31Z"
            fill="rgba(255,255,255,0.28)"
            stroke="rgba(255,255,255,0.65)"
            strokeWidth="2.5"
          />

          {/* Animated liquid-fill inside cloud */}
          <g clipPath="url(#cloud-fill-clip)">
            <rect
              x="0"
              y={100 - progress}
              width="180"
              height="110"
              fill="url(#cloud-pastel-fill)"
              style={{ transition: 'y 160ms ease-out' }}
            />
          </g>
        </svg>
      </div>
      <span className="mt-2 text-xs font-medium tracking-wider text-white/90 tabular-nums text-sky-shadow">
        {t.hero.loading} · {progress}%
      </span>
    </div>
  );
}
