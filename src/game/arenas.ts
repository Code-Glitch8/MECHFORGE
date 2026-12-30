import type { ArenaDef, ArenaId, ArenaSpawn } from './types';

function fourCornerSpawns(dist: number, y = 0): [ArenaSpawn, ArenaSpawn, ArenaSpawn, ArenaSpawn] {
  return [
    { x: -dist, y, z: -dist, facing: Math.PI * 0.25 },
    { x: dist, y, z: dist, facing: -Math.PI * 0.75 },
    { x: dist, y, z: -dist, facing: -Math.PI * 0.25 },
    { x: -dist, y, z: dist, facing: Math.PI * 0.75 }
  ];
}

export const ARENAS: ArenaDef[] = [
  {
    id: 'cinder_basin',
    name: 'Cinder Basin',
    subtitle: 'Volcanic Industrial Pit',
    environment: 'Lava Zones / Heat Vents / Bridges',
    description: 'Volcanic smelting bowl crossed by raised steel bridges above pulsing lava pools and unstable thermal vents.',
    radius: 34,
    ringOut: false,
    surfaceType: 'volcanic',
    friction: 0.91,
    tacticalTip: 'Take the raised bridges to stay above lava pulses, or knock enemies off into heat vents.',
    skyTop: '#160906',
    skyBottom: '#5c2010',
    fogColor: '#2c1009',
    fogDensity: 0.011,
    ambientColor: '#9c624d',
    ambientIntensity: 0.85,
    sunColor: '#ff964d',
    sunIntensity: 2.3,
    floorColor: '#2c2321',
    accentColor: '#ff5722',
    spawns: fourCornerSpawns(17),
    obstacles: [
      { id: 'cb_b1', kind: 'bridge', x: 0, y: 1.0, z: 0, width: 7.5, depth: 18, height: 1.0 },
      { id: 'cb_p1', kind: 'pillar', x: -12, z: 0, width: 3.6, depth: 3.6, height: 6.5 },
      { id: 'cb_p2', kind: 'pillar', x: 12, z: 0, width: 3.6, depth: 3.6, height: 6.5 },
      { id: 'cb_pl1', kind: 'platform', x: 0, y: 0.5, z: -15, width: 8, depth: 5, height: 1.0, unstable: true },
      { id: 'cb_pl2', kind: 'platform', x: 0, y: 0.5, z: 15, width: 8, depth: 5, height: 1.0, unstable: true }
    ],
    hazards: [
      { id: 'cb_lava1', kind: 'lava', x: -9, z: -12, radius: 4.5, intensity: 16, period: 7, telegraph: 1.8, label: 'Lava Pool' },
      { id: 'cb_lava2', kind: 'lava', x: 9, z: 12, radius: 4.5, intensity: 16, period: 7, telegraph: 1.8, label: 'Lava Pool' },
      { id: 'cb_vent1', kind: 'lava', x: 0, z: -22, radius: 4.2, intensity: 14, period: 6, telegraph: 1.5, label: 'Heat Vent' },
      { id: 'cb_vent2', kind: 'lava', x: 0, z: 22, radius: 4.2, intensity: 14, period: 6, telegraph: 1.5, label: 'Heat Vent' }
    ]
  },
  {
    id: 'frostbite_foundry',
    name: 'Frostbite Foundry',
    subtitle: 'Frozen Industrial Complex',
    environment: 'Slippery Ice / Cold Vents / Collapsing Slabs',
    description: 'Sub-zero manufacturing yard with slick glacial decks, freezing exhaust vents, and brittle collapsing plates.',
    radius: 34,
    ringOut: false,
    surfaceType: 'ice',
    friction: 0.968,
    tacticalTip: 'Hover skirts and Magnetic Walkers ignore slippery ice traction loss; cold vents cool heat quickly but slow drive.',
    skyTop: '#0d2238',
    skyBottom: '#4e7ea1',
    fogColor: '#254a68',
    fogDensity: 0.01,
    ambientColor: '#a2cbe6',
    ambientIntensity: 1.05,
    sunColor: '#e8f5ff',
    sunIntensity: 2.3,
    floorColor: '#7ea8c4',
    accentColor: '#58d4ff',
    spawns: fourCornerSpawns(17),
    obstacles: [
      { id: 'ff_s1', kind: 'structure', x: 0, z: 0, width: 4.2, depth: 4.2, height: 6.0, rotation: 0.78 },
      { id: 'ff_w1', kind: 'wall', x: -13, z: 0, width: 2.2, depth: 9.0, height: 3.6 },
      { id: 'ff_w2', kind: 'wall', x: 13, z: 0, width: 2.2, depth: 9.0, height: 3.6 },
      { id: 'ff_c1', kind: 'platform', x: 0, y: 0.3, z: -13, width: 6.5, depth: 4.5, height: 0.8, unstable: true },
      { id: 'ff_c2', kind: 'platform', x: 0, y: 0.3, z: 13, width: 6.5, depth: 4.5, height: 0.8, unstable: true }
    ],
    hazards: [
      { id: 'ff_cryo1', kind: 'cryo', x: -9, z: 11, radius: 5.0, intensity: 1, period: 6.5, telegraph: 1.6, label: 'Cold Vent' },
      { id: 'ff_cryo2', kind: 'cryo', x: 9, z: -11, radius: 5.0, intensity: 1, period: 6.5, telegraph: 1.6, label: 'Cold Vent' },
      { id: 'ff_col1', kind: 'collapsing', x: 0, z: -13, radius: 3.6, intensity: 10, period: 9.0, telegraph: 2.0, label: 'Brittle Plate' },
      { id: 'ff_col2', kind: 'collapsing', x: 0, z: 13, radius: 3.6, intensity: 10, period: 9.0, telegraph: 2.0, label: 'Brittle Plate' }
    ]
  },
  {
    id: 'stormglass_grid',
    name: 'Stormglass Grid',
    subtitle: 'High-Voltage Testing Complex',
    environment: 'Electric Floors / Energy Fields / Surges',
    description: 'Electrified proving deck with alternating arc floor panels, temporary energy shields, and sweeping power surges.',
    radius: 33,
    ringOut: false,
    surfaceType: 'electric',
    friction: 0.92,
    tacticalTip: 'Watch the pulsing floor panels—amber flash signals an imminent power surge that drains shields.',
    skyTop: '#08121f',
    skyBottom: '#1c3e5e',
    fogColor: '#12273d',
    fogDensity: 0.011,
    ambientColor: '#7eb2db',
    ambientIntensity: 0.95,
    sunColor: '#9be0ff',
    sunIntensity: 2.1,
    floorColor: '#21303f',
    accentColor: '#38bdf8',
    spawns: fourCornerSpawns(16.5),
    obstacles: [
      { id: 'sg_p0', kind: 'pillar', x: 0, z: 0, width: 4.5, depth: 4.5, height: 8.0 },
      { id: 'sg_w1', kind: 'wall', x: -10, z: -10, width: 2.0, depth: 6.0, height: 3.4, rotation: 0.78 },
      { id: 'sg_w2', kind: 'wall', x: 10, z: 10, width: 2.0, depth: 6.0, height: 3.4, rotation: 0.78 },
      { id: 'sg_w3', kind: 'wall', x: 10, z: -10, width: 2.0, depth: 6.0, height: 3.4, rotation: -0.78 },
      { id: 'sg_w4', kind: 'wall', x: -10, z: 10, width: 2.0, depth: 6.0, height: 3.4, rotation: -0.78 }
    ],
    hazards: [
      { id: 'sg_e1', kind: 'electric', x: 0, z: -14, radius: 4.8, intensity: 14, period: 6.0, telegraph: 1.5, label: 'Arc Panel' },
      { id: 'sg_e2', kind: 'electric', x: 0, z: 14, radius: 4.8, intensity: 14, period: 6.0, telegraph: 1.5, label: 'Arc Panel' },
      { id: 'sg_e3', kind: 'surge', x: -14, z: 0, radius: 4.6, intensity: 12, period: 8.0, telegraph: 1.8, label: 'Power Surge' },
      { id: 'sg_e4', kind: 'surge', x: 14, z: 0, radius: 4.6, intensity: 12, period: 8.0, telegraph: 1.8, label: 'Power Surge' }
    ]
  },
  {
    id: 'scrap_cathedral',
    name: 'Scrap Cathedral',
    subtitle: 'Abandoned Mechanical Foundry',
    environment: 'Conveyor Belts / Crushers / Narrow Lanes',
    description: 'Massive salvage cathedral lined with active conveyor belts, industrial crusher pistons, and elevated scrap decks.',
    radius: 34,
    ringOut: false,
    surfaceType: 'scrap',
    friction: 0.905,
    tacticalTip: 'Ride the central conveyor belts for flanking momentum, and never get pinned beneath a cycling crusher.',
    skyTop: '#161412',
    skyBottom: '#3e3328',
    fogColor: '#211c17',
    fogDensity: 0.011,
    ambientColor: '#a08c75',
    ambientIntensity: 0.85,
    sunColor: '#f5be78',
    sunIntensity: 2.1,
    floorColor: '#35312c',
    accentColor: '#e69d1e',
    spawns: fourCornerSpawns(17.5),
    obstacles: [
      { id: 'sc_c1', kind: 'crate', x: -11, z: -4, width: 4.5, depth: 3.0, height: 3.6 },
      { id: 'sc_c2', kind: 'crate', x: 11, z: 4, width: 4.5, depth: 3.0, height: 3.6 },
      { id: 'sc_pl', kind: 'platform', x: 0, y: 0.8, z: 0, width: 7.0, depth: 7.0, height: 1.4 },
      { id: 'sc_w1', kind: 'pillar', x: -14, z: 10, width: 3.2, depth: 3.2, height: 7.5 },
      { id: 'sc_w2', kind: 'pillar', x: 14, z: -10, width: 3.2, depth: 3.2, height: 7.5 }
    ],
    hazards: [
      { id: 'sc_conv1', kind: 'conveyor', x: -7, z: 0, width: 4.2, depth: 20, radius: 5.5, intensity: 11, dirX: 0, dirZ: 1, label: 'Conveyor Belt' },
      { id: 'sc_conv2', kind: 'conveyor', x: 7, z: 0, width: 4.2, depth: 20, radius: 5.5, intensity: 11, dirX: 0, dirZ: -1, label: 'Conveyor Belt' },
      { id: 'sc_cr1', kind: 'crusher', x: 0, z: -14, radius: 4.0, intensity: 28, period: 7.5, telegraph: 2.0, label: 'Crusher Piston' },
      { id: 'sc_cr2', kind: 'crusher', x: 0, z: 14, radius: 4.0, intensity: 28, period: 7.5, telegraph: 2.0, label: 'Crusher Piston' }
    ]
  },
  {
    id: 'skyrail_citadel',
    name: 'Skyrail Citadel',
    subtitle: 'Floating Industrial Skydeck',
    environment: 'Open Drops / Wind Gusts / Failing Bridges',
    description: 'High-altitude suspended combat citadel with no outer guard walls, crosswind gusts, and elevated duel decks.',
    radius: 28,
    ringOut: true,
    surfaceType: 'sky',
    friction: 0.92,
    tacticalTip: 'Ground rigs can be knocked off the edge! Aerial propulsion, Tether Anchor, and Kinetic Dampeners shine here.',
    skyTop: '#0d2240',
    skyBottom: '#7eaed1',
    fogColor: '#5c89ab',
    fogDensity: 0.008,
    ambientColor: '#bdd6e8',
    ambientIntensity: 1.05,
    sunColor: '#fff5e0',
    sunIntensity: 2.5,
    floorColor: '#3c4654',
    accentColor: '#e5be4f',
    spawns: fourCornerSpawns(13.5),
    obstacles: [
      { id: 'sr_pl', kind: 'platform', x: 0, y: 0.8, z: 0, width: 7.5, depth: 7.5, height: 1.2 },
      { id: 'sr_t1', kind: 'pillar', x: -11, z: 0, width: 2.6, depth: 2.6, height: 5.2 },
      { id: 'sr_t2', kind: 'pillar', x: 11, z: 0, width: 2.6, depth: 2.6, height: 5.2 }
    ],
    hazards: [
      { id: 'sr_w1', kind: 'wind', x: 0, z: -10, radius: 7.2, intensity: 11, dirX: 1, dirZ: 0, label: 'Crosswind' },
      { id: 'sr_w2', kind: 'wind', x: 0, z: 10, radius: 7.2, intensity: 11, dirX: -1, dirZ: 0, label: 'Crosswind' },
      { id: 'sr_br1', kind: 'collapsing', x: -16, z: 0, radius: 3.4, intensity: 10, period: 10.0, telegraph: 2.2, label: 'Failing Span' },
      { id: 'sr_br2', kind: 'collapsing', x: 16, z: 0, radius: 3.4, intensity: 10, period: 10.0, telegraph: 2.2, label: 'Failing Span' }
    ]
  },
  {
    id: 'hydrocore_reactor',
    name: 'Hydrocore Reactor',
    subtitle: 'Submerged Cooling Chamber',
    environment: 'Water Chambers / Currents / Steam / Rotating Barriers',
    description: 'Pressurized underwater reactor deck swept by water currents, erupting steam vents, and a rotating central barrier.',
    radius: 33,
    ringOut: false,
    surfaceType: 'hydro',
    friction: 0.915,
    tacticalTip: 'Amphibious Propulsors and Hover Skirts glide cleanly through water chambers while steam vents burst periodically.',
    skyTop: '#081b22',
    skyBottom: '#1c5363',
    fogColor: '#123842',
    fogDensity: 0.012,
    ambientColor: '#76b9c7',
    ambientIntensity: 0.95,
    sunColor: '#b8f0ff',
    sunIntensity: 2.0,
    floorColor: '#25434d',
    accentColor: '#38c8b8',
    spawns: fourCornerSpawns(16.5),
    obstacles: [
      { id: 'hc_core', kind: 'pillar', x: 0, z: 0, width: 4.0, depth: 4.0, height: 8.5 },
      { id: 'hc_rot1', kind: 'rotor', x: 0, z: 0, width: 17.0, depth: 1.5, height: 3.0, rotSpeed: 0.45 },
      { id: 'hc_c1', kind: 'crate', x: -14, z: 0, width: 3.4, depth: 6.0, height: 3.2 },
      { id: 'hc_c2', kind: 'crate', x: 14, z: 0, width: 3.4, depth: 6.0, height: 3.2 }
    ],
    hazards: [
      { id: 'hc_w1', kind: 'water', x: -9, z: 9, radius: 7.5, intensity: 1, label: 'Water Chamber' },
      { id: 'hc_w2', kind: 'water', x: 9, z: -9, radius: 7.5, intensity: 1, label: 'Water Chamber' },
      { id: 'hc_cur1', kind: 'current', x: 0, z: -14, radius: 5.0, intensity: 12, dirX: 1, dirZ: 0, label: 'Current Flow' },
      { id: 'hc_st1', kind: 'steam', x: 0, z: 14, radius: 4.8, intensity: 13, period: 6.5, telegraph: 1.6, label: 'Steam Vent' }
    ]
  }
];

export function getArena(id: ArenaId): ArenaDef {
  return ARENAS.find((a) => a.id === id) ?? ARENAS[0];
}
