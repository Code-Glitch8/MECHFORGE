/**
 * Pure server-authoritative match simulation core for MECHFORGE.
 * Supports 1v1 AND 1v1v1v1 Four-Player Free-for-All with zero persistent storage.
 */

export const ARENA_CONFIGS = {
  cinder_basin: {
    radius: 52, ringOut: false, surfaceType: 'volcanic', friction: 0.91, pitFloorY: -2.2, hasLavaFloor: true,
    spawns: [{ x: -28, y: 0, z: -28, facing: Math.PI * 0.25 }, { x: 28, y: 0, z: 28, facing: -Math.PI * 0.75 }, { x: 28, y: 0, z: -28, facing: -Math.PI * 0.25 }, { x: -28, y: 0, z: 28, facing: Math.PI * 0.75 }],
    obstacles: [
      { id: 'cb_d_nw', kind: 'platform', x: -24, y: 0, z: -24, width: 22, depth: 22, height: 2.2 },
      { id: 'cb_d_se', kind: 'platform', x: 24, y: 0, z: 24, width: 22, depth: 22, height: 2.2 },
      { id: 'cb_d_ne', kind: 'platform', x: 24, y: 0, z: -24, width: 22, depth: 22, height: 2.2 },
      { id: 'cb_d_sw', kind: 'platform', x: -24, y: 0, z: 24, width: 22, depth: 22, height: 2.2 },
      { id: 'cb_mid', kind: 'platform', x: 0, y: 0, z: 0, width: 20, depth: 20, height: 2.2 },
      { id: 'cb_br_n', kind: 'bridge', x: 0, y: 0, z: -22, width: 10, depth: 24, height: 2.2 },
      { id: 'cb_br_s', kind: 'bridge', x: 0, y: 0, z: 22, width: 10, depth: 24, height: 2.2 },
      { id: 'cb_br_w', kind: 'bridge', x: -22, y: 0, z: 0, width: 24, depth: 10, height: 2.2 },
      { id: 'cb_br_e', kind: 'bridge', x: 22, y: 0, z: 0, width: 24, depth: 10, height: 2.2 },
      { id: 'cb_upper_c', kind: 'platform', x: 0, y: 4.2, z: 0, width: 14, depth: 14, height: 1.2 },
      { id: 'cb_upper_w', kind: 'platform', x: -30, y: 4.2, z: 0, width: 12, depth: 14, height: 1.2 },
      { id: 'cb_upper_e', kind: 'platform', x: 30, y: 4.2, z: 0, width: 12, depth: 14, height: 1.2 },
      { id: 'cb_p1', kind: 'pillar', x: -17, y: 0, z: -17, width: 3.8, depth: 3.8, height: 7.5 },
      { id: 'cb_p2', kind: 'pillar', x: 17, y: 0, z: 17, width: 3.8, depth: 3.8, height: 7.5 },
      { id: 'cb_p3', kind: 'pillar', x: 17, y: 0, z: -17, width: 3.8, depth: 3.8, height: 7.5 },
      { id: 'cb_p4', kind: 'pillar', x: -17, y: 0, z: 17, width: 3.8, depth: 3.8, height: 7.5 }
    ],
    ramps: [
      { x: 0, z: -38, width: 6, length: 9, lowY: -2.2, highY: 0, dirX: 0, dirZ: 1 },
      { x: 0, z: 38, width: 6, length: 9, lowY: -2.2, highY: 0, dirX: 0, dirZ: -1 },
      { x: -38, z: 0, width: 6, length: 9, lowY: -2.2, highY: 0, dirX: 1, dirZ: 0 },
      { x: 38, z: 0, width: 6, length: 9, lowY: -2.2, highY: 0, dirX: -1, dirZ: 0 },
      { x: 0, z: -12.5, width: 5.5, length: 11, lowY: 0, highY: 4.2, dirX: 0, dirZ: 1 },
      { x: 0, z: 12.5, width: 5.5, length: 11, lowY: 0, highY: 4.2, dirX: 0, dirZ: -1 }
    ],
    launchPads: [
      { x: -18, y: 0, z: 0, radius: 2.6, vx: -8, vy: 18, vz: 0 },
      { x: 18, y: 0, z: 0, radius: 2.6, vx: 8, vy: 18, vz: 0 },
      { x: -13, y: -2.2, z: -10, radius: 3.0, vx: -6, vy: 17, vz: -6 },
      { x: 13, y: -2.2, z: 10, radius: 3.0, vx: 6, vy: 17, vz: 6 }
    ],
    hazards: [
      { id: 'cb_lava_pit_nw', kind: 'lava', x: -12, z: -12, width: 12, depth: 12, radius: 6, intensity: 14 },
      { id: 'cb_lava_pit_se', kind: 'lava', x: 12, z: 12, width: 12, depth: 12, radius: 6, intensity: 14 },
      { id: 'cb_lava_pit_ne', kind: 'lava', x: 12, z: -12, width: 12, depth: 12, radius: 6, intensity: 14 },
      { id: 'cb_lava_pit_sw', kind: 'lava', x: -12, z: 12, width: 12, depth: 12, radius: 6, intensity: 14 }
    ]
  },
  frostbite_foundry: {
    radius: 52, ringOut: false, surfaceType: 'ice', friction: 0.968,
    spawns: [{ x: -28, y: 0, z: -28, facing: Math.PI * 0.25 }, { x: 28, y: 0, z: 28, facing: -Math.PI * 0.75 }, { x: 28, y: 0, z: -28, facing: -Math.PI * 0.25 }, { x: -28, y: 0, z: 28, facing: Math.PI * 0.75 }],
    obstacles: [
      { id: 'ff_s1', kind: 'structure', x: 0, z: 0, width: 6.2, depth: 6.2, height: 8.0, rotation: 0.78 },
      { id: 'ff_w1', kind: 'wall', x: -20, z: 0, width: 2.8, depth: 14.0, height: 4.6 },
      { id: 'ff_w2', kind: 'wall', x: 20, z: 0, width: 2.8, depth: 14.0, height: 4.6 },
      { id: 'ff_w3', kind: 'wall', x: 0, z: -24, width: 12.0, depth: 2.8, height: 4.2 },
      { id: 'ff_w4', kind: 'wall', x: 0, z: 24, width: 12.0, depth: 2.8, height: 4.2 },
      { id: 'ff_dk1', kind: 'platform', x: -28, y: 1.8, z: -18, width: 12, depth: 10, height: 1.8 },
      { id: 'ff_dk2', kind: 'platform', x: 28, y: 1.8, z: 18, width: 12, depth: 10, height: 1.8 }
    ],
    ramps: [
      { x: -28, z: -9.5, width: 6, length: 7, lowY: 0, highY: 1.8, dirX: 0, dirZ: -1 },
      { x: 28, z: 9.5, width: 6, length: 7, lowY: 0, highY: 1.8, dirX: 0, dirZ: 1 }
    ],
    launchPads: [],
    hazards: [
      { id: 'ff_cryo1', kind: 'cryo', x: -11, z: 14, width: 7, depth: 14, radius: 5, intensity: 1, period: 7.0, telegraph: 1.8 },
      { id: 'ff_cryo2', kind: 'cryo', x: 11, z: -14, width: 7, depth: 14, radius: 5, intensity: 1, period: 7.0, telegraph: 1.8 },
      { id: 'ff_thin1', kind: 'thin_ice', x: 0, z: -13, width: 11, depth: 7, radius: 5, intensity: 10, period: 9.5, telegraph: 2.2 },
      { id: 'ff_thin2', kind: 'thin_ice', x: 0, z: 13, width: 11, depth: 7, radius: 5, intensity: 10, period: 9.5, telegraph: 2.2 }
    ]
  },
  stormglass_grid: {
    radius: 50, ringOut: false, surfaceType: 'electric', friction: 0.92,
    spawns: [{ x: -26, y: 0, z: -26, facing: Math.PI * 0.25 }, { x: 26, y: 0, z: 26, facing: -Math.PI * 0.75 }, { x: 26, y: 0, z: -26, facing: -Math.PI * 0.25 }, { x: -26, y: 0, z: 26, facing: Math.PI * 0.75 }],
    obstacles: [
      { id: 'sg_p0', kind: 'pillar', x: 0, z: 0, width: 6.2, depth: 6.2, height: 10.0 },
      { id: 'sg_w1', kind: 'wall', x: -16, z: -16, width: 2.6, depth: 10.0, height: 4.5, rotation: 0.785 },
      { id: 'sg_w2', kind: 'wall', x: 16, z: 16, width: 2.6, depth: 10.0, height: 4.5, rotation: 0.785 },
      { id: 'sg_w3', kind: 'wall', x: 16, z: -16, width: 2.6, depth: 10.0, height: 4.5, rotation: -0.785 },
      { id: 'sg_w4', kind: 'wall', x: -16, z: 16, width: 2.6, depth: 10.0, height: 4.5, rotation: -0.785 },
      { id: 'sg_walk_w', kind: 'bridge', x: -26, y: 1.5, z: 0, width: 6.0, depth: 26, height: 1.5 },
      { id: 'sg_walk_e', kind: 'bridge', x: 26, y: 1.5, z: 0, width: 6.0, depth: 26, height: 1.5 }
    ],
    ramps: [
      { x: -26, z: -16, width: 5.5, length: 6, lowY: 0, highY: 1.5, dirX: 0, dirZ: 1 },
      { x: -26, z: 16, width: 5.5, length: 6, lowY: 0, highY: 1.5, dirX: 0, dirZ: -1 },
      { x: 26, z: -16, width: 5.5, length: 6, lowY: 0, highY: 1.5, dirX: 0, dirZ: 1 },
      { x: 26, z: 16, width: 5.5, length: 6, lowY: 0, highY: 1.5, dirX: 0, dirZ: -1 }
    ],
    launchPads: [],
    hazards: [
      { id: 'sg_e1', kind: 'electric', x: 0, z: -20, width: 14, depth: 10, radius: 6, intensity: 14, period: 6.0, telegraph: 1.6 },
      { id: 'sg_e2', kind: 'electric', x: 0, z: 20, width: 14, depth: 10, radius: 6, intensity: 14, period: 6.0, telegraph: 1.6 },
      { id: 'sg_con1', kind: 'surge', x: -15, z: 0, width: 6, depth: 24, radius: 5, intensity: 12, period: 7.5, telegraph: 1.8 },
      { id: 'sg_con2', kind: 'surge', x: 15, z: 0, width: 6, depth: 24, radius: 5, intensity: 12, period: 7.5, telegraph: 1.8 }
    ]
  },
  scrap_cathedral: {
    radius: 52, ringOut: false, surfaceType: 'scrap', friction: 0.905,
    spawns: [{ x: -28, y: 0, z: -28, facing: Math.PI * 0.25 }, { x: 28, y: 0, z: 28, facing: -Math.PI * 0.75 }, { x: 28, y: 0, z: -28, facing: -Math.PI * 0.25 }, { x: -28, y: 0, z: 28, facing: Math.PI * 0.75 }],
    obstacles: [
      { id: 'sc_c1', kind: 'crate', x: -18, z: -6, width: 6.5, depth: 4.0, height: 4.4 },
      { id: 'sc_c2', kind: 'crate', x: 18, z: 6, width: 6.5, depth: 4.0, height: 4.4 },
      { id: 'sc_w1', kind: 'pillar', x: -24, z: 18, width: 4.2, depth: 4.2, height: 9.0 },
      { id: 'sc_w2', kind: 'pillar', x: 24, z: -18, width: 4.2, depth: 4.2, height: 9.0 },
      { id: 'sc_pl_c', kind: 'platform', x: 0, y: 4.4, z: 0, width: 12, depth: 12, height: 1.2 },
      { id: 'sc_cat_w', kind: 'bridge', x: -28, y: 4.4, z: 0, width: 8, depth: 24, height: 1.1 },
      { id: 'sc_cat_e', kind: 'bridge', x: 28, y: 4.4, z: 0, width: 8, depth: 24, height: 1.1 }
    ],
    ramps: [
      { x: 0, z: -12, width: 6, length: 12, lowY: 0, highY: 4.4, dirX: 0, dirZ: 1 },
      { x: 0, z: 12, width: 6, length: 12, lowY: 0, highY: 4.4, dirX: 0, dirZ: -1 },
      { x: -28, z: -17.5, width: 6, length: 11, lowY: 0, highY: 4.4, dirX: 0, dirZ: 1 },
      { x: 28, z: 17.5, width: 6, length: 11, lowY: 0, highY: 4.4, dirX: 0, dirZ: -1 }
    ],
    launchPads: [
      { x: -12, y: 0, z: 0, radius: 2.6, vx: -10, vy: 18, vz: 0 },
      { x: 12, y: 0, z: 0, radius: 2.6, vx: 10, vy: 18, vz: 0 }
    ],
    hazards: [
      { id: 'sc_conv1', kind: 'conveyor', x: -10, z: 0, width: 5.5, depth: 34, radius: 5.5, intensity: 13, dirX: 0, dirZ: 1 },
      { id: 'sc_conv2', kind: 'conveyor', x: 10, z: 0, width: 5.5, depth: 34, radius: 5.5, intensity: 13, dirX: 0, dirZ: -1 },
      { id: 'sc_cr1', kind: 'crusher', x: 0, z: -24, width: 8, depth: 8, radius: 4.5, intensity: 30, period: 7.5, telegraph: 2.0 },
      { id: 'sc_cr2', kind: 'crusher', x: 0, z: 24, width: 8, depth: 8, radius: 4.5, intensity: 30, period: 7.5, telegraph: 2.0 },
      { id: 'sc_drop1', kind: 'scrap_drop', x: -20, z: 10, width: 8, depth: 8, radius: 4.0, intensity: 22, period: 8.5, telegraph: 2.2 },
      { id: 'sc_drop2', kind: 'scrap_drop', x: 20, z: -10, width: 8, depth: 8, radius: 4.0, intensity: 22, period: 8.5, telegraph: 2.2 }
    ]
  },
  skyrail_citadel: {
    radius: 44, ringOut: true, surfaceType: 'sky', friction: 0.92,
    spawns: [{ x: -22, y: 0, z: -22, facing: Math.PI * 0.25 }, { x: 22, y: 0, z: 22, facing: -Math.PI * 0.75 }, { x: 22, y: 0, z: -22, facing: -Math.PI * 0.25 }, { x: -22, y: 0, z: 22, facing: Math.PI * 0.75 }],
    obstacles: [
      { id: 'sr_mid_w', kind: 'platform', x: -20, y: 4.4, z: 0, width: 12, depth: 18, height: 1.2 },
      { id: 'sr_mid_e', kind: 'platform', x: 20, y: 4.4, z: 0, width: 12, depth: 18, height: 1.2 },
      { id: 'sr_top_c', kind: 'platform', x: 0, y: 8.4, z: 0, width: 14, depth: 12, height: 1.2 },
      { id: 'sr_t1', kind: 'pillar', x: -12, z: -18, width: 3.2, depth: 3.2, height: 6.2 },
      { id: 'sr_t2', kind: 'pillar', x: 12, z: 18, width: 3.2, depth: 3.2, height: 6.2 }
    ],
    ramps: [
      { x: -20, z: -15, width: 6, length: 12, lowY: 0, highY: 4.4, dirX: 0, dirZ: 1 },
      { x: 20, z: 15, width: 6, length: 12, lowY: 0, highY: 4.4, dirX: 0, dirZ: -1 },
      { x: -10.5, z: 0, width: 5.5, length: 7, lowY: 4.4, highY: 8.4, dirX: 1, dirZ: 0 },
      { x: 10.5, z: 0, width: 5.5, length: 7, lowY: 4.4, highY: 8.4, dirX: -1, dirZ: 0 }
    ],
    launchPads: [
      { x: 0, y: 0, z: -20, radius: 2.8, vx: 0, vy: 22, vz: 10 },
      { x: 0, y: 0, z: 20, radius: 2.8, vx: 0, vy: 22, vz: -10 },
      { x: -20, y: 4.4, z: 6, radius: 2.4, vx: 11, vy: 15, vz: -3 },
      { x: 20, y: 4.4, z: -6, radius: 2.4, vx: -11, vy: 15, vz: 3 }
    ],
    hazards: [
      { id: 'sr_w1', kind: 'wind', x: 0, z: -14, width: 22, depth: 8, radius: 7, intensity: 13, dirX: 1, dirZ: 0 },
      { id: 'sr_w2', kind: 'wind', x: 0, z: 14, width: 22, depth: 8, radius: 7, intensity: 13, dirX: -1, dirZ: 0 },
      { id: 'sr_br1', kind: 'collapsing', x: -31, z: 0, width: 8, depth: 8, radius: 4, intensity: 10, period: 10.0, telegraph: 2.4 },
      { id: 'sr_br2', kind: 'collapsing', x: 31, z: 0, width: 8, depth: 8, radius: 4, intensity: 10, period: 10.0, telegraph: 2.4 }
    ]
  },
  hydrocore_reactor: {
    radius: 50, ringOut: false, surfaceType: 'hydro', friction: 0.915,
    spawns: [{ x: -26, y: 0, z: -26, facing: Math.PI * 0.25 }, { x: 26, y: 0, z: 26, facing: -Math.PI * 0.75 }, { x: 26, y: 0, z: -26, facing: -Math.PI * 0.25 }, { x: -26, y: 0, z: 26, facing: Math.PI * 0.75 }],
    obstacles: [
      { id: 'hc_core', kind: 'pillar', x: 0, z: 0, width: 5.5, depth: 5.5, height: 10.5 },
      { id: 'hc_rot1', kind: 'rotor', x: 0, z: 0, width: 24.0, depth: 1.8, height: 3.6, rotSpeed: 0.42 },
      { id: 'hc_c1', kind: 'crate', x: -22, z: 0, width: 4.8, depth: 8.5, height: 4.0 },
      { id: 'hc_c2', kind: 'crate', x: 22, z: 0, width: 4.8, depth: 8.5, height: 4.0 },
      { id: 'hc_wk_n', kind: 'bridge', x: 0, y: 1.4, z: -26, width: 16, depth: 5.5, height: 1.4 },
      { id: 'hc_wk_s', kind: 'bridge', x: 0, y: 1.4, z: 26, width: 16, depth: 5.5, height: 1.4 }
    ],
    ramps: [
      { x: -11, z: -26, width: 5.5, length: 6, lowY: 0, highY: 1.4, dirX: 1, dirZ: 0 },
      { x: 11, z: 26, width: 5.5, length: 6, lowY: 0, highY: 1.4, dirX: -1, dirZ: 0 }
    ],
    launchPads: [],
    hazards: [
      { id: 'hc_w1', kind: 'water', x: -16, z: 16, width: 18, depth: 12, radius: 7.5, intensity: 1 },
      { id: 'hc_w2', kind: 'water', x: 16, z: -16, width: 18, depth: 12, radius: 7.5, intensity: 1 },
      { id: 'hc_cur1', kind: 'current', x: 0, z: -17, width: 22, depth: 6.5, radius: 5, intensity: 14, dirX: 1, dirZ: 0 },
      { id: 'hc_cur2', kind: 'current', x: 0, z: 17, width: 22, depth: 6.5, radius: 5, intensity: 14, dirX: -1, dirZ: 0 },
      { id: 'hc_st1', kind: 'steam', x: -16, z: -14, width: 8, depth: 6, radius: 4.5, intensity: 13, period: 6.5, telegraph: 1.6 },
      { id: 'hc_st2', kind: 'steam', x: 16, z: 14, width: 8, depth: 6, radius: 4.5, intensity: 13, period: 6.5, telegraph: 1.6 }
    ]
  }
};

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

