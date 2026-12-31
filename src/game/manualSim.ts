/**
 * MECHFORGE Manual Combat & Physics Simulation
 * - 100% direct player control (NO autonomous fighting AI!).
 * - Includes:
 *   * Per-component independent health (keyed by installed part UID) & humanoid hit zones
 *   * Destruction consequences (disabled weapons, shields, sensors, utilities, specials, enhancements)
 *   * Independent L/R leg destruction, one-leg hopping, no-leg emergency movement & jetpack retention
 *   * Manual Emergency Ram / Thruster Charge when all weapon components are destroyed
 *   * Mass-scaled knockback impulses & hit-reaction events
 *   * Elevation-aware robot-to-robot solid collision & mass transfer
 *   * Real firing events carrying weapon ID, UID, slot/mount, direction & recoil strength
 */

import { getAbilityAnimSpec } from './abilityAnims';
import { getArena } from './arenas';
import { getWeaponAnimProfile, MECH_BALANCE } from './balance';
import { getBotPreset, type BotPreset } from './bots';
import { getComponent } from './catalog';
import { computeRobotStats, ensureAbilitySlots, getTuningVal } from './stats';
import type {
  AbilityDef,
  ArenaDef,
  ArenaId,
  BotDifficulty,
  ComponentDef,
  HitZoneId,
  InstalledPart,
  LimbRuntimeState,
  MatchStanding,
  PartDamageState,
  PartRuntimeState,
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
  descend?: boolean;
  boost: boolean;
  ability1: boolean;
  ability2: boolean;
  ability3: boolean;
  ability4: boolean;
}

export interface CombatEvent {
  kind:
    | 'beam'
    | 'explosion'
    | 'hit'
    | 'shockwave'
    | 'harpoon'
    | 'blink'
    | 'special'
    | 'muzzle'
    | 'eliminated'
    | 'log'
    | 'fire'
    | 'part_hit'
    | 'part_destroyed'
    | 'knockback'
    | 'land'
    | 'ram'
    | 'alert';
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
  attackerId?: string;
  // Structured event data for physics-based animation & VFX
  partUid?: string;
  componentId?: string;
  slotRole?: string;
  mountId?: string;
  zone?: HitZoneId;
  weaponKind?: string;
  isMelee?: boolean;
  recoilStrength?: number;
  dirX?: number;
  dirY?: number;
  dirZ?: number;
  strength?: number;
  heavy?: boolean;
  shielded?: boolean;
  impactVy?: number;
  hp?: number;
  maxHp?: number;
  state?: PartDamageState;
}

export interface CombatActor {
  id: string;
  name: string;
  design: RobotDesign;
  baseStats: RobotStats;
  stats: RobotStats;
  color: string;
  isDummy?: boolean;
  isBot?: boolean;
  botDmgMult?: number;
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
  staggerTimer: number;
  hitFlashTimer: number;
  slowTimer: number;
  freezeBuild: number;
  empTimer: number;
  stealthTimer: number;
  overdriveTimer: number;
  phaseTimer: number;
  stabilizerTimer: number;
  anchorTimer: number;
  radarScanTimer: number;
  launchCd: number;
  inLava: boolean;
  boostActive: boolean;
  wasAirborne: boolean;
  oneLegHopTimer: number;
  primaryWeapon: { part: InstalledPart; def: ComponentDef } | null;
  secondaryWeapon: { part: InstalledPart; def: ComponentDef } | null;
  primaryCd: number;
  primaryMaxCd: number;
  secondaryCd: number;
  secondaryMaxCd: number;
  jumpCd: number;
  ramTimer: number;
  ramCd: number;
  ramDirX: number;
  ramDirZ: number;
  ramHitIds: Set<string>;
  abilities: (AbilityDef | null)[];
  abilitySourceUid: (string | null)[];
  abilityEnabled: boolean[];
  abilityCds: number[];
  abilityMaxCds: number[];
  partStates: Record<string, PartRuntimeState>;
  limbStates: LimbRuntimeState;
  hasAnyWeapon: boolean;
  legsDestroyedCount: number;
  movementDisabled: boolean;
  hasRadarLive: boolean;
  recoil: number;
  fireStanceTimer: number;
  aimStanceBlend: number;
  activeAbilityAnim: {
    kind: AbilityDef['kind'];
    elapsed: number;
    duration: number;
    restrictionLeft: number;
    moveSpeedMult: number;
    allowRun: boolean;
  } | null;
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
  knockback: number;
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

function computeDamageState(hp: number, maxHp: number, disabled: boolean, destroyed: boolean): PartDamageState {
  if (destroyed) return 'destroyed';
  if (disabled || hp <= 0) return 'disabled';
  const r = hp / Math.max(1, maxHp);
  if (r <= MECH_BALANCE.partHeavyDamageRatio) return 'heavy_damaged';
  if (r <= MECH_BALANCE.partDamagedRatio) return 'damaged';
  return 'healthy';
}

function buildInitialPartStates(design: RobotDesign): {
  partStates: Record<string, PartRuntimeState>;
  limbStates: LimbRuntimeState;
} {
  const partStates: Record<string, PartRuntimeState> = {};
  let moveDur = 140;
  for (const part of design.parts) {
    if (part.slotRole === 'chassis') continue;
    const def = getComponent(part.componentId);
    const maxHp = Math.max(55, Math.round(def.durability));
    if (def.category === 'movement') moveDur = maxHp;
    partStates[part.uid] = {
      uid: part.uid,
      componentId: part.componentId,
      slotRole: part.slotRole,
      mountId: part.mountId,
      category: def.category,
      label: def.name,
      hp: maxHp,
      maxHp,
      state: 'healthy',
      disabled: false,
      destroyed: false
    };
  }
  const legHp = Math.max(60, Math.round(moveDur * MECH_BALANCE.legHpFraction));
  return {
    partStates,
    limbStates: {
      legR: { hp: legHp, maxHp: legHp, disabled: false, destroyed: false },
      legL: { hp: legHp, maxHp: legHp, disabled: false, destroyed: false }
    }
  };
}

/**
 * Recomputes effective runtime actor stats from ONLY intact (non-disabled/destroyed) components.
 * Zero double-subtraction, zero mutation of saved RobotDesign!
 */
export function recomputeActorRuntime(a: CombatActor) {
  const activeParts = a.design.parts.filter((p) => {
    if (p.slotRole === 'chassis') return true;
    const ps = a.partStates[p.uid];
    return !ps || (!ps.disabled && !ps.destroyed);
  });

  const activeDesign: RobotDesign = { ...a.design, parts: activeParts };
  const live = computeRobotStats(activeDesign);

  // Preserve base movement capabilities if legs are damaged vs full movement module destroyed
  const movPart = a.design.parts.find((p) => p.slotRole === 'movement');
  const movState = movPart ? a.partStates[movPart.uid] : null;
  const movDestroyed = Boolean(movState && (movState.disabled || movState.destroyed));
  const legsOut = (a.limbStates.legR.destroyed ? 1 : 0) + (a.limbStates.legL.destroyed ? 1 : 0);
  a.legsDestroyedCount = legsOut;
  a.movementDisabled = movDestroyed || legsOut >= 2;

  // Keep emergency fallback speed if movement module is lost so player is NEVER stuck
  if (movDestroyed) {
    live.movementSpeed = Math.max(7.2, a.baseStats.movementSpeed * MECH_BALANCE.bothLegsSpeedMult);
    live.acceleration = Math.max(12, a.baseStats.acceleration * 0.48);
    live.turningSpeed = Math.max(2.2, a.baseStats.turningSpeed * 0.72);
    live.jumpPower = 5.6;
    live.canFly = false;
  } else if (legsOut === 1) {
    live.movementSpeed *= MECH_BALANCE.oneLegSpeedMult;
    live.jumpPower *= MECH_BALANCE.oneLegJumpMult;
    live.acceleration *= 0.74;
  } else if (legsOut >= 2) {
    if (live.canFly) {
      live.movementSpeed *= MECH_BALANCE.bothLegsJetpackMult;
    } else {
      live.movementSpeed = Math.max(6.8, live.movementSpeed * MECH_BALANCE.bothLegsSpeedMult);
      live.acceleration *= 0.5;
      live.jumpPower = MECH_BALANCE.bothLegsEmergencyHopVy;
    }
  }

  a.stats = live;
  a.maxShield = Math.min(a.maxShield, live.maxShield);
  a.shield = Math.min(a.shield, a.maxShield);
  a.maxEnergy = Math.max(50, live.energyCapacity);
  a.energy = Math.min(a.energy, a.maxEnergy);
  a.hasRadarLive = live.hasRadar;

  // Check usable weapons & ability source components
  const pAlive = Boolean(a.primaryWeapon && !a.partStates[a.primaryWeapon.part.uid]?.disabled && !a.partStates[a.primaryWeapon.part.uid]?.destroyed);
  const sAlive = Boolean(a.secondaryWeapon && !a.partStates[a.secondaryWeapon.part.uid]?.disabled && !a.partStates[a.secondaryWeapon.part.uid]?.destroyed);
  a.hasAnyWeapon = pAlive || sAlive;

  for (let i = 0; i < 4; i++) {
    const srcUid = a.abilitySourceUid[i];
    if (!srcUid) { a.abilityEnabled[i] = false; continue; }
    const ps = a.partStates[srcUid];
    a.abilityEnabled[i] = Boolean(a.abilities[i] && ps && !ps.disabled && !ps.destroyed);
  }
}

export class PracticeSimulation {
  public arena: ArenaDef;
  public player: CombatActor;
  public dummies: CombatActor[] = [];
  public botPreset: BotPreset | null = null;
  public botActor: CombatActor | null = null;
  public finished = false;
  public standings: MatchStanding[] | null = null;
  public projectiles: CombatProjectile[] = [];
  public fields: CombatField[] = [];
  public events: CombatEvent[] = [];
  public hazardStates: Record<string, HazardRuntimeState> = {};
  public rotorAngles: Record<string, number> = {};
  public elapsed = 0;
  private nextId = 1;
  private botStrafeSign = 1;
  private botDecisionTimer = 0;

