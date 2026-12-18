import * as THREE from 'three';

let cachedSoftwareGl: boolean | null = null;

export function detectSoftwareGl(): boolean {
  if (cachedSoftwareGl !== null) return cachedSoftwareGl;
  if (typeof document === 'undefined') {
    cachedSoftwareGl = false;
    return false;
  }
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) {
      cachedSoftwareGl = true;
      return true;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    cachedSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return cachedSoftwareGl;
  } catch {
    cachedSoftwareGl = true;
    return true;
  }
}

export interface FacadePbrTextures {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  dispose: () => void;
}

export function createFacadePbrTextures(options: {
  baseHex?: string;
  mullionHex?: string;
  warmTint?: string;
  coolTint?: string;
  litProbability?: number;
  seed?: number;
  repeatX?: number;
  repeatY?: number;
}): FacadePbrTextures {
  const {
    baseHex = '#0f1c2e',
    mullionHex = '#1e293b',
    warmTint = '#fde68a',
    coolTint = '#bae6fd',
    litProbability = 0.45,
    seed = 17,
    repeatX = 2,
    repeatY = 4,
  } = options;

  const w = 512;
  const h = 1024;

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = w;
  colorCanvas.height = h;
  const cCtx = colorCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = w;
  roughCanvas.height = h;
  const rCtx = roughCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const bCtx = bumpCanvas.getContext('2d')!;

  // Base curtain wall & spandrel fill
  cCtx.fillStyle = baseHex;
  cCtx.fillRect(0, 0, w, h);

  // Roughness: frame/mullions moderately rough (0.52), glass smooth (0.08)
  rCtx.fillStyle = '#888888';
  rCtx.fillRect(0, 0, w, h);

  // Bump: frames proud (#ffffff), glass recessed (#555555)
  bCtx.fillStyle = '#e0e0e0';
  bCtx.fillRect(0, 0, w, h);

  const cols = 10;
  const rows = 28;
  const cellW = w / cols;
  const cellH = h / rows;
  const padX = 5;
  const padY = 6;

  let rng = seed * 9301 + 49297;
  const nextRand = () => {
    rng = (rng * 9301 + 49297) % 233280;
    return rng / 233280;
  };

  for (let r = 0; r < rows; r += 1) {
    const floorBand = nextRand();
    for (let c = 0; c < cols; c += 1) {
      const p = nextRand();
      const x = c * cellW + padX;
      const y = r * cellH + padY;
      const pw = cellW - padX * 2;
      const ph = cellH - padY * 2;

      // Glass roughness (very glossy) & recessed bump
      rCtx.fillStyle = '#181818';
      rCtx.fillRect(x, y, pw, ph);

      bCtx.fillStyle = '#404040';
      bCtx.fillRect(x, y, pw, ph);

      // Subtle vertical curtain/reflection gradient inside each pane
      const grad = cCtx.createLinearGradient(x, y, x, y + ph);
      if (p < litProbability * 0.72 || (floorBand > 0.75 && p < 0.75)) {
        grad.addColorStop(0, warmTint);
        grad.addColorStop(0.55, '#f59e0b');
        grad.addColorStop(1, '#451a03');
        cCtx.globalAlpha = 0.52 + nextRand() * 0.42;
      } else if (p < litProbability) {
        grad.addColorStop(0, coolTint);
        grad.addColorStop(0.6, '#38bdf8');
        grad.addColorStop(1, '#0f2942');
        cCtx.globalAlpha = 0.35 + nextRand() * 0.32;
      } else {
        grad.addColorStop(0, '#334e6f');
        grad.addColorStop(0.45, '#192b45');
        grad.addColorStop(1, '#0c1626');
        cCtx.globalAlpha = 0.92;
      }
      cCtx.fillStyle = grad;
      cCtx.fillRect(x, y, pw, ph);

      // Venetian blind / interior ceiling depth bar on unlit/lit windows
      if (nextRand() > 0.45) {
        cCtx.globalAlpha = 0.25;
        cCtx.fillStyle = '#090f1a';
        cCtx.fillRect(x, y, pw, ph * (0.2 + nextRand() * 0.25));
      }
      cCtx.globalAlpha = 1;
    }

    // Horizontal aluminum spandrel band every floor
    cCtx.fillStyle = mullionHex;
    cCtx.fillRect(0, r * cellH, w, 4);
    bCtx.fillStyle = '#ffffff';
    bCtx.fillRect(0, r * cellH, w, 4);
    rCtx.fillStyle = '#606060';
    rCtx.fillRect(0, r * cellH, w, 4);
  }

  // Vertical curtain-wall mullions
  cCtx.fillStyle = mullionHex;
  bCtx.fillStyle = '#ffffff';
  for (let c = 0; c < cols; c += 1) {
    cCtx.fillRect(c * cellW, 0, 3, h);
    bCtx.fillRect(c * cellW, 0, 3, h);
  }

  const configureTex = (canvas: HTMLCanvasElement, isColor: boolean) => {
    const tex = new THREE.CanvasTexture(canvas);
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = 8;
    tex.needsUpdate = true;
    return tex;
  };

  const map = configureTex(colorCanvas, true);
  const roughnessMap = configureTex(roughCanvas, false);
  const bumpMap = configureTex(bumpCanvas, false);

  return {
    map,
    roughnessMap,
    bumpMap,
    dispose: () => {
      map.dispose();
      roughnessMap.dispose();
      bumpMap.dispose();
    },
  };
}

