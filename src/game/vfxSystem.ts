import * as THREE from 'three';

/**
 * Pooled Sci-Fi Combat, Movement, Impact & Ability VFX System for MECHFORGE.
 * Visual-only upgrade: NEVER modifies combat math, hitboxes, speed, or cooldowns.
 * Uses instanced/pooled sprites, elongated tracers, glowing beams, energy rings,
 * sparks, smoke puffs, cryo crystals, shockwaves, and ability fields.
 */

interface Particle {
  mesh: THREE.Mesh;
  active: boolean;
  life: number;
  maxLife: number;
  vx: number;
  vy: number;
  vz: number;
  gravity: number;
  startScale: number;
  endScale: number;
  fade: boolean;
  spin: number;
}

interface RingVfx {
  mesh: THREE.Mesh;
  active: boolean;
  life: number;
  maxLife: number;
  startR: number;
  endR: number;
  vertical?: boolean;
}

interface BeamVfx {
  group: THREE.Group;
  core: THREE.Mesh;
  halo: THREE.Mesh;
  active: boolean;
  life: number;
  maxLife: number;
}

export class CombatVfxSystem {
  private scene: THREE.Scene;
  private particles: Particle[] = [];
  private rings: RingVfx[] = [];
  private beams: BeamVfx[] = [];
  private maxParticles: number;
  private sharedBox: THREE.BufferGeometry;
  private sharedOct: THREE.BufferGeometry;
  private sharedRing: THREE.BufferGeometry;
  private sharedBeamGeo: THREE.BufferGeometry;
  private sharedSphere: THREE.BufferGeometry;
  private trailTimer = 0;

