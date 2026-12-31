import type { AbilityDef } from './types';

export type AbilityComponentAction =
  | 'shield_emit'
  | 'shield_wall'
  | 'phase_shimmer'
  | 'radar_deploy'
  | 'repair_arms'
  | 'decoy_drop'
  | 'anchor_plant'
  | 'relay_launch'
  | 'dash_lean'
  | 'blink_warp'
  | 'gravity_slam'
  | 'emp_discharge'
  | 'stealth_crouch'
  | 'overdrive_vent'
  | 'stabilizer_brace';

export interface AbilityAnimSpec {
  kind: AbilityDef['kind'];
  clipName: string;
  action: AbilityComponentAction;
  animDuration: number;     // visual animation duration (separate from gameplay effect!)
  restrictionSec: number;   // how long running is restricted (<= animDuration)
  moveSpeedMult: number;    // multiplier during restriction (1.0+ for dash!)
  allowRun: boolean;
  torsoPitch: number;
  torsoYaw: number;
  armRaise: number;
  crouch: number;
  description: string;
}

/**
 * Exhaustive mechanical animation map covering ALL 17 existing ability kinds in MECHFORGE.
 * Animation durations & movement restrictions are intentionally decoupled from gameplay cooldowns!
 */
export const ABILITY_ANIM_SPECS: Record<AbilityDef['kind'], AbilityAnimSpec> = {
  shield_dome: {
    kind: 'shield_dome',
    clipName: 'ABIL_SHIELD_DOME',
    action: 'shield_emit',
    animDuration: 1.4,
    restrictionSec: 0.75,
    moveSpeedMult: 0.72,
    allowRun: false,
    torsoPitch: -0.06,
    torsoYaw: 0,
    armRaise: -0.35,
    crouch: 0.08,
    description: 'Extends chest emitters, projects dome barrier ring with controlled stance.'
  },
  directional_shield: {
    kind: 'directional_shield',
    clipName: 'ABIL_SHIELD_WALL',
    action: 'shield_wall',
    animDuration: 1.3,
    restrictionSec: 0.85,
    moveSpeedMult: 0.68,
    allowRun: false,
    torsoPitch: 0.05,
    torsoYaw: 0.16,
    armRaise: -0.58,
    crouch: 0.12,
    description: 'Braces shield arm forward, deploys curved hard-light bastion wall.'
  },
  reactive_barrier: {
    kind: 'reactive_barrier',
    clipName: 'ABIL_REACTIVE_BARRIER',
    action: 'shield_emit',
    animDuration: 1.0,
    restrictionSec: 0.55,
    moveSpeedMult: 0.78,
    allowRun: false,
    torsoPitch: -0.08,
    torsoYaw: 0,
    armRaise: -0.25,
    crouch: 0.06,
    description: 'Flares reactive armor fins outward with crisp energy ring surge.'
  },
  phase_veil: {
    kind: 'phase_veil',
    clipName: 'ABIL_PHASE_VEIL',
    action: 'phase_shimmer',
    animDuration: 1.2,
    restrictionSec: 0.45,
    moveSpeedMult: 0.85,
    allowRun: false,
    torsoPitch: -0.1,
    torsoYaw: 0.22,
    armRaise: -0.18,
    crouch: 0.12,
    description: 'Cycles phase emitters across chassis with translucent distortion shimmer.'
  },
  radar_scan: {
    kind: 'radar_scan',
    clipName: 'ABIL_RADAR_SCAN',
    action: 'radar_deploy',
    animDuration: 1.5,
    restrictionSec: 0.45,
    moveSpeedMult: 0.88,
    allowRun: true,
    torsoPitch: -0.04,
    torsoYaw: 0.14,
    armRaise: -0.05,
    crouch: 0,
    description: 'Raises sensor mast, rapid high-RPM dish spin & expanding scan pulse.'
  },
  sensor_relay: {
    kind: 'sensor_relay',
    clipName: 'ABIL_SENSOR_RELAY',
    action: 'relay_launch',
    animDuration: 1.2,
    restrictionSec: 0.5,
    moveSpeedMult: 0.82,
    allowRun: false,
    torsoPitch: -0.12,
    torsoYaw: -0.12,
    armRaise: -0.32,
    crouch: 0.04,
    description: 'Pops dorsal relay beacon upward and initiates tactical radar sweep.'
  },
  repair_drone: {
    kind: 'repair_drone',
    clipName: 'ABIL_REPAIR_DRONE',
    action: 'repair_arms',
    animDuration: 3.6,
    restrictionSec: 1.8,
    moveSpeedMult: 0.56,
    allowRun: false,
    torsoPitch: 0.14,
    torsoYaw: 0.12,
    armRaise: 0.22,
    crouch: 0.2,
    description: 'Deploys articulated welding arms from back with green repair arcs & sparks.'
  },
  emergency_repair_burst: {
    kind: 'emergency_repair_burst',
    clipName: 'ABIL_EMERG_REPAIR',
    action: 'repair_arms',
    animDuration: 2.2,
    restrictionSec: 1.1,
    moveSpeedMult: 0.52,
    allowRun: false,
    torsoPitch: 0.18,
    torsoYaw: 0,
    armRaise: 0.3,
    crouch: 0.24,
    description: 'Rapid emergency nanite surge with full welding-arm flash & seal retraction.'
  },
  decoy_beacon: {
    kind: 'decoy_beacon',
    clipName: 'ABIL_DECOY_DROP',
    action: 'decoy_drop',
    animDuration: 1.1,
    restrictionSec: 0.45,
    moveSpeedMult: 0.85,
    allowRun: false,
    torsoPitch: 0.1,
    torsoYaw: -0.2,
    armRaise: -0.4,
    crouch: 0.14,
    description: 'Tilts side launcher down and deploys spinning hologram decoy pod.'
  },
  tether_anchor: {
    kind: 'tether_anchor',
    clipName: 'ABIL_ANCHOR_PLANT',
    action: 'anchor_plant',
    animDuration: 1.4,
    restrictionSec: 1.2,
    moveSpeedMult: 0.32,
    allowRun: false,
    torsoPitch: 0.2,
    torsoYaw: 0,
    armRaise: 0.18,
    crouch: 0.32,
    description: 'Drops stance wide and slams magnetic lock clamps firmly into deck.'
  },
  dash_burst: {
    kind: 'dash_burst',
    clipName: 'ABIL_DASH_BURST',
    action: 'dash_lean',
    animDuration: 0.6,
    restrictionSec: 0.0,
    moveSpeedMult: 1.45,
    allowRun: true,
    torsoPitch: 0.36,
    torsoYaw: 0,
    armRaise: 0.38,
    crouch: 0.18,
    description: 'Deep forward jet-brace leaning aggressively into thruster burst.'
  },
  blink_step: {
    kind: 'blink_step',
    clipName: 'ABIL_BLINK_STEP',
    action: 'blink_warp',
    animDuration: 0.55,
    restrictionSec: 0.0,
    moveSpeedMult: 1.15,
    allowRun: true,
    torsoPitch: 0.28,
    torsoYaw: 0.24,
    armRaise: 0.25,
    crouch: 0.14,
    description: 'Phase-coil surge with rapid shoulder snap and warp ring discharge.'
  },
  gravity_pulse: {
    kind: 'gravity_pulse',
    clipName: 'ABIL_GRAVITY_PULSE',
    action: 'gravity_slam',
    animDuration: 1.1,
    restrictionSec: 0.65,
    moveSpeedMult: 0.66,
    allowRun: false,
    torsoPitch: 0.22,
    torsoYaw: -0.18,
    armRaise: -0.68,
    crouch: 0.16,
    description: 'Heaves arm emitter downward releasing imploding graviton shockwave.'
  },
  disruption_pulse: {
    kind: 'disruption_pulse',
    clipName: 'ABIL_EMP_DISRUPT',
    action: 'emp_discharge',
    animDuration: 1.25,
    restrictionSec: 0.72,
    moveSpeedMult: 0.68,
    allowRun: false,
    torsoPitch: -0.14,
    torsoYaw: 0,
    armRaise: -0.45,
    crouch: 0.14,
    description: 'Flares arms wide and discharges high-voltage spherical EMP burst.'
  },
  stealth_veil: {
    kind: 'stealth_veil',
    clipName: 'ABIL_STEALTH_VEIL',
    action: 'stealth_crouch',
    animDuration: 1.35,
    restrictionSec: 0.5,
    moveSpeedMult: 0.85,
    allowRun: true,
    torsoPitch: 0.16,
    torsoYaw: 0,
    armRaise: 0.12,
    crouch: 0.22,
    description: 'Tucks silhouette low as optical cloaking shimmer sweeps torso.'
  },
  overdrive: {
    kind: 'overdrive',
    clipName: 'ABIL_OVERDRIVE',
    action: 'overdrive_vent',
    animDuration: 1.5,
    restrictionSec: 0.65,
    moveSpeedMult: 0.78,
    allowRun: false,
    torsoPitch: -0.16,
    torsoYaw: 0,
    armRaise: 0.28,
    crouch: 0.06,
    description: 'Flashes core vents open, arches chest upward in glowing energy surge.'
  },
  stabilizer_field: {
    kind: 'stabilizer_field',
    clipName: 'ABIL_STABILIZER',
    action: 'stabilizer_brace',
    animDuration: 1.3,
    restrictionSec: 0.6,
    moveSpeedMult: 0.74,
    allowRun: false,
    torsoPitch: 0.06,
    torsoYaw: 0,
    armRaise: -0.12,
    crouch: 0.18,
    description: 'Plants gyroscopic stance emitting calm golden stabilization pulse.'
  }
};

export function getAbilityAnimSpec(kind: AbilityDef['kind']): AbilityAnimSpec {
  return ABILITY_ANIM_SPECS[kind];
}
