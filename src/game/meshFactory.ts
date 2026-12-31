import * as THREE from 'three';
import { getComponent } from './catalog';
import { cloneModelDeep, loadGLB } from './gltfLoader';
import { getArmorPBRSet, getBrushedSteelPBRSet, getCarbonPBRSet, getCeramicPBRSet, getTreadTexture } from './textures';
import type { InstalledPart, RobotDesign } from './types';

export interface RobotRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  torsoGroup: THREE.Group;
  headGroup: THREE.Object3D | null;
  armR: THREE.Object3D | null;
  armL: THREE.Object3D | null;
  legPivots: { hip: THREE.Object3D; knee?: THREE.Object3D; side: number; index: number }[];
  wheels: THREE.Object3D[];
  treadMeshes: THREE.Mesh[];
  wings: THREE.Group[];
  radars: THREE.Object3D[];
  turrets: THREE.Object3D[];
  thrusterFlames: THREE.Mesh[];
  coreMaterials: THREE.MeshStandardMaterial[];
  shieldDome: THREE.Mesh | null;
  directionalShield: THREE.Mesh | null;
  weaponMounts: { part: InstalledPart; group: THREE.Group; recoil: number; muzzle: THREE.Vector3 }[];
  mountGroups: Map<string, THREE.Object3D>;
  equipAnims: Map<string, number>;
  movementKind: string;
  baseGroundOffset: number;
  hoverAmplitude: number;
  chassisMaterials: THREE.MeshStandardMaterial[];
}

// ---------------------------------------------------------------------------
// Cached Blender-authored GLB part library (mechforge_parts.glb — all 120 parts!)
// ---------------------------------------------------------------------------
const gltfPartsMap = new Map<string, THREE.Object3D>();
let partsLoadPromise: Promise<boolean> | null = null;
const partsReadyListeners = new Set<() => void>();

export function areRobotPartsLoaded(): boolean {
  return gltfPartsMap.size > 0;
}

export function subscribeRobotPartsReady(cb: () => void): () => void {
  partsReadyListeners.add(cb);
  return () => { partsReadyListeners.delete(cb); };
}

export function preloadRobotParts(): Promise<boolean> {
  if (partsLoadPromise) return partsLoadPromise;
  partsLoadPromise = loadGLB('models/robots/mechforge_parts.glb').then((gltf) => {
    if (!gltf) return false;
    gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse((obj) => {
      if (obj.name.startsWith('part_') && obj.parent === gltf.scene) {
        const compId = obj.name.slice(5);
        gltfPartsMap.set(compId, obj);
      }
    });
    if (gltfPartsMap.size > 0) {
      partsReadyListeners.forEach((cb) => cb());
      return true;
    }
    return false;
  });
  return partsLoadPromise;
}

// Kick off background fetch lazily on client runtime
if (typeof window !== 'undefined') {
  setTimeout(() => { preloadRobotParts().catch(() => {}); }, 80);
}

// ---------------------------------------------------------------------------
// Balanced Bright PBR Material Library (varied metalness & roughness!)
// ---------------------------------------------------------------------------
function armorMat(color: string, metalness = 0.34, roughness = 0.44, clearcoat = 0.28) {
  const pbr = getArmorPBRSet();
  return new THREE.MeshPhysicalMaterial({
    color,
    map: pbr.map,
    normalMap: pbr.normalMap,
    normalScale: new THREE.Vector2(0.65, 0.65),
    roughnessMap: pbr.roughnessMap,
    metalnessMap: pbr.metalnessMap,
    metalness,
    roughness,
    clearcoat,
    clearcoatRoughness: 0.28,
    envMapIntensity: 1.05
  });
}

function ceramicMat(color = '#e6ecf2') {
  const pbr = getCeramicPBRSet();
  return new THREE.MeshPhysicalMaterial({
    color,
    map: pbr.map,
    normalMap: pbr.normalMap,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughnessMap: pbr.roughnessMap,
    metalness: 0.08,
    roughness: 0.38,
    clearcoat: 0.34,
    clearcoatRoughness: 0.2,
    envMapIntensity: 0.95
  });
}

