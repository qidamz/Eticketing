import React, { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import type { StadiumSeat, StadiumSection } from '../../types/booking';
import {
  createContinuousStadiumBowlGeometry,
  createStadiumBucketSeatGeometry,
  createStadiumRoofCanopyGeometry,
} from '../../utils/proceduralGeometry';
import {
  createFabricGrainBumpTexture,
  createStadiumBowlTierTexture,
  createStadiumPitchTexture,
} from '../../utils/webgl';
import { NexoraCanvasShell } from './NexoraCanvasShell';

interface StadiumArenaSceneProps {
  sections: StadiumSection[];
  seats: StadiumSeat[];
  selectedSectionId: string | null;
  selectedSeatIds: string[];
  onSelectSection: (sectionId: string | null) => void;
  onToggleSeat: (seat: StadiumSeat) => void;
  onHoverSeat?: (seat: StadiumSeat | null) => void;
}

const SEAT_STATUS_COLORS = {
  available: '#14b8a6',
  selected: '#38bdf8',
  reserved: '#f59e0b',
  sold: '#334155',
} as const;

function StadiumGoalsAndPitchProps() {
  return (
    <group>
      {/* Goals at North/South ends */}
      {[-15.5, 15.5].map((zPos, i) => (
        <group key={i} position={[0, 0, zPos]}>
          <mesh position={[-2.2, 0.75, 0]}>
            <cylinderGeometry args={[0.06, 0.06, 1.5, 10]} />
            <meshStandardMaterial color="#f8fafc" metalness={0.75} roughness={0.2} />
          </mesh>
          <mesh position={[2.2, 0.75, 0]}>
            <cylinderGeometry args={[0.06, 0.06, 1.5, 10]} />
            <meshStandardMaterial color="#f8fafc" metalness={0.75} roughness={0.2} />
          </mesh>
          <mesh position={[0, 1.5, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.06, 0.06, 4.46, 10]} />
            <meshStandardMaterial color="#f8fafc" metalness={0.75} roughness={0.2} />
          </mesh>
          <mesh position={[0, 0.75, zPos > 0 ? 0.55 : -0.55]}>
            <boxGeometry args={[4.3, 1.45, 1.0]} />
            <meshStandardMaterial color="#e2e8f0" transparent opacity={0.22} wireframe />
          </mesh>
        </group>
      ))}

      {/* 4 Corner Flags */}
      {[
        [-9.6, -15.5],
        [9.6, -15.5],
        [-9.6, 15.5],
        [9.6, 15.5],
      ].map(([fx, fz], idx) => (
        <group key={idx} position={[fx, 0, fz]}>
          <mesh position={[0, 0.45, 0]}>
            <cylinderGeometry args={[0.025, 0.03, 0.9, 6]} />
            <meshStandardMaterial color="#f8fafc" />
          </mesh>
          <mesh position={[0.14, 0.78, 0]}>
            <boxGeometry args={[0.28, 0.18, 0.02]} />
            <meshStandardMaterial color="#14b8a6" emissive="#14b8a6" emissiveIntensity={0.4} />
          </mesh>
        </group>
      ))}

      {/* Glass Team Dugouts along West touchline */}
      {[-5.5, 5.5].map((dz, idx) => (
        <group key={idx} position={[-12.6, 0, dz]}>
          <mesh position={[0, 0.5, 0]}>
            <boxGeometry args={[1.1, 1.0, 4.2]} />
            <meshPhysicalMaterial color="#1e3a5f" roughness={0.1} metalness={0.2} transparent opacity={0.55} />
          </mesh>
          <mesh position={[0.15, 1.04, 0]} rotation={[0, 0, -0.18]}>
            <boxGeometry args={[1.4, 0.08, 4.3]} />
            <meshStandardMaterial color="#38bdf8" metalness={0.75} roughness={0.25} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function InteractiveBucketSeatMesh({
  seat,
  position,
  isSelected,
  panGeom,
  backGeom,
  fabricBump,
  onToggle,
  onHoverSeat,
}: {
  seat: StadiumSeat;
  position: [number, number, number];
  isSelected: boolean;
  panGeom: THREE.BufferGeometry;
  backGeom: THREE.BufferGeometry;
  fabricBump: THREE.CanvasTexture;
  onToggle: (seat: StadiumSeat) => void;
  onHoverSeat?: (seat: StadiumSeat | null) => void;
}) {
  const [hovered, setHovered] = useState(false);
  const effectiveStatus = isSelected ? 'selected' : seat.status;
  const color = SEAT_STATUS_COLORS[effectiveStatus];
  const isInteractive = seat.status === 'available' || isSelected;

  return (
    <group
      position={[position[0], position[1] + (isSelected ? 0.14 : 0), position[2]]}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        onHoverSeat?.(seat);
        document.body.style.cursor = isInteractive ? 'pointer' : 'not-allowed';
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
      {/* Steel riser bracket */}
      <mesh position={[0, 0.05, -0.06]}>
        <cylinderGeometry args={[0.04, 0.05, 0.14, 8]} />
        <meshStandardMaterial color="#475569" metalness={0.85} roughness={0.3} />
      </mesh>
      {/* Sculpted curved seat pan */}
      <mesh geometry={panGeom} position={[0, 0.12, 0]} castShadow>
        <meshStandardMaterial
          color={color}
          bumpMap={fabricBump}
          bumpScale={0.015}
          emissive={isSelected || hovered ? color : '#000000'}
          emissiveIntensity={isSelected ? 0.72 : hovered && isInteractive ? 0.45 : 0}
          roughness={0.36}
          metalness={0.18}
        />
      </mesh>
      {/* Molded bucket backrest facing +Z pitch */}
      <mesh geometry={backGeom} position={[0, 0.34, -0.19]} rotation={[0.12, 0, 0]} castShadow>
        <meshStandardMaterial
          color={color}
          bumpMap={fabricBump}
          bumpScale={0.015}
          emissive={isSelected ? color : '#000000'}
          emissiveIntensity={isSelected ? 0.55 : 0}
          roughness={0.38}
          metalness={0.18}
        />
      </mesh>
    </group>
  );
}

function StadiumSectionBlock({
  section,
  sectionSeats,
  isFocused,
  selectedSeatIds,
  panGeom,
  backGeom,
  fabricBump,
  onSelectSection,
  onToggleSeat,
  onHoverSeat,
}: {
  section: StadiumSection;
  sectionSeats: StadiumSeat[];
  isFocused: boolean;
  selectedSeatIds: string[];
  panGeom: THREE.BufferGeometry;
  backGeom: THREE.BufferGeometry;
  fabricBump: THREE.CanvasTexture;
  onSelectSection: (sectionId: string) => void;
  onToggleSeat: (seat: StadiumSeat) => void;
  onHoverSeat?: (seat: StadiumSeat | null) => void;
}) {
  const rowCount = section.rows;
  const cols = section.seatsPerRow;

  const seatPositions = useMemo(() => {
    const map = new Map<string, [number, number, number]>();
    sectionSeats.forEach((seat, idx) => {
      const r = Math.floor(idx / cols);
      const c = idx % cols;
      const x = (c - (cols - 1) / 2) * 0.96;
      const y = 0.52 + r * 0.65;
      const z = ((rowCount - 1) / 2 - r) * 1.1;
      map.set(seat.seatId, [x, y, z]);
    });
    return map;
  }, [sectionSeats, cols, rowCount]);

  return (
    <group position={section.position3D} rotation={[0, section.rotationY, 0]}>
      {/* Stepped Concrete Seating Risers (instead of a single flat box!) */}
      {[0, 1, 2, 3].map((r) => (
        <mesh
          key={r}
          position={[0, 0.1 + r * 0.34, ((rowCount - 1) / 2 - r) * 1.1]}
          receiveShadow
          onClick={(e) => {
            e.stopPropagation();
            onSelectSection(section.sectionId);
          }}
        >
          <boxGeometry args={[9.2, 0.5 + r * 0.62, 1.2]} />
          <meshStandardMaterial
            color={isFocused ? '#1e293b' : '#131c2e'}
            roughness={0.82}
            metalness={0.14}
          />
        </mesh>
      ))}

      {/* Glowing section front fascia rail facing the pitch */}
      <mesh position={[0, 0.35, -2.55]}>
        <boxGeometry args={[9.2, 0.14, 0.14]} />
        <meshStandardMaterial
          color={isFocused ? '#38bdf8' : '#14b8a6'}
          emissive={isFocused ? '#38bdf8' : '#14b8a6'}
          emissiveIntensity={isFocused ? 1.0 : 0.45}
        />
      </mesh>

      {sectionSeats.map((seat) => {
        const pos = seatPositions.get(seat.seatId) ?? [0, 0.6, 0];
        return (
          <InteractiveBucketSeatMesh
            key={seat.seatId}
            seat={seat}
            position={pos}
            isSelected={selectedSeatIds.includes(seat.seatId)}
            panGeom={panGeom}
            backGeom={backGeom}
            fabricBump={fabricBump}
            onToggle={onToggleSeat}
            onHoverSeat={onHoverSeat}
          />
        );
      })}
    </group>
  );
}

export function StadiumArenaScene({
  sections,
  seats,
  selectedSectionId,
  selectedSeatIds,
  onSelectSection,
  onToggleSeat,
  onHoverSeat,
}: StadiumArenaSceneProps) {
  const pitchTex = useMemo(() => createStadiumPitchTexture(), []);
  const bowlTex = useMemo(() => createStadiumBowlTierTexture(), []);
  const fabricBump = useMemo(() => createFabricGrainBumpTexture(), []);
  const bowlGeom = useMemo(() => createContinuousStadiumBowlGeometry(), []);
  const roofGeom = useMemo(() => createStadiumRoofCanopyGeometry(), []);
  const seatGeoms = useMemo(() => createStadiumBucketSeatGeometry(), []);

  useEffect(() => {
    return () => {
      pitchTex.dispose();
      bowlTex.dispose();
      fabricBump.dispose();
      bowlGeom.dispose();
      roofGeom.dispose();
      seatGeoms.panGeom.dispose();
      seatGeoms.backGeom.dispose();
    };
  }, [pitchTex, bowlTex, fabricBump, bowlGeom, roofGeom, seatGeoms]);

  const cameraPreset = useMemo(() => {
    const focused = sections.find((s) => s.sectionId === selectedSectionId);
    if (focused) {
      return {
        position: focused.cameraPosition,
        target: focused.cameraTarget,
      };
    }
    return {
      position: [14, 31, 42] as [number, number, number],
      target: [5, 2, 0] as [number, number, number],
    };
  }, [sections, selectedSectionId]);

  const trussAngles = useMemo(
    () => Array.from({ length: 24 }, (_, i) => (i / 24) * Math.PI * 2),
    []
  );

  return (
    <NexoraCanvasShell
      testId="stadium-3d-canvas"
      cameraPreset={cameraPreset}
      fov={46}
      animated={false}
      minDistance={6}
      maxDistance={90}
      fallbackTitle="Nova Horizon Arena 3D"
    >
      <color attach="background" args={['#050912']} />
      <fog attach="fog" args={['#060b16', 62, 165]} />

      <hemisphereLight args={['#7dd3fc', '#0f172a', 0.98]} />
      <directionalLight
        position={[24, 42, 22]}
        intensity={1.95}
        color="#fffbeb"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0005}
      />
      <directionalLight position={[-25, 30, -25]} intensity={0.85} color="#38bdf8" />

      {/* Outer Concourse Plaza */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} receiveShadow>
        <planeGeometry args={[240, 240]} />
        <meshStandardMaterial color="#070c17" roughness={0.94} />
      </mesh>

      {/* Continuous 360-degree Elliptical Tiered Concrete Stadium Bowl */}
      <mesh geometry={bowlGeom} receiveShadow castShadow>
        <meshStandardMaterial map={bowlTex} roughness={0.78} metalness={0.16} />
      </mesh>

      {/* Illuminated VIP Skybox Glass Ribbon around Mid-Bowl */}
      <mesh position={[0, 5.4, 0]} scale={[0.95, 1, 1.12]}>
        <cylinderGeometry args={[28.4, 28.4, 1.1, 48, 1, true]} />
        <meshPhysicalMaterial
          color="#1e3a5f"
          emissive="#fde68a"
          emissiveIntensity={0.42}
          roughness={0.12}
          metalness={0.35}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Emerald Championship Turf Pitch */}
      <mesh rotation={[-Math.PI / 2, 0, Math.PI / 2]} position={[0, 0.04, 0]} receiveShadow>
        <planeGeometry args={[34, 22]} />
        <meshStandardMaterial
          map={pitchTex.map}
          bumpMap={pitchTex.bumpMap}
          bumpScale={0.03}
          roughness={0.85}
          metalness={0.02}
        />
      </mesh>
      <StadiumGoalsAndPitchProps />

      {/* Perimeter Digital LED Advertising Ribbon */}
      {[
        { pos: [0, 0.52, -16.8] as [number, number, number], size: [24, 0.85, 0.25] as [number, number, number] },
        { pos: [0, 0.52, 16.8] as [number, number, number], size: [24, 0.85, 0.25] as [number, number, number] },
        { pos: [-13.8, 0.52, 0] as [number, number, number], size: [0.25, 0.85, 31] as [number, number, number] },
        { pos: [13.8, 0.52, 0] as [number, number, number], size: [0.25, 0.85, 31] as [number, number, number] },
      ].map((board, idx) => (
        <mesh key={idx} position={board.pos}>
          <boxGeometry args={board.size} />
          <meshStandardMaterial color="#0f766e" emissive="#14b8a6" emissiveIntensity={0.72} roughness={0.28} />
        </mesh>
      ))}

      {/* Curved Tensioned PTFE Membrane Roof Canopy */}
      <mesh geometry={roofGeom}>
        <meshPhysicalMaterial
          color="#cbd5e1"
          metalness={0.35}
          roughness={0.26}
          transparent
          opacity={0.74}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh position={[0, 13.8, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[0.95, 1.12, 1]}>
        <torusGeometry args={[21.6, 0.28, 12, 48]} />
        <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={0.95} />
      </mesh>

      {/* Exterior Structural Fin Columns & Radial Roof Ribs */}
      {trussAngles.map((angle, i) => (
        <group key={i}>
          <mesh
            position={[Math.cos(angle) * 34.4 * 0.95, 6.8, Math.sin(angle) * 34.4 * 1.12]}
            rotation={[0, -angle, 0.12]}
          >
            <cylinderGeometry args={[0.24, 0.34, 13.6, 8]} />
            <meshStandardMaterial color="#475569" metalness={0.82} roughness={0.28} />
          </mesh>
          <mesh
            position={[Math.cos(angle) * 28.4 * 0.95, 14.3, Math.sin(angle) * 28.4 * 1.12]}
            rotation={[0, -angle, Math.PI / 2]}
          >
            <cylinderGeometry args={[0.12, 0.15, 12.6, 8]} />
            <meshStandardMaterial color="#64748b" metalness={0.85} roughness={0.25} />
          </mesh>
        </group>
      ))}

      {/* 4 Lattice Floodlight Pylons positioned outside the overview camera ray */}
      {[
        [-33, -33],
        [33, -33],
        [-33, 33],
        [33, 33],
      ].map(([lx, lz], i) => (
        <group key={i} position={[lx, 0, lz]} rotation={[0, Math.atan2(-lx, -lz), 0]}>
          {/* Tapered twin lattice legs */}
          {[-0.45, 0.45].map((ox, lIdx) => (
            <mesh key={lIdx} position={[ox, 11.5, 0]} rotation={[0, 0, ox > 0 ? 0.025 : -0.025]}>
              <cylinderGeometry args={[0.16, 0.32, 23, 8]} />
              <meshStandardMaterial color="#475569" metalness={0.85} roughness={0.28} />
            </mesh>
          ))}
          {/* Curved floodlight reflector hood + LED array */}
          <mesh position={[0, 23.2, -0.15]}>
            <boxGeometry args={[3.8, 1.5, 0.35]} />
            <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.3} />
          </mesh>
          <mesh position={[0, 23.2, 0.08]}>
            <boxGeometry args={[3.4, 1.2, 0.12]} />
            <meshStandardMaterial color="#f8fafc" emissive="#e0f2fe" emissiveIntensity={2.1} />
          </mesh>
        </group>
      ))}

      {/* 6 Interactive Stepped Seating Sections with Contoured Bucket Seats */}
      {sections.map((sec) => {
        const secSeats = seats.filter((s) => s.sectionId === sec.sectionId);
        return (
          <StadiumSectionBlock
            key={sec.sectionId}
            section={sec}
            sectionSeats={secSeats}
            isFocused={selectedSectionId === sec.sectionId}
            selectedSeatIds={selectedSeatIds}
            panGeom={seatGeoms.panGeom}
            backGeom={seatGeoms.backGeom}
            fabricBump={fabricBump}
            onSelectSection={(id) => onSelectSection(id)}
            onToggleSeat={onToggleSeat}
            onHoverSeat={onHoverSeat}
          />
        );
      })}
    </NexoraCanvasShell>
  );
}
