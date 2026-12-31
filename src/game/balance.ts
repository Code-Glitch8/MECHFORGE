import type { ComponentDef } from './types';

/**
 * Centralized MECHFORGE Gameplay Balance, Physics, Knockback, Collision,
 * Destruction & Data-Driven Animation Profiles.
 * Adjust tuning values here without scattering magic constants across modules.
 */
export const MECH_BALANCE = {
  // Catalog-wide rebalance factors (already applied directly to catalog definitions; kept here for reference/auditing)
  speedScale: 1.25,
  accelScale: 1.16,
  turnScale: 1.12,
  weaponDamageScale: 1.25,

  // Simplified humanoid dual-volume collision geometry
  actorRadius: 1.85,
  actorHeight: 4.9,
  collisionRestitution: 0.14,
  collisionPushFactor: 0.85,

  // Physical knockback parameters
  knockbackBaseImpulse: 5.5,
  knockbackMassRef: 135,
  knockbackMaxImpulse: 22,
  knockbackShieldMult: 0.42,
  knockbackAirborneMult: 1.28,
  hitStunHeavyThreshold: 12.5,
  hitStunMaxSec: 0.34,

  // Per-component destruction & hit-zone damage routing
  partDamageRatioDirect: 1.0,      // direct hit transfers 100% of mitigated dmg to the hit component too
  partDamageRatioAoe: 0.55,        // AoE splash spreads attenuated dmg to nearby parts
  partHeavyDamageRatio: 0.35,      // <= 35% HP = heavy_damaged (sparks/smoke/scorch)
  partDamagedRatio: 0.72,          // <= 72% HP = damaged (minor sparks/scorch)
  legHpFraction: 0.62,             // each humanoid leg (L/R) gets 62% of movement durability

  // Emergency movement multipliers when limbs / movement modules are disabled
  oneLegSpeedMult: 0.58,
  oneLegJumpMult: 0.78,
  oneLegHopImpulse: 6.2,
  bothLegsSpeedMult: 0.34,
  bothLegsJetpackMult: 0.78,       // flight/jetpack stays usable when legs lost!
  bothLegsEmergencyHopVy: 5.4,

  // Manual Emergency Ram / Thruster Charge (when ALL weapon components are disabled/destroyed!)
  ramCooldownSec: 2.6,
  ramDurationSec: 0.44,
  ramImpulseWithPropulsion: 34,
  ramImpulseNoPropulsion: 22,
  ramBaseDamage: 32,
  ramMaxDamage: 48,
  ramKnockbackImpulse: 18,
  ramEnergyCost: 14,
  ramHeatCost: 10
} as const;

export type ChassisWeightLabel = 'light' | 'balanced' | 'heavy';

export interface ChassisGaitProfile {
  label: ChassisWeightLabel;
  gaitRate: number;
  strideLen: number;
  bodyBob: number;
  lateralShift: number;
  leanMax: number;
  turnInertia: number;
  stopStiffness: number;
  landingSquash: number;
  knockbackMult: number;
}

export function getChassisWeightProfile(totalMass: number): ChassisGaitProfile {
  if (totalMass <= 132) {
    return {
      label: 'light',
      gaitRate: 1.24,
      strideLen: 1.12,
      bodyBob: 0.14,
      lateralShift: 0.08,
      leanMax: 0.19,
      turnInertia: 14,
      stopStiffness: 16,
      landingSquash: 0.24,
      knockbackMult: 1.25
    };
  }
  if (totalMass >= 195) {
    return {
      label: 'heavy',
      gaitRate: 0.84,
      strideLen: 0.90,
      bodyBob: 0.19,
      lateralShift: 0.17,
      leanMax: 0.10,
      turnInertia: 7.5,
      stopStiffness: 9,
      landingSquash: 0.48,
      knockbackMult: 0.68
    };
  }
  return {
    label: 'balanced',
    gaitRate: 1.0,
    strideLen: 1.0,
    bodyBob: 0.16,
    lateralShift: 0.12,
    leanMax: 0.14,
    turnInertia: 10.5,
    stopStiffness: 12.5,
    landingSquash: 0.34,
    knockbackMult: 1.0
  };
}

export interface WeaponAnimProfile {
  kind: string;
  recoilKick: number;       // forearm/arm pitch kick (rad)
  barrelKick: number;       // local -Z slide kick on barrel_ pivot (m)
  shoulderKick: number;     // arm root -Z shove (m)
  torsoKick: number;        // torso counter-yaw / pitch impulse
  recoveryStiffness: number;// spring return speed
  vibration: number;        // sustained micro-jitter for rotary/beam
  swingArc: number;         // melee slash arc (rad)
  knockbackImpulse: number; // projectile/attack impact impulse
  heavy: boolean;
}

