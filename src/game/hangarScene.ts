import * as THREE from 'three';
import {
  getArenaPBRFloorSet,
  getArmorPBRSet,
  getBrushedSteelPBRSet,
  getCarbonPBRSet,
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
  const carbonPBR = getCarbonPBRSet();
  const hazardTex = getHazardStripeTexture();

  // Floor (damp brushed steel industrial plates reflecting overhead softboxes & robot)
  const floorPBR = getArenaPBRFloorSet('metal', '#1f2833', '#e69d1e');
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 60),
    new THREE.MeshPhysicalMaterial({
      map: floorPBR.map,
      normalMap: floorPBR.normalMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: floorPBR.roughnessMap,
      metalness: 0.72,
      roughness: 0.36,
      clearcoat: 0.28,
      clearcoatRoughness: 0.24,
      envMapIntensity: 1.45
    })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  // Turntable platform
  const turntable = new THREE.Group();
  const baseRing = new THREE.Mesh(
    new THREE.CylinderGeometry(4.2, 4.7, 0.34, 64),
    new THREE.MeshPhysicalMaterial({
      color: '#202936',
      map: armorPBR.map,
      normalMap: armorPBR.normalMap,
      roughnessMap: armorPBR.roughnessMap,
      metalnessMap: armorPBR.metalnessMap,
      metalness: 0.86,
      roughness: 0.32,
      clearcoat: 0.3,
      envMapIntensity: 1.6
    })
  );
  baseRing.position.y = 0.17;
  baseRing.receiveShadow = true;
  baseRing.castShadow = true;
  turntable.add(baseRing);

  const chromeTrim = new THREE.Mesh(
    new THREE.TorusGeometry(4.22, 0.055, 12, 64),
    new THREE.MeshPhysicalMaterial({ color: '#d8e2ee', metalness: 0.98, roughness: 0.09, envMapIntensity: 2.2 })
  );
  chromeTrim.rotation.x = Math.PI / 2;
  chromeTrim.position.y = 0.34;
  turntable.add(chromeTrim);

  const hazardBand = new THREE.Mesh(
    new THREE.CylinderGeometry(4.26, 4.32, 0.12, 64, 1, true),
    new THREE.MeshPhysicalMaterial({
      map: hazardTex,
      normalMap: carbonPBR.normalMap,
      roughness: 0.52,
      metalness: 0.25,
      envMapIntensity: 1.0
    })
  );
  hazardBand.position.y = 0.26;
  turntable.add(hazardBand);

  const deckMat = new THREE.MeshPhysicalMaterial({
    color: '#2d3948',
    map: steelPBR.map,
    normalMap: steelPBR.normalMap,
    roughnessMap: steelPBR.roughnessMap,
    metalness: 0.9,
    roughness: 0.28,
    clearcoat: 0.22,
    envMapIntensity: 1.75
  });
  const innerDeck = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 3.6, 0.08, 48), deckMat);
  innerDeck.position.y = 0.36;
  innerDeck.receiveShadow = true;
  turntable.add(innerDeck);

  // Crisp subtle glowing ring around pad
  const glowRing = new THREE.Mesh(
    new THREE.RingGeometry(3.52, 3.66, 64),
    new THREE.MeshBasicMaterial({ color: '#e69d1e', side: THREE.DoubleSide })
  );
  glowRing.rotation.x = -Math.PI / 2;
  glowRing.position.y = 0.41;
  turntable.add(glowRing);

  // 4 alignment ticks
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const tick = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.06, 0.9),
      new THREE.MeshBasicMaterial({ color: '#38bdf8' })
    );
    tick.position.set(Math.sin(a) * 3.1, 0.39, Math.cos(a) * 3.1);
    tick.rotation.y = a;
    turntable.add(tick);
  }
  group.add(turntable);

  // Back hangar bay wall & giant blast door
  const wallMat = new THREE.MeshPhysicalMaterial({
    color: '#1b232e',
    map: armorPBR.map,
    normalMap: armorPBR.normalMap,
    normalScale: new THREE.Vector2(1.0, 1.0),
    roughnessMap: armorPBR.roughnessMap,
    metalnessMap: armorPBR.metalnessMap,
    metalness: 0.72,
    roughness: 0.5,
    envMapIntensity: 1.25
  });
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(44, 18, 1.5), wallMat);
  backWall.position.set(0, 9, -15);
  backWall.receiveShadow = true;
  group.add(backWall);

  // Door frame
  const doorMat = new THREE.MeshPhysicalMaterial({
    color: '#283444',
    map: armorPBR.map,
    normalMap: armorPBR.normalMap,
    roughnessMap: armorPBR.roughnessMap,
    metalness: 0.84,
    roughness: 0.36,
    clearcoat: 0.18,
    envMapIntensity: 1.5
  });
  for (const sx of [-1, 1]) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(6.8, 12.5, 0.8), doorMat);
    panel.position.set(sx * 3.6, 6.25, -14.1);
    panel.receiveShadow = true;
    group.add(panel);
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.6, 17, 2.2), wallMat);
    pillar.position.set(sx * 10.5, 8.5, -13.5);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    group.add(pillar);
    // Side walls
    const side = new THREE.Mesh(new THREE.BoxGeometry(1.5, 18, 36), wallMat);
    side.position.set(sx * 20, 9, -1);
    group.add(side);
  }

  // Structural ribs/arches
  const steelMat = new THREE.MeshPhysicalMaterial({
    color: '#3c4a5c',
    map: steelPBR.map,
    normalMap: steelPBR.normalMap,
    roughnessMap: steelPBR.roughnessMap,
    metalness: 0.92,
    roughness: 0.28,
    envMapIntensity: 1.8
  });
  for (const z of [-10, -4, 2, 8]) {
    const beamL = new THREE.Mesh(new THREE.BoxGeometry(0.9, 13, 0.9), steelMat);
    beamL.position.set(-14, 6.5, z);
    group.add(beamL);
    const beamR = new THREE.Mesh(new THREE.BoxGeometry(0.9, 13, 0.9), steelMat);
    beamR.position.set(14, 6.5, z);
    group.add(beamR);
    const cross = new THREE.Mesh(new THREE.BoxGeometry(29, 0.85, 0.85), steelMat);
    cross.position.set(0, 12.8, z);
    group.add(cross);
  }

  // Gantry crane overhead
  const crane = new THREE.Group();
  const cBeam = new THREE.Mesh(
    new THREE.BoxGeometry(24, 0.55, 1.1),
    new THREE.MeshPhysicalMaterial({
      color: '#c9851a',
      map: armorPBR.map,
      normalMap: armorPBR.normalMap,
      roughnessMap: armorPBR.roughnessMap,
      metalness: 0.65,
      roughness: 0.38,
      clearcoat: 0.25,
      envMapIntensity: 1.35
    })
  );
  cBeam.position.set(0, 11.2, -3.5);
  crane.add(cBeam);
  const trolley = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.9, 1.5), steelMat);
  trolley.position.set(-4, 10.8, -3.5);
  crane.add(trolley);
  group.add(crane);

  // Overhead light fixture housings, luminous strips & beacons
  const beacons: THREE.Mesh[] = [];
  for (const z of [-9, -3, 3]) {
    const housing = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.28, 0.72), wallMat);
    housing.position.set(0, 12.42, z);
    group.add(housing);
    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(8, 0.14, 0.4),
      new THREE.MeshBasicMaterial({ color: '#eef6ff' })
    );
    strip.position.set(0, 12.26, z);
    group.add(strip);
  }
  for (const [bx, bz] of [[-10.5, -12.3], [10.5, -12.3], [-13.4, -3.8], [13.4, -3.8]]) {
    const b = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 12, 12),
      new THREE.MeshBasicMaterial({ color: '#ff9d2e' })
    );
    b.position.set(bx, 5.2, bz);
    group.add(b);
    beacons.push(b);
  }

  // Side armored cargo crates for grounded scale
  for (const [cx, cz, s] of [[-8.8, -6.5, 1.1], [-9.4, -4.5, 0.85], [8.8, -6.2, 1.2], [9.6, -3.8, 0.75]]) {
    const crate = new THREE.Mesh(
      new THREE.BoxGeometry(1.6 * s, 1.2 * s, 1.3 * s),
      new THREE.MeshPhysicalMaterial({
        color: '#2e3a48',
        map: armorPBR.map,
        normalMap: armorPBR.normalMap,
        roughnessMap: armorPBR.roughnessMap,
        metalness: 0.7,
        roughness: 0.44,
        envMapIntensity: 1.3
      })
    );
    crate.position.set(cx, 0.6 * s, cz);
    crate.castShadow = true;
    crate.receiveShadow = true;
    group.add(crate);
  }

  // Floating ambient hangar dust motes
  const count = 220;
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 26;
    pos[i * 3 + 1] = 0.6 + Math.random() * 10;
    pos[i * 3 + 2] = (Math.random() - 0.5) * 20;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const particles = new THREE.Points(
    pGeo,
    new THREE.PointsMaterial({ color: '#b8d0e8', size: 0.06, transparent: true, opacity: 0.45 })
  );
  group.add(particles);

  return { group, turntable, beacons, particles, crane };
}