export function createRoadAsphaltTexture(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  dispose: () => void;
} {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  ctx.fillStyle = '#1a202c';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Fine asphalt mineral aggregate noise
  for (let i = 0; i < 6500; i += 1) {
    const x = (i * 73 + (i % 19) * 11) % size;
    const y = (i * 137 + (i % 23) * 7) % size;
    const bright = i % 2 === 0;
    ctx.fillStyle = bright ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.12)';
    ctx.fillRect(x, y, 2, 2);
    bCtx.fillStyle = bright ? '#9a9a9a' : '#656565';
    bCtx.fillRect(x, y, 2, 2);
  }

  // Subtle tire wear tracks in both lanes
  const lane1Grad = ctx.createLinearGradient(110, 0, 185, 0);
  lane1Grad.addColorStop(0, 'rgba(10,14,22,0)');
  lane1Grad.addColorStop(0.5, 'rgba(10,14,22,0.22)');
  lane1Grad.addColorStop(1, 'rgba(10,14,22,0)');
  ctx.fillStyle = lane1Grad;
  ctx.fillRect(110, 0, 75, size);
  ctx.fillRect(327, 0, 75, size);

  // Concrete gutter curbs
  ctx.fillStyle = '#475569';
  ctx.fillRect(0, 0, 26, size);
  ctx.fillRect(size - 26, 0, 26, size);
  ctx.fillStyle = '#64748b';
  ctx.fillRect(26, 0, 4, size);
  ctx.fillRect(size - 30, 0, 4, size);

  // Crisp double-amber center divider & dashed lane lines
  ctx.fillStyle = '#d97706';
  ctx.fillRect(248, 0, 4, size);
  ctx.fillRect(260, 0, 4, size);

  ctx.fillStyle = 'rgba(241, 245, 249, 0.72)';
  for (let y = 14; y < size; y += 64) {
    ctx.fillRect(138, y, 4, 30);
    ctx.fillRect(370, y, 4, 30);
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1, 10);
  map.anisotropy = 8;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(1, 10);

  return {
    map,
    bumpMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
    },
  };
}

export function createStonePavingTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#252f3f';
  ctx.fillRect(0, 0, size, size);

  const step = 64;
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      const shade = 34 + (((x * 13 + y * 29) / 64) % 10);
      ctx.fillStyle = `rgb(${shade}, ${shade + 8}, ${shade + 18})`;
      ctx.fillRect(x + 2, y + 2, step - 4, step - 4);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.anisotropy = 8;
  return tex;
}

