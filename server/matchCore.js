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
      { id: 'cb_lava_pit_nw', kind: 'lava', x: -22, y: -2.08, z: -9, width: 16, depth: 6, radius: 6, intensity: 14 },
      { id: 'cb_lava_pit_se', kind: 'lava', x: 22, y: -2.08, z: 9, width: 16, depth: 6, radius: 6, intensity: 14 },
      { id: 'cb_lava_pit_ne', kind: 'lava', x: 22, y: -2.08, z: -9, width: 16, depth: 6, radius: 6, intensity: 14 },
      { id: 'cb_lava_pit_sw', kind: 'lava', x: -22, y: -2.08, z: 9, width: 16, depth: 6, radius: 6, intensity: 14 }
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

const ABILITY_ANIM_META = {
  shield_dome: { dur: 1.4, rest: 0.75, mult: 0.72, run: false },
  directional_shield: { dur: 1.3, rest: 0.85, mult: 0.68, run: false },
  reactive_barrier: { dur: 1.0, rest: 0.55, mult: 0.78, run: false },
  phase_veil: { dur: 1.2, rest: 0.45, mult: 0.85, run: false },
  radar_scan: { dur: 1.5, rest: 0.45, mult: 0.88, run: true },
  sensor_relay: { dur: 1.2, rest: 0.5, mult: 0.82, run: false },
  repair_drone: { dur: 3.6, rest: 1.8, mult: 0.56, run: false },
  emergency_repair_burst: { dur: 2.2, rest: 1.1, mult: 0.52, run: false },
  decoy_beacon: { dur: 1.1, rest: 0.45, mult: 0.85, run: false },
  tether_anchor: { dur: 1.4, rest: 1.2, mult: 0.32, run: false },
  dash_burst: { dur: 0.6, rest: 0.0, mult: 1.45, run: true },
  blink_step: { dur: 0.55, rest: 0.0, mult: 1.15, run: true },
  gravity_pulse: { dur: 1.1, rest: 0.65, mult: 0.66, run: false },
  disruption_pulse: { dur: 1.25, rest: 0.72, mult: 0.68, run: false },
  stealth_veil: { dur: 1.35, rest: 0.5, mult: 0.85, run: true },
  overdrive: { dur: 1.5, rest: 0.65, mult: 0.78, run: false },
  stabilizer_field: { dur: 1.3, rest: 0.6, mult: 0.74, run: false }
};

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

// Sanitize client-supplied combat snapshot into safe server-bounded stats
export function sanitizeSummaryStats(raw) {
  const s = raw || {};
  const partSeeds = Array.isArray(s.partSeeds)
    ? s.partSeeds.slice(0, 14).map((p) => ({
        uid: String(p?.uid || '').slice(0, 64),
        componentId: String(p?.componentId || '').slice(0, 64),
        slotRole: String(p?.slotRole || 'aux').slice(0, 24),
        mountId: String(p?.mountId || 'aux').slice(0, 24),
        category: String(p?.category || 'utility').slice(0, 24),
        label: String(p?.label || 'Module').slice(0, 48),
        durability: clamp(Number(p?.durability) || 110, 50, 480),
        coolingCapacity: clamp(Number(p?.coolingCapacity) || 0, 0, 60),
        energyOutput: clamp(Number(p?.energyOutput) || 0, 0, 80),
        shieldStrength: clamp(Number(p?.shieldStrength) || 0, 0, 320),
        damageReduction: clamp(Number(p?.damageReduction) || 0, 0, 0.25),
        statModifiers: p?.statModifiers && typeof p.statModifiers === 'object' ? p.statModifiers : null,
        hasRadar: Boolean(p?.hasRadar)
      })).filter((p) => p.uid)
    : [];

  return {
    totalMass: clamp(Number(s.totalMass) || 140, 45, 360),
    stability: clamp(Number(s.stability) || 60, 10, 100),
    maxHp: clamp(Number(s.coreDurability) || 500, 260, 1500),
    maxShield: clamp(Number(s.maxShield) || 0, 0, 560),
    maxEnergy: clamp(Number(s.energyCapacity) || 120, 60, 340),
    energyRegen: clamp(Number(s.energyRegen) || 26, 12, 90),
    cooling: clamp(Number(s.coolingEfficiency) || 32, 12, 150),
    speed: clamp(Number(s.movementSpeed) || 21.5, 8, 46),
    accel: clamp(Number(s.acceleration) || 29, 10, 78),
    jumpPower: clamp(Number(s.jumpPower) || 9, 4, 24),
    canFly: Boolean(s.canFly),
    flightCeiling: s.canFly ? clamp(Number(s.flightCeiling) || 28, 22, 42) : 0,
    canHover: Boolean(s.canHover),
    isAmphibious: Boolean(s.isAmphibious),
    hasMagnetic: Boolean(s.hasMagnetic),
    hasRadar: Boolean(s.hasRadar),
    damageResist: clamp(Number(s.modifiers?.damageResist) || 0, 0, 0.48),
    repairMult: clamp(Number(s.modifiers?.repairMult) || 1, 0.75, 1.65),
    abCdMult: clamp(Number(s.modifiers?.abilityCooldownMult) || 1, 0.65, 1.25),
    abEnMult: clamp(Number(s.modifiers?.abilityEnergyMult) || 1, 0.65, 1.25),
    primaryUid: s.primaryUid ? String(s.primaryUid).slice(0, 64) : null,
    primaryId: s.primaryId ? String(s.primaryId).slice(0, 64) : null,
    primaryDmg: clamp(Number(s.primaryDmg) || 30, 10, 130),
    primaryCd: clamp(Number(s.primaryCd) || 0.75, 0.24, 3.6),
    primarySpeed: clamp(Number(s.primarySpeed) || 44, 18, 135),
    primaryEnergy: clamp(Number(s.primaryEnergy) || 8, 0, 38),
    primaryHeat: clamp(Number(s.primaryHeat) || 5, 0, 32),
    primaryKind: String(s.primaryKind || 'pulse'),
    primaryMelee: Boolean(s.primaryMelee),
    primaryAoe: clamp(Number(s.primaryAoe) || 0, 0, 8),
    secondaryUid: s.secondaryUid ? String(s.secondaryUid).slice(0, 64) : null,
    secondaryId: s.secondaryId ? String(s.secondaryId).slice(0, 64) : null,
    secondaryDmg: clamp(Number(s.secondaryDmg) || 0, 0, 130),
    secondaryCd: clamp(Number(s.secondaryCd) || 1.5, 0.25, 4.6),
    secondarySpeed: clamp(Number(s.secondarySpeed) || 36, 18, 135),
    secondaryEnergy: clamp(Number(s.secondaryEnergy) || 12, 0, 38),
    secondaryHeat: clamp(Number(s.secondaryHeat) || 8, 0, 32),
    secondaryKind: String(s.secondaryKind || 'rocket'),
    secondaryMelee: Boolean(s.secondaryMelee),
    secondaryAoe: clamp(Number(s.secondaryAoe) || 0, 0, 8),
    abilities: Array.isArray(s.abilities) ? s.abilities.slice(0, 4) : [],
    partSeeds
  };
}