export function getWeaponAnimProfile(weaponKind: string | undefined, isMelee = false, damage = 25): WeaponAnimProfile {
  const k = weaponKind ?? 'pulse';
  const dmgScale = Math.max(0.75, Math.min(1.65, damage / 42));

  if (isMelee || k === 'blade' || k === 'hammer' || k === 'punch' || k === 'ram' || k === 'shock') {
    const heavy = k === 'hammer' || k === 'ram';
    return {
      kind: k,
      recoilKick: heavy ? 0.42 : 0.25,
      barrelKick: 0.12,
      shoulderKick: heavy ? 0.34 : 0.2,
      torsoKick: heavy ? 0.26 : 0.16,
      recoveryStiffness: heavy ? 7 : 12,
      vibration: 0,
      swingArc: k === 'hammer' ? 1.55 : k === 'blade' ? 1.4 : 0.85,
      knockbackImpulse: (heavy ? 18 : 11) * dmgScale,
      heavy
    };
  }

  switch (k) {
    case 'arc':
      return { kind: k, recoilKick: 0.14, barrelKick: 0.16, shoulderKick: 0.08, torsoKick: 0.03, recoveryStiffness: 24, vibration: 0.08, swingArc: 0, knockbackImpulse: 4.5, heavy: false };
    case 'burst':
      return { kind: k, recoilKick: 0.34, barrelKick: 0.28, shoulderKick: 0.22, torsoKick: 0.11, recoveryStiffness: 11, vibration: 0.14, swingArc: 0, knockbackImpulse: 9.5 * dmgScale, heavy: true };
    case 'rocket':
      return { kind: k, recoilKick: 0.44, barrelKick: 0.22, shoulderKick: 0.34, torsoKick: 0.18, recoveryStiffness: 8.0, vibration: 0.05, swingArc: 0, knockbackImpulse: 15.5 * dmgScale, heavy: true };
    case 'bomb':
      return { kind: k, recoilKick: 0.54, barrelKick: 0.34, shoulderKick: 0.40, torsoKick: 0.24, recoveryStiffness: 6.5, vibration: 0.06, swingArc: 0, knockbackImpulse: 20.0 * dmgScale, heavy: true };
    case 'beam':
      return { kind: k, recoilKick: 0.18, barrelKick: 0.14, shoulderKick: 0.12, torsoKick: 0.07, recoveryStiffness: 14, vibration: 0.16, swingArc: 0, knockbackImpulse: 8.0 * dmgScale, heavy: false };
    case 'cryo':
      return { kind: k, recoilKick: 0.22, barrelKick: 0.20, shoulderKick: 0.14, torsoKick: 0.06, recoveryStiffness: 14, vibration: 0.05, swingArc: 0, knockbackImpulse: 6.5, heavy: false };
    case 'disc':
      return { kind: k, recoilKick: 0.24, barrelKick: 0.24, shoulderKick: 0.14, torsoKick: 0.08, recoveryStiffness: 16, vibration: 0.02, swingArc: 0, knockbackImpulse: 7.5, heavy: false };
    case 'sonic':
    case 'gravity':
      return { kind: k, recoilKick: 0.30, barrelKick: 0.22, shoulderKick: 0.20, torsoKick: 0.12, recoveryStiffness: 10, vibration: 0.09, swingArc: 0, knockbackImpulse: 12.0, heavy: true };
    case 'harpoon':
      return { kind: k, recoilKick: 0.32, barrelKick: 0.34, shoulderKick: 0.18, torsoKick: 0.10, recoveryStiffness: 10, vibration: 0.02, swingArc: 0, knockbackImpulse: -8.0, heavy: true };
    default:
      return { kind: k, recoilKick: 0.19, barrelKick: 0.19, shoulderKick: 0.11, torsoKick: 0.05, recoveryStiffness: 18, vibration: 0.02, swingArc: 0, knockbackImpulse: 6.2 * dmgScale, heavy: false };
  }
}

export function getComponentAnimKind(def: ComponentDef): string {
  if (def.category === 'weapon') return def.weaponKind ?? 'pulse';
  if (def.category === 'movement') {
    if (def.capabilities.includes('flight')) return 'flight';
    if (def.capabilities.includes('hover')) return 'hover';
    if (def.capabilities.includes('tracked')) return 'treads';
    if (def.capabilities.includes('wheeled')) return 'wheels';
    return 'legs';
  }
  return def.category;
}