export function createStadiumPitchTexture(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  dispose: () => void;
} {
  const w = 1024;
  const h = 640;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 512;
  bumpCanvas.height = 320;
  const bCtx = bumpCanvas.getContext('2d')!;

  // Mowed turf bands with rich grass tone
  const stripes = 16;
  const stripeW = w / stripes;
  for (let i = 0; i < stripes; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? '#155e34' : '#1b7240';
    ctx.fillRect(i * stripeW, 0, stripeW + 1, h);
  }

  // Organic grass blades micro-grain
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 512, 320);
  for (let i = 0; i < 8000; i += 1) {
    const gx = (i * 97) % w;
    const gy = (i * 53) % h;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.05)';
    ctx.fillRect(gx, gy, 2, 2);
    bCtx.fillStyle = i % 2 === 0 ? '#9c9c9c' : '#646464';
    bCtx.fillRect(gx % 512, gy % 320, 2, 2);
  }

  // Crisp FIFA pitch markings
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.94)';
  ctx.lineWidth = 5;
  const pad = 42;
  const pw = w - pad * 2;
  const ph = h - pad * 2;

  ctx.strokeRect(pad, pad, pw, ph);

  // Halfway line + center circle + spot
  ctx.beginPath();
  ctx.moveTo(w / 2, pad);
  ctx.lineTo(w / 2, pad + ph);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(w / 2, h / 2, 74, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(w / 2, h / 2, 5, 0, Math.PI * 2);
  ctx.fillStyle = '#f8fafc';
  ctx.fill();

  // Penalty boxes & 6-yard boxes + penalty arcs
  ctx.strokeRect(pad, h / 2 - 140, 130, 280);
  ctx.strokeRect(pad, h / 2 - 64, 52, 128);
  ctx.strokeRect(w - pad - 130, h / 2 - 140, 130, 280);
  ctx.strokeRect(w - pad - 52, h / 2 - 64, 52, 128);

  ctx.beginPath();
  ctx.arc(pad + 94, h / 2, 56, -0.68, 0.68);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(w - pad - 94, h / 2, 56, Math.PI - 0.68, Math.PI + 0.68);
  ctx.stroke();

  // Corner arcs
  const cornerR = 16;
  ctx.beginPath();
  ctx.arc(pad, pad, cornerR, 0, Math.PI / 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(w - pad, pad, cornerR, Math.PI / 2, Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(w - pad, h - pad, cornerR, Math.PI, Math.PI * 1.5);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(pad, h - pad, cornerR, Math.PI * 1.5, Math.PI * 2);
  ctx.stroke();

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);

  return {
    map,
    bumpMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
    },
  };
}

export function createRailwayBallastTexture(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  dispose: () => void;
} {
  const w = 256;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const bCtx = bumpCanvas.getContext('2d')!;

  ctx.fillStyle = '#242933';
  ctx.fillRect(0, 0, w, h);
  bCtx.fillStyle = '#707070';
  bCtx.fillRect(0, 0, w, h);

  // Crushed granite gravel stones
  for (let i = 0; i < 3600; i += 1) {
    const x = (i * 53 + (i % 13) * 7) % w;
    const y = (i * 97 + (i % 17) * 5) % h;
    ctx.fillStyle = i % 3 === 0 ? '#475569' : i % 3 === 1 ? '#334155' : '#111827';
    ctx.fillRect(x, y, 3, 3);
    bCtx.fillStyle = i % 2 === 0 ? '#b0b0b0' : '#454545';
    bCtx.fillRect(x, y, 3, 3);
  }

  // Prestressed concrete sleepers with steel clip plates
  for (let y = 8; y < h; y += 32) {
    ctx.fillStyle = '#64748b';
    ctx.fillRect(24, y, 208, 11);
    ctx.fillStyle = '#475569';
    ctx.fillRect(24, y + 9, 208, 3);
    // Rail clip pads
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(58, y + 1, 18, 9);
    ctx.fillRect(180, y + 1, 18, 9);

    bCtx.fillStyle = '#ececec';
    bCtx.fillRect(24, y, 208, 11);
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1, 20);
  map.anisotropy = 8;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(1, 20);

  return {
    map,
    bumpMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
    },
  };
}

