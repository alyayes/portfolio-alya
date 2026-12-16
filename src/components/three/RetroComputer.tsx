import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import {
  drawDesktopOSFrame,
  hitTestDesktopScreen,
  SCREEN_CANVAS_HEIGHT,
  SCREEN_CANVAS_WIDTH,
  type DesktopWindowId,
  type ScreenHitTarget,
  type WallpaperTheme,
} from './DesktopOS';
import { playHoverChime, playSoftPop, playSparkleChime } from '../../utils/sound';

interface RetroComputerProps {
  interactiveMode: boolean;
  reducedMotion: boolean;
  soundEnabled: boolean;
  activeWindow: DesktopWindowId;
  onSelectApp: (id: DesktopWindowId, scrollToId?: string) => void;
  onHoverChange?: (hovering: boolean) => void;
  /** camera is zoomed into the screen: app icons become clickable */
  zoomed?: boolean;
  onRequestZoom?: () => void;
  screenRef?: React.Ref<THREE.Mesh>;
}

const WALLPAPER_ORDER: WallpaperTheme[] = ['sky', 'peach', 'lavender', 'mint'];
const BRIGHTNESS_LEVELS = [1, 1.1, 0.88, 1.04];

export function RetroComputer({
  interactiveMode,
  reducedMotion,
  soundEnabled,
  activeWindow,
  onSelectApp,
  onHoverChange,
  zoomed = false,
  onRequestZoom,
  screenRef,
}: RetroComputerProps) {
  const groupRef = useRef<THREE.Group>(null);
  const pinkKnobRef = useRef<THREE.Mesh>(null);
  const yellowKnobRef = useRef<THREE.Mesh>(null);
  const floppyRef = useRef<THREE.Group>(null);
  const keysGroupRef = useRef<THREE.Group>(null);

  const [hovered, setHovered] = useState(false);
  const [knobTurns, setKnobTurns] = useState({ pink: 0, yellow: 0 });
  const [themeIndex, setThemeIndex] = useState(0);
  const [brightnessIndex, setBrightnessIndex] = useState(0);
  const [floppyEjected, setFloppyEjected] = useState(false);
  const shellBounceRef = useRef(0);
  const keyPressRef = useRef(0);

  // Live animated Canvas2D screen state
  const hoveredTargetRef = useRef<ScreenHitTarget>(null);
  const mascotBounceRef = useRef(0);
  const mascotMoodRef = useRef(0);
  const lastDrawTimeRef = useRef(-1);
  const forceRedrawRef = useRef(true);
  const pointerDownPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const { screenCanvas, screenTexture } = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = SCREEN_CANVAS_WIDTH;
    canvas.height = SCREEN_CANVAS_HEIGHT;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
    return { screenCanvas: canvas, screenTexture: tex };
  }, []);

  useEffect(() => {
    return () => {
      screenTexture.dispose();
    };
  }, [screenTexture]);

  useEffect(() => {
    forceRedrawRef.current = true;
  }, [activeWindow, themeIndex, brightnessIndex, reducedMotion]);

  const shellMaterialProps = {
    color: '#FFF1DE',
    roughness: 0.35,
    clearcoat: 0.6,
    clearcoatRoughness: 0.25,
    metalness: 0.02,
  };

  const bezelMaterialProps = {
    color: '#FFD3E2',
    roughness: 0.4,
    clearcoat: 0.45,
    metalness: 0.02,
  };

  const baseMaterialProps = {
    color: '#FFF8EE',
    roughness: 0.38,
    clearcoat: 0.5,
    metalness: 0.02,
  };

  const keyPositions = useMemo(() => {
    const keys: { x: number; z: number; width: number; color: string }[] = [];
    for (let row = 0; row < 3; row++) {
      const cols = row === 2 ? 7 : 9;
      for (let col = 0; col < cols; col++) {
        const isSpace = row === 2 && col === 3;
        const xOffset =
          row === 2
            ? col < 3
              ? -0.68 + col * 0.17
              : col === 3
                ? 0
                : 0.34 + (col - 4) * 0.17
            : -0.68 + col * 0.17;

        const color =
          row === 0 && col === 0
            ? '#FF9EC7'
            : row === 1 && col === 8
              ? '#8EE3B5'
              : row === 2 && isSpace
                ? '#FFE58A'
                : '#FFFFFF';

        keys.push({
          x: xOffset,
          z: -0.13 + row * 0.13,
          width: isSpace ? 0.56 : 0.135,
          color,
        });
      }
    }
    return keys;
  }, []);

  useFrame((state, delta) => {
    // Squish + bounce on computer group
    if (groupRef.current) {
      if (shellBounceRef.current > 0) {
        shellBounceRef.current = Math.max(0, shellBounceRef.current - delta * 3.5);
      }
      const bounce = Math.sin(shellBounceRef.current * Math.PI) * 0.045;
      const targetScale = (interactiveMode && hovered && !zoomed ? 1.03 : 1) + bounce;
      const next = THREE.MathUtils.damp(groupRef.current.scale.x, targetScale, 12, delta);
      groupRef.current.scale.set(next, next - bounce * 0.6, next);
    }

    // Side knob rotations
    if (pinkKnobRef.current) {
      pinkKnobRef.current.rotation.x = THREE.MathUtils.damp(
        pinkKnobRef.current.rotation.x,
        knobTurns.pink,
        10,
        delta,
      );
    }
    if (yellowKnobRef.current) {
      yellowKnobRef.current.rotation.x = THREE.MathUtils.damp(
        yellowKnobRef.current.rotation.x,
        knobTurns.yellow,
        10,
        delta,
      );
    }

    // Floppy disk eject slide
    if (floppyRef.current) {
      const targetZ = floppyEjected ? 0.14 : -0.02;
      floppyRef.current.position.z = THREE.MathUtils.damp(
        floppyRef.current.position.z,
        targetZ,
        11,
        delta,
      );
    }

    // Keyboard press ripple
    if (keysGroupRef.current) {
      if (keyPressRef.current > 0) {
        keyPressRef.current = Math.max(0, keyPressRef.current - delta * 4.5);
      }
      const pressY = 0.16 - Math.sin(keyPressRef.current * Math.PI) * 0.032;
      keysGroupRef.current.position.y = pressY;
    }

    // Mascot bounce timer inside screen
    if (mascotBounceRef.current > 0) {
      mascotBounceRef.current = Math.max(0, mascotBounceRef.current - delta * 1.9);
      forceRedrawRef.current = true;
    }

    // Redraw animated screen canvas (~30fps or immediately when interactive state changes)
    const elapsed = state.clock.elapsedTime;
    const frameInterval = reducedMotion ? Infinity : 1 / 30;
    if (forceRedrawRef.current || elapsed - lastDrawTimeRef.current >= frameInterval) {
      const ctx = screenCanvas.getContext('2d');
      if (ctx) {
        drawDesktopOSFrame(ctx, {
          time: reducedMotion ? 0 : elapsed,
          activeWindow,
          wallpaperTheme: WALLPAPER_ORDER[themeIndex],
          brightnessLevel: BRIGHTNESS_LEVELS[brightnessIndex],
          hoveredTarget: hoveredTargetRef.current,
          mascotBounce: mascotBounceRef.current,
          mascotHeartsSeed: mascotMoodRef.current,
          mascotMoodIndex: mascotMoodRef.current,
        });
        screenTexture.needsUpdate = true;
      }
      lastDrawTimeRef.current = elapsed;
      forceRedrawRef.current = false;
    }
  });

  return (
    <group
      ref={groupRef}
      position={[0, -0.92, 0]}
      onPointerOver={(e) => {
        if (!interactiveMode) return;
        e.stopPropagation();
        setHovered(true);
        onHoverChange?.(true);
      }}
      onPointerOut={() => {
        setHovered(false);
        onHoverChange?.(false);
      }}
    >
      {/* Keyboard / Base Deck sitting flush at y=0 */}
      <group position={[0, 0.13, 0.32]}>
        <RoundedBox args={[2.22, 0.26, 1.38]} radius={0.09} smoothness={4} castShadow receiveShadow>
          <meshPhysicalMaterial {...baseMaterialProps} />
        </RoundedBox>

        {/* Sculpted Keyboard Well */}
        <RoundedBox
          args={[1.82, 0.06, 0.58]}
          radius={0.025}
          smoothness={3}
          position={[0, 0.12, 0.32]}
          receiveShadow
          onClick={(e) => {
            if (!interactiveMode) return;
            e.stopPropagation();
            playSoftPop(soundEnabled, 1.35);
            keyPressRef.current = 1;
          }}
        >
          <meshPhysicalMaterial color="#D6ECFF" roughness={0.45} clearcoat={0.2} />
        </RoundedBox>

        {/* Individual Tactile Keys */}
        <group
          ref={keysGroupRef}
          position={[0, 0.16, 0.32]}
          onClick={(e) => {
            if (!interactiveMode) return;
            e.stopPropagation();
            playSoftPop(soundEnabled, 1.35);
            keyPressRef.current = 1;
          }}
        >
          {keyPositions.map((key, idx) => (
            <RoundedBox
              key={idx}
              args={[key.width, 0.055, 0.1]}
              radius={0.018}
              smoothness={2}
              position={[key.x, 0, key.z]}
              castShadow
            >
              <meshPhysicalMaterial color={key.color} roughness={0.35} clearcoat={0.5} />
            </RoundedBox>
          ))}
        </group>

        {/* Floppy Drive Slot & Interactive Floppy Disk + Eject Button */}
        <group position={[0.45, 0.01, 0.69]}>
          <RoundedBox args={[0.62, 0.055, 0.04]} radius={0.015} smoothness={2}>
            <meshPhysicalMaterial color="#2C3566" roughness={0.5} />
          </RoundedBox>
          <group ref={floppyRef} position={[0, 0, -0.02]}>
            <RoundedBox args={[0.52, 0.024, 0.32]} radius={0.008} smoothness={2}>
              <meshPhysicalMaterial color="#FFE58A" roughness={0.35} clearcoat={0.5} />
            </RoundedBox>
          </group>
          <RoundedBox
            args={[0.11, 0.04, 0.045]}
            radius={0.012}
            smoothness={2}
            position={[0.37, 0, 0.008]}
            onClick={(e) => {
              if (!interactiveMode) return;
              e.stopPropagation();
              playSoftPop(soundEnabled, floppyEjected ? 0.9 : 1.25);
              setFloppyEjected((prev) => !prev);
            }}
          >
            <meshPhysicalMaterial color="#FF9EC7" roughness={0.32} clearcoat={0.65} />
          </RoundedBox>
        </group>

        {/* Small Pink Label Sticker on front-left of base */}
        <RoundedBox
          args={[0.34, 0.085, 0.016]}
          radius={0.014}
          smoothness={2}
          position={[-0.72, 0.01, 0.692]}
          rotation={[0, 0, -0.04]}
          onClick={(e) => {
            if (!interactiveMode) return;
            e.stopPropagation();
            playSoftPop(soundEnabled, 1.15);
            shellBounceRef.current = 1;
          }}
        >
          <meshPhysicalMaterial color="#FF9EC7" roughness={0.38} clearcoat={0.4} />
        </RoundedBox>
      </group>

      {/* Monitor Neck / Swivel Collar */}
      <mesh position={[0, 0.31, -0.08]} castShadow receiveShadow>
        <cylinderGeometry args={[0.42, 0.5, 0.14, 32]} />
        <meshPhysicalMaterial color="#BFE2FF" roughness={0.38} clearcoat={0.5} />
      </mesh>

      {/* Main CRT Monitor Housing */}
      <group position={[0, 1.18, -0.08]}>
        {/* Outer Periwinkle Monitor Shell */}
        <RoundedBox
          args={[2.12, 1.66, 1.24]}
          radius={0.15}
          smoothness={5}
          castShadow
          receiveShadow
          onClick={(e) => {
            if (!interactiveMode) return;
            e.stopPropagation();
            playSoftPop(soundEnabled, 1.0);
            shellBounceRef.current = 1;
          }}
        >
          <meshPhysicalMaterial {...shellMaterialProps} />
        </RoundedBox>

        {/* Tapered Rear CRT Tube Bulge + Decorative Pastel Vents (visible when spun 360°) */}
        <RoundedBox
          args={[1.56, 1.2, 0.62]}
          radius={0.16}
          smoothness={4}
          position={[0, 0.02, -0.72]}
          castShadow
        >
          <meshPhysicalMaterial color="#FFE6CC" roughness={0.38} clearcoat={0.55} />
        </RoundedBox>
        {[-0.22, 0, 0.22].map((yPos, idx) => (
          <RoundedBox
            key={idx}
            args={[0.88, 0.055, 0.06]}
            radius={0.02}
            smoothness={2}
            position={[0, yPos, -1.03]}
          >
            <meshPhysicalMaterial color="#FFB8D2" roughness={0.35} clearcoat={0.4} />
          </RoundedBox>
        ))}

        {/* Front Recessed Screen Frame / Bezel */}
        <RoundedBox
          args={[1.76, 1.32, 0.12]}
          radius={0.09}
          smoothness={4}
          position={[0, 0.02, 0.59]}
          receiveShadow
        >
          <meshPhysicalMaterial {...bezelMaterialProps} />
        </RoundedBox>

        {/* Dark Navy CRT Screen Backing Rim */}
        <RoundedBox
          args={[1.54, 1.12, 0.04]}
          radius={0.05}
          smoothness={3}
          position={[0, 0.02, 0.64]}
        >
          <meshPhysicalMaterial color="#3B3463" roughness={0.22} clearcoat={0.9} />
        </RoundedBox>

        {/* Pixel-Aligned Live Animated 3D CRT Display Surface */}
        <mesh
          ref={screenRef}
          position={[0, 0.02, 0.663]}
          onDoubleClick={(e) => {
            e.stopPropagation();
            if (!zoomed) {
              playSparkleChime(soundEnabled);
              onRequestZoom?.();
            }
          }}
          onPointerDown={(e) => {
            pointerDownPosRef.current = { x: e.clientX, y: e.clientY };
          }}
          onPointerMove={(e) => {
            if (!interactiveMode || !e.uv) return;
            e.stopPropagation();
            const hit = hitTestDesktopScreen(e.uv.x, e.uv.y, activeWindow);
            const prev = hoveredTargetRef.current;
            const changed =
              (prev === null) !== (hit === null) ||
              (prev && hit && (prev.type !== hit.type || ('id' in prev && 'id' in hit && prev.id !== hit.id)));
            if (changed) {
              hoveredTargetRef.current = hit;
              forceRedrawRef.current = true;
              if (hit) {
                const pitchStep =
                  hit.type === 'app'
                    ? hit.id === 'work'
                      ? 0
                      : hit.id === 'about'
                        ? 1
                        : hit.id === 'contact'
                          ? 2
                          : 3
                    : hit.type === 'mascot'
                      ? 4
                      : 5;
                playHoverChime(soundEnabled, pitchStep);
              }
            }
            onHoverChange?.(true);
          }}
          onPointerOut={() => {
            if (hoveredTargetRef.current !== null) {
              hoveredTargetRef.current = null;
              forceRedrawRef.current = true;
            }
            onHoverChange?.(false);
          }}
          onClick={(e) => {
            if (!e.uv) return;
            const dragDist = Math.hypot(
              e.clientX - pointerDownPosRef.current.x,
              e.clientY - pointerDownPosRef.current.y,
            );
            if (dragDist > 6) return;

            // touch screens: a single tap enters (double-tap is awkward on phones)
            if (!zoomed && (e.nativeEvent as PointerEvent).pointerType === 'touch') {
              e.stopPropagation();
              playSparkleChime(soundEnabled);
              onRequestZoom?.();
              return;
            }

            e.stopPropagation();
            const hit = hitTestDesktopScreen(e.uv.x, e.uv.y, activeWindow);
            if (!hit) return;
            // before zooming in, only the mascot reacts; apps open once inside the screen
            if (!zoomed && hit.type !== 'mascot') return;

            if (hit.type === 'app') {
              playSoftPop(soundEnabled, 1.12);
              onSelectApp(hit.id, hit.scrollToId);
            } else if (hit.type === 'close') {
              playSoftPop(soundEnabled, 0.95);
              onSelectApp('welcome');
            } else if (hit.type === 'action') {
              if (activeWindow === 'welcome') {
                playSparkleChime(soundEnabled);
                mascotBounceRef.current = 1;
                mascotMoodRef.current += 1;
                forceRedrawRef.current = true;
              } else {
                playSoftPop(soundEnabled, 1.15);
                onSelectApp(hit.id, hit.id);
              }
            } else if (hit.type === 'mascot') {
              playSparkleChime(soundEnabled);
              mascotBounceRef.current = 1;
              mascotMoodRef.current += 1;
              forceRedrawRef.current = true;
            }
          }}
        >
          <planeGeometry args={[1.48, 1.064]} />
          <meshPhysicalMaterial
            map={screenTexture}
            emissiveMap={screenTexture}
            emissive="#FFFFFF"
            emissiveIntensity={0.68 * BRIGHTNESS_LEVELS[brightnessIndex]}
            color="#8893B5"
            roughness={0.18}
            clearcoat={0.85}
            clearcoatRoughness={0.14}
            metalness={0}
          />
        </mesh>

        {/* Two Round Tactile Knobs on the Right Side (Pink = Wallpaper Theme, Yellow = Brightness) */}
        <group position={[1.09, -0.18, 0.22]}>
          <mesh
            ref={pinkKnobRef}
            position={[0, 0.2, 0]}
            rotation={[0, 0, Math.PI / 2]}
            castShadow
            onClick={(e) => {
              if (!interactiveMode) return;
              e.stopPropagation();
              playSoftPop(soundEnabled, 1.25);
              setKnobTurns((prev) => ({ ...prev, pink: prev.pink + Math.PI / 2 }));
              setThemeIndex((prev) => (prev + 1) % WALLPAPER_ORDER.length);
            }}
          >
            <cylinderGeometry args={[0.14, 0.15, 0.12, 28]} />
            <meshPhysicalMaterial color="#FF9EC7" roughness={0.32} clearcoat={0.65} />
          </mesh>
          <mesh
            ref={yellowKnobRef}
            position={[0, -0.16, 0]}
            rotation={[0, 0, Math.PI / 2]}
            castShadow
            onClick={(e) => {
              if (!interactiveMode) return;
              e.stopPropagation();
              playSoftPop(soundEnabled, 0.95);
              setKnobTurns((prev) => ({ ...prev, yellow: prev.yellow + Math.PI / 2 }));
              setBrightnessIndex((prev) => (prev + 1) % BRIGHTNESS_LEVELS.length);
            }}
          >
            <cylinderGeometry args={[0.14, 0.15, 0.12, 28]} />
            <meshPhysicalMaterial color="#9FD4FF" roughness={0.32} clearcoat={0.65} />
          </mesh>
        </group>

        {/* Rainbow speaker dots on the bezel chin */}
        {['#FF9EC7', '#FFD98A', '#9FD4FF', '#A8E6C4'].map((c, idx) => (
          <mesh key={c} position={[-0.72 + idx * 0.09, -0.58, 0.655]}>
            <sphereGeometry args={[0.026, 16, 16]} />
            <meshPhysicalMaterial color={c} roughness={0.3} clearcoat={0.8} />
          </mesh>
        ))}

        {/* Cute indicator LED jewel bottom right of bezel */}
        <mesh position={[0.72, -0.58, 0.64]}>
          <sphereGeometry args={[0.028, 16, 16]} />
          <meshStandardMaterial color="#8EE3B5" emissive="#8EE3B5" emissiveIntensity={0.9} />
        </mesh>
      </group>
    </group>
  );
}
