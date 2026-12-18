import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { TrainCoach, TrainSeat } from '../../types/booking';
import {
  createBulletNoseGeometry,
  createRoundedTowerGeometry,
  createTrainCoachShellGeometry,
  createTrainReclinerGeometry,
} from '../../utils/proceduralGeometry';
import {
  createFabricGrainBumpTexture,
  createRailwayBallastTexture,
  createTrainSideWindowTexture,
  createWaterRippleBumpTexture,
} from '../../utils/webgl';
import { NexoraCanvasShell } from './NexoraCanvasShell';

interface TrainJourneySceneProps {
  viewMode: 'exterior' | 'interior';
  coaches: TrainCoach[];
  selectedCoachId: string;
  seats: TrainSeat[];
  selectedSeatIds: string[];
  onSelectCoach: (coachId: string, enterInterior?: boolean) => void;
  onToggleSeat: (seat: TrainSeat) => void;
  onHoverSeat?: (seat: TrainSeat | null) => void;
}

const SEAT_COLORS = {
  available: '#14b8a6',
  selected: '#38bdf8',
  reserved: '#f59e0b',
  sold: '#334155',
} as const;

function ExteriorRailwayWorld({
  coaches,
  selectedCoachId,
  onSelectCoach,
}: {
  coaches: TrainCoach[];
  selectedCoachId: string;
  onSelectCoach: (coachId: string, enterInterior?: boolean) => void;
}) {
  const trainGroupRef = useRef<THREE.Group>(null);
  const ballast = useMemo(() => createRailwayBallastTexture(), []);
  const livery = useMemo(() => createTrainSideWindowTexture(), []);
  const waterBump = useMemo(() => createWaterRippleBumpTexture(), []);
  const bulletNoseGeom = useMemo(() => createBulletNoseGeometry(), []);
  const coachShellGeom = useMemo(() => createTrainCoachShellGeometry(7.9), []);

  useEffect(() => {
    return () => {
      ballast.dispose();
      livery.dispose();
      waterBump.dispose();
      bulletNoseGeom.dispose();
      coachShellGeom.dispose();
    };
  }, [ballast, livery, waterBump, bulletNoseGeom, coachShellGeom]);

  const gantryXPositions = useMemo(() => [-48, -32, -16, 0, 16, 32, 48], []);
  const pierXPositions = useMemo(() => [-56, -42, -28, -14, 0, 14, 28, 42, 56], []);

  const treePositions = useMemo(
    () => [
      [-42, -14], [-34, -18], [-22, -13], [-10, -16], [8, -14], [22, -17], [38, -14],
      [-40, 15], [-26, 17], [-12, 14], [12, 16], [28, 15], [44, 17],
    ],
    []
  );

  useFrame(({ clock }) => {
    if (!trainGroupRef.current) return;
    const t = clock.getElapsedTime();
    const offset = Math.sin(t * 0.28) * 10 - 2;
    trainGroupRef.current.position.x = offset;
  });

  return (
    <group>
      <color attach="background" args={['#091324']} />
      <fog attach="fog" args={['#0b162a', 48, 140]} />

      <hemisphereLight args={['#7dd3fc', '#0f172a', 1.02]} />
      <directionalLight
        position={[24, 34, 20]}
        intensity={1.85}
        color="#fde68a"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0005}
      />
      <directionalLight position={[-20, 15, -20]} intensity={0.7} color="#38bdf8" />

      {/* Valley & Coastal Terrain */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.6, 0]} receiveShadow>
        <planeGeometry args={[280, 280]} />
        <meshStandardMaterial color="#0b1523" roughness={0.94} />
      </mesh>

      {/* Rolling Coastal Hills along South/North horizon */}
      {[
        [-38, -1.8, -58, 28, 5.5],
        [24, -1.8, -64, 34, 7.0],
        [-24, -1.8, 42, 26, 4.8],
        [36, -1.8, 46, 30, 5.6],
      ].map(([hx, hy, hz, hr, hh], idx) => (
        <mesh key={idx} position={[hx, hy, hz]} scale={[1.4, hh / hr, 1]}>
          <sphereGeometry args={[hr, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#112032" roughness={0.9} />
        </mesh>
      ))}

      {/* Reflective Rippled Coastal Water Basin */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.25, -45]}>
        <planeGeometry args={[280, 76]} />
        <meshPhysicalMaterial
          color="#0c344d"
          bumpMap={waterBump}
          bumpScale={0.04}
          roughness={0.12}
          metalness={0.38}
          clearcoat={0.9}
        />
      </mesh>

      {/* Elevated Concrete Railway Viaduct Deck + Support Piers */}
      <mesh position={[0, -0.45, 0]} receiveShadow>
        <boxGeometry args={[210, 0.85, 6.4]} />
        <meshStandardMaterial color="#1e293b" roughness={0.82} />
      </mesh>
      {/* Viaduct concrete side parapets */}
      {[-3.05, 3.05].map((pz, idx) => (
        <mesh key={idx} position={[0, 0.16, pz]}>
          <boxGeometry args={[210, 0.45, 0.25]} />
          <meshStandardMaterial color="#334155" roughness={0.75} />
        </mesh>
      ))}
      {pierXPositions.map((px, idx) => (
        <mesh key={idx} position={[px, -1.65, 0]}>
          <cylinderGeometry args={[0.85, 1.15, 2.2, 12]} />
          <meshStandardMaterial color="#1e293b" roughness={0.85} />
        </mesh>
      ))}

      {/* Crushed Ballast & Prestressed Concrete Sleepers */}
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, Math.PI / 2]} receiveShadow>
        <planeGeometry args={[3.5, 210]} />
        <meshStandardMaterial map={ballast.map} bumpMap={ballast.bumpMap} bumpScale={0.04} roughness={0.88} />
      </mesh>

      {/* Twin Steel Rails */}
      {[-0.85, 0.85].map((rz, idx) => (
        <mesh key={idx} position={[0, 0.14, rz]}>
          <boxGeometry args={[210, 0.13, 0.11]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.94} roughness={0.18} />
        </mesh>
      ))}

      {/* Overhead Catenary Gantries & Horizontal Contact Wire */}
      <mesh position={[0, 4.95, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.025, 0.025, 200, 6]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.9} roughness={0.2} />
      </mesh>
      {gantryXPositions.map((gx, i) => (
        <group key={i} position={[gx, 0, 0]}>
          <mesh position={[0, 2.7, -2.75]}>
            <cylinderGeometry args={[0.1, 0.14, 5.4, 8]} />
            <meshStandardMaterial color="#475569" metalness={0.82} roughness={0.32} />
          </mesh>
          <mesh position={[0, 2.7, 2.75]}>
            <cylinderGeometry args={[0.1, 0.14, 5.4, 8]} />
            <meshStandardMaterial color="#475569" metalness={0.82} roughness={0.32} />
          </mesh>
          <mesh position={[0, 5.2, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.1, 0.1, 5.8, 8]} />
            <meshStandardMaterial color="#64748b" metalness={0.85} roughness={0.28} />
          </mesh>
        </group>
      ))}

      {/* Arched Steel & Glass Station Platform Canopy */}
      <group position={[-26, 0, 6.6]}>
        <mesh position={[0, 0.35, 0]} receiveShadow>
          <boxGeometry args={[30, 0.7, 6.2]} />
          <meshStandardMaterial color="#1e293b" roughness={0.75} />
        </mesh>
        {/* Tactile platform safety strip */}
        <mesh position={[0, 0.71, -2.85]}>
          <boxGeometry args={[30, 0.02, 0.32]} />
          <meshStandardMaterial color="#eab308" roughness={0.6} />
        </mesh>
        {[-11, 0, 11].map((px, pIdx) => (
          <mesh key={pIdx} position={[px, 2.5, 1.4]}>
            <cylinderGeometry args={[0.18, 0.24, 4.2, 12]} />
            <meshStandardMaterial color="#64748b" metalness={0.88} roughness={0.24} />
          </mesh>
        ))}
        {/* Curved wing canopy */}
        <mesh position={[0, 4.65, 0]} rotation={[0.1, 0, Math.PI / 2]}>
          <cylinderGeometry args={[3.9, 3.9, 30, 16, 1, true, -Math.PI / 3, (Math.PI * 2) / 3]} />
          <meshPhysicalMaterial
            color="#1e3a5f"
            metalness={0.45}
            roughness={0.18}
            transparent
            opacity={0.75}
            side={THREE.DoubleSide}
          />
        </mesh>
        <mesh position={[0, 4.28, -3.2]}>
          <boxGeometry args={[29.5, 0.14, 0.16]} />
          <meshStandardMaterial color="#14b8a6" emissive="#14b8a6" emissiveIntensity={1.25} />
        </mesh>
      </group>

      {/* Organic Coastal Trees */}
      {treePositions.map(([tx, tz], i) => (
        <group key={i} position={[tx, -2.6, tz]}>
          <mesh position={[0, 1.2, 0]}>
            <cylinderGeometry args={[0.14, 0.24, 2.4, 8]} />
            <meshStandardMaterial color="#4a3525" roughness={0.92} />
          </mesh>
          <mesh position={[0, 2.7, 0]}>
            <dodecahedronGeometry args={[1.15, 1]} />
            <meshStandardMaterial color="#1b4d3e" roughness={0.84} />
          </mesh>
          <mesh position={[0.4, 3.3, -0.2]}>
            <dodecahedronGeometry args={[0.85, 1]} />
            <meshStandardMaterial color="#24634f" roughness={0.82} />
          </mesh>
        </group>
      ))}

      {/* Streamlined Moving High-Speed Bullet Train */}
      <group ref={trainGroupRef} position={[-2, 0.22, 0]}>
        {/* Sculpted Lofted Aerodynamic Bullet Nose (Lead +X) */}
        <group position={[15.9, 0, 0]}>
          <mesh geometry={bulletNoseGeom} castShadow receiveShadow>
            <meshPhysicalMaterial
              color="#e2e8f0"
              metalness={0.85}
              roughness={0.16}
              clearcoat={1}
              clearcoatRoughness={0.08}
            />
          </mesh>
          {/* Wrap-around dark cockpit windshield */}
          <mesh position={[1.42, 1.56, 0]} rotation={[0, 0, -0.22]} scale={[1.38, 0.42, 0.88]}>
            <sphereGeometry args={[0.94, 18, 12]} />
            <meshPhysicalMaterial color="#070d18" metalness={0.35} roughness={0.05} clearcoat={1} />
          </mesh>
          {/* Teal nose stripe */}
          <mesh position={[2.25, 0.88, 0]} rotation={[0, 0, -0.22]}>
            <boxGeometry args={[3.3, 0.14, 1.78]} />
            <meshStandardMaterial color="#14b8a6" emissive="#14b8a6" emissiveIntensity={0.48} />
          </mesh>
          {/* Recessed Dual LED Projector Headlights */}
          {[0.54, -0.54].map((hz, hIdx) => (
            <mesh key={hIdx} position={[4.25, 0.72, hz]}>
              <sphereGeometry args={[0.13, 12, 12]} />
              <meshStandardMaterial color="#fef9c3" emissive="#fde047" emissiveIntensity={2.6} />
            </mesh>
          ))}
        </group>

        {/* Rear Tail Nose (-X) */}
        <group position={[-17.1, 0, 0]} rotation={[0, Math.PI, 0]}>
          <mesh geometry={bulletNoseGeom} castShadow receiveShadow>
            <meshPhysicalMaterial color="#e2e8f0" metalness={0.85} roughness={0.16} clearcoat={1} />
          </mesh>
          {[0.58, -0.58].map((hz, hIdx) => (
            <mesh key={hIdx} position={[4.15, 0.72, hz]}>
              <sphereGeometry args={[0.11, 10, 10]} />
              <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={2.0} />
            </mesh>
          ))}
        </group>

        {/* 4 Clickable Curved Extruded Coaches + Bogies & Flanged Steel Wheels */}
        {coaches.map((coach, idx) => {
          const cx = 12 - idx * 8.4;
          const isSelected = coach.coachId === selectedCoachId;
          return (
            <group
              key={coach.coachId}
              position={[cx, 0, 0]}
              onClick={(e) => {
                e.stopPropagation();
                onSelectCoach(coach.coachId, true);
              }}
              onPointerOver={(e) => {
                e.stopPropagation();
                document.body.style.cursor = 'pointer';
              }}
              onPointerOut={() => {
                document.body.style.cursor = 'default';
              }}
            >
              {/* Curved Fuselage Coach Shell with High-Res Window Livery */}
              <mesh geometry={coachShellGeom} castShadow receiveShadow>
                <meshPhysicalMaterial
                  map={livery.map}
                  emissiveMap={livery.emissiveMap}
                  emissive="#fef3c7"
                  emissiveIntensity={isSelected ? 0.95 : 0.68}
                  metalness={0.78}
                  roughness={0.2}
                  clearcoat={0.85}
                />
              </mesh>

              {/* Selected coach glowing teal under-skirt trim */}
              <mesh position={[0, 0.44, 0]}>
                <boxGeometry args={[7.85, 0.14, 2.48]} />
                <meshStandardMaterial
                  color={isSelected ? '#38bdf8' : '#0f766e'}
                  emissive={isSelected ? '#38bdf8' : '#14b8a6'}
                  emissiveIntensity={isSelected ? 0.85 : 0.2}
                />
              </mesh>

              {/* Streamlined Rooftop HVAC Fairing Pod */}
              <mesh position={[0, 2.6, 0]} rotation={[0, 0, Math.PI / 2]}>
                <capsuleGeometry args={[0.24, 3.8, 6, 12]} />
                <meshStandardMaterial color="#475569" metalness={0.78} roughness={0.28} />
              </mesh>

              {/* Articulated Pantograph on Coach 2 */}
              {idx === 1 && (
                <group position={[0, 2.75, 0]}>
                  <mesh position={[-0.35, 0.65, 0]} rotation={[0, 0, -0.55]}>
                    <cylinderGeometry args={[0.03, 0.04, 1.5, 6]} />
                    <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.2} />
                  </mesh>
                  <mesh position={[0.35, 1.45, 0]} rotation={[0, 0, 0.65]}>
                    <cylinderGeometry args={[0.03, 0.03, 1.5, 6]} />
                    <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.2} />
                  </mesh>
                  <mesh position={[0, 2.0, 0]}>
                    <boxGeometry args={[0.14, 0.06, 1.25]} />
                    <meshStandardMaterial color="#94a3b8" metalness={0.9} roughness={0.2} />
                  </mesh>
                </group>
              )}

              {/* Inter-car rubber accordion gangway bellows */}
              {idx < coaches.length - 1 && (
                <mesh position={[-4.2, 1.35, 0]}>
                  <boxGeometry args={[0.62, 1.85, 2.05]} />
                  <meshStandardMaterial color="#0f172a" roughness={0.85} />
                </mesh>
              )}

              {/* Twin Bogies with 4 Flanged Steel Wheels each */}
              {[-2.5, 2.5].map((bx, bIdx) => (
                <group key={bIdx} position={[bx, 0.22, 0]}>
                  <mesh>
                    <boxGeometry args={[1.9, 0.26, 1.55]} />
                    <meshStandardMaterial color="#111827" roughness={0.68} metalness={0.65} />
                  </mesh>
                  {[-0.62, 0.62].map((wx, wIdx) => (
                    <group key={wIdx} position={[wx, -0.06, 0]}>
                      {[-0.84, 0.84].map((wz, zIdx) => (
                        <mesh key={zIdx} position={[0, 0, wz]} rotation={[Math.PI / 2, 0, 0]}>
                          <cylinderGeometry args={[0.24, 0.24, 0.08, 16]} />
                          <meshStandardMaterial color="#94a3b8" metalness={0.92} roughness={0.22} />
                        </mesh>
                      ))}
                    </group>
                  ))}
                </group>
              ))}
            </group>
          );
        })}
      </group>
    </group>
  );
}

