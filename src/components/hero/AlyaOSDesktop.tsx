import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, CircleDot, FileText, Image as ImageIcon, Music, Palette, Trash2 } from 'lucide-react';
import { BubblePopApp, DoodleApp } from './ToyApps';
import { GiftCard, MiniWindow, MusicBox, NotesApp, PhotoAlbum, Pixels } from './WallpaperWindows';
import { playSoftPop, playSparkleChime } from '../../utils/sound';
import { usePreferences } from '../../context/preferences';
import { useDesktopT } from '../../i18n/desktop';

/* ------------------------------------------------------------------ */
/* Data                                                                */
/* ------------------------------------------------------------------ */

const INK = '#3B3463';

const SECRET_IDS = ['night', 'wish', 'love', 'garden', 'butterfly', 'gift'] as const;
type SecretId = (typeof SECRET_IDS)[number];

type WinId = 'music' | 'photos' | 'notes' | 'paint' | 'pop' | 'gift';
const WINS: Record<WinId, { title: string; color: string; width: number; start: [number, number] }> = {
  music: { title: 'music.exe', color: '#FFC9DC', width: 260, start: [30, 10] },
  photos: { title: 'photos', color: '#CBE7FF', width: 320, start: [42, 14] },
  notes: { title: 'notes.txt', color: '#FFF1C2', width: 270, start: [58, 8] },
  paint: { title: 'paint.exe', color: '#FFF1C2', width: 600, start: [18, 4] },
  pop: { title: 'pop.exe', color: '#D8F3E4', width: 520, start: [26, 6] },
  gift: { title: 'kado.gift', color: '#EADFFF', width: 250, start: [46, 18] },
};

const ICONS: { id: WinId | 'trash'; label: string; color: string; Icon: typeof Music }[] = [
  { id: 'music', label: 'music.exe', color: '#FFC9DC', Icon: Music },
  { id: 'photos', label: 'photos', color: '#CBE7FF', Icon: ImageIcon },
  { id: 'notes', label: 'notes.txt', color: '#FFF1C2', Icon: FileText },
  { id: 'paint', label: 'paint.exe', color: '#FFE3C2', Icon: Palette },
  { id: 'pop', label: 'pop.exe', color: '#D8F3E4', Icon: CircleDot },
  { id: 'trash', label: 'trash', color: '#EADFFF', Icon: Trash2 },
];

const STARS: [number, number, number][] = [
  [30, 9, 16],
  [44, 18, 12],
  [56, 7, 14],
  [68, 20, 11],
  [82, 30, 13],
  [24, 26, 11],
  [50, 30, 10],
];

const FLOWER_COLORS = ['#FFB8D2', '#FFF1C2', '#CBE7FF', '#EADFFF'];
const FLOWER_X = [24, 40, 63, 79];


/* ------------------------------------------------------------------ */
/* Mochi — the little pixel bunny                                      */
/* ------------------------------------------------------------------ */

const MOCHI_TOP = ['..oo......oo..', '.owpo....opwo.', '.owpo....opwo.', '.owwoooooowwo.', 'owwwwwwwwwwwwo'];
const MOCHI_BOTTOM = ['owpwwwwwwwwpwo', 'owwwwwoowwwwwo', 'owwwwwwwwwwwwo', '.owwwwwwwwwwo.', '..oooooooooo..'];
type Mood = 'idle' | 'blink' | 'happy' | 'love' | 'sleepy';
const EYES: Record<Mood, [string, string]> = {
  idle: ['owwwewwwwewwwo', 'owwwewwwwewwwo'],
  blink: ['owwwwwwwwwwwwo', 'owweewwwweewwo'],
  happy: ['owwwewwwwewwwo', 'owwewewwewewwo'],
  love: ['owwprpwwprpwwo', 'owwwpwwwwpwwwo'],
  sleepy: ['owwwwwwwwwwwwo', 'owweeewweeewwo'],
};
const MOCHI_PALETTE = { o: INK, w: '#FFFDF8', p: '#FFB8D2', e: INK, r: '#FF6F9E' };

function Mochi({ mood }: { mood: Mood }) {
  return <Pixels rows={[...MOCHI_TOP, ...EYES[mood], ...MOCHI_BOTTOM]} palette={MOCHI_PALETTE} className="h-full w-full" />;
}

/* ------------------------------------------------------------------ */
/* Small art pieces                                                    */
/* ------------------------------------------------------------------ */

function CloudArt() {
  return (
    <svg viewBox="0 0 120 60" className="h-full w-full" aria-hidden="true">
      <path
        d="M22 52h76c11 0 18-7 18-16s-7-15-16-15C97 9 86 2 73 2 61 2 51 9 48 19c-3-2-7-3-11-3C27 16 19 23 19 33 10 34 4 40 4 46c0 4 7 6 18 6Z"
        fill="#FFFDF8"
        stroke={INK}
        strokeOpacity="0.25"
        strokeWidth="2"
      />
      <circle cx="50" cy="38" r="2.5" fill={INK} opacity="0.5" />
      <circle cx="70" cy="38" r="2.5" fill={INK} opacity="0.5" />
    </svg>
  );
}

