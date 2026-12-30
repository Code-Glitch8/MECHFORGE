/**
 * MECHFORGE Manual Combat & Physics Simulation
 * - 100% direct player control (NO autonomous fighting AI!).
 * - Used directly for Practice Mode (with destructible training targets & hazard demos)
 *   and provides shared types/constants for server-authoritative 1v1 & 1v1v1v1 FFA matches.
 */

import { getArena } from './arenas';
import { getComponent } from './catalog';
import { computeRobotStats, ensureAbilitySlots, getTuningVal } from './stats';
import type {
  AbilityDef,
  ArenaDef,
  ArenaId,
  ComponentDef,
  InstalledPart,
  RobotDesign,
  RobotStats
} from './types';

export interface PlayerInputState {
  forward: number; // -1..1
  strafe: number;  // -1..1
  yaw: number;     // camera aim yaw in radians
  pitch: number;   // camera aim pitch in radians (-0.55..0.55)
  firePrimary: boolean;
  fireSecondary: boolean;
  jump: boolean;
  boost: boolean;
  ability1: boolean;
  ability2: boolean;
  ability3: boolean;
  ability4: boolean;
}

export interface CombatEvent {
  kind: 'beam' | 'explosion' | 'hit' | 'shockwave' | 'harpoon' | 'blink' | 'special' | 'muzzle' | 'eliminated' | 'log';
  x: number;
  y: number;
  z: number;
  tx?: number;
  ty?: number;
  tz?: number;
  color: string;
  radius?: number;
  text?: string;
  actorId?: string;
}

export interface CombatActor {
  id: string;
  name: string;
  design: RobotDesign;
  stats: RobotStats;
  color: string;
  isDummy?: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  facing: number;
  aimPitch: number;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  energy: number;
  maxEnergy: number;
  heat: number;
  overheated: boolean;
  alive: boolean;
  ringOut: boolean;
  spawnProtect: number;
  stunTimer: number;
  slowTimer: number;
  empTimer: number;
  stealthTimer: number;
  overdriveTimer: number;
  phaseTimer: number;
  stabilizerTimer: number;
  anchorTimer: number;
  radarScanTimer: number;
  boostActive: boolean;
  primaryWeapon: { part: InstalledPart; def: ComponentDef } | null;
  secondaryWeapon: { part: InstalledPart; def: ComponentDef } | null;
  primaryCd: number;
  primaryMaxCd: number;
  secondaryCd: number;
  secondaryMaxCd: number;
  jumpCd: number;
  abilities: (AbilityDef | null)[]; // slots 1..4 (Q/E/R/F)
  abilityCds: number[];
  abilityMaxCds: number[];
  recoil: number;
  kills: number;
  damageDealt: number;
  damageTaken: number;
  lastHitBy: string | null;
  score: number;
}

export interface CombatProjectile {
  id: number;
  ownerId: string;
  kind: string;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  damage: number;
  life: number;
  color: string;
  bounces: number;
  aoeRadius: number;
  pierceShield?: boolean;
}

export interface CombatField {
  id: number;
  ownerId: string;
  kind: 'gravity' | 'cryo' | 'decoy';
  x: number;
  z: number;
  radius: number;
  life: number;
  strength: number;
}

export interface HazardRuntimeState {
  phase: 'idle' | 'telegraph' | 'active';
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

export class PracticeSimulation {
  public arena: ArenaDef;
  public player: CombatActor;
  public dummies: CombatActor[] = [];
  public projectiles: CombatProjectile[] = [];
  public fields: CombatField[] = [];
  public events: CombatEvent[] = [];
  public hazardStates: Record<string, HazardRuntimeState> = {};
  public rotorAngles: Record<string, number> = {};
  public elapsed = 0;
  private nextId = 1;