// Sanitize client-supplied combat snapshot into safe server-bounded stats
export function sanitizeSummaryStats(raw) {
  const s = raw || {};
  return {
    maxHp: clamp(Number(s.coreDurability) || 500, 260, 1400),
    maxShield: clamp(Number(s.maxShield) || 0, 0, 520),
    maxEnergy: clamp(Number(s.energyCapacity) || 120, 60, 320),
    energyRegen: clamp(Number(s.energyRegen) || 26, 12, 85),
    cooling: clamp(Number(s.coolingEfficiency) || 32, 12, 140),
    speed: clamp(Number(s.movementSpeed) || 14, 8, 28),
    accel: clamp(Number(s.acceleration) || 20, 10, 48),
    jumpPower: clamp(Number(s.jumpPower) || 9, 4, 22),
    canFly: Boolean(s.canFly),
    canHover: Boolean(s.canHover),
    isAmphibious: Boolean(s.isAmphibious),
    hasMagnetic: Boolean(s.hasMagnetic),
    damageResist: clamp(Number(s.modifiers?.damageResist) || 0, 0, 0.48),
    repairMult: clamp(Number(s.modifiers?.repairMult) || 1, 0.75, 1.65),
    abCdMult: clamp(Number(s.modifiers?.abilityCooldownMult) || 1, 0.65, 1.25),
    abEnMult: clamp(Number(s.modifiers?.abilityEnergyMult) || 1, 0.65, 1.25),
    primaryDmg: clamp(Number(s.primaryDmg) || 24, 10, 90),
    primaryCd: clamp(Number(s.primaryCd) || 0.75, 0.25, 3.5),
    primarySpeed: clamp(Number(s.primarySpeed) || 44, 18, 120),
    primaryEnergy: clamp(Number(s.primaryEnergy) || 8, 0, 35),
    primaryHeat: clamp(Number(s.primaryHeat) || 5, 0, 30),
    primaryKind: String(s.primaryKind || 'pulse'),
    secondaryDmg: clamp(Number(s.secondaryDmg) || 0, 0, 90),
    secondaryCd: clamp(Number(s.secondaryCd) || 1.5, 0.25, 4.5),
    secondarySpeed: clamp(Number(s.secondarySpeed) || 36, 18, 120),
    secondaryEnergy: clamp(Number(s.secondaryEnergy) || 12, 0, 35),
    secondaryHeat: clamp(Number(s.secondaryHeat) || 8, 0, 30),
    secondaryKind: String(s.secondaryKind || 'rocket'),
    abilities: Array.isArray(s.abilities) ? s.abilities.slice(0, 4) : []
  };
}

