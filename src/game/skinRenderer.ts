import * as THREE from 'three';
import type { SkinDef, SkinPattern } from './types';

interface SkinMapSet {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  metalnessMap: THREE.CanvasTexture;
  emissiveMap?: THREE.CanvasTexture;
}

const skinTexCache = new Map<string, SkinMapSet>();
const MAX_CACHED_SETS = 48;

function hash2(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function heightToNormal(heightCanvas: HTMLCanvasElement, strength = 1.6): HTMLCanvasElement {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const src = heightCanvas.getContext('2d')!.getImageData(0, 0, w, h).data;
  const [out, ctx] = makeCanvas(w, h);
  const img = ctx.createImageData(w, h);
  const dst = img.data;
  const s = (x: number, y: number) => src[((((y % h) + h) % h) * w + (((x % w) + w) % w)) * 4] / 255;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (s(x + 1, y - 1) + 2 * s(x + 1, y) + s(x + 1, y + 1) - (s(x - 1, y - 1) + 2 * s(x - 1, y) + s(x - 1, y + 1))) * strength;
      const dy = (s(x - 1, y + 1) + 2 * s(x, y + 1) + s(x + 1, y + 1) - (s(x - 1, y - 1) + 2 * s(x, y - 1) + s(x + 1, y - 1))) * strength;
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

function finalize(c: HTMLCanvasElement, srgb = false, repeat = 1): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.anisotropy = 8;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.needsUpdate = true;
  return t;
}

function drawPattern(
  pattern: SkinPattern,
  aCtx: CanvasRenderingContext2D,
  hCtx: CanvasRenderingContext2D,
  rCtx: CanvasRenderingContext2D,
  mCtx: CanvasRenderingContext2D,
  eCtx: CanvasRenderingContext2D | null,
  s: number,
  primary: string,
  secondary: string,
  accent: string,
  decalText?: string
) {
  aCtx.fillStyle = primary;
  aCtx.fillRect(0, 0, s, s);
  hCtx.fillStyle = '#808080';
  hCtx.fillRect(0, 0, s, s);
  rCtx.fillStyle = '#787878';
  rCtx.fillRect(0, 0, s, s);
  mCtx.fillStyle = '#909090';
  mCtx.fillRect(0, 0, s, s);
  if (eCtx) {
    eCtx.fillStyle = '#000000';
    eCtx.fillRect(0, 0, s, s);
  }

  // Fine brushing / surface grain across every skin
  for (let i = 0; i < 650; i++) {
    const x = hash2(i, 1.9) * s;
    const y = hash2(i, 3.1) * s;
    const len = 14 + hash2(i, 4.7) * 58;
    aCtx.strokeStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)';
    aCtx.beginPath(); aCtx.moveTo(x, y); aCtx.lineTo(x + len, y); aCtx.stroke();
    hCtx.strokeStyle = i % 2 === 0 ? 'rgba(165,165,165,0.14)' : 'rgba(95,95,95,0.14)';
    hCtx.beginPath(); hCtx.moveTo(x, y); hCtx.lineTo(x + len, y); hCtx.stroke();
  }

  if (pattern === 'twotone') {
    aCtx.fillStyle = secondary;
    aCtx.beginPath();
    aCtx.moveTo(0, s * 0.56);
    aCtx.lineTo(s, s * 0.34);
    aCtx.lineTo(s, s);
    aCtx.lineTo(0, s);
    aCtx.closePath();
    aCtx.fill();
    aCtx.strokeStyle = accent;
    aCtx.lineWidth = 10;
    aCtx.beginPath();
    aCtx.moveTo(0, s * 0.56);
    aCtx.lineTo(s, s * 0.34);
    aCtx.stroke();
    rCtx.fillStyle = '#505050';
    rCtx.fillRect(0, s * 0.5, s, 26);
  } else if (pattern === 'stripes') {
    for (let i = -s; i < s * 2; i += 64) {
      aCtx.fillStyle = secondary;
      aCtx.beginPath();
      aCtx.moveTo(i, 0); aCtx.lineTo(i + 22, 0); aCtx.lineTo(i - s + 22, s); aCtx.lineTo(i - s, s);
      aCtx.closePath(); aCtx.fill();
    }
    aCtx.fillStyle = accent;
    aCtx.fillRect(0, s * 0.72, s, 18);
    mCtx.fillStyle = '#cfcfcf';
    mCtx.fillRect(0, s * 0.72, s, 18);
  } else if (pattern === 'camo') {
    for (let i = 0; i < 24; i++) {
      const cx = hash2(i, 5.2) * s;
      const cy = hash2(i, 8.1) * s;
      const rx = 28 + hash2(i, 2.3) * 56;
      const ry = 18 + hash2(i, 9.7) * 34;
      aCtx.fillStyle = i % 4 === 0 ? accent : secondary;
      aCtx.globalAlpha = i % 4 === 0 ? 0.55 : 0.72;
      aCtx.beginPath();
      aCtx.moveTo(cx - rx, cy - ry * 0.4);
      aCtx.lineTo(cx + rx * 0.6, cy - ry);
      aCtx.lineTo(cx + rx, cy + ry * 0.5);
      aCtx.lineTo(cx - rx * 0.5, cy + ry);
      aCtx.closePath();
      aCtx.fill();
    }
    aCtx.globalAlpha = 1;
  } else if (pattern === 'carbon') {
    const step = 12;
    for (let y = 0; y < s; y += step) {
      for (let x = 0; x < s; x += step) {
        const alt = ((x + y) / step) % 2 === 0;
        aCtx.fillStyle = alt ? secondary : primary;
        aCtx.globalAlpha = 0.55;
        aCtx.fillRect(x, y, step - 1, step - 1);
        hCtx.fillStyle = alt ? '#b8b8b8' : '#585858';
        hCtx.fillRect(x, y, step - 1, step - 1);
        rCtx.fillStyle = alt ? '#565656' : '#969696';
        rCtx.fillRect(x, y, step - 1, step - 1);
      }
    }
    aCtx.globalAlpha = 1;
    aCtx.strokeStyle = accent;
    aCtx.lineWidth = 6;
    aCtx.beginPath();
    aCtx.moveTo(0, s * 0.5); aCtx.lineTo(s, s * 0.5);
    aCtx.stroke();
    if (eCtx) {
      eCtx.strokeStyle = accent;
      eCtx.lineWidth = 4;
      eCtx.beginPath(); eCtx.moveTo(0, s * 0.5); eCtx.lineTo(s, s * 0.5); eCtx.stroke();
    }
  } else if (pattern === 'hex') {
    const rad = 22;
    const dx = rad * 1.5;
    const dy = rad * Math.sqrt(3);
    for (let row = -1; row < s / dy + 2; row++) {
      for (let col = -1; col < s / dx + 2; col++) {
        const cx = col * dx;
        const cy = row * dy + (col % 2 ? dy / 2 : 0);
        const trace = (xCtx: CanvasRenderingContext2D) => {
          xCtx.beginPath();
          for (let k = 0; k < 6; k++) {
            const ang = (k / 6) * Math.PI * 2;
            const px = cx + Math.cos(ang) * (rad - 2);
            const py = cy + Math.sin(ang) * (rad - 2);
            if (k === 0) xCtx.moveTo(px, py); else xCtx.lineTo(px, py);
          }
          xCtx.closePath();
        };
        trace(aCtx);
        aCtx.fillStyle = (row + col) % 5 === 0 ? secondary : primary;
        aCtx.fill();
        aCtx.strokeStyle = (row * 3 + col) % 7 === 0 ? accent : 'rgba(20,28,38,0.5)';
        aCtx.lineWidth = 2;
        aCtx.stroke();

        trace(hCtx);
        hCtx.strokeStyle = '#303030';
        hCtx.lineWidth = 3;
        hCtx.stroke();

        if (eCtx && (row * 3 + col) % 7 === 0) {
          trace(eCtx);
          eCtx.strokeStyle = accent;
          eCtx.lineWidth = 2.5;
          eCtx.stroke();
        }
      }
    }
  } else if (pattern === 'circuit') {
    for (let i = 0; i < 26; i++) {
      let x = Math.floor(hash2(i, 1.1) * 16) * (s / 16);
      let y = Math.floor(hash2(i, 2.2) * 16) * (s / 16);
      const drawLine = (ctx: CanvasRenderingContext2D, col: string, lw: number) => {
        ctx.strokeStyle = col; ctx.lineWidth = lw;
        ctx.beginPath(); ctx.moveTo(x, y);
        const mx = x + (hash2(i, 4.4) > 0.5 ? 64 : -64);
        const my = y + (hash2(i, 6.6) > 0.5 ? 64 : -64);
        ctx.lineTo(mx, y); ctx.lineTo(mx, my);
        ctx.stroke();
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.arc(mx, my, lw * 1.4, 0, Math.PI * 2); ctx.fill();
      };
      drawLine(aCtx, i % 2 === 0 ? accent : secondary, 3);
      drawLine(hCtx, '#d8d8d8', 4);
      if (eCtx && i % 2 === 0) drawLine(eCtx, accent, 3);
    }
  } else if (pattern === 'damascus') {
    for (let y = 0; y < s; y += 6) {
      const waveA = (ctx: CanvasRenderingContext2D, col: string, lw: number) => {
        ctx.strokeStyle = col; ctx.lineWidth = lw;
        ctx.beginPath();
        for (let x = 0; x <= s; x += 8) {
          const wy = y + Math.sin(x * 0.032 + y * 0.025) * 12 + Math.cos(x * 0.018 - y * 0.04) * 7;
          if (x === 0) ctx.moveTo(x, wy); else ctx.lineTo(x, wy);
        }
        ctx.stroke();
      };
      waveA(aCtx, y % 24 === 0 ? accent : secondary, y % 24 === 0 ? 2.6 : 3.2);
      waveA(hCtx, y % 18 === 0 ? '#c8c8c8' : '#585858', 3);
      waveA(rCtx, y % 24 === 0 ? '#303030' : '#808080', 3);
      if (eCtx && y % 36 === 0) waveA(eCtx, accent, 2.2);
    }
  } else if (pattern === 'prism') {
    const grad = aCtx.createLinearGradient(0, 0, s, s);
    grad.addColorStop(0, primary);
    grad.addColorStop(0.35, secondary);
    grad.addColorStop(0.68, accent);
    grad.addColorStop(1, primary);
    aCtx.fillStyle = grad;
    aCtx.fillRect(0, 0, s, s);
    // Faceted holographic shards
    for (let i = 0; i < 28; i++) {
      const x1 = hash2(i, 1.3) * s;
      const y1 = hash2(i, 2.7) * s;
      aCtx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.2)' : i % 3 === 1 ? 'rgba(56,232,255,0.22)' : 'rgba(255,110,199,0.22)';
      aCtx.beginPath();
      aCtx.moveTo(x1, y1);
      aCtx.lineTo(x1 + 58, y1 - 24);
      aCtx.lineTo(x1 + 32, y1 + 56);
      aCtx.closePath();
      aCtx.fill();
      hCtx.strokeStyle = '#e0e0e0';
      hCtx.lineWidth = 2;
      hCtx.beginPath();
      hCtx.moveTo(x1, y1); hCtx.lineTo(x1 + 58, y1 - 24); hCtx.lineTo(x1 + 32, y1 + 56); hCtx.closePath();
      hCtx.stroke();
      if (eCtx && i % 2 === 0) {
        eCtx.strokeStyle = i % 4 === 0 ? accent : secondary;
        eCtx.lineWidth = 2.8;
        eCtx.beginPath();
        eCtx.moveTo(x1, y1); eCtx.lineTo(x1 + 58, y1 - 24);
        eCtx.stroke();
      }
    }
  }

  // Shared panel seams, rivets & subtle edge wear across ALL skins for engineered authenticity
  for (const p of [0, 128]) {
    aCtx.fillStyle = 'rgba(18,24,34,0.42)';
    aCtx.fillRect(0, p, s, 3); aCtx.fillRect(p, 0, 3, s);
    hCtx.fillStyle = '#2c2c2c';
    hCtx.fillRect(0, p, s, 3); hCtx.fillRect(p, 0, 3, s);
    aCtx.fillStyle = 'rgba(255,255,255,0.22)';
    aCtx.fillRect(0, p + 3, s, 1.5); aCtx.fillRect(p + 3, 0, 1.5, s);
  }
  for (const rx of [12, 116, 140, 244]) {
    for (const ry of [12, 116, 140, 244]) {
      hCtx.fillStyle = '#d0d0d0';
      hCtx.beginPath(); hCtx.arc(rx, ry, 2.5, 0, Math.PI * 2); hCtx.fill();
      mCtx.fillStyle = '#eaeaea';
      mCtx.beginPath(); mCtx.arc(rx, ry, 2.5, 0, Math.PI * 2); mCtx.fill();
    }
  }

  if (decalText) {
    aCtx.save();
    aCtx.font = 'bold 20px "Chakra Petch", sans-serif';
    aCtx.fillStyle = 'rgba(255,255,255,0.68)';
    aCtx.fillText(decalText, 24, 42);
    aCtx.restore();
  }
}

