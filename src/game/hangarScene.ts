import * as THREE from 'three';
import { loadGLB } from './gltfLoader';
import {
  getArenaPBRFloorSet,
  getArmorPBRSet,
  getBrushedSteelPBRSet,
  getHazardStripeTexture
} from './textures';
import type { ArenaDef } from './types';

export interface HangarHandles {
  group: THREE.Group;
  turntable: THREE.Group;
  beacons: THREE.Mesh[];
  particles: THREE.Points;
  crane: THREE.Group;
}

export function buildHangarEnvironment(): HangarHandles {
  const group = new THREE.Group();
  const armorPBR = getArmorPBRSet();
  const steelPBR = getBrushedSteelPBRSet();
  const hazardTex = getHazardStripeTexture();

  // Bright fallback shell visible immediately while Blender hangar_bay.glb loads
  const fallbackGroup = new THREE.Group();
  const floorPBR = getArenaPBRFloorSet('metal', '#48586b', '#f5a623');
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(56, 56),
    new THREE.MeshPhysicalMaterial({
      map: floorPBR.map,
      normalMap: floorPBR.normalMap,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughnessMap: floorPBR.roughnessMap,
      metalness: 0.32,
      roughness: 0.56,
      clearcoat: 0.14,
      envMapIntensity: 0.85
    })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  fallbackGroup.add(floor);

  const wallMat = new THREE.MeshStandardMaterial({
    color: '#52657c',
    map: armorPBR.map,
    normalMap: armorPBR.normalMap,
    normalScale: new THREE.Vector2(0.5, 0.5),
    roughnessMap: armorPBR.roughnessMap,
    metalness: 0.25,
    roughness: 0.58
  });
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(44, 18, 1.5), wallMat);
  backWall.position.set(0, 9, -15);
  backWall.receiveShadow = true;
  fallbackGroup.add(backWall);
  group.add(fallbackGroup);

  // Load real Blender-authored aerospace hangar GLB and swap out fallback cleanly!
  loadGLB('models/hangar/hangar_bay.glb').then((gltf) => {
    if (!gltf) return;
    const bay = gltf.scene.clone(true);
    bay.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.receiveShadow = true;
        obj.castShadow = obj.name.includes('Arch') || obj.name.includes('Cargo') || obj.name.includes('Gen');
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => {
          if (m instanceof THREE.MeshStandardMaterial) {
            m.envMapIntensity = 0.85;
          }
        });
      }
    });
    group.add(bay);
    fallbackGroup.visible = false;
  });

  // Animated satin-brushed turntable platform (always smooth, zero harsh streaking!)
  const turntable = new THREE.Group();
  const baseRing = new THREE.Mesh(
    new THREE.CylinderGeometry(4.15, 4.65, 0.34, 64),
    new THREE.MeshPhysicalMaterial({
      color: '#4a5b70',
      map: armorPBR.map,
      normalMap: armorPBR.normalMap,
      normalScale: new THREE.Vector2(0.4, 0.4),
      roughnessMap: armorPBR.roughnessMap,
      metalness: 0.35,
      roughness: 0.48,
      clearcoat: 0.16,
      envMapIntensity: 0.9
    })
  );
  baseRing.position.y = 0.17;
  baseRing.receiveShadow = true;
  baseRing.castShadow = true;
  turntable.add(baseRing);

  const trim = new THREE.Mesh(
    new THREE.TorusGeometry(4.18, 0.055, 12, 64),
    new THREE.MeshPhysicalMaterial({ color: '#d8e3f0', metalness: 0.86, roughness: 0.24, envMapIntensity: 1.25 })
  );
  trim.rotation.x = Math.PI / 2;
  trim.position.y = 0.34;
  turntable.add(trim);

  const hazardBand = new THREE.Mesh(
    new THREE.CylinderGeometry(4.22, 4.28, 0.14, 64, 1, true),
    new THREE.MeshStandardMaterial({ map: hazardTex, roughness: 0.56, metalness: 0.18 })
  );
  hazardBand.position.y = 0.25;
  turntable.add(hazardBand);

  const innerDeck = new THREE.Mesh(
    new THREE.CylinderGeometry(3.5, 3.6, 0.08, 48),
    new THREE.MeshPhysicalMaterial({
      color: '#5c6f85',
      map: steelPBR.map,
      normalMap: steelPBR.normalMap,
      normalScale: new THREE.Vector2(0.25, 0.25),
      roughnessMap: steelPBR.roughnessMap,
      metalness: 0.48,
      roughness: 0.46,
      envMapIntensity: 0.9
    })
  );
  innerDeck.position.y = 0.36;
  innerDeck.receiveShadow = true;
  turntable.add(innerDeck);

  const glowRing = new THREE.Mesh(
    new THREE.RingGeometry(3.52, 3.64, 64),
    new THREE.MeshBasicMaterial({ color: '#f5a623', side: THREE.DoubleSide })
  );
  glowRing.rotation.x = -Math.PI / 2;
  glowRing.position.y = 0.41;
  turntable.add(glowRing);

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const tick = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.05, 0.86),
      new THREE.MeshBasicMaterial({ color: '#38d8ff' })
    );
    tick.position.set(Math.sin(a) * 3.08, 0.4, Math.cos(a) * 3.08);
    tick.rotation.y = a;
    turntable.add(tick);
  }
  group.add(turntable);

  // Moving overhead gantry crane
  const crane = new THREE.Group();
  const cBeam = new THREE.Mesh(
    new THREE.BoxGeometry(24, 0.52, 1.05),
    new THREE.MeshStandardMaterial({
      color: '#eb9e24',
      map: armorPBR.map,
      normalMap: armorPBR.normalMap,
      metalness: 0.32,
      roughness: 0.42
    })
  );
  cBeam.position.set(0, 10.6, -3.5);
  crane.add(cBeam);
  const trolley = new THREE.Mesh(
    new THREE.BoxGeometry(1.8, 0.85, 1.45),
    new THREE.MeshStandardMaterial({ color: '#b8c7d8', metalness: 0.78, roughness: 0.3 })
  );
  trolley.position.set(-3, 10.2, -3.5);
  crane.add(trolley);
  group.add(crane);

  // Animated hangar beacons
  const beacons: THREE.Mesh[] = [];
  for (const [bx, bz] of [[-10.2, -13.0], [10.2, -13.0], [-14.2, -3.6], [14.2, -3.6]]) {
    const b = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 12, 12),
      new THREE.MeshBasicMaterial({ color: '#ffb038' })
    );
    b.position.set(bx, 5.2, bz);
    group.add(b);
    beacons.push(b);
  }

  // Subtle sunlit dust motes
  const count = 180;
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 24;
    pos[i * 3 + 1] = 0.8 + Math.random() * 9.5;
    pos[i * 3 + 2] = (Math.random() - 0.5) * 18;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const particles = new THREE.Points(
    pGeo,
    new THREE.PointsMaterial({ color: '#e6f2ff', size: 0.055, transparent: true, opacity: 0.42 })
  );
  group.add(particles);

  return { group, turntable, beacons, particles, crane };
}

