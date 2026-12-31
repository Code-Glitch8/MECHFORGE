import * as THREE from 'three';
import { getAbilityAnimSpec } from './abilityAnims';
import { getChassisWeightProfile, getWeaponAnimProfile } from './balance';
import { getComponent } from './catalog';
import { cloneModelDeep, loadGLB } from './gltfLoader';
import { applySkinToComponentObject, type SkinMaterialPack } from './skinRenderer';
import { resolveSkin } from './skins';
import { getArmorPBRSet, getBrushedSteelPBRSet, getCarbonPBRSet, getCeramicPBRSet, getTreadTexture } from './textures';
import type { AbilityDef, InstalledPart, LimbRuntimeState, PartDamageState, PartRuntimeState, RobotDesign } from './types';

export interface ArmSpringState {
  kickPitch: number;
  kickVel: number;
  shoulderZ: number;
  shoulderVel: number;
  barrelZ: number;
  barrelVel: number;
  swing: number;
  swingVel: number;
  vib: number;
  recoveryStiffness: number;
}

export interface RigAnimState {
  phase: number;
  blendSpeed: number;
  runBlend: number;
  strafeBlend: number;
  fwdBlend: number;
  turnVel: number;
  lastFacing: number | null;
  squashY: number;
  squashVel: number;
  hitPitch: number;
  hitPitchVel: number;
  hitRoll: number;
  hitRollVel: number;
  hitFlash: number;
  torsoRecoilYaw: number;
  torsoRecoilYawVel: number;
  torsoRecoilPitch: number;
  torsoRecoilPitchVel: number;
  armR: ArmSpringState;
  armL: ArmSpringState;
  hopPhase: number;
  ramBlend: number;
  aimBlend: number;
  flightPitch: number;
  flightBank: number;
  repairExt: number;
  prevGrounded: boolean;
  lastTime: number;
}

export interface LegPivotRef {
  hip: THREE.Object3D;
  knee?: THREE.Object3D;
  ankle?: THREE.Object3D;
  side: number;
  index: number;
}

export interface WeaponRigMount {
  part: InstalledPart;
  group: THREE.Group;
  elbow?: THREE.Object3D;
  barrel?: THREE.Object3D;
  basePos: THREE.Vector3;
  baseRot: THREE.Euler;
  recoil: number;
  muzzle: THREE.Vector3;
  side: number; // +1 primary/R, -1 secondary/L
}

export interface RobotRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  torsoGroup: THREE.Group;
  headGroup: THREE.Object3D | null;
  armR: THREE.Object3D | null;
  armL: THREE.Object3D | null;
  legPivots: LegPivotRef[];
  wheels: THREE.Object3D[];
  treadMeshes: THREE.Mesh[];
  wings: THREE.Group[];
  radars: THREE.Object3D[];
  partRadars: Map<string, THREE.Object3D[]>;
  turrets: THREE.Object3D[];
  thrusterFlames: THREE.Mesh[];
  coreMaterials: THREE.MeshStandardMaterial[];
  shieldDome: THREE.Mesh | null;
  directionalShield: THREE.Mesh | null;
  repairArmsGroup: THREE.Group;
  repairArmL: THREE.Group;
  repairArmR: THREE.Group;
  repairTips: THREE.MeshStandardMaterial[];
  weaponMounts: WeaponRigMount[];
  mountGroups: Map<string, THREE.Object3D>;
  partSlotsByUid: Map<string, THREE.Object3D>;
  partBaseStates: Map<string, PartDamageState>;
  partMeshes: Map<string, THREE.Mesh[]>;
  equipAnims: Map<string, number>;
  movementKind: string;
  baseGroundOffset: number;
  hoverAmplitude: number;
  chassisMaterials: THREE.MeshStandardMaterial[];
  skinPacks: SkinMaterialPack[];
  totalMass: number;
  anim: RigAnimState;
}

export interface RigFrameInput {
  time: number;
  dt?: number;
  vx?: number;
  vy?: number;
  vz?: number;
  speed?: number;
  facing?: number;
  aimPitch?: number;
  airborne?: boolean;
  boosting?: boolean;
  ramActive?: boolean;
  shieldAlpha?: number;
  aimStanceBlend?: number;
  activeAbilityAnim?: { kind: AbilityDef['kind']; elapsed: number; duration: number } | null;
  poseOverride?: 'idle' | 'combat_ready' | 'aggressive' | 'lobby' | 'relaxed';
  partStates?: Record<string, PartRuntimeState>;
  limbStates?: LimbRuntimeState;
  hitFlash?: boolean;
}

function makeArmSpring(): ArmSpringState {
  return {
    kickPitch: 0, kickVel: 0,
    shoulderZ: 0, shoulderVel: 0,
    barrelZ: 0, barrelVel: 0,
    swing: 0, swingVel: 0,
    vib: 0,
    recoveryStiffness: 16
  };
}

function makeAnimState(): RigAnimState {
  return {
    phase: 0,
    blendSpeed: 0,
    runBlend: 0,
    strafeBlend: 0,
    fwdBlend: 0,
    turnVel: 0,
    lastFacing: null,
    squashY: 0,
    squashVel: 0,
    hitPitch: 0,
    hitPitchVel: 0,
    hitRoll: 0,
    hitRollVel: 0,
    hitFlash: 0,
    torsoRecoilYaw: 0,
    torsoRecoilYawVel: 0,
    torsoRecoilPitch: 0,
    torsoRecoilPitchVel: 0,
    armR: makeArmSpring(),
    armL: makeArmSpring(),
    hopPhase: 0,
    ramBlend: 0,
    aimBlend: 0,
    flightPitch: 0,
    flightBank: 0,
    repairExt: 0,
    prevGrounded: true,
    lastTime: 0
  };
}

// Spring-damper helper (frame-rate independent sub-step clamped)
function stepSpring(val: number, vel: number, target: number, stiffness: number, damping: number, dt: number): [number, number] {
  const cdt = Math.min(0.05, dt);
  const acc = (target - val) * stiffness - vel * damping;
  const nv = vel + acc * cdt;
  return [val + nv * cdt, nv];
}

// ---------------------------------------------------------------------------
// Cached Blender-authored GLB part library (mechforge_parts.glb — 122 parts!)
// + Blender skeletal animation clip library (mechforge_animations.glb — 11 clips!)
// ---------------------------------------------------------------------------
const gltfPartsMap = new Map<string, THREE.Object3D>();
const gltfAnimClipsMap = new Map<string, THREE.AnimationClip>();
const _sampleQ = new THREE.Quaternion();
const _sampleQ2 = new THREE.Quaternion();
const _sampleEuler = new THREE.Euler();
let partsLoadPromise: Promise<boolean> | null = null;
let animsLoadPromise: Promise<boolean> | null = null;
const partsReadyListeners = new Set<() => void>();

export function getLoadedAnimClipNames(): string[] {
  return Array.from(gltfAnimClipsMap.keys());
}

/**
 * Samples a quaternion track from the Blender-exported MechRig clip into a local Euler angle.
 * Falls back cleanly to null when clips have not loaded yet.
 */