  constructor(playerDesign: RobotDesign, playerName: string, arenaId: ArenaId) {
    this.arena = getArena(arenaId);
    const sp = this.arena.spawns[0];
    this.player = createActor('local_player', playerName, playerDesign, '#38bdf8', sp.x, sp.y, sp.z, sp.facing);

    // Spawn 3 non-combat training target dummies (1 stationary, 2 gently patrolling rail)
    const dummyTargets: [number, number, string, string][] = [
      [0, -14, 'TARGET-A (Armor Dummy)', '#e69d1e'],
      [14, 0, 'TARGET-B (Moving)', '#f07148'],
      [-14, 12, 'TARGET-C (Shielded)', '#58d68d']
    ];
    for (let i = 0; i < dummyTargets.length; i++) {
      const [dx, dz, label, col] = dummyTargets[i];
      const dDesign: RobotDesign = JSON.parse(JSON.stringify(playerDesign));
      dDesign.name = label;
      dDesign.primaryColor = '#3a424d';
      dDesign.accentColor = col;
      const d = createActor(`dummy_${i}`, label, dDesign, col, dx, 0, dz, 0);
      d.isDummy = true;
      d.maxHp = i === 0 ? 1200 : 800;
      d.hp = d.maxHp;
      d.maxShield = i === 2 ? 320 : 0;
      d.shield = d.maxShield;
      d.spawnProtect = 0;
      this.dummies.push(d);
    }
  }

  public getAllActors(): CombatActor[] {
    return [this.player, ...this.dummies];
  }

  public consumeEvents(): CombatEvent[] {
    const out = this.events;
    this.events = [];
    return out;
  }

  public resetPractice() {
    const sp = this.arena.spawns[0];
    this.player.x = sp.x;
    this.player.y = this.player.stats.canFly ? 2.2 : 0;
    this.player.z = sp.z;
    this.player.vx = this.player.vy = this.player.vz = 0;
    this.player.hp = this.player.maxHp;
    this.player.shield = this.player.maxShield;
    this.player.energy = this.player.maxEnergy;
    this.player.heat = 0;
    this.player.overheated = false;
    this.player.alive = true;
    this.player.ringOut = false;
    this.dummies.forEach((d) => {
      d.hp = d.maxHp;
      d.shield = d.maxShield;
      d.alive = true;
    });
  }