export class AuthoritativeMatch {
  constructor({ id, mode, arenaId, durationSec, players }) {
    this.id = id;
    this.mode = mode; // 'quick_1v1' | 'ranked_1v1' | 'ffa_4p' | 'private_1v1' | 'private_ffa'
    this.arenaId = ARENA_CONFIGS[arenaId] ? arenaId : 'cinder_basin';
    this.arena = ARENA_CONFIGS[this.arenaId];
    this.maxDuration = clamp(Number(durationSec) || 150, 60, 300);
    this.elapsed = 0;
    this.countdown = 3.0;
    this.finished = false;
    this.standings = null;
    this.projectiles = [];
    this.fields = [];
    this.events = [];
    this.hazardStates = {};
    this.nextProjId = 1;
    this.elimOrder = [];
    const palette = ['#38bdf8', '#f07148', '#58d68d', '#e5be4f'];

    this.actors = players.map((p, idx) => {
      const sp = this.arena.spawns[idx % 4];
      const st = sanitizeSummaryStats(p.summaryStats);
      return {
        id: p.id,
        name: String(p.name || `PILOT-${idx + 1}`).slice(0, 22),
        design: p.design,
        color: palette[idx % 4],
        stats: st,
        x: sp.x,
        y: st.canFly ? 2.2 : 0,
        z: sp.z,
        vx: 0,
        vy: 0,
        vz: 0,
        facing: sp.facing,
        aimPitch: 0,
        hp: st.maxHp,
        maxHp: st.maxHp,
        shield: st.maxShield,
        maxShield: st.maxShield,
        energy: st.maxEnergy,
        maxEnergy: st.maxEnergy,
        heat: 0,
        overheated: false,
        alive: true,
        ringOut: false,
        connected: true,
        spawnProtect: 3.0,
        slowTimer: 0,
        empTimer: 0,
        stealthTimer: 0,
        overdriveTimer: 0,
        phaseTimer: 0,
        stabilizerTimer: 0,
        anchorTimer: 0,
        radarScanTimer: 0,
        primaryCd: 0,
        secondaryCd: 0,
        jumpCd: 0,
        abilityCds: [0, 0, 0, 0],
        kills: 0,
        damageDealt: 0,
        damageTaken: 0,
        score: 0,
        input: { forward: 0, strafe: 0, yaw: sp.facing, pitch: 0, firePrimary: false, fireSecondary: false, jump: false, boost: false, ability1: false, ability2: false, ability3: false, ability4: false }
      };
    });
  }