function sampleClipBoneEuler(clipName: string, boneName: string, tNorm: number): THREE.Euler | null {
  const clip = gltfAnimClipsMap.get(clipName);
  if (!clip) return null;
  const track = clip.tracks.find((tr) => tr.name.startsWith(`${boneName}.quaternion`) || tr.name.endsWith(`/${boneName}.quaternion`));
  if (!track || track.times.length === 0) return null;
  const dur = Math.max(0.001, clip.duration);
  const t = ((tNorm % 1) + 1) % 1 * dur;
  const times = track.times;
  const vals = track.values;
  let i = 0;
  while (i < times.length - 1 && times[i + 1] < t) i++;
  if (i >= times.length - 1) {
    _sampleQ.set(vals[vals.length - 4], vals[vals.length - 3], vals[vals.length - 2], vals[vals.length - 1]);
  } else {
    const t0 = times[i];
    const t1 = times[i + 1];
    const f = Math.max(0, Math.min(1, (t - t0) / Math.max(0.0001, t1 - t0)));
    const o0 = i * 4;
    const o1 = (i + 1) * 4;
    _sampleQ.set(vals[o0], vals[o0 + 1], vals[o0 + 2], vals[o0 + 3]);
    _sampleQ2.set(vals[o1], vals[o1 + 1], vals[o1 + 2], vals[o1 + 3]);
    _sampleQ.slerp(_sampleQ2, f);
  }
  return _sampleEuler.setFromQuaternion(_sampleQ, 'XYZ');
}

export function areRobotPartsLoaded(): boolean {
  return gltfPartsMap.size > 0;
}

export function subscribeRobotPartsReady(cb: () => void): () => void {
  partsReadyListeners.add(cb);
  return () => { partsReadyListeners.delete(cb); };
}

export function preloadRobotAnimations(): Promise<boolean> {
  if (animsLoadPromise) return animsLoadPromise;
  animsLoadPromise = loadGLB('models/robots/mechforge_animations.glb').then((gltf) => {
    if (!gltf?.animations?.length) return false;
    for (const clip of gltf.animations) {
      gltfAnimClipsMap.set(clip.name, clip);
    }
    return gltfAnimClipsMap.size > 0;
  });
  return animsLoadPromise;
}

export function preloadRobotParts(): Promise<boolean> {
  preloadRobotAnimations().catch(() => {});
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

if (typeof window !== 'undefined') {
  setTimeout(() => { preloadRobotParts().catch(() => {}); }, 80);
}

// ---------------------------------------------------------------------------
// Balanced Bright PBR Material Library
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
  legPivots: LegPivotRef[];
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

interface BoundPartResult {
  group: THREE.Group;
  radars: THREE.Object3D[];
  meshes: THREE.Mesh[];
  elbow?: THREE.Object3D;
  barrel?: THREE.Object3D;
}

function bindBlenderPart(src: THREE.Object3D, ctx: BuildCtx): BoundPartResult {
  const wrap = new THREE.Group();
  const cloned = cloneModelDeep(src, false);
  cloned.position.set(0, 0, 0);
  cloned.rotation.set(0, 0, 0);
  cloned.scale.set(1, 1, 1);

  const localRadars: THREE.Object3D[] = [];
  const localMeshes: THREE.Mesh[] = [];
  let elbow: THREE.Object3D | undefined;
  let barrel: THREE.Object3D | undefined;

  cloned.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.userData.sharedFromGltf = true;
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
      localMeshes.push(obj);
    }

    if (obj.name.startsWith('spin_')) {
      ctx.radars.push(obj);
      localRadars.push(obj);
    } else if (obj.name.startsWith('wheel_')) {
      ctx.wheels.push(obj);
    } else if (obj.name.startsWith('wing_')) {
      ctx.wings.push(obj as THREE.Group);
    } else if (obj.name.startsWith('elbow_') && !elbow) {
      elbow = obj;
    } else if (obj.name.startsWith('barrel_') && !barrel) {
      barrel = obj;
    } else if (/^hip_[RL](\D|$)/.test(obj.name)) {
      // Blender appends .001/.002... suffixes to duplicate empty names across the 18 leg rigs!
      const side = obj.name.startsWith('hip_R') ? 1 : -1;
      const kneePrefix = side > 0 ? 'knee_R' : 'knee_L';
      const anklePrefix = side > 0 ? 'ankle_R' : 'ankle_L';
      let knee: THREE.Object3D | undefined;
      let ankle: THREE.Object3D | undefined;
      obj.traverse((c) => {
        if (!knee && c !== obj && c.name.startsWith(kneePrefix)) knee = c;
        if (!ankle && c !== obj && c.name.startsWith(anklePrefix)) ankle = c;
      });
      ctx.legPivots.push({ hip: obj, knee, ankle, side, index: side > 0 ? 0 : 1 });
    } else if (obj.name.startsWith('flame_')) {
      obj.traverse((c) => {
        if (c instanceof THREE.Mesh) ctx.thrusterFlames.push(c);
      });
    }
  });

  wrap.add(cloned);
  return { group: wrap, radars: localRadars, meshes: localMeshes, elbow, barrel };
}

function buildComponentMeshDetailed(componentId: string, ctxOverride?: BuildCtx, accentOverride?: string): BoundPartResult {
  const def = getComponent(componentId);
  const ctx = ctxOverride ?? makeStandaloneCtx(accentOverride ?? def.colorAccent);

  const gltfPart = gltfPartsMap.get(componentId);
  if (gltfPart) {
    return bindBlenderPart(gltfPart, ctx);
  }

  const g = new THREE.Group();
  const { primary, secondary, accent, ceramic, dark, steel, brass, rubber, glass, glow } = ctx;
  const localRadars: THREE.Object3D[] = [];
  const localMeshes: THREE.Mesh[] = [];

  if (def.category === 'chassis') {
    addBox(g, def.size === 'heavy' ? 1.6 : def.size === 'light' ? 0.96 : 1.24, 0.7, 1.28, primary, 0, 0.14, 0);
    addBox(g, def.size === 'heavy' ? 1.2 : 0.92, 0.3, 0.85, secondary, 0, 0.52, 0);
    addBox(g, 0.68, 0.14, 0.08, glass, 0, 0.36, 0.66);
    addBox(g, 0.42, 0.18, 0.28, accent, 0.45, 0.42, -0.35);
    addBox(g, 0.42, 0.18, 0.28, accent, -0.45, 0.42, -0.35);
    addCyl(g, 0.14, 0.16, 0.4, steel, 0.32, 0.14, -0.68, Math.PI / 2);
    addCyl(g, 0.14, 0.16, 0.4, steel, -0.32, 0.14, -0.68, Math.PI / 2);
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
        hip.position.set(side * 0.56, -0.04, 0);
        addBox(hip, 0.34, 1.1, 0.38, primary, 0, -0.55, 0.04, -0.16);
        const knee = new THREE.Group();
        knee.position.set(0, -1.1, 0.14);
        addBox(knee, 0.3, 1.12, 0.34, secondary, 0, -0.56, -0.06, 0.14);
        const ankle = new THREE.Group();
        ankle.position.set(0, -1.16, -0.02);
        addBox(ankle, 0.44, 0.18, 0.84, rubber, 0, -0.14, 0.18);
        knee.add(ankle);
        hip.add(knee);
        g.add(hip);
        ctx.legPivots.push({ hip, knee, ankle, side, index: side > 0 ? 0 : 1 });
      }
    }
  } else if (def.category === 'weapon') {
    addBox(g, 0.34, 0.72, 0.34, secondary, 0, -0.34, 0);
    addBox(g, 0.38, 0.34, 0.88, primary, 0, -0.78, 0.38);
    addCyl(g, 0.09, 0.11, 0.86, steel, 0, -0.78, 1.1, Math.PI / 2);
    addCyl(g, 0.12, 0.12, 0.1, glow, 0, -0.78, 1.5, Math.PI / 2);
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
    localRadars.push(dish);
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
    localRadars.push(core);
  } else {
    addBox(g, 0.5, 0.18, 0.42, dark, 0, 0, 0);
    addCyl(g, 0.16, 0.18, 0.22, ceramic, 0, 0.18, 0, 0, 0, 0, 6);
    const r = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.04, 8, 18), glow);
    r.rotation.x = Math.PI / 2;
    r.position.set(0, 0.24, 0);
    g.add(r);
  }

  g.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      if (ctx.shared) o.userData.sharedMaterial = true;
      localMeshes.push(o);
    }
  });
  return { group: g, radars: localRadars, meshes: localMeshes };
}

