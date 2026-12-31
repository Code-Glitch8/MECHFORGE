import * as THREE from 'three';

/**
 * Realistic Pooled Combat, Movement, Rocket, Jump & Ability VFX System for MECHFORGE.
 * Visual-only upgrade: NEVER modifies combat math, hitboxes, speed, or cooldowns.
 * Uses procedural canvas-textured billboard sprites (soft smoke clouds, hot incandescent
 * glow flares, velocity-aligned spark streaks, cryo mist, fiery flame puffs), volumetric
 * muzzle cones, layered core+halo beams, and expanding shockwave rings.
 */

type SpriteKind = 'smoke' | 'glow' | 'spark' | 'flame' | 'mist';

interface SpriteParticle {
  sprite: THREE.Sprite;
  kind: SpriteKind;
  active: boolean;
  life: number;
  maxLife: number;
  vx: number;
  vy: number;
  vz: number;
  drag: number;
  gravity: number;
  startScale: number;
  endScale: number;
  startOpacity: number;
  spin: number;
  aspect: number;
  alignVel: boolean;
  bounceY?: number;
  colorFrom: THREE.Color;
  colorTo: THREE.Color;
}

interface RingVfx {
  mesh: THREE.Mesh;
  active: boolean;
  life: number;
  maxLife: number;
  startR: number;
  endR: number;
  startOpacity: number;
}

interface BeamVfx {
  group: THREE.Group;
  core: THREE.Mesh;
  halo: THREE.Mesh;
  active: boolean;
  life: number;
  maxLife: number;
}

interface FlashConeVfx {
  mesh: THREE.Mesh;
  active: boolean;
  life: number;
  maxLife: number;
}

function makeCanvas(size = 128): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  return [c, c.getContext('2d')!];
}

function makeGlowTex(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128);
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0.0, 'rgba(255,255,255,1.0)');
  g.addColorStop(0.18, 'rgba(255,250,240,0.92)');
  g.addColorStop(0.42, 'rgba(255,255,255,0.42)');
  g.addColorStop(0.75, 'rgba(255,255,255,0.10)');
  g.addColorStop(1.0, 'rgba(255,255,255,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.needsUpdate = true;
  return t;
}

function makeSmokeTex(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128);
  ctx.clearRect(0, 0, 128, 128);
  // Multi-lobe billowing cloud puff so smoke reads soft & organic, never square
  const lobes = [
    [64, 64, 42, 0.55],
    [48, 56, 30, 0.36],
    [80, 60, 32, 0.34],
    [62, 46, 28, 0.32],
    [54, 78, 28, 0.28],
    [76, 76, 26, 0.26]
  ];
  for (const [cx, cy, r, a] of lobes) {
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0.0, `rgba(255,255,255,${a})`);
    g.addColorStop(0.52, `rgba(225,232,242,${a * 0.65})`);
    g.addColorStop(1.0, 'rgba(180,190,205,0.0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.needsUpdate = true;
  return t;
}

function makeSparkTex(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128);
  ctx.clearRect(0, 0, 128, 128);
  const g = ctx.createLinearGradient(8, 64, 120, 64);
  g.addColorStop(0.0, 'rgba(255,255,255,0.0)');
  g.addColorStop(0.28, 'rgba(255,220,160,0.55)');
  g.addColorStop(0.75, 'rgba(255,255,255,1.0)');
  g.addColorStop(1.0, 'rgba(255,255,255,0.0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(64, 64, 58, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  const t = new THREE.CanvasTexture(c);
  t.needsUpdate = true;
  return t;
}

function makeFlameTex(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128);
  ctx.clearRect(0, 0, 128, 128);
  const lobes = [
    [64, 66, 38, 'rgba(255,255,235,0.95)', 'rgba(255,170,50,0.55)'],
    [54, 54, 24, 'rgba(255,230,140,0.6)', 'rgba(255,95,20,0.22)'],
    [74, 58, 22, 'rgba(255,220,120,0.55)', 'rgba(255,80,10,0.18)']
  ] as const;
  for (const [cx, cy, r, inner, mid] of lobes) {
    const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, r);
    g.addColorStop(0.0, inner);
    g.addColorStop(0.45, mid);
    g.addColorStop(1.0, 'rgba(255,60,0,0.0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.needsUpdate = true;
  return t;
}

export class CombatVfxSystem {
  private scene: THREE.Scene;
  private particles: SpriteParticle[] = [];
  private rings: RingVfx[] = [];
  private beams: BeamVfx[] = [];
  private cones: FlashConeVfx[] = [];
  private maxParticles: number;
  private texs: Record<SpriteKind, THREE.CanvasTexture>;
  private sharedRing: THREE.BufferGeometry;
  private sharedBeamGeo: THREE.BufferGeometry;
  private sharedConeGeo: THREE.BufferGeometry;
  private trailTimer = 0;
  private projTrailTimer = 0;
  private tmpColor = new THREE.Color();