  public step(dt: number, input: PlayerInputState) {
    this.elapsed += dt;

    // Update arena hazards (idle -> telegraph -> active)
    for (const hz of this.arena.hazards) {
      if (!hz.period) {
        this.hazardStates[hz.id] = { phase: 'active' };
      } else {
        const mod = this.elapsed % hz.period;
        const activeStart = hz.period * 0.55;
        const teleStart = activeStart - (hz.telegraph ?? 1.5);
        const phase = mod >= activeStart ? 'active' : mod >= teleStart ? 'telegraph' : 'idle';
        this.hazardStates[hz.id] = { phase };
      }
    }

    // Update rotating barriers
    for (const obs of this.arena.obstacles) {
      if (obs.kind === 'rotor') {
        this.rotorAngles[obs.id] = (this.rotorAngles[obs.id] ?? 0) + (obs.rotSpeed ?? 0.45) * dt;
      }
    }

    // Update player with direct manual input
    updateActorTimers(this.player, dt);
    applyManualControl(this.player, input, this.arena, this.hazardStates, dt, this.events, this.projectiles, this.fields, () => this.nextId++);

    // Update target dummies (NO attacking AI — strictly targets for testing weapons/aim/damage)
    for (let i = 0; i < this.dummies.length; i++) {
      const d = this.dummies[i];
      if (!d.alive) {
        // Respawn dummy after 2s for uninterrupted testing
        d.jumpCd += dt;
        if (d.jumpCd > 2.2) {
          d.jumpCd = 0;
          d.hp = d.maxHp;
          d.shield = d.maxShield;
          d.alive = true;
        }
        continue;
      }
      if (i === 1) {
        d.x = 14 + Math.sin(this.elapsed * 1.1) * 5;
        d.z = Math.cos(this.elapsed * 0.8) * 6;
      }
      d.y = Math.max(0, d.y + d.vy * dt);
      if (d.y > 0) d.vy -= 24 * dt;
      else { d.y = 0; d.vy = 0; }
      d.vx *= 0.88;
      d.vz *= 0.88;
      d.x = clamp(d.x + d.vx * dt, -this.arena.radius + 3, this.arena.radius - 3);
      d.z = clamp(d.z + d.vz * dt, -this.arena.radius + 3, this.arena.radius - 3);
    }

    // Projectiles & fields
    stepProjectilesAndFields(
      this.projectiles,
      this.fields,
      this.getAllActors(),
      this.arena,
      dt,
      this.events
    );
  }
}

export function createActor(
  id: string,
  name: string,
  design: RobotDesign,
  color: string,
  x: number,
  y: number,
  z: number,
  facing: number
): CombatActor {
  const stats = computeRobotStats(design);
  const slots = ensureAbilitySlots(design);
  const primaryPart = design.parts.find((p) => p.slotRole === 'primary') ?? design.parts.find((p) => getComponent(p.componentId).category === 'weapon') ?? null;
  const secondaryPart = design.parts.find((p) => p.slotRole === 'secondary' && p.uid !== primaryPart?.uid) ?? null;

  const primaryWeapon = primaryPart ? { part: primaryPart, def: getComponent(primaryPart.componentId) } : null;
  const secondaryWeapon = secondaryPart ? { part: secondaryPart, def: getComponent(secondaryPart.componentId) } : null;

  const abilitiesMap = new Map(stats.availableAbilities.map((a) => [a.id, a]));
  const abilities: (AbilityDef | null)[] = [
    slots.slot1 ? abilitiesMap.get(slots.slot1) ?? null : null,
    slots.slot2 ? abilitiesMap.get(slots.slot2) ?? null : null,
    slots.slot3 ? abilitiesMap.get(slots.slot3) ?? null : null,
    slots.slot4 ? abilitiesMap.get(slots.slot4) ?? null : null
  ];

  const abMaxCds = abilities.map((a) => (a ? Math.max(1.5, a.cooldown * stats.modifiers.abilityCooldownMult) : 0));

  return {
    id,
    name,
    design,
    stats,
    color,
    x,
    y: stats.canFly ? Math.max(y, 2.2) : y,
    z,
    vx: 0,
    vy: 0,
    vz: 0,
    facing,
    aimPitch: 0,
    hp: stats.coreDurability,
    maxHp: stats.coreDurability,
    shield: stats.maxShield,
    maxShield: stats.maxShield,
    energy: stats.energyCapacity,
    maxEnergy: stats.energyCapacity,
    heat: 0,
    overheated: false,
    alive: true,
    ringOut: false,
    spawnProtect: 2.5,
    stunTimer: 0,
    slowTimer: 0,
    empTimer: 0,
    stealthTimer: 0,
    overdriveTimer: 0,
    phaseTimer: 0,
    stabilizerTimer: 0,
    anchorTimer: 0,
    radarScanTimer: 0,
    boostActive: false,
    primaryWeapon,
    secondaryWeapon,
    primaryCd: 0,
    primaryMaxCd: primaryWeapon?.def.cooldown ?? 1.0,
    secondaryCd: 0,
    secondaryMaxCd: secondaryWeapon?.def.cooldown ?? 1.4,
    jumpCd: 0,
    abilities,
    abilityCds: [0, 0, 0, 0],
    abilityMaxCds: abMaxCds,
    recoil: 0,
    kills: 0,
    damageDealt: 0,
    damageTaken: 0,
    lastHitBy: null,
    score: 0
  };
}

function updateActorTimers(a: CombatActor, dt: number) {
  a.spawnProtect = Math.max(0, a.spawnProtect - dt);
  a.stunTimer = Math.max(0, a.stunTimer - dt);
  a.slowTimer = Math.max(0, a.slowTimer - dt);
  a.empTimer = Math.max(0, a.empTimer - dt);
  a.stealthTimer = Math.max(0, a.stealthTimer - dt);
  a.overdriveTimer = Math.max(0, a.overdriveTimer - dt);
  a.phaseTimer = Math.max(0, a.phaseTimer - dt);
  a.stabilizerTimer = Math.max(0, a.stabilizerTimer - dt);
  a.anchorTimer = Math.max(0, a.anchorTimer - dt);
  a.radarScanTimer = Math.max(0, a.radarScanTimer - dt);
  a.jumpCd = Math.max(0, a.jumpCd - dt);
  const cdRate = a.overdriveTimer > 0 ? 1.45 : a.empTimer > 0 ? 0.45 : 1;
  a.primaryCd = Math.max(0, a.primaryCd - dt * cdRate);
  a.secondaryCd = Math.max(0, a.secondaryCd - dt * cdRate);
  for (let i = 0; i < 4; i++) a.abilityCds[i] = Math.max(0, a.abilityCds[i] - dt * cdRate);
  a.recoil = Math.max(0, a.recoil - dt * 5 * (1 / a.stats.modifiers.recoilMult));

  // Energy regen
  const regen = a.stats.energyRegen * (a.overdriveTimer > 0 ? 1.35 : 1);
  a.energy = Math.min(a.maxEnergy, a.energy + regen * dt);

  // Cooling
  const cool = a.stats.coolingEfficiency * 0.65;
  a.heat = Math.max(0, a.heat - cool * dt);
  if (a.overheated && a.heat < 30) a.overheated = false;
}

function applyManualControl(
  a: CombatActor,
  input: PlayerInputState,
  arena: ArenaDef,
  hazardStates: Record<string, HazardRuntimeState>,
  dt: number,
  events: CombatEvent[],
  projectiles: CombatProjectile[],
  fields: CombatField[],
  nextId: () => number
) {
  if (!a.alive) return;

  a.facing = input.yaw;
  a.aimPitch = clamp(input.pitch, -0.55, 0.55);

  const forwardX = Math.sin(a.facing);
  const forwardZ = Math.cos(a.facing);
  const rightX = -forwardZ;
  const rightZ = forwardX;

  let wishX = forwardX * clamp(input.forward, -1, 1) + rightX * clamp(input.strafe, -1, 1);
  let wishZ = forwardZ * clamp(input.forward, -1, 1) + rightZ * clamp(input.strafe, -1, 1);
  const wishMag = Math.hypot(wishX, wishZ);
  if (wishMag > 1) {
    wishX /= wishMag;
    wishZ /= wishMag;
  }

  // Boosting (Shift)
  const canBoost = input.boost && wishMag > 0.1 && a.energy > 6 && !a.overheated && a.anchorTimer <= 0;
  a.boostActive = canBoost;
  if (canBoost) {
    a.energy = Math.max(0, a.energy - 18 * dt);
    a.heat = Math.min(100, a.heat + 8 * dt);
    if (a.heat >= 100) a.overheated = true;
  }

  // Arena hazard interactions
  let terrainMult = 1.0;
  for (const hz of arena.hazards) {
    const active = (hazardStates[hz.id]?.phase ?? 'idle') === 'active';
    if (!active) continue;

    if (hz.kind === 'conveyor') {
      const hw = (hz.width ?? 4.2) / 2;
      const hd = (hz.depth ?? 20) / 2;
      if (Math.abs(a.x - hz.x) < hw && Math.abs(a.z - hz.z) < hd && a.y < 0.8 && a.anchorTimer <= 0) {
        a.vx += (hz.dirX ?? 0) * hz.intensity * dt * 2.5;
        a.vz += (hz.dirZ ?? 0) * hz.intensity * dt * 2.5;
      }
      continue;
    }

    const d = Math.hypot(a.x - hz.x, a.z - hz.z);
    if (d < hz.radius) {
      if (hz.kind === 'lava' && !a.stats.canFly) {
        applyDamage(a, hz.intensity * dt, null, '#ff5c28', events);
        a.heat = Math.min(100, a.heat + 14 * dt);
      } else if (hz.kind === 'cryo') {
        a.slowTimer = Math.max(a.slowTimer, 0.5);
        a.heat = Math.max(0, a.heat - 24 * dt);
      } else if ((hz.kind === 'electric' || hz.kind === 'surge') && !a.stats.canFly) {
        applyDamage(a, hz.intensity * dt, null, '#38bdf8', events);
        a.shield = Math.max(0, a.shield - 14 * dt);
        a.empTimer = Math.max(a.empTimer, 0.4);
      } else if (hz.kind === 'steam') {
        applyDamage(a, hz.intensity * dt, null, '#d8edf5', events);
        a.vy = Math.max(a.vy, 6.5);
      } else if (hz.kind === 'crusher' && !a.stats.canFly) {
        applyDamage(a, hz.intensity * dt, null, '#d94c4c', events);
      } else if (hz.kind === 'water' && !a.stats.canFly) {
        if (a.stats.isAmphibious) terrainMult = 1.24;
        else if (!a.stats.canHover) terrainMult = 0.72;
      } else if ((hz.kind === 'wind' || hz.kind === 'current') && a.anchorTimer <= 0) {
        const push = a.stats.hasMagnetic ? 0.2 : 1.0;
        a.vx += (hz.dirX ?? 1) * hz.intensity * push * dt;
        a.vz += (hz.dirZ ?? 0) * hz.intensity * push * dt;
      }
    }
  }

  if (arena.surfaceType === 'ice' && (a.stats.canHover || a.stats.canFly || a.stats.hasMagnetic)) terrainMult *= 1.08;
  if (a.stunTimer > 0) terrainMult *= 0.1;

  const mult = terrainMult * (a.slowTimer > 0 ? 0.58 : 1) * (a.overdriveTimer > 0 ? 1.32 : 1) * (canBoost ? 1.48 : 1) * (a.anchorTimer > 0 ? 0.25 : 1);
  const maxSpd = a.stats.movementSpeed * mult;
  const accel = a.stats.acceleration * (a.y > 0.3 ? 0.65 * a.stats.modifiers.airHandlingMult : 1) * mult;

  a.vx += wishX * accel * dt;
  a.vz += wishZ * accel * dt;
  const curSpd = Math.hypot(a.vx, a.vz);
  if (curSpd > maxSpd) {
    a.vx = (a.vx / curSpd) * maxSpd;
    a.vz = (a.vz / curSpd) * maxSpd;
  }

  // Jump / Flight vertical lift (Space)
  if (input.jump && a.anchorTimer <= 0) {
    if (a.stats.canFly) {
      if (a.energy > 3) {
        a.vy += 20 * dt;
        a.energy = Math.max(0, a.energy - 9 * dt);
      }
    } else if (a.y <= 0.08 && a.jumpCd <= 0) {
      a.vy = Math.max(8.5, a.stats.jumpPower * 1.1);
      a.jumpCd = 0.65;
    }
  }

  a.x += a.vx * dt;
  a.z += a.vz * dt;
  a.y += a.vy * dt;

  // Vertical physics
  if (a.stats.canFly) {
    a.vy -= 5.2 * dt;
    a.vy *= Math.pow(0.3, dt);
    a.y = clamp(a.y, 1.4, 7.2);
  } else {
    if (a.y > 0 || a.vy > 0) a.vy -= 26 * dt;
    if (a.y < 0) { a.y = 0; a.vy = 0; }
  }

  // Surface friction / drift
  let friction = arena.friction;
  if (wishMag < 0.05 && arena.surfaceType !== 'ice') friction *= 0.88;
  if (arena.surfaceType === 'ice' && (a.stats.canHover || a.stats.hasMagnetic)) friction = 0.87;
  const damp = Math.pow(friction, dt * 60);
  a.vx *= damp;
  a.vz *= damp;

  // Obstacle collision
  const r = 1.5;
  for (const obs of arena.obstacles) {
    if (obs.kind === 'rotor') continue; // handled visually in arena
    if (obs.kind === 'bridge' || obs.kind === 'platform') continue;
    if (a.y > obs.height - 0.5) continue;
    const hx = obs.width / 2 + r;
    const hz = obs.depth / 2 + r;
    const dx = a.x - obs.x;
    const dz = a.z - obs.z;
    if (Math.abs(dx) < hx && Math.abs(dz) < hz) {
      if (hx - Math.abs(dx) < hz - Math.abs(dz)) {
        a.x += dx > 0 ? hx - Math.abs(dx) : -(hx - Math.abs(dx));
        a.vx *= -0.15;
      } else {
        a.z += dz > 0 ? hz - Math.abs(dz) : -(hz - Math.abs(dz));
        a.vz *= -0.15;
      }
    }
  }

  // Arena bounds / ring-out
  const distC = Math.hypot(a.x, a.z);
  const maxR = arena.radius - 1.3;
  if (distC > maxR) {
    if (arena.ringOut && !a.stats.canFly) {
      if (distC > arena.radius + 1.8) {
        a.alive = false;
        a.ringOut = true;
        a.hp = 0;
        events.push({ kind: 'explosion', x: a.x, y: 0.8, z: a.z, color: '#ff6b2b', radius: 6 });
        events.push({ kind: 'eliminated', x: a.x, y: 1, z: a.z, color: '#ff6b2b', actorId: a.id, text: `${a.name} FELL OFF!` });
      }
    } else {
      const nx = a.x / distC;
      const nz = a.z / distC;
      a.x = nx * maxR;
      a.z = nz * maxR;
    }
  }

  // Weapons (LMB / RMB)
  if (!a.overheated && a.stunTimer <= 0) {
    if (input.firePrimary && a.primaryWeapon && a.primaryCd <= 0) {
      fireManualWeapon(a, a.primaryWeapon, forwardX, forwardZ, true, projectiles, events, nextId);
    }
    if (input.fireSecondary && a.secondaryWeapon && a.secondaryCd <= 0) {
      fireManualWeapon(a, a.secondaryWeapon, forwardX, forwardZ, false, projectiles, events, nextId);
    }
  }

  // Active Abilities (Q/E/R/F)
  const abInputs = [input.ability1, input.ability2, input.ability3, input.ability4];
  for (let i = 0; i < 4; i++) {
    if (abInputs[i] && a.abilities[i] && a.abilityCds[i] <= 0 && !a.overheated) {
      activateManualAbility(a, i, a.abilities[i]!, wishX, wishZ, forwardX, forwardZ, arena, fields, events, nextId);
    }
  }
}

function fireManualWeapon(
  a: CombatActor,
  w: { part: InstalledPart; def: ComponentDef },
  fx: number,
  fz: number,
  isPrimary: boolean,
  projectiles: CombatProjectile[],
  events: CombatEvent[],
  nextId: () => number
) {
  const { part, def } = w;
  const energyCost = def.energyCost * a.stats.modifiers.energyCostMult;
  if (a.energy < energyCost) return;

  const freqT = getTuningVal(part, 'firing_frequency', getTuningVal(part, 'pulse_frequency', getTuningVal(part, 'attack_interval', 55)));
  const pwrT = getTuningVal(part, 'energy_per_shot', getTuningVal(part, 'projectile_strength', getTuningVal(part, 'impact_strength', 55)));
  const dmg = (def.damage ?? 20) * (0.85 + pwrT * 0.0035) * (a.overdriveTimer > 0 ? 1.2 : 1);
  const cd = Math.max(0.24, (def.cooldown ?? 1.0) * (1.2 - freqT * 0.004));

  if (isPrimary) { a.primaryCd = cd; a.primaryMaxCd = cd; }
  else { a.secondaryCd = cd; a.secondaryMaxCd = cd; }

  a.energy = Math.max(0, a.energy - energyCost);
  a.heat = Math.min(100, a.heat + def.heatGeneration * (a.overdriveTimer > 0 ? 1.1 : 1));
  if (a.heat >= 100) a.overheated = true;
  a.recoil = Math.min(1, a.recoil + 0.45 * a.stats.modifiers.recoilMult);

  const spread = ((def.spread ?? 0.04) + (Math.hypot(a.vx, a.vz) > 4 ? 0.035 : 0)) * a.stats.modifiers.spreadMult;
  const yaw = a.facing + (Math.random() - 0.5) * spread;
  const pitch = a.aimPitch + (Math.random() - 0.5) * spread * 0.6;
  const dx = Math.sin(yaw) * Math.cos(pitch);
  const dy = Math.sin(pitch);
  const dz = Math.cos(yaw) * Math.cos(pitch);
  const mx = a.x + fx * 1.9;
  const my = a.y + 1.85;
  const mz = a.z + fz * 1.9;

  events.push({ kind: 'muzzle', x: mx, y: my, z: mz, color: def.colorAccent });

  if (def.isMelee) {
    // Melee cone projectile pulse
    projectiles.push({
      id: nextId(), ownerId: a.id, kind: def.weaponKind ?? 'blade',
      x: mx, y: my, z: mz, vx: dx * 18, vy: 0, vz: dz * 18,
      damage: dmg, life: 0.24, color: def.colorAccent, bounces: 0,
      aoeRadius: def.aoeRadius ?? 2.8, pierceShield: def.weaponKind === 'blade'
    });
    if (def.weaponKind === 'hammer') {
      events.push({ kind: 'shockwave', x: mx + fx * 2, y: 0.2, z: mz + fz * 2, color: '#ff6b2b', radius: 6.8 });
    }
    return;
  }

  if (def.weaponKind === 'beam') {
    events.push({ kind: 'beam', x: mx, y: my, z: mz, tx: mx + dx * 38, ty: Math.max(0.4, my + dy * 38), tz: mz + dz * 38, color: def.colorAccent });
    projectiles.push({
      id: nextId(), ownerId: a.id, kind: 'beam',
      x: mx, y: my, z: mz, vx: dx * 130, vy: dy * 130, vz: dz * 130,
      damage: dmg, life: 0.35, color: def.colorAccent, bounces: 0, aoeRadius: 0
    });
    return;
  }

  const spd = def.projectileSpeed ?? 42;
  const count = def.weaponKind === 'burst' ? 3 : def.weaponKind === 'rocket' ? 2 : 1;
  for (let i = 0; i < count; i++) {
    const off = (i - (count - 1) / 2) * 0.06;
    projectiles.push({
      id: nextId(), ownerId: a.id, kind: def.weaponKind ?? 'pulse',
      x: mx, y: my, z: mz,
      vx: Math.sin(yaw + off) * spd, vy: dy * spd, vz: Math.cos(yaw + off) * spd,
      damage: dmg / (count > 1 ? count * 0.72 : 1),
      life: def.weaponKind === 'disc' ? 2.5 : 1.8,
      color: def.colorAccent,
      bounces: def.weaponKind === 'disc' ? 3 : 0,
      aoeRadius: def.aoeRadius ?? 0
    });
  }
}

function activateManualAbility(
  a: CombatActor,
  slotIdx: number,
  ab: AbilityDef,
  wishX: number,
  wishZ: number,
  fx: number,
  fz: number,
  arena: ArenaDef,
  fields: CombatField[],
  events: CombatEvent[],
  nextId: () => number
) {
  const cost = ab.energyCost * a.stats.modifiers.abilityEnergyMult;
  if (a.energy < cost) return;
  a.energy = Math.max(0, a.energy - cost);
  a.heat = Math.min(100, a.heat + ab.heatCost);
  if (a.heat >= 100) a.overheated = true;
  const cd = Math.max(1.5, ab.cooldown * a.stats.modifiers.abilityCooldownMult);
  a.abilityCds[slotIdx] = cd;
  a.abilityMaxCds[slotIdx] = cd;

  const dirX = Math.hypot(wishX, wishZ) > 0.1 ? wishX : fx;
  const dirZ = Math.hypot(wishX, wishZ) > 0.1 ? wishZ : fz;

  events.push({ kind: 'special', x: a.x, y: a.y + 1.8, z: a.z, color: ab.color, text: ab.name });

  switch (ab.kind) {
    case 'dash_burst':
      a.vx += dirX * 28;
      a.vz += dirZ * 28;
      events.push({ kind: 'shockwave', x: a.x, y: a.y + 1, z: a.z, color: ab.color, radius: 4 });
      break;
    case 'blink_step':
      events.push({ kind: 'blink', x: a.x, y: a.y + 1.4, z: a.z, color: ab.color });
      a.x = clamp(a.x + dirX * (ab.range ?? 11), -arena.radius + 3, arena.radius - 3);
      a.z = clamp(a.z + dirZ * (ab.range ?? 11), -arena.radius + 3, arena.radius - 3);
      events.push({ kind: 'blink', x: a.x, y: a.y + 1.4, z: a.z, color: ab.color });
      break;
    case 'shield_dome':
    case 'directional_shield':
    case 'reactive_barrier':
      a.shield = Math.min(Math.max(a.maxShield, 200), a.shield + 140);
      a.maxShield = Math.max(a.maxShield, a.shield);
      break;
    case 'phase_veil':
      a.phaseTimer = ab.duration;
      break;
    case 'radar_scan':
    case 'sensor_relay':
      a.radarScanTimer = ab.duration;
      events.push({ kind: 'shockwave', x: a.x, y: 0.4, z: a.z, color: ab.color, radius: 22 });
      break;
    case 'repair_drone':
    case 'emergency_repair_burst': {
      const heal = (ab.kind === 'emergency_repair_burst' ? 150 : 95) * a.stats.modifiers.repairMult;
      a.hp = Math.min(a.maxHp, a.hp + heal);
      a.slowTimer = 0;
      a.empTimer = 0;
      break;
    }
    case 'decoy_beacon':
      fields.push({ id: nextId(), ownerId: a.id, kind: 'decoy', x: a.x - fx * 3, z: a.z - fz * 3, radius: 2.2, life: ab.duration, strength: 1 });
      break;
    case 'tether_anchor':
      a.anchorTimer = ab.duration;
      break;
    case 'gravity_pulse':
      fields.push({ id: nextId(), ownerId: a.id, kind: 'gravity', x: a.x + fx * 6, z: a.z + fz * 6, radius: 8.5, life: 2.6, strength: 18 });
      events.push({ kind: 'shockwave', x: a.x, y: a.y + 1, z: a.z, color: ab.color, radius: 11 });
      break;
    case 'disruption_pulse':
      events.push({ kind: 'shockwave', x: a.x, y: a.y + 1, z: a.z, color: ab.color, radius: 14 });
      break;
    case 'stealth_veil':
      a.stealthTimer = ab.duration;
      break;
    case 'overdrive':
      a.overdriveTimer = ab.duration;
      break;
    case 'stabilizer_field':
      a.stabilizerTimer = ab.duration;
      break;
  }
}

function stepProjectilesAndFields(
  projectiles: CombatProjectile[],
  fields: CombatField[],
  actors: CombatActor[],
  arena: ArenaDef,
  dt: number,
  events: CombatEvent[]
) {
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const p = projectiles[i];
    p.life -= dt;
    if (p.life <= 0) { projectiles.splice(i, 1); continue; }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.z += p.vz * dt;

    // Wall bounce for ricochet discs
    const rDist = Math.hypot(p.x, p.z);
    if (rDist > arena.radius - 0.6 && !arena.ringOut) {
      if (p.bounces > 0) {
        p.bounces--;
        const nx = p.x / rDist;
        const nz = p.z / rDist;
        const dot = p.vx * nx + p.vz * nz;
        p.vx -= 2 * dot * nx;
        p.vz -= 2 * dot * nz;
        p.x = nx * (arena.radius - 0.8);
        p.z = nz * (arena.radius - 0.8);
      } else {
        projectiles.splice(i, 1);
        continue;
      }
    }

    // Hit actor check
    let hit = false;
    for (const target of actors) {
      if (!target.alive || target.id === p.ownerId) continue;
      if (Math.hypot(p.x - target.x, p.z - target.z) < 2.25 && Math.abs(p.y - (target.y + 1.6)) < 2.6) {
        const attacker = actors.find((a) => a.id === p.ownerId) ?? null;
        if (p.kind === 'cryo') {
          target.slowTimer = Math.max(target.slowTimer, 2.2);
          fields.push({ id: p.id + 50000, ownerId: p.ownerId, kind: 'cryo', x: p.x, z: p.z, radius: 5, life: 3, strength: 1 });
        } else if (p.kind === 'gravity') {
          fields.push({ id: p.id + 60000, ownerId: p.ownerId, kind: 'gravity', x: p.x, z: p.z, radius: 7, life: 3, strength: 18 });
        }
        if (p.aoeRadius > 0) {
          events.push({ kind: 'explosion', x: p.x, y: p.y, z: p.z, color: p.color, radius: p.aoeRadius });
        }
        applyDamage(target, p.damage, attacker, p.color, events, p.pierceShield);
        hit = true;
        break;
      }
    }
    if (hit) projectiles.splice(i, 1);
  }