export function getSkinTextureSet(skin: SkinDef): SkinMapSet {
  const key = `${skin.pattern}_${skin.primaryColor}_${skin.secondaryColor}_${skin.accentColor}_${skin.decalText ?? ''}`;
  const hit = skinTexCache.get(key);
  if (hit) return hit;

  if (skinTexCache.size >= MAX_CACHED_SETS) {
    const oldest = skinTexCache.keys().next().value;
    if (oldest) {
      const oldSet = skinTexCache.get(oldest);
      oldSet?.map.dispose();
      oldSet?.normalMap.dispose();
      oldSet?.roughnessMap.dispose();
      oldSet?.metalnessMap.dispose();
      oldSet?.emissiveMap?.dispose();
      skinTexCache.delete(oldest);
    }
  }

  const s = 256;
  const [aC, aCtx] = makeCanvas(s, s);
  const [hC, hCtx] = makeCanvas(s, s);
  const [rC, rCtx] = makeCanvas(s, s);
  const [mC, mCtx] = makeCanvas(s, s);
  const useEmissive = Boolean(skin.emissiveColor && (skin.emissiveIntensity ?? 0) > 0.05);
  const [eC, eCtx] = useEmissive ? makeCanvas(s, s) : [null, null];

  drawPattern(
    skin.pattern, aCtx, hCtx, rCtx, mCtx, eCtx, s,
    skin.primaryColor, skin.secondaryColor, skin.accentColor, skin.decalText
  );

  const rep = skin.pattern === 'carbon' || skin.pattern === 'hex' ? 2 : 1;
  const out: SkinMapSet = {
    map: finalize(aC, true, rep),
    normalMap: finalize(heightToNormal(hC, 1.35 * (skin.normalStrength ?? 1)), false, rep),
    roughnessMap: finalize(rC, false, rep),
    metalnessMap: finalize(mC, false, rep),
    emissiveMap: eC ? finalize(eC, true, rep) : undefined
  };
  skinTexCache.set(key, out);
  return out;
}

