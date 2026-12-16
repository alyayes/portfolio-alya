export type DesktopWindowId = 'welcome' | 'work' | 'about' | 'resume' | 'contact' | 'trash';

export type WallpaperTheme = 'sky' | 'peach' | 'lavender' | 'mint';

export type ScreenHitTarget =
  | { type: 'app'; id: DesktopWindowId; scrollToId?: string }
  | { type: 'close' }
  | { type: 'mascot' }
  | { type: 'action'; id: DesktopWindowId }
  | null;

export interface DesktopOSRenderState {
  time: number;
  activeWindow: DesktopWindowId;
  wallpaperTheme: WallpaperTheme;
  brightnessLevel: number;
  hoveredTarget: ScreenHitTarget;
  mascotBounce: number; // 0..1 animation progress
  mascotHeartsSeed: number;
  mascotMoodIndex: number;
}

export const SCREEN_CANVAS_WIDTH = 1024;
export const SCREEN_CANVAS_HEIGHT = 736;

interface ThemePalette {
  top: string;
  mid: string;
  bottom: string;
  cloud: string;
  accent: string;
  softAccent: string;
}

const THEME_PALETTES: Record<WallpaperTheme, ThemePalette> = {
  sky: {
    top: '#4C89FF',
    mid: '#94B8FF',
    bottom: '#EADDFB',
    cloud: 'rgba(255, 255, 255, 0.72)',
    accent: '#3B7BF5',
    softAccent: '#E9EEFF',
  },
  peach: {
    top: '#FF8FC0',
    mid: '#FFC2DC',
    bottom: '#FFF2DA',
    cloud: 'rgba(255, 252, 248, 0.74)',
    accent: '#D94F8A',
    softAccent: '#FFEAF3',
  },
  lavender: {
    top: '#849BFF',
    mid: '#C4A8FF',
    bottom: '#F6F4FF',
    cloud: 'rgba(255, 255, 255, 0.72)',
    accent: '#6D4CD9',
    softAccent: '#F1EAFF',
  },
  mint: {
    top: '#4DC49B',
    mid: '#8EE3B5',
    bottom: '#EFFDF6',
    cloud: 'rgba(255, 255, 255, 0.72)',
    accent: '#1D8458',
    softAccent: '#E6FAEE',
  },
};

const MASCOT_QUOTES = [
  'Purrfect day to build!',
  'Double-click to enter ♡',
  'Powered by matcha & pixels',
  'Click the side knobs too ♡',
];

const WINDOW_COPY: Record<
  DesktopWindowId,
  { title: string; heading: string; body: string; pill: string; actionLabel?: string }
> = {
  welcome: {
    title: 'mochi.world',
    heading: 'Mochi World ✦',
    body: 'Double-click layar untuk masuk & bermain',
    pill: 'Alya OS 99',
    actionLabel: 'Pet Kumo ♡',
  },
  work: {
    title: 'doodle.app',
    heading: 'Doodle Pad 🖍',
    body: 'Coret-coret bebas pakai kuas pastel.',
    pill: 'Doodle',
    actionLabel: 'Open ↓',
  },
  about: {
    title: 'kumo_pet.app',
    heading: 'Kumo Pet ♡',
    body: 'Kasih makan, elus, dan ajak Kumo main.',
    pill: 'Kumo',
    actionLabel: 'Open ↓',
  },
  resume: {
    title: 'resume.pdf',
    heading: 'Curriculum Vitae',
    body: '5+ years shipping accessible frontend systems & resilient web APIs.',
    pill: 'Resume',
    actionLabel: 'Open ↓',
  },
  contact: {
    title: 'piano.app',
    heading: 'Pastel Piano 🎹',
    body: 'Tekan tutsnya dan bikin lagu kecilmu.',
    pill: 'Piano',
    actionLabel: 'Open ↓',
  },
  trash: {
    title: 'bubble_pop.app',
    heading: 'Bubble Pop 🫧',
    body: 'Pecahkan semua gelembungnya!',
    pill: 'Pop',
  },
};

