import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion, useDragControls } from 'motion/react';
import { ChevronLeft, ChevronRight, Pause, Play, X } from 'lucide-react';
import { useDesktopT } from '../../i18n/desktop';

const INK = '#3B3463';

/* ------------------------------------------------------------------ */
/* Pixel art helper                                                    */
/* ------------------------------------------------------------------ */

export function Pixels({
  rows,
  palette,
  className,
}: {
  rows: string[];
  palette: Record<string, string>;
  className?: string;
}) {
  const w = rows[0].length;
  const h = rows.length;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className={className} shapeRendering="crispEdges" aria-hidden="true">
      {rows.flatMap((row, y) =>
        [...row].map((c, x) => (palette[c] ? <rect key={`${x}-${y}`} x={x} y={y} width={1.02} height={1.02} fill={palette[c]} /> : null)),
      )}
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Mini window (draggable, closable)                                   */
/* ------------------------------------------------------------------ */

export function MiniWindow({
  title,
  color,
  width,
  start,
  z,
  boundsRef,
  onFocus,
  onClose,
  children,
}: {
  title: string;
  color: string;
  width: number;
  start: [number, number]; // left %, top %
  z: number;
  boundsRef: React.RefObject<HTMLDivElement | null>;
  onFocus: () => void;
  onClose: () => void;
  children: ReactNode;
}) {
  const controls = useDragControls();
  const d = useDesktopT();
  return (
    <motion.div
      role="dialog"
      aria-label={title}
      drag
      dragListener={false}
      dragControls={controls}
      dragMomentum={false}
      dragConstraints={boundsRef}
      dragElastic={0.05}
      onPointerDown={(e) => {
        e.stopPropagation();
        onFocus();
      }}
      onClick={(e) => e.stopPropagation()}
      initial={{ opacity: 0, scale: 0.6, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.7, pointerEvents: 'none', transition: { duration: 0.16 } }}
      transition={{ type: 'spring', stiffness: 380, damping: 26 }}
      className="absolute flex max-h-[calc(100%-16px)] flex-col overflow-hidden rounded-[14px] border-2 border-[#3B3463] bg-[#FFFDF8] shadow-[5px_5px_0_rgba(59,52,99,0.22)]"
      style={{
        zIndex: z,
        width: `min(${width}px, calc(100% - 16px))`,
        left: `max(8px, min(${start[0]}%, calc(100% - ${width}px - 8px)))`,
        top: `max(8px, min(${start[1]}%, calc(100% - 240px)))`,
      }}
    >
      <div
        onPointerDown={(e) => controls.start(e)}
        className="flex cursor-grab touch-none select-none items-center gap-2 border-b-2 border-[#3B3463] px-2 py-1 active:cursor-grabbing"
        style={{ background: `repeating-linear-gradient(90deg, ${color} 0 8px, color-mix(in srgb, ${color} 75%, white) 8px 12px)` }}
      >
        <span className="min-w-0 flex-1 truncate rounded bg-white/80 px-2 text-[11px] font-bold text-[#3B3463]">{title}</span>
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={onClose}
          aria-label={d.close(title)}
          className="flex h-5 w-5 items-center justify-center rounded border-2 border-[#3B3463] bg-white text-[#3B3463] hover:bg-[#FFC9DC]"
        >
          <X className="h-3 w-3" />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto" data-lenis-prevent>
        {children}
      </div>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* music.exe — a tiny looping music box                                */
/* ------------------------------------------------------------------ */

const MELODY = [523, 659, 784, 988, 784, 659, 587, 698, 880, 698, 587, 523];

export function MusicBox() {
  const d = useDesktopT();
  const [playing, setPlaying] = useState(false);
  const ctxRef = useRef<AudioContext | null>(null);
  const stepRef = useRef(0);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!playing) return;
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!ctxRef.current) ctxRef.current = new Ctx();
    const ctx = ctxRef.current;
    void ctx.resume();
    const tick = () => {
      const f = MELODY[stepRef.current % MELODY.length];
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.12, ctx.currentTime + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.5);
      o.connect(g).connect(ctx.destination);
      o.start();
      o.stop(ctx.currentTime + 0.55);
      stepRef.current += 1;
      setStep(stepRef.current);
    };
    tick();
    const id = window.setInterval(tick, 380);
    return () => window.clearInterval(id);
  }, [playing]);

  useEffect(() => () => void ctxRef.current?.close(), []);

  return (
    <div className="flex flex-col items-center gap-3 p-4">
      <motion.div
        animate={playing ? { rotate: 360 } : { rotate: 0 }}
        transition={playing ? { duration: 4, repeat: Infinity, ease: 'linear' } : { duration: 0.4 }}
        className="relative h-24 w-24 rounded-full border-2 border-[#3B3463]"
        style={{ background: 'conic-gradient(from 0deg, #FFC9DC, #FFF1C2, #CBE7FF, #EADFFF, #FFC9DC)' }}
      >
        <span className="absolute inset-[38%] rounded-full border-2 border-[#3B3463] bg-[#FFFDF8]" />
      </motion.div>
      <div className="flex h-8 items-end gap-1" aria-hidden="true">
        {Array.from({ length: 9 }, (_, i) => (
          <motion.span
            key={i}
            className="w-2 rounded-t-sm border border-[#3B3463] bg-[#FFB8D2]"
            animate={{ height: playing ? `${20 + ((i * 37 + step * 23) % 80)}%` : '15%' }}
            transition={{ duration: 0.25 }}
          />
        ))}
      </div>
      <button
        type="button"
        onClick={() => setPlaying((p) => !p)}
        className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#3B3463] bg-[#FFC9DC] px-4 py-1.5 text-xs font-bold text-[#3B3463] shadow-[2px_2px_0_rgba(59,52,99,0.25)] transition-transform hover:-translate-y-0.5"
      >
        {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
        {playing ? d.pause : d.playMusicBox}
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* photos — little illustrated postcards                               */
/* ------------------------------------------------------------------ */

function PostcardSunset() {
  return (
    <svg viewBox="0 0 160 100" className="h-full w-full">
      <defs>
        <linearGradient id="pc-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#CBB8FF" />
          <stop offset="0.6" stopColor="#FFC9DC" />
          <stop offset="1" stopColor="#FFE3C2" />
        </linearGradient>
      </defs>
      <rect width="160" height="100" fill="url(#pc-sky)" />
      <circle cx="80" cy="62" r="20" fill="#FFF1C2" />
      <rect y="62" width="160" height="38" fill="#9FD4FF" />
      {[68, 76, 84].map((y, i) => (
        <path key={y} d={`M${10 + i * 8} ${y} q10 -4 20 0 t20 0`} stroke="#FFFDF8" strokeWidth="2" fill="none" opacity="0.8" />
      ))}
      <path d="M120 30 q4 -4 8 0 q4 -4 8 0" stroke={INK} strokeWidth="1.5" fill="none" />
    </svg>
  );
}

function PostcardNight() {
  return (
    <svg viewBox="0 0 160 100" className="h-full w-full">
      <rect width="160" height="100" fill="#4B3F8F" />
      <circle cx="125" cy="24" r="12" fill="#FFF1C2" />
      <circle cx="130" cy="20" r="11" fill="#4B3F8F" />
      {[
        [20, 18],
        [50, 30],
        [80, 12],
        [100, 40],
        [30, 45],
        [145, 52],
      ].map(([x, y]) => (
        <path key={`${x}${y}`} d={`M${x} ${y - 3}L${x + 1} ${y - 1}L${x + 3} ${y}L${x + 1} ${y + 1}L${x} ${y + 3}L${x - 1} ${y + 1}L${x - 3} ${y}L${x - 1} ${y - 1}Z`} fill="#FFFDF8" />
      ))}
      {[
        [10, 30, '#FFC9DC'],
        [44, 22, '#CBE7FF'],
        [70, 34, '#FFF1C2'],
        [108, 26, '#EADFFF'],
      ].map(([x, w, c]) => (
        <g key={x as number}>
          <rect x={x as number} y={70 - (w as number) / 2} width={w as number} height={30 + (w as number) / 2} fill={c as string} stroke={INK} strokeWidth="1.5" />
          <rect x={(x as number) + 5} y={78 - (w as number) / 2} width="6" height="6" fill="#FFF1C2" stroke={INK} strokeWidth="1" />
        </g>
      ))}
    </svg>
  );
}

function PostcardGarden() {
  return (
    <svg viewBox="0 0 160 100" className="h-full w-full">
      <rect width="160" height="100" fill="#D6ECFF" />
      <ellipse cx="40" cy="105" rx="90" ry="40" fill="#D8F3E4" />
      <ellipse cx="130" cy="110" rx="80" ry="40" fill="#C4EBD3" />
      {[
        [24, 70, '#FFB8D2'],
        [52, 78, '#FFF1C2'],
        [84, 72, '#EADFFF'],
        [116, 80, '#FFB8D2'],
        [140, 70, '#CBE7FF'],
      ].map(([x, y, c]) => (
        <g key={x as number}>
          <line x1={x as number} y1={y as number} x2={x as number} y2={(y as number) + 16} stroke="#7CC79B" strokeWidth="2" />
          {[0, 72, 144, 216, 288].map((a) => (
            <circle
              key={a}
              cx={(x as number) + Math.cos((a * Math.PI) / 180) * 4}
              cy={(y as number) + Math.sin((a * Math.PI) / 180) * 4}
              r="3.4"
              fill={c as string}
              stroke={INK}
              strokeWidth="0.8"
            />
          ))}
          <circle cx={x as number} cy={y as number} r="2.4" fill="#FFE58A" />
        </g>
      ))}
      <path d="M70 30 q-8 -10 -14 0 q6 8 14 0 q8 -10 14 0 q-6 8 -14 0" fill="#FFC9DC" stroke={INK} strokeWidth="1" />
    </svg>
  );
}

const POSTCARDS = [PostcardSunset, PostcardNight, PostcardGarden];

export function PhotoAlbum() {
  const d = useDesktopT();
  const [i, setI] = useState(0);
  const Art = POSTCARDS[i];
  const go = (d: number) => setI((v) => (v + d + POSTCARDS.length) % POSTCARDS.length);
  return (
    <div className="p-3">
      <div className="relative aspect-[16/10] overflow-hidden rounded-lg border-2 border-[#3B3463] bg-white">
        <AnimatePresence mode="wait">
          <motion.div
            key={i}
            className="absolute inset-0"
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -30 }}
            transition={{ duration: 0.25 }}
          >
            <Art />
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="mt-2 flex items-center justify-between gap-2">
        <button type="button" onClick={() => go(-1)} aria-label={d.prevPhoto} className="rounded-full border-2 border-[#3B3463] bg-white p-1 hover:bg-[#FFE3EE]">
          <ChevronLeft className="h-4 w-4 text-[#3B3463]" />
        </button>
        <p className="text-center text-xs font-semibold text-[#3B3463]">{d.postcards[i]}</p>
        <button type="button" onClick={() => go(1)} aria-label={d.nextPhoto} className="rounded-full border-2 border-[#3B3463] bg-white p-1 hover:bg-[#FFE3EE]">
          <ChevronRight className="h-4 w-4 text-[#3B3463]" />
        </button>
      </div>
      <div className="mt-2 flex justify-center gap-1.5">
        {POSTCARDS.map((_, k) => (
          <button
            key={k}
            type="button"
            onClick={() => setI(k)}
            aria-label={d.photoN(k + 1)}
            className={`h-2 rounded-full border border-[#3B3463] transition-all ${k === i ? 'w-5 bg-[#FFB8D2]' : 'w-2 bg-white'}`}
          />
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* notes.txt — a to-do list that also hints at the secrets              */
/* ------------------------------------------------------------------ */

export function NotesApp() {
  const d = useDesktopT();
  const [done, setDone] = useState<boolean[]>(() => d.todos.map(() => false));
  return (
    <div className="p-3" style={{ background: 'repeating-linear-gradient(180deg, #FFFDF8 0 23px, #F3E6D8 23px 24px)' }}>
      <p className="mb-1 font-marquee text-sm font-bold tracking-wider text-[#E2558E]">{d.todoTitle}</p>
      <ul>
        {d.todos.map((t, i) => (
          <li key={i}>
            <label className="flex cursor-pointer items-center gap-2 py-0.5 text-xs text-[#3B3463]">
              <input
                type="checkbox"
                checked={done[i]}
                onChange={() => setDone((d) => d.map((v, k) => (k === i ? !v : v)))}
                className="h-3.5 w-3.5 accent-[#E2558E]"
              />
              <span className={done[i] ? 'line-through opacity-50' : ''}>{t}</span>
            </label>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Secret gift illustration                                            */
/* ------------------------------------------------------------------ */

const CAKE = [
  '.....y.....',
  '.....r.....',
  '....oro....',
  '..ooooooo..',
  '.opppppppo.',
  '.owwwwwwwo.',
  '.opbpbpbpo.',
  '.owwwwwwwo.',
  'ooooooooooo',
  'occcccccccco'.slice(0, 11),
];

export function GiftCard() {
  const d = useDesktopT();
  return (
    <div className="flex flex-col items-center gap-2 p-4 text-center">
      <motion.div animate={{ y: [0, -6, 0] }} transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}>
        <Pixels
          rows={CAKE}
          palette={{ o: INK, w: '#FFFDF8', p: '#FFB8D2', b: '#9FD4FF', r: '#FF8FB1', y: '#FFE58A', c: '#EADFFF' }}
          className="h-24 w-24"
        />
      </motion.div>
      <p className="text-sm font-bold text-[#3B3463]">{d.cakeTitle}</p>
      <p className="text-xs text-[#6B6590]">{d.cakeBody}</p>
    </div>
  );
}