export interface SkinMaterialPack {
  primary: THREE.MeshPhysicalMaterial;
  secondary: THREE.MeshPhysicalMaterial;
  accent: THREE.MeshPhysicalMaterial;
  glow: THREE.MeshPhysicalMaterial;
  glass: THREE.MeshPhysicalMaterial;
  fxKind: SkinDef['fxKind'];
  baseEmissive: number;
}

export function createSkinMaterialPack(skin: SkinDef): SkinMaterialPack {
  const tex = getSkinTextureSet(skin);
  const isMyth = skin.rarity === 'mythical';
  const isLeg = skin.rarity === 'legendary';
  const emColor = skin.emissiveColor ?? skin.accentColor;
  const emInt = skin.emissiveIntensity ?? (isMyth ? 1.1 : isLeg ? 0.65 : 0);

  const primary = new THREE.MeshPhysicalMaterial({
    color: '#ffffff',
    map: tex.map,
    normalMap: tex.normalMap,
    normalScale: new THREE.Vector2(skin.normalStrength ?? 0.72, skin.normalStrength ?? 0.72),
    roughnessMap: tex.roughnessMap,
    metalnessMap: tex.metalnessMap,
    metalness: skin.metalness,
    roughness: skin.roughness,
    clearcoat: skin.clearcoat,
    clearcoatRoughness: isMyth ? 0.06 : isLeg ? 0.12 : 0.24,
    iridescence: isMyth ? 0.92 : isLeg ? 0.28 : 0,
    iridescenceIOR: 1.45,
    emissive: tex.emissiveMap ? new THREE.Color(emColor) : new THREE.Color('#000000'),
    emissiveMap: tex.emissiveMap ?? null,
    emissiveIntensity: tex.emissiveMap ? emInt : 0,
    envMapIntensity: isMyth ? 1.6 : isLeg ? 1.45 : 1.15
  });

  const secondary = new THREE.MeshPhysicalMaterial({
    color: skin.secondaryColor,
    normalMap: tex.normalMap,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughnessMap: tex.roughnessMap,
    metalness: Math.min(0.95, skin.metalness * 0.9 + 0.08),
    roughness: Math.max(0.14, skin.roughness + 0.04),
    clearcoat: skin.clearcoat * 0.85,
    clearcoatRoughness: 0.22,
    envMapIntensity: 1.15
  });

  const accent = new THREE.MeshPhysicalMaterial({
    color: skin.accentColor,
    metalness: Math.min(0.95, 0.36 + (isLeg || isMyth ? 0.45 : 0)),
    roughness: Math.max(0.14, 0.36 - (isLeg || isMyth ? 0.16 : 0)),
    clearcoat: 0.55,
    emissive: isMyth || isLeg ? new THREE.Color(skin.accentColor) : new THREE.Color('#000000'),
    emissiveIntensity: isMyth ? 0.55 : isLeg ? 0.22 : 0,
    envMapIntensity: 1.25
  });

  const glow = new THREE.MeshPhysicalMaterial({
    color: emColor,
    emissive: new THREE.Color(emColor),
    emissiveIntensity: isMyth ? 1.85 : isLeg ? 1.55 : 1.32,
    metalness: 0.1,
    roughness: 0.12,
    clearcoat: 0.75,
    envMapIntensity: 1.2
  });

  const glass = new THREE.MeshPhysicalMaterial({
    color: emColor,
    emissive: new THREE.Color(emColor),
    emissiveIntensity: isMyth ? 0.82 : 0.46,
    metalness: 0.08,
    roughness: 0.06,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.84,
    envMapIntensity: 1.5
  });

  return {
    primary,
    secondary,
    accent,
    glow,
    glass,
    fxKind: skin.fxKind ?? 'none',
    baseEmissive: emInt
  };
}

