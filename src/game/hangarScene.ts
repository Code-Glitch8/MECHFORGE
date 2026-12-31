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

export interface ArenaHandles {
  group: THREE.Group;
  hazardMeshes: { mesh: THREE.Mesh; border: THREE.Mesh; crusher?: THREE.Mesh; id: string; kind: string }[];
  rotors: { mesh: THREE.Mesh; id: string; rotSpeed: number }[];
  animatedProps: THREE.Object3D[];
  envParticles?: THREE.Points;
  envParticleVel?: Float32Array;
  surfaceType: ArenaDef['surfaceType'];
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

  const animatedProps: THREE.Object3D[] = [];
  const rotors: ArenaHandles['rotors'] = [];

  for (const obs of arena.obstacles) {
    if (obs.kind === 'rotor') {
      // Dynamic rotating reactor barrier stays active in Three.js regardless of GLB load
      const rm = new THREE.Mesh(
        new THREE.BoxGeometry(obs.width, obs.height, obs.depth),
        new THREE.MeshPhysicalMaterial({
          color: '#f29f2e',
          map: armorPBR.map,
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
  group.add(fallbackStatic);

  // Load the REAL Blender-authored arena GLB (with full PBR textures & massive inaccessible surrounding world!)
  loadGLB(`models/arenas/${arena.id}.glb`).then((gltf) => {
    if (!gltf) return;
    const arenaWorld = gltf.scene.clone(true);
    arenaWorld.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        const nm = obj.name || '';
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

  // Dynamic telegraphed gameplay hazards (lava, cryo, electric, steam, water, current, wind, conveyor, crusher)
  const hazardMeshes: ArenaHandles['hazardMeshes'] = [];
  for (const hz of arena.hazards) {
    const hzColor =
      hz.kind === 'lava' ? '#ff551e'
      : hz.kind === 'cryo' ? '#58e4ff'
      : hz.kind === 'electric' || hz.kind === 'surge' ? '#38e8ff'
      : hz.kind === 'water' || hz.kind === 'current' ? '#24c4d8'
      : hz.kind === 'steam' ? '#eaf8ff'
      : hz.kind === 'conveyor' ? '#f5a623'
      : hz.kind === 'crusher' ? '#e85252'
      : hz.kind === 'collapsing' ? '#f5b024'
      : '#e2f0ff';

    const geo =
      hz.kind === 'conveyor'
        ? new THREE.BoxGeometry(hz.width ?? 4.2, 0.14, hz.depth ?? 20)
        : new THREE.CylinderGeometry(hz.radius, hz.radius, 0.09, 40);

    const hzMat =
      hz.kind === 'water' || hz.kind === 'current'
        ? new THREE.MeshPhysicalMaterial({
            color: hzColor, metalness: 0.12, roughness: 0.08, clearcoat: 1.0,
            transparent: true, opacity: 0.56, envMapIntensity: 1.5
          })
        : hz.kind === 'lava'
        ? new THREE.MeshPhysicalMaterial({
            color: '#ff4212', emissive: '#ff661a', emissiveIntensity: 1.15,
            roughness: 0.35, transparent: true, opacity: 0.68
          })
        : hz.kind === 'conveyor'
        ? new THREE.MeshStandardMaterial({
            map: hazardTex, color: '#e6c48a', metalness: 0.4, roughness: 0.5,
            transparent: true, opacity: 0.92
          })
        : new THREE.MeshBasicMaterial({
            color: hzColor, transparent: true, opacity: 0.28
          });

    const mesh = new THREE.Mesh(geo, hzMat);
    mesh.position.set(hz.x, 0.06, hz.z);
    group.add(mesh);

    const border = new THREE.Mesh(
      new THREE.RingGeometry(hz.radius - 0.24, hz.radius + 0.1, 44),
      new THREE.MeshBasicMaterial({ color: hzColor, side: THREE.DoubleSide, transparent: true, opacity: 0.78 })
    );
    border.rotation.x = -Math.PI / 2;
    border.position.set(hz.x, 0.08, hz.z);
    border.visible = hz.kind !== 'conveyor';
    group.add(border);

    let crusher: THREE.Mesh | undefined;
    if (hz.kind === 'crusher') {
      crusher = new THREE.Mesh(
        new THREE.CylinderGeometry(hz.radius * 0.85, hz.radius * 0.85, 3.2, 20),
        new THREE.MeshStandardMaterial({
          map: hazardTex, normalMap: armorPBR.normalMap, color: '#8f9aa8', metalness: 0.62, roughness: 0.38
        })
      );
      const rod = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45, 0.45, 9.0, 14),
        new THREE.MeshStandardMaterial({ color: '#e2eaf2', metalness: 0.94, roughness: 0.14 })
      );
      rod.position.y = 6.0;
      crusher.add(rod);
      crusher.position.set(hz.x, 9.5, hz.z);
      crusher.castShadow = true;
      group.add(crusher);
    }

    hazardMeshes.push({ mesh, border, crusher, id: hz.id, kind: hz.kind });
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

  return { group, hazardMeshes, rotors, animatedProps, envParticles, envParticleVel: pVel, surfaceType: arena.surfaceType };
}

export function animateArenaEnvironment(env: ArenaHandles, time: number, dt: number) {
  if (env.envParticles && env.envParticleVel) {
    const pos = env.envParticles.geometry.attributes.position as THREE.BufferAttribute;
    const arr = pos.array as Float32Array;
    const vel = env.envParticleVel;
    const wrap = 38;
    for (let i = 0; i < pos.count; i++) {
      let x = arr[i * 3] + vel[i * 3] * dt;
      let y = arr[i * 3 + 1] + vel[i * 3 + 1] * dt;
      let z = arr[i * 3 + 2] + vel[i * 3 + 2] * dt;
      if (y > 26) y = 0.2;
      if (y < 0.0) y = 25.5;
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
