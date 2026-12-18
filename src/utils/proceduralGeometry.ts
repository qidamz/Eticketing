import * as THREE from 'three';

export function createRoundedRectShape(width: number, height: number, radius: number): THREE.Shape {
  const shape = new THREE.Shape();
  const hw = width / 2;
  const hh = height / 2;
  const r = Math.min(radius, hw * 0.9, hh * 0.9);

  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return shape;
}

export function createChamferedRectShape(width: number, height: number, chamfer: number): THREE.Shape {
  const shape = new THREE.Shape();
  const hw = width / 2;
  const hh = height / 2;
  const c = Math.min(chamfer, hw * 0.6, hh * 0.6);

  shape.moveTo(-hw + c, -hh);
  shape.lineTo(hw - c, -hh);
  shape.lineTo(hw, -hh + c);
  shape.lineTo(hw, hh - c);
  shape.lineTo(hw - c, hh);
  shape.lineTo(-hw + c, hh);
  shape.lineTo(-hw, hh - c);
  shape.lineTo(-hw, -hh + c);
  shape.closePath();
  return shape;
}

/**
 * Creates a rounded architectural slab extruded along Y (centered in XZ, base at y=0).
 */
export function createRoundedTowerGeometry(
  width: number,
  depth: number,
  height: number,
  cornerRadius: number,
  bevelSize = 0.14
): THREE.BufferGeometry {
  const shape = createRoundedRectShape(width, depth, cornerRadius);
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.2, height - bevelSize * 2),
    bevelEnabled: true,
    bevelThickness: bevelSize,
    bevelSize,
    bevelSegments: 2,
    curveSegments: 12,
  });
  // Rotate so extrusion axis +Z becomes +Y, centered vertically from 0 to height
  geom.rotateX(-Math.PI / 2);
  geom.computeBoundingBox();
  if (geom.boundingBox) {
    const minY = geom.boundingBox.min.y;
    geom.translate(0, -minY, 0);
  }
  // Seamless perimeter UV wrapping around curved/chamfered facades
  const pos = geom.attributes.position;
  const uv = geom.attributes.uv;
  const perimScale = Math.max(2, Math.round((width + depth) / 4));
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const angle = Math.atan2(x, z);
    const uCoord = ((angle + Math.PI) / (Math.PI * 2)) * perimScale;
    uv.setXY(i, uCoord, y / Math.max(height, 1));
  }
  uv.needsUpdate = true;
  geom.computeVertexNormals();
  return geom;
}

export function createChamferedTowerGeometry(
  width: number,
  depth: number,
  height: number,
  chamfer: number,
  bevelSize = 0.12
): THREE.BufferGeometry {
  const shape = createChamferedRectShape(width, depth, chamfer);
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.2, height - bevelSize * 2),
    bevelEnabled: true,
    bevelThickness: bevelSize,
    bevelSize,
    bevelSegments: 2,
  });
  geom.rotateX(-Math.PI / 2);
  geom.computeBoundingBox();
  if (geom.boundingBox) {
    geom.translate(0, -geom.boundingBox.min.y, 0);
  }
  const pos = geom.attributes.position;
  const uv = geom.attributes.uv;
  const perimScale = Math.max(2, Math.round((width + depth) / 4));
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const angle = Math.atan2(x, z);
    const uCoord = ((angle + Math.PI) / (Math.PI * 2)) * perimScale;
    uv.setXY(i, uCoord, y / Math.max(height, 1));
  }
  uv.needsUpdate = true;
  geom.computeVertexNormals();
  return geom;
}

/**
 * Sleek aerodynamic sedan chassis extruded laterally from a realistic side-view spline.
 */