/**
 * Applies a resolved skin pack directly onto a cloned component or chassis mesh hierarchy
 * (works on BOTH Blender GLB parts and procedural fallback meshes!).
 */
export function applySkinToComponentObject(
  obj: THREE.Object3D,
  skin: SkinDef,
  ctx?: { primary: THREE.Material; secondary: THREE.Material; accent: THREE.Material; glow: THREE.Material; glass: THREE.Material }
): SkinMaterialPack | null {
  if (skin.isDefault) return null;
  const pack = createSkinMaterialPack(skin);
  const pRef = ctx?.primary;
  const sRef = ctx?.secondary;
  const aRef = ctx?.accent;
  const gRef = ctx?.glow;
  const glRef = ctx?.glass;

  obj.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    if (child.userData.isGhostEdge) return;
    const mat = child.material as THREE.Material | undefined;
    const mn = mat?.name || '';
    if (mat === pRef || mn === 'Mat_MF_Primary') {
      child.material = pack.primary;
      child.userData.skinMat = pack;
    } else if (mat === sRef || mn === 'Mat_MF_Secondary') {
      child.material = pack.secondary;
    } else if (mat === aRef || mn === 'Mat_MF_Accent') {
      child.material = pack.accent;
    } else if (mat === gRef || mn === 'Mat_MF_Glow') {
      child.material = pack.glow;
    } else if (mat === glRef || mn === 'Mat_MF_Glass') {
      child.material = pack.glass;
    }
    child.userData.sharedMaterial = false;
  });
  return pack;
}