function CoachInteriorSeat({
  seat,
  position,
  isSelected,
  geoms,
  fabricBump,
  onToggle,
  onHoverSeat,
}: {
  seat: TrainSeat;
  position: [number, number, number];
  isSelected: boolean;
  geoms: {
    cushionGeom: THREE.BufferGeometry;
    backrestGeom: THREE.BufferGeometry;
    headrestGeom: THREE.BufferGeometry;
  };
  fabricBump: THREE.CanvasTexture;
  onToggle: (seat: TrainSeat) => void;
  onHoverSeat?: (seat: TrainSeat | null) => void;
}) {
  const [hovered, setHovered] = useState(false);
  const status = isSelected ? 'selected' : seat.status;
  const color = SEAT_COLORS[status];
  const interactive = seat.status === 'available' || isSelected;

  return (
    <group
      position={[position[0], position[1] + (isSelected ? 0.08 : 0), position[2]]}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        onHoverSeat?.(seat);
        document.body.style.cursor = interactive ? 'pointer' : 'not-allowed';
      }}
      onPointerOut={() => {
        setHovered(false);
        onHoverSeat?.(null);
        document.body.style.cursor = 'default';
      }}
      onClick={(e) => {
        e.stopPropagation();
        onToggle(seat);
      }}
    >
      {/* Brushed steel pedestal */}
      <mesh position={[0, 0.16, 0]}>
        <cylinderGeometry args={[0.1, 0.17, 0.32, 12]} />
        <meshStandardMaterial color="#334155" metalness={0.85} roughness={0.3} />
      </mesh>
      {/* Contoured sculpted seat cushion */}
      <mesh geometry={geoms.cushionGeom} position={[0, 0.28, 0.02]} castShadow>
        <meshStandardMaterial
          color={color}
          bumpMap={fabricBump}
          bumpScale={0.015}
          emissive={isSelected || hovered ? color : '#000000'}
          emissiveIntensity={isSelected ? 0.55 : hovered && interactive ? 0.35 : 0}
          roughness={0.44}
          metalness={0.14}
        />
      </mesh>
      {/* Ergonomic lumbar contoured backrest */}
      <mesh geometry={geoms.backrestGeom} position={[0, 0.38, -0.2]} rotation={[-0.14, 0, 0]} castShadow>
        <meshStandardMaterial
          color={color}
          bumpMap={fabricBump}
          bumpScale={0.015}
          emissive={isSelected ? color : '#000000'}
          emissiveIntensity={isSelected ? 0.45 : 0}
          roughness={0.46}
        />
      </mesh>
      {/* Winged leather headrest */}
      <mesh geometry={geoms.headrestGeom} position={[0, 1.22, -0.3]} rotation={[-0.1, 0, 0]}>
        <meshStandardMaterial color="#e2e8f0" roughness={0.48} metalness={0.08} />
      </mesh>
      {/* Sculpted curved armrests */}
      {[-0.27, 0.27].map((ax, idx) => (
        <mesh key={idx} position={[ax, 0.56, -0.02]} rotation={[Math.PI / 2, 0, 0]}>
          <capsuleGeometry args={[0.035, 0.38, 6, 8]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.86} roughness={0.22} />
        </mesh>
      ))}
    </group>
  );
}