export function buildComponentMesh(componentId: string, ctxOverride?: BuildCtx, accentOverride?: string): THREE.Group {
  return buildComponentMeshDetailed(componentId, ctxOverride, accentOverride).group;
}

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
        // ignore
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
    primary, secondary, accent, ceramic, dark, steel, brass, chrome, rubber, glass, glow,
    legPivots: [], wheels: [], treadMeshes: [], wings: [], radars: [], turrets: [],
    thrusterFlames: [], coreMaterials: [glow]
  };

  let totalMass = getComponent(design.chassisId).weight;
  const chassisDef = getComponent(design.chassisId);
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 0.52, 0);
  const chassisPart = design.parts.find((p) => p.slotRole === 'chassis');
  const chassisRes = buildComponentMeshDetailed(chassisDef.id, ctx);
  const skinPacks: SkinMaterialPack[] = [];
  if (chassisPart) {
    const chSkin = resolveSkin(design.partSkinIds?.[chassisPart.uid], chassisDef.id);
    const chPack = applySkinToComponentObject(chassisRes.group, chSkin, ctx);
    if (chPack) skinPacks.push(chPack);
  }
  torsoGroup.add(chassisRes.group);
  bodyGroup.add(torsoGroup);

  let movementKind = 'bipedal_legs';
  let baseGroundOffset = 2.59;
  let hoverAmplitude = 0.04;
  let hasDomeShield = false;
  let hasDirectionalShield = false;
  let headGroup: THREE.Object3D | null = null;
  let armR: THREE.Object3D | null = null;
  let armL: THREE.Object3D | null = null;
  const weaponMounts: WeaponRigMount[] = [];
  const mountGroups = new Map<string, THREE.Object3D>();
  const partSlotsByUid = new Map<string, THREE.Object3D>();
  const partBaseStates = new Map<string, PartDamageState>();
  const partMeshes = new Map<string, THREE.Mesh[]>();
  const partRadars = new Map<string, THREE.Object3D[]>();
  mountGroups.set('core', chassisRes.group);

  for (const part of design.parts) {
    if (part.slotRole === 'chassis') continue;
    const def = getComponent(part.componentId);
    totalMass += def.weight;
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
    partSlotsByUid.set(part.uid, slotGroup);
    partBaseStates.set(part.uid, 'healthy');

    if (def.category === 'movement') {
      movementKind = def.id;
      slotGroup.position.set(part.offset?.[0] ?? 0, part.offset?.[1] ?? 0, part.offset?.[2] ?? 0);
      const res = buildComponentMeshDetailed(def.id, ctx);
      const mSkin = resolveSkin(design.partSkinIds?.[part.uid], def.id);
      const mPack = applySkinToComponentObject(res.group, mSkin, ctx);
      if (mPack) skinPacks.push(mPack);
      slotGroup.add(res.group);
      bodyGroup.add(slotGroup);
      partMeshes.set(part.uid, res.meshes);
      partRadars.set(part.uid, res.radars);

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
      const res = buildComponentMeshDetailed(def.id, ctx);
      const eSkin = resolveSkin(design.partSkinIds?.[part.uid], def.id);
      const ePack = applySkinToComponentObject(res.group, eSkin, ctx);
      if (ePack) skinPacks.push(ePack);
      res.group.scale.setScalar(0.88);
      slotGroup.add(res.group);
      torsoGroup.add(slotGroup);
      slotGroup.position.y -= 0.52; // relative to torsoGroup
      partMeshes.set(part.uid, res.meshes);
      partRadars.set(part.uid, res.radars);
      continue;
    }

    if (def.id === 'energy_dome_shield' || def.id === 'reactive_barrier' || def.id === 'aegis_energy_matrix') hasDomeShield = true;
    if (def.id === 'directional_shield' || def.id === 'bastion_arc_bulwark') hasDirectionalShield = true;

    const res = buildComponentMeshDetailed(def.id, ctx);
    const pSkin = resolveSkin(design.partSkinIds?.[part.uid], def.id);
    const pPack = applySkinToComponentObject(res.group, pSkin, ctx);
    if (pPack) skinPacks.push(pPack);
    partMeshes.set(part.uid, res.meshes);
    partRadars.set(part.uid, res.radars);

    let side = 0;
    if (part.slotRole === 'secondary') {
      res.group.scale.x = part.mirror ? 1 : -1;
      armL = slotGroup;
      side = -1;
    } else if (part.slotRole === 'primary') {
      armR = slotGroup;
      side = 1;
    } else if (def.category === 'sensor' && part.slotRole === 'sensor') {
      headGroup = slotGroup;
    }

    slotGroup.add(res.group);
    // Parent upper-body attachments under torsoGroup so torso lean/twist/knockback moves shoulders, head, chest & backpack cohesively!
    slotGroup.position.y -= 0.52;
    torsoGroup.add(slotGroup);

    if (def.category === 'weapon') {
      weaponMounts.push({
        part,
        group: slotGroup,
        elbow: res.elbow,
        barrel: res.barrel,
        basePos: slotGroup.position.clone(),
        baseRot: slotGroup.rotation.clone(),
        recoil: 0,
        muzzle: new THREE.Vector3(basePos[0], basePos[1] - 0.78, basePos[2] + 1.55),
        side: side || 1
      });
    }

    if (part.mirror && (part.slotRole === 'aux' || part.slotRole === 'defence')) {
      const mirrorGroup = new THREE.Group();
      mirrorGroup.position.set(-slotGroup.position.x, slotGroup.position.y, slotGroup.position.z);
      mirrorGroup.rotation.set(slotGroup.rotation.x, -slotGroup.rotation.y, -slotGroup.rotation.z);
      const mirMesh = buildComponentMesh(def.id, ctx);
      const mirSkin = resolveSkin(design.partSkinIds?.[part.uid], def.id);
      const mirPack = applySkinToComponentObject(mirMesh, mirSkin, ctx);
      if (mirPack) skinPacks.push(mirPack);
      mirrorGroup.add(mirMesh);
      torsoGroup.add(mirrorGroup);
    }
  }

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

  // Articulated dorsal welding repair arms (extend cleanly around torso for repair_drone / emergency_repair_burst!)
  const repairArmsGroup = new THREE.Group();
  repairArmsGroup.position.set(0, 0.72, -0.58);
  repairArmsGroup.visible = false;
  const repairTips: THREE.MeshStandardMaterial[] = [];
  const makeRepairArm = (side: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.42, 0.08, 0);
    const boom = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.85), steel);
    boom.position.set(side * 0.08, 0.18, 0.42);
    const elbow = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.18, 10), brass);
    elbow.rotation.z = Math.PI / 2;
    elbow.position.set(side * 0.08, 0.18, 0.84);
    const forearm = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.78), dark);
    forearm.position.set(side * 0.02, 0.04, 1.2);
    forearm.rotation.x = 0.28;
    const tipMat = new THREE.MeshStandardMaterial({ color: '#48f59b', emissive: '#22c55e', emissiveIntensity: 2.2, roughness: 0.2 });
    repairTips.push(tipMat);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.22, 8), tipMat);
    tip.rotation.x = Math.PI / 2 + 0.28;
    tip.position.set(side * -0.02, -0.06, 1.6);
    pivot.add(boom, elbow, forearm, tip);
    return pivot;
  };
  const repairArmR = makeRepairArm(1);
  const repairArmL = makeRepairArm(-1);
  repairArmsGroup.add(repairArmR, repairArmL);
  torsoGroup.add(repairArmsGroup);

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
    partRadars,
    turrets: ctx.turrets,
    thrusterFlames: ctx.thrusterFlames,
    coreMaterials: ctx.coreMaterials,
    shieldDome,
    directionalShield,
    repairArmsGroup,
    repairArmL,
    repairArmR,
    repairTips,
    weaponMounts,
    mountGroups,
    partSlotsByUid,
    partBaseStates,
    partMeshes,
    equipAnims: new Map(),
    movementKind,
    baseGroundOffset,
    hoverAmplitude,
    chassisMaterials: [primary, secondary, accent],
    skinPacks,
    totalMass,
    anim: makeAnimState()
  };
}