  constructor(scene: THREE.Scene, quality: 'high' | 'medium' | 'low', reducedEffects: boolean) {
    this.scene = scene;
    this.maxParticles = reducedEffects ? 42 : quality === 'high' ? 180 : quality === 'medium' ? 110 : 60;

    this.sharedBox = new THREE.BoxGeometry(0.18, 0.18, 0.18);
    this.sharedOct = new THREE.OctahedronGeometry(0.18, 0);
    this.sharedRing = new THREE.RingGeometry(0.68, 1.0, 32);
    this.sharedBeamGeo = new THREE.CylinderGeometry(1, 1, 1, 10, 1, true);
    this.sharedBeamGeo.rotateX(Math.PI / 2);
    this.sharedSphere = new THREE.SphereGeometry(0.22, 8, 8);

    // Pre-warm reusable particle pool
    for (let i = 0; i < this.maxParticles; i++) {
      const geo = i % 3 === 0 ? this.sharedOct : i % 3 === 1 ? this.sharedBox : this.sharedSphere;
      const mat = new THREE.MeshBasicMaterial({
        color: '#ffffff',
        transparent: true,
        opacity: 1,
        depthWrite: false
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.particles.push({
        mesh, active: false, life: 0, maxLife: 0.3,
        vx: 0, vy: 0, vz: 0, gravity: 18,
        startScale: 1, endScale: 0.1, fade: true, spin: 0
      });
    }

    // Pre-warm reusable shockwave/ability rings
    for (let i = 0; i < 20; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: '#38d8ff',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
        depthWrite: false
      });
      const mesh = new THREE.Mesh(this.sharedRing, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.rings.push({ mesh, active: false, life: 0, maxLife: 0.4, startR: 0.5, endR: 5 });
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
          opacity: 0.55,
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

  private getParticle(): Particle | null {
    return this.particles.find((p) => !p.active) ?? this.particles[0] ?? null;
  }

  spawnParticle(opts: {
    x: number; y: number; z: number;
    vx: number; vy: number; vz: number;
    color: string; life: number;
    startScale?: number; endScale?: number;
    gravity?: number; spin?: number;
    additive?: boolean;
  }) {
    const p = this.getParticle();
    if (!p) return;
    p.active = true;
    p.life = opts.life;
    p.maxLife = opts.life;
    p.vx = opts.vx;
    p.vy = opts.vy;
    p.vz = opts.vz;
    p.gravity = opts.gravity ?? 16;
    p.startScale = opts.startScale ?? 1;
    p.endScale = opts.endScale ?? 0.08;
    p.spin = opts.spin ?? 4;
    p.mesh.position.set(opts.x, opts.y, opts.z);
    p.mesh.scale.setScalar(p.startScale);
    const mat = p.mesh.material as THREE.MeshBasicMaterial;
    mat.color.set(opts.color);
    mat.opacity = 1;
    mat.blending = opts.additive ? THREE.AdditiveBlending : THREE.NormalBlending;
    p.mesh.visible = true;
  }

  spawnRing(x: number, y: number, z: number, color: string, startR: number, endR: number, duration = 0.42, vertical = false) {
    const r = this.rings.find((it) => !it.active) ?? this.rings[0];
    if (!r) return;
    r.active = true;
    r.life = duration;
    r.maxLife = duration;
    r.startR = startR;
    r.endR = endR;
    r.vertical = vertical;
    r.mesh.position.set(x, y, z);
    r.mesh.rotation.set(vertical ? 0 : -Math.PI / 2, 0, 0);
    r.mesh.scale.setScalar(startR);
    const mat = r.mesh.material as THREE.MeshBasicMaterial;
    mat.color.set(color);
    mat.opacity = 0.92;
    mat.blending = THREE.AdditiveBlending;
    r.mesh.visible = true;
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
    b.core.scale.set(width * 0.55, width * 0.55, len);
    b.halo.scale.set(width * 1.85, width * 1.85, len);
    (b.halo.material as THREE.MeshBasicMaterial).color.set(color);
    (b.core.material as THREE.MeshBasicMaterial).opacity = 1;
    (b.halo.material as THREE.MeshBasicMaterial).opacity = 0.62;
    b.group.visible = true;

    // Traveling sparks along the beam + muzzle & impact flashes
    this.spawnMuzzleFlash(sx, sy, sz, color, 1.15);
    this.spawnRing(tx, ty, tz, color, 0.2, 1.6, 0.22, true);
    for (let i = 0; i < 4; i++) {
      const f = (i + 1) / 5;
      this.spawnParticle({
        x: THREE.MathUtils.lerp(sx, tx, f),
        y: THREE.MathUtils.lerp(sy, ty, f),
        z: THREE.MathUtils.lerp(sz, tz, f),
        vx: (Math.random() - 0.5) * 4,
        vy: 1 + Math.random() * 3,
        vz: (Math.random() - 0.5) * 4,
        color,
        life: 0.22,
        startScale: 0.85,
        endScale: 0.05,
        gravity: 2,
        additive: true
      });
    }
  }

  spawnMuzzleFlash(x: number, y: number, z: number, color: string, scale = 1.0) {
    this.spawnParticle({
      x, y, z, vx: 0, vy: 0, vz: 0,
      color: '#ffffff', life: 0.08, startScale: 1.6 * scale, endScale: 0.2, gravity: 0, additive: true
    });
    for (let i = 0; i < 4; i++) {
      this.spawnParticle({
        x, y, z,
        vx: (Math.random() - 0.5) * 9,
        vy: (Math.random() - 0.2) * 6,
        vz: (Math.random() - 0.5) * 9,
        color,
        life: 0.16 + Math.random() * 0.1,
        startScale: 0.75 * scale,
        endScale: 0.05,
        gravity: 10,
        additive: true
      });
    }
  }

  spawnImpact(x: number, y: number, z: number, color: string, surface: string, count = 7) {
    const surfaceCol =
      surface === 'ice' ? '#c8f2ff'
      : surface === 'volcanic' ? '#ff7b24'
      : surface === 'hydro' ? '#70f0ff'
      : surface === 'electric' ? '#5ae8ff'
      : '#ffd278';

    this.spawnRing(x, y, z, color, 0.25, 1.85, 0.24, false);
    for (let i = 0; i < count; i++) {
      const sp = 5 + Math.random() * 11;
      const a = Math.random() * Math.PI * 2;
      this.spawnParticle({
        x, y, z,
        vx: Math.cos(a) * sp,
        vy: 2.5 + Math.random() * 9,
        vz: Math.sin(a) * sp,
        color: i % 2 === 0 ? color : surfaceCol,
        life: 0.26 + Math.random() * 0.22,
        startScale: 0.8 + Math.random() * 0.5,
        endScale: 0.05,
        gravity: surface === 'hydro' ? 8 : 22,
        additive: true
      });
    }
  }

  spawnExplosion(x: number, y: number, z: number, color: string, radius = 5, count = 14) {
    this.spawnRing(x, Math.max(0.18, y), z, color, 0.5, radius * 1.15, 0.45, false);
    this.spawnRing(x, Math.max(0.5, y), z, '#fff4d6', 0.3, radius * 0.72, 0.28, true);
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 4 + Math.random() * 15;
      const isSmoke = i % 3 === 0;
      this.spawnParticle({
        x, y, z,
        vx: Math.cos(a) * sp * (isSmoke ? 0.45 : 1),
        vy: isSmoke ? 3 + Math.random() * 5 : 4 + Math.random() * 12,
        vz: Math.sin(a) * sp * (isSmoke ? 0.45 : 1),
        color: isSmoke ? '#586475' : i % 2 === 0 ? color : '#ffe082',
        life: isSmoke ? 0.65 : 0.36 + Math.random() * 0.24,
        startScale: isSmoke ? 2.2 : 1.15,
        endScale: isSmoke ? 3.8 : 0.08,
        gravity: isSmoke ? -2.5 : 22,
        additive: !isSmoke
      });
    }
  }

  spawnAbilityFx(x: number, y: number, z: number, color: string, label = '') {
    const low = label.toLowerCase();
    if (low.includes('emp') || low.includes('disrupt')) {
      this.spawnRing(x, 0.45, z, '#56e8ff', 0.6, 14, 0.55, false);
      this.spawnRing(x, y + 0.4, z, '#aef6ff', 0.4, 9, 0.42, true);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        this.spawnParticle({ x, y, z, vx: Math.cos(a) * 14, vy: 2 + Math.random() * 4, vz: Math.sin(a) * 14, color: '#68ecff', life: 0.35, startScale: 1.0, endScale: 0.1, gravity: 0, additive: true });
      }
    } else if (low.includes('repair') || low.includes('mend') || low.includes('nanite')) {
      this.spawnRing(x, 0.25, z, '#42f09a', 0.5, 4.2, 0.55, false);
      for (let i = 0; i < 10; i++) {
        const a = Math.random() * Math.PI * 2;
        this.spawnParticle({ x: x + Math.cos(a) * 1.4, y: 0.5, z: z + Math.sin(a) * 1.4, vx: 0, vy: 3.5 + Math.random() * 3.5, vz: 0, color: '#58f5a8', life: 0.65, startScale: 0.8, endScale: 0.1, gravity: -2, additive: true });
      }
    } else if (low.includes('blink') || low.includes('warp')) {
      this.spawnRing(x, y, z, color, 0.3, 3.8, 0.32, true);
      for (let i = 0; i < 10; i++) {
        this.spawnParticle({ x, y, z, vx: (Math.random() - 0.5) * 9, vy: (Math.random() - 0.5) * 9, vz: (Math.random() - 0.5) * 9, color: '#8ef5ff', life: 0.28, startScale: 0.9, endScale: 0.05, gravity: 0, additive: true });
      }
    } else if (low.includes('overdrive') || low.includes('surge')) {
      this.spawnRing(x, 0.28, z, '#ff7338', 0.5, 5.5, 0.45, false);
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        this.spawnParticle({ x, y: y - 0.6, z, vx: Math.cos(a) * 7, vy: 5 + Math.random() * 4, vz: Math.sin(a) * 7, color: '#ffb84d', life: 0.38, startScale: 0.95, endScale: 0.1, gravity: 4, additive: true });
      }
    } else if (low.includes('radar') || low.includes('scan') || low.includes('sweep') || low.includes('sonar') || low.includes('ping') || low.includes('lock')) {
      this.spawnRing(x, 0.35, z, color, 0.8, 28, 0.72, false);
    } else {
      this.spawnRing(x, 0.3, z, color, 0.5, 5.2, 0.42, false);
    }
  }