const DOCK_ITEMS: {
  id: DesktopWindowId;
  label: string;
  bg: string;
  scrollToId?: string;
}[] = [
  // toy apps (ids kept for the hit-testing layout)
  { id: 'about', label: 'Mochi', bg: '#FFC9DC' },
  { id: 'work', label: 'Paint', bg: '#FFF1C9' },
  { id: 'contact', label: 'Music', bg: '#CBE7FF' },
  { id: 'trash', label: 'Secrets', bg: '#EADFFF' },
];

// Layout geometry in 1024x736 canvas pixels
const LAYOUT = {
  barH: 56,
  dockX: 28,
  dockW: 132,
  dockTop: 112,
  dockGap: 34,
  dockItemH: 114,
  winX: 186,
  winY: 84,
  winW: 806,
  winH: 622,
  winHeaderH: 54,
  closeBtn: { x: 940, y: 92, w: 38, h: 38 },
  stage: { x: 214, y: 158, w: 750, h: 312 },
  actionBtn: { x: 786, y: 634, w: 176, h: 48 },
};

export function hitTestDesktopScreen(
  u: number,
  v: number,
  _activeWindow: DesktopWindowId,
): ScreenHitTarget {
  const px = u * SCREEN_CANVAS_WIDTH;
  const py = (1 - v) * SCREEN_CANVAS_HEIGHT;

  // Dock items
  for (let i = 0; i < DOCK_ITEMS.length; i++) {
    const ix = LAYOUT.dockX;
    const iy = LAYOUT.dockTop + i * (LAYOUT.dockItemH + LAYOUT.dockGap);
    if (px >= ix && px <= ix + LAYOUT.dockW && py >= iy && py <= iy + LAYOUT.dockItemH) {
      const item = DOCK_ITEMS[i];
      return { type: 'app', id: item.id, scrollToId: item.scrollToId };
    }
  }

  // Close/reset button
  const cb = LAYOUT.closeBtn;
  if (px >= cb.x && px <= cb.x + cb.w && py >= cb.y && py <= cb.y + cb.h) {
    return { type: 'close' };
  }

  // Action pill button
  if (_activeWindow !== 'trash') {
    const ab = LAYOUT.actionBtn;
    if (px >= ab.x && px <= ab.x + ab.w && py >= ab.y && py <= ab.y + ab.h) {
      return { type: 'action', id: _activeWindow };
    }
  }

  // Animated stage / mascot area
  const st = LAYOUT.stage;
  if (px >= st.x && px <= st.x + st.w && py >= st.y && py <= st.y + st.h) {
    return { type: 'mascot' };
  }

  return null;
}

function isTargetSame(a: ScreenHitTarget, b: ScreenHitTarget): boolean {
  if (!a || !b) return false;
  if (a.type !== b.type) return false;
  if (a.type === 'app' && b.type === 'app') return a.id === b.id;
  if (a.type === 'action' && b.type === 'action') return a.id === b.id;
  return true;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  rotation = 0,
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rotation);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / 4 - Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawPuffyCloud(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  fill: string,
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(-42, 10, 26, 0, Math.PI * 2);
  ctx.arc(-10, -8, 34, 0, Math.PI * 2);
  ctx.arc(28, -2, 28, 0, Math.PI * 2);
  ctx.arc(54, 12, 22, 0, Math.PI * 2);
  ctx.roundRect(-52, 8, 118, 28, 14);
  ctx.fill();
  ctx.restore();
}

function drawHeart(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color: string) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, size * 0.35);
  ctx.bezierCurveTo(-size * 0.9, -size * 0.35, -size * 0.55, -size * 1.05, 0, -size * 0.45);
  ctx.bezierCurveTo(size * 0.55, -size * 1.05, size * 0.9, -size * 0.35, 0, size * 0.35);
  ctx.fill();
  ctx.restore();
}