  constructor(playerDesign: RobotDesign, playerName: string, arenaId: ArenaId, botDifficulty?: BotDifficulty) {
    this.arena = getArena(arenaId);
    const sp = this.arena.spawns[0];
    this.player = createActor('local_player', playerName, playerDesign, '#38bdf8', sp.x, sp.y, sp.z, sp.facing);

    if (botDifficulty) {
      const preset = getBotPreset(botDifficulty);
      this.botPreset = preset;
      const bsp = this.arena.spawns[1];
      const botColor = preset.badgeColor;
      const bot = createActor(preset.id, preset.name, JSON.parse(JSON.stringify(preset.design)), botColor, bsp.x, bsp.y, bsp.z, bsp.facing);
      bot.isBot = true;
      bot.botDmgMult = preset.dmgMult;
      bot.maxHp = Math.round(bot.maxHp * preset.hpMult);
      bot.hp = bot.maxHp;
      bot.maxShield = Math.round(bot.maxShield * preset.hpMult);
      bot.shield = bot.maxShield;
      bot.spawnProtect = 1.6;
      this.botActor = bot;
      return;
    }

    const dummyTargets: [number, number, string, string][] = [
      [0, -21, 'TARGET-A (Armor Dummy)', '#e69d1e'],
      [16, 0, 'TARGET-B (Moving)', '#f07148'],
      [-16, 14, 'TARGET-C (Shielded)', '#58d68d']
    ];
    for (let i = 0; i < dummyTargets.length; i++) {
      const [dx, dz, label, col] = dummyTargets[i];
      const dDesign: RobotDesign = JSON.parse(JSON.stringify(playerDesign));
      dDesign.name = label;
      dDesign.primaryColor = '#3a424d';
      dDesign.accentColor = col;
      const spawnY = Math.max(0, sampleSupportHeight(dx, dz, 10, this.arena));
      const d = createActor(`dummy_${i}`, label, dDesign, col, dx, spawnY, dz, 0);
      d.isDummy = true;
      d.maxHp = i === 0 ? 1200 : 820;
      d.hp = d.maxHp;
      d.maxShield = i === 2 ? 320 : 0;
      d.shield = d.maxShield;
      d.spawnProtect = 0;
      this.dummies.push(d);
    }
  }

  public getAllActors(): CombatActor[] {
    if (this.botActor) return [this.player, this.botActor];
    return [this.player, ...this.dummies];
  }

  public consumeEvents(): CombatEvent[] {
    const out = this.events;
    this.events = [];
    return out;
  }

  private computeBotInput(bot: CombatActor, target: CombatActor, preset: BotPreset, dt: number): PlayerInputState {
    this.botDecisionTimer -= dt;
    if (this.botDecisionTimer <= 0) {
      this.botDecisionTimer = 0.8 + Math.random() * 1.4;
      if (Math.random() < 0.6) this.botStrafeSign = -this.botStrafeSign;
    }

    const dx = target.x - bot.x;
    const dy = (target.y + 2.5) - (bot.y + 2.8);
    const dz = target.z - bot.z;
    const dist = Math.hypot(dx, dz) || 0.01;
    const jitter = (Math.random() - 0.5) * preset.aimSpreadRad * 2;
    const yaw = Math.atan2(dx, dz) + jitter;
    const pitch = clamp(Math.atan2(dy, dist) + jitter * 0.4, -0.9, 0.9);

    let forward = 0;
    if (dist > preset.preferredDist + 4) forward = 1;
    else if (dist < preset.preferredDist - 5) forward = -0.65;

    const strafe = this.botStrafeSign * preset.dodgeStrength;
    const canFire = dist < preset.fireRange && !bot.overheated && bot.heat < (preset.difficulty === 'high' ? 88 : 74);
    const wantPrimary = canFire && Math.random() < preset.fireChancePerSec * dt * 5.0;
    const wantSecondary = canFire && dist < preset.fireRange * 0.9 && Math.random() < preset.fireChancePerSec * dt * 3.0;
    const wantJump = preset.usesFlight
      ? (bot.y < target.y + 4 || (bot.y < 14 && Math.random() < preset.jumpChancePerSec * dt * 4))
      : Math.random() < preset.jumpChancePerSec * dt;
    const wantDescend = preset.usesFlight && bot.y > target.y + 12;
    const wantBoost = preset.difficulty !== 'low' && dist > preset.preferredDist + 8 && bot.energy > 45;

    const abRoll = Math.random();
    const fireAb = abRoll < preset.abilityChancePerSec * dt;

    return {
      forward,
      strafe,
      yaw,
      pitch,
      firePrimary: wantPrimary,
      fireSecondary: wantSecondary,
      jump: wantJump,
      descend: wantDescend,
      boost: wantBoost,
      ability1: fireAb && Math.random() < 0.45,
      ability2: fireAb && Math.random() < 0.35,
      ability3: fireAb && Math.random() < 0.35,
      ability4: fireAb && Math.random() < 0.3
    };
  }

  public resetPractice() {
    const sp = this.arena.spawns[0];
    this.player = createActor('local_player', this.player.name, this.player.design, this.player.color, sp.x, sp.y, sp.z, sp.facing);
    this.finished = false;
    this.standings = null;
    if (this.botPreset) {
      const bsp = this.arena.spawns[1];
      const bot = createActor(this.botPreset.id, this.botPreset.name, JSON.parse(JSON.stringify(this.botPreset.design)), this.botPreset.badgeColor, bsp.x, bsp.y, bsp.z, bsp.facing);
      bot.isBot = true;
      bot.botDmgMult = this.botPreset.dmgMult;
      bot.maxHp = Math.round(bot.maxHp * this.botPreset.hpMult);
      bot.hp = bot.maxHp;
      bot.maxShield = Math.round(bot.maxShield * this.botPreset.hpMult);
      bot.shield = bot.maxShield;
      bot.spawnProtect = 1.6;
      this.botActor = bot;
    } else {
      this.dummies.forEach((d, i) => {
        const dx = i === 0 ? 0 : i === 1 ? 16 : -16;
        const dz = i === 0 ? -21 : i === 1 ? 0 : 14;
        const spawnY = Math.max(0, sampleSupportHeight(dx, dz, 10, this.arena));
        const freshD = createActor(d.id, d.name, d.design, d.color, dx, spawnY, dz, 0);
        freshD.isDummy = true;
        freshD.maxHp = i === 0 ? 1200 : 820;
        freshD.hp = freshD.maxHp;
        freshD.maxShield = i === 2 ? 320 : 0;
        freshD.shield = freshD.maxShield;
        freshD.spawnProtect = 0;
        this.dummies[i] = freshD;
      });
    }
    this.projectiles = [];
    this.fields = [];
    this.events = [];
  }