  /**
   * Builds a visually distinct projectile mesh for each weapon kind (NO generic round balls!).
   */
  createProjectileVisual(kind: string, color: string): THREE.Object3D {
    const g = new THREE.Group();
    const glowMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95 });
    const coreMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    const haloMat = new THREE.MeshBasicMaterial({
      color, transparent: true, opacity: 0.38, blending: THREE.AdditiveBlending, depthWrite: false
    });

    if (kind === 'disc') {
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.08, 20), glowMat);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.08, 8, 20), coreMat);
      ring.rotation.x = Math.PI / 2;
      g.add(disc, ring);
    } else if (kind === 'rocket') {
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.92, 10), new THREE.MeshStandardMaterial({ color: '#e2eaf2', metalness: 0.6, roughness: 0.3 }));
      body.rotation.x = Math.PI / 2;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.34, 10), glowMat);
      tip.rotation.x = Math.PI / 2;
      tip.position.z = 0.6;
      const exhaust = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.72, 8), haloMat);
      exhaust.rotation.x = -Math.PI / 2;
      exhaust.position.z = -0.82;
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
      // Elongated high-velocity kinetic tracer bolt
      const tracer = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.55, 6), coreMat);
      tracer.rotation.x = Math.PI / 2;
      const trail = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.06, 2.2, 6), haloMat);
      trail.rotation.x = Math.PI / 2;
      trail.position.z = -0.35;
      g.add(trail, tracer);
    } else {
      // Sleek elongated energy bolt (pulse / arc / drone / beam pulse)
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
    if (this.trailTimer < 0.045) return;
    this.trailTimer = 0;

    const spd = Math.hypot(vx, vz);
    if (spd < 3.5 && !airborne && !boosting) return;

    const col = boosting ? '#4fe8ff'
      : airborne ? '#82d8ff'
      : surface === 'ice' ? '#d8f4ff'
      : surface === 'volcanic' ? '#ff9640'
      : surface === 'hydro' ? '#7cefff'
      : '#b8c4d4';

    this.spawnParticle({
      x: x + (Math.random() - 0.5) * 0.8,
      y: y + (airborne ? 0.3 : 0.16),
      z: z + (Math.random() - 0.5) * 0.8,
      vx: -vx * 0.18 + (Math.random() - 0.5) * 1.4,
      vy: boosting || airborne ? -0.6 : 0.8 + Math.random() * 1.2,
      vz: -vz * 0.18 + (Math.random() - 0.5) * 1.4,
      color: col,
      life: boosting ? 0.28 : 0.34,
      startScale: boosting ? 1.1 : 0.72,
      endScale: boosting ? 0.1 : 1.4,
      gravity: boosting ? 0 : -1.5,
      additive: boosting || airborne
    });
  }

  update(dt: number) {
    for (const p of this.particles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }
      const u = 1 - p.life / p.maxLife;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.vy -= p.gravity * dt;
      p.mesh.rotation.x += p.spin * dt;
      p.mesh.rotation.y += p.spin * dt * 0.7;
      const sc = THREE.MathUtils.lerp(p.startScale, p.endScale, u);
      p.mesh.scale.setScalar(Math.max(0.01, sc));
      (p.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - u);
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
      const rad = THREE.MathUtils.lerp(r.startR, r.endR, 1 - Math.pow(1 - u, 2));
      r.mesh.scale.setScalar(rad);
      (r.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - u) * 0.9;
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
    for (const p of this.particles) { this.scene.remove(p.mesh); (p.mesh.material as THREE.Material).dispose(); }
    for (const r of this.rings) { this.scene.remove(r.mesh); (r.mesh.material as THREE.Material).dispose(); }
    for (const b of this.beams) {
      this.scene.remove(b.group);
      (b.core.material as THREE.Material).dispose();
      (b.halo.material as THREE.Material).dispose();
    }
    this.sharedBox.dispose();
    this.sharedOct.dispose();
    this.sharedRing.dispose();
    this.sharedBeamGeo.dispose();
    this.sharedSphere.dispose();
  }
}