function steelMat(color = '#c6d2de', metalness = 0.88, roughness = 0.26) {
  const pbr = getBrushedSteelPBRSet();
  return new THREE.MeshPhysicalMaterial({
    color,
    map: pbr.map,
    normalMap: pbr.normalMap,
    normalScale: new THREE.Vector2(0.35, 0.35),
    roughnessMap: pbr.roughnessMap,
    metalness,
    roughness,
    clearcoat: 0.14,
    clearcoatRoughness: 0.22,
    envMapIntensity: 1.35
  });
}

function brassMat(color = '#d9984a') {
  const pbr = getBrushedSteelPBRSet();
  return new THREE.MeshPhysicalMaterial({
    color,
    normalMap: pbr.normalMap,
    normalScale: new THREE.Vector2(0.3, 0.3),
    roughnessMap: pbr.roughnessMap,
    metalness: 0.9,
    roughness: 0.25,
    clearcoat: 0.12,
    clearcoatRoughness: 0.2,
    envMapIntensity: 1.35
  });
}

function chromeMat() {
  return new THREE.MeshPhysicalMaterial({
    color: '#e8eff7',
    metalness: 0.96,
    roughness: 0.1,
    clearcoat: 0.2,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.55
  });
}

function rubberMat(color = '#2c333c') {
  const pbr = getCarbonPBRSet();
  return new THREE.MeshPhysicalMaterial({
    color,
    normalMap: pbr.normalMap,
    normalScale: new THREE.Vector2(0.45, 0.45),
    metalness: 0.04,
    roughness: 0.86,
    envMapIntensity: 0.45
  });
}

function glassMat(color = '#42d0ff') {
  return new THREE.MeshPhysicalMaterial({
    color,
    emissive: new THREE.Color(color),
    emissiveIntensity: 0.42,
    metalness: 0.08,
    roughness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    reflectivity: 0.95,
    transparent: true,
    opacity: 0.84,
    envMapIntensity: 1.45
  });
}

function glowMat(color: string, intensity = 1.35) {
  return new THREE.MeshPhysicalMaterial({
    color,
    emissive: new THREE.Color(color),
    emissiveIntensity: intensity,
    metalness: 0.1,
    roughness: 0.14,
    clearcoat: 0.7,
    clearcoatRoughness: 0.1,
    envMapIntensity: 1.1
  });
}

function darkMat(color = '#3b4554') {
  const pbr = getCarbonPBRSet();
  return new THREE.MeshPhysicalMaterial({
    color,
    map: pbr.map,
    normalMap: pbr.normalMap,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughnessMap: pbr.roughnessMap,
    metalness: 0.22,
    roughness: 0.56,
    clearcoat: 0.08,
    clearcoatRoughness: 0.42,
    envMapIntensity: 0.75
  });
}

function createBeveledBoxGeo(w: number, h: number, d: number): THREE.BufferGeometry {
  const minDim = Math.min(w, h, d);
  if (minDim < 0.065) return new THREE.BoxGeometry(w, h, d);
  const b = Math.min(0.04, Math.max(0.01, minDim * 0.11));
  const hw = Math.max(0.004, w / 2 - b);
  const hh = Math.max(0.004, h / 2 - b);
  const depth = Math.max(0.008, d - b * 2);

  const shape = new THREE.Shape();
  shape.moveTo(-hw, -hh);
  shape.lineTo(hw, -hh);
  shape.lineTo(hw, hh);
  shape.lineTo(-hw, hh);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: minDim > 0.22 ? 2 : 1,
    curveSegments: 1
  });
  geo.translate(0, 0, -depth / 2);
  geo.computeVertexNormals();
  return geo;
}