function CoachInteriorCabin({
  seats,
  selectedSeatIds,
  onToggleSeat,
  onHoverSeat,
}: {
  seats: TrainSeat[];
  selectedSeatIds: string[];
  onToggleSeat: (seat: TrainSeat) => void;
  onHoverSeat?: (seat: TrainSeat | null) => void;
}) {
  const rowIndices = [1, 2, 3, 4, 5, 6];
  const reclinerGeoms = useMemo(() => createTrainReclinerGeometry(), []);
  const suitcaseGeom = useMemo(() => createRoundedTowerGeometry(0.36, 0.56, 0.24, 0.08, 0.03), []);
  const fabricBump = useMemo(() => createFabricGrainBumpTexture(), []);

  useEffect(() => {
    return () => {
      reclinerGeoms.cushionGeom.dispose();
      reclinerGeoms.backrestGeom.dispose();
      reclinerGeoms.headrestGeom.dispose();
      suitcaseGeom.dispose();
      fabricBump.dispose();
    };
  }, [reclinerGeoms, suitcaseGeom, fabricBump]);

  return (
    <group>
      <color attach="background" args={['#09111f']} />
      <fog attach="fog" args={['#09111f', 26, 75]} />

      <hemisphereLight args={['#fef3c7', '#0f172a', 1.25]} />
      <directionalLight position={[4, 8, 6]} intensity={1.45} color="#fff7ed" />
      <pointLight position={[0, 2.7, -4]} intensity={2.2} distance={14} color="#fde68a" />
      <pointLight position={[0, 2.7, 4]} intensity={2.2} distance={14} color="#fde68a" />

      {/* Exterior twilight ocean & coastal ridge visible through panoramic windows */}
      {[-5.5, 5.5].map((sx, idx) => (
        <mesh key={idx} position={[sx, 1.4, 0]} rotation={[0, sx > 0 ? -Math.PI / 2 : Math.PI / 2, 0]}>
          <planeGeometry args={[28, 8]} />
          <meshBasicMaterial color="#0f2942" />
        </mesh>
      ))}

      {/* Carpeted floor & illuminated central aisle runner */}
      <mesh position={[0, 0, 0]} receiveShadow>
        <boxGeometry args={[3.5, 0.14, 15.8]} />
        <meshStandardMaterial color="#182233" bumpMap={fabricBump} bumpScale={0.015} roughness={0.88} />
      </mesh>
      <mesh position={[0, 0.08, 0]}>
        <boxGeometry args={[0.88, 0.02, 15.4]} />
        <meshStandardMaterial color="#0f766e" bumpMap={fabricBump} bumpScale={0.01} roughness={0.85} />
      </mesh>
      {[-0.44, 0.44].map((gx, idx) => (
        <mesh key={idx} position={[gx, 0.085, 0]}>
          <boxGeometry args={[0.025, 0.015, 15.2]} />
          <meshStandardMaterial color="#38bdf8" emissive="#14b8a6" emissiveIntensity={1.2} />
        </mesh>
      ))}

      {/* Curved Vaulted Cabin Fuselage Arch Shell */}
      <mesh position={[0, 1.35, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[1.92, 1.92, 15.8, 28, 1, true, -Math.PI * 0.48, Math.PI * 0.96]} />
        <meshStandardMaterial color="#1f293b" roughness={0.45} metalness={0.25} side={THREE.BackSide} />
      </mesh>

      {/* Curved Side Dado Panels, Panoramic Windows & Overhead Luggage Racks */}
      {[-1.72, 1.72].map((wx, sideIdx) => (
        <group key={sideIdx} position={[wx, 0, 0]}>
          {/* Rounded lower cabin trim panel */}
          <mesh position={[0, 0.55, 0]}>
            <boxGeometry args={[0.14, 1.0, 15.8]} />
            <meshStandardMaterial color="#1e293b" roughness={0.55} />
          </mesh>
          {/* Curved luggage rack beam + aluminum rail */}
          <mesh position={[sideIdx === 0 ? 0.34 : -0.34, 2.15, 0]}>
            <boxGeometry args={[0.62, 0.05, 14.6]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.88} roughness={0.22} />
          </mesh>
          <mesh position={[sideIdx === 0 ? 0.62 : -0.62, 2.22, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.025, 0.025, 14.6, 8]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.92} roughness={0.18} />
          </mesh>
          {/* Beveled Rounded Hardshell Suitcases */}
          {[-4.2, 0.8, 4.6].map((lz, lIdx) => (
            <mesh
              key={lIdx}
              geometry={suitcaseGeom}
              position={[sideIdx === 0 ? 0.34 : -0.34, 2.18, lz]}
            >
              <meshPhysicalMaterial
                color={lIdx % 2 === 0 ? '#475569' : '#0f766e'}
                roughness={0.32}
                metalness={0.4}
                clearcoat={0.5}
              />
            </mesh>
          ))}
          {/* Panoramic Window Bays & Tapered Mullions */}
          {rowIndices.map((r) => {
            const wz = (r - 3.5) * 2.2;
            return (
              <group key={r} position={[0, 1.48, wz]}>
                <mesh>
                  <boxGeometry args={[0.06, 0.92, 1.68]} />
                  <meshPhysicalMaterial
                    color="#1e3a5f"
                    emissive="#1d4ed8"
                    emissiveIntensity={0.24}
                    roughness={0.06}
                    transparent
                    opacity={0.44}
                  />
                </mesh>
                <mesh position={[0, 0, 1.06]}>
                  <cylinderGeometry args={[0.09, 0.12, 1.18, 10]} />
                  <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.42} />
                </mesh>
              </group>
            );
          })}
        </group>
      ))}

      {/* Twin Recessed Ceiling Cove LED Light Strips */}
      {[-0.56, 0.56].map((lx, idx) => (
        <mesh key={idx} position={[lx, 2.86, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.045, 0.045, 14.8, 8]} />
          <meshStandardMaterial color="#fef3c7" emissive="#fde68a" emissiveIntensity={1.65} />
        </mesh>
      ))}

      {/* Forward Bulkhead Doorway & Route Header Display */}
      <mesh position={[0, 1.45, -7.75]}>
        <boxGeometry args={[3.5, 2.9, 0.14]} />
        <meshStandardMaterial color="#162032" roughness={0.55} />
      </mesh>
      <mesh position={[0, 2.32, -7.66]}>
        <boxGeometry args={[1.15, 0.24, 0.04]} />
        <meshStandardMaterial color="#0f172a" emissive="#14b8a6" emissiveIntensity={0.75} />
      </mesh>

      {/* 24 Interactive Ergonomic Train Recliners */}
      {seats.map((seat) => {
        const colOffsets: Record<TrainSeat['column'], number> = {
          A: -1.16,
          B: -0.62,
          C: 0.62,
          D: 1.16,
        };
        const x = colOffsets[seat.column];
        const z = (seat.rowNumber - 3.5) * 2.15;
        return (
          <CoachInteriorSeat
            key={seat.seatId}
            seat={seat}
            position={[x, 0.08, z]}
            isSelected={selectedSeatIds.includes(seat.seatId)}
            geoms={reclinerGeoms}
            fabricBump={fabricBump}
            onToggle={onToggleSeat}
            onHoverSeat={onHoverSeat}
          />
        );
      })}
    </group>
  );
}