  public step(dt: number, input: PlayerInputState) {
    if (this.finished) return;
    this.elapsed += dt;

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

    for (const obs of this.arena.obstacles) {
      if (obs.kind === 'rotor') {
        this.rotorAngles[obs.id] = (this.rotorAngles[obs.id] ?? 0) + (obs.rotSpeed ?? 0.45) * dt;
      }
    }

    updateActorTimers(this.player, dt);
    applyManualControl(
      this.player,
      input,
      this.arena,
      this.hazardStates,
      dt,
      this.events,
      this.projectiles,
      this.fields,
      () => this.nextId++,
      this.rotorAngles
    );

    if (this.botActor && this.botPreset) {
      updateActorTimers(this.botActor, dt);
      const botInp = this.computeBotInput(this.botActor, this.player, this.botPreset, dt);
      applyManualControl(
        this.botActor,
        botInp,
        this.arena,
        this.hazardStates,
        dt,
        this.events,
        this.projectiles,
        this.fields,
        () => this.nextId++,
        this.rotorAngles
      );
    }

    // Update target dummies (NO attacking AI — strictly targets for testing weapons/destruction/collisions!)
    for (let i = 0; i < this.dummies.length; i++) {
      const d = this.dummies[i];
      updateActorTimers(d, dt);
      if (!d.alive) {
        d.jumpCd += dt;
        if (d.jumpCd > 2.6) {
          const dx = i === 0 ? 0 : i === 1 ? 16 : -16;
          const dz = i === 0 ? -21 : i === 1 ? 0 : 14;
          const spawnY = Math.max(0, sampleSupportHeight(dx, dz, 10, this.arena));
          const freshD = createActor(d.id, d.name, d.design, d.color, dx, spawnY, dz, 0);
          freshD.isDummy = true;
          freshD.maxHp = i === 0 ? 1200 : 820;
          freshD.hp = freshD.maxHp;
          freshD.maxShield = i === 2 ? 320 : 0;
          freshD.shield = freshD.maxShield;
          freshD.spawnProtect = 0;
          this.dummies[i] = freshD;
        }
        continue;
      }
      if (i === 1) {
        const targetX = 16 + Math.sin(this.elapsed * 1.1) * 5;
        const targetZ = Math.cos(this.elapsed * 0.8) * 6;
        d.vx = clamp(d.vx + (targetX - d.x) * 4.5 * dt, -14, 14);
        d.vz = clamp(d.vz + (targetZ - d.z) * 4.5 * dt, -14, 14);
        d.facing = Math.atan2(d.vx, d.vz);
      }
      // Sub-stepped movement + FULL solid obstacle, ramp-side & rotor collision so knocked-back dummies NEVER clip through walls!
      const moveStep = Math.hypot(d.vx, d.vz) * dt;
      const subSteps = Math.max(1, Math.min(4, Math.ceil(moveStep / 0.7)));
      const subDt = dt / subSteps;
      for (let s = 0; s < subSteps; s++) {
        d.x += d.vx * subDt;
        d.z += d.vz * subDt;
        resolveSolidWorldCollisions(d, this.arena, this.rotorAngles, 1.65);
      }
      const supY = sampleSupportHeight(d.x, d.z, d.y, this.arena);
      d.y += d.vy * dt;
      if (d.y > supY || d.vy > 0) d.vy -= 26 * dt;
      if (d.y <= supY) { d.y = supY; d.vy = Math.max(0, d.vy); }
      const dc = Math.hypot(d.x, d.z);
      const maxR = this.arena.radius - 1.8;
      if (dc > maxR) {
        d.x = (d.x / dc) * maxR;
        d.z = (d.z / dc) * maxR;
        d.vx *= -0.2;
        d.vz *= -0.2;
      }
      const damp = Math.pow(0.89, dt * 60);
      d.vx *= damp;
      d.vz *= damp;
    }

    // Solid elevation-aware actor-to-actor collisions & Emergency Ram contact!
    resolveActorCollisions(this.getAllActors(), this.arena, this.events);

    stepProjectilesAndFields(
      this.projectiles,
      this.fields,
      this.getAllActors(),
      this.arena,
      dt,
      this.events
    );

    // Check Bot Duel match finish
    if (this.botActor && (!this.player.alive || !this.botActor.alive)) {
      this.finished = true;
      const ranked = [this.player, this.botActor].sort((a, b) => {
        if (a.alive !== b.alive) return a.alive ? -1 : 1;
        return (b.hp / Math.max(1, b.maxHp)) - (a.hp / Math.max(1, a.maxHp));
      });
      this.standings = ranked.map((a, idx) => ({
        playerId: a.id,
        name: a.name,
        robotName: a.design.name,
        placement: idx + 1,
        kills: a.kills,
        damageDealt: Math.round(a.damageDealt),
        damageTaken: Math.round(a.damageTaken),
        remainingHp: Math.round(a.hp),
        maxHp: Math.round(a.maxHp),
        eliminated: !a.alive,
        score: Math.round(a.score)
      }));
    }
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
  const baseStats = computeRobotStats(design);
  const slots = ensureAbilitySlots(design);
  const primaryPart = design.parts.find((p) => p.slotRole === 'primary') ?? design.parts.find((p) => getComponent(p.componentId).category === 'weapon') ?? null;
  const secondaryPart = design.parts.find((p) => p.slotRole === 'secondary' && p.uid !== primaryPart?.uid) ?? null;

  const primaryWeapon = primaryPart ? { part: primaryPart, def: getComponent(primaryPart.componentId) } : null;
  const secondaryWeapon = secondaryPart ? { part: secondaryPart, def: getComponent(secondaryPart.componentId) } : null;

  const abilitiesMap = new Map(baseStats.availableAbilities.map((a) => [a.id, a]));
  const abilities: (AbilityDef | null)[] = [
    slots.slot1 ? abilitiesMap.get(slots.slot1) ?? null : null,
    slots.slot2 ? abilitiesMap.get(slots.slot2) ?? null : null,
    slots.slot3 ? abilitiesMap.get(slots.slot3) ?? null : null,
    slots.slot4 ? abilitiesMap.get(slots.slot4) ?? null : null
  ];
  const abilitySourceUid = abilities.map((ab) => {
    if (!ab) return null;
    const match = design.parts.find((p) => p.componentId === ab.sourceComponentId);
    return match?.uid ?? null;
  });

  const abMaxCds = abilities.map((a) => (a ? Math.max(1.5, a.cooldown * baseStats.modifiers.abilityCooldownMult) : 0));
  const { partStates, limbStates } = buildInitialPartStates(design);

  const actor: CombatActor = {
    id,
    name,
    design,
    baseStats,
    stats: baseStats,
    color,
    x,
    y: baseStats.canFly ? Math.max(y, 2.2) : y,
    z,
    vx: 0,
    vy: 0,
    vz: 0,
    facing,
    aimPitch: 0,
    hp: baseStats.coreDurability,
    maxHp: baseStats.coreDurability,
    shield: baseStats.maxShield,
    maxShield: baseStats.maxShield,
    energy: baseStats.energyCapacity,
    maxEnergy: baseStats.energyCapacity,
    heat: 0,
    overheated: false,
    alive: true,
    ringOut: false,
    spawnProtect: 2.5,
    stunTimer: 0,
    staggerTimer: 0,
    hitFlashTimer: 0,
    slowTimer: 0,
    freezeBuild: 0,
    empTimer: 0,
    stealthTimer: 0,
    overdriveTimer: 0,
    phaseTimer: 0,
    stabilizerTimer: 0,
    anchorTimer: 0,
    radarScanTimer: 0,
    launchCd: 0,
    inLava: false,
    boostActive: false,
    wasAirborne: false,
    oneLegHopTimer: 0,
    primaryWeapon,
    secondaryWeapon,
    primaryCd: 0,
    primaryMaxCd: primaryWeapon?.def.cooldown ?? 1.0,
    secondaryCd: 0,
    secondaryMaxCd: secondaryWeapon?.def.cooldown ?? 1.4,
    jumpCd: 0,
    ramTimer: 0,
    ramCd: 0,
    ramDirX: 0,
    ramDirZ: 1,
    ramHitIds: new Set<string>(),
    abilities,
    abilitySourceUid,
    abilityEnabled: abilities.map((a) => Boolean(a)),
    abilityCds: [0, 0, 0, 0],
    abilityMaxCds: abMaxCds,
    partStates,
    limbStates,
    hasAnyWeapon: Boolean(primaryWeapon || secondaryWeapon),
    legsDestroyedCount: 0,
    movementDisabled: false,
    hasRadarLive: baseStats.hasRadar,
    recoil: 0,
    fireStanceTimer: 0,
    aimStanceBlend: 0,
    activeAbilityAnim: null,
    kills: 0,
    damageDealt: 0,
    damageTaken: 0,
    lastHitBy: null,
    score: 0
  };
  return actor;
}

function updateActorTimers(a: CombatActor, dt: number) {
  a.spawnProtect = Math.max(0, a.spawnProtect - dt);
  a.stunTimer = Math.max(0, a.stunTimer - dt);
  a.staggerTimer = Math.max(0, a.staggerTimer - dt);
  a.hitFlashTimer = Math.max(0, a.hitFlashTimer - dt);
  a.slowTimer = Math.max(0, a.slowTimer - dt);
  a.freezeBuild = Math.max(0, a.freezeBuild - dt * 0.25);
  a.empTimer = Math.max(0, a.empTimer - dt);
  a.stealthTimer = Math.max(0, a.stealthTimer - dt);
  a.overdriveTimer = Math.max(0, a.overdriveTimer - dt);
  a.phaseTimer = Math.max(0, a.phaseTimer - dt);
  a.stabilizerTimer = Math.max(0, a.stabilizerTimer - dt);
  a.anchorTimer = Math.max(0, a.anchorTimer - dt);
  a.radarScanTimer = Math.max(0, a.radarScanTimer - dt);
  a.jumpCd = Math.max(0, a.jumpCd - dt);
  a.launchCd = Math.max(0, a.launchCd - dt);
  a.ramCd = Math.max(0, a.ramCd - dt);
  if (a.ramTimer > 0) {
    a.ramTimer = Math.max(0, a.ramTimer - dt);
    if (a.ramTimer <= 0) a.ramHitIds.clear();
  }
  a.inLava = false;

  const cdRate = a.overdriveTimer > 0 ? 1.45 : a.empTimer > 0 ? 0.45 : 1;
  a.primaryCd = Math.max(0, a.primaryCd - dt * cdRate);
  a.secondaryCd = Math.max(0, a.secondaryCd - dt * cdRate);
  for (let i = 0; i < 4; i++) a.abilityCds[i] = Math.max(0, a.abilityCds[i] - dt * cdRate);
  a.recoil = Math.max(0, a.recoil - dt * 5 * (1 / Math.max(0.4, a.stats.modifiers.recoilMult)));
  a.fireStanceTimer = Math.max(0, a.fireStanceTimer - dt);
  const aimTarget = a.fireStanceTimer > 0 ? 1 : 0;
  a.aimStanceBlend += (aimTarget - a.aimStanceBlend) * Math.min(1, dt * (aimTarget > a.aimStanceBlend ? 12 : 6.5));
  if (a.activeAbilityAnim) {
    a.activeAbilityAnim.elapsed += dt;
    a.activeAbilityAnim.restrictionLeft = Math.max(0, a.activeAbilityAnim.restrictionLeft - dt);
    if (a.activeAbilityAnim.elapsed >= a.activeAbilityAnim.duration) {
      a.activeAbilityAnim = null;
    }
  }

  const regen = a.stats.energyRegen * (a.overdriveTimer > 0 ? 1.35 : 1);
  a.energy = Math.min(a.maxEnergy, a.energy + regen * dt);

  const cool = a.stats.coolingEfficiency * 0.65;
  a.heat = Math.max(0, a.heat - cool * dt);
  if (a.overheated && a.heat < 30) a.overheated = false;
}

function isInsideHazard(x: number, z: number, hz: ArenaDef['hazards'][number]): boolean {
  if (hz.width && hz.depth) {
    return Math.abs(x - hz.x) <= hz.width * 0.5 && Math.abs(z - hz.z) <= hz.depth * 0.5;
  }
  return Math.hypot(x - hz.x, z - hz.z) < hz.radius;
}

function sampleSupportHeight(x: number, z: number, curY: number, arena: ArenaDef): number {
  let best = arena.pitFloorY !== undefined ? arena.pitFloorY : 0;
  const stepTolerance = 1.15;

  if (arena.ramps) {
    for (const rp of arena.ramps) {
      const len = Math.hypot(rp.dirX, rp.dirZ) || 1;
      const ux = rp.dirX / len;
      const uz = rp.dirZ / len;
      const rx = -uz;
      const rz = ux;
      const dx = x - rp.x;
      const dz = z - rp.z;
      const along = dx * ux + dz * uz;
      const across = dx * rx + dz * rz;
      if (Math.abs(along) <= rp.length * 0.5 + 0.45 && Math.abs(across) <= rp.width * 0.5 + 0.45) {
        const t = clamp((along + rp.length * 0.5) / Math.max(0.01, rp.length), 0, 1);
        const ry = rp.lowY + (rp.highY - rp.lowY) * t;
        if (ry <= curY + stepTolerance && ry > best) best = ry;
      }
    }
  }

  for (const obs of arena.obstacles) {
    if (obs.kind === 'rotor') continue;
    if (obs.walkable === false) continue;
    const topY = (obs.kind === 'bridge' || obs.kind === 'platform')
      ? (obs.y ?? obs.height)
      : (obs.y ?? 0) + obs.height;
    if (topY > curY + stepTolerance) continue;

    const rot = obs.rotation ?? 0;
    const cos = Math.cos(-rot);
    const sin = Math.sin(-rot);
    const dx = x - obs.x;
    const dz = z - obs.z;
    const lx = dx * cos - dz * sin;
    const lz = dx * sin + dz * cos;
    if (Math.abs(lx) <= obs.width * 0.5 + 0.85 && Math.abs(lz) <= obs.depth * 0.5 + 0.85) {
      if (topY > best) best = topY;
    }
  }

  return best;
}

function resolveOBBCollision(a: CombatActor, cx: number, cz: number, w: number, d: number, botY: number, topY: number, rot: number, padR: number) {
  if (a.y + MECH_BALANCE.actorHeight <= botY || a.y >= topY - 0.55) return;
  const cos = Math.cos(-rot);
  const sin = Math.sin(-rot);
  const dx = a.x - cx;
  const dz = a.z - cz;
  const lx = dx * cos - dz * sin;
  const lz = dx * sin + dz * cos;
  const hx = w * 0.5 + padR;
  const hz = d * 0.5 + padR;
  if (Math.abs(lx) < hx && Math.abs(lz) < hz) {
    const px = hx - Math.abs(lx);
    const pz = hz - Math.abs(lz);
    let nxL = 0;
    let nzL = 0;
    if (px < pz) nxL = lx >= 0 ? px : -px;
    else nzL = lz >= 0 ? pz : -pz;
    const wc = Math.cos(rot);
    const ws = Math.sin(rot);
    a.x += nxL * wc - nzL * ws;
    a.z += nxL * ws + nzL * wc;
    if (px < pz) a.vx *= -0.15;
    else a.vz *= -0.15;
  }
}

/**
 * Solid ramp-wedge side & back collision: prevents entering UNDER or THROUGH the left/right side walls of a ramp!
 * Smoothly allows stepping in from the low mouth or stepping down from the top lip.
 */
function resolveRampSideCollision(a: CombatActor, arena: ArenaDef, padR: number) {
  if (!arena.ramps) return;
  for (const rp of arena.ramps) {
    const len = Math.hypot(rp.dirX, rp.dirZ) || 1;
    const ux = rp.dirX / len;
    const uz = rp.dirZ / len;
    const rx = -uz;
    const rz = ux;
    const dx = a.x - rp.x;
    const dz = a.z - rp.z;
    const along = dx * ux + dz * uz;
    const across = dx * rx + dz * rz;
    const halfL = rp.length * 0.5 + padR * 0.65;
    const halfW = rp.width * 0.5 + padR * 0.65;
    if (Math.abs(along) < halfL && Math.abs(across) < halfW) {
      const t = clamp((along + rp.length * 0.5) / Math.max(0.01, rp.length), 0, 1);
      const ry = rp.lowY + (rp.highY - rp.lowY) * t;
      // Only block when body sits genuinely BELOW the ramp deck (entering sideways/underneath!)
      if (a.y < ry - 1.15 && a.y + MECH_BALANCE.actorHeight > rp.lowY + 0.15) {
        const pushSide = halfW - Math.abs(across);
        const pushBack = halfL - along;
        if (pushSide <= pushBack) {
          const sgn = across >= 0 ? 1 : -1;
          a.x += rx * sgn * pushSide;
          a.z += rz * sgn * pushSide;
          const vn = a.vx * rx + a.vz * rz;
          if (vn * sgn < 0) { a.vx -= rx * vn * 1.15; a.vz -= rz * vn * 1.15; }
        } else {
          a.x += ux * pushBack;
          a.z += uz * pushBack;
          const vn = a.vx * ux + a.vz * uz;
          if (vn < 0) { a.vx -= ux * vn * 1.15; a.vz -= uz * vn * 1.15; }
        }
      }
    }
  }
}

function resolveSolidWorldCollisions(a: CombatActor, arena: ArenaDef, rotorAngles: Record<string, number>, padR: number) {
  for (const obs of arena.obstacles) {
    if (obs.kind === 'rotor') {
      const ang = rotorAngles[obs.id] ?? 0;
      resolveOBBCollision(a, obs.x, obs.z, obs.width, obs.depth, 0, obs.height, ang, padR);
      continue;
    }
    const topY = (obs.kind === 'bridge' || obs.kind === 'platform')
      ? (obs.y ?? obs.height)
      : (obs.y ?? 0) + obs.height;
    const botY = topY - obs.height;
    resolveOBBCollision(a, obs.x, obs.z, obs.width, obs.depth, botY, topY, obs.rotation ?? 0, padR);
  }
  resolveRampSideCollision(a, arena, padR);
}

/**
 * Elevation-aware solid robot-to-robot collision resolution with mass transfer
 * + Emergency Ram valid contact hit check!
 */
export function resolveActorCollisions(actors: CombatActor[], arena: ArenaDef, events: CombatEvent[]) {
  const minDist = MECH_BALANCE.actorRadius * 2;
  const H = MECH_BALANCE.actorHeight;

  for (let i = 0; i < actors.length; i++) {
    const a = actors[i];
    if (!a.alive) continue;
    for (let j = i + 1; j < actors.length; j++) {
      const b = actors[j];
      if (!b.alive) continue;

      // Respect vertical elevation — jumping over a grounded mech clears cleanly!
      if (a.y + H <= b.y + 0.35 || b.y + H <= a.y + 0.35) continue;

      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const dist = Math.hypot(dx, dz);

      if (dist >= minDist + 0.4) continue;

      const nx = dist > 0.001 ? dx / dist : 1;
      const nz = dist > 0.001 ? dz / dist : 0;

      // Emergency Ram contact damage (single-hit-per-charge guard!)
      if (a.ramTimer > 0 && !a.ramHitIds.has(b.id) && dist < minDist + 0.5) {
        a.ramHitIds.add(b.id);
        const dmg = clamp(MECH_BALANCE.ramBaseDamage + (a.stats.totalMass / 260) * 14, MECH_BALANCE.ramBaseDamage, MECH_BALANCE.ramMaxDamage);
        applyDamage(b, dmg, a, '#ff8e38', events, false, { hitX: (a.x + b.x) * 0.5, hitY: b.y + 2.6, hitZ: (a.z + b.z) * 0.5, dirX: nx, dirZ: nz, knockback: MECH_BALANCE.ramKnockbackImpulse });
        events.push({ kind: 'shockwave', x: (a.x + b.x) * 0.5, y: b.y + 2.2, z: (a.z + b.z) * 0.5, color: '#ff8e38', radius: 4.8 });
      }
      if (b.ramTimer > 0 && !b.ramHitIds.has(a.id) && dist < minDist + 0.5) {
        b.ramHitIds.add(a.id);
        const dmg = clamp(MECH_BALANCE.ramBaseDamage + (b.stats.totalMass / 260) * 14, MECH_BALANCE.ramBaseDamage, MECH_BALANCE.ramMaxDamage);
        applyDamage(a, dmg, b, '#ff8e38', events, false, { hitX: (a.x + b.x) * 0.5, hitY: a.y + 2.6, hitZ: (a.z + b.z) * 0.5, dirX: -nx, dirZ: -nz, knockback: MECH_BALANCE.ramKnockbackImpulse });
        events.push({ kind: 'shockwave', x: (a.x + b.x) * 0.5, y: a.y + 2.2, z: (a.z + b.z) * 0.5, color: '#ff8e38', radius: 4.8 });
      }

      if (dist >= minDist) continue;

      const overlap = minDist - dist;
      const mA = Math.max(40, a.stats.totalMass);
      const mB = Math.max(40, b.stats.totalMass);
      const wA = mB / (mA + mB);
      const wB = mA / (mA + mB);

      a.x -= nx * overlap * wA;
      a.z -= nz * overlap * wA;
      b.x += nx * overlap * wB;
      b.z += nz * overlap * wB;

      // Momentum transfer along contact normal (slide smoothly along tangent, zero jitter!)
      const rvx = b.vx - a.vx;
      const rvz = b.vz - a.vz;
      const velAlong = rvx * nx + rvz * nz;
      if (velAlong < 0) {
        const jImp = -(1 + MECH_BALANCE.collisionRestitution) * velAlong * MECH_BALANCE.collisionPushFactor;
        a.vx -= nx * jImp * wA;
        a.vz -= nz * jImp * wA;
        b.vx += nx * jImp * wB;
        b.vz += nz * jImp * wB;
      }

      // Clamp both inside non-ringOut arenas
      for (const act of [a, b]) {
        if (!arena.ringOut) {
          const dc = Math.hypot(act.x, act.z);
          if (dc > arena.radius - 1.5) {
            act.x = (act.x / dc) * (arena.radius - 1.5);
            act.z = (act.z / dc) * (arena.radius - 1.5);
          }
        }
      }
    }
  }
}

/**
 * Determines which humanoid hit zone a projectile/impact struck!
 * Matches Three.js humanoid rig local axes: +X = primary/right arm & leg, -X = secondary/left arm & leg, +Z = front, -Z = back.
 */
export function resolveHitZone(target: CombatActor, hx: number, hy: number, hz: number): HitZoneId {
  const dx = hx - target.x;
  const dz = hz - target.z;
  const c = Math.cos(target.facing);
  const s = Math.sin(target.facing);
  const lx = dx * c - dz * s;
  const lz = dx * s + dz * c;
  const ly = hy - target.y;

  if (ly >= 3.85 && Math.abs(lx) < 0.95) return 'head';
  if (ly < 2.2) return lx >= 0 ? 'leg_r' : 'leg_l';
  if (lz < -0.45 && ly >= 2.2 && ly < 4.1) return 'back';
  if (lx >= 0.68 && ly >= 2.2 && ly < 4.25) return 'arm_r';
  if (lx <= -0.68 && ly >= 2.2 && ly < 4.25) return 'arm_l';
  return 'torso';
}

function findPartForZone(a: CombatActor, zone: HitZoneId): PartRuntimeState | null {
  const parts = Object.values(a.partStates).filter((p) => !p.destroyed);
  if (zone === 'head') return parts.find((p) => p.slotRole === 'sensor') ?? null;
  if (zone === 'arm_r') return parts.find((p) => p.slotRole === 'primary') ?? null;
  if (zone === 'arm_l') return parts.find((p) => p.slotRole === 'secondary') ?? null;
  if (zone === 'torso') return parts.find((p) => p.slotRole === 'defence') ?? parts.find((p) => p.slotRole === 'enhancement') ?? null;
  if (zone === 'back') return parts.find((p) => p.slotRole === 'special') ?? parts.find((p) => p.slotRole === 'utility') ?? parts.find((p) => p.slotRole === 'enhancement') ?? null;
  return parts.find((p) => p.slotRole === 'movement') ?? null;
}

function applyZonePartDamage(a: CombatActor, zone: HitZoneId, dmg: number, events: CombatEvent[]) {
  if (a.isDummy && dmg <= 0) return;

  // Independent L/R leg destruction tracking!
  if (zone === 'leg_r' || zone === 'leg_l') {
    const leg = zone === 'leg_r' ? a.limbStates.legR : a.limbStates.legL;
    if (!leg.destroyed) {
      const prevHp = leg.hp;
      leg.hp = Math.max(0, leg.hp - dmg);
      if (leg.hp <= leg.maxHp * 0.5 && prevHp > leg.maxHp * 0.5) {
        events.push({ kind: 'alert', actorId: a.id, x: a.x, y: a.y + 1.2, z: a.z, color: '#ffb038', text: `${zone === 'leg_r' ? 'RIGHT' : 'LEFT'} LEG DAMAGED` });
      }
      if (leg.hp <= 0) {
        leg.disabled = true;
        leg.destroyed = true;
        recomputeActorRuntime(a);
        const legCount = a.legsDestroyedCount;
        events.push({
          kind: 'part_destroyed',
          actorId: a.id,
          partUid: zone,
          zone,
          componentId: a.design.parts.find((p) => p.slotRole === 'movement')?.componentId ?? 'bipedal_legs',
          slotRole: 'movement',
          x: a.x + (zone === 'leg_r' ? 0.55 : -0.55),
          y: a.y + 1.2,
          z: a.z,
          color: '#ff7033',
          text: legCount >= 2 ? 'BOTH LEGS DESTROYED — EMERGENCY MOVEMENT ACTIVE' : `${zone === 'leg_r' ? 'RIGHT' : 'LEFT'} LEG DESTROYED — HOPPING`
        });
      }
    }
  }

  const ps = findPartForZone(a, zone);
  if (!ps || ps.destroyed) return;

  ps.hp = Math.max(0, ps.hp - dmg);
  const newState = computeDamageState(ps.hp, ps.maxHp, ps.disabled, ps.destroyed);
  ps.state = newState;

  events.push({
    kind: 'part_hit',
    actorId: a.id,
    partUid: ps.uid,
    zone,
    hp: Math.round(ps.hp),
    maxHp: ps.maxHp,
    state: newState,
    x: a.x,
    y: a.y + (zone === 'head' ? 4.3 : zone.startsWith('leg') ? 1.2 : 3.2),
    z: a.z,
    color: newState === 'heavy_damaged' ? '#ff5252' : '#ffb83d'
  });

  if (ps.hp <= 0) {
    ps.disabled = true;
    ps.destroyed = true;
    ps.state = 'destroyed';
    const hadWeapon = a.hasAnyWeapon;
    recomputeActorRuntime(a);

    const roleMsg =
      ps.slotRole === 'primary' ? 'RIGHT WEAPON DISABLED'
      : ps.slotRole === 'secondary' ? 'LEFT WEAPON DISABLED'
      : ps.slotRole === 'sensor' ? 'SENSOR MODULE OFFLINE'
      : ps.slotRole === 'defence' ? 'DEFENCE MODULE DESTROYED'
      : ps.slotRole === 'utility' ? 'UTILITY MODULE DESTROYED'
      : ps.slotRole === 'special' ? 'SPECIAL MODULE OFFLINE'
      : ps.slotRole === 'movement' ? 'MOVEMENT SYSTEM DESTROYED — EMERGENCY MODE'
      : `${ps.label.toUpperCase()} OFFLINE`;

    events.push({
      kind: 'part_destroyed',
      actorId: a.id,
      partUid: ps.uid,
      componentId: ps.componentId,
      slotRole: ps.slotRole,
      zone,
      x: a.x,
      y: a.y + (zone === 'head' ? 4.3 : zone.startsWith('leg') ? 1.2 : 3.3),
      z: a.z,
      color: '#ff6b2b',
      text: roleMsg
    });

    if (hadWeapon && !a.hasAnyWeapon) {
      events.push({
        kind: 'alert',
        actorId: a.id,
        x: a.x,
        y: a.y + 3.4,
        z: a.z,
        color: '#ff8e38',
        text: 'ALL WEAPONS OFFLINE — EMERGENCY RAM AVAILABLE (LMB/J)'
      });
    }
  }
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
  nextId: () => number,
  rotorAngles: Record<string, number>
) {
  if (!a.alive) return;

  a.facing = input.yaw;
  a.aimPitch = clamp(input.pitch, -1.42, 1.42);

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

  // Boosting (Shift) — disabled while actively aiming/firing or restricted by stationary ability
  const abRestrict = a.activeAbilityAnim && a.activeAbilityAnim.restrictionLeft > 0 ? a.activeAbilityAnim : null;
  const allowRunNow = (!abRestrict || abRestrict.allowRun) && a.aimStanceBlend < 0.35;
  const canBoost = input.boost && allowRunNow && wishMag > 0.1 && a.energy > 6 && !a.overheated && a.anchorTimer <= 0;
  a.boostActive = canBoost;
  if (canBoost) {
    a.energy = Math.max(0, a.energy - 18 * dt);
    a.heat = Math.min(100, a.heat + 8 * dt);
    if (a.heat >= 100) a.overheated = true;
  }

  // Physical environmental hazards
  let terrainMult = 1.0;

  if (arena.hasLavaFloor && arena.pitFloorY !== undefined && a.y <= arena.pitFloorY + 0.55 && !a.stats.canFly) {
    a.inLava = true;
    applyDamage(a, 16 * dt, null, '#ff5c28', events, false, { hitX: a.x, hitY: a.y + 0.8, hitZ: a.z });
    a.heat = Math.min(100, a.heat + 16 * dt);
    terrainMult *= 0.82;
  }

  for (const hz of arena.hazards) {
    const active = (hazardStates[hz.id]?.phase ?? 'idle') === 'active';
    if (!active) continue;

    if (hz.kind === 'conveyor') {
      if (isInsideHazard(a.x, a.z, hz) && a.y < 1.0 && a.anchorTimer <= 0) {
        a.vx += (hz.dirX ?? 0) * hz.intensity * dt * 2.8;
        a.vz += (hz.dirZ ?? 0) * hz.intensity * dt * 2.8;
      }
      continue;
    }

    if (isInsideHazard(a.x, a.z, hz)) {
      if (hz.kind === 'lava' && !a.stats.canFly && a.y <= (arena.pitFloorY ?? -2.2) + 0.85) {
        a.inLava = true;
        applyDamage(a, hz.intensity * dt, null, '#ff5c28', events, false, { hitX: a.x, hitY: a.y + 0.8, hitZ: a.z });
        a.heat = Math.min(100, a.heat + 14 * dt);
      } else if (hz.kind === 'cryo') {
        a.freezeBuild = Math.min(1, a.freezeBuild + dt * 0.65);
        a.slowTimer = Math.max(a.slowTimer, 0.45 + a.freezeBuild * 0.5);
        a.heat = Math.max(0, a.heat - 28 * dt);
      } else if ((hz.kind === 'electric' || hz.kind === 'surge') && !a.stats.canFly && a.y < 0.8) {
        applyDamage(a, hz.intensity * dt, null, '#38e8ff', events, false, { hitX: a.x, hitY: a.y + 0.9, hitZ: a.z });
        a.shield = Math.max(0, a.shield - 16 * dt);
        a.empTimer = Math.max(a.empTimer, 0.4);
      } else if (hz.kind === 'steam' && a.y < 3.5) {
        applyDamage(a, hz.intensity * dt, null, '#d8edf5', events, false, { hitX: a.x, hitY: a.y + 1.5, hitZ: a.z });
        a.vy = Math.max(a.vy, 7.8);
      } else if ((hz.kind === 'crusher' || hz.kind === 'scrap_drop') && !a.stats.canFly && a.y < 3.2) {
        applyDamage(a, hz.intensity * dt, null, '#f5a623', events, false, { hitX: a.x, hitY: a.y + 4.1, hitZ: a.z });
      } else if (hz.kind === 'water' && !a.stats.canFly && a.y < 0.9) {
        if (a.stats.isAmphibious) terrainMult = 1.24;
        else if (!a.stats.canHover) terrainMult = 0.72;
      } else if ((hz.kind === 'wind' || hz.kind === 'current') && a.anchorTimer <= 0) {
        const push = a.stats.hasMagnetic ? 0.2 : 1.0;
        a.vx += (hz.dirX ?? 1) * hz.intensity * push * dt;
        a.vz += (hz.dirZ ?? 0) * hz.intensity * push * dt;
      } else if (hz.kind === 'thin_ice' && !a.stats.canFly && a.y < 0.5) {
        terrainMult *= 0.86;
        applyDamage(a, hz.intensity * dt, null, '#7ce8ff', events, false, { hitX: a.x, hitY: a.y + 0.6, hitZ: a.z });
      }
    }
  }

  // Launch pads
  if (arena.launchPads && a.launchCd <= 0) {
    for (const lp of arena.launchPads) {
      if (Math.hypot(a.x - lp.x, a.z - lp.z) <= lp.radius + 0.5 && Math.abs(a.y - lp.y) < 1.25) {
        a.vx = lp.vx;
        a.vy = lp.vy;
        a.vz = lp.vz;
        a.launchCd = lp.cooldown ?? 0.9;
        events.push({ kind: 'shockwave', x: lp.x, y: lp.y + 0.3, z: lp.z, color: '#38e8ff', radius: 4.5 });
        events.push({ kind: 'special', x: lp.x, y: lp.y + 1.2, z: lp.z, color: '#38e8ff', text: lp.label ?? 'LAUNCH!' });
        break;
      }
    }
  }

  if (arena.surfaceType === 'ice' && (a.stats.canHover || a.stats.canFly || a.stats.hasMagnetic)) terrainMult *= 1.08;
  if (a.stunTimer > 0) terrainMult *= 0.1;
  else if (a.staggerTimer > 0) terrainMult *= 0.58; // keeps control responsive during brief knockback!

  const freezeMult = 1 - a.freezeBuild * 0.36;
  const aimSpeedMult = 1 - a.aimStanceBlend * 0.24; // Smooth Run -> Aiming stance speed blend (~0.76x while shooting)
  const abilSpeedMult = abRestrict ? abRestrict.moveSpeedMult : 1.0;
  const mult = terrainMult * freezeMult * aimSpeedMult * abilSpeedMult * (a.slowTimer > 0 ? 0.66 : 1) * (a.overdriveTimer > 0 ? 1.32 : 1) * (canBoost ? 1.46 : 1) * (a.anchorTimer > 0 ? 0.25 : 1);
  const maxSpd = a.stats.movementSpeed * mult;
  const accel = a.stats.acceleration * (a.y > 0.3 ? 0.7 * a.stats.modifiers.airHandlingMult : 1) * mult;

  // During Emergency Ram lunge, bias velocity strongly along the player's ram vector
  if (a.ramTimer <= 0) {
    a.vx += wishX * accel * dt;
    a.vz += wishZ * accel * dt;
    const curSpd = Math.hypot(a.vx, a.vz);
    if (curSpd > maxSpd) {
      a.vx = (a.vx / curSpd) * maxSpd;
      a.vz = (a.vz / curSpd) * maxSpd;
    }
  }

  const supportBefore = sampleSupportHeight(a.x, a.z, a.y, arena);
  const grounded = a.y <= supportBefore + 0.24;

  // One-leg emergency hop impulse while moving!
  if (a.legsDestroyedCount === 1 && grounded && wishMag > 0.2 && !a.stats.canFly) {
    a.oneLegHopTimer -= dt;
    if (a.oneLegHopTimer <= 0) {
      a.oneLegHopTimer = 0.54;
      a.vy = Math.max(a.vy, MECH_BALANCE.oneLegHopImpulse);
    }
  }

  // Jump / Smooth Flight Climb (Space) & Descend (Ctrl / C)
  const ceilY = Math.max(24, a.stats.flightCeiling || 28);
  const climbing = a.stats.canFly && input.jump && a.anchorTimer <= 0 && a.energy > 2;
  const descending = a.stats.canFly && Boolean(input.descend) && a.anchorTimer <= 0;
  if (a.stats.canFly) {
    if (climbing) {
      const headroom = Math.max(0, ceilY - a.y);
      const climbCap = headroom < 4.5 ? Math.max(0.2, headroom * 3.4) : 16.5;
      a.vy = Math.min(climbCap, a.vy + 34 * dt);
      a.energy = Math.max(0, a.energy - 8.5 * dt);
    } else if (descending) {
      a.vy = Math.max(-15.5, a.vy - 30 * dt);
    }
  } else if (input.jump && a.anchorTimer <= 0 && grounded && a.jumpCd <= 0) {
    a.vy = Math.max(a.legsDestroyedCount >= 2 ? 5.8 : 10.6, a.stats.jumpPower * 1.15);
    a.jumpCd = a.legsDestroyedCount >= 2 ? 0.8 : 0.52;
  }

  const prevVy = a.vy;
  // Sub-stepped horizontal integration + solid obstacle/ramp-side/rotor collisions (prevents knockback wall clipping!)
  const moveStep = Math.hypot(a.vx, a.vz) * dt;
  const subSteps = Math.max(1, Math.min(4, Math.ceil(moveStep / 0.7)));
  const subDt = dt / subSteps;
  for (let s = 0; s < subSteps; s++) {
    a.x += a.vx * subDt;
    a.z += a.vz * subDt;
    resolveSolidWorldCollisions(a, arena, rotorAngles, 1.65);
  }
  a.y += a.vy * dt;

  const supportY = sampleSupportHeight(a.x, a.z, a.y, arena);
  if (a.stats.canFly) {
    // True zero-bounce inertial hover damping on release (world-datum ceiling, NEVER snaps to supportY + 12!)
    if (!climbing && !descending) {
      if (a.energy <= 2 && a.y > supportY + 0.25) {
        a.vy = Math.max(-6, a.vy - 4.2 * dt); // gentle power-loss glide
      } else {
        a.vy *= Math.pow(0.055, dt);
        if (Math.abs(a.vy) < 0.14) a.vy = 0;
      }
    }
    if (a.y < supportY) {
      if (a.wasAirborne && prevVy < -4.5) events.push({ kind: 'land', actorId: a.id, x: a.x, y: supportY, z: a.z, color: '#cfe0f0', impactVy: Math.abs(prevVy) });
      a.y = supportY;
      a.vy = Math.max(0, a.vy);
    }
    if (a.y > ceilY) {
      a.y = ceilY;
      if (a.vy > 0) a.vy = 0;
    }
  } else {
    if (a.y > supportY || a.vy > 0) a.vy -= 26 * dt;
    if (a.y <= supportY) {
      if (a.wasAirborne && prevVy < -4.5) {
        events.push({ kind: 'land', actorId: a.id, x: a.x, y: supportY, z: a.z, color: '#cfe0f0', impactVy: Math.abs(prevVy) });
      }
      a.y = supportY;
      a.vy = Math.max(0, a.vy);
    }
  }
  a.wasAirborne = a.y > supportY + 0.3;

  // Surface friction / stopping responsiveness
  let friction = arena.friction;
  if (wishMag < 0.05 && arena.surfaceType !== 'ice' && a.ramTimer <= 0) friction *= 0.85;
  if (arena.surfaceType === 'ice' && (a.stats.canHover || a.stats.hasMagnetic)) friction = 0.87;
  const damp = Math.pow(friction, dt * 60);
  a.vx *= damp;
  a.vz *= damp;

  const distC = Math.hypot(a.x, a.z);
  const maxR = arena.radius - 1.5;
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
      a.x = (a.x / distC) * maxR;
      a.z = (a.z / distC) * maxR;
    }
  }

