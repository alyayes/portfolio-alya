import { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Float, Html, RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { useContent } from '../../context/preferences';
import { playSoftPop, playSparkleChime } from '../../utils/sound';

interface DioramaProps {
  interactiveMode: boolean;
  reducedMotion: boolean;
  soundEnabled: boolean;
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
  onHoverChange?: (hovering: boolean) => void;
}

function createStarShape(outerRadius = 0.28, innerRadius = 0.095): THREE.Shape {
  const shape = new THREE.Shape();
  const points = 4;
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerRadius : innerRadius;
    const angle = (i * Math.PI) / points - Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

function createStickyTexture(bgColor: string, lineColor: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, 256, 256);

  // Soft sticky header strip
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.fillRect(0, 0, 256, 40);

  // Subtle doodle lines
  ctx.strokeStyle = lineColor;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  [88, 128, 168].forEach((y, idx) => {
    ctx.beginPath();
    ctx.moveTo(36, y);
    ctx.lineTo(idx === 2 ? 155 : 210, y);
    ctx.stroke();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

interface FloatingStarProps {
  position: [number, number, number];
  color: string;
  scale?: number;
  interactiveMode: boolean;
  reducedMotion: boolean;
  soundEnabled: boolean;
  onHoverChange?: (hovering: boolean) => void;
}

function FloatingStar({
  position,
  color,
  scale = 1,
  interactiveMode,
  reducedMotion,
  soundEnabled,
  onHoverChange,
}: FloatingStarProps) {
  const starGroupRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);
  const [spinTarget, setSpinTarget] = useState(0);
  const [burstTime, setBurstTime] = useState(-10);

  const starGeometry = useMemo(() => {
    const shape = createStarShape(0.28, 0.095);
    const geom = new THREE.ExtrudeGeometry(shape, {
      depth: 0.08,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.035,
      bevelSegments: 4,
    });
    geom.center();
    return geom;
  }, []);

  const sparkleOffsets = useMemo(
    () =>
      Array.from({ length: 8 }, (_, idx) => {
        const angle = (idx / 8) * Math.PI * 2;
        return [Math.cos(angle), Math.sin(angle), (idx % 2 === 0 ? 1 : -1) * 0.35] as const;
      }),
    [],
  );

  const sparkleRefs = useRef<(THREE.Mesh | null)[]>([]);

  useFrame((state, delta) => {
    if (!starGroupRef.current) return;
    if (!reducedMotion) {
      starGroupRef.current.rotation.z += delta * 0.42;
    }
    starGroupRef.current.rotation.y = THREE.MathUtils.damp(
      starGroupRef.current.rotation.y,
      spinTarget,
      7,
      delta,
    );
    const targetS = scale * (interactiveMode && hovered ? 1.12 : 1);
    const nextS = THREE.MathUtils.damp(starGroupRef.current.scale.x, targetS, 10, delta);
    starGroupRef.current.scale.setScalar(nextS);

    // Burst animation
    const elapsedBurst = state.clock.elapsedTime - burstTime;
    const isBursting = elapsedBurst >= 0 && elapsedBurst < 0.85;
    sparkleRefs.current.forEach((mesh, idx) => {
      if (!mesh) return;
      if (isBursting) {
        mesh.visible = true;
        const t = elapsedBurst / 0.85;
        const dist = 0.25 + t * 0.65;
        const [ox, oy, oz] = sparkleOffsets[idx];
        mesh.position.set(ox * dist, oy * dist, oz * dist);
        const s = Math.sin(t * Math.PI) * 0.065;
        mesh.scale.setScalar(Math.max(0.001, s));
      } else {
        mesh.visible = false;
      }
    });
  });

  const starMesh = (
    <group position={position}>
      <group
        ref={starGroupRef}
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
        onClick={(e) => {
          if (!interactiveMode) return;
          e.stopPropagation();
          playSparkleChime(soundEnabled);
          setSpinTarget((prev) => prev + Math.PI * 4);
          setBurstTime(performance.now() / 1000);
          // Use clock via ref-free state sync: trigger burst in next frame
          setBurstTrigger(true);
        }}
      >
        <mesh geometry={starGeometry} castShadow>
          <meshPhysicalMaterial
            color={color}
            roughness={0.32}
            clearcoat={0.68}
            clearcoatRoughness={0.2}
          />
        </mesh>
      </group>

      {/* Tiny sparkle burst */}
      {sparkleOffsets.map((_, idx) => (
        <mesh
          key={idx}
          ref={(el) => {
            sparkleRefs.current[idx] = el;
          }}
          visible={false}
        >
          <octahedronGeometry args={[1, 0]} />
          <meshStandardMaterial
            color={idx % 2 === 0 ? '#FFE58A' : '#FFFFFF'}
            emissive="#FFFFFF"
            emissiveIntensity={0.6}
          />
        </mesh>
      ))}
    </group>
  );

  // Helper to sync burstTime accurately to R3F clock
  const [burstTrigger, setBurstTrigger] = useState(false);
  useFrame((state) => {
    if (burstTrigger) {
      setBurstTime(state.clock.elapsedTime);
      setBurstTrigger(false);
    }
  });

  if (reducedMotion) return starMesh;

  return (
    <Float speed={2.1} rotationIntensity={0.25} floatIntensity={0.35}>
      {starMesh}
    </Float>
  );
}

export function DioramaProps({
  interactiveMode,
  reducedMotion,
  soundEnabled,
  pointerRef,
  onHoverChange,
}: DioramaProps) {
  const portfolioData = useContent();
  // Mug refs & states
  const mugRef = useRef<THREE.Group>(null);
  const leftPupilRef = useRef<THREE.Mesh>(null);
  const rightPupilRef = useRef<THREE.Mesh>(null);
  const leftLidRef = useRef<THREE.Mesh>(null);
  const rightLidRef = useRef<THREE.Mesh>(null);
  const [mugHovered, setMugHovered] = useState(false);
  const mugBounceRef = useRef(0);
  const mugBlinkRef = useRef(0);

  // Mint sphere & lilac beanbag refs + animation timers
  const sphereRef = useRef<THREE.Mesh>(null);
  const [sphereHovered, setSphereHovered] = useState(false);
  const sphereBounceRef = useRef(0);

  const beanbagRef = useRef<THREE.Group>(null);
  const [beanbagHovered, setBeanbagHovered] = useState(false);
  const beanbagSquishRef = useRef(0);

  // Sticky notes states
  const yellowStickyRef = useRef<THREE.Group>(null);
  const mintStickyRef = useRef<THREE.Group>(null);
  const [stickyFact, setStickyFact] = useState<'yellow' | 'mint' | null>(null);
  const [yellowFlipped, setYellowFlipped] = useState(0);
  const [mintFlipped, setMintFlipped] = useState(0);

  const yellowTex = useMemo(() => createStickyTexture('#FFE58A', 'rgba(130,104,36,0.32)'), []);
  const mintTex = useMemo(() => createStickyTexture('#8EE3B5', 'rgba(30,96,65,0.32)'), []);

  useFrame((_, delta) => {
    // Googly eyes follow cursor
    const targetEyeX = THREE.MathUtils.clamp(pointerRef.current.x * 0.032, -0.032, 0.032);
    const targetEyeY = THREE.MathUtils.clamp(pointerRef.current.y * 0.026, -0.026, 0.026);

    if (leftPupilRef.current && rightPupilRef.current) {
      leftPupilRef.current.position.x = THREE.MathUtils.damp(
        leftPupilRef.current.position.x,
        targetEyeX,
        12,
        delta,
      );
      leftPupilRef.current.position.y = THREE.MathUtils.damp(
        leftPupilRef.current.position.y,
        targetEyeY,
        12,
        delta,
      );
      rightPupilRef.current.position.x = THREE.MathUtils.damp(
        rightPupilRef.current.position.x,
        targetEyeX,
        12,
        delta,
      );
      rightPupilRef.current.position.y = THREE.MathUtils.damp(
        rightPupilRef.current.position.y,
        targetEyeY,
        12,
        delta,
      );
    }

    // Mug hover + bounce + blink
    if (mugRef.current) {
      if (mugBounceRef.current > 0) {
        mugBounceRef.current = Math.max(0, mugBounceRef.current - delta * 2.8);
      }
      const bounceOffset = Math.sin(mugBounceRef.current * Math.PI) * 0.22;
      const squash = 1 + Math.sin(mugBounceRef.current * Math.PI * 2) * 0.08;
      mugRef.current.position.y = -0.71 + bounceOffset;

      const hoverScale = interactiveMode && mugHovered ? 1.07 : 1;
      const sx = THREE.MathUtils.damp(mugRef.current.scale.x, hoverScale * (2 - squash), 12, delta);
      const sy = THREE.MathUtils.damp(mugRef.current.scale.y, hoverScale * squash, 12, delta);
      mugRef.current.scale.set(sx, sy, sx);
    }

    if (leftLidRef.current && rightLidRef.current) {
      if (mugBlinkRef.current > 0) {
        mugBlinkRef.current = Math.max(0, mugBlinkRef.current - delta * 3.8);
      }
      const blinkScale = mugBlinkRef.current > 0 ? Math.sin(mugBlinkRef.current * Math.PI) : 0.001;
      leftLidRef.current.scale.y = Math.max(0.001, blinkScale);
      rightLidRef.current.scale.y = Math.max(0.001, blinkScale);
    }

    // Mint sphere squish + rubber ball bounce
    if (sphereRef.current) {
      if (sphereBounceRef.current > 0) {
        sphereBounceRef.current = Math.max(0, sphereBounceRef.current - delta * 2.5);
      }
      const bounceY = Math.sin(sphereBounceRef.current * Math.PI) * 0.42;
      sphereRef.current.position.y = -0.71 + bounceY;
      const targetS = interactiveMode && sphereHovered ? 1.1 : 1;
      const next = THREE.MathUtils.damp(sphereRef.current.scale.x, targetS, 10, delta);
      sphereRef.current.scale.setScalar(next);
    }

    // Lilac beanbag squish
    if (beanbagRef.current) {
      if (beanbagSquishRef.current > 0) {
        beanbagSquishRef.current = Math.max(0, beanbagSquishRef.current - delta * 3.0);
      }
      const squish = Math.sin(beanbagSquishRef.current * Math.PI) * 0.14;
      const hoverScale = interactiveMode && beanbagHovered ? 1.05 : 1;
      beanbagRef.current.scale.set(
        hoverScale + squish,
        hoverScale - squish * 0.9,
        hoverScale + squish,
      );
    }

    // Sticky note flips
    if (yellowStickyRef.current) {
      yellowStickyRef.current.rotation.y = THREE.MathUtils.damp(
        yellowStickyRef.current.rotation.y,
        yellowFlipped,
        9,
        delta,
      );
    }
    if (mintStickyRef.current) {
      mintStickyRef.current.rotation.y = THREE.MathUtils.damp(
        mintStickyRef.current.rotation.y,
        mintFlipped,
        9,
        delta,
      );
    }
  });

  return (
    <group>
      {/* Frosted Wide Off-White Pedestal */}
      <RoundedBox
        args={[4.55, 0.46, 2.75]}
        radius={0.18}
        smoothness={5}
        position={[0, -1.15, 0.05]}
        receiveShadow
        castShadow
      >
        <meshPhysicalMaterial
          color="#F6F4FF"
          roughness={0.28}
          clearcoat={0.45}
          clearcoatRoughness={0.3}
          metalness={0.02}
        />
      </RoundedBox>

      {/* Lilac Curved Beanbag / Cushion behind the computer */}
      <group
        ref={beanbagRef}
        position={[-0.95, -0.5, -1.02]}
        rotation={[0.15, 0.45, -0.1]}
        onPointerOver={(e) => {
          if (!interactiveMode) return;
          e.stopPropagation();
          setBeanbagHovered(true);
          onHoverChange?.(true);
        }}
        onPointerOut={() => {
          setBeanbagHovered(false);
          onHoverChange?.(false);
        }}
        onClick={(e) => {
          if (!interactiveMode) return;
          e.stopPropagation();
          playSoftPop(soundEnabled, 0.78);
          beanbagSquishRef.current = 1;
        }}
      >
        <mesh scale={[1.15, 0.72, 0.92]} castShadow receiveShadow>
          <sphereGeometry args={[0.64, 36, 32]} />
          <meshPhysicalMaterial color="#C7A6FF" roughness={0.45} clearcoat={0.25} />
        </mesh>
        <mesh position={[0.18, 0.14, 0.16]} scale={[0.85, 0.56, 0.75]} castShadow>
          <sphereGeometry args={[0.45, 28, 24]} />
          <meshPhysicalMaterial color="#D5BCFF" roughness={0.45} clearcoat={0.2} />
        </mesh>
      </group>

      {/* Tomato-Red Mug with Googly Eyes on the left */}
      <group
        ref={mugRef}
        position={[-1.58, -0.71, 0.42]}
        rotation={[0, 0.35, 0]}
        onPointerOver={(e) => {
          if (!interactiveMode) return;
          e.stopPropagation();
          setMugHovered(true);
          onHoverChange?.(true);
        }}
        onPointerOut={() => {
          setMugHovered(false);
          onHoverChange?.(false);
        }}
        onClick={(e) => {
          if (!interactiveMode) return;
          e.stopPropagation();
          playSoftPop(soundEnabled, 0.82);
          mugBounceRef.current = 1;
          mugBlinkRef.current = 1;
        }}
      >
        {/* Mug Body */}
        <mesh castShadow receiveShadow>
          <cylinderGeometry args={[0.25, 0.22, 0.42, 32]} />
          <meshPhysicalMaterial color="#FF5A4E" roughness={0.32} clearcoat={0.65} />
        </mesh>
        {/* Rounded Mug Rim */}
        <mesh position={[0, 0.21, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.235, 0.024, 16, 36]} />
          <meshPhysicalMaterial color="#FF5A4E" roughness={0.32} clearcoat={0.65} />
        </mesh>
        {/* Coffee/Latte Inside */}
        <mesh position={[0, 0.185, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.22, 28]} />
          <meshStandardMaterial color="#8A5A44" roughness={0.4} />
        </mesh>
        {/* Hollow Mug Handle */}
        <mesh position={[-0.25, 0.01, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <torusGeometry args={[0.125, 0.036, 16, 28, Math.PI]} />
          <meshPhysicalMaterial color="#FF5A4E" roughness={0.32} clearcoat={0.65} />
        </mesh>

        {/* Left Googly Eye */}
        <group position={[-0.085, 0.05, 0.235]}>
          <mesh>
            <sphereGeometry args={[0.078, 20, 20]} />
            <meshPhysicalMaterial color="#FFFFFF" roughness={0.2} clearcoat={0.7} />
          </mesh>
          <mesh ref={leftPupilRef} position={[0, 0, 0.068]}>
            <sphereGeometry args={[0.034, 16, 16]} />
            <meshStandardMaterial color="#1B1B3A" roughness={0.2} />
          </mesh>
          <mesh ref={leftLidRef} position={[0, 0.04, 0.072]} scale={[1, 0.001, 1]}>
            <boxGeometry args={[0.16, 0.15, 0.04]} />
            <meshPhysicalMaterial color="#FF5A4E" roughness={0.35} />
          </mesh>
        </group>

        {/* Right Googly Eye */}
        <group position={[0.085, 0.05, 0.235]}>
          <mesh>
            <sphereGeometry args={[0.078, 20, 20]} />
            <meshPhysicalMaterial color="#FFFFFF" roughness={0.2} clearcoat={0.7} />
          </mesh>
          <mesh ref={rightPupilRef} position={[0, 0, 0.068]}>
            <sphereGeometry args={[0.034, 16, 16]} />
            <meshStandardMaterial color="#1B1B3A" roughness={0.2} />
          </mesh>
          <mesh ref={rightLidRef} position={[0, 0.04, 0.072]} scale={[1, 0.001, 1]}>
            <boxGeometry args={[0.16, 0.15, 0.04]} />
            <meshPhysicalMaterial color="#FF5A4E" roughness={0.35} />
          </mesh>
        </group>
      </group>

      {/* Mint Glossy Sphere on the right */}
      <mesh
        ref={sphereRef}
        position={[1.54, -0.71, 0.44]}
        castShadow
        receiveShadow
        onPointerOver={(e) => {
          if (!interactiveMode) return;
          e.stopPropagation();
          setSphereHovered(true);
          onHoverChange?.(true);
        }}
        onPointerOut={() => {
          setSphereHovered(false);
          onHoverChange?.(false);
        }}
        onClick={(e) => {
          if (!interactiveMode) return;
          e.stopPropagation();
          playSoftPop(soundEnabled, 1.35);
          sphereBounceRef.current = 1;
        }}
      >
        <sphereGeometry args={[0.22, 32, 32]} />
        <meshPhysicalMaterial color="#8EE3B5" roughness={0.3} clearcoat={0.7} />
      </mesh>

      {/* Sticky Note 1: Yellow on top-right monitor corner */}
      <group
        ref={yellowStickyRef}
        position={[0.96, 0.96, 0.56]}
        rotation={[0, 0, -0.14]}
        onPointerOver={(e) => {
          if (!interactiveMode) return;
          e.stopPropagation();
          onHoverChange?.(true);
        }}
        onPointerOut={() => onHoverChange?.(false)}
        onClick={(e) => {
          if (!interactiveMode) return;
          e.stopPropagation();
          playSoftPop(soundEnabled, 1.15);
          setYellowFlipped((prev) => prev + Math.PI * 2);
          setStickyFact((prev) => (prev === 'yellow' ? null : 'yellow'));
        }}
      >
        <RoundedBox args={[0.38, 0.38, 0.025]} radius={0.015} smoothness={2} castShadow>
          <meshPhysicalMaterial map={yellowTex} roughness={0.45} clearcoat={0.2} />
        </RoundedBox>
        {stickyFact === 'yellow' && (
          <Html position={[0.25, 0.32, 0.1]} center zIndexRange={[20, 0]}>
            <div className="w-48 rounded-2xl bg-[#FFE58A] text-[#1B1B3A] px-3 py-2 text-[11px] font-medium shadow-lg border border-white">
              {portfolioData.stickyFacts.yellow}
            </div>
          </Html>
        )}
      </group>

      {/* Sticky Note 2: Mint on bottom-left monitor corner */}
      <group
        ref={mintStickyRef}
        position={[-0.96, -0.32, 0.58]}
        rotation={[0, 0, 0.12]}
        onPointerOver={(e) => {
          if (!interactiveMode) return;
          e.stopPropagation();
          onHoverChange?.(true);
        }}
        onPointerOut={() => onHoverChange?.(false)}
        onClick={(e) => {
          if (!interactiveMode) return;
          e.stopPropagation();
          playSoftPop(soundEnabled, 1.18);
          setMintFlipped((prev) => prev + Math.PI * 2);
          setStickyFact((prev) => (prev === 'mint' ? null : 'mint'));
        }}
      >
        <RoundedBox args={[0.35, 0.35, 0.025]} radius={0.015} smoothness={2} castShadow>
          <meshPhysicalMaterial map={mintTex} roughness={0.45} clearcoat={0.2} />
        </RoundedBox>
        {stickyFact === 'mint' && (
          <Html position={[-0.2, 0.3, 0.1]} center zIndexRange={[20, 0]}>
            <div className="w-48 rounded-2xl bg-[#8EE3B5] text-[#1B1B3A] px-3 py-2 text-[11px] font-medium shadow-lg border border-white">
              {portfolioData.stickyFacts.mint}
            </div>
          </Html>
        )}
      </group>

      {/* Pink 4-point star floating on the right */}
      <FloatingStar
        position={[1.76, 0.22, 0.18]}
        color="#FF9EC7"
        scale={1.08}
        interactiveMode={interactiveMode}
        reducedMotion={reducedMotion}
        soundEnabled={soundEnabled}
        onHoverChange={onHoverChange}
      />

      {/* Mint-green 4-point star floating top-left */}
      <FloatingStar
        position={[-1.82, 1.18, -0.15]}
        color="#8EE3B5"
        scale={0.92}
        interactiveMode={interactiveMode}
        reducedMotion={reducedMotion}
        soundEnabled={soundEnabled}
        onHoverChange={onHoverChange}
      />
    </group>
  );
}