  constructor(scene: THREE.Scene, quality: 'high' | 'medium' | 'low', reducedEffects: boolean) {
    this.scene = scene;
    this.maxParticles = reducedEffects ? 64 : quality === 'high' ? 280 : quality === 'medium' ? 165 : 90;

    this.texs = {
      glow: makeGlowTex(),
      smoke: makeSmokeTex(),
      spark: makeSparkTex(),
      flame: makeFlameTex(),
      mist: makeSmokeTex()
    };

    this.sharedRing = new THREE.RingGeometry(0.68, 1.0, 36);
    this.sharedBeamGeo = new THREE.CylinderGeometry(1, 1, 1, 12, 1, true);
    this.sharedBeamGeo.rotateX(Math.PI / 2);
    this.sharedConeGeo = new THREE.ConeGeometry(0.48, 2.2, 10, 1, true);
    this.sharedConeGeo.rotateX(Math.PI / 2);
    this.sharedConeGeo.translate(0, 0, 1.1);

    // Pre-warm soft-textured billboard sprite pool
    for (let i = 0; i < this.maxParticles; i++) {
      const mat = new THREE.SpriteMaterial({
        map: this.texs.glow,
        color: '#ffffff',
        transparent: true,
        opacity: 0,
        depthWrite: false
      });
      const sprite = new THREE.Sprite(mat);
      sprite.visible = false;
      this.scene.add(sprite);
      this.particles.push({
        sprite,
        kind: 'glow',
        active: false,
        life: 0,
        maxLife: 0.3,
        vx: 0, vy: 0, vz: 0,
        drag: 0.96,
        gravity: 16,
        startScale: 1,
        endScale: 0.1,
        startOpacity: 1,
        spin: 0,
        aspect: 1,
        alignVel: false,
        colorFrom: new THREE.Color('#ffffff'),
        colorTo: new THREE.Color('#ffffff')
      });
    }

    // Pre-warm shockwave rings
    for (let i = 0; i < 24; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: '#38d8ff',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });
      const mesh = new THREE.Mesh(this.sharedRing, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.rings.push({ mesh, active: false, life: 0, maxLife: 0.4, startR: 0.5, endR: 5, startOpacity: 0.9 });
    }