  // Weapons (LMB / RMB) + Manual Emergency Ram fallback when ALL weapon components are destroyed!
  if (!a.overheated && a.stunTimer <= 0) {
    const pLive = Boolean(a.primaryWeapon && !a.partStates[a.primaryWeapon.part.uid]?.destroyed && !a.partStates[a.primaryWeapon.part.uid]?.disabled);
    const sLive = Boolean(a.secondaryWeapon && !a.partStates[a.secondaryWeapon.part.uid]?.destroyed && !a.partStates[a.secondaryWeapon.part.uid]?.disabled);

    if (input.firePrimary) {
      if (pLive && a.primaryWeapon && a.primaryCd <= 0) {
        fireManualWeapon(a, a.primaryWeapon, forwardX, forwardZ, true, projectiles, events, nextId);
      } else if (!pLive && !sLive && a.ramCd <= 0 && a.ramTimer <= 0) {
        triggerEmergencyRam(a, wishX, wishZ, forwardX, forwardZ, events);
      }
    }
    if (input.fireSecondary && sLive && a.secondaryWeapon && a.secondaryCd <= 0) {
      fireManualWeapon(a, a.secondaryWeapon, forwardX, forwardZ, false, projectiles, events, nextId);
    }
  }

  // Active Abilities (Q/E/R/F) — strictly checked against source component live status!
  const abInputs = [input.ability1, input.ability2, input.ability3, input.ability4];
  for (let i = 0; i < 4; i++) {
    if (abInputs[i] && a.abilities[i] && a.abilityEnabled[i] && a.abilityCds[i] <= 0 && !a.overheated) {
      activateManualAbility(a, i, a.abilities[i]!, wishX, wishZ, forwardX, forwardZ, arena, fields, events, nextId);
    }
  }
}