export function createSedanBodyGeometry(): THREE.BufferGeometry {
  const profile = new THREE.Shape();
  profile.moveTo(-1.26, 0.14);
  profile.lineTo(1.24, 0.14);
  profile.quadraticCurveTo(1.32, 0.18, 1.3, 0.34);
  profile.quadraticCurveTo(1.26, 0.5, 0.72, 0.55); // sculpted hood
  profile.quadraticCurveTo(0.45, 0.84, 0.14, 0.9); // raked windshield
  profile.lineTo(-0.46, 0.9); // roofline
  profile.quadraticCurveTo(-0.88, 0.82, -1.16, 0.58); // fastback rear glass
  profile.lineTo(-1.28, 0.44);
  profile.quadraticCurveTo(-1.3, 0.24, -1.26, 0.14);

  const geom = new THREE.ExtrudeGeometry(profile, {
    depth: 1.04,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 2,
    curveSegments: 10,
  });
  // Center width on X, forward direction +Z
  geom.translate(0, 0, -0.52);
  geom.rotateY(Math.PI / 2);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Streamlined sculpted aerodynamic Shinkansen/TGV nose lofted from cross-sections along +X.
 */
export function createBulletNoseGeometry(): THREE.BufferGeometry {
  const length = 5.2;
  const xSlices = 22;
  const radialSegs = 24;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let ix = 0; ix <= xSlices; ix += 1) {
    const t = ix / xSlices; // 0 = rear join at coach, 1 = nose tip
    const x = t * length;

    // Smooth duckbill / bullet taper profile
    const profileScale = Math.pow(Math.max(0.001, 1 - Math.pow(t, 1.65)), 0.52);
    const halfW = 1.24 * profileScale;
    const heightScale = Math.pow(Math.max(0.001, 1 - Math.pow(t, 1.45)), 0.58);
    const halfH = 1.12 * heightScale;
    // Drop the nose tip gently downward toward the rail cowcatcher
    const centerY = 1.38 - Math.pow(t, 1.7) * 0.88;

    for (let ir = 0; ir <= radialSegs; ir += 1) {
      const theta = (ir / radialSegs) * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      // Slightly squarer bottom skirt, smoothly curved upper fuselage
      const superExp = sinT < 0 ? 0.72 : 0.92;
      const y = centerY + Math.sign(sinT) * Math.pow(Math.abs(sinT), superExp) * halfH;
      const z = Math.sign(cosT) * Math.pow(Math.abs(cosT), 0.82) * halfW;

      positions.push(x, y, z);
      uvs.push(t, ir / radialSegs);
    }
  }

  const stride = radialSegs + 1;
  for (let ix = 0; ix < xSlices; ix += 1) {
    for (let ir = 0; ir < radialSegs; ir += 1) {
      const a = ix * stride + ir;
      const b = (ix + 1) * stride + ir;
      const c = (ix + 1) * stride + (ir + 1);
      const d = ix * stride + (ir + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Curved high-speed railcar fuselage cross-section extruded along X.
 */
export function createTrainCoachShellGeometry(length = 7.9): THREE.BufferGeometry {
  const cross = new THREE.Shape();
  cross.moveTo(-1.05, 0.28);
  cross.lineTo(1.05, 0.28);
  cross.quadraticCurveTo(1.25, 0.55, 1.25, 1.35);
  cross.quadraticCurveTo(1.22, 2.28, 0.78, 2.48);
  cross.quadraticCurveTo(0, 2.6, -0.78, 2.48);
  cross.quadraticCurveTo(-1.22, 2.28, -1.25, 1.35);
  cross.quadraticCurveTo(-1.25, 0.55, -1.05, 0.28);

  const geom = new THREE.ExtrudeGeometry(cross, {
    depth: length,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.04,
    bevelSegments: 2,
    curveSegments: 10,
  });

  // Extruded along +Z -> rotate around Y so length runs along X, centered at 0
  geom.translate(0, 0, -length / 2);
  geom.rotateY(Math.PI / 2);

  // Planar side-livery UV mapping so window texture wraps cleanly along both sides
  const pos = geom.attributes.position;
  const uv = geom.attributes.uv;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const u = (x + length / 2) / length;
    const v = THREE.MathUtils.clamp((y - 0.26) / 2.35, 0, 1);
    uv.setXY(i, u, v);
  }
  uv.needsUpdate = true;
  geom.computeVertexNormals();
  return geom;
}

/**
 * Ergonomic sculpted train recliner seat side-profile extruded laterally.
 */
export function createTrainReclinerGeometry(): {
  cushionGeom: THREE.BufferGeometry;
  backrestGeom: THREE.BufferGeometry;
  headrestGeom: THREE.BufferGeometry;
} {
  // Contoured seat pan with knee bolster curl
  const cushionShape = new THREE.Shape();
  cushionShape.moveTo(-0.26, 0);
  cushionShape.lineTo(0.24, 0);
  cushionShape.quadraticCurveTo(0.32, 0.02, 0.32, 0.09);
  cushionShape.quadraticCurveTo(0.3, 0.16, 0.18, 0.16);
  cushionShape.lineTo(-0.2, 0.13);
  cushionShape.quadraticCurveTo(-0.28, 0.12, -0.26, 0);

  const cushionGeom = new THREE.ExtrudeGeometry(cushionShape, {
    depth: 0.48,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.03,
    bevelSegments: 2,
    curveSegments: 8,
  });
  cushionGeom.translate(0, 0, -0.24);
  cushionGeom.rotateY(-Math.PI / 2); // forward faces +Z
  cushionGeom.computeVertexNormals();

  // Contoured lumbar backrest
  const backShape = new THREE.Shape();
  backShape.moveTo(-0.07, 0);
  backShape.lineTo(0.06, 0);
  backShape.quadraticCurveTo(0.11, 0.3, 0.05, 0.62);
  backShape.quadraticCurveTo(0.02, 0.78, -0.02, 0.8);
  backShape.lineTo(-0.1, 0.78);
  backShape.quadraticCurveTo(-0.11, 0.4, -0.07, 0);

  const backrestGeom = new THREE.ExtrudeGeometry(backShape, {
    depth: 0.44,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.03,
    bevelSegments: 2,
    curveSegments: 8,
  });
  backrestGeom.translate(0, 0, -0.22);
  backrestGeom.rotateY(-Math.PI / 2);
  backrestGeom.computeVertexNormals();

  // Winged cushioned headrest
  const headShape = createRoundedRectShape(0.34, 0.18, 0.06);
  const headrestGeom = new THREE.ExtrudeGeometry(headShape, {
    depth: 0.1,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.025,
    bevelSegments: 2,
    curveSegments: 8,
  });
  headrestGeom.translate(0, 0, -0.05);
  headrestGeom.computeVertexNormals();

  return { cushionGeom, backrestGeom, headrestGeom };
}

/**
 * Molded contoured stadium bucket seat shell (pan + curved backrest).
 */
export function createStadiumBucketSeatGeometry(): {
  panGeom: THREE.BufferGeometry;
  backGeom: THREE.BufferGeometry;
} {
  const panShape = createRoundedRectShape(0.5, 0.42, 0.1);
  const panGeom = new THREE.ExtrudeGeometry(panShape, {
    depth: 0.08,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.025,
    bevelSegments: 2,
    curveSegments: 8,
  });
  panGeom.rotateX(-Math.PI / 2);
  panGeom.computeVertexNormals();

  const backShape = createRoundedRectShape(0.48, 0.36, 0.12);
  const backGeom = new THREE.ExtrudeGeometry(backShape, {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.025,
    bevelSegments: 2,
    curveSegments: 8,
  });
  backGeom.translate(0, 0, -0.03);
  backGeom.computeVertexNormals();

  return { panGeom, backGeom };
}

/**
 * Continuous 360-degree curved concrete & steel stadium bowl via LatheGeometry.
 */
export function createContinuousStadiumBowlGeometry(): THREE.BufferGeometry {
  const profile = [
    new THREE.Vector2(18.5, 0),
    new THREE.Vector2(18.5, 1.3),
    new THREE.Vector2(21.5, 1.3),
    new THREE.Vector2(22.2, 2.7),
    new THREE.Vector2(25.2, 3.6),
    new THREE.Vector2(26.4, 5.2),
    new THREE.Vector2(28.5, 5.6),
    new THREE.Vector2(31.2, 8.8),
    new THREE.Vector2(34.5, 10.6),
    new THREE.Vector2(36.4, 10.6),
    new THREE.Vector2(37.4, 0),
    new THREE.Vector2(18.5, 0),
  ];
  const geom = new THREE.LatheGeometry(profile, 48);
  // Stretch slightly into a classic football-arena oval (deeper along Z pitch axis)
  geom.scale(0.95, 1, 1.12);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Curved stadium membrane roof canopy via LatheGeometry.
 */
export function createStadiumRoofCanopyGeometry(): THREE.BufferGeometry {
  const profile = [
    new THREE.Vector2(21.5, 13.8),
    new THREE.Vector2(26.5, 15.1),
    new THREE.Vector2(33.5, 14.9),
    new THREE.Vector2(37.2, 13.3),
    new THREE.Vector2(36.6, 12.8),
    new THREE.Vector2(33.2, 14.2),
    new THREE.Vector2(26.5, 14.5),
    new THREE.Vector2(21.7, 13.4),
  ];
  const geom = new THREE.LatheGeometry(profile, 48);
  geom.scale(0.95, 1, 1.12);
  geom.computeVertexNormals();
  return geom;
}
