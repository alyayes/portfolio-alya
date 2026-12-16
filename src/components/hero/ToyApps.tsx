import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Eraser, RotateCcw } from 'lucide-react';
import { useDesktopT } from '../../i18n/desktop';

/* ------------------------------------------------------------------ */
/* tiny synth shared by the toys (they make sound on purpose, so they  */
/* play even when the site's ambient sound toggle is off)              */
/* ------------------------------------------------------------------ */

let ctx: AudioContext | null = null;
function audio(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AC =
      window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function tone(freq: number, { dur = 0.6, type = 'sine' as OscillatorType, vol = 0.18 } = {}) {
  const ac = audio();
  if (!ac) return;
  const t = ac.currentTime;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(vol, t + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

const PASTELS = ['#FF9EC7', '#FFB38A', '#FFE58A', '#8EE3B5', '#7CC8FF', '#8FA6FF', '#C7A6FF', '#1B1B3A'];

/* ------------------------------------------------------------------ */
/* Doodle                                                              */
/* ------------------------------------------------------------------ */

export function DoodleApp() {
  const d = useDesktopT();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [color, setColor] = useState(PASTELS[0]);
  const [size, setSize] = useState(8);
  const [stamp, setStamp] = useState(false);
  const drawing = useRef(false);
  const last = useRef<{ x: number; y: number } | null>(null);

  // match the backing store to the element size for crisp lines
  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const r = c.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    c.width = r.width * dpr;
    c.height = r.height * dpr;
    const g = c.getContext('2d');
    if (g) {
      g.scale(dpr, dpr);
      g.fillStyle = '#FFFFFF';
      g.fillRect(0, 0, r.width, r.height);
    }
  }, []);

  const pos = (e: React.PointerEvent) => {
    const r = canvasRef.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const drawHeart = (g: CanvasRenderingContext2D, x: number, y: number, s: number) => {
    g.beginPath();
    g.moveTo(x, y + s * 0.6);
    g.bezierCurveTo(x - s * 1.2, y - s * 0.2, x - s * 0.6, y - s * 1.1, x, y - s * 0.45);
    g.bezierCurveTo(x + s * 0.6, y - s * 1.1, x + s * 1.2, y - s * 0.2, x, y + s * 0.6);
    g.fill();
  };

  const onDown = (e: React.PointerEvent) => {
    const g = canvasRef.current?.getContext('2d');
    if (!g) return;
    const p = pos(e);
    if (stamp) {
      g.fillStyle = color;
      drawHeart(g, p.x, p.y, size * 1.6);
      tone(880 + Math.random() * 300, { dur: 0.25, type: 'triangle', vol: 0.08 });
      return;
    }
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    drawing.current = true;
    last.current = p;
    g.fillStyle = color;
    g.beginPath();
    g.arc(p.x, p.y, size / 2, 0, Math.PI * 2);
    g.fill();
  };

  const onMove = (e: React.PointerEvent) => {
    if (!drawing.current || !last.current) return;
    const g = canvasRef.current?.getContext('2d');
    if (!g) return;
    const p = pos(e);
    g.strokeStyle = color;
    g.lineWidth = size;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(last.current.x, last.current.y);
    g.lineTo(p.x, p.y);
    g.stroke();
    last.current = p;
  };

  const stop = () => {
    drawing.current = false;
    last.current = null;
  };

  const clear = () => {
    const c = canvasRef.current;
    const g = c?.getContext('2d');
    if (!c || !g) return;
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#FFFFFF';
    g.fillRect(0, 0, c.width, c.height);
    g.restore();
    tone(330, { dur: 0.3, type: 'triangle', vol: 0.1 });
  };

  return (
    <div className="flex h-full flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        {PASTELS.map((c) => (
          <button
            key={c}
            type="button"
            aria-label={d.color(c)}
            onClick={() => setColor(c)}
            className={`h-7 w-7 rounded-full border-2 transition-transform ${color === c ? 'scale-110 border-[#1B1B3A]' : 'border-white'}`}
            style={{ background: c }}
          />
        ))}
        <span className="mx-1 h-6 w-px bg-[#E2DEFA]" />
        {[4, 8, 16].map((s) => (
          <button
            key={s}
            type="button"
            aria-label={d.size(s)}
            onClick={() => setSize(s)}
            className={`flex h-8 w-8 items-center justify-center rounded-full ${size === s ? 'bg-[#EEEAFF]' : 'bg-white'}`}
          >
            <span className="rounded-full bg-[#1B1B3A]" style={{ width: s / 1.5 + 2, height: s / 1.5 + 2 }} />
          </button>
        ))}
        <button
          type="button"
          onClick={() => setStamp((v) => !v)}
          className={`rounded-full px-3 py-1.5 text-xs font-semibold ${stamp ? 'bg-[#FF9EC7] text-white' : 'bg-white text-[#52527A]'}`}
        >
          {d.stamp}
        </button>
        <button
          type="button"
          onClick={clear}
          className="ml-auto inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-[#52527A] hover:bg-[#FFE0EE]"
        >
          <Eraser className="h-3.5 w-3.5" /> {d.clear}
        </button>
      </div>
      <canvas
        ref={canvasRef}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={stop}
        onPointerLeave={stop}
        className="min-h-[240px] w-full flex-1 cursor-crosshair touch-none rounded-2xl border-2 border-dashed border-[#E2DEFA] bg-white"
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Kumo Pet                                                            */
/* ------------------------------------------------------------------ */

type Mood = 'happy' | 'eating' | 'love' | 'sleepy' | 'play';

function KumoFace({ mood }: { mood: Mood }) {
  const eyes =
    mood === 'sleepy' ? (
      <>
        <path d="M42 54h12M68 54h12" stroke="#1B1B3A" strokeWidth="3.5" strokeLinecap="round" />
      </>
    ) : mood === 'love' ? (
      <>
        <path d="M48 58c-7-5-7-11-3-12 2 0 3 2 3 3 0-1 1-3 3-3 4 1 4 7-3 12Z" fill="#FF5FA8" />
        <path d="M74 58c-7-5-7-11-3-12 2 0 3 2 3 3 0-1 1-3 3-3 4 1 4 7-3 12Z" fill="#FF5FA8" />
      </>
    ) : (
      <>
        <circle cx="48" cy="54" r="4.5" fill="#1B1B3A" />
        <circle cx="74" cy="54" r="4.5" fill="#1B1B3A" />
      </>
    );
  const mouth =
    mood === 'eating' ? (
      <ellipse cx="61" cy="66" rx="6" ry="5" fill="#FF7AB8" />
    ) : mood === 'play' ? (
      <path d="M53 62c4 8 12 8 16 0Z" fill="#FF7AB8" />
    ) : (
      <path d="M55 63c3 4 9 4 12 0" stroke="#1B1B3A" strokeWidth="3" fill="none" strokeLinecap="round" />
    );
  return (
    <svg viewBox="0 0 122 100" className="h-40 w-48 drop-shadow-[0_14px_22px_rgba(143,166,255,0.45)]" aria-hidden="true">
      <path
        d="M30 88h60c15 0 26-10 26-24 0-12-9-22-21-23C93 22 79 10 62 10 47 10 35 19 31 32c-3-1-5-1-8-1C11 31 3 42 3 56c0 18 11 32 27 32Z"
        fill="#FFFFFF"
        stroke="#8FA6FF"
        strokeWidth="3"
      />
      {eyes}
      {mouth}
      <circle cx="40" cy="64" r="5" fill="#FF9EC7" opacity="0.7" />
      <circle cx="82" cy="64" r="5" fill="#FF9EC7" opacity="0.7" />
      {mood === 'sleepy' && (
        <text x="92" y="26" fontSize="14" fontWeight="700" fill="#8FA6FF">
          z z
        </text>
      )}
    </svg>
  );
}

function Meter({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div>
      <div className="mb-1 flex justify-between text-[11px] font-semibold text-[#52527A]">
        <span>{label}</span>
        <span>{Math.round(value)}%</span>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-white">
        <motion.div className="h-full rounded-full" style={{ background: color }} animate={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

export function KumoPetApp() {
  const d = useDesktopT();
  const [hunger, setHunger] = useState(55);
  const [joy, setJoy] = useState(60);
  const [energy, setEnergy] = useState(70);
  const [mood, setMood] = useState<Mood>('happy');
  const [bursts, setBursts] = useState<{ id: number; x: number; emoji: string }[]>([]);
  const moodTimer = useRef<number | undefined>(undefined);

  // needs slowly drift down while the window is open
  useEffect(() => {
    const t = window.setInterval(() => {
      setHunger((v) => Math.max(0, v - 2));
      setJoy((v) => Math.max(0, v - 1.5));
      setEnergy((v) => Math.max(0, v - 1));
    }, 2500);
    return () => window.clearInterval(t);
  }, []);

  const react = useCallback((m: Mood, emoji: string, freq: number) => {
    setMood(m);
    window.clearTimeout(moodTimer.current);
    moodTimer.current = window.setTimeout(() => setMood('happy'), 1600);
    const id = Date.now() + Math.random();
    setBursts((b) => [...b, { id, x: 20 + Math.random() * 60, emoji }]);
    window.setTimeout(() => setBursts((b) => b.filter((p) => p.id !== id)), 1200);
    tone(freq, { dur: 0.25, type: 'triangle', vol: 0.12 });
    window.setTimeout(() => tone(freq * 1.5, { dur: 0.3, type: 'triangle', vol: 0.1 }), 90);
  }, []);

  const shownMood: Mood = mood !== 'happy' ? mood : energy < 20 ? 'sleepy' : mood;
  const status =
    shownMood === 'sleepy'
      ? d.kumoSleepy
      : hunger < 25
        ? d.kumoHungry
        : joy > 85
          ? d.kumoHappy
          : d.kumoWaiting;

  const actions: { label: string; onClick: () => void; bg: string }[] = [
    {
      label: d.feed,
      bg: '#FFE58A',
      onClick: () => {
        setHunger((v) => Math.min(100, v + 22));
        react('eating', '🍙', 520);
      },
    },
    {
      label: d.pet,
      bg: '#FF9EC7',
      onClick: () => {
        setJoy((v) => Math.min(100, v + 18));
        react('love', '💗', 660);
      },
    },
    {
      label: d.play,
      bg: '#8EE3B5',
      onClick: () => {
        setJoy((v) => Math.min(100, v + 12));
        setEnergy((v) => Math.max(0, v - 10));
        react('play', '⭐', 740);
      },
    },
    {
      label: d.sleep,
      bg: '#C7A6FF',
      onClick: () => {
        setEnergy(100);
        react('sleepy', '💤', 330);
      },
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div
        className="relative flex h-52 items-center justify-center overflow-hidden rounded-2xl"
        style={{ background: 'linear-gradient(180deg, #B9C8FF 0%, #E2D2FF 55%, #FFE0F0 100%)' }}
      >
        <motion.button
          type="button"
          aria-label={d.petKumo}
          onClick={actions[1].onClick}
          animate={
            shownMood === 'sleepy'
              ? { y: [0, 3, 0], rotate: [-2, 2, -2] }
              : shownMood === 'play'
                ? { y: [0, -26, 0], rotate: [0, 12, 0] }
                : { y: [0, -8, 0] }
          }
          transition={{ duration: shownMood === 'play' ? 0.5 : 2.4, repeat: shownMood === 'play' ? 0 : Infinity }}
        >
          <KumoFace mood={shownMood} />
        </motion.button>
        <AnimatePresence>
          {bursts.map((b) => (
            <motion.span
              key={b.id}
              className="pointer-events-none absolute bottom-1/2 text-2xl"
              style={{ left: `${b.x}%` }}
              initial={{ y: 0, opacity: 1, scale: 0.6 }}
              animate={{ y: -90, opacity: 0, scale: 1.2 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.1 }}
            >
              {b.emoji}
            </motion.span>
          ))}
        </AnimatePresence>
      </div>
      <p className="text-center text-sm font-medium text-[#52527A]">{status}</p>
      <div className="grid gap-2.5 sm:grid-cols-3">
        <Meter label={d.full} value={hunger} color="#FFD15C" />
        <Meter label={d.happy} value={joy} color="#FF8FC2" />
        <Meter label={d.energy} value={energy} color="#9C86FF" />
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {actions.map((a) => (
          <button
            key={a.label}
            type="button"
            onClick={a.onClick}
            className="rounded-full py-2 text-sm font-semibold text-[#1B1B3A] transition-transform hover:-translate-y-0.5 active:scale-95"
            style={{ background: a.bg }}
          >
            {a.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Piano                                                               */
/* ------------------------------------------------------------------ */

const KEYS = [
  { note: 'C', freq: 261.63, key: 'a', color: '#FF9EC7' },
  { note: 'D', freq: 293.66, key: 's', color: '#FFB38A' },
  { note: 'E', freq: 329.63, key: 'd', color: '#FFE58A' },
  { note: 'F', freq: 349.23, key: 'f', color: '#8EE3B5' },
  { note: 'G', freq: 392.0, key: 'g', color: '#7CC8FF' },
  { note: 'A', freq: 440.0, key: 'h', color: '#8FA6FF' },
  { note: 'B', freq: 493.88, key: 'j', color: '#C7A6FF' },
  { note: 'C', freq: 523.25, key: 'k', color: '#FF9EC7' },
];

const SONG = [0, 0, 4, 4, 5, 5, 4, -1, 3, 3, 2, 2, 1, 1, 0];

export function PianoApp() {
  const d = useDesktopT();
  const [active, setActive] = useState<number | null>(null);
  const [notes, setNotes] = useState<{ id: number; i: number }[]>([]);
  const [wave, setWave] = useState<OscillatorType>('triangle');
  const timers = useRef<number[]>([]);

  const play = useCallback(
    (i: number) => {
      tone(KEYS[i].freq, { dur: 0.9, type: wave, vol: 0.2 });
      setActive(i);
      window.setTimeout(() => setActive((a) => (a === i ? null : a)), 160);
      const id = Date.now() + Math.random();
      setNotes((n) => [...n.slice(-14), { id, i }]);
      window.setTimeout(() => setNotes((n) => n.filter((x) => x.id !== id)), 1400);
    },
    [wave],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const i = KEYS.findIndex((k) => k.key === e.key.toLowerCase());
      if (i >= 0) play(i);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [play]);

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  const playSong = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = SONG.map((i, step) => window.setTimeout(() => i >= 0 && play(i), step * 380));
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="relative h-24 overflow-hidden rounded-2xl bg-gradient-to-r from-[#EEF0FF] to-[#FFE8F4]">
        <AnimatePresence>
          {notes.map((n) => (
            <motion.span
              key={n.id}
              className="absolute bottom-2 text-2xl"
              style={{ left: `${6 + n.i * 12}%`, color: KEYS[n.i].color }}
              initial={{ y: 0, opacity: 1 }}
              animate={{ y: -70, opacity: 0, rotate: 20 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.3 }}
            >
              ♪
            </motion.span>
          ))}
        </AnimatePresence>
        {notes.length === 0 && (
          <p className="absolute inset-0 flex items-center justify-center text-sm text-[#7A7AA0]">
            {d.pianoHint}
          </p>
        )}
      </div>
      <div className="flex gap-1.5">
        {KEYS.map((k, i) => (
          <motion.button
            key={i}
            type="button"
            onPointerDown={() => play(i)}
            animate={{ y: active === i ? 6 : 0 }}
            className="flex h-40 flex-1 flex-col items-center justify-end rounded-b-2xl rounded-t-md border-2 border-white pb-3 text-sm font-bold text-[#1B1B3A] shadow-[0_8px_0_rgba(27,27,58,0.12)]"
            style={{ background: k.color }}
          >
            <span>{k.note}</span>
            <span className="mt-1 rounded bg-white/70 px-1.5 text-[10px] uppercase text-[#52527A]">{k.key}</span>
          </motion.button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={playSong}
          className="rounded-full bg-[#1B1B3A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2E2E5A]"
        >
          {d.playSong}
        </button>
        <span className="ml-auto text-xs text-[#7A7AA0]">{d.sound}</span>
        {(
          [
            'triangle',
            'sine',
            'square',
          ] as OscillatorType[]
        ).map((w) => (
          <button
            key={w}
            type="button"
            onClick={() => setWave(w)}
            className={`rounded-full px-3 py-1.5 text-xs font-semibold ${wave === w ? 'bg-[#C7A6FF] text-white' : 'bg-white text-[#52527A]'}`}
          >
            {d.waves[w]}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Bubble Pop                                                          */
/* ------------------------------------------------------------------ */

const BUBBLE_COUNT = 24;
const fresh = () => Array.from({ length: BUBBLE_COUNT }, () => false);

export function BubblePopApp() {
  const d = useDesktopT();
  const [popped, setPopped] = useState<boolean[]>(fresh);
  const [round, setRound] = useState(1);
  const left = popped.filter((p) => !p).length;

  const pop = (i: number) => {
    if (popped[i]) return;
    tone(500 + Math.random() * 500, { dur: 0.12, type: 'sine', vol: 0.16 });
    setPopped((p) => p.map((v, j) => (j === i ? true : v)));
  };

  useEffect(() => {
    if (left === 0) {
      [523, 659, 784, 1046].forEach((f, i) => window.setTimeout(() => tone(f, { dur: 0.3, type: 'triangle', vol: 0.12 }), i * 110));
    }
  }, [left]);

  const reset = () => {
    setPopped(fresh());
    setRound((r) => r + 1);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between text-sm font-semibold text-[#52527A]">
        <span>{d.round(round)}</span>
        <span>{left === 0 ? d.allPopped : d.bubblesLeft(left)}</span>
        <button
          type="button"
          onClick={reset}
          className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-xs hover:bg-[#EEEAFF]"
        >
          <RotateCcw className="h-3.5 w-3.5" /> {d.reset}
        </button>
      </div>
      <div className="grid grid-cols-6 gap-2.5 rounded-2xl bg-gradient-to-br from-[#DDF6FF] via-[#EEE6FF] to-[#FFE6F4] p-4">
        {popped.map((isPopped, i) => (
          <button
            key={`${round}-${i}`}
            type="button"
            aria-label={isPopped ? d.popped : d.popBubble}
            onPointerDown={() => pop(i)}
            className="relative aspect-square"
          >
            <AnimatePresence>
              {!isPopped && (
                <motion.span
                  className="absolute inset-0 rounded-full border-2 border-white/90"
                  style={{
                    background: `radial-gradient(circle at 30% 30%, #FFFFFF 0%, ${PASTELS[i % 7]}88 45%, ${PASTELS[(i + 3) % 7]}AA 100%)`,
                    boxShadow: 'inset -4px -6px 10px rgba(255,255,255,0.5), 0 6px 12px -6px rgba(91,91,160,0.4)',
                  }}
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  exit={{ scale: 1.5, opacity: 0, transition: { duration: 0.18 } }}
                  whileHover={{ scale: 1.08 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 15, delay: (i % 6) * 0.02 }}
                />
              )}
            </AnimatePresence>
          </button>
        ))}
      </div>
    </div>
  );
}
