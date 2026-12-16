import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  Cloud,
  Clouds,
  ContactShadows,
  Environment,
  Float,
  Lightformer,
  OrbitControls,
} from '@react-three/drei';
import * as THREE from 'three';
import { RetroComputer } from './RetroComputer';
import { DioramaProps } from './DioramaProps';
import type { DesktopWindowId } from './DesktopOS';

interface HeroSceneProps {
  interactiveMode: boolean;
  isMobile: boolean;
  isHeroVisible: boolean;
  reducedMotion: boolean;
  soundEnabled: boolean;
  activeWindow: DesktopWindowId;
  onSelectApp: (id: DesktopWindowId, scrollToId?: string) => void;
  onSceneReady: () => void;
  onHoverObjectChange: (hovering: boolean) => void;
  zoomed: boolean;
  onRequestZoom: () => void;
}

interface DioramaRigProps {
  interactiveMode: boolean;
  isMobile: boolean;
  reducedMotion: boolean;
  soundEnabled: boolean;
  activeWindow: DesktopWindowId;
  onSelectApp: (id: DesktopWindowId, scrollToId?: string) => void;
  onHoverObjectChange: (hovering: boolean) => void;
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
  zoomed: boolean;
  onRequestZoom: () => void;
  screenRef: React.MutableRefObject<THREE.Mesh | null>;
}

function DioramaRig({
  interactiveMode,
  isMobile,
  reducedMotion,
  soundEnabled,
  activeWindow,
  onSelectApp,
  onHoverObjectChange,
  pointerRef,
  zoomed,
  onRequestZoom,
  screenRef,
}: DioramaRigProps) {
  const rigRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (!rigRef.current) return;
    if (reducedMotion) {
      rigRef.current.rotation.x = 0;
      rigRef.current.rotation.y = 0;
      return;
    }
    // hold still while the camera is inside the screen
    const maxTilt = zoomed ? 0 : interactiveMode ? 0.045 : 0.085;
    const targetRotY = pointerRef.current.x * maxTilt;
    const targetRotX = -pointerRef.current.y * (maxTilt * 0.65);

    rigRef.current.rotation.y = THREE.MathUtils.damp(rigRef.current.rotation.y, targetRotY, 5, delta);
    rigRef.current.rotation.x = THREE.MathUtils.damp(rigRef.current.rotation.x, targetRotX, 5, delta);
  });

  const scale = isMobile ? 0.68 : 0.78;
  const positionY = isMobile ? -0.66 : -0.94;

  const content = (
    <group ref={rigRef} scale={scale} position={[0, positionY, 0]}>
      <RetroComputer
        interactiveMode={interactiveMode}
        reducedMotion={reducedMotion}
        soundEnabled={soundEnabled}
        activeWindow={activeWindow}
        onSelectApp={onSelectApp}
        onHoverChange={onHoverObjectChange}
        zoomed={zoomed}
        onRequestZoom={onRequestZoom}
        screenRef={screenRef}
      />
      <DioramaProps
        interactiveMode={interactiveMode}
        reducedMotion={reducedMotion}
        soundEnabled={soundEnabled}
        pointerRef={pointerRef}
        onHoverChange={onHoverObjectChange}
      />
    </group>
  );

  if (reducedMotion) return content;

  return (
    <Float speed={1.35} rotationIntensity={0.08} floatIntensity={0.18} floatingRange={[-0.06, 0.06]}>
      {content}
    </Float>
  );
}

const HOME_TARGET = new THREE.Vector3(0, -0.35, 0);
const SCREEN_W = 1.48;
const SCREEN_H = 1.064;