function addBox(
  parent: THREE.Object3D, w: number, h: number, d: number,
  mat: THREE.Material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0
) {
  const m = new THREE.Mesh(createBeveledBoxGeo(w, h, d), mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function addCyl(
  parent: THREE.Object3D, rt: number, rb: number, h: number,
  mat: THREE.Material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, seg = 16
) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

export interface BuildCtx {
  primary: THREE.MeshStandardMaterial;
  secondary: THREE.MeshStandardMaterial;
  accent: THREE.MeshStandardMaterial;
  ceramic: THREE.MeshStandardMaterial;
  dark: THREE.MeshStandardMaterial;
  steel: THREE.MeshStandardMaterial;
  brass: THREE.MeshStandardMaterial;
  chrome: THREE.MeshStandardMaterial;
  rubber: THREE.MeshStandardMaterial;
  glass: THREE.MeshStandardMaterial;
  glow: THREE.MeshStandardMaterial;
  legPivots: RobotRig['legPivots'];
  wheels: THREE.Object3D[];
  treadMeshes: THREE.Mesh[];
  wings: THREE.Group[];
  radars: THREE.Object3D[];
  turrets: THREE.Object3D[];
  thrusterFlames: THREE.Mesh[];
  coreMaterials: THREE.MeshStandardMaterial[];
  shared?: boolean;
}

export function createSharedThumbContext(accentColor: string): BuildCtx {
  const ctx = makeStandaloneCtx(accentColor);
  ctx.shared = true;
  return ctx;
}

function makeStandaloneCtx(accentColor: string): BuildCtx {
  const g = glowMat(accentColor, 1.25);
  return {
    primary: armorMat('#4474ad', 0.34, 0.44, 0.28),
    secondary: armorMat('#d2deeb', 0.28, 0.42, 0.26),
    accent: armorMat(accentColor, 0.32, 0.36, 0.36),
    ceramic: ceramicMat('#e6ecf2'),
    dark: darkMat('#3b4554'),
    steel: steelMat('#c6d2de', 0.88, 0.26),
    brass: brassMat('#d9984a'),
    chrome: chromeMat(),
    rubber: rubberMat('#2c333c'),
    glass: glassMat(accentColor),
    glow: g,
    legPivots: [],
    wheels: [],
    treadMeshes: [],
    wings: [],
    radars: [],
    turrets: [],
    thrusterFlames: [],
    coreMaterials: [g]
  };
}

function bindBlenderPart(src: THREE.Object3D, ctx: BuildCtx): THREE.Group {
  const wrap = new THREE.Group();
  const cloned = cloneModelDeep(src, false);
  cloned.position.set(0, 0, 0);
  cloned.rotation.set(0, 0, 0);
  cloned.scale.set(1, 1, 1);

  cloned.traverse((obj) => {
    // Flag shared GLTF geometries so disposeObject never destroys the cached library!
    if (obj instanceof THREE.Mesh) {
      if (!ctx.shared) obj.userData.sharedFromGltf = true;
      else obj.userData.sharedFromGltf = true;
      obj.userData.sharedMaterial = Boolean(ctx.shared);
      obj.castShadow = true;
      obj.receiveShadow = true;
      const mat = obj.material as THREE.Material;
      const mn = mat?.name || '';
      if (mn === 'Mat_MF_Primary') obj.material = ctx.primary;
      else if (mn === 'Mat_MF_Secondary') obj.material = ctx.secondary;
      else if (mn === 'Mat_MF_Accent') obj.material = ctx.accent;
      else if (mn === 'Mat_MF_Ceramic') obj.material = ctx.ceramic;
      else if (mn === 'Mat_MF_Carbon') obj.material = ctx.dark;
      else if (mn === 'Mat_MF_Titanium') obj.material = ctx.steel;
      else if (mn === 'Mat_MF_Copper') obj.material = ctx.brass;
      else if (mn === 'Mat_MF_Chrome') obj.material = ctx.chrome;
      else if (mn === 'Mat_MF_Rubber') obj.material = ctx.rubber;
      else if (mn === 'Mat_MF_Glass') obj.material = ctx.glass;
      else if (mn === 'Mat_MF_Glow') obj.material = ctx.glow;
    }

    if (obj.name.startsWith('spin_')) ctx.radars.push(obj);
    else if (obj.name.startsWith('wheel_')) ctx.wheels.push(obj);
    else if (obj.name.startsWith('wing_')) ctx.wings.push(obj as THREE.Group);
    else if (obj.name.startsWith('hip_')) {
      const side = obj.name.endsWith('_R') ? 1 : -1;
      const kneeName = side > 0 ? 'knee_R' : 'knee_L';
      let knee: THREE.Object3D | undefined;
      obj.traverse((c) => {
        if (!knee && c !== obj && c.name === kneeName) knee = c;
      });
      ctx.legPivots.push({ hip: obj, knee, side, index: side > 0 ? 0 : 1 });
    } else if (obj.name.startsWith('flame_')) {
      obj.traverse((c) => {
        if (c instanceof THREE.Mesh) ctx.thrusterFlames.push(c);
      });
    }
  });

  wrap.add(cloned);
  return wrap;
}

// Builds a rich 3D mechanical mesh for ANY of the 120 component IDs (Blender GLB first, crisp procedural fallback)
export function buildComponentMesh(componentId: string, ctxOverride?: BuildCtx, accentOverride?: string): THREE.Group {
  const def = getComponent(componentId);
  const ctx = ctxOverride ?? makeStandaloneCtx(accentOverride ?? def.colorAccent);

  // Prefer the real Blender-authored PBR GLB model when loaded!
  const gltfPart = gltfPartsMap.get(componentId);
  if (gltfPart) {
    return bindBlenderPart(gltfPart, ctx);
  }

  // Crisp procedural fallback while mechforge_parts.glb finishes loading
  const g = new THREE.Group();
  const { primary, secondary, accent, ceramic, dark, steel, brass, rubber, glass, glow } = ctx;

  if (def.category === 'chassis') {
    addBox(g, def.size === 'heavy' ? 1.6 : def.size === 'light' ? 0.96 : 1.24, 0.7, 1.28, primary, 0, 0.14, 0);
    addBox(g, def.size === 'heavy' ? 1.2 : 0.92, 0.3, 0.85, secondary, 0, 0.52, 0);
    addBox(g, 0.68, 0.14, 0.08, glass, 0, 0.36, 0.66);
    addBox(g, 0.42, 0.18, 0.28, accent, 0.45, 0.42, -0.35);
    addBox(g, 0.42, 0.18, 0.28, accent, -0.45, 0.42, -0.35);
    addCyl(g, 0.14, 0.16, 0.4, steel, 0.32, 0.14, -0.68, Math.PI / 2);
    addCyl(g, 0.14, 0.16, 0.4, steel, -0.32, 0.14, -0.68, Math.PI / 2);
    addBox(g, 0.95, 0.18, 0.5, dark, 0, -0.22, 0);
  } else if (def.category === 'movement') {
    if (def.capabilities.includes('wheeled')) {
      addBox(g, 1.38, 0.18, 1.28, dark, 0, -0.1, 0);
      for (const [wx, wz] of [[0.82, 0.56], [-0.82, 0.56], [0.82, -0.56], [-0.82, -0.56]]) {
        const wg = new THREE.Group();
        wg.position.set(wx, -0.22, wz);
        addCyl(wg, 0.42, 0.42, 0.26, rubber, 0, 0, 0, 0, 0, Math.PI / 2, 18);
        addCyl(wg, 0.24, 0.24, 0.3, steel, 0, 0, 0, 0, 0, Math.PI / 2, 12);
        addCyl(wg, 0.14, 0.14, 0.32, accent, 0, 0, 0, 0, 0, Math.PI / 2, 10);
        g.add(wg);
        ctx.wheels.push(wg);
      }
    } else if (def.capabilities.includes('tracked')) {
      const treadMat = new THREE.MeshPhysicalMaterial({ map: getTreadTexture(), metalness: 0.22, roughness: 0.78 });
      addBox(g, 1.0, 0.28, 1.55, dark, 0, -0.14, 0);
      for (const side of [-1, 1]) {
        const tm = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.6, 2.04), treadMat);
        tm.position.set(side * 0.82, -0.22, 0);
        tm.castShadow = true;
        g.add(tm);
        ctx.treadMeshes.push(tm);
        addBox(g, 0.1, 0.34, 1.9, secondary, side * 1.06, -0.05, 0);
      }
    } else if (def.capabilities.includes('hover') || def.capabilities.includes('flight')) {
      addCyl(g, 0.96, 1.18, 0.36, primary, 0, -0.1, 0, 0, 0, 0, 12);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.08, 8, 24), glow);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(0, -0.34, 0);
      g.add(ring);
      ctx.thrusterFlames.push(ring);
    } else {
      addBox(g, 0.92, 0.22, 0.56, dark, 0, 0, 0);
      for (const side of [-1, 1]) {
        const hip = new THREE.Group();
        hip.position.set(side * 0.52, -0.04, 0);
        addBox(hip, 0.26, 0.68, 0.3, primary, 0, -0.34, 0.04, -0.16);
        const knee = new THREE.Group();
        knee.position.set(0, -0.66, 0.1);
        addBox(knee, 0.22, 0.68, 0.26, secondary, 0, -0.34, -0.06, 0.16);
        addBox(knee, 0.36, 0.14, 0.6, rubber, 0, -0.7, 0.12);
        hip.add(knee);
        g.add(hip);
        ctx.legPivots.push({ hip, knee, side, index: side > 0 ? 0 : 1 });
      }
    }
  } else if (def.category === 'weapon') {
    addBox(g, 0.38, 0.34, 0.88, primary, 0, 0, 0.18);
    addBox(g, 0.16, 0.1, 0.54, accent, 0, 0.2, 0.24);
    addCyl(g, 0.09, 0.11, 0.86, steel, 0, 0.02, 0.82, Math.PI / 2);
    addCyl(g, 0.12, 0.12, 0.1, glow, 0, 0.02, 1.24, Math.PI / 2);
  } else if (def.category === 'defence') {
    addBox(g, 1.18, 0.48, 0.2, primary, 0, 0, 0);
    addBox(g, 0.96, 0.34, 0.14, ceramic, 0, 0, 0.14);
    addBox(g, 0.72, 0.1, 0.16, glow, 0, 0, 0.18);
  } else if (def.category === 'sensor') {
    addCyl(g, 0.13, 0.18, 0.28, dark, 0, 0.1, 0);
    const dish = new THREE.Group();
    dish.position.set(0, 0.32, 0);
    addBox(dish, 0.68, 0.16, 0.14, steel, 0, 0.04, 0);
    addCyl(dish, 0.08, 0.08, 0.2, glow, 0.28, 0.14, 0);
    g.add(dish);
    ctx.radars.push(dish);
  } else if (def.category === 'utility') {
    addBox(g, 0.66, 0.42, 0.42, secondary, 0, 0, 0);
    addCyl(g, 0.14, 0.14, 0.48, brass, 0, 0, -0.14, 0, 0, Math.PI / 2);
    addBox(g, 0.48, 0.08, 0.12, glow, 0, 0.26, 0);
  } else if (def.category === 'special') {
    addBox(g, 0.56, 0.34, 0.44, accent, 0, 0, 0);
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), glow);
    core.position.set(0, 0.26, 0);
    g.add(core);
    ctx.radars.push(core);
  } else {
    addBox(g, 0.5, 0.18, 0.42, dark, 0, 0, 0);
    addCyl(g, 0.16, 0.18, 0.22, ceramic, 0, 0.18, 0, 0, 0, 0, 6);
    const r = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.04, 8, 18), glow);
    r.rotation.x = Math.PI / 2;
    r.position.set(0, 0.24, 0);
    g.add(r);
  }

  // Fallback procedural primitives also tag sharedMaterial when using thumbnail shared ctx
  if (ctx.shared) {
    g.traverse((o) => {
      if (o instanceof THREE.Mesh) o.userData.sharedMaterial = true;
    });
  }
  return g;
}

