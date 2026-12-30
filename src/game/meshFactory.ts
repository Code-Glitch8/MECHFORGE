import * as THREE from 'three';
import { getComponent } from './catalog';
import { getArmorPBRSet, getBrushedSteelPBRSet, getCarbonPBRSet, getTreadTexture } from './textures';
import type { InstalledPart, RobotDesign } from './types';

export interface RobotRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  legPivots: { hip: THREE.Group; knee?: THREE.Group; side: number; index: number }[];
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
  equipAnims: Map<string, number>;
  movementKind: string;
  baseGroundOffset: number;
  hoverAmplitude: number;
  chassisMaterials: THREE.MeshStandardMaterial[];
}

function armorMat(color: string, metalness = 0.78, roughness = 0.42, clearcoat = 0.35) {
  const pbr = getArmorPBRSet();
  return new THREE.MeshPhysicalMaterial({
    color,
    map: pbr.map,
    normalMap: pbr.normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: pbr.roughnessMap,
    metalnessMap: pbr.metalnessMap,
    metalness,
    roughness,
    clearcoat,
    clearcoatRoughness: 0.26,
    envMapIntensity: 1.55
  });
}

function steelMat(color = '#b2becb', metalness = 0.94, roughness = 0.24) {
  const pbr = getBrushedSteelPBRSet();
  return new THREE.MeshPhysicalMaterial({
    color,
    map: pbr.map,
    normalMap: pbr.normalMap,
    normalScale: new THREE.Vector2(0.6, 0.6),
    roughnessMap: pbr.roughnessMap,
    metalness,
    roughness,
    clearcoat: 0.14,
    clearcoatRoughness: 0.22,
    envMapIntensity: 2.0
  });
}

function brassMat(color = '#c8a258') {
  const pbr = getBrushedSteelPBRSet();
  return new THREE.MeshPhysicalMaterial({
    color,
    normalMap: pbr.normalMap,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughnessMap: pbr.roughnessMap,
    metalness: 0.92,
    roughness: 0.24,
    clearcoat: 0.12,
    clearcoatRoughness: 0.2,
    envMapIntensity: 1.9
  });
}

function chromeMat() {
  return new THREE.MeshPhysicalMaterial({
    color: '#dce4ee',
    metalness: 0.98,
    roughness: 0.08,
    clearcoat: 0.25,
    clearcoatRoughness: 0.08,
    envMapIntensity: 2.3
  });
}

function rubberMat(color = '#191c20') {
  const pbr = getCarbonPBRSet();
  return new THREE.MeshPhysicalMaterial({
    color,
    normalMap: pbr.normalMap,
    normalScale: new THREE.Vector2(0.55, 0.55),
    metalness: 0.04,
    roughness: 0.9,
    envMapIntensity: 0.45
  });
}

function glassMat(color = '#38bdf8') {
  return new THREE.MeshPhysicalMaterial({
    color,
    emissive: new THREE.Color(color),
    emissiveIntensity: 0.48,
    metalness: 0.1,
    roughness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    reflectivity: 0.95,
    transparent: true,
    opacity: 0.86,
    envMapIntensity: 2.2
  });
}

function glowMat(color: string, intensity = 2.0) {
  return new THREE.MeshPhysicalMaterial({
    color,
    emissive: new THREE.Color(color),
    emissiveIntensity: intensity,
    metalness: 0.15,
    roughness: 0.12,
    clearcoat: 0.85,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.5
  });
}

function darkMat(color = '#242b35') {
  const pbr = getCarbonPBRSet();
  return new THREE.MeshPhysicalMaterial({
    color,
    map: pbr.map,
    normalMap: pbr.normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: pbr.roughnessMap,
    metalness: 0.35,
    roughness: 0.62,
    clearcoat: 0.08,
    clearcoatRoughness: 0.45,
    envMapIntensity: 0.9
  });
}

function createBeveledBoxGeo(w: number, h: number, d: number): THREE.BufferGeometry {
  const minDim = Math.min(w, h, d);
  if (minDim < 0.065) {
    return new THREE.BoxGeometry(w, h, d);
  }
  const b = Math.min(0.042, Math.max(0.01, minDim * 0.11));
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
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  mat: THREE.Material,
  x = 0,
  y = 0,
  z = 0,
  rx = 0,
  ry = 0,
  rz = 0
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
  parent: THREE.Object3D,
  rt: number,
  rb: number,
  h: number,
  mat: THREE.Material,
  x = 0,
  y = 0,
  z = 0,
  rx = 0,
  ry = 0,
  rz = 0,
  seg = 16
) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function addJoint(parent: THREE.Object3D, r: number, x: number, y: number, z: number, mat: THREE.Material, collarMat?: THREE.Material) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 14), mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  // Machined bearing collar ring around ball joint
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(r * 0.94, r * 0.18, 8, 18),
    collarMat ?? m.material
  );
  collar.position.set(x, y, z);
  collar.rotation.y = Math.PI / 2;
  collar.castShadow = true;
  parent.add(collar);
  return m;
}

interface BuildCtx {
  primary: THREE.MeshStandardMaterial;
  secondary: THREE.MeshStandardMaterial;
  accent: THREE.MeshStandardMaterial;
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
}

