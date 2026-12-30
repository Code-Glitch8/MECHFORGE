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

// Convert grayscale height canvas into a true tangent-space RGB normal map via Sobel filter
function heightToNormalCanvas(heightCanvas: HTMLCanvasElement, strength = 2.4): HTMLCanvasElement {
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

// Deterministic seeded noise helper for crisp repeatable surface detail
function hash2(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

/**
 * Generates paired PBR maps (albedo tint, tangent normal, roughness, metalness)
 * for brushed riveted industrial armor plating with micro-scratches & edge wear.
 */
export function getArmorPBRSet(): PBRMapSet {
  if (setCache.armor) return setCache.armor;
  const s = 512;
  const [albedoC, aCtx] = makeCanvas(s, s);
  const [heightC, hCtx] = makeCanvas(s, s);
  const [roughC, rCtx] = makeCanvas(s, s);
  const [metalC, mCtx] = makeCanvas(s, s);

  // Neutral white-gray base so material color tints armor cleanly
  aCtx.fillStyle = '#e5e9ee';
  aCtx.fillRect(0, 0, s, s);
  hCtx.fillStyle = '#909090';
  hCtx.fillRect(0, 0, s, s);
  rCtx.fillStyle = '#626262'; // ~0.38 satin painted metal base roughness
  rCtx.fillRect(0, 0, s, s);
  mCtx.fillStyle = '#c8c8c8'; // ~0.78 base metallic
  mCtx.fillRect(0, 0, s, s);

  // Subtle brushed directional grain & micro-mottling
  for (let i = 0; i < 2400; i++) {
    const x = hash2(i, 1.3) * s;
    const y = hash2(i, 2.7) * s;
    const len = 18 + hash2(i, 4.1) * 90;
    const v = 215 + Math.floor((hash2(i, 5.9) - 0.5) * 34);
    aCtx.strokeStyle = `rgba(${v},${v},${v},0.16)`;
    aCtx.beginPath(); aCtx.moveTo(x, y); aCtx.lineTo(x + len, y); aCtx.stroke();

    const hv = 132 + Math.floor((hash2(i, 7.2) - 0.5) * 28);
    hCtx.strokeStyle = `rgba(${hv},${hv},${hv},0.22)`;
    hCtx.beginPath(); hCtx.moveTo(x, y); hCtx.lineTo(x + len, y); hCtx.stroke();

    const rv = 78 + Math.floor((hash2(i, 8.8) - 0.5) * 52);
    rCtx.strokeStyle = `rgba(${rv},${rv},${rv},0.22)`;
    rCtx.beginPath(); rCtx.moveTo(x, y); rCtx.lineTo(x + len, y); rCtx.stroke();
  }

  // Deep machined panel seams
  const seams = [0, 256];
  for (const p of seams) {
    aCtx.fillStyle = 'rgba(40,46,54,0.55)';
    aCtx.fillRect(0, p, s, 4); aCtx.fillRect(p, 0, 4, s);
    hCtx.fillStyle = '#181818';
    hCtx.fillRect(0, p, s, 5); hCtx.fillRect(p, 0, 5, s);
    rCtx.fillStyle = '#d4d4d4'; // grime in seams -> rough
    rCtx.fillRect(0, p, s, 7); rCtx.fillRect(p, 0, 7, s);
    mCtx.fillStyle = '#363636'; // grime non-metallic
    mCtx.fillRect(0, p, s, 7); mCtx.fillRect(p, 0, 7, s);

    // Chipped metallic edge-wear highlights right next to panel seams!
    aCtx.fillStyle = 'rgba(255,255,255,0.42)';
    aCtx.fillRect(0, p + 5, s, 2); aCtx.fillRect(p + 5, 0, 2, s);
    rCtx.fillStyle = '#323232'; // polished raw metal along worn edge
    rCtx.fillRect(0, p + 5, s, 3); rCtx.fillRect(p + 5, 0, 3, s);
    mCtx.fillStyle = '#f8f8f8';
    mCtx.fillRect(0, p + 5, s, 3); mCtx.fillRect(p + 5, 0, 3, s);
  }

  // Secondary recessed access hatch
  hCtx.strokeStyle = '#323232'; hCtx.lineWidth = 3; hCtx.strokeRect(44, 44, 168, 168);
  aCtx.strokeStyle = 'rgba(55,62,70,0.45)'; aCtx.lineWidth = 2; aCtx.strokeRect(44, 44, 168, 168);

  // Diagonal louver vents in one quadrant
  for (let i = 0; i < 6; i++) {
    const vy = 304 + i * 24;
    hCtx.fillStyle = '#242424'; hCtx.fillRect(300, vy, 164, 10);
    aCtx.fillStyle = 'rgba(30,36,42,0.7)'; aCtx.fillRect(300, vy, 164, 10);
    rCtx.fillStyle = '#cccccc'; rCtx.fillRect(300, vy, 164, 10);
  }

  // Raised hex rivets around panels
  const rivetPos = [18, 86, 170, 238, 274, 342, 426, 494];
  for (const rx of rivetPos) {
    for (const ry of [18, 238, 274, 494]) {
      hCtx.fillStyle = '#e8e8e8';
      hCtx.beginPath(); hCtx.arc(rx, ry, 4.2, 0, Math.PI * 2); hCtx.fill();
      hCtx.fillStyle = '#505050';
      hCtx.beginPath(); hCtx.arc(rx, ry, 1.5, 0, Math.PI * 2); hCtx.fill();
      rCtx.fillStyle = '#2c2c2c';
      rCtx.beginPath(); rCtx.arc(rx, ry, 4.5, 0, Math.PI * 2); rCtx.fill();
      mCtx.fillStyle = '#ffffff';
      mCtx.beginPath(); mCtx.arc(rx, ry, 4.5, 0, Math.PI * 2); mCtx.fill();
    }
  }

  // Subtle surface scratches
  for (let i = 0; i < 75; i++) {
    const sx = hash2(i, 11.4) * s;
    const sy = hash2(i, 13.7) * s;
    const ex = sx + (hash2(i, 15.1) - 0.5) * 48;
    const ey = sy + (hash2(i, 17.8) - 0.5) * 32;
    aCtx.strokeStyle = 'rgba(255,255,255,0.28)';
    aCtx.lineWidth = 1;
    aCtx.beginPath(); aCtx.moveTo(sx, sy); aCtx.lineTo(ex, ey); aCtx.stroke();
    rCtx.strokeStyle = '#303030';
    rCtx.beginPath(); rCtx.moveTo(sx, sy); rCtx.lineTo(ex, ey); rCtx.stroke();
    mCtx.strokeStyle = '#ffffff';
    mCtx.beginPath(); mCtx.moveTo(sx, sy); mCtx.lineTo(ex, ey); mCtx.stroke();
  }

  const normalC = heightToNormalCanvas(heightC, 2.8);
  setCache.armor = {
    map: finalizeTex(albedoC, 1, 1, true),
    normalMap: finalizeTex(normalC, 1, 1, false),
    roughnessMap: finalizeTex(roughC, 1, 1, false),
    metalnessMap: finalizeTex(metalC, 1, 1, false)
  };
  return setCache.armor;
}

/**
 * Generates paired PBR maps for bare machined steel / brushed titanium.
 */
export function getBrushedSteelPBRSet(): PBRMapSet {
  if (setCache.steel) return setCache.steel;
  const s = 256;
  const [aC, aCtx] = makeCanvas(s, s);
  const [hC, hCtx] = makeCanvas(s, s);
  const [rC, rCtx] = makeCanvas(s, s);

  aCtx.fillStyle = '#dce2e8'; aCtx.fillRect(0, 0, s, s);
  hCtx.fillStyle = '#808080'; hCtx.fillRect(0, 0, s, s);
  rCtx.fillStyle = '#3a3a3a'; rCtx.fillRect(0, 0, s, s);

  for (let i = 0; i < 1600; i++) {
    const y = hash2(i, 3.1) * s;
    const x = hash2(i, 4.9) * s;
    const len = 30 + hash2(i, 6.2) * 120;
    const shade = 195 + Math.floor(hash2(i, 9.4) * 60);
    aCtx.strokeStyle = `rgba(${shade},${shade},${shade},0.28)`;
    aCtx.beginPath(); aCtx.moveTo(x, y); aCtx.lineTo(x + len, y); aCtx.stroke();
    const hv = 100 + Math.floor(hash2(i, 12.1) * 56);
    hCtx.strokeStyle = `rgba(${hv},${hv},${hv},0.35)`;
    hCtx.beginPath(); hCtx.moveTo(x, y); hCtx.lineTo(x + len, y); hCtx.stroke();
    const rv = 32 + Math.floor(hash2(i, 14.3) * 48);
    rCtx.strokeStyle = `rgba(${rv},${rv},${rv},0.32)`;
    rCtx.beginPath(); rCtx.moveTo(x, y); rCtx.lineTo(x + len, y); rCtx.stroke();
  }

  setCache.steel = {
    map: finalizeTex(aC, 1, 1, true),
    normalMap: finalizeTex(heightToNormalCanvas(hC, 1.8), 1, 1, false),
    roughnessMap: finalizeTex(rC, 1, 1, false)
  };
  return setCache.steel;
}

/**
 * Generates paired PBR maps for carbon-weave / matte structural under-frame.
 */
export function getCarbonPBRSet(): PBRMapSet {
  if (setCache.carbon) return setCache.carbon;
  const s = 128;
  const [aC, aCtx] = makeCanvas(s, s);
  const [hC, hCtx] = makeCanvas(s, s);
  const [rC, rCtx] = makeCanvas(s, s);

  aCtx.fillStyle = '#1b2026'; aCtx.fillRect(0, 0, s, s);
  hCtx.fillStyle = '#505050'; hCtx.fillRect(0, 0, s, s);
  rCtx.fillStyle = '#909090'; rCtx.fillRect(0, 0, s, s);

  for (let y = 0; y < s; y += 8) {
    for (let x = 0; x < s; x += 8) {
      const alt = ((x + y) / 8) % 2 === 0;
      aCtx.fillStyle = alt ? '#282f38' : '#181c22';
      aCtx.fillRect(x, y, 7, 7);
      hCtx.fillStyle = alt ? '#c0c0c0' : '#404040';
      hCtx.fillRect(x, y, 7, 7);
      rCtx.fillStyle = alt ? '#666666' : '#a8a8a8';
      rCtx.fillRect(x, y, 7, 7);
    }
  }
  setCache.carbon = {
    map: finalizeTex(aC, 3, 3, true),
    normalMap: finalizeTex(heightToNormalCanvas(hC, 2.2), 3, 3, false),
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
  ctx.fillStyle = '#1a1e24';
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = '#d98f16';
  for (let i = -256; i < 512; i += 48) {
    ctx.beginPath();
    ctx.moveTo(i, 0); ctx.lineTo(i + 24, 0);
    ctx.lineTo(i - 232, 256); ctx.lineTo(i - 256, 256);
    ctx.closePath(); ctx.fill();
  }
  // Scuffing & oil stains
  for (let i = 0; i < 650; i++) {
    ctx.fillStyle = hash2(i, 4.4) > 0.4 ? 'rgba(0,0,0,0.28)' : 'rgba(200,200,200,0.14)';
    ctx.fillRect(hash2(i, 1.1) * 256, hash2(i, 2.2) * 256, 2 + hash2(i, 3.3) * 14, 2);
  }
  texCache.hazard = finalizeTex(c, 3, 1, true);
  return texCache.hazard;
}

export function getTreadTexture(): THREE.CanvasTexture {
  if (texCache.tread) return texCache.tread;
  const [c, ctx] = makeCanvas(128, 256);
  ctx.fillStyle = '#17191d';
  ctx.fillRect(0, 0, 128, 256);
  for (let y = 0; y < 256; y += 32) {
    ctx.fillStyle = '#2c3138';
    ctx.fillRect(6, y + 3, 116, 18);
    ctx.fillStyle = '#48505a';
    ctx.fillRect(12, y + 6, 44, 11);
    ctx.fillRect(72, y + 6, 44, 11);
    ctx.fillStyle = '#0e1013';
    ctx.fillRect(0, y + 23, 128, 9);
  }
  texCache.tread = finalizeTex(c, 1, 2, true);
  return texCache.tread;
}

/**
 * Generates paired PBR maps (albedo, normal, roughness) for realistic arena floors.
 */
export function getArenaPBRFloorSet(surface: string, baseHex: string, accentHex: string): PBRMapSet {
  const key = `arena_pbr_${surface}_${baseHex}`;
  if (setCache[key]) return setCache[key];
  const s = 512;
  const [aC, aCtx] = makeCanvas(s, s);
  const [hC, hCtx] = makeCanvas(s, s);
  const [rC, rCtx] = makeCanvas(s, s);

  aCtx.fillStyle = baseHex; aCtx.fillRect(0, 0, s, s);
  hCtx.fillStyle = '#808080'; hCtx.fillRect(0, 0, s, s);
  rCtx.fillStyle = surface === 'ice' ? '#2c2c2c' : surface === 'basalt' || surface === 'volcanic' ? '#c8c8c8' : '#787878';
  rCtx.fillRect(0, 0, s, s);

  // Organic noise / weathering
  for (let i = 0; i < 1800; i++) {
    const x = hash2(i, 2.1) * s;
    const y = hash2(i, 3.3) * s;
    const sz = 4 + hash2(i, 5.7) * 34;
    const light = hash2(i, 7.7) > 0.5;
    aCtx.fillStyle = light ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.08)';
    aCtx.fillRect(x, y, sz, sz * (0.4 + hash2(i, 8.1) * 0.7));
    hCtx.fillStyle = light ? 'rgba(220,220,220,0.12)' : 'rgba(40,40,40,0.14)';
    hCtx.fillRect(x, y, sz, sz * 0.6);
    rCtx.fillStyle = light ? 'rgba(210,210,210,0.12)' : 'rgba(40,40,40,0.15)';
    rCtx.fillRect(x, y, sz, sz * 0.6);
  }

  if (surface === 'ice') {
    // Glossy cracked glacial ice with frosty rough ridges
    for (let i = 0; i < 42; i++) {
      let x = hash2(i, 1.5) * s;
      let y = hash2(i, 2.5) * s;
      aCtx.strokeStyle = 'rgba(235,248,255,0.45)'; aCtx.lineWidth = 1.5 + hash2(i, 9) * 2;
      hCtx.strokeStyle = '#141414'; hCtx.lineWidth = 3;
      rCtx.strokeStyle = '#d8d8d8'; rCtx.lineWidth = 4;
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
    // Cracked obsidian slabs with subtle glowing ember veins
    for (let i = 0; i < 36; i++) {
      let x = hash2(i, 3.2) * s;
      let y = hash2(i, 4.4) * s;
      aCtx.strokeStyle = i % 3 === 0 ? 'rgba(255,82,22,0.55)' : 'rgba(10,8,8,0.65)';
      aCtx.lineWidth = i % 3 === 0 ? 2.5 : 3;
      hCtx.strokeStyle = '#121212'; hCtx.lineWidth = 5;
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
    // Heavy bolted industrial steel/concrete deck plates with reflective damp scuffs
    for (let p = 0; p <= s; p += 128) {
      aCtx.fillStyle = 'rgba(0,0,0,0.48)'; aCtx.fillRect(0, p, s, 4); aCtx.fillRect(p, 0, 4, s);
      hCtx.fillStyle = '#181818'; hCtx.fillRect(0, p, s, 5); hCtx.fillRect(p, 0, 5, s);
      rCtx.fillStyle = '#d0d0d0'; rCtx.fillRect(0, p, s, 6); rCtx.fillRect(p, 0, 6, s);
    }
    for (let y = 0; y < s; y += 128) {
      for (let x = 0; x < s; x += 128) {
        aCtx.strokeStyle = 'rgba(255,255,255,0.06)'; aCtx.lineWidth = 2;
        aCtx.strokeRect(x + 12, y + 12, 104, 104);
        // Subtle bolts
        hCtx.fillStyle = '#e4e4e4';
        for (const [bx, by] of [[18, 18], [110, 18], [18, 110], [110, 110]]) {
          hCtx.beginPath(); hCtx.arc(x + bx, y + by, 3, 0, Math.PI * 2); hCtx.fill();
        }
      }
    }
    if (surface === 'electric' || surface === 'magnetic') {
      aCtx.strokeStyle = accentHex; aCtx.globalAlpha = 0.25; aCtx.lineWidth = 4;
      aCtx.beginPath(); aCtx.arc(256, 256, 170, 0, Math.PI * 2); aCtx.stroke();
      aCtx.globalAlpha = 1;
    }
  }

  setCache[key] = {
    map: finalizeTex(aC, 6, 6, true),
    normalMap: finalizeTex(heightToNormalCanvas(hC, 3.0), 6, 6, false),
    roughnessMap: finalizeTex(rC, 6, 6, false)
  };
  return setCache[key];
}

export function getArenaFloorTexture(surface: string, baseHex: string, accentHex: string): THREE.CanvasTexture {
  return getArenaPBRFloorSet(surface, baseHex, accentHex).map;
}

/**
 * Generates an HDR-style procedural studio/arena environment reflection map via PMREMGenerator
 * so brushed titanium, chrome pistons, glass visors, and painted armor reflect real specular softboxes & sky gradients!
 */
export function buildRealisticEnvironment(
  renderer: THREE.WebGLRenderer,
  opts: { topColor?: string; horizonColor?: string; groundColor?: string; keyColor?: string; rimColor?: string } = {}
): { texture: THREE.Texture; dispose: () => void } {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();

  // Gradient sky dome inside reflection probe
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: {
      topColor: { value: new THREE.Color(opts.topColor ?? '#1b2c44') },
      horizonColor: { value: new THREE.Color(opts.horizonColor ?? '#5f7b99') },
      groundColor: { value: new THREE.Color(opts.groundColor ?? '#1e1b18') }
    },
    vertexShader: `varying vec3 vPos; void main(){ vPos = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      uniform vec3 topColor; uniform vec3 horizonColor; uniform vec3 groundColor; varying vec3 vPos;
      void main() {
        float y = vPos.y;
        vec3 col = y >= 0.0 ? mix(horizonColor, topColor, pow(y, 0.7)) : mix(horizonColor * 0.55, groundColor, pow(-y, 0.6));
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  envScene.add(new THREE.Mesh(new THREE.SphereGeometry(50, 24, 16), skyMat));

  // Overhead studio softbox strip lights -> crisp long metallic reflections!
  const stripMatKey = new THREE.MeshBasicMaterial({ color: new THREE.Color(opts.keyColor ?? '#fff4e0').multiplyScalar(4.2) });
  for (const z of [-10, 0, 10]) {
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(24, 2.2), stripMatKey);
    strip.position.set(0, 16, z);
    strip.rotation.x = Math.PI / 2;
    envScene.add(strip);
  }
  // Strong side rim panel -> gorgeous metallic edge glint!
  const rimPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(22, 9),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(opts.rimColor ?? '#56c2ff').multiplyScalar(3.4), side: THREE.DoubleSide })
  );
  rimPanel.position.set(-18, 5, -6);
  rimPanel.lookAt(0, 0, 0);
  envScene.add(rimPanel);

  // Warm industrial side bounce
  const warmPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 8),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffaa4a').multiplyScalar(2.6), side: THREE.DoubleSide })
  );
  warmPanel.position.set(18, 4, 8);
  warmPanel.lookAt(0, 0, 0);
  envScene.add(warmPanel);

  const rt = pmrem.fromScene(envScene, 0.025);
  return {
    texture: rt.texture,
    dispose: () => {
      rt.dispose();
      pmrem.dispose();
    }
  };
}
