import { useEffect, useRef, useState } from 'react';

interface CustomCursorProps {
  forceHover?: boolean;
  reducedMotion?: boolean;
}

interface SparkleParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  rotation: number;
  vr: number;
  color: string;
}

const SPARKLE_COLORS = ['#FFFFFF', '#FFE58A', '#FF9EC7', '#8EE3B5', '#8FA6FF'];

export function CustomCursor({ forceHover = false, reducedMotion = false }: CustomCursorProps) {
  const cursorRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const targetRef = useRef({ x: -100, y: -100 });
  const posRef = useRef({ x: -100, y: -100 });
  const lastSpawnRef = useRef({ x: -100, y: -100, time: 0 });
  const [visible, setVisible] = useState(false);
  const [isClickable, setIsClickable] = useState(false);

  useEffect(() => {
    const isCoarse = window.matchMedia('(pointer: coarse)').matches;
    if (isCoarse) return;

    document.documentElement.classList.add('star-cursor-active');

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d') ?? null;
    const particles: SparkleParticle[] = [];
    let width = window.innerWidth;
    let height = window.innerHeight;

    const resize = () => {
      if (!canvas || !ctx) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const spawnSparkles = (x: number, y: number, count: number) => {
      if (reducedMotion) return;
      for (let i = 0; i < count; i++) {
        particles.push({
          x: x + (Math.random() - 0.5) * 10,
          y: y + (Math.random() - 0.5) * 10,
          vx: (Math.random() - 0.5) * 0.9,
          vy: -0.35 - Math.random() * 0.7,
          life: 0,
          maxLife: 24 + Math.random() * 16,
          size: 3 + Math.random() * 4.5,
          rotation: Math.random() * Math.PI,
          vr: (Math.random() - 0.5) * 0.08,
          color: SPARKLE_COLORS[Math.floor(Math.random() * SPARKLE_COLORS.length)],
        });
      }
      if (particles.length > 48) {
        particles.splice(0, particles.length - 48);
      }
    };

    const handleMove = (e: PointerEvent) => {
      const { clientX, clientY } = e;
      targetRef.current.x = clientX;
      targetRef.current.y = clientY;
      setVisible(true);

      const target = e.target as HTMLElement | null;
      if (target) {
        const clickable = Boolean(
          target.closest('a, button, input, textarea, [role="button"], [data-cursor-hover="true"]'),
        );
        setIsClickable(clickable);
      }

      const dx = clientX - lastSpawnRef.current.x;
      const dy = clientY - lastSpawnRef.current.y;
      const distSq = dx * dx + dy * dy;
      const now = performance.now();

      if (distSq > 36 && now - lastSpawnRef.current.time > 22) {
        lastSpawnRef.current = { x: clientX, y: clientY, time: now };
        spawnSparkles(clientX, clientY, distSq > 400 ? 2 : 1);
      }
    };

    const handleLeave = () => setVisible(false);

    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', handleMove, { passive: true });
    document.addEventListener('mouseleave', handleLeave);

    const drawFourPointStar = (
      c: CanvasRenderingContext2D,
      cx: number,
      cy: number,
      r: number,
      rot: number,
      alpha: number,
      color: string,
    ) => {
      c.save();
      c.translate(cx, cy);
      c.rotate(rot);
      c.globalAlpha = alpha;
      c.fillStyle = color;
      c.shadowColor = 'rgba(59, 123, 245, 0.35)';
      c.shadowBlur = 4;
      c.beginPath();
      const inner = r * 0.28;
      for (let i = 0; i < 8; i++) {
        const rad = i % 2 === 0 ? r : inner;
        const angle = (i * Math.PI) / 4;
        const px = Math.cos(angle) * rad;
        const py = Math.sin(angle) * rad;
        if (i === 0) c.moveTo(px, py);
        else c.lineTo(px, py);
      }
      c.closePath();
      c.fill();
      c.restore();
    };

    let rafId = 0;
    const loop = () => {
      posRef.current.x += (targetRef.current.x - posRef.current.x) * 0.55;
      posRef.current.y += (targetRef.current.y - posRef.current.y) * 0.55;
      if (cursorRef.current) {
        cursorRef.current.style.transform = `translate3d(${posRef.current.x}px, ${posRef.current.y}px, 0)`;
      }

      if (ctx) {
        ctx.clearRect(0, 0, width, height);
        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          p.x += p.vx;
          p.y += p.vy;
          p.rotation += p.vr;
          p.life += 1;
          const progress = p.life / p.maxLife;
          if (progress >= 1) {
            particles.splice(i, 1);
            continue;
          }
          const alpha = (1 - progress) * 0.92;
          const size = p.size * (1 - progress * 0.45);
          drawFourPointStar(ctx, p.x, p.y, size, p.rotation, alpha, p.color);
        }
      }

      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      document.documentElement.classList.remove('star-cursor-active');
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', handleMove);
      document.removeEventListener('mouseleave', handleLeave);
    };
  }, [reducedMotion]);

  const enlarged = isClickable || forceHover;

  return (
    <>
      {!reducedMotion && (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="custom-cursor-ring fixed inset-0 z-[99] w-full h-full pointer-events-none"
        />
      )}
      <div
        ref={cursorRef}
        aria-hidden="true"
        className="custom-cursor-ring fixed top-0 left-0 z-[100] pointer-events-none"
        style={{
          opacity: visible ? 1 : 0,
          transition: 'opacity 160ms ease',
        }}
      >
        <svg
          viewBox="0 0 32 32"
          className="transition-transform duration-150 ease-out"
          style={{
            width: 24,
            height: 24,
            transform: `translate(-50%, -50%) scale(${enlarged ? 1.42 : 1}) rotate(${
              enlarged ? 22 : 0
            }deg)`,
            filter: 'drop-shadow(0 3px 8px rgba(59, 123, 245, 0.42))',
          }}
        >
          <path
            d="M16 1.5 L19.8 12.2 L30.5 16 L19.8 19.8 L16 30.5 L12.2 19.8 L1.5 16 L12.2 12.2 Z"
            fill={enlarged ? '#FFE58A' : '#FFFFFF'}
            stroke="#5C85F6"
            strokeWidth="1.35"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    </>
  );
}