/** Glides the camera into the CRT screen and back; orbit controls pause while it runs. */
function CameraZoomRig({
  zoomed,
  screenRef,
  isMobile,
  reducedMotion,
}: {
  zoomed: boolean;
  screenRef: React.MutableRefObject<THREE.Mesh | null>;
  isMobile: boolean;
  reducedMotion: boolean;
}) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const controls = useThree((s) => s.controls) as unknown as { enabled: boolean; update: () => void } | null;
  const phase = useRef<'idle' | 'in' | 'out'>('idle');
  const tmp = useMemo(
    () => ({
      home: new THREE.Vector3(),
      look: HOME_TARGET.clone(),
      center: new THREE.Vector3(),
      normal: new THREE.Vector3(),
      scale: new THREE.Vector3(),
      quat: new THREE.Quaternion(),
      destPos: new THREE.Vector3(),
      destLook: new THREE.Vector3(),
    }),
    [],
  );

  useFrame((_, delta) => {
    if (zoomed) phase.current = 'in';
    else if (phase.current === 'in') phase.current = 'out';
    if (phase.current === 'idle') return;
    if (controls) controls.enabled = false;

    tmp.home.set(0, 0.25, isMobile ? 7.4 : 6.4);
    const screen = screenRef.current;
    if (phase.current === 'in' && screen) {
      screen.getWorldPosition(tmp.center);
      screen.getWorldQuaternion(tmp.quat);
      screen.getWorldScale(tmp.scale);
      tmp.normal.set(0, 0, 1).applyQuaternion(tmp.quat);
      const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      const h = SCREEN_H * tmp.scale.y;
      const w = SCREEN_W * tmp.scale.x;
      const dist = Math.max(h / 2 / half, w / 2 / (half * camera.aspect)) * 1.24;
      tmp.destPos.copy(tmp.center).addScaledVector(tmp.normal, dist);
      tmp.destLook.copy(tmp.center);
      // nudge up a little so the floating navbar does not cover the screen top
      tmp.destPos.y += h * 0.07;
      tmp.destLook.y += h * 0.07;
    } else {
      tmp.destPos.copy(tmp.home);
      tmp.destLook.copy(HOME_TARGET);
    }

    const k = reducedMotion ? 60 : 4.2;
    camera.position.x = THREE.MathUtils.damp(camera.position.x, tmp.destPos.x, k, delta);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, tmp.destPos.y, k, delta);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, tmp.destPos.z, k, delta);
    tmp.look.x = THREE.MathUtils.damp(tmp.look.x, tmp.destLook.x, k, delta);
    tmp.look.y = THREE.MathUtils.damp(tmp.look.y, tmp.destLook.y, k, delta);
    tmp.look.z = THREE.MathUtils.damp(tmp.look.z, tmp.destLook.z, k, delta);
    camera.lookAt(tmp.look);

    if (phase.current === 'out' && camera.position.distanceTo(tmp.home) < 0.01 && tmp.look.distanceTo(HOME_TARGET) < 0.01) {
      camera.position.copy(tmp.home);
      camera.lookAt(HOME_TARGET);
      phase.current = 'idle';
      if (controls) {
        controls.enabled = true;
        controls.update();
      }
    }
  });

  return null;
}

function PastelClouds({ isMobile }: { isMobile: boolean }) {
  return (
    <Clouds material={THREE.MeshBasicMaterial} limit={isMobile ? 22 : 42}>
      <Cloud
        seed={11}
        segments={isMobile ? 16 : 26}
        bounds={[2.8, 0.75, 1.4]}
        volume={2.4}
        color="#FFFFFF"
        opacity={0.34}
        position={[-3.1, -1.85, -0.7]}
        speed={0.09}
      />
      <Cloud
        seed={24}
        segments={isMobile ? 16 : 26}
        bounds={[2.8, 0.75, 1.4]}
        volume={2.3}
        color="#F6F4FF"
        opacity={0.32}
        position={[3.2, -1.8, -0.5]}
        speed={0.08}
      />
      {!isMobile && (
        <>
          <Cloud
            seed={37}
            segments={24}
            bounds={[3.4, 0.85, 1.6]}
            volume={2.5}
            color="#FFFFFF"
            opacity={0.26}
            position={[0.1, -2.15, -1.5]}
            speed={0.06}
          />
          <Cloud
            seed={49}
            segments={20}
            bounds={[2.2, 0.65, 1.1]}
            volume={1.9}
            color="#F5F7FF"
            opacity={0.18}
            position={[-4.3, -0.35, -2.6]}
            speed={0.07}
          />
          <Cloud
            seed={63}
            segments={20}
            bounds={[2.2, 0.65, 1.1]}
            volume={1.9}
            color="#F5F7FF"
            opacity={0.18}
            position={[4.4, -0.25, -2.5]}
            speed={0.07}
          />
        </>
      )}
    </Clouds>
  );
}