export interface ArenaHandles {
  group: THREE.Group;
  hazardMeshes: { mesh: THREE.Mesh; border: THREE.Mesh; crusher?: THREE.Mesh; id: string; kind: string }[];
  rotors: { mesh: THREE.Mesh; id: string; rotSpeed: number }[];
  animatedProps: THREE.Object3D[];
}

export function buildArenaEnvironment(arena: ArenaDef, scene: THREE.Scene): ArenaHandles {
  scene.background = new THREE.Color(arena.skyBottom);
  scene.fog = new THREE.FogExp2(arena.fogColor, arena.fogDensity);

  const group = new THREE.Group();
  const armorPBR = getArmorPBRSet();
  const steelPBR = getBrushedSteelPBRSet();
  const carbonPBR = getCarbonPBRSet();
  const hazardTex = getHazardStripeTexture();

  // Gradient sky dome
  const skyGeo = new THREE.SphereGeometry(140, 28, 18);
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
        float h = clamp(normalize(vWorldPos).y * 1.4, 0.0, 1.0);
        gl_FragColor = vec4(mix(bottomColor, topColor, h), 1.0);
      }
    `
  });
  group.add(new THREE.Mesh(skyGeo, skyMat));

  // Main arena floor with paired PBR albedo/normal/roughness maps
  const floorTexKey =
    arena.surfaceType === 'volcanic' ? 'basalt'
    : arena.surfaceType === 'electric' || arena.surfaceType === 'scrap' || arena.surfaceType === 'sky' ? 'metal'
    : arena.surfaceType === 'hydro' ? 'water'
    : arena.surfaceType;
  const floorPBR = getArenaPBRFloorSet(floorTexKey, arena.floorColor, arena.accentColor);
  const isIce = arena.surfaceType === 'ice';
  const isVolcanic = arena.surfaceType === 'volcanic';
  const isHydro = arena.surfaceType === 'hydro';

  const floorGeo = new THREE.CylinderGeometry(arena.radius, arena.radius + 1.2, 2.2, 72);
  const floorMat = new THREE.MeshPhysicalMaterial({
    map: floorPBR.map,
    normalMap: floorPBR.normalMap,
    normalScale: new THREE.Vector2(isIce ? 0.55 : 0.95, isIce ? 0.55 : 0.95),
    roughnessMap: floorPBR.roughnessMap,
    metalness: isIce ? 0.25 : isVolcanic ? 0.22 : isHydro ? 0.65 : 0.78,
    roughness: isIce ? 0.16 : isVolcanic ? 0.84 : isHydro ? 0.3 : 0.34,
    clearcoat: isIce ? 0.9 : isHydro ? 0.7 : isVolcanic ? 0.05 : 0.22,
    clearcoatRoughness: isIce ? 0.1 : isHydro ? 0.18 : 0.28,
    envMapIntensity: isIce ? 1.85 : isHydro ? 1.65 : isVolcanic ? 0.95 : 1.55
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.position.y = -1.1;
  floor.receiveShadow = true;
  group.add(floor);

  const edgeRing = new THREE.Mesh(
    new THREE.RingGeometry(arena.radius - 0.65, arena.radius - 0.15, 64),
    new THREE.MeshBasicMaterial({ color: arena.accentColor, side: THREE.DoubleSide })
  );
  edgeRing.rotation.x = -Math.PI / 2;
  edgeRing.position.y = 0.02;
  group.add(edgeRing);

  const centerRing = new THREE.Mesh(
    new THREE.RingGeometry(5.8, 6.2, 48),
    new THREE.MeshBasicMaterial({ color: arena.accentColor, transparent: true, opacity: 0.35, side: THREE.DoubleSide })
  );
  centerRing.rotation.x = -Math.PI / 2;
  centerRing.position.y = 0.02;
  group.add(centerRing);

  const animatedProps: THREE.Object3D[] = [];
  const rotors: ArenaHandles['rotors'] = [];

  const railMat = new THREE.MeshPhysicalMaterial({
    color: '#9aa8b8',
    map: steelPBR.map,
    normalMap: steelPBR.normalMap,
    roughnessMap: steelPBR.roughnessMap,
    metalness: 0.94,
    roughness: 0.24,
    envMapIntensity: 1.95
  });

  if (!arena.ringOut) {
    const segs = 24;
    const wallMat = new THREE.MeshPhysicalMaterial({
      color: '#25303d',
      map: armorPBR.map,
      normalMap: armorPBR.normalMap,
      roughnessMap: armorPBR.roughnessMap,
      metalnessMap: armorPBR.metalnessMap,
      metalness: 0.8,
      roughness: 0.42,
      clearcoat: 0.16,
      envMapIntensity: 1.4
    });
    const trimMat = new THREE.MeshPhysicalMaterial({
      map: hazardTex,
      normalMap: carbonPBR.normalMap,
      roughness: 0.56,
      metalness: 0.22
    });
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const segW = (Math.PI * 2 * (arena.radius + 0.4)) / segs;
      const wall = new THREE.Mesh(new THREE.BoxGeometry(segW, 2.5, 1.0), wallMat);
      wall.position.set(Math.sin(a) * (arena.radius + 0.4), 1.25, Math.cos(a) * (arena.radius + 0.4));
      wall.rotation.y = a;
      wall.receiveShadow = true;
      group.add(wall);
      const topRail = new THREE.Mesh(new THREE.BoxGeometry(segW, 0.16, 1.16), railMat);
      topRail.position.set(Math.sin(a) * (arena.radius + 0.4), 2.56, Math.cos(a) * (arena.radius + 0.4));
      topRail.rotation.y = a;
      group.add(topRail);
      if (i % 3 === 0) {
        const pylon = new THREE.Mesh(new THREE.BoxGeometry(1.1, 7.6, 1.1), wallMat);
        pylon.position.set(Math.sin(a) * (arena.radius + 0.8), 3.8, Math.cos(a) * (arena.radius + 0.8));
        pylon.rotation.y = a;
        pylon.castShadow = true;
        pylon.receiveShadow = true;
        group.add(pylon);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.35, 0.65), new THREE.MeshBasicMaterial({ color: arena.accentColor }));
        cap.position.set(Math.sin(a) * (arena.radius + 0.8), 7.7, Math.cos(a) * (arena.radius + 0.8));
        group.add(cap);
      } else {
        const band = new THREE.Mesh(new THREE.BoxGeometry(segW, 0.38, 1.06), trimMat);
        band.position.set(Math.sin(a) * (arena.radius + 0.4), 0.35, Math.cos(a) * (arena.radius + 0.4));
        band.rotation.y = a;
        group.add(band);
      }
    }
  } else {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 1.8, 12), railMat);
      post.position.set(Math.sin(a) * arena.radius, -0.5, Math.cos(a) * arena.radius);
      group.add(post);
      const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.25, 12), new THREE.MeshBasicMaterial({ color: arena.accentColor }));
      tip.position.set(Math.sin(a) * arena.radius, 0.48, Math.cos(a) * arena.radius);
      group.add(tip);
    }
    const cloudDeck = new THREE.Mesh(
      new THREE.PlaneGeometry(240, 240),
      new THREE.MeshBasicMaterial({ color: '#c8dce8', transparent: true, opacity: 0.28 })
    );
    cloudDeck.rotation.x = -Math.PI / 2;
    cloudDeck.position.y = -18;
    group.add(cloudDeck);
  }

  // Obstacles, bridges, platforms, and rotating barriers
  for (const obs of arena.obstacles) {
    const isIceStruct = obs.kind === 'structure' && isIce;
    const color =
      obs.kind === 'structure'
        ? isIce ? '#a9d6f0' : '#3a4652'
        : obs.kind === 'bridge' || obs.kind === 'platform'
        ? '#455160'
        : obs.kind === 'rotor'
        ? '#df922f'
        : '#303b48';
    const mat = isIceStruct
      ? new THREE.MeshPhysicalMaterial({
          color,
          normalMap: floorPBR.normalMap,
          metalness: 0.12,
          roughness: 0.14,
          clearcoat: 0.95,
          clearcoatRoughness: 0.08,
          transparent: true,
          opacity: 0.92,
          envMapIntensity: 2.0
        })
      : new THREE.MeshPhysicalMaterial({
          color,
          map: obs.kind === 'bridge' || obs.kind === 'platform' ? steelPBR.map : armorPBR.map,
          normalMap: obs.kind === 'bridge' || obs.kind === 'platform' ? steelPBR.normalMap : armorPBR.normalMap,
          roughnessMap: obs.kind === 'bridge' || obs.kind === 'platform' ? steelPBR.roughnessMap : armorPBR.roughnessMap,
          metalnessMap: obs.kind === 'bridge' || obs.kind === 'platform' ? undefined : armorPBR.metalnessMap,
          metalness: obs.kind === 'rotor' ? 0.72 : 0.85,
          roughness: obs.kind === 'rotor' ? 0.3 : 0.36,
          clearcoat: 0.25,
          envMapIntensity: 1.65
        });

    const m = new THREE.Mesh(new THREE.BoxGeometry(obs.width, obs.height, obs.depth), mat);
    const cy = obs.kind === 'bridge' || obs.kind === 'platform' ? (obs.y ?? obs.height / 2) - obs.height / 2 : obs.height / 2;
    m.position.set(obs.x, cy, obs.z);
    if (obs.rotation) m.rotation.y = obs.rotation;
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);

    // Add brushed-steel side guardrails on bridges
    if (obs.kind === 'bridge') {
      for (const sx of [-1, 1]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.55, obs.depth), railMat);
        rail.position.set(obs.x + sx * (obs.width / 2 - 0.14), cy + obs.height / 2 + 0.28, obs.z);
        rail.castShadow = true;
        group.add(rail);
      }
    }

    if (obs.kind === 'rotor') {
      rotors.push({ mesh: m, id: obs.id, rotSpeed: obs.rotSpeed ?? 0.45 });
    }
    if (obs.unstable) {
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(obs.width + 0.1, 0.08, 0.22),
        new THREE.MeshBasicMaterial({ color: '#e0a02b' })
      );
      strip.position.set(obs.x, cy + obs.height / 2 + 0.04, obs.z);
      group.add(strip);
    }
  }

  // Telegraphed Hazards with physically-shaded molten lava / glossy water / striped crushers
  const hazardMeshes: ArenaHandles['hazardMeshes'] = [];
  for (const hz of arena.hazards) {
    const hzColor =
      hz.kind === 'lava' ? '#ff4f1f'
      : hz.kind === 'cryo' ? '#58d4ff'
      : hz.kind === 'electric' || hz.kind === 'surge' ? '#38bdf8'
      : hz.kind === 'water' || hz.kind === 'current' ? '#1f8fb3'
      : hz.kind === 'steam' ? '#d8edf5'
      : hz.kind === 'conveyor' ? '#e69d1e'
      : hz.kind === 'crusher' ? '#d94c4c'
      : hz.kind === 'collapsing' ? '#f0a500'
      : '#cbd9e6';

    const geo =
      hz.kind === 'conveyor'
        ? new THREE.BoxGeometry(hz.width ?? 4.2, 0.12, hz.depth ?? 20)
        : new THREE.CylinderGeometry(hz.radius, hz.radius, 0.08, 40);

    const hzMat =
      hz.kind === 'water' || hz.kind === 'current'
        ? new THREE.MeshPhysicalMaterial({
            color: hzColor,
            metalness: 0.15,
            roughness: 0.08,
            clearcoat: 1.0,
            clearcoatRoughness: 0.05,
            transparent: true,
            opacity: 0.56,
            envMapIntensity: 2.2
          })
        : hz.kind === 'lava'
        ? new THREE.MeshPhysicalMaterial({
            color: '#ff3b0a',
            emissive: '#ff5514',
            emissiveIntensity: 1.2,
            roughness: 0.35,
            transparent: true,
            opacity: 0.6
          })
        : hz.kind === 'conveyor'
        ? new THREE.MeshPhysicalMaterial({
            map: hazardTex,
            color: '#c9a66b',
            metalness: 0.65,
            roughness: 0.42,
            transparent: true,
            opacity: 0.85
          })
        : new THREE.MeshBasicMaterial({
            color: hzColor,
            transparent: true,
            opacity: 0.25
          });

    const mesh = new THREE.Mesh(geo, hzMat);
    mesh.position.set(hz.x, 0.05, hz.z);
    group.add(mesh);

    const border = new THREE.Mesh(
      new THREE.RingGeometry(hz.radius - 0.22, hz.radius + 0.08, 44),
      new THREE.MeshBasicMaterial({ color: hzColor, side: THREE.DoubleSide, transparent: true, opacity: 0.7 })
    );
    border.rotation.x = -Math.PI / 2;
    border.position.set(hz.x, 0.07, hz.z);
    border.visible = hz.kind !== 'conveyor';
    group.add(border);

    let crusher: THREE.Mesh | undefined;
    if (hz.kind === 'crusher') {
      crusher = new THREE.Mesh(
        new THREE.CylinderGeometry(hz.radius * 0.85, hz.radius * 0.85, 3.2, 20),
        new THREE.MeshPhysicalMaterial({
          map: hazardTex,
          normalMap: armorPBR.normalMap,
          color: '#7a828e',
          metalness: 0.82,
          roughness: 0.34,
          envMapIntensity: 1.6
        })
      );
      const rod = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45, 0.45, 9.0, 14),
        new THREE.MeshPhysicalMaterial({ color: '#dde5ee', metalness: 0.98, roughness: 0.08, envMapIntensity: 2.3 })
      );
      rod.position.y = 6.0;
      crusher.add(rod);
      crusher.position.set(hz.x, 9.5, hz.z);
      crusher.castShadow = true;
      group.add(crusher);
    }

    hazardMeshes.push({ mesh, border, crusher, id: hz.id, kind: hz.kind });
  }

  // Exterior depth ground
  if (arena.surfaceType !== 'sky') {
    const groundExt = new THREE.Mesh(
      new THREE.PlaneGeometry(260, 260),
      new THREE.MeshStandardMaterial({ color: arena.fogColor, roughness: 0.94 })
    );
    groundExt.rotation.x = -Math.PI / 2;
    groundExt.position.y = -2.2;
    group.add(groundExt);
  }

  return { group, hazardMeshes, rotors, animatedProps };
}