/**
 * Connects actual combat 'fire' events directly to physical arm/shoulder/barrel/torso recoil springs!
 */
export function triggerRigFire(rig: RobotRig, slotRole: string, weaponKind: string, isMelee = false, recoilStrength = 0.22) {
  const prof = getWeaponAnimProfile(weaponKind, isMelee, recoilStrength * 140);
  const isLeft = slotRole === 'secondary';
  const arm = isLeft ? rig.anim.armL : rig.anim.armR;
  const side = isLeft ? -1 : 1;

  arm.recoveryStiffness = prof.recoveryStiffness;
  if (isMelee) {
    arm.swingVel += prof.swingArc * 12;
    arm.shoulderVel -= prof.shoulderKick * 6;
    rig.anim.torsoRecoilYawVel -= side * prof.torsoKick * 12;
  } else {
    arm.kickVel -= prof.recoilKick * 22;
    arm.shoulderVel -= prof.shoulderKick * 16;
    arm.barrelVel -= prof.barrelKick * 28;
    arm.vib = Math.min(1, arm.vib + prof.vibration * 1.4 + 0.2);
    rig.anim.torsoRecoilYawVel += side * prof.torsoKick * 9;
    rig.anim.torsoRecoilPitchVel -= prof.torsoKick * 7;
  }
}

/**
 * Directional knockback stagger & hit flash driven by real impact events!
 */
export function triggerRigHit(rig: RobotRig, worldDirX: number, worldDirZ: number, facing: number, strength = 6, heavy = false, shielded = false) {
  const weight = getChassisWeightProfile(rig.totalMass);
  const c = Math.cos(facing);
  const s = Math.sin(facing);
  const lx = worldDirX * c - worldDirZ * s;
  const lz = worldDirX * s + worldDirZ * c;
  const amp = Math.min(1.6, (strength / 10) * weight.knockbackMult * (shielded ? 0.38 : 1));
  rig.anim.hitPitchVel += lz * amp * (heavy ? 11 : 6.5);
  rig.anim.hitRollVel -= lx * amp * (heavy ? 10 : 5.5);
  rig.anim.hitFlash = Math.max(rig.anim.hitFlash, shielded ? 0.12 : 0.16);
}

/**
 * Heavy spring-damper landing squash proportional to real falling impact velocity & mech weight!
 */
export function triggerRigLand(rig: RobotRig, impactVy: number) {
  const weight = getChassisWeightProfile(rig.totalMass);
  rig.anim.squashVel -= Math.min(9.5, (impactVy / 10) * weight.landingSquash * 18);
}

/**
 * Creates a cloned physical debris object positioned cleanly in world space when a component or leg breaks off!
 */
export function extractDetachedDebris(rig: RobotRig, partUid?: string, zone?: string): THREE.Object3D | null {
  let src: THREE.Object3D | undefined;
  if (zone === 'leg_r' || zone === 'leg_l') {
    const legSide = zone === 'leg_r' ? 1 : -1;
    src = rig.legPivots.find((l) => l.side === legSide)?.hip;
  } else if (partUid) {
    src = rig.partSlotsByUid.get(partUid);
  }
  if (!src) return null;

  rig.root.updateMatrixWorld(true);
  const worldPos = new THREE.Vector3();
  const worldQuat = new THREE.Quaternion();
  src.getWorldPosition(worldPos);
  src.getWorldQuaternion(worldQuat);

  const clone = cloneModelDeep(src, false);
  clone.position.copy(worldPos);
  clone.quaternion.copy(worldQuat);
  clone.visible = true;
  clone.traverse((c) => {
    if (c instanceof THREE.Mesh) {
      c.userData.sharedFromGltf = true;
      c.castShadow = true;
      c.receiveShadow = false;
      const scorched = (c.material as THREE.MeshStandardMaterial).clone?.();
      if (scorched && 'color' in scorched) {
        scorched.color.multiplyScalar(0.45);
        if ('emissiveIntensity' in scorched) scorched.emissiveIntensity = 0;
        c.material = scorched;
        c.userData.sharedMaterial = false;
      }
    }
  });
  return clone;
}