export function TrainJourneyScene({
  viewMode,
  coaches,
  selectedCoachId,
  seats,
  selectedSeatIds,
  onSelectCoach,
  onToggleSeat,
  onHoverSeat,
}: TrainJourneySceneProps) {
  const cameraPreset = useMemo(() => {
    if (viewMode === 'interior') {
      return {
        position: [0.1, 2.15, 7.2] as [number, number, number],
        target: [0, 0.9, -2.5] as [number, number, number],
      };
    }
    return {
      position: [19, 10, 22] as [number, number, number],
      target: [2, 1.4, 0] as [number, number, number],
    };
  }, [viewMode]);

  return (
    <NexoraCanvasShell
      testId="train-3d-canvas"
      cameraPreset={cameraPreset}
      fov={viewMode === 'interior' ? 54 : 44}
      animated={viewMode === 'exterior'}
      minDistance={viewMode === 'interior' ? 2.5 : 10}
      maxDistance={viewMode === 'interior' ? 12 : 70}
      fallbackTitle="NEXORA High-Speed Rail 3D"
    >
      {viewMode === 'exterior' ? (
        <ExteriorRailwayWorld
          coaches={coaches}
          selectedCoachId={selectedCoachId}
          onSelectCoach={onSelectCoach}
        />
      ) : (
        <CoachInteriorCabin
          seats={seats}
          selectedSeatIds={selectedSeatIds}
          onToggleSeat={onToggleSeat}
          onHoverSeat={onHoverSeat}
        />
      )}
    </NexoraCanvasShell>
  );
}