function StarArt({ color = '#FFF1C2' }: { color?: string }) {
  return (
    <svg viewBox="0 0 24 24" className="h-full w-full" aria-hidden="true">
      <path d="M12 1 L14.6 9.4 L23 12 L14.6 14.6 L12 23 L9.4 14.6 L1 12 L9.4 9.4 Z" fill={color} stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
    </svg>
  );
}

function FlowerArt({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 40 60" className="h-full w-full overflow-visible" aria-hidden="true">
      <path d="M20 58 C20 46 18 36 20 24" stroke="#7CC79B" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M20 44 q-10 -2 -12 -10 q9 0 12 10" fill="#A8E6C4" stroke={INK} strokeWidth="1.2" />
      {[0, 72, 144, 216, 288].map((a) => (
        <circle
          key={a}
          cx={20 + Math.cos(((a - 90) * Math.PI) / 180) * 8}
          cy={18 + Math.sin(((a - 90) * Math.PI) / 180) * 8}
          r="7"
          fill={color}
          stroke={INK}
          strokeWidth="1.4"
        />
      ))}
      <circle cx="20" cy="18" r="5" fill="#FFE58A" stroke={INK} strokeWidth="1.4" />
    </svg>
  );
}

function ButterflyArt({ hue }: { hue: string }) {
  const reduce = useReducedMotion();
  return (
    <svg viewBox="0 0 40 30" className="h-full w-full overflow-visible" aria-hidden="true">
      {[1, -1].map((s) => (
        <motion.g
          key={s}
          style={{ originX: '20px', originY: '15px' }}
          animate={reduce ? undefined : { scaleX: [1, 0.35, 1] }}
          transition={{ duration: 0.45, repeat: Infinity, ease: 'easeInOut' }}
        >
          <g transform={s === -1 ? 'translate(40 0) scale(-1 1)' : undefined}>
            <path d="M20 14 C14 2 2 2 4 12 C5 17 14 17 20 15Z" fill={hue} stroke={INK} strokeWidth="1.2" />
            <path d="M20 16 C14 18 7 24 11 27 C15 29 19 22 20 17Z" fill="#FFFDF8" stroke={INK} strokeWidth="1.2" />
          </g>
        </motion.g>
      ))}
      <ellipse cx="20" cy="15" rx="1.6" ry="7" fill={INK} />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Particles                                                           */
/* ------------------------------------------------------------------ */

type Kind = 'sparkle' | 'heart' | 'rain' | 'petal' | 'confetti';
type Particle = { id: number; x: number; y: number; kind: Kind; color?: string };

const CONFETTI = ['#FFB8D2', '#FFF1C2', '#CBE7FF', '#EADFFF', '#D8F3E4'];

function Burst({ p }: { p: Particle }) {
  const n = p.kind === 'rain' ? 8 : 10;
  return (
    <div className="pointer-events-none absolute z-[70]" style={{ left: `${p.x}%`, top: `${p.y}%` }}>
      {Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2;
        const d = 26 + (i % 3) * 14;
        const to =
          p.kind === 'rain'
            ? { x: (i - n / 2) * 9, y: 70 + (i % 3) * 16 }
            : { x: Math.cos(a) * d, y: Math.sin(a) * d - (p.kind === 'heart' ? 20 : 0) };
        const glyph = p.kind === 'sparkle' ? '✦' : p.kind === 'petal' ? '✿' : p.kind === 'confetti' ? '' : '♥';
        const color =
          p.kind === 'sparkle'
            ? i % 2
              ? '#FFFFFF'
              : '#FFE58A'
            : p.kind === 'petal'
              ? (p.color ?? '#FFB8D2')
              : p.kind === 'confetti'
                ? CONFETTI[i % CONFETTI.length]
                : '#FF8FB1';
        return (
          <motion.span
            key={i}
            className={`absolute -ml-1.5 -mt-2 select-none font-bold ${p.kind === 'rain' ? 'text-[10px]' : 'text-sm'}`}
            style={{
              color,
              textShadow: p.kind === 'sparkle' ? '0 0 6px rgba(255,255,255,0.9)' : undefined,
              ...(p.kind === 'confetti' ? { width: 7, height: 10, background: color, border: `1px solid ${INK}` } : null),
            }}
            initial={{ x: 0, y: 0, opacity: 1, scale: 0.5, rotate: 0 }}
            animate={{ ...to, opacity: 0, scale: 1.15, rotate: p.kind === 'confetti' ? 220 : 0 }}
            transition={{ duration: p.kind === 'rain' ? 1.1 : 0.85, ease: 'easeOut' }}
          >
            {glyph}
          </motion.span>
        );
      })}
    </div>
  );
}

function Clock() {
  const { lang } = usePreferences();
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), 15000);
    return () => window.clearInterval(t);
  }, []);
  return <span>{now.toLocaleTimeString(lang === 'id' ? 'id-ID' : 'en-US', { hour: '2-digit', minute: '2-digit' })}</span>;
}

/* ------------------------------------------------------------------ */
/* The live wallpaper                                                  */
/* ------------------------------------------------------------------ */