export interface ArenaHazardVisual {
  mesh: THREE.Mesh;
  border: THREE.LineSegments;
  crusher?: THREE.Mesh;
  scrapBlock?: THREE.Mesh;
  plume?: THREE.Mesh;
  ribbons?: THREE.Mesh[];
  id: string;
  kind: string;
  baseY: number;
  dirX: number;
  dirZ: number;
  width: number;
  depth: number;
}

export interface ArenaLaunchPadVisual {
  pad: THREE.Group;
  ring: THREE.Mesh;
  chevron: THREE.Mesh;
  baseY: number;
}

export interface ArenaHandles {
  group: THREE.Group;
  hazardMeshes: ArenaHazardVisual[];
  launchPads: ArenaLaunchPadVisual[];
  rotors: { mesh: THREE.Mesh; id: string; rotSpeed: number }[];
  animatedProps: THREE.Object3D[];
  envParticles?: THREE.Points;
  envParticleVel?: Float32Array;
  surfaceType: ArenaDef['surfaceType'];
  radius: number;
}

export function buildArenaEnvironment(arena: ArenaDef, scene: THREE.Scene): ArenaHandles {
  scene.background = new THREE.Color(arena.skyBottom);
  scene.fog = new THREE.FogExp2(arena.fogColor, arena.fogDensity);

  const group = new THREE.Group();
  const armorPBR = getArmorPBRSet();
  const steelPBR = getBrushedSteelPBRSet();
  const hazardTex = getHazardStripeTexture();

  // Vibrant sky dome wrapping far outside the Blender world
  const skyGeo = new THREE.SphereGeometry(240, 32, 20);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: {
      topColor: { value: new THREE.Color(arena.skyTop) },
      bottomColor: { value: new THREE.Color(arena.skyBottom) }
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 bottomColor;
      varying vec3 vWorldPos;
      void main() {
        float h = clamp(normalize(vWorldPos).y * 1.35 + 0.08, 0.0, 1.0);
        gl_FragColor = vec4(mix(bottomColor, topColor, h), 1.0);
      }
    `
  });
  group.add(new THREE.Mesh(skyGeo, skyMat));

  // Fallback geometry shown briefly while Blender arena GLB streams in
  const fallbackStatic = new THREE.Group();
  const floorTexKey =
    arena.surfaceType === 'volcanic' ? 'basalt'
    : arena.surfaceType === 'electric' || arena.surfaceType === 'scrap' || arena.surfaceType === 'sky' ? 'metal'
    : arena.surfaceType === 'hydro' ? 'water'
    : arena.surfaceType;
  const floorPBR = getArenaPBRFloorSet(floorTexKey, arena.floorColor, arena.accentColor);
  const isIce = arena.surfaceType === 'ice';
  const isVolcanic = arena.surfaceType === 'volcanic';
  const isHydro = arena.surfaceType === 'hydro';

  if (arena.hasLavaFloor && arena.pitFloorY !== undefined) {
    const lavaSea = new THREE.Mesh(
      new THREE.PlaneGeometry(arena.radius * 3.4, arena.radius * 3.4),
      new THREE.MeshBasicMaterial({ color: '#ff5218' })
    );
    lavaSea.rotation.x = -Math.PI / 2;
    lavaSea.position.y = arena.pitFloorY - 0.12;
    fallbackStatic.add(lavaSea);
  } else {
    const floor = new THREE.Mesh(
      new THREE.CylinderGeometry(arena.radius, arena.radius + 1.2, 2.2, 64),
      new THREE.MeshPhysicalMaterial({
        map: floorPBR.map,
        normalMap: floorPBR.normalMap,
        normalScale: new THREE.Vector2(isIce ? 0.45 : 0.65, isIce ? 0.45 : 0.65),
        roughnessMap: floorPBR.roughnessMap,
        metalness: isIce ? 0.14 : isVolcanic ? 0.1 : isHydro ? 0.4 : 0.35,
        roughness: isIce ? 0.2 : isVolcanic ? 0.78 : 0.48,
        clearcoat: isIce ? 0.85 : isHydro ? 0.6 : 0.15,
        envMapIntensity: 1.0
      })
    );
    floor.position.y = -1.1;
    floor.receiveShadow = true;
    fallbackStatic.add(floor);
  }

  const animatedProps: THREE.Object3D[] = [];
  const rotors: ArenaHandles['rotors'] = [];

  for (const obs of arena.obstacles) {
    if (obs.kind === 'rotor') {
      // Dynamic rotating reactor barrier stays active in Three.js regardless of GLB load
      const rm = new THREE.Mesh(
        new THREE.BoxGeometry(obs.width, obs.height, obs.depth),
        new THREE.MeshPhysicalMaterial({
          color: '#ff962e',
          emissive: new THREE.Color('#ff5514'),
          emissiveIntensity: 0.35,
          map: hazardTex,
          normalMap: armorPBR.normalMap,
          metalness: 0.45,
          roughness: 0.34,
          clearcoat: 0.25,
          envMapIntensity: 1.15
        })
      );
      const cy = obs.height / 2;
      rm.position.set(obs.x, cy, obs.z);
      rm.castShadow = true;
      rm.receiveShadow = true;
      group.add(rm);
      rotors.push({ mesh: rm, id: obs.id, rotSpeed: obs.rotSpeed ?? 0.45 });
      continue;
    }

    const mat = new THREE.MeshStandardMaterial({
      color: obs.kind === 'structure' && isIce ? '#9ad4f5' : '#64768a',
      map: steelPBR.map,
      normalMap: steelPBR.normalMap,
      metalness: isIce ? 0.15 : 0.45,
      roughness: isIce ? 0.2 : 0.48
    });
    const m = new THREE.Mesh(new THREE.BoxGeometry(obs.width, obs.height, obs.depth), mat);
    const cy = obs.kind === 'bridge' || obs.kind === 'platform' ? (obs.y ?? obs.height / 2) - obs.height / 2 : obs.height / 2;
    m.position.set(obs.x, cy, obs.z);
    if (obs.rotation) m.rotation.y = obs.rotation;
    m.castShadow = true;
    m.receiveShadow = true;
    fallbackStatic.add(m);
  }

  // Fallback walkable ramps while Blender GLB streams in
  for (const r of arena.ramps ?? []) {
    const dy = r.highY - r.lowY;
    const slopeLen = Math.hypot(r.length, dy);
    const pitch = Math.atan2(dy, r.length);
    const rm = new THREE.Mesh(
      new THREE.BoxGeometry(r.width, 0.32, slopeLen),
      new THREE.MeshStandardMaterial({ color: '#8a99ab', map: hazardTex, metalness: 0.45, roughness: 0.48 })
    );
    rm.position.set(r.x, (r.lowY + r.highY) * 0.5, r.z);
    rm.rotation.y = Math.atan2(r.dirX, r.dirZ);
    rm.rotation.x = -pitch;
    rm.receiveShadow = true;
    fallbackStatic.add(rm);
  }
  group.add(fallbackStatic);

  // Load the REAL Blender-authored arena GLB (with full PBR textures & massive inaccessible surrounding world!)
  loadGLB(`models/arenas/${arena.id}.glb`).then((gltf) => {
    if (!gltf) return;
    const arenaWorld = gltf.scene.clone(true);
    arenaWorld.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        const nm = obj.name || '';
        // Hide stale static CB_LP_0/1 props displaced when bridge launch pads were centered at z=0
        if (nm.startsWith('CB_LP_0') || nm.startsWith('CB_LP_1')) {
          obj.visible = false;
          return;
        }
        obj.receiveShadow = nm.includes('Deck') || nm.includes('Bridge') || nm.includes('Plat') || nm.includes('Floor');
        obj.castShadow = nm.includes('Pillar') || nm.includes('Wall') || nm.includes('Container') || nm.includes('IceStruct') || nm.includes('ReactorBase');
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => {
          if (m instanceof THREE.MeshStandardMaterial) {
            m.envMapIntensity = 0.95;
          }
        });
      }
      if (obj.name.startsWith('HC_Fish_')) {
        animatedProps.push(obj);
      }
    });
    group.add(arenaWorld);
    fallbackStatic.visible = false;
  });

  // Physical rectangular / lane environmental hazards (NO generic circular damage rings!)
  const hazardMeshes: ArenaHazardVisual[] = [];
  for (const hz of arena.hazards) {
    const hzW = hz.width ?? hz.radius * 2;
    const hzD = hz.depth ?? hz.radius * 2;
    const baseY = hz.y ?? (hz.kind === 'lava' ? (arena.pitFloorY ?? -2.2) + 0.12 : 0.06);
    const hzColor =
      hz.kind === 'lava' ? '#ff551e'
      : hz.kind === 'cryo' ? '#6ceeff'
      : hz.kind === 'thin_ice' ? '#a6e8ff'
      : hz.kind === 'electric' || hz.kind === 'surge' ? '#38e8ff'
      : hz.kind === 'water' || hz.kind === 'current' ? '#24c4d8'
      : hz.kind === 'steam' ? '#eaf8ff'
      : hz.kind === 'conveyor' ? '#f5a623'
      : hz.kind === 'crusher' ? '#e85252'
      : hz.kind === 'scrap_drop' ? '#ff9d2e'
      : hz.kind === 'collapsing' ? '#f5b024'
      : '#e2f0ff';

    const geo = new THREE.BoxGeometry(hzW, hz.kind === 'conveyor' ? 0.16 : 0.08, hzD);

    let hzMat: THREE.Material;
    if (hz.kind === 'water' || hz.kind === 'current') {
      hzMat = new THREE.MeshPhysicalMaterial({
        color: hzColor, metalness: 0.12, roughness: 0.08, clearcoat: 1.0,
        transparent: true, opacity: 0.42, envMapIntensity: 1.5, depthWrite: false
      });
    } else if (hz.kind === 'lava') {
      hzMat = new THREE.MeshPhysicalMaterial({
        color: '#ff4212', emissive: '#ff661a', emissiveIntensity: 1.25,
        roughness: 0.32, transparent: true, opacity: 0.55, depthWrite: false
      });
    } else if (hz.kind === 'conveyor') {
      const convTex = hazardTex.clone();
      convTex.needsUpdate = true;
      convTex.wrapS = THREE.RepeatWrapping;
      convTex.wrapT = THREE.RepeatWrapping;
      convTex.repeat.set(1, Math.max(1, hzD / 3.5));
      hzMat = new THREE.MeshStandardMaterial({
        map: convTex, color: '#e6c48a', metalness: 0.4, roughness: 0.5,
        transparent: true, opacity: 0.94
      });
    } else if (hz.kind === 'thin_ice' || hz.kind === 'collapsing') {
      hzMat = new THREE.MeshPhysicalMaterial({
        color: hzColor, metalness: 0.15, roughness: 0.22, clearcoat: 0.85,
        transparent: true, opacity: 0.48, depthWrite: false
      });
    } else if (hz.kind === 'electric' || hz.kind === 'surge') {
      hzMat = new THREE.MeshBasicMaterial({
        color: hzColor, transparent: true, opacity: 0.22, depthWrite: false
      });
    } else {
      hzMat = new THREE.MeshBasicMaterial({
        color: hzColor, transparent: true, opacity: 0.18, depthWrite: false
      });
    }

    const mesh = new THREE.Mesh(geo, hzMat);
    mesh.position.set(hz.x, baseY, hz.z);
    group.add(mesh);

    // Crisp rectangular perimeter wireframe (matches exact physical hazard hitbox!)
    const edgeGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(hzW, 0.14, hzD));
    const border = new THREE.LineSegments(
      edgeGeo,
      new THREE.LineBasicMaterial({ color: hzColor, transparent: true, opacity: 0.72 })
    );
    border.position.set(hz.x, baseY + 0.08, hz.z);
    group.add(border);

    let crusher: THREE.Mesh | undefined;
    if (hz.kind === 'crusher') {
      // Grounded 4-pillar steel gantry frame so the hydraulic press NEVER floats mid-air!
      const gantry = new THREE.Group();
      gantry.position.set(hz.x, baseY, hz.z);
      const beamMat = new THREE.MeshStandardMaterial({ color: '#4c545e', metalness: 0.65, roughness: 0.45 });
      const topH = 11.4;
      for (const px of [-hzW * 0.52, hzW * 0.52]) {
        for (const pz of [-hzD * 0.52, hzD * 0.52]) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.55, topH, 0.55), beamMat);
          post.position.set(px, topH * 0.5, pz);
          post.castShadow = true;
          gantry.add(post);
        }
      }
      const cap = new THREE.Mesh(new THREE.BoxGeometry(hzW * 1.18, 0.9, hzD * 1.18), beamMat);
      cap.position.set(0, topH + 0.35, 0);
      gantry.add(cap);
      group.add(gantry);

      crusher = new THREE.Mesh(
        new THREE.BoxGeometry(hzW * 0.92, 3.0, hzD * 0.92),
        new THREE.MeshStandardMaterial({
          map: hazardTex, normalMap: armorPBR.normalMap, color: '#8f9aa8', metalness: 0.62, roughness: 0.38
        })
      );
      for (const ox of [-hzW * 0.28, hzW * 0.28]) {
        const rod = new THREE.Mesh(
          new THREE.CylinderGeometry(0.32, 0.32, 9.6, 10),
          new THREE.MeshStandardMaterial({ color: '#e2eaf2', metalness: 0.94, roughness: 0.14 })
        );
        rod.position.set(ox, 5.2, 0);
        crusher.add(rod);
      }
      crusher.position.set(hz.x, 9.0, hz.z);
      crusher.castShadow = true;
      group.add(crusher);
    }

    let scrapBlock: THREE.Mesh | undefined;
    if (hz.kind === 'scrap_drop') {
      scrapBlock = new THREE.Mesh(
        new THREE.BoxGeometry(hzW * 0.78, 2.2, hzD * 0.78),
        new THREE.MeshStandardMaterial({
          color: '#a86b3a', map: armorPBR.map, normalMap: armorPBR.normalMap, metalness: 0.55, roughness: 0.65
        })
      );
      // Attach vertical crane drop cable so the falling scrap beam never looks randomly suspended
      const cable = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.08, 24.0, 6),
        new THREE.MeshBasicMaterial({ color: '#2b323b' })
      );
      cable.position.y = 13.0;
      scrapBlock.add(cable);
      scrapBlock.position.set(hz.x, 18.0, hz.z);
      scrapBlock.castShadow = true;
      scrapBlock.visible = false;
      group.add(scrapBlock);
    }

    let plume: THREE.Mesh | undefined;
    if (hz.kind === 'steam' || hz.kind === 'cryo') {
      plume = new THREE.Mesh(
        new THREE.BoxGeometry(hzW * 0.88, hz.kind === 'steam' ? 5.6 : 2.8, hzD * 0.88),
        new THREE.MeshBasicMaterial({
          color: hz.kind === 'steam' ? '#eef8ff' : '#80f0ff',
          transparent: true,
          opacity: 0.0,
          depthWrite: false
        })
      );
      plume.position.set(hz.x, baseY + (hz.kind === 'steam' ? 2.8 : 1.4), hz.z);
      group.add(plume);
    }

    let ribbons: THREE.Mesh[] | undefined;
    if (hz.kind === 'wind' || hz.kind === 'current') {
      ribbons = [];
      const dx = hz.dirX ?? 1;
      const dz = hz.dirZ ?? 0;
      const alongX = Math.abs(dx) >= Math.abs(dz);
      const count = 5;
      for (let i = 0; i < count; i++) {
        const rb = new THREE.Mesh(
          new THREE.BoxGeometry(alongX ? 3.2 : 0.35, 0.22, alongX ? 0.35 : 3.2),
          new THREE.MeshBasicMaterial({
            color: hz.kind === 'wind' ? '#e6f7ff' : '#42f2df',
            transparent: true,
            opacity: 0.65,
            depthWrite: false
          })
        );
        const laneOff = ((i / (count - 1)) - 0.5) * (alongX ? hzD * 0.72 : hzW * 0.72);
        rb.position.set(
          hz.x + (alongX ? ((i - 2) * 3.8) : laneOff),
          baseY + (hz.kind === 'wind' ? 1.8 + (i % 2) * 0.9 : 0.25),
          hz.z + (alongX ? laneOff : ((i - 2) * 3.8))
        );
        group.add(rb);
        ribbons.push(rb);
      }
    }

    hazardMeshes.push({
      mesh,
      border,
      crusher,
      scrapBlock,
      plume,
      ribbons,
      id: hz.id,
      kind: hz.kind,
      baseY,
      dirX: hz.dirX ?? 0,
      dirZ: hz.dirZ ?? 0,
      width: hzW,
      depth: hzD
    });
  }

  // Animated Mechanical Launch Pads (pulsing energy ring + rising chevrons!)
  const launchPads: ArenaLaunchPadVisual[] = [];
  for (const lp of arena.launchPads ?? []) {
    const pad = new THREE.Group();
    pad.position.set(lp.x, lp.y + 0.04, lp.z);

    const frame = new THREE.Mesh(
      new THREE.CylinderGeometry(lp.radius, lp.radius + 0.25, 0.22, 16),
      new THREE.MeshStandardMaterial({ color: '#455466', metalness: 0.72, roughness: 0.32 })
    );
    pad.add(frame);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(lp.radius * 0.76, 0.14, 10, 24),
      new THREE.MeshBasicMaterial({ color: '#38f0ff' })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.14;
    pad.add(ring);

    const chevron = new THREE.Mesh(
      new THREE.ConeGeometry(lp.radius * 0.45, 1.35, 4),
      new THREE.MeshBasicMaterial({ color: '#70f8ff', transparent: true, opacity: 0.65, wireframe: true })
    );
    chevron.position.y = 1.25;
    pad.add(chevron);

    group.add(pad);
    launchPads.push({ pad, ring, chevron, baseY: lp.y + 0.04 });
  }

  // Atmospheric themed particle systems (embers, snow, sparks, dust, wind wisps, underwater bubbles!)
  const pCount = arena.surfaceType === 'ice' ? 320 : arena.surfaceType === 'volcanic' ? 260 : 200;
  const pPos = new Float32Array(pCount * 3);
  const pVel = new Float32Array(pCount * 3);
  const span = arena.radius * 2.2;
  for (let i = 0; i < pCount; i++) {
    pPos[i * 3] = (Math.random() - 0.5) * span;
    pPos[i * 3 + 1] = Math.random() * 26;
    pPos[i * 3 + 2] = (Math.random() - 0.5) * span;
    if (arena.surfaceType === 'volcanic') {
      pVel[i * 3] = (Math.random() - 0.5) * 1.4;
      pVel[i * 3 + 1] = 2.2 + Math.random() * 2.6; // rising embers
      pVel[i * 3 + 2] = (Math.random() - 0.5) * 1.4;
    } else if (arena.surfaceType === 'ice') {
      pVel[i * 3] = 1.6 + Math.random() * 1.5;
      pVel[i * 3 + 1] = -(2.4 + Math.random() * 2.0); // falling snow
      pVel[i * 3 + 2] = (Math.random() - 0.5) * 1.2;
    } else if (arena.surfaceType === 'hydro') {
      pVel[i * 3] = (Math.random() - 0.5) * 0.6;
      pVel[i * 3 + 1] = 1.6 + Math.random() * 1.8; // rising bubbles
      pVel[i * 3 + 2] = (Math.random() - 0.5) * 0.6;
    } else if (arena.surfaceType === 'sky') {
      pVel[i * 3] = 5.0 + Math.random() * 3.0; // high-altitude wind wisps
      pVel[i * 3 + 1] = (Math.random() - 0.5) * 0.4;
      pVel[i * 3 + 2] = (Math.random() - 0.5) * 1.0;
    } else {
      pVel[i * 3] = (Math.random() - 0.5) * 1.8;
      pVel[i * 3 + 1] = (Math.random() - 0.5) * 0.9;
      pVel[i * 3 + 2] = (Math.random() - 0.5) * 1.8;
    }
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  const pCol =
    arena.surfaceType === 'volcanic' ? '#ff9632'
    : arena.surfaceType === 'ice' ? '#f0fbff'
    : arena.surfaceType === 'electric' ? '#68f0ff'
    : arena.surfaceType === 'hydro' ? '#aefbff'
    : arena.surfaceType === 'sky' ? '#ffffff'
    : '#f0cc8a';
  const envParticles = new THREE.Points(
    pGeo,
    new THREE.PointsMaterial({
      color: pCol,
      size: arena.surfaceType === 'ice' ? 0.36 : 0.28,
      transparent: true,
      opacity: 0.72,
      depthWrite: false
    })
  );
  group.add(envParticles);

  return { group, hazardMeshes, launchPads, rotors, animatedProps, envParticles, envParticleVel: pVel, surfaceType: arena.surfaceType, radius: arena.radius };
}

export function animateArenaEnvironment(env: ArenaHandles, time: number, dt: number) {
  if (env.envParticles && env.envParticleVel) {
    const pos = env.envParticles.geometry.attributes.position as THREE.BufferAttribute;
    const arr = pos.array as Float32Array;
    const vel = env.envParticleVel;
    const wrap = Math.max(46, env.radius * 1.15);
    for (let i = 0; i < pos.count; i++) {
      let x = arr[i * 3] + vel[i * 3] * dt;
      let y = arr[i * 3 + 1] + vel[i * 3 + 1] * dt;
      let z = arr[i * 3 + 2] + vel[i * 3 + 2] * dt;
      if (y > 28) y = 0.2;
      if (y < 0.0) y = 27.5;
      if (x > wrap) x = -wrap;
      if (x < -wrap) x = wrap;
      if (z > wrap) z = -wrap;
      if (z < -wrap) z = wrap;
      arr[i * 3] = x;
      arr[i * 3 + 1] = y;
      arr[i * 3 + 2] = z;
    }
    pos.needsUpdate = true;
  }

  // Animate launch pad pulsing chevrons
  for (let i = 0; i < env.launchPads.length; i++) {
    const lp = env.launchPads[i];
    const pulse = (time * 1.6 + i * 0.35) % 1;
    lp.chevron.position.y = 0.8 + pulse * 2.2;
    lp.chevron.rotation.y = time * 1.4;
    const cm = lp.chevron.material as THREE.MeshBasicMaterial;
    cm.opacity = (1 - pulse) * 0.78;
    const rm = lp.ring.material as THREE.MeshBasicMaterial;
    rm.color.setHex(Math.sin(time * 5 + i) > 0 ? 0x68fbff : 0x22c8e8);
  }

  // Animate conveyor belt texture scrolling & wind/current ribbons continuously
  for (const hm of env.hazardMeshes) {
    if (hm.kind === 'conveyor') {
      const mat = hm.mesh.material as THREE.MeshStandardMaterial;
      if (mat.map) mat.map.offset.y -= dt * (hm.dirZ >= 0 ? 1.8 : -1.8);
    }
    if (hm.ribbons) {
      const alongX = Math.abs(hm.dirX) >= Math.abs(hm.dirZ);
      const span = (alongX ? hm.width : hm.depth) * 0.45;
      const spd = hm.kind === 'wind' ? 14 : 9;
      for (const rb of hm.ribbons) {
        if (alongX) {
          rb.position.x += hm.dirX * spd * dt;
          const cx = hm.mesh.position.x;
          if (rb.position.x > cx + span) rb.position.x = cx - span;
          if (rb.position.x < cx - span) rb.position.x = cx + span;
        } else {
          rb.position.z += hm.dirZ * spd * dt;
          const cz = hm.mesh.position.z;
          if (rb.position.z > cz + span) rb.position.z = cz - span;
          if (rb.position.z < cz - span) rb.position.z = cz + span;
        }
      }
    }
  }

  // Gently orbit fish schools outside Hydrocore Reactor dome!
  for (let i = 0; i < env.animatedProps.length; i++) {
    const obj = env.animatedProps[i];
    if (obj.name.startsWith('HC_Fish_')) {
      const a = time * 0.14 + i * 0.02;
      obj.position.y += Math.sin(time * 2.1 + i) * 0.008;
      obj.rotation.y = Math.sin(time * 3.0 + i) * 0.12 + a * 0.002;
    }
  }
}