function makeStandaloneCtx(accentColor: string): BuildCtx {
  const g = glowMat(accentColor, 1.8);
  return {
    primary: armorMat('#384658', 0.78, 0.42, 0.35),
    secondary: armorMat('#60748a', 0.74, 0.44, 0.32),
    accent: armorMat(accentColor, 0.72, 0.34, 0.42),
    dark: darkMat('#242b35'),
    steel: steelMat('#b2becb', 0.94, 0.24),
    brass: brassMat('#c8a258'),
    chrome: chromeMat(),
    rubber: rubberMat('#191c20'),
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

// Builds a unique 3D mechanical mesh for ANY of the 80 component IDs
export function buildComponentMesh(componentId: string, ctxOverride?: BuildCtx, accentOverride?: string): THREE.Group {
  const def = getComponent(componentId);
  const ctx = ctxOverride ?? makeStandaloneCtx(accentOverride ?? def.colorAccent);
  const g = new THREE.Group();
  const { primary, secondary, accent, dark, steel, brass, chrome, rubber, glass, glow } = ctx;

  switch (componentId) {
    // =========================================================================
    // A. CHASSIS & CORE FRAMES (8)
    // =========================================================================
    case 'scout_frame': {
      addBox(g, 0.92, 0.52, 1.15, primary, 0, 0.14, 0);
      addBox(g, 0.72, 0.26, 0.72, secondary, 0, 0.42, 0.08, -0.18, 0, 0);
      addBox(g, 0.58, 0.22, 0.38, accent, 0, 0.22, 0.62, 0.38, 0, 0);
      addBox(g, 0.52, 0.14, 0.08, glow, 0, 0.38, 0.5);
      addCyl(g, 0.12, 0.16, 0.38, steel, 0.32, 0.1, -0.62, Math.PI / 2);
      addCyl(g, 0.12, 0.16, 0.38, steel, -0.32, 0.1, -0.62, Math.PI / 2);
      addBox(g, 1.05, 0.16, 0.45, dark, 0, -0.18, 0);
      break;
    }
    case 'balanced_frame': {
      addBox(g, 1.25, 0.72, 1.25, primary, 0, 0.12, 0);
      addBox(g, 0.98, 0.34, 0.85, secondary, 0, 0.54, 0.02);
      addBox(g, 0.85, 0.42, 0.32, secondary, 0, 0.12, 0.68, 0.24, 0, 0);
      addBox(g, 0.64, 0.16, 0.08, glow, 0, 0.36, 0.76);
      addCyl(g, 0.2, 0.2, 0.34, dark, 0.68, 0.16, 0.08, 0, 0, Math.PI / 2);
      addCyl(g, 0.2, 0.2, 0.34, dark, -0.68, 0.16, 0.08, 0, 0, Math.PI / 2);
      addCyl(g, 0.16, 0.16, 0.42, glow, 0, 0.12, -0.66, Math.PI / 2);
      addBox(g, 0.3, 0.38, 0.2, accent, 0.48, 0.5, -0.35);
      addBox(g, 0.3, 0.38, 0.2, accent, -0.48, 0.5, -0.35);
      break;
    }
    case 'bulwark_frame': {
      addBox(g, 1.65, 0.88, 1.5, primary, 0, 0.14, 0);
      addBox(g, 1.38, 0.42, 0.42, secondary, 0, 0.14, 0.82, 0.35, 0, 0);
      addBox(g, 1.15, 0.32, 0.95, secondary, 0, 0.62, -0.05);
      addBox(g, 0.26, 0.76, 1.18, accent, 0.92, 0.18, 0.02, 0, 0, -0.18);
      addBox(g, 0.26, 0.76, 1.18, accent, -0.92, 0.18, 0.02, 0, 0, 0.18);
      addBox(g, 0.9, 0.16, 0.1, glow, 0, 0.46, 0.86);
      addCyl(g, 0.26, 0.28, 0.25, steel, 0, 0.12, -0.82, Math.PI / 2);
      break;
    }
    case 'strider_frame': {
      addBox(g, 1.05, 0.55, 1.35, primary, 0, 0.22, 0);
      addBox(g, 0.78, 0.26, 1.0, secondary, 0, 0.54, 0.1);
      addCyl(g, 0.32, 0.36, 0.35, dark, 0, -0.12, 0);
      addBox(g, 0.32, 0.36, 0.55, accent, 0.56, 0.14, 0.22);
      addBox(g, 0.32, 0.36, 0.55, accent, -0.56, 0.14, 0.22);
      addBox(g, 0.46, 0.14, 0.1, glow, 0, 0.34, 0.7);
      addCyl(g, 0.09, 0.09, 0.6, steel, 0.48, 0.42, -0.35, -0.4);
      addCyl(g, 0.09, 0.09, 0.6, steel, -0.48, 0.42, -0.35, -0.4);
      break;
    }
    case 'aero_frame': {
      // Sleek tapered fuselage
      const nose = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.1, 10), primary);
      nose.rotation.x = Math.PI / 2;
      nose.scale.set(1.25, 0.68, 1);
      nose.position.set(0, 0.15, 0.72);
      nose.castShadow = true;
      nose.receiveShadow = true;
      g.add(nose);
      addBox(g, 1.25, 0.42, 1.35, primary, 0, 0.15, -0.12);
      addBox(g, 0.62, 0.28, 0.72, glass, 0, 0.4, 0.28, -0.22);
      addBox(g, 1.85, 0.09, 0.62, secondary, 0, 0.08, -0.18);
      addBox(g, 0.1, 0.55, 0.48, accent, 0.52, 0.38, -0.68, -0.25, 0, -0.15);
      addBox(g, 0.1, 0.55, 0.48, accent, -0.52, 0.38, -0.68, -0.25, 0, 0.15);
      addCyl(g, 0.18, 0.22, 0.35, dark, 0, 0.12, -0.88, Math.PI / 2);
      addCyl(g, 0.21, 0.23, 0.08, brass, 0, 0.12, -0.96, Math.PI / 2);
      break;
    }
    case 'crawler_frame': {
      addBox(g, 1.55, 0.48, 1.75, primary, 0, 0.02, 0);
      addBox(g, 1.15, 0.34, 1.2, secondary, 0, 0.38, -0.1);
      addBox(g, 1.28, 0.22, 0.38, accent, 0, 0.04, 0.92, 0.45);
      addBox(g, 0.85, 0.14, 0.08, glow, 0, 0.38, 0.52);
      addBox(g, 1.75, 0.16, 1.35, dark, 0, -0.24, 0);
      addCyl(g, 0.14, 0.14, 0.5, steel, 0.65, 0.3, -0.78, Math.PI / 2);
      addCyl(g, 0.14, 0.14, 0.5, steel, -0.65, 0.3, -0.78, Math.PI / 2);
      break;
    }
    case 'siege_frame': {
      addBox(g, 1.92, 0.98, 1.72, primary, 0, 0.22, 0);
      addBox(g, 1.48, 0.48, 1.28, secondary, 0, 0.82, -0.05);
      addBox(g, 1.65, 0.54, 0.45, accent, 0, 0.2, 0.94, 0.32);
      addBox(g, 1.05, 0.18, 0.1, glow, 0, 0.64, 0.66);
      // Twin reactor stacks
      addCyl(g, 0.28, 0.32, 0.85, steel, 0.58, 0.62, -0.82);
      addCyl(g, 0.28, 0.32, 0.85, steel, -0.58, 0.62, -0.82);
      addCyl(g, 0.2, 0.2, 0.18, glow, 0.58, 1.06, -0.82);
      addCyl(g, 0.2, 0.2, 0.18, glow, -0.58, 1.06, -0.82);
      break;
    }
    case 'modular_core_frame': {
      // Open-truss hexagonal experimental core
      addCyl(g, 0.72, 0.72, 0.82, dark, 0, 0.16, 0, 0, 0, 0, 6);
      addCyl(g, 0.44, 0.44, 0.94, glow, 0, 0.16, 0, 0, 0, 0, 8);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        addBox(g, 0.22, 0.88, 0.16, primary, Math.cos(a) * 0.74, 0.16, Math.sin(a) * 0.74, 0, -a, 0);
      }
      addBox(g, 1.72, 0.14, 0.26, accent, 0, 0.68, -0.12);
      addBox(g, 1.72, 0.14, 0.26, accent, 0, -0.26, 0.05);
      addBox(g, 0.14, 0.14, 1.65, steel, 0.72, 0.25, 0);
      addBox(g, 0.14, 0.14, 1.65, steel, -0.72, 0.25, 0);
      break;
    }

    // =========================================================================
    // B. MOVEMENT SYSTEMS (12)
    // =========================================================================
    case 'bipedal_legs': {
      addBox(g, 0.95, 0.22, 0.56, dark, 0, 0, 0);
      addCyl(g, 0.22, 0.22, 0.98, brass, 0, -0.02, 0, 0, 0, Math.PI / 2, 14);
      for (const side of [-1, 1]) {
        const hip = new THREE.Group();
        hip.position.set(side * 0.52, -0.04, 0);
        addJoint(hip, 0.18, 0, 0, 0, steel, brass);
        addBox(hip, 0.26, 0.68, 0.3, primary, 0, -0.34, 0.04, -0.18);
        // Chrome hydraulic thigh piston
        addCyl(hip, 0.036, 0.036, 0.58, chrome, side * 0.14, -0.32, -0.1, -0.18, 0, 0, 10);
        const knee = new THREE.Group();
        knee.position.set(0, -0.66, 0.1);
        addJoint(knee, 0.15, 0, 0, 0, brass, chrome);
        addBox(knee, 0.22, 0.68, 0.26, secondary, 0, -0.34, -0.06, 0.16);
        addCyl(knee, 0.03, 0.03, 0.54, chrome, side * 0.12, -0.34, -0.16, 0.16, 0, 0, 10);
        addBox(knee, 0.36, 0.14, 0.62, rubber, 0, -0.7, 0.12);
        addBox(knee, 0.28, 0.08, 0.2, accent, 0, -0.66, 0.34);
        hip.add(knee);
        g.add(hip);
        ctx.legPivots.push({ hip, knee, side, index: side > 0 ? 0 : 1 });
      }
      break;
    }
    case 'quadruped_legs': {
      addCyl(g, 0.66, 0.55, 0.24, dark, 0, 0.06, 0, 0, 0, 0, 12);
      const angles = [0.65, -0.65, 2.48, -2.48];
      angles.forEach((ang, idx) => {
        const hip = new THREE.Group();
        hip.position.set(Math.sin(ang) * 0.62, 0.02, Math.cos(ang) * 0.62);
        hip.rotation.y = ang;
        addJoint(hip, 0.15, 0, 0, 0, brass, chrome);
        addBox(hip, 0.22, 0.22, 0.78, primary, 0, 0.16, 0.36, -0.42);
        addCyl(hip, 0.032, 0.032, 0.64, chrome, 0, 0.06, 0.34, Math.PI / 2 - 0.42, 0, 0, 10);
        const knee = new THREE.Group();
        knee.position.set(0, 0.3, 0.72);
        addJoint(knee, 0.13, 0, 0, 0, steel, brass);
        addBox(knee, 0.18, 0.98, 0.2, secondary, 0, -0.46, 0.16, 0.28);
        addCyl(knee, 0.028, 0.028, 0.78, chrome, 0, -0.42, 0.04, 0.28, 0, 0, 10);
        addCyl(knee, 0.12, 0.2, 0.16, rubber, 0, -0.96, 0.28);
        hip.add(knee);
        g.add(hip);
        ctx.legPivots.push({ hip, knee, side: idx % 2 === 0 ? 1 : -1, index: idx });
      });
      break;
    }
    case 'racing_wheels': {
      addBox(g, 1.38, 0.18, 1.28, dark, 0, -0.1, 0);
      addBox(g, 1.52, 0.09, 0.16, chrome, 0, -0.1, 0.56);
      addBox(g, 1.52, 0.09, 0.16, chrome, 0, -0.1, -0.56);
      const wheelPositions: [number, number][] = [
        [0.82, 0.56], [-0.82, 0.56], [0.82, -0.56], [-0.82, -0.56]
      ];
      for (const [wx, wz] of wheelPositions) {
        const wg = new THREE.Group();
        wg.position.set(wx, -0.22, wz);
        addCyl(wg, 0.44, 0.44, 0.28, rubber, 0, 0, 0, 0, 0, Math.PI / 2, 24);
        addCyl(wg, 0.28, 0.28, 0.30, steel, 0, 0, 0, 0, 0, Math.PI / 2, 16);
        addCyl(wg, 0.19, 0.19, 0.32, accent, 0, 0, 0, 0, 0, Math.PI / 2, 12);
        addCyl(wg, 0.09, 0.09, 0.34, chrome, 0, 0, 0, 0, 0, Math.PI / 2, 10);
        addBox(wg, 0.33, 0.08, 0.42, brass, 0, 0, 0);
        g.add(wg);
        ctx.wheels.push(wg);
      }
      break;
    }
    case 'omni_wheels': {
      addCyl(g, 0.85, 0.85, 0.18, dark, 0, -0.08, 0, 0, 0, 0, 12);
      for (let i = 0; i < 4; i++) {
        const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const wg = new THREE.Group();
        wg.position.set(Math.cos(ang) * 0.84, -0.24, Math.sin(ang) * 0.84);
        wg.rotation.y = -ang;
        addCyl(wg, 0.32, 0.32, 0.26, chrome, 0, 0, 0, 0, 0, Math.PI / 2, 18);
        for (let r = 0; r < 6; r++) {
          const ra = (r / 6) * Math.PI * 2;
          addCyl(wg, 0.07, 0.07, 0.28, rubber, 0, Math.sin(ra) * 0.3, Math.cos(ra) * 0.3, ra + 0.5, 0, Math.PI / 2, 8);
        }
        g.add(wg);
        ctx.wheels.push(wg);
      }
      break;
    }
    case 'tank_treads': {
      const treadTex = getTreadTexture();
      const treadMat = new THREE.MeshPhysicalMaterial({
        map: treadTex,
        normalMap: getCarbonPBRSet().normalMap,
        normalScale: new THREE.Vector2(1.0, 1.0),
        metalness: 0.28,
        roughness: 0.78,
        envMapIntensity: 0.8
      });
      addBox(g, 1.0, 0.28, 1.55, dark, 0, -0.14, 0);
      for (const side of [-1, 1]) {
        const tm = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.62, 2.08), treadMat);
        tm.position.set(side * 0.82, -0.22, 0);
        tm.castShadow = true;
        tm.receiveShadow = true;
        g.add(tm);
        ctx.treadMeshes.push(tm);
        // Side armor skirt
        addBox(g, 0.1, 0.36, 1.95, secondary, side * 1.06, -0.05, 0);
        for (const wz of [-0.72, -0.24, 0.24, 0.72]) {
          const bogie = addCyl(g, 0.22, 0.22, 0.5, steel, side * 0.82, -0.34, wz, 0, 0, Math.PI / 2, 14);
          addCyl(g, 0.1, 0.1, 0.53, brass, side * 0.82, -0.34, wz, 0, 0, Math.PI / 2, 10);
          ctx.wheels.push(bogie);
        }
      }
      break;
    }
    case 'hover_skirt': {
      addCyl(g, 1.05, 1.24, 0.42, primary, 0, -0.1, 0, 0, 0, 0, 12);
      addCyl(g, 1.28, 1.22, 0.16, dark, 0, -0.28, 0, 0, 0, 0, 12);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.08, 8, 24), glow);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(0, -0.38, 0);
      g.add(ring);
      ctx.thrusterFlames.push(ring);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.78;
        addBox(g, 0.34, 0.18, 0.24, accent, Math.cos(a) * 1.12, -0.05, Math.sin(a) * 1.12, 0, -a, 0);
      }
      break;
    }
    case 'anti_gravity_lift': {
      addCyl(g, 0.65, 0.82, 0.36, primary, 0, 0, 0, 0, 0, 0, 12);
      const outer = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.12, 10, 28), steel);
      outer.rotation.x = Math.PI / 2;
      outer.position.set(0, -0.18, 0);
      outer.castShadow = true;
      g.add(outer);
      const coreRing = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.06, 8, 28), glow);
      coreRing.rotation.x = Math.PI / 2;
      coreRing.position.set(0, -0.22, 0);
      g.add(coreRing);
      ctx.thrusterFlames.push(coreRing);
      ctx.radars.push(outer);
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        addBox(g, 0.18, 0.16, 0.65, accent, Math.cos(a) * 0.75, -0.08, Math.sin(a) * 0.75, 0, -a + Math.PI / 2, 0);
      }
      break;
    }
    case 'mechanical_wings': {
      addBox(g, 0.85, 0.28, 0.8, dark, 0, 0.12, -0.25);
      for (const side of [-1, 1]) {
        const wing = new THREE.Group();
        wing.position.set(side * 0.42, 0.22, -0.28);
        addBox(wing, 1.55, 0.08, 0.68, primary, side * 0.78, 0.08, -0.12, 0.08, -side * 0.22, side * 0.16);
        addBox(wing, 1.15, 0.06, 0.34, secondary, side * 1.48, 0.2, -0.32, 0.06, -side * 0.34, side * 0.22);
        addCyl(wing, 0.16, 0.2, 0.56, steel, side * 0.62, -0.08, -0.18, Math.PI / 2);
        const flame = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.55, 8), glow);
        flame.rotation.x = -Math.PI / 2;
        flame.position.set(side * 0.62, -0.08, -0.68);
        wing.add(flame);
        ctx.thrusterFlames.push(flame);
        g.add(wing);
        ctx.wings.push(wing);
      }
      break;
    }
    case 'vectored_thrusters': {
      addBox(g, 1.25, 0.26, 0.72, dark, 0, 0.05, -0.32);
      const pts: [number, number, number][] = [
        [0.82, 0.06, -0.45], [-0.82, 0.06, -0.45], [0.58, -0.22, -0.22], [-0.58, -0.22, -0.22]
      ];
      for (const [tx, ty, tz] of pts) {
        addCyl(g, 0.18, 0.26, 0.48, steel, tx, ty, tz, 0.55);
        const fl = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.62, 8), glow);
        fl.rotation.x = -2.6;
        fl.position.set(tx, ty - 0.36, tz - 0.28);
        g.add(fl);
        ctx.thrusterFlames.push(fl);
      }
      break;
    }
    case 'jump_jets': {
      // Bipedal legs + prominent twin jet pods on rear
      addBox(g, 0.9, 0.22, 0.52, dark, 0, 0, 0);
      for (const side of [-1, 1]) {
        const hip = new THREE.Group();
        hip.position.set(side * 0.48, -0.04, 0);
        addBox(hip, 0.24, 0.62, 0.28, primary, 0, -0.32, 0.04, -0.14);
        const knee = new THREE.Group();
        knee.position.set(0, -0.62, 0.08);
        addBox(knee, 0.2, 0.64, 0.24, secondary, 0, -0.32, -0.05, 0.14);
        addBox(knee, 0.34, 0.14, 0.56, dark, 0, -0.66, 0.12);
        // Jet canister
        addCyl(knee, 0.14, 0.18, 0.48, accent, side * 0.22, -0.18, -0.12, 0.2);
        const fl = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.42, 8), glow);
        fl.rotation.x = Math.PI;
        fl.position.set(side * 0.22, -0.56, -0.18);
        knee.add(fl);
        ctx.thrusterFlames.push(fl);
        hip.add(knee);
        g.add(hip);
        ctx.legPivots.push({ hip, knee, side, index: side > 0 ? 0 : 1 });
      }
      break;
    }
    case 'magnetic_walkers': {
      addCyl(g, 0.62, 0.62, 0.24, steel, 0, 0.02, 0, 0, 0, 0, 8);
      for (const side of [-1, 1]) {
        const hip = new THREE.Group();
        hip.position.set(side * 0.6, -0.02, 0);
        addBox(hip, 0.3, 0.66, 0.34, primary, 0, -0.32, 0);
        const knee = new THREE.Group();
        knee.position.set(0, -0.62, 0);
        addBox(knee, 0.28, 0.58, 0.32, secondary, 0, -0.3, 0);
        addCyl(knee, 0.38, 0.42, 0.18, dark, 0, -0.62, 0.06);
        addCyl(knee, 0.3, 0.3, 0.06, glow, 0, -0.71, 0.06);
        hip.add(knee);
        g.add(hip);
        ctx.legPivots.push({ hip, knee, side, index: side > 0 ? 0 : 1 });
      }
      break;
    }
    case 'amphibious_propulsors': {
      addBox(g, 1.48, 0.34, 1.75, primary, 0, -0.14, 0);
      for (const side of [-1, 1]) {
        addCyl(g, 0.28, 0.28, 1.7, secondary, side * 0.86, -0.18, 0, Math.PI / 2, 0, 0, 12);
        // Shrouded hydro turbine rear
        addCyl(g, 0.24, 0.24, 0.38, steel, side * 0.86, -0.16, -0.94, Math.PI / 2);
        const prop = addBox(g, 0.06, 0.38, 0.06, glow, side * 0.86, -0.16, -1.06);
        ctx.radars.push(prop);
        for (const wz of [-0.55, 0.55]) {
          const wg = addCyl(g, 0.26, 0.26, 0.16, dark, side * 0.86, -0.44, wz, 0, 0, Math.PI / 2, 10);
          ctx.wheels.push(wg);
        }
      }
      break;
    }

    // =========================================================================
    // C. COMBAT MODULES (16)
    // =========================================================================
    case 'pulse_blaster': {
      addBox(g, 0.32, 0.3, 0.88, primary, 0, 0, 0.18);
      addCyl(g, 0.08, 0.1, 0.78, steel, 0, 0.02, 0.82, Math.PI / 2);
      addCyl(g, 0.11, 0.11, 0.16, glow, 0, 0.02, 1.15, Math.PI / 2);
      addBox(g, 0.12, 0.12, 0.52, accent, 0, 0.18, 0.28);
      break;
    }
    case 'arc_repeater': {
      addBox(g, 0.34, 0.34, 0.78, secondary, 0, 0, 0.16);
      for (let i = 0; i < 3; i++) {
        const y = 0.08 - i * 0.08;
        addCyl(g, 0.05, 0.05, 0.82, steel, (i - 1) * 0.08, y, 0.74, Math.PI / 2);
      }
      addCyl(g, 0.16, 0.16, 0.12, glow, 0, 0, 0.82, Math.PI / 2);
      addCyl(g, 0.14, 0.14, 0.12, glow, 0, 0, 1.05, Math.PI / 2);
      break;
    }
    case 'burst_capacitor_cannon': {
      addBox(g, 0.44, 0.42, 1.05, primary, 0, 0.02, 0.22);
      addBox(g, 0.22, 0.14, 0.92, steel, 0, 0.12, 0.96);
      addBox(g, 0.22, 0.14, 0.92, steel, 0, -0.08, 0.96);
      addBox(g, 0.14, 0.08, 0.86, glow, 0, 0.02, 0.95);
      addCyl(g, 0.16, 0.16, 0.35, accent, 0, 0.24, -0.1, 0, 0, Math.PI / 2);
      break;
    }
    case 'beam_projector': {
      addBox(g, 0.38, 0.42, 1.15, primary, 0, 0, 0.24);
      addCyl(g, 0.15, 0.2, 0.92, steel, 0, 0, 0.98, Math.PI / 2);
      const lens = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 12), glow);
      lens.position.set(0, 0, 1.42);
      g.add(lens);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        addBox(g, 0.08, 0.26, 0.42, accent, Math.cos(a) * 0.18, Math.sin(a) * 0.18, 0.85, 0, 0, a);
      }
      break;
    }
    case 'seeker_drone_pod': {
      addBox(g, 0.48, 0.48, 0.72, primary, 0, 0.04, 0.05);
      addBox(g, 0.52, 0.12, 0.76, accent, 0, 0.3, 0.05);
      // Mini docked drone visible on top
      addCyl(g, 0.14, 0.18, 0.14, steel, 0, 0.42, 0.08, 0, 0, 0, 6);
      addBox(g, 0.42, 0.04, 0.1, glow, 0, 0.44, 0.08);
      break;
    }
    case 'guided_rocket_pod': {
      addBox(g, 0.54, 0.52, 0.84, primary, 0, 0.06, 0.08);
      addBox(g, 0.58, 0.08, 0.88, accent, 0, 0.32, 0.08);
      for (const rx of [-0.14, 0.14]) {
        for (const ry of [-0.08, 0.16]) {
          addCyl(g, 0.09, 0.09, 0.14, glow, rx, ry, 0.5, Math.PI / 2);
        }
      }
      break;
    }
    case 'ricochet_disc_launcher': {
      addBox(g, 0.46, 0.24, 0.92, primary, 0, 0, 0.18);
      const disc = addCyl(g, 0.34, 0.34, 0.06, glow, 0, 0.02, 0.62, 0, 0, 0, 18);
      ctx.radars.push(disc);
      addBox(g, 0.52, 0.08, 0.58, steel, 0, 0.14, 0.46);
      addBox(g, 0.52, 0.08, 0.58, steel, 0, -0.1, 0.46);
      break;
    }
    case 'sonic_wave_emitter': {
      addBox(g, 0.42, 0.42, 0.62, primary, 0, 0, 0.08);
      addCyl(g, 0.38, 0.18, 0.42, steel, 0, 0, 0.58, Math.PI / 2, 0, 0, 16);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.05, 8, 20), glow);
      ring.position.set(0, 0, 0.78);
      g.add(ring);
      break;
    }
    case 'gravity_well_projector': {
      addBox(g, 0.42, 0.42, 0.68, primary, 0, 0, 0.06);
      const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22, 1), glow);
      orb.position.set(0, 0, 0.76);
      g.add(orb);
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        addBox(g, 0.08, 0.12, 0.58, steel, Math.cos(a) * 0.28, Math.sin(a) * 0.28, 0.65, 0, 0, a);
      }
      ctx.radars.push(orb);
      break;
    }
    case 'cryo_mist_projector': {
      addCyl(g, 0.18, 0.18, 0.72, secondary, -0.14, 0.04, 0.08, Math.PI / 2);
      addCyl(g, 0.18, 0.18, 0.72, secondary, 0.14, 0.04, 0.08, Math.PI / 2);
      addBox(g, 0.38, 0.26, 0.45, steel, 0, 0, 0.54);
      addCyl(g, 0.22, 0.14, 0.32, glow, 0, 0, 0.85, Math.PI / 2);
      break;
    }
    case 'impact_ram': {
      addBox(g, 0.55, 0.48, 0.72, dark, 0, 0, 0.2);
      addBox(g, 0.68, 0.62, 0.32, accent, 0, 0, 0.72, 0.22);
      addBox(g, 0.56, 0.44, 0.22, steel, 0, 0, 0.92);
      addCyl(g, 0.09, 0.09, 0.52, steel, 0.18, 0.14, 0.42, Math.PI / 2);
      addCyl(g, 0.09, 0.09, 0.52, steel, -0.18, -0.14, 0.42, Math.PI / 2);
      break;
    }
    case 'twin_punch_arms': {
      addBox(g, 0.36, 0.34, 0.72, primary, 0, 0, 0.2);
      addCyl(g, 0.1, 0.1, 0.58, steel, 0, 0, 0.64, Math.PI / 2);
      addBox(g, 0.46, 0.46, 0.48, accent, 0, 0, 0.96);
      addBox(g, 0.48, 0.12, 0.12, steel, 0, 0.12, 1.22);
      addBox(g, 0.48, 0.12, 0.12, steel, 0, -0.12, 1.22);
      break;
    }
    case 'plasma_edge_blade': {
      addBox(g, 0.32, 0.32, 0.64, primary, 0, 0, 0.12);
      addBox(g, 0.1, 0.32, 1.38, steel, 0, 0, 0.96);
      addBox(g, 0.05, 0.12, 1.48, glow, 0, 0.18, 1.02);
      break;
    }
    case 'shock_baton': {
      addBox(g, 0.28, 0.28, 0.56, dark, 0, 0, 0.08);
      addCyl(g, 0.08, 0.1, 1.18, steel, 0, 0, 0.85, Math.PI / 2);
      for (const z of [0.7, 0.98, 1.26]) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.035, 8, 16), glow);
        ring.position.set(0, 0, z);
        g.add(ring);
      }
      break;
    }
    case 'seismic_hammer': {
      addBox(g, 0.36, 0.36, 0.68, primary, 0, 0.08, 0.1);
      addCyl(g, 0.09, 0.09, 1.35, steel, 0, 0.18, 0.78, Math.PI / 2);
      addBox(g, 0.66, 0.68, 0.56, accent, 0, 0.18, 1.46);
      addBox(g, 0.72, 0.14, 0.58, glow, 0, -0.18, 1.46);
      break;
    }
    case 'tether_harpoon': {
      addBox(g, 0.36, 0.34, 0.72, primary, 0, 0, 0.16);
      addCyl(g, 0.18, 0.18, 0.26, steel, 0, 0.24, 0.05, 0, 0, Math.PI / 2);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.54, 4), accent);
      tip.rotation.x = Math.PI / 2;
      tip.position.set(0, 0, 0.88);
      g.add(tip);
      addBox(g, 0.38, 0.06, 0.32, steel, 0, 0, 0.64);
      break;
    }

    // =========================================================================
    // D. DEFENSIVE MODULES (10)
    // =========================================================================
    case 'light_alloy_plating': {
      addBox(g, 1.05, 0.42, 0.16, steel, 0, 0, 0);
      addBox(g, 0.48, 0.34, 0.18, secondary, -0.26, 0, 0.04);
      addBox(g, 0.48, 0.34, 0.18, secondary, 0.26, 0, 0.04);
      break;
    }
    case 'composite_armour': {
      addBox(g, 1.24, 0.54, 0.24, primary, 0, 0, 0);
      addBox(g, 1.06, 0.42, 0.14, accent, 0, 0, 0.14, -0.14);
      break;
    }
    case 'ablative_panels': {
      for (const x of [-0.38, 0, 0.38]) {
        addBox(g, 0.34, 0.48, 0.18, secondary, x, 0, 0.06, -0.08);
        addBox(g, 0.3, 0.1, 0.2, accent, x, 0.18, 0.08);
      }
      break;
    }
    case 'energy_dome_shield': {
      addCyl(g, 0.32, 0.38, 0.24, dark, 0, 0, 0);
      const emitter = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), glow);
      emitter.position.set(0, 0.2, 0.08);
      g.add(emitter);
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.04, 8, 20), glow);
      halo.position.set(0, 0.2, 0.08);
      g.add(halo);
      break;
    }
    case 'directional_shield': {
      addBox(g, 1.38, 0.68, 0.14, dark, 0, 0.04, 0.06);
      const pane = new THREE.Mesh(
        new THREE.BoxGeometry(1.42, 0.72, 0.08),
        new THREE.MeshPhysicalMaterial({
          color: '#38bdf8',
          emissive: '#38bdf8',
          emissiveIntensity: 0.75,
          metalness: 0.1,
          roughness: 0.06,
          clearcoat: 1.0,
          clearcoatRoughness: 0.04,
          transparent: true,
          opacity: 0.48,
          envMapIntensity: 2.2
        })
      );
      pane.position.set(0, 0.04, 0.2);
      g.add(pane);
      break;
    }
    case 'reactive_barrier': {
      addBox(g, 0.96, 0.48, 0.22, secondary, 0, 0, 0);
      for (const x of [-0.3, 0, 0.3]) {
        addBox(g, 0.18, 0.34, 0.1, glow, x, 0, 0.14);
      }
      break;
    }
    case 'phase_veil': {
      addCyl(g, 0.26, 0.3, 0.34, dark, 0, 0, 0);
      for (let i = 0; i < 2; i++) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.04, 8, 22), glow);
        ring.rotation.set(i === 0 ? 0.5 : -0.5, i === 0 ? 0.4 : -0.4, 0);
        g.add(ring);
        ctx.radars.push(ring);
      }
      break;
    }
    case 'kinetic_dampeners': {
      addBox(g, 1.12, 0.34, 0.26, dark, 0, 0, 0);
      for (const x of [-0.38, 0.38]) {
        addCyl(g, 0.14, 0.14, 0.52, steel, x, 0, 0.12, 0, 0, Math.PI / 2);
        addCyl(g, 0.18, 0.18, 0.16, accent, x, 0, 0.12, 0, 0, Math.PI / 2);
      }
      break;
    }
    case 'heat_sink_armour': {
      addBox(g, 1.16, 0.44, 0.2, primary, 0, 0, 0);
      for (let i = -3; i <= 3; i++) {
        addBox(g, 0.06, 0.52, 0.22, accent, i * 0.16, 0, 0.12);
      }
      break;
    }
    case 'auto_patch_lattice': {
      addBox(g, 1.1, 0.48, 0.18, secondary, 0, 0, 0);
      addBox(g, 0.92, 0.1, 0.08, glow, 0, 0.12, 0.12);
      addBox(g, 0.92, 0.1, 0.08, glow, 0, -0.12, 0.12);
      break;
    }

    // =========================================================================
    // E. SENSORS & TARGETING (8)
    // =========================================================================
    case 'radar_dome': {
      addCyl(g, 0.14, 0.2, 0.28, dark, 0, 0.1, 0);
      const dish = new THREE.Group();
      dish.position.set(0, 0.32, 0);
      addBox(dish, 0.68, 0.16, 0.14, steel, 0, 0.04, 0);
      addCyl(dish, 0.08, 0.08, 0.2, glow, 0.28, 0.14, 0);
      g.add(dish);
      ctx.radars.push(dish);
      break;
    }
    case 'thermal_scanner': {
      addBox(g, 0.48, 0.3, 0.34, primary, 0, 0.22, 0);
      addCyl(g, 0.11, 0.11, 0.14, glow, -0.12, 0.22, 0.2, Math.PI / 2);
      addCyl(g, 0.11, 0.11, 0.14, glow, 0.12, 0.22, 0.2, Math.PI / 2);
      break;
    }
    case 'motion_lidar': {
      addCyl(g, 0.12, 0.16, 0.22, dark, 0, 0.08, 0);
      const drum = addCyl(g, 0.26, 0.26, 0.22, steel, 0, 0.28, 0, 0, 0, 0, 12);
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.04, 8, 20), glow);
      band.rotation.x = Math.PI / 2;
      drum.add(band);
      ctx.radars.push(drum);
      break;
    }
    case 'predictive_tracker': {
      addCyl(g, 0.14, 0.2, 0.26, dark, 0, 0.1, 0);
      const head = new THREE.Group();
      head.position.set(0, 0.32, 0.05);
      addBox(head, 0.42, 0.28, 0.46, secondary, 0, 0, 0);
      addCyl(head, 0.13, 0.13, 0.16, glow, 0, 0, 0.28, Math.PI / 2);
      g.add(head);
      ctx.radars.push(head);
      break;
    }
    case 'panoramic_optic': {
      addCyl(g, 0.28, 0.28, 0.24, dark, 0, 0.24, 0);
      for (const a of [0, 2.09, -2.09]) {
        addCyl(g, 0.09, 0.09, 0.16, glow, Math.sin(a) * 0.26, 0.24, Math.cos(a) * 0.26, Math.PI / 2, a, 0);
      }
      break;
    }
    case 'hazard_scanner': {
      addCyl(g, 0.08, 0.12, 0.56, steel, 0, 0.28, 0);
      const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), glow);
      beacon.position.set(0, 0.58, 0);
      g.add(beacon);
      ctx.radars.push(beacon);
      break;
    }
    case 'acoustic_sonar': {
      addCyl(g, 0.36, 0.12, 0.26, steel, 0, 0.28, 0.04, 0.9, 0, 0, 14);
      addCyl(g, 0.08, 0.08, 0.28, glow, 0, 0.34, 0.18, 0.9);
      break;
    }
    case 'signal_analysis_suite': {
      addBox(g, 0.44, 0.28, 0.44, primary, 0, 0.2, 0);
      addCyl(g, 0.03, 0.04, 0.72, steel, -0.18, 0.56, -0.12);
      addCyl(g, 0.03, 0.04, 0.58, steel, 0.18, 0.49, -0.12);
      addBox(g, 0.32, 0.08, 0.1, glow, 0, 0.22, 0.24);
      break;
    }

    // =========================================================================
    // F. SUPPORT & UTILITY (8)
    // =========================================================================
    case 'repair_drone': {
      addBox(g, 0.62, 0.38, 0.42, secondary, 0, 0, 0);
      addCyl(g, 0.18, 0.22, 0.16, accent, 0, 0.26, 0);
      addBox(g, 0.44, 0.06, 0.12, glow, 0, 0.36, 0);
      break;
    }
    case 'micro_generator': {
      addBox(g, 0.68, 0.44, 0.44, primary, 0, 0, 0);
      addCyl(g, 0.18, 0.18, 0.56, glow, 0, 0.02, -0.1, 0, 0, Math.PI / 2);
      addCyl(g, 0.22, 0.22, 0.1, steel, -0.22, 0.02, -0.1, 0, 0, Math.PI / 2);
      addCyl(g, 0.22, 0.22, 0.1, steel, 0.22, 0.02, -0.1, 0, 0, Math.PI / 2);
      break;
    }
    case 'coolant_loop': {
      addBox(g, 0.68, 0.48, 0.3, dark, 0, 0, 0);
      for (const x of [-0.2, 0, 0.2]) {
        addCyl(g, 0.07, 0.07, 0.52, glow, x, 0, -0.14);
      }
      addBox(g, 0.74, 0.08, 0.36, steel, 0, 0.26, 0);
      addBox(g, 0.74, 0.08, 0.36, steel, 0, -0.26, 0);
      break;
    }
    case 'shield_capacitor': {
      addBox(g, 0.66, 0.42, 0.38, secondary, 0, 0, 0);
      addCyl(g, 0.15, 0.15, 0.48, glow, -0.18, 0, -0.14);
      addCyl(g, 0.15, 0.15, 0.48, glow, 0.18, 0, -0.14);
      break;
    }
    case 'decoy_beacon': {
      addBox(g, 0.52, 0.32, 0.36, dark, 0, 0, 0);
      addCyl(g, 0.1, 0.18, 0.46, accent, 0, 0.34, 0);
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), glow);
      tip.position.set(0, 0.62, 0);
      g.add(tip);
      break;
    }
    case 'tether_anchor': {
      addBox(g, 0.72, 0.28, 0.38, primary, 0, 0, 0);
      addCyl(g, 0.12, 0.12, 0.62, steel, 0.32, -0.18, -0.1, 0.35);
      addCyl(g, 0.12, 0.12, 0.62, steel, -0.32, -0.18, -0.1, 0.35);
      break;
    }
    case 'salvage_collector': {
      addBox(g, 0.66, 0.44, 0.42, accent, 0, 0, 0);
      const scoop = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.06, 8, 16), steel);
      scoop.position.set(0, 0, -0.26);
      g.add(scoop);
      break;
    }
    case 'sensor_relay_drone': {
      addBox(g, 0.58, 0.3, 0.38, primary, 0, 0, 0);
      const dish = addCyl(g, 0.26, 0.08, 0.16, glow, 0, 0.28, 0);
      ctx.radars.push(dish);
      break;
    }

    // =========================================================================
    // G. SPECIAL ABILITIES (8)
    // =========================================================================
    case 'dash_burst': {
      addBox(g, 0.62, 0.28, 0.42, dark, 0, 0, 0);
      addCyl(g, 0.14, 0.2, 0.44, steel, -0.24, 0, -0.24, Math.PI / 2);
      addCyl(g, 0.14, 0.2, 0.44, steel, 0.24, 0, -0.24, Math.PI / 2);
      addCyl(g, 0.1, 0.1, 0.14, glow, -0.24, 0, -0.46, Math.PI / 2);
      addCyl(g, 0.1, 0.1, 0.14, glow, 0.24, 0, -0.46, Math.PI / 2);
      break;
    }
    case 'blink_step': {
      const oct = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), glow);
      g.add(oct);
      const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.04, 8, 20), steel);
      r1.rotation.x = Math.PI / 2;
      g.add(r1);
      ctx.radars.push(oct);
      break;
    }
    case 'gravity_pulse': {
      addCyl(g, 0.36, 0.4, 0.24, dark, 0, 0, 0);
      const sph = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), glow);
      sph.position.set(0, 0.22, 0);
      g.add(sph);
      break;
    }
    case 'disruption_pulse': {
      addCyl(g, 0.22, 0.28, 0.56, steel, 0, 0.18, 0);
      for (const y of [0.08, 0.26, 0.44]) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.04, 8, 16), glow);
        ring.rotation.x = Math.PI / 2;
        ring.position.set(0, y, 0);
        g.add(ring);
      }
      break;
    }
    case 'stealth_veil': {
      addBox(g, 0.48, 0.32, 0.42, dark, 0, 0.04, 0);
      const prism = new THREE.Mesh(new THREE.TetrahedronGeometry(0.28, 0), glow);
      prism.position.set(0, 0.28, 0);
      g.add(prism);
      ctx.radars.push(prism);
      break;
    }
    case 'overdrive': {
      addBox(g, 0.58, 0.36, 0.44, accent, 0, 0, 0);
      addCyl(g, 0.18, 0.18, 0.32, glow, 0, 0.22, 0);
      addBox(g, 0.68, 0.08, 0.12, steel, 0, 0.22, 0);
      break;
    }
    case 'stabilizer_field': {
      addCyl(g, 0.42, 0.42, 0.18, secondary, 0, 0, 0, 0, 0, 0, 6);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.05, 8, 18), glow);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(0, 0.18, 0);
      g.add(ring);
      break;
    }
    case 'emergency_repair_burst': {
      addBox(g, 0.52, 0.36, 0.42, secondary, 0, 0, 0);
      addBox(g, 0.32, 0.1, 0.1, glow, 0, 0.24, 0);
      addBox(g, 0.1, 0.1, 0.32, glow, 0, 0.24, 0);
      break;
    }

    // =========================================================================
    // =========================================================================
    // H. PILOT ENHANCEMENT MODULES (10) — Distinct mechanical modules
    // =========================================================================
    case 'speed_module': {
      addBox(g, 0.56, 0.2, 0.44, dark, 0, 0, 0);
      addCyl(g, 0.14, 0.18, 0.46, steel, -0.18, 0.14, -0.06, Math.PI / 2);
      addCyl(g, 0.14, 0.18, 0.46, steel, 0.18, 0.14, -0.06, Math.PI / 2);
      addBox(g, 0.1, 0.22, 0.38, glow, -0.18, 0.2, -0.06);
      addBox(g, 0.1, 0.22, 0.38, glow, 0.18, 0.2, -0.06);
      break;
    }
    case 'defense_module': {
      addCyl(g, 0.36, 0.4, 0.2, primary, 0, 0.08, 0, 0, 0, 0, 6);
      addCyl(g, 0.26, 0.3, 0.24, steel, 0, 0.14, 0, 0, 0, 0, 6);
      addBox(g, 0.14, 0.12, 0.68, glow, 0, 0.24, 0);
      addBox(g, 0.68, 0.12, 0.14, glow, 0, 0.24, 0);
      break;
    }
    case 'aim_assist_module': {
      addBox(g, 0.42, 0.18, 0.42, dark, 0, 0, 0);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.04, 8, 20), steel);
      ring.position.set(0, 0.24, 0);
      g.add(ring);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), glow);
      eye.position.set(0, 0.24, 0);
      g.add(eye);
      ctx.radars.push(ring);
      break;
    }
    case 'weapon_stabilizer_module': {
      addBox(g, 0.56, 0.18, 0.38, primary, 0, 0, 0);
      addCyl(g, 0.07, 0.07, 0.54, steel, -0.18, 0.14, 0, 0, 0, Math.PI / 2);
      addCyl(g, 0.07, 0.07, 0.54, steel, 0.18, 0.14, 0, 0, 0, Math.PI / 2);
      addCyl(g, 0.12, 0.12, 0.14, glow, 0, 0.14, 0, 0, 0, Math.PI / 2);
      break;
    }
    case 'reactor_efficiency_module': {
      addBox(g, 0.5, 0.16, 0.5, dark, 0, 0, 0);
      const coil = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.07, 10, 22), glow);
      coil.rotation.x = Math.PI / 2;
      coil.position.set(0, 0.2, 0);
      g.add(coil);
      addCyl(g, 0.11, 0.11, 0.32, steel, 0, 0.2, 0);
      ctx.radars.push(coil);
      break;
    }
    case 'cooling_module': {
      addBox(g, 0.54, 0.16, 0.44, dark, 0, 0, 0);
      for (let i = -2; i <= 2; i++) {
        addBox(g, 0.05, 0.28, 0.38, steel, i * 0.11, 0.16, 0);
      }
      addCyl(g, 0.06, 0.06, 0.58, glow, 0, 0.22, 0, 0, 0, Math.PI / 2);
      break;
    }
    case 'mobility_handling_module': {
      addBox(g, 0.46, 0.14, 0.46, dark, 0, 0, 0);
      const gyro = new THREE.Group();
      gyro.position.set(0, 0.22, 0);
      const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.035, 8, 20), steel);
      const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.035, 8, 20), glow);
      r2.rotation.y = Math.PI / 2;
      gyro.add(r1, r2);
      g.add(gyro);
      ctx.radars.push(gyro);
      break;
    }
    case 'sensor_range_module': {
      addBox(g, 0.48, 0.16, 0.4, dark, 0, 0, 0);
      for (const sx of [-0.18, 0, 0.18]) {
        addCyl(g, 0.1, 0.04, 0.26, steel, sx, 0.22, 0.02, 0.55);
      }
      addCyl(g, 0.05, 0.05, 0.44, glow, 0, 0.3, -0.14);
      break;
    }
    case 'repair_efficiency_module': {
      addBox(g, 0.5, 0.18, 0.42, secondary, 0, 0, 0);
      addCyl(g, 0.12, 0.12, 0.36, glow, -0.14, 0.14, 0, 0, 0, Math.PI / 2);
      addCyl(g, 0.12, 0.12, 0.36, glow, 0.14, 0.14, 0, 0, 0, Math.PI / 2);
      addBox(g, 0.32, 0.06, 0.08, steel, 0, 0.28, 0);
      addBox(g, 0.08, 0.06, 0.32, steel, 0, 0.28, 0);
      break;
    }
    case 'ability_recharge_module': {
      addBox(g, 0.52, 0.16, 0.46, dark, 0, 0, 0);
      const oct = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), glow);
      oct.position.set(0, 0.24, 0);
      g.add(oct);
      for (const sx of [-0.2, 0.2]) {
        addCyl(g, 0.07, 0.09, 0.32, steel, sx, 0.18, 0);
      }
      ctx.radars.push(oct);
      break;
    }
    default: {
      addBox(g, 0.48, 0.32, 0.48, primary, 0, 0.1, 0);
      addCyl(g, 0.14, 0.14, 0.38, glow, 0, 0.2, 0);
      break;
    }
  }

  return g;
}

