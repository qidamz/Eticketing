import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { AtmosphereMode, HotelRecord } from '../../types/booking';
import {
  createChamferedTowerGeometry,
  createRoundedTowerGeometry,
  createSedanBodyGeometry,
} from '../../utils/proceduralGeometry';
import {
  createFacadePbrTextures,
  createRoadAsphaltTexture,
  createStonePavingTexture,
  createWaterRippleBumpTexture,
} from '../../utils/webgl';
import { NexoraCanvasShell } from './NexoraCanvasShell';

interface HotelCitySceneProps {
  hotels: HotelRecord[];
  selectedHotelId: string | null;
  atmosphere: AtmosphereMode;
  onSelectHotel: (hotelId: string) => void;
  onHoverHotel?: (hotel: HotelRecord | null) => void;
}

const ATMOSPHERE_PALETTES: Record<
  AtmosphereMode,
  {
    bg: string;
    fog: string;
    keyColor: string;
    keyIntensity: number;
    hemiSky: string;
    hemiGround: string;
    hemiIntensity: number;
    windowEmissive: number;
    streetLampEmissive: number;
  }
> = {
  day: {
    bg: '#8ab4dc',
    fog: '#9ec2e4',
    keyColor: '#fff5e4',
    keyIntensity: 2.35,
    hemiSky: '#dceeff',
    hemiGround: '#334155',
    hemiIntensity: 1.1,
    windowEmissive: 0.14,
    streetLampEmissive: 0.15,
  },
  dusk: {
    bg: '#162442',
    fog: '#1b2b4b',
    keyColor: '#f59e0b',
    keyIntensity: 1.75,
    hemiSky: '#60a5fa',
    hemiGround: '#0f172a',
    hemiIntensity: 0.88,
    windowEmissive: 0.88,
    streetLampEmissive: 1.45,
  },
  night: {
    bg: '#060a14',
    fog: '#070c18',
    keyColor: '#93c5fd',
    keyIntensity: 1.35,
    hemiSky: '#1e3a5f',
    hemiGround: '#030712',
    hemiIntensity: 0.72,
    windowEmissive: 1.15,
    streetLampEmissive: 1.95,
  },
};

const SURROUNDING_TOWERS = [
  { x: -28, z: -26, w: 6.5, d: 6.5, h: 17, kind: 'chamfer' as const },
  { x: -16, z: -29, w: 7.2, d: 5.8, h: 22, kind: 'rounded' as const },
  { x: 0, z: -30, w: 8.5, d: 6.4, h: 27, kind: 'cylinder' as const },
  { x: 16, z: -29, w: 6.8, d: 6.8, h: 20, kind: 'chamfer' as const },
  { x: 29, z: -24, w: 6.4, d: 7.2, h: 16, kind: 'rounded' as const },
  { x: -30, z: -8, w: 6.2, d: 7.5, h: 18, kind: 'cylinder' as const },
  { x: 30, z: -6, w: 7.4, d: 6.2, h: 23, kind: 'chamfer' as const },
  { x: -30, z: 12, w: 7.0, d: 6.8, h: 15, kind: 'rounded' as const },
  { x: 30, z: 13, w: 6.6, d: 7.0, h: 19, kind: 'rounded' as const },
  { x: -22, z: 29, w: 7.8, d: 6.2, h: 20, kind: 'chamfer' as const },
  { x: -4, z: 30, w: 8.0, d: 6.5, h: 24, kind: 'cylinder' as const },
  { x: 18, z: 29, w: 7.2, d: 6.8, h: 18, kind: 'rounded' as const },
  { x: -42, z: -18, w: 7.5, d: 7.5, h: 13, kind: 'chamfer' as const },
  { x: 42, z: -16, w: 7.2, d: 7.2, h: 14, kind: 'rounded' as const },
  { x: -42, z: 18, w: 7.8, d: 7.0, h: 12, kind: 'rounded' as const },
  { x: 42, z: 18, w: 7.0, d: 7.8, h: 15, kind: 'chamfer' as const },
];