  for (let i = fields.length - 1; i >= 0; i--) {
    const f = fields[i];
    f.life -= dt;
    if (f.life <= 0) { fields.splice(i, 1); continue; }
    for (const target of actors) {
      if (!target.alive || target.id === f.ownerId) continue;
      const d = Math.hypot(target.x - f.x, target.z - f.z);
      if (d < f.radius) {
        if (f.kind === 'gravity' && d > 0.6) {
          target.vx += ((f.x - target.x) / d) * f.strength * dt;
          target.vz += ((f.z - target.z) / d) * f.strength * dt;
        } else if (f.kind === 'cryo') {
          target.slowTimer = Math.max(target.slowTimer, 0.5);
        }
      }
    }
  }
}

export function applyDamage(
  target: CombatActor,
  amount: number,
  attacker: CombatActor | null,
  color: string,
  events: CombatEvent[],
  pierceShield = false
) {
  if (!target.alive || target.spawnProtect > 0) return;
  let dmg = amount * (1 - target.stats.modifiers.damageResist);
  if (target.phaseTimer > 0) dmg *= 0.4;
  if (target.stabilizerTimer > 0) dmg *= 0.72;

  let rem = dmg;
  if (!pierceShield && target.shield > 0 && target.empTimer <= 0) {
    const absorbed = Math.min(target.shield, rem);
    target.shield -= absorbed;
    rem -= absorbed;
  }
  target.hp = Math.max(0, target.hp - rem);
  target.damageTaken += dmg;
  if (attacker) {
    attacker.damageDealt += dmg;
    attacker.score += dmg;
    target.lastHitBy = attacker.id;
  }
  events.push({ kind: 'hit', x: target.x, y: target.y + 1.8, z: target.z, color, text: `${Math.round(dmg)}` });

  if (target.hp <= 0) {
    target.alive = false;
    if (attacker) {
      attacker.kills++;
      attacker.score += 500;
    }
    events.push({ kind: 'explosion', x: target.x, y: target.y + 1.5, z: target.z, color: '#ff7033', radius: 6.5 });
    events.push({ kind: 'eliminated', x: target.x, y: target.y + 1.5, z: target.z, color: '#ff7033', actorId: target.id, text: `${target.name} ELIMINATED` });
  }
}