  setInput(playerId, inp) {
    const a = this.actors.find((x) => x.id === playerId);
    if (!a || !a.connected || !inp) return;
    a.input = {
      forward: clamp(Number(inp.forward) || 0, -1, 1),
      strafe: clamp(Number(inp.strafe) || 0, -1, 1),
      yaw: Number.isFinite(Number(inp.yaw)) ? Number(inp.yaw) : a.facing,
      pitch: clamp(Number(inp.pitch) || 0, -0.55, 0.55),
      firePrimary: Boolean(inp.firePrimary),
      fireSecondary: Boolean(inp.fireSecondary),
      jump: Boolean(inp.jump),
      boost: Boolean(inp.boost),
      ability1: Boolean(inp.ability1),
      ability2: Boolean(inp.ability2),
      ability3: Boolean(inp.ability3),
      ability4: Boolean(inp.ability4)
    };
  }

  markDisconnected(playerId) {
    const a = this.actors.find((x) => x.id === playerId);
    if (!a) return;
    a.connected = false;
    if (a.alive) {
      a.alive = false;
      a.hp = 0;
      this.elimOrder.push(a.id);
      this.events.push({ kind: 'eliminated', x: a.x, y: a.y + 1, z: a.z, color: '#a4b4c6', actorId: a.id, text: `${a.name} DISCONNECTED` });
    }
    this.checkEnd();
  }