export default function HeroScene({
  interactiveMode,
  isMobile,
  isHeroVisible,
  reducedMotion,
  soundEnabled,
  activeWindow,
  onSelectApp,
  onSceneReady,
  onHoverObjectChange,
  zoomed,
  onRequestZoom,
}: HeroSceneProps) {
  const pointerRef = useRef({ x: 0, y: 0 });
  const screenRef = useRef<THREE.Mesh | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const isSoftwareGl = useMemo(() => {
    if (typeof document === 'undefined') return false;
    try {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      return false;
    }
  }, []);

  useEffect(() => {
    const handleMove = (e: PointerEvent) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = -(e.clientY / window.innerHeight) * 2 + 1;
      pointerRef.current.x = nx;
      pointerRef.current.y = ny;
    };
    window.addEventListener('pointermove', handleMove, { passive: true });
    return () => window.removeEventListener('pointermove', handleMove);
  }, []);

  if (contextLost) {
    return (
      <div className="w-full h-full flex items-center justify-center">
        <div className="rounded-3xl bg-white/70 px-6 py-4 text-sm text-[#1B1B3A] shadow-lg">
          3D studio paused — scroll below to explore Alya&apos;s work.
        </div>
      </div>
    );
  }

  return (
    <Canvas
      shadows={!isSoftwareGl}
      dpr={isSoftwareGl ? 1 : [1, 1.5]}
      frameloop={isHeroVisible ? 'always' : 'never'}
      camera={{ position: [0, 0.25, isMobile ? 7.4 : 6.4], fov: 35, near: 0.1, far: 60 }}
      gl={{
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.05,
      }}
      onCreated={({ gl }) => {
        gl.outputColorSpace = THREE.SRGBColorSpace;
        gl.domElement.addEventListener('webglcontextlost', (e) => {
          e.preventDefault();
          setContextLost(true);
        });
        gl.domElement.addEventListener('webglcontextrestored', () => {
          setContextLost(false);
        });
        onSceneReady();
      }}
      className="w-full h-full touch-pan-y"
    >
      {/* Soft Studio Lighting */}
      <ambientLight intensity={0.6} color="#FFFFFF" />
      <hemisphereLight args={['#EEF4FF', '#D9CCF8', 0.45]} />
      <directionalLight
        position={[4.5, 6.5, 4.5]}
        intensity={1.15}
        color="#FFF7EE"
        castShadow={!isSoftwareGl}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={0.5}
        shadow-camera-far={20}
        shadow-camera-left={-4}
        shadow-camera-right={4}
        shadow-camera-top={4}
        shadow-camera-bottom={-4}
        shadow-bias={-0.0005}
        shadow-normalBias={0.02}
      />

      {/* Procedural Studio Lightformers Environment */}
      <Environment resolution={256}>
        <Lightformer
          form="rect"
          intensity={2.2}
          color="#FFF8F0"
          scale={[8, 6, 1]}
          position={[4, 4, 4]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.5}
          color="#C7A6FF"
          scale={[7, 5, 1]}
          position={[-5, 2, 2]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.7}
          color="#7FA8FF"
          scale={[8, 4, 1]}
          position={[0, 3, -5]}
          target={[0, 0, 0]}
        />
      </Environment>

      {/* Main Hero Diorama */}
      <DioramaRig
        interactiveMode={interactiveMode}
        isMobile={isMobile}
        reducedMotion={reducedMotion}
        soundEnabled={soundEnabled}
        activeWindow={activeWindow}
        onSelectApp={onSelectApp}
        onHoverObjectChange={onHoverObjectChange}
        pointerRef={pointerRef}
        zoomed={zoomed}
        onRequestZoom={onRequestZoom}
        screenRef={screenRef}
      />

      <CameraZoomRig zoomed={zoomed} screenRef={screenRef} isMobile={isMobile} reducedMotion={reducedMotion} />

      {/* Grounding Contact Shadow */}
      <ContactShadows
        position={[0, -1.64, 0]}
        opacity={0.32}
        scale={9}
        blur={2.8}
        far={4}
        color="#3D4C8A"
      />

      {/* Soft White Clouds around pedestal base & edges */}
      <PastelClouds isMobile={isMobile} />

      {/* Full 360° OrbitControls on Desktop */}
      {interactiveMode && !isMobile && (
        <OrbitControls
          makeDefault
          target={[0, -0.35, 0]}
          enableZoom={false}
          enablePan={false}
          enableRotate
          rotateSpeed={0.9}
          enableDamping={!isSoftwareGl}
          dampingFactor={0.07}
          minPolarAngle={Math.PI / 5.5}
          maxPolarAngle={Math.PI / 1.82}
        />
      )}
    </Canvas>
  );
}
