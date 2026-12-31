import * as THREE from 'three';

export interface PBRMapSet {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  metalnessMap?: THREE.CanvasTexture;
}

const texCache: Record<string, THREE.CanvasTexture> = {};
const setCache: Record<string, PBRMapSet> = {};

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function finalizeTex(c: HTMLCanvasElement, rx = 1, ry = 1, srgb = false): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = 8;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.needsUpdate = true;
  return t;
}

function heightToNormalCanvas(heightCanvas: HTMLCanvasElement, strength = 1.6): HTMLCanvasElement {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const src = heightCanvas.getContext('2d')!.getImageData(0, 0, w, h).data;
  const [out, ctx] = makeCanvas(w, h);
  const img = ctx.createImageData(w, h);
  const dst = img.data;

  const sample = (x: number, y: number) => {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    return src[(wy * w + wx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = sample(x - 1, y - 1);
      const l = sample(x - 1, y);
      const bl = sample(x - 1, y + 1);
      const t = sample(x, y - 1);
      const b = sample(x, y + 1);
      const tr = sample(x + 1, y - 1);
      const r = sample(x + 1, y);
      const br = sample(x + 1, y + 1);

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const dz = 1.0;
      const len = Math.hypot(dx, dy, dz) || 1;
      const i = (y * w + x) * 4;
      dst[i] = Math.round(((-dx / len) * 0.5 + 0.5) * 255);
      dst[i + 1] = Math.round(((-dy / len) * 0.5 + 0.5) * 255);
      dst[i + 2] = Math.round(((dz / len) * 0.5 + 0.5) * 255);
      dst[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return out;
}

function hash2(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

/**
 * Painted industrial armor plating: crisp bright neutral albedo so robot paints read vibrantly,
 * layered panel seams, rivets, louvers, subtle micro-scratches, and balanced satin roughness.
 */
export function getArmorPBRSet(): PBRMapSet {
  if (setCache.armor) return setCache.armor;
  const s = 512;
  const [albedoC, aCtx] = makeCanvas(s, s);
  const [heightC, hCtx] = makeCanvas(s, s);
  const [roughC, rCtx] = makeCanvas(s, s);
  const [metalC, mCtx] = makeCanvas(s, s);

  aCtx.fillStyle = '#f0f3f7';
  aCtx.fillRect(0, 0, s, s);
  hCtx.fillStyle = '#888888';
  hCtx.fillRect(0, 0, s, s);
  rCtx.fillStyle = '#7c7c7c'; // ~0.48 satin painted metal base
  rCtx.fillRect(0, 0, s, s);
  mCtx.fillStyle = '#6c6c6c'; // ~0.42 semi-metallic painted alloy (avoids crushing dark!)
  mCtx.fillRect(0, 0, s, s);

  // Fine satin variation + subtle directional brushing
  for (let i = 0; i < 1600; i++) {
    const x = hash2(i, 1.3) * s;
    const y = hash2(i, 2.7) * s;
    const len = 14 + hash2(i, 4.1) * 60;
    const v = 228 + Math.floor((hash2(i, 5.9) - 0.5) * 24);
    aCtx.strokeStyle = `rgba(${v},${v},${v},0.16)`;
    aCtx.beginPath(); aCtx.moveTo(x, y); aCtx.lineTo(x + len, y); aCtx.stroke();

    const hv = 128 + Math.floor((hash2(i, 7.2) - 0.5) * 18);
    hCtx.strokeStyle = `rgba(${hv},${hv},${hv},0.18)`;
    hCtx.beginPath(); hCtx.moveTo(x, y); hCtx.lineTo(x + len, y); hCtx.stroke();

    const rv = 108 + Math.floor((hash2(i, 8.8) - 0.5) * 38);
    rCtx.strokeStyle = `rgba(${rv},${rv},${rv},0.22)`;
    rCtx.beginPath(); rCtx.moveTo(x, y); rCtx.lineTo(x + len, y); rCtx.stroke();
  }

  // Slight value variance per panel quadrant for authentic multi-plate look
  aCtx.fillStyle = 'rgba(255,255,255,0.08)';
  aCtx.fillRect(0, 0, 256, 256);
  aCtx.fillStyle = 'rgba(180,192,208,0.09)';
  aCtx.fillRect(256, 256, 256, 256);

  // Crisp machined panel seams + subtle chipped metallic edge wear
  for (const p of [0, 256]) {
    aCtx.fillStyle = 'rgba(62,72,86,0.48)';
    aCtx.fillRect(0, p, s, 4); aCtx.fillRect(p, 0, 4, s);
    hCtx.fillStyle = '#2c2c2c';
    hCtx.fillRect(0, p, s, 4); hCtx.fillRect(p, 0, 4, s);
    rCtx.fillStyle = '#bcbcbc';
    rCtx.fillRect(0, p, s, 6); rCtx.fillRect(p, 0, 6, s);
    mCtx.fillStyle = '#383838';
    mCtx.fillRect(0, p, s, 6); mCtx.fillRect(p, 0, 6, s);

    // Chipped raw-alloy edge wear highlight
    aCtx.fillStyle = 'rgba(255,255,255,0.42)';
    aCtx.fillRect(0, p + 4, s, 2); aCtx.fillRect(p + 4, 0, 2, s);
    rCtx.fillStyle = '#484848';
    rCtx.fillRect(0, p + 4, s, 3); rCtx.fillRect(p + 4, 0, 3, s);
    mCtx.fillStyle = '#dadada';
    mCtx.fillRect(0, p + 4, s, 3); mCtx.fillRect(p + 4, 0, 3, s);
  }

  // Secondary recessed access hatch & stencil accent line
  hCtx.strokeStyle = '#3c3c3c'; hCtx.lineWidth = 2.5; hCtx.strokeRect(42, 42, 172, 172);
  aCtx.strokeStyle = 'rgba(68,78,92,0.38)'; aCtx.lineWidth = 2; aCtx.strokeRect(42, 42, 172, 172);
  aCtx.fillStyle = 'rgba(255,255,255,0.35)';
  aCtx.fillRect(54, 54, 42, 6);
  aCtx.fillRect(54, 65, 22, 4);

  // Subtle louver vents
  for (let i = 0; i < 6; i++) {
    const vy = 304 + i * 24;
    hCtx.fillStyle = '#383838'; hCtx.fillRect(300, vy, 164, 9);
    aCtx.fillStyle = 'rgba(54,62,74,0.58)'; aCtx.fillRect(300, vy, 164, 9);
    rCtx.fillStyle = '#bdbdbd'; rCtx.fillRect(300, vy, 164, 9);
  }

  // Hex rivets around panel perimeter
  const rivetPos = [18, 86, 170, 238, 274, 342, 426, 494];
  for (const rx of rivetPos) {
    for (const ry of [18, 238, 274, 494]) {
      hCtx.fillStyle = '#d4d4d4';
      hCtx.beginPath(); hCtx.arc(rx, ry, 3.8, 0, Math.PI * 2); hCtx.fill();
      hCtx.fillStyle = '#606060';
      hCtx.beginPath(); hCtx.arc(rx, ry, 1.3, 0, Math.PI * 2); hCtx.fill();
      rCtx.fillStyle = '#404040';
      rCtx.beginPath(); rCtx.arc(rx, ry, 4.0, 0, Math.PI * 2); rCtx.fill();
      mCtx.fillStyle = '#e8e8e8';
      mCtx.beginPath(); mCtx.arc(rx, ry, 4.0, 0, Math.PI * 2); mCtx.fill();
    }
  }

  // Fine wear scratches
  for (let i = 0; i < 55; i++) {
    const sx = hash2(i, 11.4) * s;
    const sy = hash2(i, 13.7) * s;
    const ex = sx + (hash2(i, 15.1) - 0.5) * 40;
    const ey = sy + (hash2(i, 17.8) - 0.5) * 28;
    aCtx.strokeStyle = 'rgba(255,255,255,0.28)';
    aCtx.lineWidth = 1;
    aCtx.beginPath(); aCtx.moveTo(sx, sy); aCtx.lineTo(ex, ey); aCtx.stroke();
    rCtx.strokeStyle = '#444444';
    rCtx.beginPath(); rCtx.moveTo(sx, sy); rCtx.lineTo(ex, ey); rCtx.stroke();
    mCtx.strokeStyle = '#eaeaea';
    mCtx.beginPath(); mCtx.moveTo(sx, sy); mCtx.lineTo(ex, ey); mCtx.stroke();
  }

  setCache.armor = {
    map: finalizeTex(albedoC, 1, 1, true),
    normalMap: finalizeTex(heightToNormalCanvas(heightC, 1.6), 1, 1, false),
    roughnessMap: finalizeTex(roughC, 1, 1, false),
    metalnessMap: finalizeTex(metalC, 1, 1, false)
  };
  return setCache.armor;
}

/**
 * Smooth precision-brushed titanium / aluminum (gentle normal relief to avoid harsh specular streaking).
 */
export function getBrushedSteelPBRSet(): PBRMapSet {
  if (setCache.steel) return setCache.steel;
  const s = 256;
  const [aC, aCtx] = makeCanvas(s, s);
  const [hC, hCtx] = makeCanvas(s, s);
  const [rC, rCtx] = makeCanvas(s, s);

  aCtx.fillStyle = '#e6ebf0'; aCtx.fillRect(0, 0, s, s);
  hCtx.fillStyle = '#808080'; hCtx.fillRect(0, 0, s, s);
  rCtx.fillStyle = '#5e5e5e'; rCtx.fillRect(0, 0, s, s); // smooth ~0.37 brushed metal

  for (let i = 0; i < 900; i++) {
    const y = hash2(i, 3.1) * s;
    const x = hash2(i, 4.9) * s;
    const len = 24 + hash2(i, 6.2) * 90;
    const shade = 216 + Math.floor(hash2(i, 9.4) * 34);
    aCtx.strokeStyle = `rgba(${shade},${shade},${shade},0.22)`;
    aCtx.beginPath(); aCtx.moveTo(x, y); aCtx.lineTo(x + len, y); aCtx.stroke();
    const hv = 118 + Math.floor(hash2(i, 12.1) * 20);
    hCtx.strokeStyle = `rgba(${hv},${hv},${hv},0.2)`;
    hCtx.beginPath(); hCtx.moveTo(x, y); hCtx.lineTo(x + len, y); hCtx.stroke();
    const rv = 76 + Math.floor(hash2(i, 14.3) * 34);
    rCtx.strokeStyle = `rgba(${rv},${rv},${rv},0.2)`;
    rCtx.beginPath(); rCtx.moveTo(x, y); rCtx.lineTo(x + len, y); rCtx.stroke();
  }

  setCache.steel = {
    map: finalizeTex(aC, 1, 1, true),
    normalMap: finalizeTex(heightToNormalCanvas(hC, 0.72), 1, 1, false),
    roughnessMap: finalizeTex(rC, 1, 1, false)
  };
  return setCache.steel;
}

/**
 * Clean reinforced ceramic armor plate maps (low metalness, satin smooth sheen).
 */
export function getCeramicPBRSet(): PBRMapSet {
  if (setCache.ceramic) return setCache.ceramic;
  const s = 256;
  const [aC, aCtx] = makeCanvas(s, s);
  const [hC, hCtx] = makeCanvas(s, s);
  const [rC, rCtx] = makeCanvas(s, s);
  aCtx.fillStyle = '#f2f4f7'; aCtx.fillRect(0, 0, s, s);
  hCtx.fillStyle = '#888888'; hCtx.fillRect(0, 0, s, s);
  rCtx.fillStyle = '#686868'; rCtx.fillRect(0, 0, s, s);
  // Subtle micro-speckle
  for (let i = 0; i < 650; i++) {
    const x = hash2(i, 2.3) * s;
    const y = hash2(i, 5.1) * s;
    aCtx.fillStyle = i % 2 === 0 ? 'rgba(200,208,218,0.16)' : 'rgba(255,255,255,0.22)';
    aCtx.fillRect(x, y, 2, 2);
  }
  aCtx.strokeStyle = 'rgba(110,122,138,0.34)'; aCtx.lineWidth = 3; aCtx.strokeRect(10, 10, 236, 236);
  hCtx.strokeStyle = '#383838'; hCtx.lineWidth = 3; hCtx.strokeRect(10, 10, 236, 236);
  setCache.ceramic = {
    map: finalizeTex(aC, 1, 1, true),
    normalMap: finalizeTex(heightToNormalCanvas(hC, 1.2), 1, 1, false),
    roughnessMap: finalizeTex(rC, 1, 1, false)
  };
  return setCache.ceramic;
}

/**
 * Modern carbon-fiber weave / dark polymer under-frame (kept readable, never crushed pitch-black).
 */
export function getCarbonPBRSet(): PBRMapSet {
  if (setCache.carbon) return setCache.carbon;
  const s = 128;
  const [aC, aCtx] = makeCanvas(s, s);
  const [hC, hCtx] = makeCanvas(s, s);
  const [rC, rCtx] = makeCanvas(s, s);

  aCtx.fillStyle = '#313946'; aCtx.fillRect(0, 0, s, s);
  hCtx.fillStyle = '#606060'; hCtx.fillRect(0, 0, s, s);
  rCtx.fillStyle = '#888888'; rCtx.fillRect(0, 0, s, s);

  for (let y = 0; y < s; y += 8) {
    for (let x = 0; x < s; x += 8) {
      const alt = ((x + y) / 8) % 2 === 0;
      aCtx.fillStyle = alt ? '#414b5b' : '#2c3440';
      aCtx.fillRect(x, y, 7, 7);
      hCtx.fillStyle = alt ? '#a8a8a8' : '#585858';
      hCtx.fillRect(x, y, 7, 7);
      rCtx.fillStyle = alt ? '#666666' : '#9c9c9c';
      rCtx.fillRect(x, y, 7, 7);
    }
  }
  setCache.carbon = {
    map: finalizeTex(aC, 3, 3, true),
    normalMap: finalizeTex(heightToNormalCanvas(hC, 1.25), 3, 3, false),
    roughnessMap: finalizeTex(rC, 3, 3, false)
  };
  return setCache.carbon;
}

export function getMetalBumpTexture(): THREE.CanvasTexture {
  return getArmorPBRSet().normalMap;
}

export function getHazardStripeTexture(): THREE.CanvasTexture {
  if (texCache.hazard) return texCache.hazard;
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#252c36';
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = '#f5a623';
  for (let i = -256; i < 512; i += 48) {
    ctx.beginPath();
    ctx.moveTo(i, 0); ctx.lineTo(i + 24, 0);
    ctx.lineTo(i - 232, 256); ctx.lineTo(i - 256, 256);
    ctx.closePath(); ctx.fill();
  }
  for (let i = 0; i < 380; i++) {
    ctx.fillStyle = hash2(i, 4.4) > 0.45 ? 'rgba(0,0,0,0.18)' : 'rgba(255,255,255,0.14)';
    ctx.fillRect(hash2(i, 1.1) * 256, hash2(i, 2.2) * 256, 2 + hash2(i, 3.3) * 14, 2);
  }
  texCache.hazard = finalizeTex(c, 3, 1, true);
  return texCache.hazard;
}

export function getTreadTexture(): THREE.CanvasTexture {
  if (texCache.tread) return texCache.tread;
  const [c, ctx] = makeCanvas(128, 256);
  ctx.fillStyle = '#242932';
  ctx.fillRect(0, 0, 128, 256);
  for (let y = 0; y < 256; y += 32) {
    ctx.fillStyle = '#3b434f';
    ctx.fillRect(6, y + 3, 116, 18);
    ctx.fillStyle = '#5c6675';
    ctx.fillRect(12, y + 6, 44, 11);
    ctx.fillRect(72, y + 6, 44, 11);
    ctx.fillStyle = '#181c22';
    ctx.fillRect(0, y + 23, 128, 9);
  }
  texCache.tread = finalizeTex(c, 1, 2, true);
  return texCache.tread;
}

/**
 * Rich, luminous paired PBR maps for hangar and arena decks (no harsh streaking!).
 */
export function getArenaPBRFloorSet(surface: string, baseHex: string, accentHex: string): PBRMapSet {
  const key = `arena_pbr_v2_${surface}_${baseHex}`;
  if (setCache[key]) return setCache[key];
  const s = 512;
  const [aC, aCtx] = makeCanvas(s, s);
  const [hC, hCtx] = makeCanvas(s, s);
  const [rC, rCtx] = makeCanvas(s, s);

  aCtx.fillStyle = baseHex; aCtx.fillRect(0, 0, s, s);
  hCtx.fillStyle = '#808080'; hCtx.fillRect(0, 0, s, s);
  rCtx.fillStyle = surface === 'ice' ? '#383838' : surface === 'basalt' || surface === 'volcanic' ? '#b8b8b8' : '#8e8e8e';
  rCtx.fillRect(0, 0, s, s);

  // Subtle macro tonal patches
  for (let i = 0; i < 1200; i++) {
    const x = hash2(i, 2.1) * s;
    const y = hash2(i, 3.3) * s;
    const sz = 6 + hash2(i, 5.7) * 32;
    const light = hash2(i, 7.7) > 0.48;
    aCtx.fillStyle = light ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.055)';
    aCtx.fillRect(x, y, sz, sz * (0.5 + hash2(i, 8.1) * 0.6));
    hCtx.fillStyle = light ? 'rgba(175,175,175,0.1)' : 'rgba(70,70,70,0.1)';
    hCtx.fillRect(x, y, sz, sz * 0.7);
    rCtx.fillStyle = light ? 'rgba(185,185,185,0.12)' : 'rgba(85,85,85,0.12)';
    rCtx.fillRect(x, y, sz, sz * 0.7);
  }

  if (surface === 'ice') {
    for (let i = 0; i < 36; i++) {
      let x = hash2(i, 1.5) * s;
      let y = hash2(i, 2.5) * s;
      aCtx.strokeStyle = 'rgba(240,250,255,0.58)'; aCtx.lineWidth = 1.5 + hash2(i, 9) * 2.2;
      hCtx.strokeStyle = '#383838'; hCtx.lineWidth = 2.5;
      rCtx.strokeStyle = '#c8c8c8'; rCtx.lineWidth = 3.5;
      aCtx.beginPath(); hCtx.beginPath(); rCtx.beginPath();
      aCtx.moveTo(x, y); hCtx.moveTo(x, y); rCtx.moveTo(x, y);
      for (let k = 0; k < 5; k++) {
        x += (hash2(i * 11 + k, 4.1) - 0.5) * 110;
        y += (hash2(i * 11 + k, 6.2) - 0.5) * 110;
        aCtx.lineTo(x, y); hCtx.lineTo(x, y); rCtx.lineTo(x, y);
      }
      aCtx.stroke(); hCtx.stroke(); rCtx.stroke();
    }
  } else if (surface === 'basalt' || surface === 'volcanic') {
    for (let i = 0; i < 30; i++) {
      let x = hash2(i, 3.2) * s;
      let y = hash2(i, 4.4) * s;
      aCtx.strokeStyle = i % 3 === 0 ? 'rgba(255,112,32,0.72)' : 'rgba(38,28,26,0.55)';
      aCtx.lineWidth = i % 3 === 0 ? 3.2 : 2.8;
      hCtx.strokeStyle = '#2c2c2c'; hCtx.lineWidth = 4;
      aCtx.beginPath(); hCtx.beginPath();
      aCtx.moveTo(x, y); hCtx.moveTo(x, y);
      for (let k = 0; k < 4; k++) {
        x += (hash2(i * 7 + k, 5.1) - 0.5) * 130;
        y += (hash2(i * 7 + k, 9.2) - 0.5) * 130;
        aCtx.lineTo(x, y); hCtx.lineTo(x, y);
      }
      aCtx.stroke(); hCtx.stroke();
    }
  } else {
    // Crisp bolted hangar / industrial deck plates with balanced satin roughness
    for (let p = 0; p <= s; p += 128) {
      aCtx.fillStyle = 'rgba(20,28,38,0.34)'; aCtx.fillRect(0, p, s, 3); aCtx.fillRect(p, 0, 3, s);
      hCtx.fillStyle = '#404040'; hCtx.fillRect(0, p, s, 4); hCtx.fillRect(p, 0, 4, s);
      rCtx.fillStyle = '#c4c4c4'; rCtx.fillRect(0, p, s, 5); rCtx.fillRect(p, 0, 5, s);
    }
    for (let y = 0; y < s; y += 128) {
      for (let x = 0; x < s; x += 128) {
        aCtx.strokeStyle = 'rgba(255,255,255,0.09)'; aCtx.lineWidth = 2;
        aCtx.strokeRect(x + 12, y + 12, 104, 104);
        hCtx.fillStyle = '#c0c0c0';
        for (const [bx, by] of [[18, 18], [110, 18], [18, 110], [110, 110]]) {
          hCtx.beginPath(); hCtx.arc(x + bx, y + by, 2.8, 0, Math.PI * 2); hCtx.fill();
        }
      }
    }
    if (surface === 'electric' || surface === 'magnetic') {
      aCtx.strokeStyle = accentHex; aCtx.globalAlpha = 0.4; aCtx.lineWidth = 4;
      aCtx.beginPath(); aCtx.arc(256, 256, 170, 0, Math.PI * 2); aCtx.stroke();
      aCtx.globalAlpha = 1;
    }
  }

  setCache[key] = {
    map: finalizeTex(aC, 6, 6, true),
    normalMap: finalizeTex(heightToNormalCanvas(hC, 1.35), 6, 6, false),
    roughnessMap: finalizeTex(rC, 6, 6, false)
  };
  return setCache[key];
}

export function getArenaFloorTexture(surface: string, baseHex: string, accentHex: string): THREE.CanvasTexture {
  return getArenaPBRFloorSet(surface, baseHex, accentHex).map;
}

/**
 * Generates a bright, smooth, balanced procedural HDR-like studio/arena reflection environment.
 * Eliminates black crushed reflections AND harsh high-contrast light streaks.
 */
export function buildRealisticEnvironment(
  renderer: THREE.WebGLRenderer,
  opts: { topColor?: string; horizonColor?: string; groundColor?: string; keyColor?: string; rimColor?: string; warmth?: number } = {}
): { texture: THREE.Texture; dispose: () => void } {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();

  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: {
      topColor: { value: new THREE.Color(opts.topColor ?? '#3b5c82') },
      horizonColor: { value: new THREE.Color(opts.horizonColor ?? '#9ab8d4') },
      groundColor: { value: new THREE.Color(opts.groundColor ?? '#4a525e') }
    },
    vertexShader: `varying vec3 vPos; void main(){ vPos = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      uniform vec3 topColor; uniform vec3 horizonColor; uniform vec3 groundColor; varying vec3 vPos;
      void main() {
        float y = vPos.y;
        vec3 col = y >= 0.0
          ? mix(horizonColor, topColor, pow(y, 0.72))
          : mix(horizonColor * 0.72, groundColor, pow(-y, 0.55));
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  envScene.add(new THREE.Mesh(new THREE.SphereGeometry(50, 24, 16), skyMat));

  // Broad soft overhead skylight panels (gentle multiplier -> lush satin reflections, no harsh glare)
  const stripMatKey = new THREE.MeshBasicMaterial({ color: new THREE.Color(opts.keyColor ?? '#fff7e8').multiplyScalar(2.1) });
  for (const z of [-11, 0, 11]) {
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(30, 6), stripMatKey);
    strip.position.set(0, 16, z);
    strip.rotation.x = Math.PI / 2;
    envScene.add(strip);
  }

  // Wide cool cyan/sky side softbox
  const rimPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(26, 14),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(opts.rimColor ?? '#72ceff').multiplyScalar(1.85), side: THREE.DoubleSide })
  );
  rimPanel.position.set(-18, 6, -6);
  rimPanel.lookAt(0, 0, 0);
  envScene.add(rimPanel);

  // Warm industrial bounce fill
  const warmPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 12),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffbe6b').multiplyScalar(1.65 * (opts.warmth ?? 1.0)), side: THREE.DoubleSide })
  );
  warmPanel.position.set(18, 5, 8);
  warmPanel.lookAt(0, 0, 0);
  envScene.add(warmPanel);

  // Soft lower bounce ring so undersides of robots never go pitch black
  const bounceFloor = new THREE.Mesh(
    new THREE.CircleGeometry(28, 24),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#7c8b9e').multiplyScalar(0.85), side: THREE.DoubleSide })
  );
  bounceFloor.rotation.x = -Math.PI / 2;
  bounceFloor.position.y = -10;
  envScene.add(bounceFloor);

  const rt = pmrem.fromScene(envScene, 0.045);
  return {
    texture: rt.texture,
    dispose: () => {
      rt.dispose();
      pmrem.dispose();
    }
  };
}