export function buildRobotRig(design: RobotDesign, teamTint?: string): RobotRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const primary = armorMat(design.primaryColor || '#384658', 0.78, 0.42, 0.35);
  const secondary = armorMat(design.secondaryColor || '#60748a', 0.74, 0.44, 0.32);
  const accentColor = teamTint ?? design.accentColor ?? '#e69d1e';
  const accent = armorMat(accentColor, 0.72, 0.34, 0.42);
  const dark = darkMat('#242b35');
  const steel = steelMat('#b2becb', 0.94, 0.24);
  const brass = brassMat('#c8a258');
  const chrome = chromeMat();
  const rubber = rubberMat('#191c20');
  const glass = glassMat(accentColor);
  const glow = glowMat(accentColor, 1.9);

  const ctx: BuildCtx = {
    primary,
    secondary,
    accent,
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
  const chassisMesh = buildComponentMesh(chassisDef.id, ctx);
  bodyGroup.add(chassisMesh);
  // Structural waist/pelvis collar so chassis always seats flush onto movement rigs
  addCyl(bodyGroup, 0.48, 0.42, 0.28, dark, 0, -0.22, 0, 0, 0, 0, 12);

  let movementKind = 'bipedal_legs';
  let baseGroundOffset = 1.48;
  let hoverAmplitude = 0.03;
  let hasDomeShield = false;
  let hasDirectionalShield = false;
  const weaponMounts: RobotRig['weaponMounts'] = [];

  for (const part of design.parts) {
    if (part.slotRole === 'chassis') continue;
    const def = getComponent(part.componentId);
    const mount = chassisDef.mountPoints?.find((m) => m.id === part.mountId);
    const basePos = mount?.position ?? [0, 0.2, 0];

    const slotGroup = new THREE.Group();
    slotGroup.position.set(
      basePos[0] + (part.offset?.[0] ?? 0),
      basePos[1] + (part.offset?.[1] ?? 0),
      basePos[2] + (part.offset?.[2] ?? 0)
    );
    slotGroup.rotation.set(part.rotation?.[0] ?? 0, part.rotation?.[1] ?? 0, part.rotation?.[2] ?? 0);

    if (def.category === 'movement') {
      movementKind = def.id;
      const mm = buildComponentMesh(def.id, ctx);
      slotGroup.add(mm);
      bodyGroup.add(slotGroup);

      if (def.id === 'bipedal_legs' || def.id === 'jump_jets' || def.id === 'magnetic_walkers') baseGroundOffset = 1.66;
      else if (def.id === 'quadruped_legs') baseGroundOffset = 1.15;
      else if (def.id === 'racing_wheels' || def.id === 'omni_wheels') baseGroundOffset = 0.96;
      else if (def.id === 'tank_treads' || def.id === 'amphibious_propulsors') baseGroundOffset = 0.88;
      else if (def.id === 'hover_skirt') { baseGroundOffset = 1.16; hoverAmplitude = 0.12; }
      else if (def.id === 'anti_gravity_lift' || def.id === 'mechanical_wings' || def.id === 'vectored_thrusters') {
        baseGroundOffset = 1.68;
        hoverAmplitude = 0.18;
      }
      continue;
    }

    if (def.category === 'enhancement') {
      const pm = buildComponentMesh(def.id, ctx);
      pm.scale.setScalar(0.8);
      slotGroup.add(pm);
      bodyGroup.add(slotGroup);
      continue;
    }

    if (def.id === 'energy_dome_shield' || def.id === 'reactive_barrier') hasDomeShield = true;
    if (def.id === 'directional_shield') hasDirectionalShield = true;

    const pm = buildComponentMesh(def.id, ctx);
    if (part.slotRole === 'secondary') {
      pm.scale.x = part.mirror ? -1 : 1;
    }
    slotGroup.add(pm);
    bodyGroup.add(slotGroup);

    if (def.category === 'weapon') {
      weaponMounts.push({
        part,
        group: slotGroup,
        recoil: 0,
        muzzle: new THREE.Vector3(basePos[0], basePos[1], basePos[2] + 1.25)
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

  // Optional energy dome visual (toggled during combat or preview)
  let shieldDome: THREE.Mesh | null = null;
  if (hasDomeShield) {
    shieldDome = new THREE.Mesh(
      new THREE.IcosahedronGeometry(2.35, 2),
      new THREE.MeshBasicMaterial({
        color: '#38bdf8',
        transparent: true,
        opacity: 0.0,
        wireframe: true,
        depthWrite: false
      })
    );
    shieldDome.position.set(0, 0.2, 0);
    bodyGroup.add(shieldDome);
  }

  let directionalShield: THREE.Mesh | null = null;
  if (hasDirectionalShield) {
    directionalShield = new THREE.Mesh(
      new THREE.CylinderGeometry(2.15, 2.15, 2.0, 16, 1, true, -0.7, 1.4),
      new THREE.MeshBasicMaterial({
        color: '#48c8ff',
        transparent: true,
        opacity: 0.0,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    directionalShield.position.set(0, 0.2, 0);
    bodyGroup.add(directionalShield);
  }

  bodyGroup.position.y = baseGroundOffset;

  return {
    root,
    bodyGroup,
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
    equipAnims: new Map(),
    movementKind,
    baseGroundOffset,
    hoverAmplitude,
    chassisMaterials: [primary, secondary, accent]
  };
}

export function animateRobotRig(rig: RobotRig, time: number, speed = 0, airborne = false, shieldAlpha = 0) {
  // Subtle idle breathing / hover bob
  const moveFactor = Math.min(1, speed / 12);
  const bob = Math.sin(time * (airborne ? 2.4 : 1.9)) * rig.hoverAmplitude + (airborne ? 0.25 : 0);
  rig.bodyGroup.position.y = rig.baseGroundOffset + bob;

  // Pitch slightly forward while moving
  rig.bodyGroup.rotation.x = THREE.MathUtils.lerp(rig.bodyGroup.rotation.x, moveFactor * 0.09, 0.12);

  // Leg articulation
  for (const leg of rig.legPivots) {
    if (rig.movementKind === 'quadruped_legs') {
      const phase = time * (4.2 + moveFactor * 7) + leg.index * (Math.PI * 0.5);
      const swing = Math.sin(phase) * (0.04 + moveFactor * 0.36);
      leg.hip.rotation.x = swing;
      if (leg.knee) leg.knee.rotation.x = -Math.abs(Math.cos(phase)) * (0.04 + moveFactor * 0.28);
    } else {
      const phase = time * (3.2 + moveFactor * 8) + (leg.side > 0 ? 0 : Math.PI);
      const swing = Math.sin(phase) * (0.03 + moveFactor * 0.42);
      leg.hip.rotation.x = airborne ? 0.35 : swing;
      if (leg.knee) leg.knee.rotation.x = airborne ? 0.5 : Math.max(0, -Math.cos(phase) * moveFactor * 0.48);
    }
  }

  // Wheels spin
  for (const w of rig.wheels) {
    w.rotation.x += (0.01 + moveFactor * 0.28);
  }

  // Treads scroll
  for (const tm of rig.treadMeshes) {
    const mat = tm.material as THREE.MeshStandardMaterial;
    if (mat.map) mat.map.offset.y -= 0.002 + moveFactor * 0.04;
  }

  // Wings bank & spread
  rig.wings.forEach((wing, i) => {
    const side = i === 0 ? -1 : 1;
    wing.rotation.z = side * (0.04 + Math.sin(time * 2.2) * 0.05 + (airborne ? 0.14 : 0));
  });

  // Rotating radars / cores / discs
  for (const r of rig.radars) {
    r.rotation.y += 0.025;
  }

  // Thruster flames pulse
  for (const fl of rig.thrusterFlames) {
    const sc = 0.85 + Math.sin(time * 24 + fl.id) * 0.18 + moveFactor * 0.45;
    if (fl.geometry instanceof THREE.ConeGeometry) {
      fl.scale.set(1, sc, 1);
    } else {
      fl.scale.set(sc * 0.95, sc * 0.95, 1);
    }
  }

  // Weapon recoil recovery
  for (const wm of rig.weaponMounts) {
    if (wm.recoil > 0.001) {
      wm.recoil *= 0.82;
      wm.group.children.forEach((c) => {
        c.position.z = -wm.recoil * 0.34;
      });
    }
  }

  // Shields
  if (rig.shieldDome) {
    const m = rig.shieldDome.material as THREE.MeshBasicMaterial;
    m.opacity = THREE.MathUtils.lerp(m.opacity, shieldAlpha * 0.38, 0.2);
    rig.shieldDome.rotation.y += 0.012;
  }
  if (rig.directionalShield) {
    const m = rig.directionalShield.material as THREE.MeshBasicMaterial;
    m.opacity = THREE.MathUtils.lerp(m.opacity, shieldAlpha * 0.42, 0.2);
  }
}

export function disposeObject(obj: THREE.Object3D) {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.geometry.dispose();
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      mats.forEach((m) => m.dispose());
    }
  });
}