export function sanitizePartSkinIds(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out = {};
  let count = 0;
  for (const [k, v] of Object.entries(raw)) {
    if (count >= 24) break;
    if (typeof k !== 'string' || typeof v !== 'string') continue;
    const ck = k.slice(0, 72);
    const cv = v.slice(0, 96);
    if (/^[a-zA-Z0-9_-]+$/.test(ck) && /^[a-zA-Z0-9_-]+$/.test(cv)) {
      out[ck] = cv;
      count++;
    }
  }
  return out;
}

export function sanitizeDesignCosmetics(design) {
  if (!design || typeof design !== 'object') return design;
  return {
    ...design,
    partSkinIds: sanitizePartSkinIds(design.partSkinIds)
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
      const partStates = {};
      let movDur = 140;
      for (const ps of st.partSeeds) {
        if (ps.category === 'movement') movDur = ps.durability;
        partStates[ps.uid] = {
          uid: ps.uid,
          componentId: ps.componentId,
          slotRole: ps.slotRole,
          mountId: ps.mountId,
          category: ps.category,
          label: ps.label,
          hp: ps.durability,
          maxHp: ps.durability,
          state: 'healthy',
          disabled: false,
          destroyed: false,
          coolingCapacity: ps.coolingCapacity,
          energyOutput: ps.energyOutput,
          shieldStrength: ps.shieldStrength,
          damageReduction: ps.damageReduction,
          statModifiers: ps.statModifiers,
          hasRadar: ps.hasRadar
        };
      }
      const legHp = Math.max(60, Math.round(movDur * 0.62));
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
        staggerTimer: 0,
        hitFlashTimer: 0,
        empTimer: 0,
        stealthTimer: 0,
        overdriveTimer: 0,
        phaseTimer: 0,
        stabilizerTimer: 0,
        anchorTimer: 0,
        radarScanTimer: 0,
        wasAirborne: false,
        oneLegHopTimer: 0,
        ramTimer: 0,
        ramCd: 0,
        ramHitIds: new Set(),
        fireStanceTimer: 0,
        aimStanceBlend: 0,
        activeAbilityAnim: null,
        primaryCd: 0,
        secondaryCd: 0,
        jumpCd: 0,
        abilityCds: [0, 0, 0, 0],
        abilityEnabled: st.abilities.map((ab) => Boolean(ab)),
        partStates,
        limbStates: {
          legR: { hp: legHp, maxHp: legHp, disabled: false, destroyed: false },
          legL: { hp: legHp, maxHp: legHp, disabled: false, destroyed: false }
        },
        liveSpeed: st.speed,
        liveAccel: st.accel,
        liveJump: st.jumpPower,
        liveCanFly: st.canFly,
        liveFlightCeiling: st.flightCeiling || 28,
        liveCooling: st.cooling,
        liveDamageResist: st.damageResist,
        liveRadar: st.hasRadar,
        hasAnyWeapon: Boolean(st.primaryDmg > 0 || st.secondaryDmg > 0),
        legsDestroyedCount: 0,
        movementDisabled: false,
        kills: 0,
        damageDealt: 0,
        damageTaken: 0,
        score: 0,
        input: { forward: 0, strafe: 0, yaw: sp.facing, pitch: 0, firePrimary: false, fireSecondary: false, jump: false, descend: false, boost: false, ability1: false, ability2: false, ability3: false, ability4: false }
      };
    });
  }

  recomputeRuntime(a) {
    const st = a.stats;
    let speedMult = 1;
    let damageResistLost = 0;
    let coolingLost = 0;
    let energyLost = 0;
    let maxShieldCap = st.maxShield;
    let radarAlive = false;
    let hasAnyRadarPart = false;
    let movDestroyed = false;
    for (const ps of Object.values(a.partStates)) {
      if (ps.hasRadar) {
        hasAnyRadarPart = true;
        if (!ps.destroyed && !ps.disabled) radarAlive = true;
      }
      if (ps.destroyed || ps.disabled) {
        if (ps.slotRole === 'movement') movDestroyed = true;
        damageResistLost += ps.damageReduction || 0;
        coolingLost += ps.coolingCapacity || 0;
        energyLost += ps.energyOutput || 0;
        maxShieldCap -= ps.shieldStrength || 0;
        if (ps.statModifiers) {
          speedMult -= Number(ps.statModifiers.speedMult) || 0;
          damageResistLost += Number(ps.statModifiers.damageResistAdd) || 0;
          coolingLost += Number(ps.statModifiers.coolingAdd) || 0;
        }
      }
    }
    const legsOut = (a.limbStates.legR.destroyed ? 1 : 0) + (a.limbStates.legL.destroyed ? 1 : 0);
    a.legsDestroyedCount = legsOut;
    a.movementDisabled = movDestroyed || legsOut >= 2;
    speedMult = clamp(speedMult, 0.72, 1.35);

    if (movDestroyed) {
      a.liveSpeed = Math.max(7.2, st.speed * 0.34);
      a.liveAccel = Math.max(12, st.accel * 0.48);
      a.liveJump = 5.6;
      a.liveCanFly = false;
    } else if (legsOut === 1) {
      a.liveSpeed = st.speed * speedMult * 0.58;
      a.liveAccel = st.accel * 0.74;
      a.liveJump = st.jumpPower * 0.78;
      a.liveCanFly = st.canFly;
    } else if (legsOut >= 2) {
      a.liveCanFly = st.canFly;
      a.liveSpeed = st.canFly ? st.speed * speedMult * 0.78 : Math.max(6.8, st.speed * 0.34);
      a.liveAccel = st.accel * 0.5;
      a.liveJump = 5.4;
    } else {
      a.liveSpeed = st.speed * speedMult;
      a.liveAccel = st.accel;
      a.liveJump = st.jumpPower;
      a.liveCanFly = st.canFly;
    }

    a.liveCooling = Math.max(10, st.cooling - coolingLost);
    a.liveDamageResist = clamp(st.damageResist - damageResistLost, 0, 0.48);
    a.maxShield = Math.max(0, maxShieldCap);
    a.shield = Math.min(a.shield, a.maxShield);
    a.maxEnergy = Math.max(50, st.maxEnergy - energyLost);
    a.energy = Math.min(a.energy, a.maxEnergy);
    a.liveRadar = hasAnyRadarPart ? radarAlive : st.hasRadar;

    const pLive = !a.stats.primaryUid || (!a.partStates[a.stats.primaryUid]?.destroyed && !a.partStates[a.stats.primaryUid]?.disabled);
    const sLive = a.stats.secondaryDmg > 0 && (!a.stats.secondaryUid || (!a.partStates[a.stats.secondaryUid]?.destroyed && !a.partStates[a.stats.secondaryUid]?.disabled));
    a.hasAnyWeapon = pLive || sLive;

    a.abilityEnabled = st.abilities.map((ab) => {
      if (!ab) return false;
      if (!ab.sourceUid) return true;
      const ps = a.partStates[ab.sourceUid];
      return !ps || (!ps.disabled && !ps.destroyed);
    });
  }

  setInput(playerId, inp) {
    if (this.finished) return;
    const a = this.actors.find((x) => x.id === playerId);
    if (!a || !a.connected || !inp) return;
    a.input = {
      forward: clamp(Number(inp.forward) || 0, -1, 1),
      strafe: clamp(Number(inp.strafe) || 0, -1, 1),
      yaw: Number.isFinite(Number(inp.yaw)) ? Number(inp.yaw) : a.facing,
      pitch: clamp(Number(inp.pitch) || 0, -1.42, 1.42),
      firePrimary: Boolean(inp.firePrimary),
      fireSecondary: Boolean(inp.fireSecondary),
      jump: Boolean(inp.jump),
      descend: Boolean(inp.descend),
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
    this.resolveCollisions();
    this.updateProjectiles(dt);
    this.updateFields(dt);
    this.checkEnd();
  }

  resolveCollisions() {
    const minDist = 3.7;
    const H = 4.9;
    for (let i = 0; i < this.actors.length; i++) {
      const a = this.actors[i];
      if (!a.alive) continue;
      for (let j = i + 1; j < this.actors.length; j++) {
        const b = this.actors[j];
        if (!b.alive) continue;
        if (a.y + H <= b.y + 0.35 || b.y + H <= a.y + 0.35) continue;
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const dist = Math.hypot(dx, dz);
        if (dist >= minDist + 0.4) continue;
        const nx = dist > 0.001 ? dx / dist : 1;
        const nz = dist > 0.001 ? dz / dist : 0;

        if (a.ramTimer > 0 && !a.ramHitIds.has(b.id) && dist < minDist + 0.5) {
          a.ramHitIds.add(b.id);
          const dmg = clamp(32 + (a.stats.totalMass / 260) * 14, 32, 48);
          this.damage(b, dmg, a, '#ff8e38', false, { hitX: (a.x + b.x) * 0.5, hitY: b.y + 2.6, hitZ: (a.z + b.z) * 0.5, dirX: nx, dirZ: nz, knockback: 18 });
        }
        if (b.ramTimer > 0 && !b.ramHitIds.has(a.id) && dist < minDist + 0.5) {
          b.ramHitIds.add(a.id);
          const dmg = clamp(32 + (b.stats.totalMass / 260) * 14, 32, 48);
          this.damage(a, dmg, b, '#ff8e38', false, { hitX: (a.x + b.x) * 0.5, hitY: a.y + 2.6, hitZ: (a.z + b.z) * 0.5, dirX: -nx, dirZ: -nz, knockback: 18 });
        }
        if (dist >= minDist) continue;
        const overlap = minDist - dist;
        const mA = Math.max(40, a.stats.totalMass), mB = Math.max(40, b.stats.totalMass);
        const wA = mB / (mA + mB), wB = mA / (mA + mB);
        a.x -= nx * overlap * wA; a.z -= nz * overlap * wA;
        b.x += nx * overlap * wB; b.z += nz * overlap * wB;
        const velAlong = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz;
        if (velAlong < 0) {
          const jImp = -1.14 * velAlong * 0.85;
          a.vx -= nx * jImp * wA; a.vz -= nz * jImp * wA;
          b.vx += nx * jImp * wB; b.vz += nz * jImp * wB;
        }
      }
    }
  }

  updateActor(a, dt) {
    const st = a.stats;
    const inp = a.input;
    a.spawnProtect = Math.max(0, a.spawnProtect - dt);
    a.slowTimer = Math.max(0, a.slowTimer - dt);
    a.staggerTimer = Math.max(0, a.staggerTimer - dt);
    a.hitFlashTimer = Math.max(0, a.hitFlashTimer - dt);
    a.empTimer = Math.max(0, a.empTimer - dt);
    a.stealthTimer = Math.max(0, a.stealthTimer - dt);
    a.overdriveTimer = Math.max(0, a.overdriveTimer - dt);
    a.phaseTimer = Math.max(0, a.phaseTimer - dt);
    a.stabilizerTimer = Math.max(0, a.stabilizerTimer - dt);
    a.anchorTimer = Math.max(0, a.anchorTimer - dt);
    a.radarScanTimer = Math.max(0, a.radarScanTimer - dt);
    a.jumpCd = Math.max(0, a.jumpCd - dt);
    a.ramCd = Math.max(0, a.ramCd - dt);
    if (a.ramTimer > 0) { a.ramTimer = Math.max(0, a.ramTimer - dt); if (a.ramTimer <= 0) a.ramHitIds.clear(); }

    const cdRate = a.overdriveTimer > 0 ? 1.45 : a.empTimer > 0 ? 0.45 : 1;
    a.primaryCd = Math.max(0, a.primaryCd - dt * cdRate);
    a.secondaryCd = Math.max(0, a.secondaryCd - dt * cdRate);
    for (let i = 0; i < 4; i++) a.abilityCds[i] = Math.max(0, a.abilityCds[i] - dt * cdRate);
    a.fireStanceTimer = Math.max(0, (a.fireStanceTimer || 0) - dt);
    const aimT = a.fireStanceTimer > 0 ? 1 : 0;
    a.aimStanceBlend = (a.aimStanceBlend || 0) + (aimT - (a.aimStanceBlend || 0)) * Math.min(1, dt * (aimT > (a.aimStanceBlend || 0) ? 12 : 6.5));
    if (a.activeAbilityAnim) {
      a.activeAbilityAnim.elapsed += dt;
      a.activeAbilityAnim.restrictionLeft = Math.max(0, a.activeAbilityAnim.restrictionLeft - dt);
      if (a.activeAbilityAnim.elapsed >= a.activeAbilityAnim.duration) a.activeAbilityAnim = null;
    }

    a.energy = Math.min(a.maxEnergy, a.energy + st.energyRegen * (a.overdriveTimer > 0 ? 1.35 : 1) * dt);
    a.heat = Math.max(0, a.heat - a.liveCooling * 0.65 * dt);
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

    const abRestrict = a.activeAbilityAnim && a.activeAbilityAnim.restrictionLeft > 0 ? a.activeAbilityAnim : null;
    const allowRunNow = (!abRestrict || abRestrict.allowRun) && (a.aimStanceBlend || 0) < 0.35;
    const canBoost = inp.boost && allowRunNow && wm > 0.1 && a.energy > 6 && !a.overheated && a.anchorTimer <= 0;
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
        if (hz.kind === 'lava' && !st.canFly && a.y <= (this.arena.pitFloorY ?? -2.2) + 0.85) this.damage(a, hz.intensity * dt, null, '#ff5c28');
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

    const aimMult = 1 - (a.aimStanceBlend || 0) * 0.24;
    const abilMult = abRestrict ? abRestrict.moveSpeedMult : 1.0;
    const mult = terrainMult * aimMult * abilMult * (a.staggerTimer > 0 ? 0.58 : 1) * (a.slowTimer > 0 ? 0.58 : 1) * (a.overdriveTimer > 0 ? 1.32 : 1) * (canBoost ? 1.46 : 1) * (a.anchorTimer > 0 ? 0.25 : 1);
    const maxSpd = a.liveSpeed * mult;
    if (a.ramTimer <= 0) {
      a.vx += wx * a.liveAccel * mult * dt;
      a.vz += wz * a.liveAccel * mult * dt;
      const cs = Math.hypot(a.vx, a.vz);
      if (cs > maxSpd) { a.vx = (a.vx / cs) * maxSpd; a.vz = (a.vz / cs) * maxSpd; }
    }

    // Hoist arenaSupport so jump, one-leg hop, and lava depth all share the exact deck/ramp height!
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
    const supBefore = arenaSupport(a.x, a.z, a.y);

    if (a.legsDestroyedCount === 1 && a.y <= supBefore + 0.24 && wm > 0.2 && !a.liveCanFly) {
      a.oneLegHopTimer -= dt;
      if (a.oneLegHopTimer <= 0) { a.oneLegHopTimer = 0.54; a.vy = Math.max(a.vy, 6.2); }
    }

    const ceilY = Math.max(24, a.liveFlightCeiling || 28);
    const climbing = a.liveCanFly && inp.jump && a.anchorTimer <= 0 && a.energy > 2;
    const descending = a.liveCanFly && Boolean(inp.descend) && a.anchorTimer <= 0;
    if (a.liveCanFly) {
      if (climbing) {
        const headroom = Math.max(0, ceilY - a.y);
        const cap = headroom < 4.5 ? Math.max(0.2, headroom * 3.4) : 16.5;
        a.vy = Math.min(cap, a.vy + 34 * dt);
        a.energy = Math.max(0, a.energy - 8.5 * dt);
      } else if (descending) {
        a.vy = Math.max(-15.5, a.vy - 30 * dt);
      }
    } else if (inp.jump && a.anchorTimer <= 0 && a.y <= supBefore + 0.24 && a.jumpCd <= 0) {
      a.vy = Math.max(a.legsDestroyedCount >= 2 ? 5.8 : 10.6, a.liveJump * 1.15);
      a.jumpCd = a.legsDestroyedCount >= 2 ? 0.8 : 0.52;
    }

    const prevVy = a.vy;
    const r = 1.65;
    // Sub-stepped integration + solid OBB & ramp-side collision (prevents knockback wall clipping & entering ramp sides!)
    const moveStep = Math.hypot(a.vx, a.vz) * dt;
    const subSteps = Math.max(1, Math.min(4, Math.ceil(moveStep / 0.7)));
    const subDt = dt / subSteps;
    for (let s = 0; s < subSteps; s++) {
      a.x += a.vx * subDt;
      a.z += a.vz * subDt;
      for (const obs of this.arena.obstacles) {
        const rot = obs.kind === 'rotor' ? this.elapsed * (obs.rotSpeed || 0.42) : (obs.rotation || 0);
        const topY = (obs.kind === 'bridge' || obs.kind === 'platform') ? (obs.y ?? obs.height) : (obs.y ?? 0) + obs.height;
        const botY = topY - obs.height;
        if (a.y + 4.9 <= botY || a.y >= topY - 0.55) continue;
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
      if (this.arena.ramps) {
        for (const rp of this.arena.ramps) {
          const l = Math.hypot(rp.dirX, rp.dirZ) || 1;
          const ux = rp.dirX / l, uz = rp.dirZ / l;
          const rx = -uz, rz = ux;
          const dx = a.x - rp.x, dz = a.z - rp.z;
          const along = dx * ux + dz * uz, across = dx * rx + dz * rz;
          const halfL = rp.length / 2 + r * 0.65, halfW = rp.width / 2 + r * 0.65;
          if (Math.abs(along) < halfL && Math.abs(across) < halfW) {
            const t = clamp((along + rp.length / 2) / Math.max(0.01, rp.length), 0, 1);
            const ry = rp.lowY + (rp.highY - rp.lowY) * t;
            if (a.y < ry - 1.15 && a.y + 4.9 > rp.lowY + 0.15) {
              const pushSide = halfW - Math.abs(across);
              const pushBack = halfL - along;
              if (pushSide <= pushBack) {
                const sgn = across >= 0 ? 1 : -1;
                a.x += rx * sgn * pushSide; a.z += rz * sgn * pushSide;
              } else {
                a.x += ux * pushBack; a.z += uz * pushBack;
              }
            }
          }
        }
      }
    }
    a.y += a.vy * dt;
    const supY = arenaSupport(a.x, a.z, a.y);
    if (a.liveCanFly) {
      if (!climbing && !descending) {
        if (a.energy <= 2 && a.y > supY + 0.25) a.vy = Math.max(-6, a.vy - 4.2 * dt);
        else { a.vy *= Math.pow(0.055, dt); if (Math.abs(a.vy) < 0.14) a.vy = 0; }
      }
      if (a.y < supY) { a.y = supY; a.vy = Math.max(0, a.vy); }
      if (a.y > ceilY) { a.y = ceilY; if (a.vy > 0) a.vy = 0; }
    } else {
      if (a.y > supY || a.vy > 0) a.vy -= 26 * dt;
      if (a.y <= supY) {
        if (a.wasAirborne && prevVy < -4.5) this.events.push({ kind: 'land', actorId: a.id, x: a.x, y: supY, z: a.z, color: '#cfe0f0', impactVy: Math.abs(prevVy) });
        a.y = supY; a.vy = Math.max(0, a.vy);
      }
    }
    a.wasAirborne = a.y > supY + 0.3;

    const damp = Math.pow(wm < 0.05 && this.arena.surfaceType !== 'ice' ? this.arena.friction * 0.88 : this.arena.friction, dt * 60);
    a.vx *= damp;
    a.vz *= damp;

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

    // Weapons + Manual Emergency Ram fallback when all weapons are destroyed!
    if (!a.overheated) {
      const pLive = !st.primaryUid || (!a.partStates[st.primaryUid]?.destroyed && !a.partStates[st.primaryUid]?.disabled);
      const sLive = st.secondaryDmg > 0 && (!st.secondaryUid || (!a.partStates[st.secondaryUid]?.destroyed && !a.partStates[st.secondaryUid]?.disabled));
      if (inp.firePrimary) {
        if (pLive && a.primaryCd <= 0 && a.energy >= st.primaryEnergy) {
          a.primaryCd = st.primaryCd;
          a.energy -= st.primaryEnergy;
          a.heat = Math.min(100, a.heat + st.primaryHeat);
          if (a.heat >= 100) a.overheated = true;
          this.spawnProjectile(a, st.primaryKind, st.primaryDmg, st.primarySpeed, fx, fz, 'primary', st.primaryUid, st.primaryId, st.primaryMelee, st.primaryAoe);
        } else if (!pLive && !sLive && a.ramCd <= 0 && a.ramTimer <= 0 && a.energy >= 14) {
          a.energy -= 14; a.heat = Math.min(100, a.heat + 10);
          const dx = wm > 0.1 ? wx : fx, dz = wm > 0.1 ? wz : fz;
          const imp = !a.movementDisabled || a.liveCanFly ? 34 : 22;
          a.ramTimer = 0.44; a.ramCd = 2.6; a.ramHitIds.clear();
          a.vx = dx * imp; a.vz = dz * imp; if (a.y < 0.3) a.vy = Math.max(a.vy, 3.6);
          this.events.push({ kind: 'ram', actorId: a.id, x: a.x, y: a.y + 2.2, z: a.z, dirX: dx, dirZ: dz, color: '#ff8e38', text: 'EMERGENCY RAM!' });
        }
      }
      if (inp.fireSecondary && sLive && a.secondaryCd <= 0 && a.energy >= st.secondaryEnergy) {
        a.secondaryCd = st.secondaryCd;
        a.energy -= st.secondaryEnergy;
        a.heat = Math.min(100, a.heat + st.secondaryHeat);
        if (a.heat >= 100) a.overheated = true;
        this.spawnProjectile(a, st.secondaryKind, st.secondaryDmg, st.secondarySpeed, fx, fz, 'secondary', st.secondaryUid, st.secondaryId, st.secondaryMelee, st.secondaryAoe);
      }
    }

    // Abilities 1..4 (gated by source component live status!)
    const keys = [inp.ability1, inp.ability2, inp.ability3, inp.ability4];
    for (let i = 0; i < 4; i++) {
      const ab = st.abilities[i];
      if (!ab || !a.abilityEnabled[i] || !keys[i] || a.abilityCds[i] > 0 || a.overheated) continue;
      const eCost = (Number(ab.energyCost) || 14) * st.abEnMult;
      if (a.energy < eCost) continue;
      a.energy -= eCost;
      a.heat = Math.min(100, a.heat + (Number(ab.heatCost) || 6));
      if (a.heat >= 100) a.overheated = true;
      a.abilityCds[i] = Math.max(1.5, (Number(ab.cooldown) || 8) * st.abCdMult);
      const dx = wm > 0.1 ? wx : fx;
      const dz = wm > 0.1 ? wz : fz;
      const meta = ABILITY_ANIM_META[ab.kind] || { dur: 1.2, rest: 0.5, mult: 0.8, run: false };
      a.activeAbilityAnim = { kind: ab.kind, elapsed: 0, duration: meta.dur, restrictionLeft: meta.rest, moveSpeedMult: meta.mult, allowRun: meta.run };
      if (!meta.run) a.fireStanceTimer = Math.max(a.fireStanceTimer || 0, meta.rest);
      this.events.push({ kind: 'special', actorId: a.id, x: a.x, y: a.y + 1.8, z: a.z, color: ab.color || '#38bdf8', text: ab.name });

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

  spawnProjectile(a, kind, dmg, spd, fx, fz, slotRole = 'primary', partUid = null, componentId = null, isMelee = false, aoeRadius = 0) {
    const sideSign = slotRole === 'secondary' ? -1 : 1;
    const mx = a.x + fx * 1.85 + Math.cos(a.facing) * sideSign * 0.95;
    const my = a.y + 3.05;
    const mz = a.z + fz * 1.85 - Math.sin(a.facing) * sideSign * 0.95;
    const dy = Math.sin(a.aimPitch);
    const ch = Math.cos(a.aimPitch);
    a.fireStanceTimer = Math.max(a.fireStanceTimer || 0, 0.48);
    const count = kind === 'burst' ? 3 : kind === 'rocket' ? 2 : 1;
    const isBomb = kind === 'bomb';
    const col = a.color;
    const recoil = isBomb ? 0.54 : kind === 'rocket' ? 0.44 : kind === 'burst' ? 0.34 : kind === 'arc' ? 0.14 : isMelee ? 0.32 : 0.22;
    const kb = isBomb ? 20.0 : kind === 'rocket' ? 15.5 : kind === 'hammer' ? 18 : kind === 'burst' ? 9.5 : kind === 'beam' ? 8.0 : kind === 'arc' ? 4.5 : 6.5;

    this.events.push({ kind: 'muzzle', x: mx, y: my, z: mz, color: col });
    this.events.push({
      kind: 'fire', actorId: a.id, componentId, partUid, slotRole, mountId: slotRole,
      weaponKind: kind, isMelee, recoilStrength: recoil,
      dirX: fx * ch, dirY: dy, dirZ: fz * ch, x: mx, y: my, z: mz, color: col
    });
    if (kind === 'beam') {
      this.events.push({ kind: 'beam', x: mx, y: my, z: mz, tx: mx + fx * 40, ty: Math.max(0.4, my + dy * 40), tz: mz + fz * 40, color: col });
    }
    for (let i = 0; i < count; i++) {
      const off = (i - (count - 1) / 2) * 0.055;
      this.projectiles.push({
        id: this.nextProjId++,
        ownerId: a.id,
        kind,
        x: mx, y: my, z: mz,
        vx: Math.sin(a.facing + off) * ch * (isMelee ? 19 : spd),
        vy: dy * (isMelee ? 0 : spd) + (isBomb ? 9.5 : 0),
        vz: Math.cos(a.facing + off) * ch * (isMelee ? 19 : spd),
        damage: dmg / (count > 1 ? count * 0.72 : 1),
        knockback: kb / (count > 1 ? 1.4 : 1),
        aoeRadius: isBomb ? Math.max(6.5, aoeRadius) : aoeRadius,
        life: isMelee ? 0.25 : kind === 'disc' ? 2.4 : kind === 'beam' ? 0.35 : isBomb ? 3.4 : 1.75,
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
      if (p.kind === 'bomb') p.vy -= 18 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      if (p.kind === 'bomb') {
        let groundY = this.arena.pitFloorY !== undefined ? this.arena.pitFloorY : 0;
        for (const obs of this.arena.obstacles) {
          if (obs.kind === 'rotor') continue;
          const topY = (obs.kind === 'bridge' || obs.kind === 'platform') ? (obs.y ?? obs.height) : (obs.y ?? 0) + obs.height;
          if (topY > p.y + 0.5) continue;
          if (Math.abs(p.x - obs.x) <= obs.width / 2 && Math.abs(p.z - obs.z) <= obs.depth / 2 && topY > groundY) groundY = topY;
        }
        if (p.y <= groundY + 0.35) {
          const att = this.actors.find((x) => x.id === p.ownerId) || null;
          this.events.push({ kind: 'explosion', x: p.x, y: groundY + 0.45, z: p.z, color: p.color, radius: p.aoeRadius });
          this.events.push({ kind: 'shockwave', x: p.x, y: groundY + 0.28, z: p.z, color: p.color, radius: p.aoeRadius * 1.15 });
          for (const sp of this.actors) {
            if (!sp.alive || sp.id === p.ownerId) continue;
            const sd = Math.hypot(sp.x - p.x, sp.z - p.z);
            if (sd < p.aoeRadius + 1.8 && Math.abs(sp.y - groundY) < p.aoeRadius + 2.5) {
              const fo = clamp(1 - sd / (p.aoeRadius + 2.2), 0.32, 1.0);
              this.damage(sp, p.damage * fo, att, p.color, false, {
                hitX: p.x, hitY: groundY + 0.8, hitZ: p.z,
                dirX: (sp.x - p.x) / Math.max(0.1, sd),
                dirZ: (sp.z - p.z) / Math.max(0.1, sd),
                knockback: Math.abs(p.knockback || 20) * fo * 1.1
              });
            }
          }
          this.projectiles.splice(i, 1);
          continue;
        }
      }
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
        if (Math.hypot(p.x - t.x, p.z - t.z) < 2.35 && Math.abs(p.y - (t.y + 2.6)) < 3.15) {
          const att = this.actors.find((x) => x.id === p.ownerId) || null;
          const pm = Math.hypot(p.vx, p.vz) || 1;
          if (p.kind === 'cryo') t.slowTimer = Math.max(t.slowTimer, 2.2);
          if (p.kind === 'gravity') this.fields.push({ id: this.nextProjId++, ownerId: p.ownerId, kind: 'gravity', x: p.x, z: p.z, radius: 7, life: 3, strength: 20 });
          if (p.aoeRadius > 0) this.events.push({ kind: 'explosion', x: p.x, y: p.y, z: p.z, color: p.color, radius: p.aoeRadius });
          this.damage(t, p.damage, att, p.color, p.pierceShield, {
            hitX: p.x, hitY: p.y, hitZ: p.z, dirX: p.vx / pm, dirZ: p.vz / pm, knockback: p.knockback || 6.5
          });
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

  resolveHitZone(target, hx, hy, hz) {
    const dx = hx - target.x, dz = hz - target.z;
    const c = Math.cos(target.facing), s = Math.sin(target.facing);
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

  applyZoneDamage(target, zone, dmg) {
    if (zone === 'leg_r' || zone === 'leg_l') {
      const leg = zone === 'leg_r' ? target.limbStates.legR : target.limbStates.legL;
      if (!leg.destroyed) {
        leg.hp = Math.max(0, leg.hp - dmg);
        if (leg.hp <= 0) {
          leg.disabled = true; leg.destroyed = true;
          this.recomputeRuntime(target);
          this.events.push({
            kind: 'part_destroyed', actorId: target.id, partUid: zone, zone,
            slotRole: 'movement', x: target.x, y: target.y + 1.2, z: target.z, color: '#ff7033',
            text: target.legsDestroyedCount >= 2 ? 'BOTH LEGS DESTROYED — EMERGENCY MOVEMENT ACTIVE' : `${zone === 'leg_r' ? 'RIGHT' : 'LEFT'} LEG DESTROYED — HOPPING`
          });
        }
      }
    }
    const parts = Object.values(target.partStates).filter((p) => !p.destroyed);
    const ps =
      zone === 'head' ? parts.find((p) => p.slotRole === 'sensor')
      : zone === 'arm_r' ? parts.find((p) => p.slotRole === 'primary')
      : zone === 'arm_l' ? parts.find((p) => p.slotRole === 'secondary')
      : zone === 'torso' ? parts.find((p) => p.slotRole === 'defence') || parts.find((p) => p.slotRole === 'enhancement')
      : zone === 'back' ? parts.find((p) => p.slotRole === 'special') || parts.find((p) => p.slotRole === 'utility') || parts.find((p) => p.slotRole === 'enhancement')
      : parts.find((p) => p.slotRole === 'movement');
    if (!ps) return;
    ps.hp = Math.max(0, ps.hp - dmg);
    ps.state = ps.hp <= 0 ? 'destroyed' : ps.hp / ps.maxHp <= 0.35 ? 'heavy_damaged' : ps.hp / ps.maxHp <= 0.72 ? 'damaged' : 'healthy';
    this.events.push({ kind: 'part_hit', actorId: target.id, partUid: ps.uid, zone, hp: Math.round(ps.hp), maxHp: ps.maxHp, state: ps.state, x: target.x, y: target.y + 2.8, z: target.z, color: '#ffb83d' });
    if (ps.hp <= 0) {
      ps.disabled = true; ps.destroyed = true; ps.state = 'destroyed';
      const hadW = target.hasAnyWeapon;
      this.recomputeRuntime(target);
      this.events.push({ kind: 'part_destroyed', actorId: target.id, partUid: ps.uid, componentId: ps.componentId, slotRole: ps.slotRole, zone, x: target.x, y: target.y + 3.0, z: target.z, color: '#ff6b2b', text: `${ps.label.toUpperCase()} OFFLINE` });
      if (hadW && !target.hasAnyWeapon) {
        this.events.push({ kind: 'alert', actorId: target.id, x: target.x, y: target.y + 3.4, z: target.z, color: '#ff8e38', text: 'ALL WEAPONS OFFLINE — EMERGENCY RAM AVAILABLE (LMB/J)' });
      }
    }
  }

  damage(target, amount, attacker, color, pierceShield = false, meta = null) {
    if (!target.alive || target.spawnProtect > 0) return;
    let dmg = amount * (1 - target.liveDamageResist);
    if (target.phaseTimer > 0) dmg *= 0.4;
    if (target.stabilizerTimer > 0) dmg *= 0.72;
    const shieldedHit = !pierceShield && target.shield > 0 && target.empTimer <= 0;
    let rem = dmg;
    if (shieldedHit) {
      const abs = Math.min(target.shield, rem);
      target.shield -= abs;
      rem -= abs;
    }
    target.hp = Math.max(0, target.hp - rem);
    target.damageTaken += dmg;
    target.hitFlashTimer = 0.14;
    if (attacker) { attacker.damageDealt += dmg; attacker.score += dmg; }
    if (meta && meta.hitX !== undefined) {
      const zone = this.resolveHitZone(target, meta.hitX, meta.hitY, meta.hitZ);
      const partDmg = shieldedHit ? rem : dmg;
      if (partDmg > 0.4) this.applyZoneDamage(target, zone, partDmg);
    }
    if (meta && meta.knockback && meta.dirX !== undefined) {
      const massF = 135 / Math.max(60, target.stats.totalMass);
      const stabF = 1 / (1 + target.stats.stability * 0.008);
      const airF = target.y > 0.4 ? 1.28 : 1;
      const shF = shieldedHit ? 0.42 : 1;
      const imp = clamp(meta.knockback * massF * stabF * airF * shF * (target.anchorTimer > 0 ? 0.18 : 1), -22, 22);
      target.vx += meta.dirX * imp;
      target.vz += meta.dirZ * imp;
      if (Math.abs(imp) >= 12.5) target.staggerTimer = Math.max(target.staggerTimer, 0.34);
      this.events.push({ kind: 'knockback', actorId: target.id, x: meta.hitX ?? target.x, y: meta.hitY ?? target.y + 2.6, z: meta.hitZ ?? target.z, dirX: meta.dirX, dirZ: meta.dirZ, strength: Math.abs(imp), heavy: Math.abs(imp) >= 12.5, shielded: shieldedHit, color });
    }
    this.events.push({ kind: 'hit', actorId: target.id, attackerId: attacker?.id ?? null, x: meta?.hitX ?? target.x, y: meta?.hitY ?? target.y + 2.4, z: meta?.hitZ ?? target.z, color, text: `${Math.round(dmg)}`, shielded: shieldedHit });
    if (target.hp <= 0) {
      target.alive = false;
      this.elimOrder.push(target.id);
      if (attacker) { attacker.kills++; attacker.score += 500; }
      this.events.push({ kind: 'explosion', x: target.x, y: target.y + 2.2, z: target.z, color: '#ff7033', radius: 6.5 });
      this.events.push({ kind: 'eliminated', x: target.x, y: target.y + 2.2, z: target.z, color: '#ff7033', actorId: target.id, text: `${target.name} ELIMINATED` });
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
        abilityEnabled: a.abilityEnabled,
        hasAnyWeapon: a.hasAnyWeapon,
        hasRadar: a.liveRadar,
        legsDestroyedCount: a.legsDestroyedCount,
        movementDisabled: a.movementDisabled,
        ramCd: a.ramCd,
        ramActive: a.ramTimer > 0,
        hitFlash: a.hitFlashTimer > 0,
        vy: a.vy,
        aimStanceBlend: Math.round((a.aimStanceBlend || 0) * 100) / 100,
        flightCeiling: a.liveFlightCeiling || 0,
        activeAbilityAnim: a.activeAbilityAnim ? {
          kind: a.activeAbilityAnim.kind,
          elapsed: a.activeAbilityAnim.elapsed,
          duration: a.activeAbilityAnim.duration
        } : null,
        limbStates: a.limbStates,
        partStates: Object.fromEntries(
          Object.entries(a.partStates).map(([k, v]) => [k, {
            uid: v.uid, componentId: v.componentId, slotRole: v.slotRole, mountId: v.mountId,
            category: v.category, label: v.label, hp: Math.round(v.hp), maxHp: v.maxHp,
            state: v.state, disabled: v.disabled, destroyed: v.destroyed
          }])
        ),
        kills: a.kills, damageDealt: Math.round(a.damageDealt)
      })),
      projectiles: this.projectiles.map((p) => ({
        id: p.id, ownerId: p.ownerId, kind: p.kind, color: p.color,
        x: p.x, y: p.y, z: p.z, vx: p.vx, vy: p.vy, vz: p.vz
      })),
      fields: this.fields,
      events
    };
  }
}