    // Pre-warm volumetric muzzle flash cones
    for (let i = 0; i < 12; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: '#ffd984',
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const mesh = new THREE.Mesh(this.sharedConeGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.cones.push({ mesh, active: false, life: 0, maxLife: 0.08 });
    }

    // Pre-warm layered core+halo beams
    for (let i = 0; i < 8; i++) {
      const group = new THREE.Group();
      const core = new THREE.Mesh(
        this.sharedBeamGeo,
        new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 1, depthWrite: false })
      );
      const halo = new THREE.Mesh(
        this.sharedBeamGeo,
        new THREE.MeshBasicMaterial({
          color: '#38d8ff',
          transparent: true,
          opacity: 0.58,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        })
      );
      group.add(halo, core);
      group.visible = false;
      this.scene.add(group);
      this.beams.push({ group, core, halo, active: false, life: 0, maxLife: 0.25 });
    }
  }

  private getParticle(): SpriteParticle | null {
    // Prefer inactive; fallback to oldest active particle so bursts never drop visually
    let oldest: SpriteParticle | null = null;
    for (const p of this.particles) {
      if (!p.active) return p;
      if (!oldest || p.life < oldest.life) oldest = p;
    }
    return oldest;
  }

  spawnParticle(opts: {
    x: number; y: number; z: number;
    vx: number; vy: number; vz: number;
    color: string; colorTo?: string;
    life: number;
    startScale?: number; endScale?: number;
    startOpacity?: number;
    gravity?: number; drag?: number; spin?: number;
    additive?: boolean;
    kind?: SpriteKind;
    aspect?: number;
    alignVel?: boolean;
    bounceY?: number;
  }) {
    const p = this.getParticle();
    if (!p) return;
    const kind: SpriteKind = opts.kind ?? (opts.additive ? 'glow' : 'smoke');
    p.kind = kind;
    p.active = true;
    p.life = opts.life;
    p.maxLife = opts.life;
    p.vx = opts.vx;
    p.vy = opts.vy;
    p.vz = opts.vz;
    p.gravity = opts.gravity ?? (kind === 'smoke' || kind === 'mist' ? -1.4 : 16);
    p.drag = opts.drag ?? (kind === 'smoke' || kind === 'mist' ? 0.90 : 0.975);
    p.startScale = opts.startScale ?? 1;
    p.endScale = opts.endScale ?? (kind === 'smoke' ? p.startScale * 2.1 : 0.08);
    p.startOpacity = opts.startOpacity ?? (kind === 'smoke' ? 0.56 : 0.96);
    p.spin = opts.spin ?? (kind === 'smoke' ? (Math.random() - 0.5) * 2.2 : 0);
    p.aspect = opts.aspect ?? (kind === 'spark' ? 2.4 : 1.0);
    p.alignVel = Boolean(opts.alignVel ?? kind === 'spark');
    p.bounceY = opts.bounceY;
    p.colorFrom.set(opts.color);
    p.colorTo.set(opts.colorTo ?? opts.color);

    p.sprite.position.set(opts.x, opts.y, opts.z);
    p.sprite.scale.set(p.startScale * p.aspect, p.startScale, 1);
    const mat = p.sprite.material as THREE.SpriteMaterial;
    mat.map = this.texs[kind];
    mat.color.copy(p.colorFrom);
    mat.opacity = p.startOpacity;
    mat.rotation = Math.random() * Math.PI * 2;
    mat.blending = (opts.additive ?? (kind === 'glow' || kind === 'spark' || kind === 'flame'))
      ? THREE.AdditiveBlending
      : THREE.NormalBlending;
    p.sprite.visible = true;
  }

  spawnRing(x: number, y: number, z: number, color: string, startR: number, endR: number, duration = 0.42, vertical = false, startOpacity = 0.85) {
    const r = this.rings.find((it) => !it.active) ?? this.rings[0];
    if (!r) return;
    r.active = true;
    r.life = duration;
    r.maxLife = duration;
    r.startR = startR;
    r.endR = endR;
    r.startOpacity = startOpacity;
    r.mesh.position.set(x, y, z);
    r.mesh.rotation.set(vertical ? 0 : -Math.PI / 2, 0, 0);
    r.mesh.scale.setScalar(startR);
    const mat = r.mesh.material as THREE.MeshBasicMaterial;
    mat.color.set(color);
    mat.opacity = startOpacity;
    r.mesh.visible = true;
  }

  spawnFlashCone(x: number, y: number, z: number, dx: number, dy: number, dz: number, color: string, scale = 1.0) {
    const c = this.cones.find((it) => !it.active) ?? this.cones[0];
    if (!c) return;
    c.active = true;
    c.life = 0.085;
    c.maxLife = 0.085;
    c.mesh.position.set(x, y, z);
    c.mesh.lookAt(x + dx, y + dy, z + dz);
    c.mesh.scale.set(scale, scale, scale * (0.9 + Math.random() * 0.45));
    const mat = c.mesh.material as THREE.MeshBasicMaterial;
    mat.color.set(color);
    mat.opacity = 0.9;
    c.mesh.visible = true;
  }

  spawnBeam(sx: number, sy: number, sz: number, tx: number, ty: number, tz: number, color: string, width = 0.14, duration = 0.24) {
    const b = this.beams.find((it) => !it.active) ?? this.beams[0];
    if (!b) return;
    const s = new THREE.Vector3(sx, sy, sz);
    const e = new THREE.Vector3(tx, ty, tz);
    const len = Math.max(0.2, s.distanceTo(e));
    b.active = true;
    b.life = duration;
    b.maxLife = duration;
    b.group.position.copy(s).add(e).multiplyScalar(0.5);
    b.group.lookAt(e);
    b.core.scale.set(width * 0.52, width * 0.52, len);
    b.halo.scale.set(width * 2.1, width * 2.1, len);
    (b.halo.material as THREE.MeshBasicMaterial).color.set(color);
    (b.core.material as THREE.MeshBasicMaterial).opacity = 1;
    (b.halo.material as THREE.MeshBasicMaterial).opacity = 0.65;
    b.group.visible = true;

    this.spawnMuzzleFlash(sx, sy, sz, color, 1.15, tx - sx, ty - sy, tz - sz);
    this.spawnRing(tx, ty, tz, color, 0.2, 2.0, 0.25, true);
    for (let i = 0; i < 6; i++) {
      const f = (i + 1) / 7;
      this.spawnParticle({
        x: THREE.MathUtils.lerp(sx, tx, f),
        y: THREE.MathUtils.lerp(sy, ty, f),
        z: THREE.MathUtils.lerp(sz, tz, f),
        vx: (Math.random() - 0.5) * 4.5,
        vy: 1 + Math.random() * 2.5,
        vz: (Math.random() - 0.5) * 4.5,
        color: '#ffffff',
        colorTo: color,
        kind: 'glow',
        life: 0.24,
        startScale: 0.85,
        endScale: 0.05,
        gravity: 2,
        additive: true
      });
    }
  }

  spawnMuzzleFlash(x: number, y: number, z: number, color: string, scale = 1.0, dx = 0, dy = 0, dz = 1) {
    // Volumetric directional flash cone + bright incandescent core + sparks + gunsmoke!
    if (Math.hypot(dx, dy, dz) > 0.05) {
      this.spawnFlashCone(x, y, z, dx, dy, dz, color, scale * 0.72);
    }
    this.spawnParticle({
      x, y, z, vx: 0, vy: 0, vz: 0,
      color: '#fffef2', colorTo: color,
      kind: 'flame', life: 0.09, startScale: 1.55 * scale, endScale: 0.35, gravity: 0, additive: true
    });
    // Translucent drifting gunsmoke puff
    this.spawnParticle({
      x: x + dx * 0.18, y: y + dy * 0.18, z: z + dz * 0.18,
      vx: dx * 2.2 + (Math.random() - 0.5) * 1.4,
      vy: 1.2 + Math.random() * 1.4,
      vz: dz * 2.2 + (Math.random() - 0.5) * 1.4,
      color: '#b8c4d4', colorTo: '#5a6676',
      kind: 'smoke', life: 0.42, startScale: 0.55 * scale, endScale: 1.75 * scale, startOpacity: 0.34, gravity: -1.6, additive: false
    });
    // Stretched incandescent spark streaks
    for (let i = 0; i < 6; i++) {
      this.spawnParticle({
        x, y, z,
        vx: dx * (5 + Math.random() * 7) + (Math.random() - 0.5) * 7,
        vy: dy * (4 + Math.random() * 5) + (Math.random() - 0.25) * 5,
        vz: dz * (5 + Math.random() * 7) + (Math.random() - 0.5) * 7,
        color: '#fff3c4', colorTo: color,
        kind: 'spark', life: 0.16 + Math.random() * 0.12, startScale: 0.42 * scale, endScale: 0.08,
        aspect: 2.8, gravity: 18, bounceY: 0.08, additive: true
      });
    }
  }

  spawnImpact(x: number, y: number, z: number, color: string, surface: string, count = 9) {
    const surfaceCol =
      surface === 'ice' ? '#c8f2ff'
      : surface === 'volcanic' ? '#ff7b24'
      : surface === 'hydro' ? '#70f0ff'
      : surface === 'electric' ? '#5ae8ff'
      : '#ffd278';

    this.spawnRing(x, y, z, color, 0.2, 2.0, 0.24, false, 0.8);
    // Core flash flare
    this.spawnParticle({
      x, y, z, vx: 0, vy: 0, vz: 0,
      color: '#ffffff', colorTo: color, kind: 'flame', life: 0.1, startScale: 1.25, endScale: 0.2, gravity: 0, additive: true
    });
    // Impact puff (smoke/snow/steam/splash)
    this.spawnParticle({
      x, y, z, vx: (Math.random() - 0.5) * 1.5, vy: 1.4, vz: (Math.random() - 0.5) * 1.5,
      color: surfaceCol, colorTo: '#5a6473',
      kind: surface === 'ice' || surface === 'hydro' ? 'mist' : 'smoke',
      life: 0.48, startScale: 0.75, endScale: 2.2, startOpacity: 0.45, gravity: surface === 'hydro' ? 2 : -1.2, additive: false
    });
    // Hot bouncing spark streaks
    for (let i = 0; i < count; i++) {
      const sp = 5 + Math.random() * 14;
      const a = Math.random() * Math.PI * 2;
      this.spawnParticle({
        x, y, z,
        vx: Math.cos(a) * sp,
        vy: 3.0 + Math.random() * 10,
        vz: Math.sin(a) * sp,
        color: i % 2 === 0 ? '#fff6d6' : color,
        colorTo: surfaceCol,
        kind: 'spark',
        aspect: 2.7,
        life: 0.24 + Math.random() * 0.24,
        startScale: 0.46 + Math.random() * 0.28,
        endScale: 0.06,
        gravity: surface === 'hydro' ? 12 : 26,
        bounceY: 0.1,
        additive: true
      });
    }
  }

  spawnExplosion(x: number, y: number, z: number, color: string, radius = 5, count = 20) {
    this.spawnRing(x, Math.max(0.18, y), z, '#ffb84d', 0.4, radius * 1.35, 0.48, false, 0.92);
    this.spawnRing(x, Math.max(0.5, y), z, '#fff4d6', 0.25, radius * 0.85, 0.3, true, 0.78);
    // Bright blinding fireball core
    this.spawnParticle({
      x, y, z, vx: 0, vy: 0.8, vz: 0,
      color: '#fffef0', colorTo: '#ff7b1c',
      kind: 'flame', life: 0.24, startScale: radius * 0.85, endScale: radius * 1.3, gravity: -1, additive: true
    });
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 3 + Math.random() * 17;
      const mod = i % 4;
      if (mod === 0) {
        // Thick billowing dark-grey explosion smoke mushroom
        this.spawnParticle({
          x: x + Math.cos(a) * 0.7, y: y + Math.random() * 0.8, z: z + Math.sin(a) * 0.7,
          vx: Math.cos(a) * sp * 0.32,
          vy: 2.6 + Math.random() * 6.5,
          vz: Math.sin(a) * sp * 0.32,
          color: '#6b7280', colorTo: '#1f2937',
          kind: 'smoke', life: 0.85 + Math.random() * 0.45,
          startScale: 1.4, endScale: 4.2, startOpacity: 0.62, gravity: -2.6, additive: false
        });
      } else if (mod === 1) {
        // Expanding orange-gold secondary fireballs
        this.spawnParticle({
          x, y, z,
          vx: Math.cos(a) * sp * 0.55,
          vy: 2.0 + Math.random() * 7.0,
          vz: Math.sin(a) * sp * 0.55,
          color: '#ffef9e', colorTo: '#ea4c1f',
          kind: 'flame', life: 0.38 + Math.random() * 0.2,
          startScale: 1.35, endScale: 2.8, startOpacity: 0.9, gravity: -1.5, additive: true
        });
      } else {
        // High-speed bouncing molten shrapnel sparks
        this.spawnParticle({
          x, y, z,
          vx: Math.cos(a) * sp * 1.15,
          vy: 5.5 + Math.random() * 14,
          vz: Math.sin(a) * sp * 1.15,
          color: '#fff6d0', colorTo: color,
          kind: 'spark', aspect: 3.1,
          life: 0.4 + Math.random() * 0.32,
          startScale: 0.58, endScale: 0.08, gravity: 28, bounceY: 0.12, additive: true
        });
      }
    }
  }

  spawnJumpBurst(x: number, y: number, z: number, surface: string) {
    const dustCol = surface === 'ice' ? '#dff6ff' : surface === 'volcanic' ? '#8c6e63' : surface === 'hydro' ? '#9cf2ff' : '#aeb9c7';
    this.spawnRing(x, y + 0.12, z, dustCol, 0.5, 3.2, 0.36, false, 0.65);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + Math.random() * 0.4;
      const sp = 3.5 + Math.random() * 4.5;
      this.spawnParticle({
        x: x + Math.cos(a) * 0.7, y: y + 0.2, z: z + Math.sin(a) * 0.7,
        vx: Math.cos(a) * sp, vy: 1.4 + Math.random() * 2.5, vz: Math.sin(a) * sp,
        color: dustCol, colorTo: '#475569',
        kind: surface === 'ice' || surface === 'hydro' ? 'mist' : 'smoke',
        life: 0.52, startScale: 0.85, endScale: 2.35, startOpacity: 0.5, gravity: 1.2, additive: false
      });
    }
    if (surface === 'volcanic') {
      for (let i = 0; i < 5; i++) {
        this.spawnParticle({
          x, y: y + 0.2, z,
          vx: (Math.random() - 0.5) * 6, vy: 3 + Math.random() * 4, vz: (Math.random() - 0.5) * 6,
          color: '#ffae42', colorTo: '#ff4e1a', kind: 'spark', life: 0.35, startScale: 0.38, endScale: 0.06, gravity: 18, additive: true
        });
      }
    }
  }

  spawnLandingBurst(x: number, y: number, z: number, surface: string, impactVy: number) {
    const scale = Math.min(1.6, Math.max(0.7, impactVy / 14));
    const dustCol = surface === 'ice' ? '#dff6ff' : surface === 'volcanic' ? '#9c6e58' : surface === 'hydro' ? '#8ceeff' : '#b2bcc9';
    this.spawnRing(x, Math.max(0.12, y + 0.1), z, dustCol, 0.6, 3.8 * scale, 0.42, false, 0.72);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + Math.random() * 0.3;
      const sp = (4 + Math.random() * 6) * scale;
      this.spawnParticle({
        x: x + Math.cos(a) * 0.9, y: y + 0.22, z: z + Math.sin(a) * 0.9,
        vx: Math.cos(a) * sp, vy: (1.2 + Math.random() * 2.8) * scale, vz: Math.sin(a) * sp,
        color: dustCol, colorTo: '#475569',
        kind: surface === 'ice' || surface === 'hydro' ? 'mist' : 'smoke',
        life: 0.58 + Math.random() * 0.22, startScale: 0.9 * scale, endScale: 2.7 * scale, startOpacity: 0.55, gravity: 1.5, additive: false
      });
    }
    for (let i = 0; i < 6; i++) {
      const a = Math.random() * Math.PI * 2;
      this.spawnParticle({
        x, y: y + 0.25, z,
        vx: Math.cos(a) * 8, vy: 2.5 + Math.random() * 5, vz: Math.sin(a) * 8,
        color: '#ffe4a8', colorTo: '#ff8a24', kind: 'spark', life: 0.28, startScale: 0.4, endScale: 0.06, gravity: 24, bounceY: 0.1, additive: true
      });
    }
  }

  emitProjectileTrails(projectiles: { kind?: string; color?: string; x: number; y: number; z: number; vx?: number; vy?: number; vz?: number }[], dt: number) {
    this.projTrailTimer += dt;
    if (this.projTrailTimer < 0.024) return;
    this.projTrailTimer = 0;

    for (const p of projectiles) {
      const k = p.kind || 'pulse';
      const vx = p.vx || 0;
      const vy = p.vy || 0;
      const vz = p.vz || 0;
      if (k === 'bomb') {
        // Heavy arcing plasma bomb trail: pulsing violet-cyan core + thick smoke + arc sparks!
        this.spawnParticle({
          x: p.x - vx * 0.02, y: p.y - vy * 0.02, z: p.z - vz * 0.02,
          vx: (Math.random() - 0.5) * 1.6, vy: 0.4 + Math.random() * 1.2, vz: (Math.random() - 0.5) * 1.6,
          color: '#e9d5ff', colorTo: '#7c3aed',
          kind: 'glow', life: 0.24, startScale: 1.05, endScale: 0.22, gravity: 0, additive: true
        });
        this.spawnParticle({
          x: p.x, y: p.y, z: p.z,
          vx: (Math.random() - 0.5) * 1.4, vy: 0.5 + Math.random() * 0.8, vz: (Math.random() - 0.5) * 1.4,
          color: '#475569', colorTo: '#1e1b4b',
          kind: 'smoke', life: 0.55, startScale: 0.85, endScale: 2.3, startOpacity: 0.44, gravity: -1.1, additive: false
        });
      } else if (k === 'rocket') {
        // Thick rocket exhaust flame + billowing white-grey smoke trail + embers!
        this.spawnParticle({
          x: p.x - vx * 0.02, y: p.y - vy * 0.02, z: p.z - vz * 0.02,
          vx: -vx * 0.06 + (Math.random() - 0.5) * 1.2,
          vy: -vy * 0.06 + (Math.random() - 0.5) * 1.2,
          vz: -vz * 0.06 + (Math.random() - 0.5) * 1.2,
          color: '#fff2a6', colorTo: '#ff5d1a',
          kind: 'flame', life: 0.16, startScale: 0.68, endScale: 0.18, gravity: 0, additive: true
        });
        this.spawnParticle({
          x: p.x - vx * 0.035, y: p.y - vy * 0.035, z: p.z - vz * 0.035,
          vx: (Math.random() - 0.5) * 1.1,
          vy: 0.7 + Math.random() * 1.1,
          vz: (Math.random() - 0.5) * 1.1,
          color: '#dbe2ec', colorTo: '#64748b',
          kind: 'smoke', life: 0.58, startScale: 0.62, endScale: 2.1, startOpacity: 0.48, gravity: -1.4, additive: false
        });
      } else if (k === 'cryo') {
        this.spawnParticle({
          x: p.x, y: p.y, z: p.z,
          vx: (Math.random() - 0.5) * 1.6, vy: (Math.random() - 0.5) * 1.2, vz: (Math.random() - 0.5) * 1.6,
          color: '#d8f6ff', colorTo: '#38bdf8',
          kind: 'mist', life: 0.34, startScale: 0.48, endScale: 1.25, startOpacity: 0.4, gravity: 1.2, additive: false
        });
      } else if (k === 'pulse' || k === 'arc' || k === 'burst' || k === 'disc') {
        this.spawnParticle({
          x: p.x, y: p.y, z: p.z,
          vx: (Math.random() - 0.5) * 0.8, vy: (Math.random() - 0.5) * 0.8, vz: (Math.random() - 0.5) * 0.8,
          color: '#ffffff', colorTo: p.color || '#ffb83d',
          kind: 'glow', life: 0.12, startScale: 0.34, endScale: 0.06, gravity: 0, additive: true
        });
      }
    }
  }

  spawnAbilityFx(x: number, y: number, z: number, color: string, label = '') {
    const low = label.toLowerCase();
    if (low.includes('emp') || low.includes('disrupt')) {
      this.spawnRing(x, 0.45, z, '#56e8ff', 0.6, 15, 0.58, false);
      this.spawnRing(x, y + 0.4, z, '#aef6ff', 0.4, 9.5, 0.44, true);
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        this.spawnParticle({ x, y, z, vx: Math.cos(a) * 16, vy: 2 + Math.random() * 4, vz: Math.sin(a) * 16, color: '#e6fcff', colorTo: '#38e8ff', kind: 'spark', aspect: 3.0, life: 0.35, startScale: 0.55, endScale: 0.08, gravity: 0, additive: true });
      }
    } else if (low.includes('repair') || low.includes('mend') || low.includes('nanite')) {
      this.spawnRing(x, 0.25, z, '#42f09a', 0.5, 4.4, 0.55, false);
      for (let i = 0; i < 12; i++) {
        const a = Math.random() * Math.PI * 2;
        this.spawnParticle({ x: x + Math.cos(a) * 1.4, y: 0.5, z: z + Math.sin(a) * 1.4, vx: 0, vy: 3.5 + Math.random() * 4, vz: 0, color: '#baffda', colorTo: '#22c55e', kind: 'glow', life: 0.65, startScale: 0.62, endScale: 0.1, gravity: -2, additive: true });
      }
    } else if (low.includes('blink') || low.includes('warp')) {
      this.spawnRing(x, y, z, color, 0.3, 4.0, 0.32, true);
      for (let i = 0; i < 14; i++) {
        this.spawnParticle({ x, y, z, vx: (Math.random() - 0.5) * 10, vy: (Math.random() - 0.5) * 10, vz: (Math.random() - 0.5) * 10, color: '#ffffff', colorTo: '#38e8ff', kind: 'spark', life: 0.28, startScale: 0.52, endScale: 0.05, gravity: 0, additive: true });
      }
    } else if (low.includes('overdrive') || low.includes('surge')) {
      this.spawnRing(x, 0.28, z, '#ff7338', 0.5, 6.0, 0.45, false);
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        this.spawnParticle({ x, y: y - 0.6, z, vx: Math.cos(a) * 8, vy: 5 + Math.random() * 4, vz: Math.sin(a) * 8, color: '#fff3b0', colorTo: '#ff6a1a', kind: 'flame', life: 0.38, startScale: 0.78, endScale: 0.12, gravity: 4, additive: true });
      }
    } else if (low.includes('radar') || low.includes('scan') || low.includes('sweep') || low.includes('sonar') || low.includes('ping') || low.includes('lock')) {
      this.spawnRing(x, 0.35, z, color, 0.8, 30, 0.76, false);
    } else {
      this.spawnRing(x, 0.3, z, color, 0.5, 5.4, 0.42, false);
    }
  }

  createProjectileVisual(kind: string, color: string): THREE.Object3D {
    const g = new THREE.Group();
    const glowMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.96 });
    const coreMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    const haloMat = new THREE.MeshBasicMaterial({
      color, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false
    });

    if (kind === 'disc') {
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.08, 20), glowMat);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.08, 8, 20), coreMat);
      ring.rotation.x = Math.PI / 2;
      g.add(disc, ring);
    } else if (kind === 'bomb') {
      const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.46, 2), new THREE.MeshStandardMaterial({ color: '#1e1b4b', emissive: '#9333ea', emissiveIntensity: 1.7, metalness: 0.55, roughness: 0.2 }));
      const shell = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.09, 10, 24), glowMat);
      shell.rotation.x = Math.PI / 2;
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.06, 8, 22), coreMat);
      band.rotation.y = Math.PI / 3;
      const halo = new THREE.Mesh(new THREE.SphereGeometry(0.84, 14, 10), haloMat);
      g.add(halo, core, shell, band);
    } else if (kind === 'rocket') {
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.92, 10), new THREE.MeshStandardMaterial({ color: '#e2eaf2', metalness: 0.65, roughness: 0.28 }));
      body.rotation.x = Math.PI / 2;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.34, 10), glowMat);
      tip.rotation.x = Math.PI / 2;
      tip.position.z = 0.6;
      const exhaust = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.9, 8), new THREE.MeshBasicMaterial({ color: '#ffbb4d', transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
      exhaust.rotation.x = -Math.PI / 2;
      exhaust.position.z = -0.88;
      g.add(body, tip, exhaust);
    } else if (kind === 'cryo') {
      const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), glowMat);
      shard.scale.set(0.65, 0.65, 2.2);
      const halo = new THREE.Mesh(new THREE.OctahedronGeometry(0.46, 0), haloMat);
      halo.scale.set(0.7, 0.7, 2.5);
      g.add(shard, halo);
    } else if (kind === 'blade' || kind === 'hammer' || kind === 'shock' || kind === 'punch' || kind === 'ram') {
      const arc = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.12, 8, 20, Math.PI * 0.72), glowMat);
      arc.rotation.x = Math.PI / 2;
      arc.rotation.z = -Math.PI * 0.36;
      g.add(arc);
    } else if (kind === 'gravity') {
      const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.36, 1), glowMat);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.05, 8, 20), haloMat);
      ring.rotation.x = Math.PI / 2;
      g.add(orb, ring);
    } else if (kind === 'sonic') {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.09, 8, 22), glowMat);
      g.add(ring);
    } else if (kind === 'burst') {
      const tracer = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.55, 6), coreMat);
      tracer.rotation.x = Math.PI / 2;
      const trail = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.06, 2.2, 6), haloMat);
      trail.rotation.x = Math.PI / 2;
      trail.position.z = -0.35;
      g.add(trail, tracer);
    } else {
      const core = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.78, 4, 8), coreMat);
      core.rotation.x = Math.PI / 2;
      const aura = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 1.15, 4, 8), haloMat);
      aura.rotation.x = Math.PI / 2;
      aura.position.z = -0.18;
      g.add(aura, core);
    }
    return g;
  }

  emitMovementTrail(x: number, y: number, z: number, vx: number, vz: number, surface: string, boosting: boolean, airborne: boolean, dt: number) {
    this.trailTimer += dt;
    if (this.trailTimer < 0.036) return;
    this.trailTimer = 0;

    const spd = Math.hypot(vx, vz);
    if (spd < 3.5 && !airborne && !boosting) return;

    if (boosting || airborne) {
      // Thruster flame + warm/cyan exhaust smoke!
      this.spawnParticle({
        x: x + (Math.random() - 0.5) * 0.7,
        y: y + (airborne ? 1.6 : 1.9),
        z: z + (Math.random() - 0.5) * 0.7,
        vx: -vx * 0.14 + (Math.random() - 0.5) * 1.4,
        vy: -3.2 - Math.random() * 2.0,
        vz: -vz * 0.14 + (Math.random() - 0.5) * 1.4,
        color: boosting ? '#fff3b8' : '#7ae8ff',
        colorTo: boosting ? '#38bdf8' : '#0ea5e9',
        kind: 'flame', life: 0.2, startScale: boosting ? 0.95 : 0.65, endScale: 0.12, gravity: 0, additive: true
      });
      this.spawnParticle({
        x: x + (Math.random() - 0.5) * 0.8,
        y: y + (airborne ? 1.0 : 1.3),
        z: z + (Math.random() - 0.5) * 0.8,
        vx: -vx * 0.08 + (Math.random() - 0.5) * 1.2,
        vy: -0.9,
        vz: -vz * 0.08 + (Math.random() - 0.5) * 1.2,
        color: '#cbd5e1', colorTo: '#64748b',
        kind: 'smoke', life: 0.42, startScale: 0.55, endScale: 1.8, startOpacity: 0.3, gravity: -1, additive: false
      });
    } else {
      const dustCol = surface === 'ice' ? '#dff6ff' : surface === 'volcanic' ? '#a67b63' : surface === 'hydro' ? '#8ceeff' : '#b2bcc9';
      this.spawnParticle({
        x: x + (Math.random() - 0.5) * 1.1,
        y: y + 0.22,
        z: z + (Math.random() - 0.5) * 1.1,
        vx: -vx * 0.16 + (Math.random() - 0.5) * 1.4,
        vy: 0.8 + Math.random() * 1.3,
        vz: -vz * 0.16 + (Math.random() - 0.5) * 1.4,
        color: dustCol, colorTo: '#475569',
        kind: surface === 'ice' || surface === 'hydro' ? 'mist' : 'smoke',
        life: 0.46, startScale: 0.55, endScale: 1.65, startOpacity: 0.36, gravity: -0.5, additive: false
      });
    }
  }

  update(dt: number) {
    for (const p of this.particles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        p.sprite.visible = false;
        continue;
      }
      const u = 1 - p.life / p.maxLife;
      const dragF = Math.pow(p.drag, dt * 60);
      p.vx *= dragF;
      p.vz *= dragF;
      p.vy -= p.gravity * dt;
      p.sprite.position.x += p.vx * dt;
      p.sprite.position.y += p.vy * dt;
      p.sprite.position.z += p.vz * dt;
      if (p.bounceY !== undefined && p.sprite.position.y < p.bounceY && p.vy < 0) {
        p.sprite.position.y = p.bounceY;
        p.vy = -p.vy * 0.42;
        p.vx *= 0.72;
        p.vz *= 0.72;
      }
      const sc = THREE.MathUtils.lerp(p.startScale, p.endScale, u);
      p.sprite.scale.set(Math.max(0.01, sc * p.aspect), Math.max(0.01, sc), 1);
      const mat = p.sprite.material as THREE.SpriteMaterial;
      if (p.alignVel) {
        mat.rotation = Math.atan2(p.vy, Math.hypot(p.vx, p.vz) || 0.001);
      } else {
        mat.rotation += p.spin * dt;
      }
      this.tmpColor.copy(p.colorFrom).lerp(p.colorTo, u);
      mat.color.copy(this.tmpColor);
      mat.opacity = Math.max(0, p.startOpacity * (1 - u * u));
    }

    for (const r of this.rings) {
      if (!r.active) continue;
      r.life -= dt;
      if (r.life <= 0) {
        r.active = false;
        r.mesh.visible = false;
        continue;
      }
      const u = 1 - r.life / r.maxLife;
      const rad = THREE.MathUtils.lerp(r.startR, r.endR, 1 - Math.pow(1 - u, 2.2));
      r.mesh.scale.setScalar(rad);
      (r.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - u) * r.startOpacity;
    }

    for (const c of this.cones) {
      if (!c.active) continue;
      c.life -= dt;
      if (c.life <= 0) {
        c.active = false;
        c.mesh.visible = false;
        continue;
      }
      const pct = c.life / c.maxLife;
      (c.mesh.material as THREE.MeshBasicMaterial).opacity = pct * 0.88;
    }

    for (const b of this.beams) {
      if (!b.active) continue;
      b.life -= dt;
      if (b.life <= 0) {
        b.active = false;
        b.group.visible = false;
        continue;
      }
      const pct = b.life / b.maxLife;
      (b.core.material as THREE.MeshBasicMaterial).opacity = pct;
      (b.halo.material as THREE.MeshBasicMaterial).opacity = pct * 0.62;
    }
  }

  dispose() {
    for (const p of this.particles) { this.scene.remove(p.sprite); (p.sprite.material as THREE.Material).dispose(); }
    for (const r of this.rings) { this.scene.remove(r.mesh); (r.mesh.material as THREE.Material).dispose(); }
    for (const c of this.cones) { this.scene.remove(c.mesh); (c.mesh.material as THREE.Material).dispose(); }
    for (const b of this.beams) {
      this.scene.remove(b.group);
      (b.core.material as THREE.Material).dispose();
      (b.halo.material as THREE.Material).dispose();
    }
    this.texs.glow.dispose();
    this.texs.smoke.dispose();
    this.texs.spark.dispose();
    this.texs.flame.dispose();
    this.texs.mist.dispose();
    this.sharedRing.dispose();
    this.sharedBeamGeo.dispose();
    this.sharedConeGeo.dispose();
  }
}