function applyPartVisualState(rig: RobotRig, ps: PartRuntimeState) {
  const prev = rig.partBaseStates.get(ps.uid);
  if (prev === ps.state) return;
  rig.partBaseStates.set(ps.uid, ps.state);

  const slot = rig.partSlotsByUid.get(ps.uid);
  if (!slot) return;

  if (ps.destroyed) {
    // Only hide non-movement whole slots (legs hide per-hip independently!)
    if (ps.slotRole !== 'movement') {
      slot.visible = false;
    }
    return;
  }

  slot.visible = true;
  const meshes = rig.partMeshes.get(ps.uid) ?? [];
  if (ps.state === 'damaged' || ps.state === 'heavy_damaged' || ps.state === 'disabled') {
    for (const m of meshes) {
      if (!m.userData.damageMatCloned) {
        const cm = (m.material as THREE.MeshStandardMaterial).clone();
        m.userData.origColor = cm.color.clone();
        m.userData.origEmissiveInt = cm.emissiveIntensity ?? 0;
        m.material = cm;
        m.userData.damageMatCloned = true;
        m.userData.sharedMaterial = false;
      }
      const mat = m.material as THREE.MeshStandardMaterial;
      const origC = m.userData.origColor as THREE.Color;
      if (ps.state === 'disabled') {
        mat.color.copy(origC).multiplyScalar(0.42);
        mat.emissiveIntensity = 0;
      } else if (ps.state === 'heavy_damaged') {
        mat.color.copy(origC).lerp(new THREE.Color('#4a3c35'), 0.55);
        mat.emissiveIntensity = (m.userData.origEmissiveInt as number) * 0.35;
      } else {
        mat.color.copy(origC).lerp(new THREE.Color('#6b5b4e'), 0.28);
      }
    }
  }
}

/**
 * Full layered, frame-rate-independent, physics-based humanoid mech animation controller!
 * Backwards-compatible signature: supports old (rig, time, speed, airborne, shieldAlpha) OR rich RigFrameInput object.
 */