function triggerEmergencyRam(a: CombatActor, wishX: number, wishZ: number, fx: number, fz: number, events: CombatEvent[]) {
  if (a.energy < MECH_BALANCE.ramEnergyCost) return;
  a.energy = Math.max(0, a.energy - MECH_BALANCE.ramEnergyCost);
  a.heat = Math.min(100, a.heat + MECH_BALANCE.ramHeatCost);
  if (a.heat >= 100) a.overheated = true;

  const dirX = Math.hypot(wishX, wishZ) > 0.15 ? wishX : fx;
  const dirZ = Math.hypot(wishX, wishZ) > 0.15 ? wishZ : fz;
  const hasPropulsion = !a.movementDisabled || a.stats.canFly;
  const impulse = hasPropulsion ? MECH_BALANCE.ramImpulseWithPropulsion : MECH_BALANCE.ramImpulseNoPropulsion;

  a.ramDirX = dirX;
  a.ramDirZ = dirZ;
  a.ramTimer = MECH_BALANCE.ramDurationSec;
  a.ramCd = MECH_BALANCE.ramCooldownSec;
  a.ramHitIds.clear();
  a.vx = dirX * impulse;
  a.vz = dirZ * impulse;
  if (a.y < 0.3) a.vy = Math.max(a.vy, 3.6);

  events.push({ kind: 'ram', actorId: a.id, x: a.x, y: a.y + 2.2, z: a.z, dirX, dirZ, color: '#ff8e38', text: 'EMERGENCY RAM!' });
  events.push({ kind: 'shockwave', x: a.x, y: a.y + 1.4, z: a.z, color: '#ff8e38', radius: 3.6 });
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
  const dmg = (def.damage ?? 25) * (0.85 + pwrT * 0.0035) * (a.overdriveTimer > 0 ? 1.2 : 1) * (a.botDmgMult ?? 1);
  const cd = Math.max(0.24, (def.cooldown ?? 1.0) * (1.2 - freqT * 0.004));

  if (isPrimary) { a.primaryCd = cd; a.primaryMaxCd = cd; }
  else { a.secondaryCd = cd; a.secondaryMaxCd = cd; }

  a.energy = Math.max(0, a.energy - energyCost);
  a.heat = Math.min(100, a.heat + def.heatGeneration * (a.overdriveTimer > 0 ? 1.1 : 1));
  if (a.heat >= 100) a.overheated = true;

  const animProf = getWeaponAnimProfile(def.weaponKind, def.isMelee, dmg);
  a.recoil = Math.min(1.2, a.recoil + (animProf.recoilKick * 1.4) * a.stats.modifiers.recoilMult);
  // Smooth Run -> Aiming transition on firing!
  a.fireStanceTimer = Math.max(a.fireStanceTimer, 0.48);

  const spread = ((def.spread ?? 0.04) + (Math.hypot(a.vx, a.vz) > 5 ? 0.035 : 0)) * a.stats.modifiers.spreadMult;
  const yaw = a.facing + (Math.random() - 0.5) * spread;
  const pitch = a.aimPitch + (Math.random() - 0.5) * spread * 0.6;
  const dx = Math.sin(yaw) * Math.cos(pitch);
  const dy = Math.sin(pitch);
  const dz = Math.cos(yaw) * Math.cos(pitch);
  // Spawn right from the firing arm side!
  const sideSign = isPrimary ? 1 : -1;
  const rightX = Math.cos(a.facing) * sideSign;
  const rightZ = -Math.sin(a.facing) * sideSign;
  const mx = a.x + fx * 1.85 + rightX * 0.95;
  const my = a.y + 3.05;
  const mz = a.z + fz * 1.85 + rightZ * 0.95;

  events.push({ kind: 'muzzle', x: mx, y: my, z: mz, color: def.colorAccent });
  events.push({
    kind: 'fire',
    actorId: a.id,
    componentId: def.id,
    partUid: part.uid,
    slotRole: part.slotRole,
    mountId: part.mountId,
    weaponKind: def.weaponKind ?? 'pulse',
    isMelee: Boolean(def.isMelee),
    recoilStrength: animProf.recoilKick,
    dirX: dx,
    dirY: dy,
    dirZ: dz,
    x: mx,
    y: my,
    z: mz,
    color: def.colorAccent
  });

  if (def.isMelee) {
    projectiles.push({
      id: nextId(), ownerId: a.id, kind: def.weaponKind ?? 'blade',
      x: mx, y: my, z: mz, vx: dx * 19, vy: 0, vz: dz * 19,
      damage: dmg, knockback: animProf.knockbackImpulse, life: 0.25, color: def.colorAccent, bounces: 0,
      aoeRadius: def.aoeRadius ?? 2.8, pierceShield: def.weaponKind === 'blade'
    });
    if (def.weaponKind === 'hammer') {
      events.push({ kind: 'shockwave', x: mx + fx * 2, y: 0.2, z: mz + fz * 2, color: '#ff6b2b', radius: 6.8 });
    }
    return;
  }

  if (def.weaponKind === 'beam') {
    events.push({ kind: 'beam', x: mx, y: my, z: mz, tx: mx + dx * 42, ty: Math.max(0.4, my + dy * 42), tz: mz + dz * 42, color: def.colorAccent });
    projectiles.push({
      id: nextId(), ownerId: a.id, kind: 'beam',
      x: mx, y: my, z: mz, vx: dx * 135, vy: dy * 135, vz: dz * 135,
      damage: dmg, knockback: animProf.knockbackImpulse, life: 0.35, color: def.colorAccent, bounces: 0, aoeRadius: 0
    });
    return;
  }

  const spd = def.projectileSpeed ?? 44;
  const count = def.weaponKind === 'burst' ? 3 : def.weaponKind === 'rocket' ? 2 : 1;
  const isBomb = def.weaponKind === 'bomb';
  for (let i = 0; i < count; i++) {
    const off = (i - (count - 1) / 2) * 0.055;
    projectiles.push({
      id: nextId(), ownerId: a.id, kind: def.weaponKind ?? 'pulse',
      x: mx, y: my, z: mz,
      vx: Math.sin(yaw + off) * spd * Math.cos(pitch),
      vy: dy * spd + (isBomb ? 9.5 : 0),
      vz: Math.cos(yaw + off) * spd * Math.cos(pitch),
      damage: dmg / (count > 1 ? count * 0.72 : 1),
      knockback: animProf.knockbackImpulse / (count > 1 ? 1.4 : 1),
      life: def.weaponKind === 'disc' ? 2.5 : isBomb ? 3.4 : 1.8,
      color: def.colorAccent,
      bounces: def.weaponKind === 'disc' ? 3 : 0,
      aoeRadius: def.aoeRadius ?? (isBomb ? 6.5 : 0)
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

  const animSpec = getAbilityAnimSpec(ab.kind);
  a.activeAbilityAnim = {
    kind: ab.kind,
    elapsed: 0,
    duration: animSpec.animDuration,
    restrictionLeft: animSpec.restrictionSec,
    moveSpeedMult: animSpec.moveSpeedMult,
    allowRun: animSpec.allowRun
  };
  if (!animSpec.allowRun) {
    a.fireStanceTimer = Math.max(a.fireStanceTimer, animSpec.restrictionSec);
  }
  events.push({ kind: 'special', actorId: a.id, x: a.x, y: a.y + 1.8, z: a.z, color: ab.color, text: ab.name });

  switch (ab.kind) {
    case 'dash_burst':
      a.vx += dirX * 32;
      a.vz += dirZ * 32;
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
      fields.push({ id: nextId(), ownerId: a.id, kind: 'gravity', x: a.x + fx * 6, z: a.z + fz * 6, radius: 8.5, life: 2.6, strength: 20 });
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
    if (p.kind === 'bomb') {
      p.vy -= 18 * dt;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.z += p.vz * dt;

    // Ground/deck impact detonation for parabolic bomb shells
    if (p.kind === 'bomb') {
      const groundY = sampleSupportHeight(p.x, p.z, p.y + 0.5, arena);
      if (p.y <= groundY + 0.35) {
        const attacker = actors.find((a) => a.id === p.ownerId) ?? null;
        events.push({ kind: 'explosion', x: p.x, y: groundY + 0.45, z: p.z, color: p.color, radius: p.aoeRadius });
        events.push({ kind: 'shockwave', x: p.x, y: groundY + 0.28, z: p.z, color: p.color, radius: p.aoeRadius * 1.15 });
        for (const splash of actors) {
          if (!splash.alive || splash.id === p.ownerId) continue;
          const sd = Math.hypot(splash.x - p.x, splash.z - p.z);
          if (sd < p.aoeRadius + 1.8 && Math.abs(splash.y - groundY) < p.aoeRadius + 2.5) {
            const falloff = clamp(1 - sd / (p.aoeRadius + 2.2), 0.32, 1.0);
            applyDamage(splash, p.damage * falloff, attacker, p.color, events, false, {
              hitX: p.x, hitY: groundY + 0.8, hitZ: p.z,
              dirX: (splash.x - p.x) / Math.max(0.1, sd),
              dirZ: (splash.z - p.z) / Math.max(0.1, sd),
              knockback: Math.abs(p.knockback) * falloff * 1.1,
              isAoe: true
            });
          }
        }
        projectiles.splice(i, 1);
        continue;
      }
    }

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

    let hit = false;
    for (const target of actors) {
      if (!target.alive || target.id === p.ownerId) continue;
      if (Math.hypot(p.x - target.x, p.z - target.z) < 2.35 && Math.abs(p.y - (target.y + 2.6)) < 3.15) {
        const attacker = actors.find((a) => a.id === p.ownerId) ?? null;
        const pMag = Math.hypot(p.vx, p.vz) || 1;
        const dirX = p.vx / pMag;
        const dirZ = p.vz / pMag;

        if (p.kind === 'cryo') {
          target.slowTimer = Math.max(target.slowTimer, 2.2);
          fields.push({ id: p.id + 50000, ownerId: p.ownerId, kind: 'cryo', x: p.x, z: p.z, radius: 5, life: 3, strength: 1 });
        } else if (p.kind === 'gravity') {
          fields.push({ id: p.id + 60000, ownerId: p.ownerId, kind: 'gravity', x: p.x, z: p.z, radius: 7, life: 3, strength: 20 });
        }
        if (p.aoeRadius > 0) {
          events.push({ kind: 'explosion', x: p.x, y: p.y, z: p.z, color: p.color, radius: p.aoeRadius });
          // AoE splashes attenuated damage to nearby targets/parts
          for (const splash of actors) {
            if (!splash.alive || splash.id === p.ownerId || splash.id === target.id) continue;
            const sd = Math.hypot(splash.x - p.x, splash.z - p.z);
            if (sd < p.aoeRadius + 1.5) {
              const falloff = clamp(1 - sd / (p.aoeRadius + 2), 0.25, 0.85);
              applyDamage(splash, p.damage * falloff, attacker, p.color, events, false, {
                hitX: p.x, hitY: p.y, hitZ: p.z,
                dirX: (splash.x - p.x) / Math.max(0.1, sd),
                dirZ: (splash.z - p.z) / Math.max(0.1, sd),
                knockback: Math.abs(p.knockback) * falloff * 1.15,
                isAoe: true
              });
            }
          }
        }
        applyDamage(target, p.damage, attacker, p.color, events, p.pierceShield, {
          hitX: p.x, hitY: p.y, hitZ: p.z, dirX, dirZ, knockback: p.knockback
        });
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
  pierceShield = false,
  meta?: { hitX?: number; hitY?: number; hitZ?: number; dirX?: number; dirZ?: number; knockback?: number; isAoe?: boolean }
) {
  if (!target.alive || target.spawnProtect > 0) return;
  let dmg = amount * (1 - target.stats.modifiers.damageResist);
  if (target.phaseTimer > 0) dmg *= 0.4;
  if (target.stabilizerTimer > 0) dmg *= 0.72;

  const shieldedHit = !pierceShield && target.shield > 0 && target.empTimer <= 0;
  let rem = dmg;
  if (shieldedHit) {
    const absorbed = Math.min(target.shield, rem);
    target.shield -= absorbed;
    rem -= absorbed;
  }
  target.hp = Math.max(0, target.hp - rem);
  target.damageTaken += dmg;
  target.hitFlashTimer = 0.14;
  if (attacker) {
    attacker.damageDealt += dmg;
    attacker.score += dmg;
    target.lastHitBy = attacker.id;
  }

  // Per-component hit-zone damage (unshielded hits or shield bleed-through damages the targeted module!)
  if (meta?.hitX !== undefined && meta?.hitY !== undefined && meta?.hitZ !== undefined) {
    const zone = resolveHitZone(target, meta.hitX, meta.hitY, meta.hitZ);
    const partDmg = (shieldedHit ? rem : dmg) * (meta.isAoe ? MECH_BALANCE.partDamageRatioAoe : MECH_BALANCE.partDamageRatioDirect);
    if (partDmg > 0.4) {
      applyZonePartDamage(target, zone, partDmg, events);
    }
  }

  // Physical knockback impulse scaled by robot mass, stability, shield & airborne state!
  if (meta?.knockback && meta.dirX !== undefined && meta.dirZ !== undefined) {
    const massFactor = MECH_BALANCE.knockbackMassRef / Math.max(60, target.stats.totalMass);
    const stabFactor = 1 / (1 + target.stats.stability * 0.008);
    const airFactor = target.y > 0.4 ? MECH_BALANCE.knockbackAirborneMult : 1;
    const shieldFactor = shieldedHit ? MECH_BALANCE.knockbackShieldMult : 1;
    const anchorFactor = target.anchorTimer > 0 ? 0.18 : 1;
    const imp = clamp(meta.knockback * massFactor * stabFactor * airFactor * shieldFactor * anchorFactor, -MECH_BALANCE.knockbackMaxImpulse, MECH_BALANCE.knockbackMaxImpulse);
    target.vx += meta.dirX * imp;
    target.vz += meta.dirZ * imp;
    if (Math.abs(imp) >= MECH_BALANCE.hitStunHeavyThreshold) {
      target.staggerTimer = Math.max(target.staggerTimer, MECH_BALANCE.hitStunMaxSec);
    }
    events.push({
      kind: 'knockback',
      actorId: target.id,
      x: meta.hitX ?? target.x,
      y: meta.hitY ?? target.y + 2.6,
      z: meta.hitZ ?? target.z,
      dirX: meta.dirX,
      dirZ: meta.dirZ,
      strength: Math.abs(imp),
      heavy: Math.abs(imp) >= MECH_BALANCE.hitStunHeavyThreshold,
      shielded: shieldedHit,
      color
    });
  }

    events.push({
      kind: 'hit',
      actorId: target.id,
      attackerId: attacker?.id,
      x: meta?.hitX ?? target.x,
      y: meta?.hitY ?? target.y + 2.4,
      z: meta?.hitZ ?? target.z,
      color,
      text: `${Math.round(dmg)}`,
      shielded: shieldedHit
    });

  if (target.hp <= 0) {
    target.alive = false;
    if (attacker) {
      attacker.kills++;
      attacker.score += 500;
    }
    events.push({ kind: 'explosion', x: target.x, y: target.y + 2.2, z: target.z, color: '#ff7033', radius: 6.5 });
    events.push({ kind: 'eliminated', x: target.x, y: target.y + 2.2, z: target.z, color: '#ff7033', actorId: target.id, text: `${target.name} ELIMINATED` });
  }
}
