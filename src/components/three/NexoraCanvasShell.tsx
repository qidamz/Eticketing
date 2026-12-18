import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { detectSoftwareGl } from '../../utils/webgl';

interface CameraPreset {
  position: [number, number, number];
  target: [number, number, number];
}

interface SceneRigProps {
  cameraPreset: CameraPreset;
  animated?: boolean;
  isSoftwareGl: boolean;
  minDistance?: number;
  maxDistance?: number;
  maxPolarAngle?: number;
}

function EnvironmentRig() {
  const { gl, scene } = useThree();

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();

    return () => {
      scene.environment = null;
      envTarget.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);

  return null;
}

function SoftwareGlPacer({ active }: { active: boolean }) {
  const { invalidate } = useThree();
  useEffect(() => {
    if (!active) return;
    invalidate();
    const id = window.setInterval(() => {
      invalidate();
    }, 110);
    return () => window.clearInterval(id);
  }, [active, invalidate]);
  return null;
}

function CameraController({
  cameraPreset,
  isSoftwareGl,
  minDistance = 8,
  maxDistance = 95,
  maxPolarAngle = Math.PI / 2 - 0.04,
}: Omit<SceneRigProps, 'animated'>) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const { camera, invalidate } = useThree();
  const desiredPos = useMemo(() => new THREE.Vector3(...cameraPreset.position), [cameraPreset]);
  const desiredTarget = useMemo(() => new THREE.Vector3(...cameraPreset.target), [cameraPreset]);
  const transitioningRef = useRef(true);

  useEffect(() => {
    desiredPos.set(...cameraPreset.position);
    desiredTarget.set(...cameraPreset.target);
    transitioningRef.current = true;
    invalidate();
  }, [cameraPreset, desiredPos, desiredTarget, invalidate]);

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;

    if (transitioningRef.current) {
      const dt = Math.min(delta, 0.08);
      camera.position.x = THREE.MathUtils.damp(camera.position.x, desiredPos.x, 4.5, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, desiredPos.y, 4.5, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, desiredPos.z, 4.5, dt);

      controls.target.x = THREE.MathUtils.damp(controls.target.x, desiredTarget.x, 5.0, dt);
      controls.target.y = THREE.MathUtils.damp(controls.target.y, desiredTarget.y, 5.0, dt);
      controls.target.z = THREE.MathUtils.damp(controls.target.z, desiredTarget.z, 5.0, dt);

      controls.update();

      const distPos = camera.position.distanceTo(desiredPos);
      const distTarget = controls.target.distanceTo(desiredTarget);
      if (distPos < 0.08 && distTarget < 0.08) {
        camera.position.copy(desiredPos);
        controls.target.copy(desiredTarget);
        controls.update();
        transitioningRef.current = false;
      } else if (isSoftwareGl) {
        invalidate();
      }
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping={!isSoftwareGl}
      dampingFactor={0.07}
      minDistance={minDistance}
      maxDistance={maxDistance}
      maxPolarAngle={maxPolarAngle}
      minPolarAngle={0.12}
      onStart={() => {
        transitioningRef.current = false;
      }}
      onChange={() => {
        if (isSoftwareGl) invalidate();
      }}
    />
  );
}

export interface NexoraCanvasShellProps {
  testId: string;
  cameraPreset: CameraPreset;
  fov?: number;
  animated?: boolean;
  minDistance?: number;
  maxDistance?: number;
  maxPolarAngle?: number;
  fallbackTitle?: string;
  children: React.ReactNode;
}

export function NexoraCanvasShell({
  testId,
  cameraPreset,
  fov = 45,
  animated = true,
  minDistance,
  maxDistance,
  maxPolarAngle,
  fallbackTitle = '3D Viewport',
  children,
}: NexoraCanvasShellProps) {
  const isSoftwareGl = useMemo(() => detectSoftwareGl(), []);
  const [contextLost, setContextLost] = useState(false);

  if (contextLost) {
    return (
      <div
        data-testid={testId}
        className="w-full h-full flex items-center justify-center bg-[#070b14] text-slate-300"
      >
        <div className="text-center max-w-md px-6">
          <p className="text-lg font-display font-semibold text-white">{fallbackTitle}</p>
          <p className="text-sm text-slate-400 mt-2">
            WebGL rendering paused. Reload or switch view to restore the interactive 3D viewport.
          </p>
          <button
            type="button"
            onClick={() => setContextLost(false)}
            className="mt-4 px-4 py-2 rounded-lg bg-teal-500 text-slate-950 font-medium text-sm hover:bg-teal-400 transition-colors"
          >
            Restore 3D Viewport
          </button>
        </div>
      </div>
    );
  }

  return (
    <div data-testid={testId} className="relative w-full h-full bg-[#070b14]">
      <Canvas
        shadows={!isSoftwareGl}
        dpr={isSoftwareGl ? 1 : [1, 2]}
        frameloop={isSoftwareGl ? 'demand' : 'always'}
        camera={{ position: cameraPreset.position, fov, near: 0.2, far: 400 }}
        gl={{
          antialias: !isSoftwareGl,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.12,
        }}
        onCreated={({ gl }) => {
          const canvas = gl.domElement;
          canvas.addEventListener('webglcontextlost', (e) => {
            e.preventDefault();
            setContextLost(true);
          });
          canvas.addEventListener('webglcontextrestored', () => {
            setContextLost(false);
          });
        }}
      >
        <EnvironmentRig />
        {isSoftwareGl && <SoftwareGlPacer active={animated} />}
        <CameraController
          cameraPreset={cameraPreset}
          isSoftwareGl={isSoftwareGl}
          minDistance={minDistance}
          maxDistance={maxDistance}
          maxPolarAngle={maxPolarAngle}
        />
        {children}
      </Canvas>
    </div>
  );
}