function LiveWallpaper({ soundEnabled, onExit }: { soundEnabled: boolean; onExit: () => void }) {
  const reduce = useReducedMotion();
  const d = useDesktopT();
  const sceneRef = useRef<HTMLDivElement>(null);
  const idRef = useRef(1);

  const [night, setNight] = useState(false);
  const [found, setFound] = useState<SecretId[]>([]);
  const [showSecrets, setShowSecrets] = useState(false);
  const [toast, setToast] = useState<string | null>(d.clickToPlay);
  const [particles, setParticles] = useState<Particle[]>([]);

  const [mochiX, setMochiX] = useState(50);
  const [walkDur, setWalkDur] = useState(0);
  const [facing, setFacing] = useState<1 | -1>(1);
  const [mood, setMood] = useState<Mood>('idle');
  const [bubble, setBubble] = useState<string | null>(null);
  const [jump, setJump] = useState(0);
  const pets = useRef(0);
  const lastPoke = useRef(Date.now());

  const [hiddenStars, setHiddenStars] = useState<number[]>([]);
  const starPicks = useRef(0);
  const [shower, setShower] = useState(0);
  const [flowers, setFlowers] = useState<number[]>([0, 1, 2, 3]);
  const [flowerBump, setFlowerBump] = useState<number[]>([0, 0, 0, 0]);
  const [caught, setCaught] = useState<number[]>([]);
  const catches = useRef(0);
  const [gift, setGift] = useState<0 | 1 | 2>(0);
  const [heartSpin, setHeartSpin] = useState(0);
  const [trashShake, setTrashShake] = useState(0);
  const [trashSays, setTrashSays] = useState(false);

  const [wins, setWins] = useState<WinId[]>([]);

  /* helpers */
  const burst = useCallback((x: number, y: number, kind: Kind, color?: string) => {
    const id = idRef.current++;
    setParticles((p) => [...p, { id, x, y, kind, color }]);
    window.setTimeout(() => setParticles((p) => p.filter((q) => q.id !== id)), 1300);
  }, []);
  const at = (e: React.MouseEvent) => {
    const r = sceneRef.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 };
  };
  const discover = (id: SecretId) => {
    setFound((f) => {
      if (f.includes(id)) return f;
      playSparkleChime(soundEnabled);
      setToast(d.secretFound(d.secrets[id], f.length + 1));
      return [...f, id];
    });
  };
  const openWin = (id: WinId) => {
    playSoftPop(soundEnabled, 1.15);
    setWins((w) => [...w.filter((x) => x !== id), id]);
  };
  const closeWin = (id: WinId) => {
    playSoftPop(soundEnabled, 0.9);
    setWins((w) => w.filter((x) => x !== id));
  };

  /* toast auto-hide */
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  /* Mochi blinks, and dozes off when left alone */
  useEffect(() => {
    const t = window.setInterval(() => {
      setMood((m) => {
        if (m === 'love' || m === 'happy') return m;
        if (Date.now() - lastPoke.current > 18000) return 'sleepy';
        if (m === 'idle' && Math.random() < 0.35) {
          window.setTimeout(() => setMood((v) => (v === 'blink' ? 'idle' : v)), 160);
          return 'blink';
        }
        return m;
      });
    }, 1200);
    return () => window.clearInterval(t);
  }, []);

  /* Esc: close the top mini window first, then leave */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (wins.length) closeWin(wins[wins.length - 1]);
      else onExit();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  /* interactions */
  const pokeMochi = (e: React.MouseEvent) => {
    e.stopPropagation();
    const wasSleepy = mood === 'sleepy';
    lastPoke.current = Date.now();
    pets.current += 1;
    setJump((j) => j + 1);
    const p = at(e);
    if (wasSleepy) {
      setMood('idle');
      setBubble(d.mochiWake);
      playSoftPop(soundEnabled, 0.8);
    } else if (pets.current % 7 === 0) {
      setMood('love');
      setBubble(d.mochiLove);
      burst(p.x, p.y - 4, 'heart');
      discover('love');
      window.setTimeout(() => setMood('idle'), 3000);
    } else {
      setMood('happy');
      setBubble(d.mochiLines[pets.current % d.mochiLines.length]);
      burst(p.x, p.y - 4, pets.current % 2 ? 'sparkle' : 'heart');
      playSoftPop(soundEnabled, 1.3 + (pets.current % 4) * 0.1);
      window.setTimeout(() => setMood((m) => (m === 'happy' ? 'idle' : m)), 1200);
    }
  };
  useEffect(() => {
    if (!bubble) return;
    const t = window.setTimeout(() => setBubble(null), 1600);
    return () => window.clearTimeout(t);
  }, [bubble, jump]);

  const walkTo = (e: React.MouseEvent) => {
    const p = at(e);
    const x = Math.min(92, Math.max(8, p.x));
    setFacing(x < mochiX ? -1 : 1);
    setWalkDur(reduce ? 0 : Math.abs(x - mochiX) * 0.045);
    setMochiX(x);
    lastPoke.current = Date.now();
    if (mood === 'sleepy') setMood('idle');
    burst(p.x, p.y, 'petal', '#A8E6C4');
  };

  const pickStar = (i: number, e: React.MouseEvent) => {
    e.stopPropagation();
    const [x, y] = STARS[i];
    burst(x, y, 'sparkle');
    playSparkleChime(soundEnabled);
    setHiddenStars((h) => [...h, i]);
    window.setTimeout(() => setHiddenStars((h) => h.filter((v) => v !== i)), 5000);
    starPicks.current += 1;
    if (starPicks.current % 5 === 0) {
      setShower((s) => s + 1);
      discover('wish');
    }
  };

  const toggleSky = (e: React.MouseEvent) => {
    e.stopPropagation();
    const p = at(e);
    burst(p.x, p.y, 'sparkle');
    playSoftPop(soundEnabled, night ? 1.3 : 0.75);
    setNight((n) => !n);
    if (!night) discover('night');
  };

  const tapFlower = (i: number, e: React.MouseEvent) => {
    e.stopPropagation();
    const p = at(e);
    const next = flowers.map((c, k) => (k === i ? (c + 1) % FLOWER_COLORS.length : c));
    setFlowers(next);
    setFlowerBump((b) => b.map((v, k) => (k === i ? v + 1 : v)));
    burst(p.x, p.y, 'petal', FLOWER_COLORS[next[i]]);
    playSoftPop(soundEnabled, 1.1 + i * 0.12);
    if (next.every((c) => c === next[0])) {
      FLOWER_X.forEach((x) => burst(x, 74, 'petal', FLOWER_COLORS[next[0]]));
      discover('garden');
    }
  };

  const catchButterfly = (i: number, e: React.MouseEvent) => {
    e.stopPropagation();
    const p = at(e);
    burst(p.x, p.y, 'sparkle');
    playSoftPop(soundEnabled, 1.5);
    setCaught((c) => [...c, i]);
    window.setTimeout(() => setCaught((c) => c.filter((v) => v !== i)), 6000);
    catches.current += 1;
    if (catches.current === 3) discover('butterfly');
  };

  const tapCloud = (e: React.MouseEvent) => {
    e.stopPropagation();
    const p = at(e);
    burst(p.x, p.y + 3, 'rain');
    playSoftPop(soundEnabled, 0.95);
  };

  const tapGift = (e: React.MouseEvent) => {
    e.stopPropagation();
    const p = at(e);
    if (gift === 0) {
      setGift(1);
      playSoftPop(soundEnabled, 0.8);
      burst(p.x, p.y, 'sparkle');
    } else {
      setGift(2);
      burst(p.x, p.y, 'confetti');
      burst(p.x, p.y - 4, 'confetti');
      discover('gift');
      openWin('gift');
    }
  };

  const tapHeart = (e: React.MouseEvent) => {
    e.stopPropagation();
    const p = at(e);
    setHeartSpin((h) => h + 1);
    burst(p.x, p.y, 'heart');
    playSparkleChime(soundEnabled);
  };

  const tapIcon = (id: WinId | 'trash') => {
    if (id !== 'trash') return openWin(id);
    setTrashShake((t) => t + 1);
    setTrashSays(true);
    playSoftPop(soundEnabled, 0.7);
    window.setTimeout(() => setTrashSays(false), 1500);
  };

  /* ------------------------------------------------------------------ */

  const dayBg = 'linear-gradient(180deg, #BCD8FF 0%, #D8CCFF 38%, #FFD6E8 70%, #FFF1DE 100%)';
  const nightBg = 'linear-gradient(180deg, #2F2A63 0%, #5A4A9E 40%, #B48BD6 74%, #F4B6D2 100%)';

  return (
    <div className="flex h-full flex-col">
      {/* top bar */}
      <div className="relative z-[80] flex items-center gap-2 border-b-2 border-[#3B3463] bg-[#FFF8EE] px-2 py-1.5 text-[#3B3463] sm:px-3">
        <span className="whitespace-nowrap text-sm font-bold sm:text-base">
          <span className="text-[#E2558E]">✿</span> mochi.world
        </span>
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowSecrets((s) => !s)}
            className="whitespace-nowrap rounded-full border-2 border-[#3B3463] bg-[#EADFFF] px-2 py-0.5 text-[11px] font-bold transition-transform hover:-translate-y-0.5"
          >
            ✦ {found.length}/6<span className="hidden sm:inline">{d.secretsLabel}</span>
          </button>
          <AnimatePresence>
            {showSecrets && (
              <motion.ul
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="absolute left-0 top-full mt-2 w-52 rounded-xl border-2 border-[#3B3463] bg-[#FFFDF8] p-2 text-xs shadow-[4px_4px_0_rgba(59,52,99,0.2)]"
              >
                {SECRET_IDS.map((s) => (
                  <li key={s} className="flex items-center gap-1.5 py-0.5">
                    <span>{found.includes(s) ? '✦' : '·'}</span>
                    <span className={found.includes(s) ? 'font-semibold' : 'text-[#9A94B8]'}>
                      {found.includes(s) ? d.secrets[s] : '???'}
                    </span>
                  </li>
                ))}
              </motion.ul>
            )}
          </AnimatePresence>
        </div>
        <span className="ml-auto hidden text-xs font-semibold sm:inline">
          <Clock />
        </span>
        <button
          type="button"
          onClick={onExit}
          className="ml-auto inline-flex items-center gap-1.5 rounded-full border-2 border-[#3B3463] bg-white px-3 py-0.5 text-xs font-bold shadow-[2px_2px_0_rgba(59,52,99,0.2)] transition-transform hover:-translate-y-0.5 hover:bg-[#FFE3EE] sm:ml-0"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> {d.exit}
          <kbd className="hidden rounded bg-[#FFF1C2] px-1 text-[10px] font-semibold sm:inline">Esc</kbd>
        </button>
      </div>

      {/* scene */}
      <div ref={sceneRef} className="relative flex-1 select-none overflow-hidden" onClick={() => setShowSecrets(false)}>
        {/* sky */}
        <div className="absolute inset-0" style={{ background: dayBg }} />
        <div className="absolute inset-0 transition-opacity duration-1000" style={{ background: nightBg, opacity: night ? 1 : 0 }} />
        {/* soft gingham shimmer */}
        <div
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            backgroundImage:
              'repeating-linear-gradient(0deg, rgba(255,255,255,0.18) 0 16px, transparent 16px 32px), repeating-linear-gradient(90deg, rgba(255,255,255,0.18) 0 16px, transparent 16px 32px)',
          }}
        />
        {/* night dust */}
        {night &&
          Array.from({ length: 18 }, (_, i) => (
            <span
              key={i}
              className="pointer-events-none absolute h-1 w-1 rounded-full bg-white animate-twinkle"
              style={
                {
                  left: `${(i * 53) % 100}%`,
                  top: `${(i * 29) % 55}%`,
                  '--twinkle-delay': `${(i % 5) * 0.6}s`,
                  '--twinkle-duration': `${2.6 + (i % 3)}s`,
                } as React.CSSProperties
              }
            />
          ))}

        {/* sun / moon */}
        <motion.button
          type="button"
          onClick={toggleSky}
          whileHover={{ scale: 1.08, rotate: -6 }}
          whileTap={{ scale: 0.92 }}
          aria-label={night ? d.sun : d.moon}
          className="absolute right-[6%] top-[6%] z-[3] aspect-square w-[14%] min-w-[56px] max-w-[110px] cursor-pointer"
        >
          <AnimatePresence mode="wait">
            {night ? (
              <motion.svg key="moon" viewBox="0 0 60 60" className="h-full w-full" initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }}>
                <path d="M38 8a22 22 0 1 0 14 34A18 18 0 1 1 38 8Z" fill="#FFF1C2" stroke={INK} strokeWidth="2" />
                <circle cx="24" cy="34" r="2" fill={INK} />
                <path d="M30 40 q3 2 6 0" stroke={INK} strokeWidth="1.6" fill="none" />
              </motion.svg>
            ) : (
              <motion.svg key="sun" viewBox="0 0 60 60" className="h-full w-full" initial={{ rotate: 90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: -90, opacity: 0 }}>
                <g className={reduce ? '' : 'lw-spin'} style={{ transformOrigin: '30px 30px' }}>
                  {Array.from({ length: 8 }, (_, i) => (
                    <rect key={i} x="28" y="1" width="4" height="9" rx="2" fill="#FFD98A" stroke={INK} strokeWidth="1.2" transform={`rotate(${i * 45} 30 30)`} />
                  ))}
                </g>
                <circle cx="30" cy="30" r="15" fill="#FFE58A" stroke={INK} strokeWidth="2" />
                <circle cx="25" cy="29" r="1.8" fill={INK} />
                <circle cx="35" cy="29" r="1.8" fill={INK} />
                <path d="M26 34 q4 3 8 0" stroke={INK} strokeWidth="1.6" fill="none" />
                <circle cx="22" cy="33" r="2" fill="#FFB8D2" />
                <circle cx="38" cy="33" r="2" fill="#FFB8D2" />
              </motion.svg>
            )}
          </AnimatePresence>
        </motion.button>

        {/* stars */}
        {STARS.map(([x, y, s], i) =>
          hiddenStars.includes(i) ? null : (
            <motion.button
              key={i}
              type="button"
              onClick={(e) => pickStar(i, e)}
              aria-label={d.pickStar}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              whileHover={{ scale: 1.35, rotate: 20 }}
              className="absolute z-[2] -ml-2 -mt-2 cursor-pointer p-1"
              style={{ left: `${x}%`, top: `${y}%`, width: s + 8, height: s + 8 }}
            >
              <span
                className="block h-full w-full animate-twinkle"
                style={{ '--twinkle-delay': `${i * 0.4}s`, '--twinkle-duration': `${3 + (i % 3)}s` } as React.CSSProperties}
              >
                <StarArt color={i % 2 ? '#FFF1C2' : '#FFFDF8'} />
              </span>
            </motion.button>
          ),
        )}

        {/* shooting-star shower (secret) */}
        {shower > 0 &&
          Array.from({ length: 9 }, (_, i) => (
            <motion.span
              key={`${shower}-${i}`}
              className="pointer-events-none absolute z-[4] h-[3px] w-16 rounded-full"
              style={{ left: `${30 + i * 8}%`, top: '-5%', rotate: -35, background: 'linear-gradient(90deg, transparent, #FFFFFF, #FFE58A)' }}
              initial={{ x: 0, y: 0, opacity: 0 }}
              animate={{ x: -220, y: 260, opacity: [0, 1, 0] }}
              transition={{ duration: 1.4, delay: i * 0.12, ease: 'easeIn' }}
            />
          ))}

        {/* drifting clouds */}
        {[
          { top: 12, w: 18, dur: 80, delay: -10 },
          { top: 28, w: 13, dur: 64, delay: -40 },
          { top: 6, w: 10, dur: 95, delay: -70 },
        ].map((c, i) => (
          <motion.button
            key={i}
            type="button"
            onClick={tapCloud}
            whileHover={{ scale: 1.06 }}
            whileTap={{ scaleY: 0.8, scaleX: 1.1 }}
            aria-label={d.cloud}
            className={`absolute z-[3] cursor-pointer ${reduce ? '' : 'lw-drift'}`}
            style={
              {
                top: `${c.top}%`,
                left: `${20 + i * 25}%`,
                width: `${c.w}%`,
                minWidth: 60,
                aspectRatio: '2 / 1',
                opacity: night ? 0.75 : 1,
                '--drift-duration': `${c.dur}s`,
                '--drift-delay': `${c.delay}s`,
              } as React.CSSProperties
            }
          >
            <CloudArt />
          </motion.button>
        ))}

        {/* Y2K chrome heart */}
        <motion.button
          type="button"
          onClick={tapHeart}
          aria-label={d.chromeHeart}
          className="absolute left-[60%] top-[36%] z-[3] aspect-[16/15] w-[7%] min-w-[44px] max-w-[80px] cursor-pointer"
          animate={reduce ? undefined : { y: [0, -8, 0] }}
          transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
          whileHover={{ scale: 1.12 }}
        >
          <motion.svg
            viewBox="0 0 32 30"
            className="h-full w-full"
            animate={{ rotateY: heartSpin * 360 }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
            style={{ filter: `hue-rotate(${heartSpin * 70}deg) drop-shadow(0 0 6px rgba(255,255,255,0.8))` }}
          >
            <defs>
              <linearGradient id="chrome-heart" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#FFFFFF" />
                <stop offset="0.35" stopColor="#FFB8D2" />
                <stop offset="0.6" stopColor="#CBB8FF" />
                <stop offset="1" stopColor="#9FD4FF" />
              </linearGradient>
            </defs>
            <path
              d="M16 27C9 21.5 3 16.8 3 10.6 3 6.6 6 3.6 9.8 3.6c2.6 0 4.7 1.4 6.2 3.6 1.5-2.2 3.6-3.6 6.2-3.6C26 3.6 29 6.6 29 10.6 29 16.8 23 21.5 16 27Z"
              fill="url(#chrome-heart)"
              stroke={INK}
              strokeWidth="1.5"
            />
            <ellipse cx="10" cy="9" rx="3" ry="1.8" fill="#FFFFFF" opacity="0.8" transform="rotate(-30 10 9)" />
          </motion.svg>
        </motion.button>

        {/* butterflies */}
        {[
          { hue: '#FFB8D2', left: ['18%', '42%', '70%', '46%', '18%'], top: ['44%', '30%', '48%', '58%', '44%'], dur: 18 },
          { hue: '#CBE7FF', left: ['80%', '58%', '30%', '52%', '80%'], top: ['50%', '62%', '40%', '34%', '50%'], dur: 22 },
          { hue: '#EADFFF', left: ['50%', '72%', '86%', '64%', '50%'], top: ['24%', '40%', '22%', '14%', '24%'], dur: 20 },
        ].map((b, i) => (
          <AnimatePresence key={i}>
            {!caught.includes(i) && (
              <motion.button
                type="button"
                onClick={(e) => catchButterfly(i, e)}
                aria-label={d.butterfly}
                className="absolute z-[5] -ml-4 aspect-[4/3] w-[5%] min-w-[34px] max-w-[60px] cursor-pointer"
                initial={{ opacity: 0, scale: 0.4, left: b.left[0], top: b.top[0] }}
                animate={reduce ? { opacity: 1, scale: 1 } : { opacity: 1, scale: 1, left: b.left, top: b.top }}
                exit={{ opacity: 0, scale: 0.2, y: -60 }}
                transition={{
                  opacity: { duration: 0.4 },
                  scale: { duration: 0.4 },
                  left: { duration: b.dur, repeat: Infinity, ease: 'easeInOut' },
                  top: { duration: b.dur, repeat: Infinity, ease: 'easeInOut' },
                }}
                whileHover={{ scale: 1.25 }}
              >
                <ButterflyArt hue={b.hue} />
              </motion.button>
            )}
          </AnimatePresence>
        ))}

        {/* hills (back) */}
        <svg viewBox="0 0 400 120" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 bottom-0 z-[4] h-[38%] w-full" aria-hidden="true">
          <path d="M0 70 Q70 20 150 58 T300 46 T400 60 V120 H0Z" fill={night ? '#9C86D8' : '#E3D6FF'} stroke={INK} strokeOpacity="0.2" strokeWidth="1.5" style={{ transition: 'fill 1s' }} />
        </svg>

        {/* secret gift peeking behind the hill */}
        <motion.button
          type="button"
          onClick={tapGift}
          aria-label={d.gift}
          className="absolute bottom-[15%] right-[9%] z-[4] aspect-square w-[5%] min-w-[36px] max-w-[60px] cursor-pointer"
          animate={gift === 1 ? { rotate: [0, -12, 12, -8, 8, 0], y: -6 } : gift === 2 ? { y: -14, scale: 1.1 } : { y: 0 }}
          transition={{ duration: 0.6 }}
          whileHover={gift === 0 ? { y: -8 } : undefined}
        >
          <svg viewBox="0 0 30 30" className="h-full w-full" aria-hidden="true">
            {gift === 2 ? (
              <>
                <rect x="4" y="13" width="22" height="15" fill="#FFB8D2" stroke={INK} strokeWidth="1.5" />
                <rect x="13" y="13" width="4" height="15" fill="#FFF1C2" stroke={INK} strokeWidth="1" />
                <rect x="1" y="4" width="16" height="6" fill="#FFB8D2" stroke={INK} strokeWidth="1.5" transform="rotate(-25 9 7)" />
              </>
            ) : (
              <>
                <rect x="4" y="12" width="22" height="16" fill="#FFB8D2" stroke={INK} strokeWidth="1.5" />
                <rect x="3" y="9" width="24" height="5" fill="#FFC9DC" stroke={INK} strokeWidth="1.5" />
                <rect x="13" y="9" width="4" height="19" fill="#FFF1C2" stroke={INK} strokeWidth="1" />
                <path d="M15 9 C10 2 6 6 15 9 C24 6 20 2 15 9" fill="#FFF1C2" stroke={INK} strokeWidth="1.2" />
              </>
            )}
          </svg>
        </motion.button>

        {/* hills (front) + ground where Mochi walks */}
        <svg viewBox="0 0 400 120" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 bottom-0 z-[5] h-[30%] w-full" aria-hidden="true">
          <path d="M0 60 Q100 30 200 52 T400 44 V120 H0Z" fill={night ? '#7FBF9F' : '#D8F3E4'} stroke={INK} strokeOpacity="0.25" strokeWidth="1.5" style={{ transition: 'fill 1s' }} />
          {[30, 90, 150, 250, 320, 370].map((x) => (
            <path key={x} d={`M${x} 70 l3 -7 l3 7 l3 -6 l3 6`} stroke="#7CC79B" strokeWidth="2" fill="none" />
          ))}
        </svg>
        <div className="absolute inset-x-0 bottom-0 z-[5] h-[22%] cursor-pointer" onClick={walkTo} aria-hidden="true" />

        {/* flowers */}
        {FLOWER_X.map((x, i) => (
          <motion.button
            key={i}
            type="button"
            onClick={(e) => tapFlower(i, e)}
            aria-label={d.flower}
            className="absolute bottom-[8%] z-[6] -ml-3 aspect-[2/3] w-[4%] min-w-[26px] max-w-[46px] cursor-pointer"
            style={{ left: `${x}%`, originY: 1 }}
            animate={reduce ? undefined : { rotate: [-5, 5, -5] }}
            transition={{ duration: 3 + i * 0.4, repeat: Infinity, ease: 'easeInOut' }}
            whileHover={{ scale: 1.15 }}
          >
            <motion.span
              key={flowerBump[i]}
              className="block h-full w-full"
              style={{ originY: 1 }}
              initial={{ scale: flowerBump[i] ? 0.7 : 1 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 420, damping: 10 }}
            >
              <FlowerArt color={FLOWER_COLORS[flowers[i]]} />
            </motion.span>
          </motion.button>
        ))}

        {/* Mochi */}
        <motion.div
          className="pointer-events-none absolute bottom-[9%] z-[7] w-[10%] min-w-[58px] max-w-[96px]"
          initial={false}
          animate={{ left: `${mochiX}%` }}
          transition={{ duration: walkDur, ease: 'easeInOut' }}
        >
          <div className="relative -translate-x-1/2">
            <AnimatePresence>
              {(bubble || mood === 'sleepy') && (
                <motion.span
                  key={bubble ?? 'zzz'}
                  initial={{ opacity: 0, y: 6, scale: 0.8 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6 }}
                  className="absolute -top-8 left-0 right-0 mx-auto w-max whitespace-nowrap rounded-full border-2 border-[#3B3463] bg-white px-2 py-0.5 text-[11px] font-bold text-[#3B3463]"
                >
                  {bubble ?? 'zzz…'}
                </motion.span>
              )}
            </AnimatePresence>
            <motion.button
              key={jump}
              type="button"
              onClick={pokeMochi}
              aria-label={d.petMochi}
              className="pointer-events-auto block w-full cursor-pointer"
              initial={false}
              animate={jump ? { y: [0, -34, 0], rotate: jump % 3 === 0 ? [0, 360] : 0 } : { y: 0 }}
              transition={{ duration: 0.55, ease: 'easeOut' }}
              whileHover={{ scale: 1.08 }}
            >
              <motion.span
                className="block"
                style={{ scaleX: facing }}
                animate={{ y: [0, mood === 'sleepy' ? -2 : -4, 0] }}
                transition={{ duration: mood === 'sleepy' ? 2.6 : 1.4, repeat: Infinity, ease: 'easeInOut' }}
              >
                <Mochi mood={mood} />
              </motion.span>
            </motion.button>
          </div>
        </motion.div>

        {/* desktop icons */}
        <nav aria-label={d.desktopIcons} className="absolute left-2 top-2 z-[8] flex max-w-[calc(100%-90px)] flex-wrap gap-1 sm:max-w-none sm:flex-col sm:gap-1.5">
          {ICONS.map((ic) => (
            <motion.button
              key={ic.id}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                tapIcon(ic.id);
              }}
              whileHover={{ y: -3 }}
              whileTap={{ scale: 0.92 }}
              className="group relative flex w-[56px] flex-col items-center gap-0.5 sm:w-[64px]"
            >
              <motion.span
                key={ic.id === 'trash' ? trashShake : 0}
                animate={ic.id === 'trash' && trashShake ? { rotate: [0, -16, 16, -10, 10, 0] } : undefined}
                transition={{ duration: 0.5 }}
                className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-[#3B3463] shadow-[2px_2px_0_rgba(59,52,99,0.22)] sm:h-11 sm:w-11"
                style={{ background: ic.color }}
              >
                <ic.Icon className="h-4 w-4 text-[#3B3463] sm:h-5 sm:w-5" />
              </motion.span>
              <span className="rounded bg-white/85 px-1 text-[10px] font-bold text-[#3B3463]">{ic.label}</span>
              <AnimatePresence>
                {ic.id === 'trash' && trashSays && (
                  <motion.span
                    initial={{ opacity: 0, x: -4 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0 }}
                    className="absolute left-full top-1 ml-1 whitespace-nowrap rounded-full border-2 border-[#3B3463] bg-white px-2 text-[10px] font-bold"
                  >
                    {d.trashEmpty}
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.button>
          ))}
        </nav>

        {/* particles */}
        {particles.map((p) => (
          <Burst key={p.id} p={p} />
        ))}

        {/* mini windows */}
        <div className="pointer-events-none absolute inset-0 z-[90] [&>*]:pointer-events-auto">
          <AnimatePresence>
            {wins.map((id, i) => (
              <MiniWindow
                key={id}
                title={WINS[id].title}
                color={WINS[id].color}
                width={WINS[id].width}
                start={WINS[id].start}
                z={10 + i}
                boundsRef={sceneRef}
                onFocus={() => setWins((w) => (w[w.length - 1] === id ? w : [...w.filter((x) => x !== id), id]))}
                onClose={() => closeWin(id)}
              >
                {id === 'music' && <MusicBox />}
                {id === 'photos' && <PhotoAlbum />}
                {id === 'notes' && <NotesApp />}
                {id === 'paint' && (
                  <div className="p-3">
                    <DoodleApp />
                  </div>
                )}
                {id === 'pop' && (
                  <div className="p-3">
                    <BubblePopApp />
                  </div>
                )}
                {id === 'gift' && <GiftCard />}
              </MiniWindow>
            ))}
          </AnimatePresence>
        </div>

        {/* soft retro scanlines */}
        <div
          className="pointer-events-none absolute inset-0 z-[95] opacity-[0.05]"
          style={{ backgroundImage: 'repeating-linear-gradient(180deg, #3B3463 0 1px, transparent 1px 3px)' }}
        />

        {/* toast */}
        <AnimatePresence>
          {toast && (
            <motion.div
              key={toast}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              className="pointer-events-none absolute bottom-3 left-0 right-0 z-[100] mx-auto w-max max-w-[92%] truncate rounded-full border-2 border-[#3B3463] bg-[#FFFDF8] px-3 py-1 text-xs font-bold text-[#3B3463] shadow-[3px_3px_0_rgba(59,52,99,0.2)]"
            >
              {toast}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Screen shell (mounted by the hero after the camera flies in)        */
/* ------------------------------------------------------------------ */

export function AlyaOSDesktop({
  open,
  soundEnabled,
  onExit,
}: {
  open: boolean;
  soundEnabled: boolean;
  onExit: () => void;
  onOpenSection?: (section: string) => void;
}) {
  const reduce = useReducedMotion();
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="mochi-world"
          className="absolute inset-0 z-30 px-2 pb-[68px] pt-[84px] sm:px-5 sm:pb-5 sm:pt-[88px]"
          // the world grows out of the monitor on enter and sinks back into it on exit
          initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
          transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="h-full overflow-hidden rounded-[24px] border-[6px] border-[#FFC9DC] bg-[#FFF8EE] shadow-[0_30px_80px_-30px_rgba(59,52,99,0.55)]">
            <LiveWallpaper soundEnabled={soundEnabled} onExit={onExit} />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