export function createFabricGrainBumpTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 2) {
    for (let x = 0; x < size; x += 2) {
      const v = (x + y) % 4 === 0 ? '#989898' : '#6c6c6c';
      ctx.fillStyle = v;
      ctx.fillRect(x, y, 2, 2);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  return tex;
}

export function createWaterRippleBumpTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 4) {
    for (let x = 0; x < size; x += 4) {
      const wave =
        Math.sin(x * 0.08 + y * 0.03) * 0.5 +
        Math.cos(y * 0.11 - x * 0.04) * 0.5;
      const g = Math.floor(128 + wave * 48);
      ctx.fillStyle = `rgb(${g},${g},${g})`;
      ctx.fillRect(x, y, 4, 4);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 4);
  return tex;
}

export function createTrainSideWindowTexture(): {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
  dispose: () => void;
} {
  const w = 1024;
  const h = 256;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = w;
  cCanvas.height = h;
  const ctx = cCanvas.getContext('2d')!;

  const eCanvas = document.createElement('canvas');
  eCanvas.width = w;
  eCanvas.height = h;
  const eCtx = eCanvas.getContext('2d')!;

  // Brushed pearl-silver train livery shell
  const hullGrad = ctx.createLinearGradient(0, 0, 0, h);
  hullGrad.addColorStop(0, '#f1f5f9');
  hullGrad.addColorStop(0.65, '#cbd5e1');
  hullGrad.addColorStop(1, '#64748b');
  ctx.fillStyle = hullGrad;
  ctx.fillRect(0, 0, w, h);

  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, w, h);

  // Dark tinted aerodynamic window band
  ctx.fillStyle = '#0b1322';
  ctx.fillRect(28, 72, w - 56, 76);

  // Individual curved passenger windows with warm interior light
  const winCount = 8;
  const winSpan = (w - 96) / winCount;
  for (let i = 0; i < winCount; i += 1) {
    const wx = 48 + i * winSpan + 8;
    const ww = winSpan - 18;
    const wy = 82;
    const wh = 56;

    const wGrad = ctx.createLinearGradient(wx, wy, wx, wy + wh);
    wGrad.addColorStop(0, '#1e3a5f');
    wGrad.addColorStop(0.4, '#fef3c7');
    wGrad.addColorStop(1, '#92400e');
    ctx.fillStyle = wGrad;
    ctx.beginPath();
    ctx.roundRect(wx, wy, ww, wh, 10);
    ctx.fill();

    eCtx.fillStyle = '#fcd34d';
    eCtx.beginPath();
    eCtx.roundRect(wx + 2, wy + 2, ww - 4, wh - 4, 8);
    eCtx.fill();
  }

  // Teal express livery stripe along lower body
  ctx.fillStyle = '#0d9488';
  ctx.fillRect(0, 166, w, 14);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(0, 182, w, 4);

  // Boarding doors at ends
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 3;
  ctx.strokeRect(10, 48, 28, 178);
  ctx.strokeRect(w - 38, 48, 28, 178);

  const map = new THREE.CanvasTexture(cCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;

  const emissiveMap = new THREE.CanvasTexture(eCanvas);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;

  return {
    map,
    emissiveMap,
    dispose: () => {
      map.dispose();
      emissiveMap.dispose();
    },
  };
}

export function createStadiumBowlTierTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, w, h);

  // Horizontal concrete terrace risers + colored seat banks
  const rows = 36;
  const rowH = h / rows;
  for (let r = 0; r < rows; r += 1) {
    const y = r * rowH;
    ctx.fillStyle = r % 2 === 0 ? '#182438' : '#121b2b';
    ctx.fillRect(0, y, w, rowH);

    // Individual seat dots along each tier
    for (let x = 4; x < w; x += 12) {
      const mod = (x * 7 + r * 13) % 19;
      ctx.fillStyle =
        mod === 0 ? '#38bdf8' : mod < 4 ? '#14b8a6' : mod < 6 ? '#334155' : '#1e3a5f';
      ctx.fillRect(x, y + 3, 7, rowH - 6);
    }
  }

  // Radial concrete stair aisles + subtle amber step lights
  for (let x = 0; x < w; x += 64) {
    ctx.fillStyle = '#273549';
    ctx.fillRect(x, 0, 10, h);
    ctx.fillStyle = '#f59e0b';
    for (let y = 6; y < h; y += 28) {
      ctx.fillRect(x + 3, y, 4, 3);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 2);
  tex.anisotropy = 8;
  return tex;
}