/**
 * Builds a semi-transparent ghost hologram version of ANY component with crisp colored edge outlines
 * for live in-place preview on the player's equipped robot!
 */
export function buildGhostComponentMesh(componentId: string, colorHex = '#38e8ff', opacity = 0.38): THREE.Group {
  const real = buildComponentMesh(componentId, undefined, colorHex);
  const ghostMat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const edgeMat = new THREE.LineBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: Math.min(0.95, opacity + 0.48)
  });

  real.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.material = ghostMat;
      obj.castShadow = false;
      obj.receiveShadow = false;
      try {
        const edges = new THREE.EdgesGeometry(obj.geometry, 26);
        const lines = new THREE.LineSegments(edges, edgeMat);
        lines.userData.isGhostEdge = true;
        obj.add(lines);
      } catch {
        // ignore if non-indexed weird geo
      }
    }
  });
  real.userData.ghostMat = ghostMat;
  real.userData.edgeMat = edgeMat;
  return real;
}

export function buildRobotRig(design: RobotDesign, teamTint?: string): RobotRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const primary = armorMat(design.primaryColor || '#3f6ea6', 0.34, 0.42, 0.30);
  const secondary = armorMat(design.secondaryColor || '#dce6f2', 0.24, 0.40, 0.28);
  const accentColor = teamTint ?? design.accentColor ?? '#f5a623';
  const accent = armorMat(accentColor, 0.32, 0.34, 0.38);
  const ceramic = ceramicMat('#eaf0f6');
  const dark = darkMat('#3b4554');
  const steel = steelMat('#c8d4e0', 0.88, 0.26);
  const brass = brassMat('#d9984a');
  const chrome = chromeMat();
  const rubber = rubberMat('#2c333c');
  const glass = glassMat(accentColor);
  const glow = glowMat(accentColor, 1.35);

  const ctx: BuildCtx = {
    primary,
    secondary,
    accent,
    ceramic,
    dark,
    steel,
    brass,
    chrome,
    rubber,
    glass,
    glow,
    legPivots: [],
    wheels: [],
    treadMeshes: [],
    wings: [],
    radars: [],
    turrets: [],
    thrusterFlames: [],
    coreMaterials: [glow]
  };

  const chassisDef = getComponent(design.chassisId);
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 0.52, 0);
  const chassisMesh = buildComponentMesh(chassisDef.id, ctx);
  torsoGroup.add(chassisMesh);
  bodyGroup.add(torsoGroup);

  let movementKind = 'bipedal_legs';
  let baseGroundOffset = 2.59;
  let hoverAmplitude = 0.04;
  let hasDomeShield = false;
  let hasDirectionalShield = false;
  let headGroup: THREE.Object3D | null = null;
  let armR: THREE.Object3D | null = null;
  let armL: THREE.Object3D | null = null;
  const weaponMounts: RobotRig['weaponMounts'] = [];
  const mountGroups = new Map<string, THREE.Object3D>();
  mountGroups.set('core', chassisMesh);

  for (const part of design.parts) {
    if (part.slotRole === 'chassis') continue;
    const def = getComponent(part.componentId);
    const mount = chassisDef.mountPoints?.find((m) => m.id === part.mountId);
    const basePos = mount?.position ?? [0, 1.0, 0];

    const slotGroup = new THREE.Group();
    slotGroup.position.set(
      basePos[0] + (part.offset?.[0] ?? 0),
      basePos[1] + (part.offset?.[1] ?? 0),
      basePos[2] + (part.offset?.[2] ?? 0)
    );
    slotGroup.rotation.set(part.rotation?.[0] ?? 0, part.rotation?.[1] ?? 0, part.rotation?.[2] ?? 0);
    mountGroups.set(part.mountId, slotGroup);

    if (def.category === 'movement') {
      movementKind = def.id;
      slotGroup.position.set(part.offset?.[0] ?? 0, part.offset?.[1] ?? 0, part.offset?.[2] ?? 0);
      const mm = buildComponentMesh(def.id, ctx);
      slotGroup.add(mm);
      bodyGroup.add(slotGroup);

      if (def.id === 'hover_skirt' || def.id === 'anti_gravity_lift' || def.id === 'nimbus_vectored_hover') {
        baseGroundOffset = 2.74;
        hoverAmplitude = 0.14;
      } else if (def.id === 'mechanical_wings' || def.id === 'vectored_thrusters' || def.id === 'valkyrie_wing_thrusters' || def.id === 'skyburner_jetpack') {
        baseGroundOffset = 2.59;
        hoverAmplitude = 0.08;
      } else if (def.id === 'tank_treads' || def.id === 'colossus_heavy_treads') {
        baseGroundOffset = 2.68;
      } else if (def.id === 'racing_wheels' || def.id === 'omni_wheels' || def.id === 'apex_drive_wheels') {
        baseGroundOffset = 2.68;
      } else if (def.id === 'magnetic_walkers') {
        baseGroundOffset = 2.62;
      } else {
        baseGroundOffset = 2.59;
      }
      continue;
    }

    if (def.category === 'enhancement') {
      const pm = buildComponentMesh(def.id, ctx);
      pm.scale.setScalar(0.88);
      slotGroup.add(pm);
      bodyGroup.add(slotGroup);
      continue;
    }

    if (def.id === 'energy_dome_shield' || def.id === 'reactive_barrier' || def.id === 'aegis_energy_matrix') hasDomeShield = true;
    if (def.id === 'directional_shield' || def.id === 'bastion_arc_bulwark') hasDirectionalShield = true;

    const pm = buildComponentMesh(def.id, ctx);
    if (part.slotRole === 'secondary') {
      pm.scale.x = part.mirror ? 1 : -1;
      armL = slotGroup;
    } else if (part.slotRole === 'primary') {
      armR = slotGroup;
    } else if (def.category === 'sensor' && part.slotRole === 'sensor') {
      headGroup = slotGroup;
    }
    slotGroup.add(pm);
    bodyGroup.add(slotGroup);

    if (def.category === 'weapon') {
      weaponMounts.push({
        part,
        group: slotGroup,
        recoil: 0,
        muzzle: new THREE.Vector3(basePos[0], basePos[1] - 0.78, basePos[2] + 1.55)
      });
    }

    if (part.mirror && (part.slotRole === 'aux' || part.slotRole === 'defence')) {
      const mirrorGroup = new THREE.Group();
      mirrorGroup.position.set(-slotGroup.position.x, slotGroup.position.y, slotGroup.position.z);
      mirrorGroup.rotation.set(slotGroup.rotation.x, -slotGroup.rotation.y, -slotGroup.rotation.z);
      const mm = buildComponentMesh(def.id, ctx);
      mirrorGroup.add(mm);
      bodyGroup.add(mirrorGroup);
    }
  }

  // Sleek translucent energy dome barrier sized for ~4.9m tall humanoid mech (ONLY visible when shield active!)
  let shieldDome: THREE.Mesh | null = null;
  if (hasDomeShield) {
    shieldDome = new THREE.Mesh(
      new THREE.IcosahedronGeometry(3.25, 2),
      new THREE.MeshBasicMaterial({
        color: '#46d6ff',
        transparent: true,
        opacity: 0.0,
        wireframe: true,
        depthWrite: false
      })
    );
    shieldDome.visible = false;
    shieldDome.position.set(0, 0.25, 0);
    bodyGroup.add(shieldDome);
  }

  let directionalShield: THREE.Mesh | null = null;
  if (hasDirectionalShield) {
    directionalShield = new THREE.Mesh(
      new THREE.CylinderGeometry(2.65, 2.65, 4.0, 16, 1, true, -0.75, 1.5),
      new THREE.MeshBasicMaterial({
        color: '#52d6ff',
        transparent: true,
        opacity: 0.0,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    directionalShield.visible = false;
    directionalShield.position.set(0, 0.2, 0);
    bodyGroup.add(directionalShield);
  }

  bodyGroup.position.y = baseGroundOffset;

  return {
    root,
    bodyGroup,
    torsoGroup,
    headGroup,
    armR,
    armL,
    legPivots: ctx.legPivots,
    wheels: ctx.wheels,
    treadMeshes: ctx.treadMeshes,
    wings: ctx.wings,
    radars: ctx.radars,
    turrets: ctx.turrets,
    thrusterFlames: ctx.thrusterFlames,
    coreMaterials: ctx.coreMaterials,
    shieldDome,
    directionalShield,
    weaponMounts,
    mountGroups,
    equipAnims: new Map(),
    movementKind,
    baseGroundOffset,
    hoverAmplitude,
    chassisMaterials: [primary, secondary, accent]
  };
}

export function animateRobotRig(rig: RobotRig, time: number, speed = 0, airborne = false, shieldAlpha = 0) {
  const moveFactor = Math.min(1, speed / 14);
  const stridePhase = time * (2.6 + moveFactor * 6.8);
  const bob = airborne
    ? Math.sin(time * 3.1) * rig.hoverAmplitude + 0.22
    : Math.sin(time * 1.9) * rig.hoverAmplitude * 0.5 + Math.abs(Math.sin(stridePhase)) * moveFactor * 0.14;
  rig.bodyGroup.position.y = rig.baseGroundOffset + bob;
  rig.bodyGroup.rotation.x = THREE.MathUtils.lerp(rig.bodyGroup.rotation.x, moveFactor * (airborne ? 0.16 : 0.08), 0.12);

  // Subtle torso breathing/counter-twist during stride
  rig.torsoGroup.rotation.y = Math.sin(stridePhase) * moveFactor * 0.06;

  // Mechanical articulated head scanning
  if (rig.headGroup) {
    rig.headGroup.rotation.y = Math.sin(time * 0.9) * (moveFactor < 0.1 ? 0.18 : 0.05) - rig.torsoGroup.rotation.y * 0.5;
  }

  // Articulated humanoid weapon arms counter-swinging during walk & lifting when airborne
  if (rig.armR) {
    const targetX = airborne ? -0.18 : -Math.sin(stridePhase) * moveFactor * 0.24 + Math.sin(time * 1.8) * 0.025;
    rig.armR.rotation.x = THREE.MathUtils.lerp(rig.armR.rotation.x, targetX, 0.16);
  }
  if (rig.armL) {
    const targetX = airborne ? -0.14 : Math.sin(stridePhase) * moveFactor * 0.24 + Math.cos(time * 1.8) * 0.025;
    rig.armL.rotation.x = THREE.MathUtils.lerp(rig.armL.rotation.x, targetX, 0.16);
  }

  // Tall articulated hip + knee mechanical walking gait (Blender hip_R/L & knee_R/L!)
  for (const leg of rig.legPivots) {
    const phase = stridePhase + (leg.side > 0 ? 0 : Math.PI);
    const swing = Math.sin(phase) * (0.02 + moveFactor * 0.44);
    leg.hip.rotation.x = airborne ? (leg.side > 0 ? 0.28 : 0.18) : swing;
    if (leg.knee) {
      leg.knee.rotation.x = airborne ? 0.36 : Math.max(0, -Math.cos(phase) * moveFactor * 0.52);
    }
  }

  for (const w of rig.wheels) {
    w.rotation.x += (0.008 + moveFactor * 0.28);
  }

  for (const tm of rig.treadMeshes) {
    const mat = tm.material as THREE.MeshStandardMaterial;
    if (mat.map) mat.map.offset.y -= 0.002 + moveFactor * 0.04;
  }

  rig.wings.forEach((wing, i) => {
    const side = i === 0 ? -1 : 1;
    wing.rotation.z = side * (0.03 + Math.sin(time * 2.1) * 0.04 + (airborne ? 0.14 : 0));
  });

  for (const r of rig.radars) {
    r.rotation.y += 0.025;
  }

  for (const fl of rig.thrusterFlames) {
    const sc = 0.8 + Math.sin(time * 24 + fl.id) * 0.2 + moveFactor * 0.65 + (airborne ? 0.55 : 0);
    fl.scale.set(1, sc, 1);
  }

  for (const wm of rig.weaponMounts) {
    if (wm.recoil > 0.001) {
      wm.recoil *= 0.82;
      wm.group.children.forEach((c) => {
        c.position.z = -wm.recoil * 0.34;
      });
    }
  }

  // Only show shield overlay when genuinely active (> 0.02)
  if (rig.shieldDome) {
    const m = rig.shieldDome.material as THREE.MeshBasicMaterial;
    m.opacity = THREE.MathUtils.lerp(m.opacity, shieldAlpha * 0.24, 0.2);
    rig.shieldDome.visible = m.opacity > 0.015;
    if (rig.shieldDome.visible) rig.shieldDome.rotation.y += 0.012;
  }
  if (rig.directionalShield) {
    const m = rig.directionalShield.material as THREE.MeshBasicMaterial;
    m.opacity = THREE.MathUtils.lerp(m.opacity, shieldAlpha * 0.34, 0.2);
    rig.directionalShield.visible = m.opacity > 0.015;
  }
}

export function disposeObject(obj: THREE.Object3D) {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh || child instanceof THREE.LineSegments) {
      if (!child.userData.sharedFromGltf && child.geometry) {
        child.geometry.dispose();
      }
      if (!child.userData.sharedFromGltf && !child.userData.sharedMaterial && child.material) {
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        mats.forEach((m) => m.dispose());
      }
    }
  });
}