  markReconnected(playerId) {
    const a = this.actors.find((x) => x.id === playerId);
    if (a) a.connected = true;
  }

  step(dt) {
    if (this.finished) return;
    if (this.countdown > 0) {
      this.countdown = Math.max(0, this.countdown - dt);
      return;
    }
    this.elapsed += dt;

    for (const hz of this.arena.hazards) {
      if (!hz.period) {
        this.hazardStates[hz.id] = 'active';
      } else {
        const mod = this.elapsed % hz.period;
        const activeStart = hz.period * 0.55;
        const teleStart = activeStart - (hz.telegraph || 1.5);
        this.hazardStates[hz.id] = mod >= activeStart ? 'active' : mod >= teleStart ? 'telegraph' : 'idle';
      }
    }

    for (const a of this.actors) {
      if (!a.alive) continue;
      this.updateActor(a, dt);
    }
    this.updateProjectiles(dt);
    this.updateFields(dt);
    this.checkEnd();
  }

  updateActor(a, dt) {
    const st = a.stats;
    const inp = a.input;
    a.spawnProtect = Math.max(0, a.spawnProtect - dt);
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

    a.energy = Math.min(a.maxEnergy, a.energy + st.energyRegen * (a.overdriveTimer > 0 ? 1.35 : 1) * dt);
    a.heat = Math.max(0, a.heat - st.cooling * 0.65 * dt);
    if (a.overheated && a.heat < 30) a.overheated = false;

    a.facing = inp.yaw;
    a.aimPitch = inp.pitch;
    const fx = Math.sin(a.facing);
    const fz = Math.cos(a.facing);
    const rx = -fz;
    const rz = fx;
    let wx = fx * inp.forward + rx * inp.strafe;
    let wz = fz * inp.forward + rz * inp.strafe;
    const wm = Math.hypot(wx, wz);
    if (wm > 1) { wx /= wm; wz /= wm; }

    const canBoost = inp.boost && wm > 0.1 && a.energy > 6 && !a.overheated && a.anchorTimer <= 0;
    if (canBoost) {
      a.energy = Math.max(0, a.energy - 18 * dt);
      a.heat = Math.min(100, a.heat + 8 * dt);
      if (a.heat >= 100) a.overheated = true;
    }

    // Hazards
    let terrainMult = 1.0;
    for (const hz of this.arena.hazards) {
      if (this.hazardStates[hz.id] !== 'active') continue;
      if (hz.kind === 'conveyor') {
        if (Math.abs(a.x - hz.x) < hz.width / 2 && Math.abs(a.z - hz.z) < hz.depth / 2 && a.y < 0.8 && a.anchorTimer <= 0) {
          a.vx += (hz.dirX || 0) * hz.intensity * dt * 2.5;
          a.vz += (hz.dirZ || 0) * hz.intensity * dt * 2.5;
        }
        continue;
      }
      if (Math.hypot(a.x - hz.x, a.z - hz.z) < hz.radius) {
        if (hz.kind === 'lava' && !st.canFly) this.damage(a, hz.intensity * dt, null, '#ff5c28');
        else if (hz.kind === 'cryo') { a.slowTimer = Math.max(a.slowTimer, 0.5); a.heat = Math.max(0, a.heat - 20 * dt); }
        else if ((hz.kind === 'electric' || hz.kind === 'surge') && !st.canFly) { this.damage(a, hz.intensity * dt, null, '#38bdf8'); a.empTimer = Math.max(a.empTimer, 0.4); }
        else if (hz.kind === 'steam') { this.damage(a, hz.intensity * dt, null, '#d8edf5'); a.vy = Math.max(a.vy, 6); }
        else if (hz.kind === 'crusher' && !st.canFly) this.damage(a, hz.intensity * dt, null, '#d94c4c');
        else if (hz.kind === 'water' && !st.canFly) terrainMult = st.isAmphibious ? 1.24 : st.canHover ? 1 : 0.72;
        else if ((hz.kind === 'wind' || hz.kind === 'current') && a.anchorTimer <= 0) {
          const push = st.hasMagnetic ? 0.2 : 1.0;
          a.vx += (hz.dirX || 1) * hz.intensity * push * dt;
          a.vz += (hz.dirZ || 0) * hz.intensity * push * dt;
        }
      }
    }

    const mult = terrainMult * (a.slowTimer > 0 ? 0.58 : 1) * (a.overdriveTimer > 0 ? 1.32 : 1) * (canBoost ? 1.48 : 1) * (a.anchorTimer > 0 ? 0.25 : 1);
    const maxSpd = st.speed * mult;
    a.vx += wx * st.accel * mult * dt;
    a.vz += wz * st.accel * mult * dt;
    const cs = Math.hypot(a.vx, a.vz);
    if (cs > maxSpd) { a.vx = (a.vx / cs) * maxSpd; a.vz = (a.vz / cs) * maxSpd; }

    if (inp.jump && a.anchorTimer <= 0) {
      if (st.canFly) {
        if (a.energy > 3) { a.vy += 20 * dt; a.energy = Math.max(0, a.energy - 9 * dt); }
      } else if (a.y <= 0.08 && a.jumpCd <= 0) {
        a.vy = Math.max(8.5, st.jumpPower * 1.1);
        a.jumpCd = 0.65;
      }
    }

    a.x += a.vx * dt;
    a.z += a.vz * dt;
    a.y += a.vy * dt;
    if (st.canFly) {
      a.vy -= 5.2 * dt;
      a.vy *= Math.pow(0.3, dt);
      a.y = clamp(a.y, 1.4, 7.2);
    } else {
      if (a.y > 0 || a.vy > 0) a.vy -= 26 * dt;
      if (a.y < 0) { a.y = 0; a.vy = 0; }
    }

    const damp = Math.pow(wm < 0.05 && this.arena.surfaceType !== 'ice' ? this.arena.friction * 0.88 : this.arena.friction, dt * 60);
    a.vx *= damp;
    a.vz *= damp;

    // Static & rotating OBB obstacle collision + walkable elevation decks/ramps/launch pads!
    const arenaSupport = (x, z, curY) => {
      let best = this.arena.pitFloorY !== undefined ? this.arena.pitFloorY : 0;
      if (this.arena.ramps) {
        for (const rp of this.arena.ramps) {
          const l = Math.hypot(rp.dirX, rp.dirZ) || 1;
          const ux = rp.dirX / l, uz = rp.dirZ / l;
          const dx = x - rp.x, dz = z - rp.z;
          const along = dx * ux + dz * uz;
          const across = dx * -uz + dz * ux;
          if (Math.abs(along) <= rp.length / 2 + 0.45 && Math.abs(across) <= rp.width / 2 + 0.45) {
            const ry = rp.lowY + (rp.highY - rp.lowY) * clamp((along + rp.length / 2) / Math.max(0.01, rp.length), 0, 1);
            if (ry <= curY + 1.15 && ry > best) best = ry;
          }
        }
      }
      for (const obs of this.arena.obstacles) {
        if (obs.kind === 'rotor') continue;
        const topY = (obs.kind === 'bridge' || obs.kind === 'platform') ? (obs.y ?? obs.height) : (obs.y ?? 0) + obs.height;
        if (topY > curY + 1.15) continue;
        const rot = obs.rotation || 0;
        const dx = x - obs.x, dz = z - obs.z;
        const lx = dx * Math.cos(-rot) - dz * Math.sin(-rot);
        const lz = dx * Math.sin(-rot) + dz * Math.cos(-rot);
        if (Math.abs(lx) <= obs.width / 2 + 0.85 && Math.abs(lz) <= obs.depth / 2 + 0.85 && topY > best) best = topY;
      }
      return best;
    };

    const supY = arenaSupport(a.x, a.z, a.y);
    if (a.y < supY) { a.y = supY; a.vy = Math.max(0, a.vy); }
    if (this.arena.hasLavaFloor && this.arena.pitFloorY !== undefined && a.y <= this.arena.pitFloorY + 0.55 && !st.canFly) {
      this.damage(a, 15 * dt, null, '#ff5c28');
    }
    if (this.arena.launchPads && !a.launchCd) {
      for (const lp of this.arena.launchPads) {
        if (Math.hypot(a.x - lp.x, a.z - lp.z) <= lp.radius + 0.5 && Math.abs(a.y - lp.y) < 1.25) {
          a.vx = lp.vx; a.vy = lp.vy; a.vz = lp.vz; a.launchCd = 0.9;
          break;
        }
      }
    }
    a.launchCd = Math.max(0, (a.launchCd || 0) - dt);

    const r = 1.65;
    for (const obs of this.arena.obstacles) {
      const rot = obs.kind === 'rotor' ? this.elapsed * (obs.rotSpeed || 0.42) : (obs.rotation || 0);
      const topY = (obs.kind === 'bridge' || obs.kind === 'platform') ? (obs.y ?? obs.height) : (obs.y ?? 0) + obs.height;
      const botY = topY - obs.height;
      if (a.y + 4.4 <= botY || a.y >= topY - 0.55) continue;
      const dx = a.x - obs.x, dz = a.z - obs.z;
      const lx = dx * Math.cos(-rot) - dz * Math.sin(-rot);
      const lz = dx * Math.sin(-rot) + dz * Math.cos(-rot);
      const hx = obs.width / 2 + r, hz = obs.depth / 2 + r;
      if (Math.abs(lx) < hx && Math.abs(lz) < hz) {
        const px = hx - Math.abs(lx), pz = hz - Math.abs(lz);
        const nxL = px < pz ? (lx >= 0 ? px : -px) : 0;
        const nzL = px < pz ? 0 : (lz >= 0 ? pz : -pz);
        a.x += nxL * Math.cos(rot) - nzL * Math.sin(rot);
        a.z += nxL * Math.sin(rot) + nzL * Math.cos(rot);
      }
    }

    const dc = Math.hypot(a.x, a.z);
    if (dc > this.arena.radius - 1.3) {
      if (this.arena.ringOut && !st.canFly) {
        if (dc > this.arena.radius + 1.8) {
          a.alive = false;
          a.ringOut = true;
          a.hp = 0;
          this.elimOrder.push(a.id);
          this.events.push({ kind: 'eliminated', x: a.x, y: 1, z: a.z, color: '#ff6b2b', actorId: a.id, text: `${a.name} FELL OFF!` });
        }
      } else {
        a.x = (a.x / dc) * (this.arena.radius - 1.3);
        a.z = (a.z / dc) * (this.arena.radius - 1.3);
      }
    }

    // Weapons
    if (!a.overheated) {
      if (inp.firePrimary && a.primaryCd <= 0 && a.energy >= st.primaryEnergy) {
        a.primaryCd = st.primaryCd;
        a.energy -= st.primaryEnergy;
        a.heat = Math.min(100, a.heat + st.primaryHeat);
        if (a.heat >= 100) a.overheated = true;
        this.spawnProjectile(a, st.primaryKind, st.primaryDmg, st.primarySpeed, fx, fz);
      }
      if (inp.fireSecondary && st.secondaryDmg > 0 && a.secondaryCd <= 0 && a.energy >= st.secondaryEnergy) {
        a.secondaryCd = st.secondaryCd;
        a.energy -= st.secondaryEnergy;
        a.heat = Math.min(100, a.heat + st.secondaryHeat);
        if (a.heat >= 100) a.overheated = true;
        this.spawnProjectile(a, st.secondaryKind, st.secondaryDmg, st.secondarySpeed, fx, fz);
      }
    }

    // Abilities 1..4
    const keys = [inp.ability1, inp.ability2, inp.ability3, inp.ability4];
    for (let i = 0; i < 4; i++) {
      const ab = st.abilities[i];
      if (!ab || !keys[i] || a.abilityCds[i] > 0 || a.overheated) continue;
      const eCost = (Number(ab.energyCost) || 14) * st.abEnMult;
      if (a.energy < eCost) continue;
      a.energy -= eCost;
      a.heat = Math.min(100, a.heat + (Number(ab.heatCost) || 6));
      if (a.heat >= 100) a.overheated = true;
      a.abilityCds[i] = Math.max(1.5, (Number(ab.cooldown) || 8) * st.abCdMult);
      const dx = wm > 0.1 ? wx : fx;
      const dz = wm > 0.1 ? wz : fz;
      this.events.push({ kind: 'special', x: a.x, y: a.y + 1.8, z: a.z, color: ab.color || '#38bdf8', text: ab.name });

      if (ab.kind === 'dash_burst') { a.vx += dx * 28; a.vz += dz * 28; }
      else if (ab.kind === 'blink_step') {
        a.x = clamp(a.x + dx * 11, -this.arena.radius + 3, this.arena.radius - 3);
        a.z = clamp(a.z + dz * 11, -this.arena.radius + 3, this.arena.radius - 3);
      } else if (ab.kind === 'shield_dome' || ab.kind === 'directional_shield' || ab.kind === 'reactive_barrier') {
        a.maxShield = Math.max(a.maxShield, 200);
        a.shield = Math.min(a.maxShield, a.shield + 140);
      } else if (ab.kind === 'phase_veil') a.phaseTimer = Number(ab.duration) || 2.5;
      else if (ab.kind === 'radar_scan' || ab.kind === 'sensor_relay') a.radarScanTimer = Number(ab.duration) || 4.5;
      else if (ab.kind === 'repair_drone' || ab.kind === 'emergency_repair_burst') {
        a.hp = Math.min(a.maxHp, a.hp + (ab.kind === 'emergency_repair_burst' ? 150 : 95) * st.repairMult);
        a.slowTimer = 0; a.empTimer = 0;
      } else if (ab.kind === 'tether_anchor') a.anchorTimer = Number(ab.duration) || 4;
      else if (ab.kind === 'stealth_veil') a.stealthTimer = Number(ab.duration) || 4.2;
      else if (ab.kind === 'overdrive') a.overdriveTimer = Number(ab.duration) || 4.5;
      else if (ab.kind === 'stabilizer_field') a.stabilizerTimer = Number(ab.duration) || 4.5;
      else if (ab.kind === 'gravity_pulse') {
        this.fields.push({ id: this.nextProjId++, ownerId: a.id, kind: 'gravity', x: a.x + fx * 6, z: a.z + fz * 6, radius: 8.5, life: 2.5, strength: 18 });
      } else if (ab.kind === 'disruption_pulse') {
        for (const t of this.actors) {
          if (t.id !== a.id && t.alive && Math.hypot(t.x - a.x, t.z - a.z) < 15) {
            t.empTimer = 2.8;
            t.shield = Math.max(0, t.shield - 130);
          }
        }
      }
    }
  }