export function animateRobotRig(
  rig: RobotRig,
  timeOrInput: number | RigFrameInput,
  speedArg = 0,
  airborneArg = false,
  shieldAlphaArg = 0
) {
  const inp: RigFrameInput = typeof timeOrInput === 'number'
    ? { time: timeOrInput, speed: speedArg, airborne: airborneArg, shieldAlpha: shieldAlphaArg }
    : timeOrInput;

  const st = rig.anim;
  const time = inp.time;
  const dt = Math.max(0.004, Math.min(0.05, inp.dt ?? (st.lastTime > 0 ? time - st.lastTime : 0.016)));
  st.lastTime = time;

  const vx = inp.vx ?? 0;
  const vz = inp.vz ?? 0;
  const spd = inp.speed ?? Math.hypot(vx, vz);
  const airborne = Boolean(inp.airborne);
  const boosting = Boolean(inp.boosting);
  const ramActive = Boolean(inp.ramActive);
  const shieldAlpha = inp.shieldAlpha ?? 0;
  const weight = getChassisWeightProfile(rig.totalMass);

  // Sync per-part visual damage states & independent L/R leg visibility
  const partStates = inp.partStates;
  const legsOut = inp.limbStates
    ? (inp.limbStates.legR.destroyed ? 1 : 0) + (inp.limbStates.legL.destroyed ? 1 : 0)
    : 0;
  if (partStates) {
    for (const ps of Object.values(partStates)) applyPartVisualState(rig, ps);
  }
  if (inp.limbStates) {
    for (const lp of rig.legPivots) {
      lp.hip.visible = lp.side > 0 ? !inp.limbStates.legR.destroyed : !inp.limbStates.legL.destroyed;
    }
  }

  // Compute movement components in robot local frame (forward/backpedal & strafe!)
  const facing = inp.facing ?? rig.root.rotation.y;
  let localFwd = spd;
  let localRight = 0;
  if (inp.vx !== undefined && inp.vz !== undefined && spd > 0.2) {
    const fx = Math.sin(facing);
    const fz = Math.cos(facing);
    const rx = Math.cos(facing);
    const rz = -Math.sin(facing);
    localFwd = vx * fx + vz * fz;
    localRight = vx * rx + vz * rz;
  }

  // Smooth turn angular velocity
  if (st.lastFacing !== null) {
    let df = facing - st.lastFacing;
    while (df > Math.PI) df -= Math.PI * 2;
    while (df < -Math.PI) df += Math.PI * 2;
    st.turnVel = THREE.MathUtils.lerp(st.turnVel, df / dt, Math.min(1, dt * 10));
  }
  st.lastFacing = facing;

  // Smooth animation state blending (idle <-> walk <-> run <-> boost!)
  const normSpd = Math.min(1.6, spd / 10.5);
  st.blendSpeed = THREE.MathUtils.lerp(st.blendSpeed, normSpd, Math.min(1, dt * weight.stopStiffness));
  const targetRun = spd > 9.5 ? Math.min(1, (spd - 9.5) / 9.5) : 0;
  st.runBlend = THREE.MathUtils.lerp(st.runBlend, targetRun, Math.min(1, dt * 8));
  st.fwdBlend = THREE.MathUtils.lerp(st.fwdBlend, spd > 0.35 ? Math.max(-1, Math.min(1, localFwd / Math.max(1, spd))) : 0, Math.min(1, dt * 10));
  st.strafeBlend = THREE.MathUtils.lerp(st.strafeBlend, spd > 0.35 ? Math.max(-1, Math.min(1, localRight / Math.max(1, spd))) : 0, Math.min(1, dt * 10));
  st.ramBlend = THREE.MathUtils.lerp(st.ramBlend, ramActive ? 1 : 0, Math.min(1, dt * 14));
  st.aimBlend = THREE.MathUtils.lerp(st.aimBlend, THREE.MathUtils.clamp(inp.aimStanceBlend ?? 0, 0, 1), Math.min(1, dt * 11));

  // Active ability mechanical animation pose modifiers (ALL 17 ability kinds!)
  const abState = inp.activeAbilityAnim;
  const abSpec = abState ? getAbilityAnimSpec(abState.kind) : null;
  const abU = abState ? Math.max(0, Math.min(1, abState.elapsed / Math.max(0.05, abState.duration))) : 0;
  // Crisp ease-in / hold / ease-out envelope so mechanical moves read cleanly
  const abEnv = abState ? (abU < 0.18 ? abU / 0.18 : abU > 0.78 ? (1 - abU) / 0.22 : 1.0) : 0;
  const isRepairAnim = Boolean(abSpec?.action === 'repair_arms');
  const isRadarBoost = Boolean(abSpec?.action === 'radar_deploy' || abSpec?.action === 'relay_launch');
  const isOverdriveAnim = Boolean(abSpec?.action === 'overdrive_vent');
  const isShieldFlare = Boolean(abSpec?.action === 'shield_emit' || abSpec?.action === 'shield_wall');
  const isStealthAnim = Boolean(abSpec?.action === 'stealth_crouch' || abSpec?.action === 'phase_shimmer');
  st.repairExt = THREE.MathUtils.lerp(st.repairExt, isRepairAnim ? abEnv : 0, Math.min(1, dt * 10));

  // Mode selector pose override offsets
  const posePitch = inp.poseOverride === 'aggressive' ? 0.12 : inp.poseOverride === 'combat_ready' ? 0.06 : inp.poseOverride === 'relaxed' ? -0.02 : 0;
  const poseArmLift = inp.poseOverride === 'aggressive' ? -0.44 : inp.poseOverride === 'combat_ready' ? -0.24 : inp.poseOverride === 'lobby' ? -0.08 : 0;
  const poseCrouch = inp.poseOverride === 'aggressive' ? 0.18 : inp.poseOverride === 'combat_ready' ? 0.08 : 0;

  // Advance gait phase expressively according to actual speed & chassis weight!
  const moveDirSign = st.fwdBlend < -0.25 ? -1 : 1;
  const gaitFreq = (0.3 + st.blendSpeed * 4.4 + st.runBlend * 2.6 + (boosting ? 1.5 : 0)) * weight.gaitRate * (1 - st.aimBlend * 0.22);
  st.phase += dt * gaitFreq * Math.PI * 1.4 * moveDirSign;
  const clipPhaseNorm = ((st.phase / (Math.PI * 2)) % 1 + 1) % 1;
  const activeClipName = airborne
    ? (spd > 6 ? 'MECH_FLIGHT' : 'MECH_HOVER')
    : (st.runBlend > 0.45 && st.aimBlend < 0.4 ? 'MECH_RUN' : spd > 0.8 ? 'MECH_WALK' : 'MECH_IDLE');
  const clipTorso = sampleClipBoneEuler(activeClipName, 'torso', clipPhaseNorm);

  // Landing spring squash & hit stagger springs
  [st.squashY, st.squashVel] = stepSpring(st.squashY, st.squashVel, 0, 48, 8.5, dt);
  [st.hitPitch, st.hitPitchVel] = stepSpring(st.hitPitch, st.hitPitchVel, 0, 56, 9, dt);
  [st.hitRoll, st.hitRollVel] = stepSpring(st.hitRoll, st.hitRollVel, 0, 56, 9, dt);
  [st.torsoRecoilYaw, st.torsoRecoilYawVel] = stepSpring(st.torsoRecoilYaw, st.torsoRecoilYawVel, 0, 62, 10, dt);
  [st.torsoRecoilPitch, st.torsoRecoilPitchVel] = stepSpring(st.torsoRecoilPitch, st.torsoRecoilPitchVel, 0, 58, 9.5, dt);

  // Per-arm weapon recoil & melee swing springs (layered completely independently!)
  for (const arm of [st.armR, st.armL]) {
    const k = arm.recoveryStiffness;
    [arm.kickPitch, arm.kickVel] = stepSpring(arm.kickPitch, arm.kickVel, 0, k * 4.5, Math.sqrt(k) * 2.1, dt);
    [arm.shoulderZ, arm.shoulderVel] = stepSpring(arm.shoulderZ, arm.shoulderVel, 0, k * 5.0, Math.sqrt(k) * 2.2, dt);
    [arm.barrelZ, arm.barrelVel] = stepSpring(arm.barrelZ, arm.barrelVel, 0, k * 7.5, Math.sqrt(k) * 2.5, dt);
    [arm.swing, arm.swingVel] = stepSpring(arm.swing, arm.swingVel, 0, k * 3.6, Math.sqrt(k) * 1.9, dt);
    arm.vib = Math.max(0, arm.vib - dt * 4.5);
  }

  // Hit flash / Overdrive / Phase emissive feedback on chassis material
  st.hitFlash = Math.max(0, st.hitFlash - dt);
  const flashActive = st.hitFlash > 0 || Boolean(inp.hitFlash);
  rig.chassisMaterials.forEach((m) => {
    if (flashActive) {
      m.emissive.setHex(0xffddaa);
      m.emissiveIntensity = 0.55;
    } else if (isOverdriveAnim && abEnv > 0.1) {
      m.emissive.setHex(0xff6b24);
      m.emissiveIntensity = abEnv * (0.35 + Math.sin(time * 24) * 0.12);
    } else if (isStealthAnim && abEnv > 0.1) {
      m.emissive.setHex(0x6882ff);
      m.emissiveIntensity = abEnv * 0.25;
    } else {
      m.emissive.setHex(0x000000);
      m.emissiveIntensity = 0.0;
    }
  });

  // Body height: bold weight-shift bob + squash compression + crouch for abilities/pose + flight hover!
  const oneLeg = legsOut === 1;
  const noLegs = legsOut >= 2;
  const moveFactor = Math.min(1, st.blendSpeed);
  const strideSin = Math.sin(st.phase);
  const strideAbs = Math.abs(strideSin);
  const idleBreath = Math.sin(time * 2.2) * 0.065;
  const doubleStepBob = Math.cos(st.phase * 2) * -(weight.bodyBob * 1.55) * moveFactor * (1 + st.runBlend * 0.65 * (1 - st.aimBlend * 0.55));
  const dropForNoLegs = noLegs && !airborne ? -1.45 : 0;
  const hopT = time * 6.8;
  const hopBob = oneLeg && !airborne ? Math.pow(Math.max(0, Math.sin(hopT)), 0.7) * (0.28 + moveFactor * 0.62) : 0;
  const shuffleBob = noLegs && !airborne && moveFactor > 0.1 ? Math.abs(Math.sin(time * 6.0)) * 0.18 : 0;
  const abilityCrouch = (abSpec?.crouch ?? 0) * abEnv + poseCrouch;
  const baseY = rig.baseGroundOffset + dropForNoLegs - abilityCrouch + (airborne ? Math.sin(time * 3.0) * rig.hoverAmplitude + 0.22 : idleBreath + doubleStepBob + hopBob + shuffleBob) + st.squashY * 0.78;
  rig.bodyGroup.position.y = baseY;

  // Smooth flight pitch & banking (reacts to climb/descend/forward/strafe/turn!)
  const vyNow = inp.vy ?? 0;
  const targetFlightPitch = airborne
    ? THREE.MathUtils.clamp(localFwd * 0.015 + vyNow * -0.012, -0.26, 0.34)
    : 0;
  const targetFlightBank = airborne
    ? THREE.MathUtils.clamp(-localRight * 0.018 - st.turnVel * 0.09, -0.32, 0.32)
    : 0;
  st.flightPitch = THREE.MathUtils.lerp(st.flightPitch, targetFlightPitch, Math.min(1, dt * 8));
  st.flightBank = THREE.MathUtils.lerp(st.flightBank, targetFlightBank, Math.min(1, dt * 8));

  // Whole-body lean (strong sprint lean softened by Run->Aim stance + flight pitch/bank + ability pitch!)
  const aimLeanScale = 1 - st.aimBlend * 0.55;
  const leanFwd = (airborne ? st.flightPitch : st.fwdBlend * (weight.leanMax + 0.16 * st.runBlend * aimLeanScale) * moveFactor)
    + (boosting ? 0.18 : 0) + st.ramBlend * 0.36 + (abSpec?.torsoPitch ?? 0) * abEnv + posePitch
    + (noLegs && moveFactor > 0.1 ? Math.sin(time * 6.0) * 0.14 : 0);
  const hopRoll = oneLeg ? (inp.limbStates?.legR.destroyed ? -0.18 : 0.18) + Math.cos(hopT) * 0.08 * moveFactor : 0;
  const leanSide = (airborne ? st.flightBank : -st.strafeBlend * 0.16 * moveFactor - THREE.MathUtils.clamp(st.turnVel * 0.05, -0.14, 0.14)) + hopRoll;
  rig.bodyGroup.rotation.x = THREE.MathUtils.lerp(rig.bodyGroup.rotation.x, leanFwd + st.hitPitch * 0.55, Math.min(1, dt * 13));
  rig.bodyGroup.rotation.z = THREE.MathUtils.lerp(rig.bodyGroup.rotation.z, leanSide + st.hitRoll * 0.55, Math.min(1, dt * 13));

  // Torso lateral weight shift toward planted leg + twist counterbalance + Blender clip bias + ability yaw!
  const supportShift = oneLeg
    ? (inp.limbStates?.legR.destroyed ? -0.30 : 0.30)
    : strideSin * (weight.lateralShift * 1.65) * moveFactor * (1 - st.aimBlend * 0.45);
  rig.torsoGroup.position.x = THREE.MathUtils.lerp(rig.torsoGroup.position.x, supportShift, Math.min(1, dt * 12));
  rig.torsoGroup.position.y = 0.52 + Math.sin(time * 2.2) * 0.03 + st.squashY * 0.28;
  const clipYawBias = clipTorso ? THREE.MathUtils.clamp(clipTorso.z * 0.35, -0.16, 0.16) : 0;
  const torsoTwist = -strideSin * moveFactor * (0.11 + st.runBlend * 0.11 * aimLeanScale) + st.torsoRecoilYaw + clipYawBias * moveFactor + (abSpec?.torsoYaw ?? 0) * abEnv;
  rig.torsoGroup.rotation.y = torsoTwist;
  rig.torsoGroup.rotation.x = st.torsoRecoilPitch + st.hitPitch * 0.45 + (st.ramBlend * 0.14) + (oneLeg ? Math.sin(hopT) * 0.12 : 0) + (isOverdriveAnim ? -0.16 * abEnv : 0);
  rig.torsoGroup.rotation.z = st.hitRoll * 0.45 - supportShift * 0.28;

  // Articulated Dorsal Welding Repair Arms (repair_drone & emergency_repair_burst!)
  rig.repairArmsGroup.visible = st.repairExt > 0.03;
  if (rig.repairArmsGroup.visible) {
    const ext = st.repairExt;
    const weldOsc = Math.sin(time * 18) * 0.12;
    rig.repairArmsGroup.position.z = THREE.MathUtils.lerp(-0.92, -0.45, ext);
    rig.repairArmR.rotation.set(-0.45 * ext + weldOsc, -0.28 * ext, -0.35 * ext);
    rig.repairArmL.rotation.set(-0.45 * ext - weldOsc, 0.28 * ext, 0.35 * ext);
    rig.repairArmR.scale.setScalar(0.25 + ext * 0.75);
    rig.repairArmL.scale.setScalar(0.25 + ext * 0.75);
    const pulse = 1.6 + Math.sin(time * 32) * 1.1;
    for (const tm of rig.repairTips) tm.emissiveIntensity = pulse * ext;
  }

  // Stabilized mechanical head (tracks aim/turn ahead, counter-stabilizes torso bounce & twist!)
  if (rig.headGroup) {
    const sensorDisabled = partStates
      ? Object.values(partStates).some((p) => p.slotRole === 'sensor' && (p.disabled || p.destroyed))
      : false;
    const headScan = sensorDisabled ? -0.25 : (spd < 0.8 ? Math.sin(time * 1.1) * 0.24 : THREE.MathUtils.clamp(st.turnVel * 0.1, -0.26, 0.26));
    const visualPitch = THREE.MathUtils.clamp(inp.aimPitch ?? 0, -0.75, 0.75);
    rig.headGroup.rotation.y = THREE.MathUtils.lerp(rig.headGroup.rotation.y, headScan - torsoTwist * 0.72, Math.min(1, dt * 10));
    rig.headGroup.rotation.x = THREE.MathUtils.lerp(rig.headGroup.rotation.x, (sensorDisabled ? 0.26 : visualPitch * -0.45) - st.torsoRecoilPitch * 0.5, Math.min(1, dt * 10));
  }

  // Expressive articulated humanoid legs: high knee lift, strong stride, real ankle heel-strike/toe-off & dramatic one-leg hopping!
  const crouchAmp = Math.max(0, -st.squashY) * 1.3;
  for (const leg of rig.legPivots) {
    if (!leg.hip.visible) continue;
    if (airborne) {
      // Heroic forward knee-lift jump pose: leading thigh drives forward (-X), shin tucks back (+X)!
      const tuck = leg.side > 0 ? -0.48 : -0.14;
      leg.hip.rotation.x = THREE.MathUtils.lerp(leg.hip.rotation.x, tuck, Math.min(1, dt * 11));
      leg.hip.rotation.z = THREE.MathUtils.lerp(leg.hip.rotation.z, leg.side * 0.08, Math.min(1, dt * 9));
      if (leg.knee) leg.knee.rotation.x = THREE.MathUtils.lerp(leg.knee.rotation.x, leg.side > 0 ? 0.98 : 0.42, Math.min(1, dt * 11));
      if (leg.ankle) leg.ankle.rotation.x = THREE.MathUtils.lerp(leg.ankle.rotation.x, 0.36, Math.min(1, dt * 11));
      continue;
    }

    if (oneLeg) {
      // Unmistakable dramatic one-leg crouch -> spring launch -> airborne extend hop!
      const h = Math.sin(hopT);
      const crouch = Math.max(0, -h);
      const lift = Math.max(0, h);
      leg.hip.rotation.x = -crouch * 0.56 + lift * 0.28 + Math.sin(st.phase) * 0.18 * moveFactor;
      leg.hip.rotation.z = -leg.side * 0.12;
      if (leg.knee) leg.knee.rotation.x = crouch * 1.05 + 0.14 + crouchAmp;
      if (leg.ankle) leg.ankle.rotation.x = -crouch * 0.42 + lift * 0.45;
      continue;
    }

    const legPhase = st.phase + (leg.side > 0 ? 0 : Math.PI);
    const sp = Math.sin(legPhase);
    const cp = Math.cos(legPhase);
    const swingLift = Math.max(0, -cp); // peaks sharply as leg swings forward!
    const idleFlex = Math.max(0, Math.sin(time * 2.2) * 0.05) * (1 - moveFactor);
    const strideAmp = (0.58 + st.runBlend * 0.34) * weight.strideLen * moveFactor;
    const strafeSpread = sp * st.strafeBlend * 0.34 * moveFactor;

    const targetHipX = -sp * strideAmp - crouchAmp * 0.65 - idleFlex;
    leg.hip.rotation.x = THREE.MathUtils.lerp(leg.hip.rotation.x, targetHipX, Math.min(1, dt * 18));
    leg.hip.rotation.z = THREE.MathUtils.lerp(leg.hip.rotation.z, strafeSpread, Math.min(1, dt * 15));

    if (leg.knee) {
      const targetKneeX = swingLift * (1.02 + st.runBlend * 0.42) * moveFactor + crouchAmp * 1.35 + idleFlex * 2.0;
      leg.knee.rotation.x = THREE.MathUtils.lerp(leg.knee.rotation.x, targetKneeX, Math.min(1, dt * 18));
    }

    if (leg.ankle) {
      const toeOff = Math.max(0, sp) * 0.48 * moveFactor;
      const targetAnkleX = -(leg.hip.rotation.x + (leg.knee?.rotation.x ?? 0) * 0.72) + toeOff - swingLift * 0.34 * moveFactor;
      leg.ankle.rotation.x = THREE.MathUtils.lerp(leg.ankle.rotation.x, THREE.MathUtils.clamp(targetAnkleX, -0.7, 0.7), Math.min(1, dt * 20));
    }
  }

  // Weaponized arms: strong counter-swing + distinct weapon bob during RUN + Run->Aim stabilization + ALL 17 ability arm poses!
  for (const wm of rig.weaponMounts) {
    const isLeft = wm.side < 0;
    const arm = isLeft ? st.armL : st.armR;
    const vibX = arm.vib > 0.02 ? (Math.sin(time * 95) * arm.vib * 0.045) : 0;
    const vibZ = arm.vib > 0.02 ? (Math.cos(time * 110) * arm.vib * 0.035) : 0;
    const idleSway = Math.sin(time * 2.2 + (isLeft ? 0.6 : 0)) * 0.055 * (1 - moveFactor);
    const runBobAmp = (1 - st.aimBlend * 0.78); // Run -> Aim stabilizes BOTH weapons cleanly!
    const footImpactBob = Math.abs(Math.cos(st.phase)) * st.runBlend * runBobAmp * 0.09;
    const walkSwing = airborne
      ? -0.34 + (isLeft ? 0.1 : -0.1) + st.flightPitch * 0.35
      : Math.sin(st.phase + (isLeft ? 0 : Math.PI)) * moveFactor * (0.42 + st.runBlend * 0.28) * runBobAmp + idleSway + footImpactBob;
    const abArmRaise = abSpec
      ? (abSpec.action === 'shield_wall' && !isLeft ? -0.78 * abEnv : abSpec.armRaise * abEnv)
      : 0;
    const abArmFlare = abSpec?.action === 'emp_discharge' ? wm.side * 0.36 * abEnv : 0;
    const hopBalanceZ = oneLeg ? wm.side * (0.28 + Math.max(0, Math.sin(hopT)) * 0.22) : 0;
    const ramPoseX = st.ramBlend * -0.58;
    const ramPoseZ = st.ramBlend * wm.side * -0.24;
    const aimOffset = -THREE.MathUtils.clamp(inp.aimPitch ?? 0, -0.78, 0.78) * 0.62 - st.aimBlend * 0.16;

    wm.group.rotation.x = wm.baseRot.x + walkSwing + aimOffset + arm.kickPitch + ramPoseX + abArmRaise + poseArmLift + vibX;
    wm.group.rotation.y = wm.baseRot.y + (isLeft ? -arm.swing : arm.swing) * 0.72 + Math.cos(st.phase + (isLeft ? 0 : Math.PI)) * st.runBlend * runBobAmp * 0.08;
    wm.group.rotation.z = wm.baseRot.z + ramPoseZ + hopBalanceZ + abArmFlare;
    wm.group.position.z = wm.basePos.z + arm.shoulderZ + vibZ;

    if (wm.elbow) {
      wm.elbow.rotation.x = arm.kickPitch * 0.62 - (st.ramBlend * 0.44) - moveFactor * 0.18 * (0.5 + 0.5 * strideAbs) * runBobAmp;
    }
    if (wm.barrel) {
      wm.barrel.position.z = 0.76 + arm.barrelZ + vibZ;
    }
  }

  // Wheels, Treads, Wings, Thrusters
  for (const w of rig.wheels) {
    w.rotation.x += dt * (0.5 + spd * 1.45);
  }
  for (const tm of rig.treadMeshes) {
    const mat = tm.material as THREE.MeshStandardMaterial;
    if (mat.map) mat.map.offset.y -= dt * (0.04 + spd * 0.16);
  }
  rig.wings.forEach((wing, i) => {
    const side = i === 0 ? -1 : 1;
    wing.rotation.z = side * (0.04 + Math.sin(time * 2.1) * 0.04 + (airborne ? 0.18 : 0) + (boosting ? 0.12 : 0));
  });

  // Spin radars/fans/cores ONLY if their owning component is NOT disabled/destroyed (6x boost on radar_scan!)
  const radarMult = isRadarBoost ? 1 + abEnv * 5.0 : 1.0;
  for (const [uid, list] of rig.partRadars) {
    const ps = partStates?.[uid];
    const dead = Boolean(ps && (ps.disabled || ps.destroyed));
    if (dead) continue;
    for (const r of list) r.rotation.y += dt * 1.9 * radarMult;
  }
  if (!partStates) {
    for (const r of rig.radars) r.rotation.y += dt * 1.8 * radarMult;
  }

  for (const fl of rig.thrusterFlames) {
    const climbFlare = airborne && vyNow > 1 ? 0.55 : 0;
    const sc = 0.75 + Math.sin(time * 28 + fl.id) * 0.22 + moveFactor * 0.65 + (airborne ? 0.72 : 0) + climbFlare + (boosting || ramActive || abSpec?.action === 'dash_lean' ? 1.25 : 0);
    fl.scale.set(1, sc, 1);
  }

  // Subtle living shimmer/pulse on Mythical & Legendary equipped skins
  for (let i = 0; i < rig.skinPacks.length; i++) {
    const sp = rig.skinPacks[i];
    if (sp.fxKind === 'plasma') {
      sp.primary.emissiveIntensity = sp.baseEmissive * (0.85 + Math.sin(time * 3.4 + i) * 0.28);
      sp.glow.emissiveIntensity = 1.65 + Math.sin(time * 4.2 + i) * 0.45;
    } else if (sp.fxKind === 'pulse') {
      sp.primary.emissiveIntensity = sp.baseEmissive * (0.9 + Math.sin(time * 2.2 + i) * 0.22);
    } else if (sp.fxKind === 'shimmer') {
      sp.primary.emissiveIntensity = sp.baseEmissive * (0.92 + Math.sin(time * 1.6 + i * 0.7) * 0.16);
    }
  }

  // Shield overlays visible when genuinely active OR flared by shield_dome / reactive_barrier / directional_shield ability
  const effectiveShieldAlpha = Math.max(shieldAlpha, isShieldFlare ? abEnv * 0.95 : 0);
  if (rig.shieldDome) {
    const m = rig.shieldDome.material as THREE.MeshBasicMaterial;
    m.opacity = THREE.MathUtils.lerp(m.opacity, effectiveShieldAlpha * 0.30, 0.22);
    rig.shieldDome.visible = m.opacity > 0.015;
    if (rig.shieldDome.visible) rig.shieldDome.rotation.y += dt * (isShieldFlare ? 2.1 : 0.7);
  }
  if (rig.directionalShield) {
    const m = rig.directionalShield.material as THREE.MeshBasicMaterial;
    m.opacity = THREE.MathUtils.lerp(m.opacity, effectiveShieldAlpha * 0.40, 0.22);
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