function AnimatedTraffic({ atmosphere }: { atmosphere: AtmosphereMode }) {
  const carsRef = useRef<Array<THREE.Group | null>>([]);
  const sedanBodyGeom = useMemo(() => createSedanBodyGeometry(), []);
  useEffect(() => () => sedanBodyGeom.dispose(), [sedanBodyGeom]);

  const vehicles = useMemo(
    () => [
      { axis: 'x' as const, laneOffset: -1.85, speed: 9.5, phase: 0, color: '#e2e8f0' },
      { axis: 'x' as const, laneOffset: 1.85, speed: -11.0, phase: 22, color: '#38bdf8' },
      { axis: 'x' as const, laneOffset: -1.85, speed: 8.2, phase: 44, color: '#94a3b8' },
      { axis: 'z' as const, laneOffset: -1.85, speed: 10.2, phase: 12, color: '#f8fafc' },
      { axis: 'z' as const, laneOffset: 1.85, speed: -9.0, phase: 38, color: '#14b8a6' },
      { axis: 'z' as const, laneOffset: 1.85, speed: -10.5, phase: 60, color: '#475569' },
    ],
    []
  );

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const span = 88;
    const half = span / 2;

    vehicles.forEach((v, idx) => {
      const group = carsRef.current[idx];
      if (!group) return;
      const raw = ((t * v.speed + v.phase) % span + span) % span;
      const pos = raw - half;

      if (v.axis === 'x') {
        group.position.set(pos, 0.04, v.laneOffset);
        group.rotation.y = v.speed > 0 ? Math.PI / 2 : -Math.PI / 2;
      } else {
        group.position.set(v.laneOffset, 0.04, pos);
        group.rotation.y = v.speed > 0 ? 0 : Math.PI;
      }
    });
  });

  const headIntensity = atmosphere === 'day' ? 0.55 : 2.3;

  return (
    <group>
      {vehicles.map((v, idx) => (
        <group
          key={idx}
          ref={(el) => {
            carsRef.current[idx] = el;
          }}
        >
          {/* Sculpted aerodynamic sedan body */}
          <mesh geometry={sedanBodyGeom} castShadow receiveShadow>
            <meshPhysicalMaterial
              color={v.color}
              metalness={0.78}
              roughness={0.2}
              clearcoat={1}
              clearcoatRoughness={0.08}
            />
          </mesh>
          {/* Tinted panoramic greenhouse cabin glass */}
          <mesh position={[0, 0.68, -0.14]} scale={[0.92, 0.36, 1.18]}>
            <sphereGeometry args={[0.56, 16, 12]} />
            <meshPhysicalMaterial
              color="#0b1322"
              metalness={0.3}
              roughness={0.05}
              clearcoat={1}
            />
          </mesh>
          {/* 4 Wheels with metallic alloy rims */}
          {[
            [-0.58, 0.2, 0.76],
            [0.58, 0.2, 0.76],
            [-0.58, 0.2, -0.76],
            [0.58, 0.2, -0.76],
          ].map((pos, wIdx) => (
            <group key={wIdx} position={pos as [number, number, number]}>
              <mesh rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.21, 0.21, 0.16, 16]} />
                <meshStandardMaterial color="#0b0f17" roughness={0.85} />
              </mesh>
              <mesh rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.12, 0.12, 0.17, 12]} />
                <meshStandardMaterial color="#cbd5e1" metalness={0.92} roughness={0.2} />
              </mesh>
            </group>
          ))}
          {/* Dual LED headlights */}
          {[-0.36, 0.36].map((hx, hIdx) => (
            <mesh key={hIdx} position={[hx, 0.36, 1.29]}>
              <sphereGeometry args={[0.075, 10, 10]} />
              <meshStandardMaterial color="#fef9c3" emissive="#fef08a" emissiveIntensity={headIntensity} />
            </mesh>
          ))}
          {/* Full-width rear LED taillight bar */}
          <mesh position={[0, 0.42, -1.29]}>
            <boxGeometry args={[0.92, 0.06, 0.04]} />
            <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={headIntensity * 0.95} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function UrbanLandscaping({ lampEmissive }: { lampEmissive: number }) {
  const treePositions = useMemo(
    () => [
      [-6.5, -6.5], [-6.5, -15], [-6.5, 6.5], [-6.5, 16],
      [6.5, -6.5], [6.5, -16], [6.5, 6.5], [6.5, 15],
      [-18, -6.5], [18, -6.5], [-18, 6.5], [18, 6.5],
      [-7.5, -21], [7.5, 21], [-21, -7.5], [21, 7.5],
    ],
    []
  );

  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const planterRef = useRef<THREE.InstancedMesh>(null);
  const crownMainRef = useRef<THREE.InstancedMesh>(null);
  const crownUpperRef = useRef<THREE.InstancedMesh>(null);
  const crownSideRef = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    treePositions.forEach(([x, z], idx) => {
      const s = 0.88 + ((idx * 17) % 10) * 0.03;

      // Stone street planter
      dummy.position.set(x, 0.14, z);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      planterRef.current?.setMatrixAt(idx, dummy.matrix);

      // Tapered trunk
      dummy.position.set(x, 0.82 * s, z);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      trunkRef.current?.setMatrixAt(idx, dummy.matrix);

      // Multi-cluster organic deciduous crown (not cones!)
      dummy.position.set(x, 2.05 * s, z);
      dummy.scale.set(1.05 * s, 0.92 * s, 1.05 * s);
      dummy.updateMatrix();
      crownMainRef.current?.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(x + 0.32 * s, 2.55 * s, z - 0.18 * s);
      dummy.scale.set(0.75 * s, 0.72 * s, 0.75 * s);
      dummy.updateMatrix();
      crownUpperRef.current?.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(x - 0.34 * s, 2.25 * s, z + 0.25 * s);
      dummy.scale.set(0.7 * s, 0.68 * s, 0.7 * s);
      dummy.updateMatrix();
      crownSideRef.current?.setMatrixAt(idx, dummy.matrix);

      color.setHSL(0.38 + (idx % 4) * 0.02, 0.44, 0.24 + (idx % 3) * 0.04);
      crownMainRef.current?.setColorAt(idx, color);
      color.setHSL(0.37 + (idx % 3) * 0.02, 0.48, 0.28 + (idx % 3) * 0.04);
      crownUpperRef.current?.setColorAt(idx, color);
      crownSideRef.current?.setColorAt(idx, color);
    });

    [planterRef.current, trunkRef.current, crownMainRef.current, crownUpperRef.current, crownSideRef.current].forEach(
      (mesh) => {
        if (!mesh) return;
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
        mesh.computeBoundingSphere();
      }
    );
  }, [treePositions]);

  const streetLamps = useMemo(
    () => [
      [-5.1, -10], [-5.1, 10], [5.1, -10], [5.1, 10],
      [-12, -5.1], [12, -5.1], [-12, 5.1], [12, 5.1],
    ],
    []
  );

  return (
    <group>
      <instancedMesh ref={planterRef} args={[undefined, undefined, treePositions.length]} receiveShadow>
        <cylinderGeometry args={[0.72, 0.78, 0.28, 12]} />
        <meshStandardMaterial color="#334155" roughness={0.78} />
      </instancedMesh>
      <instancedMesh ref={trunkRef} args={[undefined, undefined, treePositions.length]} castShadow>
        <cylinderGeometry args={[0.11, 0.19, 1.45, 8]} />
        <meshStandardMaterial color="#4a3525" roughness={0.92} />
      </instancedMesh>
      <instancedMesh ref={crownMainRef} args={[undefined, undefined, treePositions.length]} castShadow>
        <dodecahedronGeometry args={[0.88, 1]} />
        <meshStandardMaterial color="#235c43" roughness={0.82} />
      </instancedMesh>
      <instancedMesh ref={crownUpperRef} args={[undefined, undefined, treePositions.length]} castShadow>
        <dodecahedronGeometry args={[0.74, 1]} />
        <meshStandardMaterial color="#2c6e50" roughness={0.8} />
      </instancedMesh>
      <instancedMesh ref={crownSideRef} args={[undefined, undefined, treePositions.length]} castShadow>
        <dodecahedronGeometry args={[0.68, 1]} />
        <meshStandardMaterial color="#1d4d38" roughness={0.84} />
      </instancedMesh>

      {/* Curved urban streetlamps */}
      {streetLamps.map(([x, z], i) => {
        const angleToRoad = Math.atan2(-x, -z);
        return (
          <group key={i} position={[x, 0, z]} rotation={[0, angleToRoad, 0]}>
            <mesh position={[0, 1.9, 0]} castShadow>
              <cylinderGeometry args={[0.06, 0.1, 3.8, 10]} />
              <meshStandardMaterial color="#334155" metalness={0.85} roughness={0.28} />
            </mesh>
            <mesh position={[0, 3.8, 0.28]} rotation={[0.45, 0, 0]}>
              <cylinderGeometry args={[0.04, 0.05, 0.72, 8]} />
              <meshStandardMaterial color="#475569" metalness={0.85} roughness={0.28} />
            </mesh>
            <mesh position={[0, 3.92, 0.56]}>
              <cylinderGeometry args={[0.18, 0.22, 0.08, 12]} />
              <meshStandardMaterial color="#fef3c7" emissive="#fbbf24" emissiveIntensity={lampEmissive} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

function InteractiveHotelTower({
  hotel,
  isSelected,
  isHovered,
  windowEmissive,
  onHover,
  onSelect,
}: {
  hotel: HotelRecord;
  isSelected: boolean;
  isHovered: boolean;
  windowEmissive: number;
  onHover: (hotel: HotelRecord | null) => void;
  onSelect: (id: string) => void;
}) {
  const facadePbr = useMemo(() => {
    const facadePresets: Record<
      string,
      { baseHex: string; mullionHex: string; warmTint: string; coolTint: string }
    > = {
      'HTL-01': { baseHex: '#101d32', mullionHex: '#334155', warmTint: '#fde68a', coolTint: '#93c5fd' },
      'HTL-02': { baseHex: '#0b2236', mullionHex: '#1e3a5f', warmTint: '#e0f2fe', coolTint: '#38bdf8' },
      'HTL-03': { baseHex: '#141923', mullionHex: '#374151', warmTint: '#fef3c7', coolTint: '#cbd5e1' },
      'HTL-04': { baseHex: '#0e2426', mullionHex: '#1f3a3d', warmTint: '#fcd34d', coolTint: '#5eead4' },
    };
    const preset = facadePresets[hotel.hotelId] ?? facadePresets['HTL-01'];
    return createFacadePbrTextures({
      ...preset,
      litProbability: 0.44,
      seed: hotel.hotelId.charCodeAt(4) * 13,
      repeatX: 1,
      repeatY: Math.max(1, Math.round(hotel.towerHeight / 10)),
    });
  }, [hotel.hotelId, hotel.towerHeight]);

  const h = hotel.towerHeight;

  // Sculpted silhouette geometries per hotel archetype
  const shapes = useMemo(() => {
    const podium = createRoundedTowerGeometry(8.6, 8.6, 2.8, 1.4, 0.16);
    const midDeck = createRoundedTowerGeometry(7.2, 7.2, h * 0.34, 1.3, 0.14);
    const mainShaft =
      hotel.hotelId === 'HTL-03'
        ? createChamferedTowerGeometry(6.2, 6.2, h * 0.82, 1.15, 0.14)
        : createRoundedTowerGeometry(6.3, 5.7, h * 0.82, 1.25, 0.14);
    const crown =
      hotel.hotelId === 'HTL-03'
        ? createChamferedTowerGeometry(4.5, 4.5, 3.6, 0.9, 0.12)
        : createRoundedTowerGeometry(4.7, 4.3, 3.6, 0.95, 0.12);
    const canopy = createRoundedTowerGeometry(4.6, 2.1, 0.28, 0.55, 0.06);

    return { podium, midDeck, mainShaft, crown, canopy };
  }, [hotel.hotelId, h]);

  useEffect(() => {
    return () => {
      facadePbr.dispose();
      shapes.podium.dispose();
      shapes.midDeck.dispose();
      shapes.mainShaft.dispose();
      shapes.crown.dispose();
      shapes.canopy.dispose();
    };
  }, [facadePbr, shapes]);

  const activeGlow = isSelected ? 1.8 : isHovered ? 1.3 : 0.72;
  const pointerProps = {
    onPointerOver: (e: { stopPropagation: () => void }) => {
      e.stopPropagation();
      onHover(hotel);
      document.body.style.cursor = 'pointer';
    },
    onPointerOut: () => {
      onHover(null);
      document.body.style.cursor = 'default';
    },
    onClick: (e: { stopPropagation: () => void }) => {
      e.stopPropagation();
      onSelect(hotel.hotelId);
    },
  };

  const isCylindrical = hotel.hotelId === 'HTL-02';
  const isTerraced = hotel.hotelId === 'HTL-04';

  return (
    <group position={[hotel.coordinates.x, 0, hotel.coordinates.z]}>
      {/* Sculpted curved stone podium */}
      <mesh geometry={shapes.podium} castShadow receiveShadow {...pointerProps}>
        <meshStandardMaterial color="#1f2c3f" metalness={0.38} roughness={0.58} />
      </mesh>

      {/* Glass Atrium Lobby skirt */}
      <mesh position={[0, 1.35, 0]}>
        <cylinderGeometry args={[4.45, 4.55, 2.4, 32]} />
        <meshPhysicalMaterial
          color="#1e3a5f"
          emissive="#fbbf24"
          emissiveIntensity={windowEmissive * 0.42}
          metalness={0.25}
          roughness={0.12}
          clearcoat={0.9}
        />
      </mesh>

      {isCylindrical ? (
        <>
          {/* Cylindrical Curved Glass Waterfront Tower (HTL-02) */}
          <mesh position={[0, 2.8 + (h * 0.78) / 2, 0]} castShadow receiveShadow {...pointerProps}>
            <cylinderGeometry args={[3.15, 3.65, h * 0.78, 36]} />
            <meshStandardMaterial
              map={facadePbr.map}
              roughnessMap={facadePbr.roughnessMap}
              bumpMap={facadePbr.bumpMap}
              bumpScale={0.04}
              emissiveMap={facadePbr.map}
              emissive="#fffbeb"
              emissiveIntensity={windowEmissive * (isSelected ? 1.25 : 0.95)}
              metalness={0.72}
              roughness={0.22}
            />
          </mesh>
          {/* Cantilevered circular skydeck ring */}
          <mesh position={[0, 2.8 + h * 0.78, 0]} castShadow>
            <cylinderGeometry args={[3.8, 3.4, 0.7, 36]} />
            <meshStandardMaterial color="#334155" metalness={0.85} roughness={0.25} />
          </mesh>
          <mesh position={[0, 2.8 + h * 0.78 + 1.8, 0]} castShadow>
            <cylinderGeometry args={[2.3, 2.6, 3.2, 32]} />
            <meshStandardMaterial
              map={facadePbr.map}
              emissiveMap={facadePbr.map}
              emissive="#fef3c7"
              emissiveIntensity={windowEmissive}
              metalness={0.75}
              roughness={0.2}
            />
          </mesh>
          {/* Glowing circular crown ring */}
          <mesh position={[0, 2.8 + h * 0.78 + 3.48, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[2.35, 0.16, 12, 36]} />
            <meshStandardMaterial
              color={hotel.accentColor}
              emissive={hotel.accentColor}
              emissiveIntensity={activeGlow}
            />
          </mesh>
        </>
      ) : isTerraced ? (
        <>
          {/* Stepped Botanical Resort Setbacks (HTL-04) */}
          <mesh position={[0, 2.8, 0]} geometry={shapes.midDeck} castShadow receiveShadow {...pointerProps}>
            <meshStandardMaterial
              map={facadePbr.map}
              roughnessMap={facadePbr.roughnessMap}
              bumpMap={facadePbr.bumpMap}
              bumpScale={0.04}
              emissiveMap={facadePbr.map}
              emissive="#fffbeb"
              emissiveIntensity={windowEmissive}
              metalness={0.62}
              roughness={0.24}
            />
          </mesh>
          {/* Green sky-terrace rim */}
          <mesh position={[0, 2.8 + h * 0.34 + 0.15, 0]}>
            <cylinderGeometry args={[3.5, 3.5, 0.25, 24]} />
            <meshStandardMaterial color="#1f5e42" roughness={0.85} />
          </mesh>
          <mesh
            position={[0.45, 2.8 + h * 0.34, -0.35]}
            rotation={[0, 0.24, 0]}
            geometry={shapes.mainShaft}
            scale={[0.88, 0.62, 0.88]}
            castShadow
            receiveShadow
            {...pointerProps}
          >
            <meshStandardMaterial
              map={facadePbr.map}
              roughnessMap={facadePbr.roughnessMap}
              bumpMap={facadePbr.bumpMap}
              bumpScale={0.04}
              emissiveMap={facadePbr.map}
              emissive="#fef3c7"
              emissiveIntensity={windowEmissive * (isSelected ? 1.25 : 1)}
              metalness={0.65}
              roughness={0.22}
            />
          </mesh>
          <mesh
            position={[0.45, 2.8 + h * 0.34 + h * 0.82 * 0.62, -0.35]}
            rotation={[0, 0.24, 0]}
            geometry={shapes.crown}
            castShadow
          >
            <meshStandardMaterial
              map={facadePbr.map}
              emissiveMap={facadePbr.map}
              emissive="#fef3c7"
              emissiveIntensity={windowEmissive}
              metalness={0.7}
              roughness={0.22}
            />
          </mesh>
          <mesh position={[0.45, 2.8 + h * 0.85 + 3.75, -0.35]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[2.2, 0.16, 12, 32]} />
            <meshStandardMaterial
              color={hotel.accentColor}
              emissive={hotel.accentColor}
              emissiveIntensity={activeGlow}
            />
          </mesh>
        </>
      ) : (
        <>
          {/* Rounded-corner / Chamfered High-Rise Shaft (HTL-01 & HTL-03) */}
          <mesh position={[0, 2.8, 0]} geometry={shapes.mainShaft} castShadow receiveShadow {...pointerProps}>
            <meshStandardMaterial
              map={facadePbr.map}
              roughnessMap={facadePbr.roughnessMap}
              bumpMap={facadePbr.bumpMap}
              bumpScale={0.045}
              emissiveMap={facadePbr.map}
              emissive="#fffbeb"
              emissiveIntensity={windowEmissive * (isSelected ? 1.25 : 0.98)}
              metalness={0.7}
              roughness={0.22}
            />
          </mesh>

          {/* Architectural vertical champagne/titanium mullion ribs */}
          {[
            [-2.95, -2.55],
            [2.95, -2.55],
            [-2.95, 2.55],
            [2.95, 2.55],
          ].map(([fx, fz], idx) => (
            <mesh key={idx} position={[fx, 2.8 + h * 0.41, fz]} castShadow>
              <cylinderGeometry args={[0.16, 0.2, h * 0.83, 10]} />
              <meshStandardMaterial color="#475569" metalness={0.88} roughness={0.24} />
            </mesh>
          ))}

          {/* Setback Crown Tier */}
          <mesh position={[0, 2.8 + h * 0.82, 0]} geometry={shapes.crown} castShadow>
            <meshStandardMaterial
              map={facadePbr.map}
              roughnessMap={facadePbr.roughnessMap}
              emissiveMap={facadePbr.map}
              emissive="#fef3c7"
              emissiveIntensity={windowEmissive}
              metalness={0.74}
              roughness={0.2}
            />
          </mesh>

          {/* Glowing Architectural Crown Ring */}
          <mesh position={[0, 2.8 + h * 0.82 + 3.65, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[2.4, 0.14, 10, 32]} />
            <meshStandardMaterial
              color={hotel.accentColor}
              emissive={hotel.accentColor}
              emissiveIntensity={activeGlow}
            />
          </mesh>
        </>
      )}

      {/* Tapered Rooftop Spire */}
      <mesh position={[0, 2.8 + h * 0.82 + 5.1, 0]}>
        <cylinderGeometry args={[0.04, 0.16, 2.8, 12]} />
        <meshStandardMaterial color="#e2e8f0" metalness={0.92} roughness={0.18} />
      </mesh>

      {/* Porte-Cochere Rounded Canopy + Twin Entry Columns */}
      <mesh position={[0, 1.55, 4.9]} geometry={shapes.canopy} castShadow>
        <meshStandardMaterial
          color="#1e293b"
          emissive="#f59e0b"
          emissiveIntensity={isSelected ? 0.52 : 0.24}
          metalness={0.78}
          roughness={0.26}
        />
      </mesh>
      {[-1.7, 1.7].map((cx, idx) => (
        <mesh key={idx} position={[cx, 0.78, 5.4]}>
          <cylinderGeometry args={[0.12, 0.14, 1.56, 10]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.22} />
        </mesh>
      ))}

      {/* Selection Ground Beacon Ring */}
      {(isSelected || isHovered) && (
        <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[5.2, 5.85, 48]} />
          <meshBasicMaterial color={hotel.accentColor} side={THREE.DoubleSide} />
        </mesh>
      )}
    </group>
  );
}

export function HotelCityScene({
  hotels,
  selectedHotelId,
  atmosphere,
  onSelectHotel,
  onHoverHotel,
}: HotelCitySceneProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const palette = ATMOSPHERE_PALETTES[atmosphere];

  const roadX = useMemo(() => createRoadAsphaltTexture(), []);
  const roadZ = useMemo(() => createRoadAsphaltTexture(), []);
  const stoneTex = useMemo(() => createStonePavingTexture(), []);
  const waterBump = useMemo(() => createWaterRippleBumpTexture(), []);
  const bgFacade = useMemo(
    () =>
      createFacadePbrTextures({
        baseHex: '#0c1524',
        mullionHex: '#1b2638',
        warmTint: '#e2e8f0',
        coolTint: '#60a5fa',
        litProbability: 0.34,
        seed: 91,
        repeatX: 1,
        repeatY: 2,
      }),
    []
  );

  // Pre-build sculpted surrounding tower geometries & plaza block slabs once
  const cityGeoms = useMemo(() => {
    const sidewalk = createRoundedTowerGeometry(19.5, 19.5, 0.14, 2.2, 0.04);
    const towerGeoms = SURROUNDING_TOWERS.map((t) => {
      if (t.kind === 'cylinder') {
        const g = new THREE.CylinderGeometry(t.w * 0.48, t.w * 0.54, t.h, 24);
        g.translate(0, t.h / 2, 0);
        return g;
      }
      if (t.kind === 'chamfer') {
        return createChamferedTowerGeometry(t.w, t.d, t.h, 1.1, 0.12);
      }
      return createRoundedTowerGeometry(t.w, t.d, t.h, 1.1, 0.12);
    });
    return { sidewalk, towerGeoms };
  }, []);

  useEffect(() => {
    return () => {
      roadX.dispose();
      roadZ.dispose();
      stoneTex.dispose();
      waterBump.dispose();
      bgFacade.dispose();
      cityGeoms.sidewalk.dispose();
      cityGeoms.towerGeoms.forEach((g) => g.dispose());
    };
  }, [roadX, roadZ, stoneTex, waterBump, bgFacade, cityGeoms]);

  const cameraPreset = useMemo(() => {
    const selected = hotels.find((h) => h.hotelId === selectedHotelId);
    if (selected) {
      const { x, z } = selected.coordinates;
      const inwardX = x > 0 ? x - 16 : x + 16;
      const inwardZ = z > 0 ? z - 16 : z + 16;
      return {
        position: [inwardX, 15, inwardZ] as [number, number, number],
        target: [x, selected.towerHeight * 0.44, z] as [number, number, number],
      };
    }
    return {
      position: [28, 24, 30] as [number, number, number],
      target: [-4, 6.5, -2] as [number, number, number],
    };
  }, [hotels, selectedHotelId]);

  return (
    <NexoraCanvasShell
      testId="hotel-3d-canvas"
      cameraPreset={cameraPreset}
      fov={46}
      animated
      minDistance={12}
      maxDistance={85}
      fallbackTitle="NEXORA 3D City Skyline"
    >
      <color attach="background" args={[palette.bg]} />
      <fog attach="fog" args={[palette.fog, 48, 145]} />

      <hemisphereLight args={[palette.hemiSky, palette.hemiGround, palette.hemiIntensity]} />
      <directionalLight
        position={[32, 48, 26]}
        intensity={palette.keyIntensity}
        color={palette.keyColor}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-40}
        shadow-camera-right={40}
        shadow-camera-top={40}
        shadow-camera-bottom={-40}
        shadow-bias={-0.0005}
      />
      <directionalLight position={[-28, 22, -24]} intensity={0.62} color="#38bdf8" />

      {/* Ground Terrain */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[240, 240]} />
        <meshStandardMaterial color="#0b111c" roughness={0.94} metalness={0.04} />
      </mesh>

      {/* Rounded Travertine Stone Urban Blocks */}
      {[
        [-14.2, -14.2],
        [14.2, -14.2],
        [-14.2, 14.2],
        [14.2, 14.2],
      ].map(([bx, bz], i) => (
        <mesh key={i} position={[bx, 0.01, bz]} geometry={cityGeoms.sidewalk} receiveShadow>
          <meshStandardMaterial map={stoneTex} roughness={0.78} metalness={0.08} />
        </mesh>
      ))}

      {/* Central Sculpted Fountain Roundabout */}
      <group position={[0, 0.02, 0]}>
        <mesh receiveShadow>
          <cylinderGeometry args={[3.7, 3.9, 0.28, 36]} />
          <meshStandardMaterial color="#334155" roughness={0.55} metalness={0.35} />
        </mesh>
        <mesh position={[0, 0.16, 0]}>
          <cylinderGeometry args={[3.25, 3.25, 0.06, 36]} />
          <meshPhysicalMaterial
            color="#0e4a5c"
            bumpMap={waterBump}
            bumpScale={0.03}
            metalness={0.2}
            roughness={0.06}
            clearcoat={1}
          />
        </mesh>
        <mesh position={[0, 0.6, 0]}>
          <cylinderGeometry args={[0.38, 0.58, 1.0, 20]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.8} roughness={0.24} />
        </mesh>
        <mesh position={[0, 1.15, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.95, 0.08, 10, 28]} />
          <meshStandardMaterial color="#38bdf8" emissive="#14b8a6" emissiveIntensity={1.2} />
        </mesh>
      </group>

      {/* Asphalt Avenues with Aggregate Bump */}
      <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[8.8, 128]} />
        <meshStandardMaterial
          map={roadZ.map}
          bumpMap={roadZ.bumpMap}
          bumpScale={0.03}
          roughness={0.74}
          metalness={0.1}
        />
      </mesh>
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, Math.PI / 2]} receiveShadow>
        <planeGeometry args={[8.8, 128]} />
        <meshStandardMaterial
          map={roadX.map}
          bumpMap={roadX.bumpMap}
          bumpScale={0.03}
          roughness={0.74}
          metalness={0.1}
        />
      </mesh>

      {/* Sculpted Skyline Towers */}
      {SURROUNDING_TOWERS.map((t, idx) => (
        <group key={idx} position={[t.x, 0, t.z]}>
          <mesh geometry={cityGeoms.towerGeoms[idx]} castShadow receiveShadow>
            <meshStandardMaterial
              map={bgFacade.map}
              roughnessMap={bgFacade.roughnessMap}
              bumpMap={bgFacade.bumpMap}
              bumpScale={0.03}
              emissiveMap={bgFacade.map}
              emissive="#e2e8f0"
              emissiveIntensity={palette.windowEmissive * 0.62}
              metalness={0.62}
              roughness={0.32}
            />
          </mesh>
          <mesh position={[0, t.h + 0.45, 0]}>
            <cylinderGeometry args={[t.w * 0.34, t.w * 0.38, 0.9, 16]} />
            <meshStandardMaterial color="#1e293b" metalness={0.75} roughness={0.3} />
          </mesh>
        </group>
      ))}

      {/* 4 Interactive Signature Hotel Towers */}
      {hotels.map((hotel) => (
        <InteractiveHotelTower
          key={hotel.hotelId}
          hotel={hotel}
          isSelected={selectedHotelId === hotel.hotelId}
          isHovered={hoveredId === hotel.hotelId}
          windowEmissive={palette.windowEmissive}
          onHover={(h) => {
            setHoveredId(h ? h.hotelId : null);
            onHoverHotel?.(h);
          }}
          onSelect={onSelectHotel}
        />
      ))}

      <UrbanLandscaping lampEmissive={palette.streetLampEmissive} />
      <AnimatedTraffic atmosphere={atmosphere} />
    </NexoraCanvasShell>
  );
}