  spawnProjectile(a, kind, dmg, spd, fx, fz) {
    const mx = a.x + fx * 1.9;
    const my = a.y + 1.85;
    const mz = a.z + fz * 1.9;
    const dy = Math.sin(a.aimPitch);
    const ch = Math.cos(a.aimPitch);
    const count = kind === 'burst' ? 3 : kind === 'rocket' ? 2 : 1;
    const col = a.color;
    this.events.push({ kind: 'muzzle', x: mx, y: my, z: mz, color: col });
    for (let i = 0; i < count; i++) {
      const off = (i - (count - 1) / 2) * 0.06;
      this.projectiles.push({
        id: this.nextProjId++,
        ownerId: a.id,
        kind,
        x: mx, y: my, z: mz,
        vx: Math.sin(a.facing + off) * ch * spd,
        vy: dy * spd,
        vz: Math.cos(a.facing + off) * ch * spd,
        damage: dmg / (count > 1 ? count * 0.72 : 1),
        life: kind === 'disc' ? 2.4 : kind === 'beam' ? 0.35 : 1.75,
        bounces: kind === 'disc' ? 3 : 0,
        pierceShield: kind === 'blade',
        color: col
      });
    }
  }

  updateProjectiles(dt) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      if (p.life <= 0) { this.projectiles.splice(i, 1); continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const dC = Math.hypot(p.x, p.z);
      if (dC > this.arena.radius - 0.6 && !this.arena.ringOut) {
        if (p.bounces > 0) {
          p.bounces--;
          const nx = p.x / dC; const nz = p.z / dC;
          const dot = p.vx * nx + p.vz * nz;
          p.vx -= 2 * dot * nx; p.vz -= 2 * dot * nz;
        } else { this.projectiles.splice(i, 1); continue; }
      }
      let hit = false;
      for (const t of this.actors) {
        if (!t.alive || t.id === p.ownerId) continue;
        if (Math.hypot(p.x - t.x, p.z - t.z) < 2.25 && Math.abs(p.y - (t.y + 1.6)) < 2.6) {
          const att = this.actors.find((x) => x.id === p.ownerId) || null;
          if (p.kind === 'cryo') t.slowTimer = Math.max(t.slowTimer, 2.2);
          if (p.kind === 'gravity') this.fields.push({ id: this.nextProjId++, ownerId: p.ownerId, kind: 'gravity', x: p.x, z: p.z, radius: 7, life: 3, strength: 18 });
          this.damage(t, p.damage, att, p.color, p.pierceShield);
          hit = true;
          break;
        }
      }
      if (hit) this.projectiles.splice(i, 1);
    }
  }

  updateFields(dt) {
    for (let i = this.fields.length - 1; i >= 0; i--) {
      const f = this.fields[i];
      f.life -= dt;
      if (f.life <= 0) { this.fields.splice(i, 1); continue; }
      for (const t of this.actors) {
        if (!t.alive || t.id === f.ownerId) continue;
        const d = Math.hypot(t.x - f.x, t.z - f.z);
        if (d < f.radius && d > 0.5 && f.kind === 'gravity') {
          t.vx += ((f.x - t.x) / d) * f.strength * dt;
          t.vz += ((f.z - t.z) / d) * f.strength * dt;
        }
      }
    }
  }

  damage(target, amount, attacker, color, pierceShield = false) {
    if (!target.alive || target.spawnProtect > 0) return;
    let dmg = amount * (1 - target.stats.damageResist);
    if (target.phaseTimer > 0) dmg *= 0.4;
    if (target.stabilizerTimer > 0) dmg *= 0.72;
    let rem = dmg;
    if (!pierceShield && target.shield > 0 && target.empTimer <= 0) {
      const abs = Math.min(target.shield, rem);
      target.shield -= abs;
      rem -= abs;
    }
    target.hp = Math.max(0, target.hp - rem);
    target.damageTaken += dmg;
    if (attacker) { attacker.damageDealt += dmg; attacker.score += dmg; }
    this.events.push({ kind: 'hit', x: target.x, y: target.y + 1.8, z: target.z, color, text: `${Math.round(dmg)}` });
    if (target.hp <= 0) {
      target.alive = false;
      this.elimOrder.push(target.id);
      if (attacker) { attacker.kills++; attacker.score += 500; }
      this.events.push({ kind: 'explosion', x: target.x, y: target.y + 1.5, z: target.z, color: '#ff7033', radius: 6.5 });
      this.events.push({ kind: 'eliminated', x: target.x, y: target.y + 1.5, z: target.z, color: '#ff7033', actorId: target.id, text: `${target.name} ELIMINATED` });
    }
  }

  checkEnd() {
    if (this.finished) return;
    const alive = this.actors.filter((a) => a.alive);
    if (alive.length <= 1 || this.elapsed >= this.maxDuration) {
      this.finished = true;
      const ranked = [...this.actors].sort((a, b) => {
        if (a.alive !== b.alive) return a.alive ? -1 : 1;
        if (!a.alive && !b.alive) {
          return this.elimOrder.indexOf(b.id) - this.elimOrder.indexOf(a.id);
        }
        const ap = a.hp / a.maxHp;
        const bp = b.hp / b.maxHp;
        if (Math.abs(bp - ap) > 0.01) return bp - ap;
        return b.score - a.score;
      });
      this.standings = ranked.map((a, idx) => ({
        playerId: a.id,
        name: a.name,
        robotName: a.design?.name || 'Mech',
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

  getSnapshot() {
    const events = this.events;
    this.events = [];
    return {
      elapsed: Math.round(this.elapsed * 10) / 10,
      maxDuration: this.maxDuration,
      countdown: Math.ceil(this.countdown),
      finished: this.finished,
      standings: this.standings,
      hazardStates: this.hazardStates,
      actors: this.actors.map((a) => ({
        id: a.id, name: a.name, color: a.color,
        x: Math.round(a.x * 100) / 100, y: Math.round(a.y * 100) / 100, z: Math.round(a.z * 100) / 100,
        facing: Math.round(a.facing * 100) / 100, aimPitch: Math.round(a.aimPitch * 100) / 100,
        vx: a.vx, vz: a.vz,
        hp: Math.round(a.hp), maxHp: Math.round(a.maxHp),
        shield: Math.round(a.shield), maxShield: Math.round(a.maxShield),
        energy: Math.round(a.energy), maxEnergy: Math.round(a.maxEnergy),
        heat: Math.round(a.heat), overheated: a.overheated,
        alive: a.alive, connected: a.connected,
        stealth: a.stealthTimer > 0, overdrive: a.overdriveTimer > 0, phase: a.phaseTimer > 0,
        radarScan: a.radarScanTimer > 0, spawnProtect: a.spawnProtect > 0,
        primaryCd: a.primaryCd, secondaryCd: a.secondaryCd, abilityCds: a.abilityCds,
        kills: a.kills, damageDealt: Math.round(a.damageDealt)
      })),
      projectiles: this.projectiles.map((p) => ({
        id: p.id, ownerId: p.ownerId, kind: p.kind, color: p.color,
        x: p.x, y: p.y, z: p.z
      })),
      fields: this.fields,
      events
    };
  }
}