function drawDockIconVector(
  ctx: CanvasRenderingContext2D,
  id: DesktopWindowId,
  cx: number,
  cy: number,
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = '#1B1B3A';
  ctx.fillStyle = '#1B1B3A';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (id === 'work') {
    // Pencil (paint)
    ctx.beginPath();
    ctx.moveTo(-12, 12);
    ctx.lineTo(-9, 3);
    ctx.lineTo(7, -13);
    ctx.lineTo(13, -7);
    ctx.lineTo(-3, 9);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(3, -9);
    ctx.lineTo(9, -3);
    ctx.stroke();
  } else if (id === 'about') {
    // Heart (Mochi)
    ctx.beginPath();
    ctx.moveTo(0, 12);
    ctx.bezierCurveTo(-16, 1, -14, -13, -6, -13);
    ctx.bezierCurveTo(-2, -13, 0, -9, 0, -7);
    ctx.bezierCurveTo(0, -9, 2, -13, 6, -13);
    ctx.bezierCurveTo(14, -13, 16, 1, 0, 12);
    ctx.stroke();
  } else if (id === 'contact' || id === 'resume') {
    // Music note
    ctx.beginPath();
    ctx.arc(-6, 9, 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-1, 9);
    ctx.lineTo(-1, -13);
    ctx.lineTo(11, -9);
    ctx.lineTo(11, -3);
    ctx.lineTo(-1, -7);
    ctx.stroke();
  } else {
    // Star (secrets)
    ctx.beginPath();
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 - Math.PI / 2;
      const r = k % 2 === 0 ? 13 : 5;
      if (k === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.stroke();
  }
  ctx.restore();
}

function drawAnimatedStage(
  ctx: CanvasRenderingContext2D,
  state: DesktopOSRenderState,
  palette: ThemePalette,
) {
  const { x, y, w, h } = LAYOUT.stage;
  const t = state.time;
  const isMascotHovered = state.hoveredTarget?.type === 'mascot';

  ctx.save();
  drawRoundedRect(ctx, x, y, w, h, 20);
  ctx.clip();

  // Stage dreamy sky backdrop
  const stageGrad = ctx.createLinearGradient(x, y, x + w, y + h);
  stageGrad.addColorStop(0, '#D9E8FF');
  stageGrad.addColorStop(0.55, '#EFE7FF');
  stageGrad.addColorStop(1, '#FFE8F3');
  ctx.fillStyle = stageGrad;
  ctx.fillRect(x, y, w, h);

  // Subtle pastel horizon glow / rainbow arc
  ctx.save();
  ctx.globalAlpha = 0.32;
  const arcColors = ['#FF9EC7', '#FFE58A', '#8EE3B5', '#8FA6FF'];
  arcColors.forEach((c, idx) => {
    ctx.strokeStyle = c;
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(x + w * 0.5, y + h + 45, 290 - idx * 16, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();
  });
  ctx.restore();

  // Animated twinkling sparkles in stage sky
  const stageStars = [
    { px: 0.12, py: 0.22, size: 12, phase: 0 },
    { px: 0.25, py: 0.65, size: 9, phase: 1.4 },
    { px: 0.78, py: 0.2, size: 14, phase: 2.2 },
    { px: 0.89, py: 0.56, size: 10, phase: 0.7 },
    { px: 0.62, py: 0.16, size: 8, phase: 3.1 },
  ];
  stageStars.forEach((s) => {
    const pulse = 0.75 + Math.sin(t * 2.6 + s.phase) * 0.35;
    ctx.fillStyle = `rgba(255, 255, 255, ${0.55 + Math.sin(t * 2.6 + s.phase) * 0.35})`;
    drawFourPointStar(
      ctx,
      x + w * s.px,
      y + h * s.py + Math.sin(t * 1.5 + s.phase) * 4,
      s.size * pulse,
      s.size * 0.34 * pulse,
      t * 0.4 + s.phase,
    );
  });

  // Drifting clouds inside the illustration window
  const drift1 = ((t * 22) % (w + 220)) - 110;
  const drift2 = ((t * 14 + 380) % (w + 220)) - 110;
  drawPuffyCloud(ctx, x + drift1, y + 66, 0.88, 'rgba(255,255,255,0.78)');
  drawPuffyCloud(ctx, x + w - drift2, y + 106, 0.68, 'rgba(255,255,255,0.64)');

  // Soft rolling pastel ground hill at bottom of stage
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.ellipse(x + w * 0.5, y + h + 58, w * 0.62, 118, 0, 0, Math.PI * 2);
  ctx.fill();

  // Decorative floating mini UI badges inside stage
  // Left lofi audio visualizer pill
  const vizX = x + 30;
  const vizY = y + h - 66;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  drawRoundedRect(ctx, vizX, vizY, 152, 42, 21);
  ctx.fill();
  ctx.strokeStyle = '#E4DBFF';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#FF9EC7';
  ctx.beginPath();
  ctx.arc(vizX + 22, vizY + 21, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 12px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('♪', vizX + 22, vizY + 22);

  const barColors = ['#8FA6FF', '#C7A6FF', '#FF9EC7', '#8EE3B5', '#FFE58A', '#8FA6FF'];
  for (let b = 0; b < 6; b++) {
    const bh = 8 + Math.abs(Math.sin(t * 4.4 + b * 0.85)) * 16;
    ctx.fillStyle = barColors[b];
    drawRoundedRect(ctx, vizX + 42 + b * 16, vizY + 21 - bh / 2, 9, bh, 4.5);
    ctx.fill();
  }

  // Right floating cozy badge (varies nicely by active tab)
  const rightPillX = x + w - 188;
  const rightPillY = y + h - 66;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  drawRoundedRect(ctx, rightPillX, rightPillY, 160, 42, 21);
  ctx.fill();
  ctx.strokeStyle = '#E4DBFF';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = palette.accent;
  ctx.font = '700 14px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const badgeText =
    state.activeWindow === 'work'
      ? '✦ Paint!'
      : state.activeWindow === 'about'
        ? '✦ Pet me!'
        : state.activeWindow === 'resume'
          ? '✦ 5+ Yrs Exp'
          : state.activeWindow === 'contact'
            ? '✦ Play!'
            : state.activeWindow === 'trash'
              ? '✦ 6 secrets'
              : '✦ Come in!';
  ctx.fillText(badgeText, rightPillX + 80, rightPillY + 22);

  // Centerpiece Animated Character / Scene!
  const bounceLift = Math.sin(state.mascotBounce * Math.PI) * 34;
  const bob = Math.sin(t * 2.8) * 7 + bounceLift;
  const squashX = 1 - Math.sin(state.mascotBounce * Math.PI * 2) * 0.08;
  const squashY = 1 + Math.sin(state.mascotBounce * Math.PI * 2) * 0.08;
  const mascotScale = (isMascotHovered ? 1.07 : 1) * 1.0;

  const cx = x + w * 0.5;
  const cy = y + h * 0.56 - bob;

  // Soft shadow on ground hill under mascot
  ctx.fillStyle = 'rgba(143, 166, 255, 0.25)';
  ctx.beginPath();
  ctx.ellipse(cx, y + h - 42, 68 - bob * 0.4, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  // Fluffy cloud cushion under mascot
  drawPuffyCloud(ctx, cx - 6, cy + 52, 1.08, '#FFFFFF');
  ctx.strokeStyle = '#DCE4FF';
  ctx.lineWidth = 3;

  // Kumo the pastel vinyl cloud-kitty mascot!
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(mascotScale * squashX, mascotScale * squashY);

  // Left & right cute cat-cloud ears
  const earWiggle = Math.sin(t * 3.5) * 0.06;
  ctx.save();
  ctx.translate(-34, -46);
  ctx.rotate(-0.22 + earWiggle);
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#7C93F5';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-18, 16);
  ctx.quadraticCurveTo(-4, -22, 16, 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FF9EC7';
  ctx.beginPath();
  ctx.moveTo(-9, 10);
  ctx.quadraticCurveTo(-2, -10, 8, 6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(34, -46);
  ctx.rotate(0.22 - earWiggle);
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#7C93F5';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(18, 16);
  ctx.quadraticCurveTo(4, -22, -16, 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FF9EC7';
  ctx.beginPath();
  ctx.moveTo(9, 10);
  ctx.quadraticCurveTo(2, -10, -8, 6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Chubby round body/head silhouette
  const bodyGrad = ctx.createLinearGradient(0, -56, 0, 50);
  bodyGrad.addColorStop(0, '#FFFFFF');
  bodyGrad.addColorStop(1, '#EEF2FF');
  ctx.fillStyle = bodyGrad;
  ctx.strokeStyle = '#7C93F5';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.ellipse(0, 0, 62, 52, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Cute pastel scarf / collar
  ctx.fillStyle = '#8EE3B5';
  drawRoundedRect(ctx, -38, 30, 76, 16, 8);
  ctx.fill();
  ctx.fillStyle = '#FFE58A';
  ctx.beginPath();
  ctx.arc(0, 42, 7, 0, Math.PI * 2);
  ctx.fill();

  // Waving little right paw
  const waveAngle = Math.sin(t * 5.2) * 0.35 + (isMascotHovered ? 0.3 : 0);
  ctx.save();
  ctx.translate(58, 10);
  ctx.rotate(-0.45 + waveAngle);
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#7C93F5';
  ctx.lineWidth = 4;
  drawRoundedRect(ctx, -8, -22, 18, 28, 9);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Left paw holding a tiny warm red/pink coffee mug or prop!
  ctx.save();
  ctx.translate(-56, 16);
  ctx.fillStyle = '#FF5A4E';
  drawRoundedRect(ctx, -14, -12, 24, 24, 6);
  ctx.fill();
  ctx.strokeStyle = '#FF5A4E';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(-15, 0, 6, Math.PI * 0.5, Math.PI * 1.5);
  ctx.stroke();
  // Animated rising steam curls above mug!
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 2.6;
  for (let s = 0; s < 2; s++) {
    const sy = -18 - ((t * 18 + s * 11) % 22);
    const sx = -4 + s * 8 + Math.sin(t * 4 + s) * 3;
    ctx.beginPath();
    ctx.arc(sx, sy, 3.5, 0, Math.PI);
    ctx.stroke();
  }
  ctx.restore();

  // Rosy cheeks
  ctx.fillStyle = isMascotHovered || state.mascotBounce > 0 ? 'rgba(255, 130, 180, 0.65)' : 'rgba(255, 158, 199, 0.45)';
  ctx.beginPath();
  ctx.ellipse(-30, 6, 10, 6, 0, 0, Math.PI * 2);
  ctx.ellipse(30, 6, 10, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Blinking cute eyes
  const blinkCycle = t % 3.4;
  const isBlinking = blinkCycle > 3.22 || state.mascotBounce > 0.15;
  ctx.strokeStyle = '#1B1B3A';
  ctx.fillStyle = '#1B1B3A';
  ctx.lineWidth = 3.8;
  ctx.lineCap = 'round';
  if (isBlinking) {
    // Happy curved closed/blinking eyes (^ ^)
    ctx.beginPath();
    ctx.arc(-20, -4, 7, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(20, -4, 7, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  } else {
    // Glossy big anime eyes
    ctx.beginPath();
    ctx.arc(-20, -6, 6.2, 0, Math.PI * 2);
    ctx.arc(20, -6, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-22, -8, 2.2, 0, Math.PI * 2);
    ctx.arc(18, -8, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Tiny kitty ":3" smile
  ctx.strokeStyle = '#1B1B3A';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(-4.5, 4, 4.5, 0.1, Math.PI - 0.1);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(4.5, 4, 4.5, 0.1, Math.PI - 0.1);
  ctx.stroke();

  ctx.restore();

  // Floating animated speech bubble above/beside Kumo
  const quote =
    state.activeWindow === 'welcome'
      ? MASCOT_QUOTES[state.mascotMoodIndex % MASCOT_QUOTES.length]
      : state.activeWindow === 'work'
        ? 'Gambar aku dong! ✨'
        : state.activeWindow === 'about'
          ? 'Aku lapar~ ♡'
          : state.activeWindow === 'resume'
            ? 'Ready for new adventures!'
            : state.activeWindow === 'contact'
              ? 'La la la ♪'
              : 'Pop! Pop! 🫧';

  const bubbleFloat = Math.sin(t * 2.2 + 0.8) * 4;
  const bx = cx + 110;
  const by = y + 36 + bubbleFloat;
  ctx.save();
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#DED5FA';
  ctx.lineWidth = 2.5;
  drawRoundedRect(ctx, bx, by, 218, 46, 20);
  ctx.fill();
  ctx.stroke();
  // Little tail
  ctx.beginPath();
  ctx.moveTo(bx + 12, by + 34);
  ctx.lineTo(bx - 6, by + 44);
  ctx.lineTo(bx + 26, by + 44);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#1B1B3A';
  ctx.font = '600 13.5px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(quote, bx + 109, by + 23);
  ctx.restore();

  // Tab-specific floating animated accents in top-left of stage
  if (state.activeWindow === 'contact') {
    // Winged envelope gliding across upper left
    const envY = y + 66 + Math.sin(t * 3.2) * 8;
    const envX = x + 104 + Math.cos(t * 1.4) * 18;
    ctx.save();
    ctx.translate(envX, envY);
    ctx.rotate(Math.sin(t * 2.2) * 0.08);
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#8FA6FF';
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, -26, -16, 52, 32, 7);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-24, -14);
    ctx.lineTo(0, 4);
    ctx.lineTo(24, -14);
    ctx.stroke();
    ctx.restore();
  } else if (state.activeWindow === 'work') {
    // Floating mini browser cards
    for (let c = 0; c < 2; c++) {
      const cardX = x + 64 + c * 42;
      const cardY = y + 54 + c * 22 + Math.sin(t * 2.5 + c) * 6;
      ctx.fillStyle = c === 0 ? '#FFE58A' : '#FFFFFF';
      ctx.strokeStyle = '#7C93F5';
      ctx.lineWidth = 2.5;
      drawRoundedRect(ctx, cardX, cardY, 74, 50, 10);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Heart & sparkle burst particles when user clicks Kumo!
  if (state.mascotBounce > 0.02) {
    const p = 1 - state.mascotBounce;
    for (let i = 0; i < 6; i++) {
      const angle = -Math.PI * 0.85 + (i / 5) * Math.PI * 0.7;
      const dist = 65 + p * 110;
      const px = cx + Math.cos(angle) * dist;
      const py = cy - 20 + Math.sin(angle) * dist - p * 35;
      const alpha = Math.max(0, state.mascotBounce);
      ctx.save();
      ctx.globalAlpha = alpha;
      if (i % 2 === 0) {
        drawHeart(ctx, px, py, 14, '#FF7AB8');
      } else {
        ctx.fillStyle = '#FFE58A';
        drawFourPointStar(ctx, px, py, 12, 4.5, p * 3);
      }
      ctx.restore();
    }
  }

  ctx.restore();

  // Stage outer soft border
  ctx.strokeStyle = '#E5DDFB';
  ctx.lineWidth = 2.5;
  drawRoundedRect(ctx, x, y, w, h, 20);
  ctx.stroke();
}

export function drawDesktopOSFrame(
  ctx: CanvasRenderingContext2D,
  state: DesktopOSRenderState,
) {
  const palette = THEME_PALETTES[state.wallpaperTheme];
  const t = state.time;

  ctx.clearRect(0, 0, SCREEN_CANVAS_WIDTH, SCREEN_CANVAS_HEIGHT);

  // Dark bezel corners + rounded screen viewport clip
  ctx.fillStyle = '#1E2758';
  ctx.fillRect(0, 0, SCREEN_CANVAS_WIDTH, SCREEN_CANVAS_HEIGHT);

  ctx.save();
  drawRoundedRect(ctx, 4, 4, SCREEN_CANVAS_WIDTH - 8, SCREEN_CANVAS_HEIGHT - 8, 24);
  ctx.clip();

  // Wallpaper sky gradient
  const bgGrad = ctx.createLinearGradient(0, 0, 0, SCREEN_CANVAS_HEIGHT);
  bgGrad.addColorStop(0, palette.top);
  bgGrad.addColorStop(0.56, palette.mid);
  bgGrad.addColorStop(1, palette.bottom);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, SCREEN_CANVAS_WIDTH, SCREEN_CANVAS_HEIGHT);

  // Brightness adjustment overlay
  if (state.brightnessLevel !== 1) {
    if (state.brightnessLevel > 1) {
      ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.18, (state.brightnessLevel - 1) * 1.4)})`;
    } else {
      ctx.fillStyle = `rgba(27, 27, 58, ${Math.min(0.2, (1 - state.brightnessLevel) * 1.2)})`;
    }
    ctx.fillRect(0, 0, SCREEN_CANVAS_WIDTH, SCREEN_CANVAS_HEIGHT);
  }

  // Animated background clouds & stars on wallpaper
  const bgCloudOffset = (t * 10) % 240;
  drawPuffyCloud(ctx, 130 + bgCloudOffset * 0.4, 650, 1.3, palette.cloud);
  drawPuffyCloud(ctx, 880 - bgCloudOffset * 0.35, 130, 1.15, palette.cloud);

  // Wallpaper stars
  [
    { x: 96, y: 120, r: 9, p: 0.4 },
    { x: 152, y: 690, r: 10, p: 1.8 },
    { x: 930, y: 696, r: 11, p: 2.7 },
  ].forEach((s) => {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    const scale = 0.8 + Math.sin(t * 2.4 + s.p) * 0.25;
    drawFourPointStar(ctx, s.x, s.y, s.r * scale, s.r * 0.35 * scale, t * 0.3 + s.p);
  });

  // Top Menu Bar
  ctx.fillStyle = 'rgba(255, 255, 255, 0.84)';
  ctx.fillRect(0, 0, SCREEN_CANVAS_WIDTH, LAYOUT.barH);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, LAYOUT.barH);
  ctx.lineTo(SCREEN_CANVAS_WIDTH, LAYOUT.barH);
  ctx.stroke();

  // Menu bar left
  ctx.fillStyle = palette.accent;
  ctx.beginPath();
  ctx.arc(34, 28, 8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#1B1B3A';
  ctx.font = '700 20px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('AlyaOS', 54, 29);

  ctx.fillStyle = '#52527A';
  ctx.font = '500 19px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Studio 99', 142, 29);

  // Menu bar right live clock
  const colonVisible = Math.floor(t * 1.5) % 2 === 0;
  ctx.fillStyle = '#52527A';
  ctx.font = '600 19px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(colonVisible ? '18:42' : '18 42', SCREEN_CANVAS_WIDTH - 30, 29);

  // Left Dock Icons
  DOCK_ITEMS.forEach((item, idx) => {
    const ix = LAYOUT.dockX;
    const iy = LAYOUT.dockTop + idx * (LAYOUT.dockItemH + LAYOUT.dockGap);
    const isActive = state.activeWindow === item.id;
    const isHovered = isTargetSame(state.hoveredTarget, {
      type: 'app',
      id: item.id,
      scrollToId: item.scrollToId,
    });

    if (isActive || isHovered) {
      ctx.fillStyle = isActive ? 'rgba(255, 255, 255, 0.5)' : 'rgba(255, 255, 255, 0.34)';
      drawRoundedRect(ctx, ix, iy, LAYOUT.dockW, LAYOUT.dockItemH, 20);
      ctx.fill();
      if (isActive) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
    }

    const iconLift = isHovered ? -4 : 0;
    const tileSize = 62;
    const tx = ix + (LAYOUT.dockW - tileSize) / 2;
    const ty = iy + 12 + iconLift;

    ctx.save();
    ctx.shadowColor = 'rgba(27, 27, 58, 0.14)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 4;
    ctx.fillStyle = item.bg;
    drawRoundedRect(ctx, tx, ty, tileSize, tileSize, 16);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.lineWidth = 2.5;
    drawRoundedRect(ctx, tx, ty, tileSize, tileSize, 16);
    ctx.stroke();

    drawDockIconVector(ctx, item.id, tx + tileSize / 2, ty + tileSize / 2);

    ctx.save();
    ctx.shadowColor = 'rgba(27, 27, 58, 0.45)';
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 1;
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(item.label, ix + LAYOUT.dockW / 2, iy + 92);
    ctx.restore();
  });

  // Main Open OS Window
  const win = WINDOW_COPY[state.activeWindow];
  ctx.save();
  ctx.shadowColor = 'rgba(27, 27, 58, 0.18)';
  ctx.shadowBlur = 30;
  ctx.shadowOffsetY = 12;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.97)';
  drawRoundedRect(ctx, LAYOUT.winX, LAYOUT.winY, LAYOUT.winW, LAYOUT.winH, 26);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 3;
  drawRoundedRect(ctx, LAYOUT.winX, LAYOUT.winY, LAYOUT.winW, LAYOUT.winH, 26);
  ctx.stroke();

  // Window Title Bar
  ctx.save();
  drawRoundedRect(ctx, LAYOUT.winX, LAYOUT.winY, LAYOUT.winW, LAYOUT.winH, 26);
  ctx.clip();
  ctx.fillStyle = '#F6F4FF';
  ctx.fillRect(LAYOUT.winX, LAYOUT.winY, LAYOUT.winW, LAYOUT.winHeaderH);
  ctx.strokeStyle = '#E5E0FA';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(LAYOUT.winX, LAYOUT.winY + LAYOUT.winHeaderH);
  ctx.lineTo(LAYOUT.winX + LAYOUT.winW, LAYOUT.winY + LAYOUT.winHeaderH);
  ctx.stroke();
  ctx.restore();

  // Traffic light dots
  ['#FF9EC7', '#FFE58A', '#8EE3B5'].forEach((dotColor, idx) => {
    ctx.fillStyle = dotColor;
    ctx.beginPath();
    ctx.arc(LAYOUT.winX + 30 + idx * 24, LAYOUT.winY + LAYOUT.winHeaderH / 2, 7.5, 0, Math.PI * 2);
    ctx.fill();
  });

  // Window Title
  ctx.fillStyle = '#52527A';
  ctx.font = '600 19px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(win.title, LAYOUT.winX + LAYOUT.winW / 2, LAYOUT.winY + LAYOUT.winHeaderH / 2 + 1);

  // Close / reset button
  const cb = LAYOUT.closeBtn;
  const isCloseHovered = state.hoveredTarget?.type === 'close';
  if (isCloseHovered) {
    ctx.fillStyle = '#E9E4FC';
    drawRoundedRect(ctx, cb.x, cb.y, cb.w, cb.h, 10);
    ctx.fill();
  }
  ctx.strokeStyle = isCloseHovered ? '#1B1B3A' : '#52527A';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cb.x + 12, cb.y + 12);
  ctx.lineTo(cb.x + cb.w - 12, cb.y + cb.h - 12);
  ctx.moveTo(cb.x + cb.w - 12, cb.y + 12);
  ctx.lineTo(cb.x + 12, cb.y + cb.h - 12);
  ctx.stroke();

  // Animated Illustration Stage inside the window!
  drawAnimatedStage(ctx, state, palette);

  // Copy section below the animated stage
  const copyX = LAYOUT.winX + 32;
  ctx.fillStyle = '#1B1B3A';
  ctx.font = '700 30px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(win.heading, copyX, 514);

  ctx.fillStyle = '#52527A';
  ctx.font = '500 20px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(win.body, copyX, 558);

  // Bottom tag & action pill row
  ctx.fillStyle = palette.softAccent;
  drawRoundedRect(ctx, copyX, 634, 152, 48, 24);
  ctx.fill();
  ctx.fillStyle = palette.accent;
  ctx.font = '700 19px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(win.pill, copyX + 76, 658);

  if (win.actionLabel) {
    const ab = LAYOUT.actionBtn;
    const isActionHovered = state.hoveredTarget?.type === 'action';
    ctx.fillStyle = isActionHovered ? '#2A63DB' : '#3B7BF5';
    drawRoundedRect(ctx, ab.x, ab.y, ab.w, ab.h, 24);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 19px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(win.actionLabel, ab.x + ab.w / 2, ab.y + ab.h / 2 + 1);
  }

  // Soft CRT subtle glass highlight sheen across top-left corner
  const glossGrad = ctx.createLinearGradient(0, 0, SCREEN_CANVAS_WIDTH * 0.65, SCREEN_CANVAS_HEIGHT * 0.55);
  glossGrad.addColorStop(0, 'rgba(255, 255, 255, 0.14)');
  glossGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.03)');
  glossGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = glossGrad;
  ctx.fillRect(0, 0, SCREEN_CANVAS_WIDTH, SCREEN_CANVAS_HEIGHT);

  ctx.restore();
}
