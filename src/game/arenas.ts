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
  // =========================================================================
  // 1. CINDER BASIN — MULTI-LEVEL #1: Elevated Industrial Platforms over REAL LAVA!
  // =========================================================================
  {
    id: 'cinder_basin',
    name: 'Cinder Basin',
    subtitle: 'Elevated Smelter Over Lava',
    environment: 'Multi-Level Decks / Lava Floor / Ramps / Launch Pads',
    description: 'Expanded volcanic smelting caldera with raised industrial decks suspended above glowing magma. Fall into the lava chasm and jump, ramp, or launch back up!',
    radius: 52,
    ringOut: false,
    surfaceType: 'volcanic',
    friction: 0.91,
    tacticalTip: 'Control the upper smelting bridge at y=4.2m. If knocked into the lava basin below, dash to the glowing recovery ramps or launch pads!',
    skyTop: '#331714',
    skyBottom: '#d9692f',
    fogColor: '#7a331d',
    fogDensity: 0.0036,
    ambientColor: '#ffc296',
    ambientIntensity: 1.42,
    sunColor: '#ffbf80',
    sunIntensity: 2.95,
    floorColor: '#4c3e3a',
    accentColor: '#ff6a26',
    pitFloorY: -2.2,
    hasLavaFloor: true,
    spawns: fourCornerSpawns(28, 0),
    obstacles: [
      // Safe outer corner staging decks (y top = 0)
      { id: 'cb_d_nw', kind: 'platform', x: -24, y: 0, z: -24, width: 22, depth: 22, height: 2.2, walkable: true },
      { id: 'cb_d_se', kind: 'platform', x: 24, y: 0, z: 24, width: 22, depth: 22, height: 2.2, walkable: true },
      { id: 'cb_d_ne', kind: 'platform', x: 24, y: 0, z: -24, width: 22, depth: 22, height: 2.2, walkable: true },
      { id: 'cb_d_sw', kind: 'platform', x: -24, y: 0, z: 24, width: 22, depth: 22, height: 2.2, walkable: true },
      // Central raised combat deck (y top = 0.0) & high bridge (y top = 4.2)
      { id: 'cb_mid', kind: 'platform', x: 0, y: 0, z: 0, width: 20, depth: 20, height: 2.2, walkable: true },
      { id: 'cb_br_n', kind: 'bridge', x: 0, y: 0, z: -22, width: 10, depth: 24, height: 2.2, walkable: true },
      { id: 'cb_br_s', kind: 'bridge', x: 0, y: 0, z: 22, width: 10, depth: 24, height: 2.2, walkable: true },
      { id: 'cb_br_w', kind: 'bridge', x: -22, y: 0, z: 0, width: 24, depth: 10, height: 2.2, walkable: true },
      { id: 'cb_br_e', kind: 'bridge', x: 22, y: 0, z: 0, width: 24, depth: 10, height: 2.2, walkable: true },
      // Upper multi-level smelting deck + catwalk bridges (y top = 4.2m!)
      { id: 'cb_upper_c', kind: 'platform', x: 0, y: 4.2, z: 0, width: 14, depth: 14, height: 1.2, walkable: true },
      { id: 'cb_upper_w', kind: 'platform', x: -30, y: 4.2, z: 0, width: 12, depth: 14, height: 1.2, walkable: true },
      { id: 'cb_upper_e', kind: 'platform', x: 30, y: 4.2, z: 0, width: 12, depth: 14, height: 1.2, walkable: true },
      // Solid basalt pillars for vertical cover (properly collided!)
      { id: 'cb_p1', kind: 'pillar', x: -17, y: 0, z: -17, width: 3.8, depth: 3.8, height: 7.5, walkable: true },
      { id: 'cb_p2', kind: 'pillar', x: 17, y: 0, z: 17, width: 3.8, depth: 3.8, height: 7.5, walkable: true },
      { id: 'cb_p3', kind: 'pillar', x: 17, y: 0, z: -17, width: 3.8, depth: 3.8, height: 7.5, walkable: true },
      { id: 'cb_p4', kind: 'pillar', x: -17, y: 0, z: 17, width: 3.8, depth: 3.8, height: 7.5, walkable: true }
    ],
    ramps: [
      // Escape ramps climbing out of the lava basin onto main deck (y=-2.2 -> 0.0)
      { id: 'cb_esc_n', x: 0, z: -38, width: 6, length: 9, lowY: -2.2, highY: 0, dirX: 0, dirZ: 1 },
      { id: 'cb_esc_s', x: 0, z: 38, width: 6, length: 9, lowY: -2.2, highY: 0, dirX: 0, dirZ: -1 },
      { id: 'cb_esc_w', x: -38, z: 0, width: 6, length: 9, lowY: -2.2, highY: 0, dirX: 1, dirZ: 0 },
      { id: 'cb_esc_e', x: 38, z: 0, width: 6, length: 9, lowY: -2.2, highY: 0, dirX: -1, dirZ: 0 },
      // Walkable ramps up to the upper y=4.2m smelting deck!
      { id: 'cb_up_n', x: 0, z: -12.5, width: 5.5, length: 11, lowY: 0, highY: 4.2, dirX: 0, dirZ: 1 },
      { id: 'cb_up_s', x: 0, z: 12.5, width: 5.5, length: 11, lowY: 0, highY: 4.2, dirX: 0, dirZ: -1 }
    ],
    launchPads: [
      { id: 'cb_lp_w', x: -18, y: 0, z: 0, radius: 2.6, vx: -8, vy: 18, vz: 0, label: 'West Overlook Launch' },
      { id: 'cb_lp_e', x: 18, y: 0, z: 0, radius: 2.6, vx: 8, vy: 18, vz: 0, label: 'East Overlook Launch' },
      { id: 'cb_lp_pit1', x: -13, y: -2.2, z: -10, radius: 3.0, vx: -6, vy: 17, vz: -6, label: 'Lava Escape Pad' },
      { id: 'cb_lp_pit2', x: 13, y: -2.2, z: 10, radius: 3.0, vx: 6, vy: 17, vz: 6, label: 'Lava Escape Pad' }
    ],
    hazards: [
      // Physical molten lava trough zones seated cleanly inside the real open trenches at y=-2.08 (NO overlap with safe y=0 steel deck corners!)
      { id: 'cb_lava_pit_nw', kind: 'lava', shape: 'pit', x: -22, y: -2.08, z: -9, width: 16, depth: 6, radius: 6, intensity: 14, label: 'Magma Trench' },
      { id: 'cb_lava_pit_se', kind: 'lava', shape: 'pit', x: 22, y: -2.08, z: 9, width: 16, depth: 6, radius: 6, intensity: 14, label: 'Magma Trench' },
      { id: 'cb_lava_pit_ne', kind: 'lava', shape: 'pit', x: 22, y: -2.08, z: -9, width: 16, depth: 6, radius: 6, intensity: 14, label: 'Magma Trench' },
      { id: 'cb_lava_pit_sw', kind: 'lava', shape: 'pit', x: -22, y: -2.08, z: 9, width: 16, depth: 6, radius: 6, intensity: 14, label: 'Magma Trench' }
    ]
  },

  // =========================================================================
  // 2. FROSTBITE FOUNDRY — Grounded Large Glacial Complex (Slippery Ice + Cold Vents + Thin Ice)
  // =========================================================================
  {
    id: 'frostbite_foundry',
    name: 'Frostbite Foundry',
    subtitle: 'Frozen Glacial Complex',
    environment: 'Slippery Ice / Cold Pipe Vents / Thin Ice Slabs',
    description: 'Expanded sub-zero industrial yard featuring wide slick ice flats, pressurized cryo mist lanes from physical pipes, and brittle thin-ice patches.',
    radius: 52,
    ringOut: false,
    surfaceType: 'ice',
    friction: 0.968,
    tacticalTip: 'Avoid lingering in white freezing mist lanes — freeze buildup slows drives until you warm back up. Hover and Magnetic rigs glide cleanly across ice.',
    skyTop: '#2466a8',
    skyBottom: '#d8f1ff',
    fogColor: '#8cc3e6',
    fogDensity: 0.0034,
    ambientColor: '#d9f0ff',
    ambientIntensity: 1.55,
    sunColor: '#ffffff',
    sunIntensity: 3.1,
    floorColor: '#9fd4f2',
    accentColor: '#38d8ff',
    spawns: fourCornerSpawns(28, 0),
    obstacles: [
      { id: 'ff_s1', kind: 'structure', x: 0, z: 0, width: 6.2, depth: 6.2, height: 8.0, rotation: 0.78, walkable: true },
      { id: 'ff_w1', kind: 'wall', x: -20, z: 0, width: 2.8, depth: 14.0, height: 4.6, walkable: true },
      { id: 'ff_w2', kind: 'wall', x: 20, z: 0, width: 2.8, depth: 14.0, height: 4.6, walkable: true },
      { id: 'ff_w3', kind: 'wall', x: 0, z: -24, width: 12.0, depth: 2.8, height: 4.2, walkable: true },
      { id: 'ff_w4', kind: 'wall', x: 0, z: 24, width: 12.0, depth: 2.8, height: 4.2, walkable: true },
      // Low frosted loading decks with ramps
      { id: 'ff_dk1', kind: 'platform', x: -28, y: 1.8, z: -18, width: 12, depth: 10, height: 1.8, walkable: true },
      { id: 'ff_dk2', kind: 'platform', x: 28, y: 1.8, z: 18, width: 12, depth: 10, height: 1.8, walkable: true }
    ],
    ramps: [
      { id: 'ff_r1', x: -28, z: -9.5, width: 6, length: 7, lowY: 0, highY: 1.8, dirX: 0, dirZ: -1 },
      { id: 'ff_r2', x: 28, z: 9.5, width: 6, length: 7, lowY: 0, highY: 1.8, dirX: 0, dirZ: 1 }
    ],
    launchPads: [],
    hazards: [
      // Physical linear cold vents blasting frost mist from industrial cryo manifolds!
      { id: 'ff_cryo1', kind: 'cryo', shape: 'lane', x: -11, z: 14, width: 7, depth: 14, radius: 5, intensity: 1, period: 7.0, telegraph: 1.8, label: 'Cryo Pipe Vent' },
      { id: 'ff_cryo2', kind: 'cryo', shape: 'lane', x: 11, z: -14, width: 7, depth: 14, radius: 5, intensity: 1, period: 7.0, telegraph: 1.8, label: 'Cryo Pipe Vent' },
      // Cracked thin-ice rectangular slabs (visually fractured, NOT circular rings!)
      { id: 'ff_thin1', kind: 'thin_ice', shape: 'rect', x: 0, z: -13, width: 11, depth: 7, radius: 5, intensity: 10, period: 9.5, telegraph: 2.2, label: 'Thin Ice Sheet' },
      { id: 'ff_thin2', kind: 'thin_ice', shape: 'rect', x: 0, z: 13, width: 11, depth: 7, radius: 5, intensity: 10, period: 9.5, telegraph: 2.2, label: 'Thin Ice Sheet' }
    ]
  },

  // =========================================================================
  // 3. STORMGLASS GRID — Grounded High-Voltage Complex (Square Electric Panels + Conduits)
  // =========================================================================
  {
    id: 'stormglass_grid',
    name: 'Stormglass Grid',
    subtitle: 'High-Voltage Testing Complex',
    environment: 'Electrified Floor Panels / Power Conduits / Insulated Walkways',
    description: 'Massive electrified proving grid lined with pulsing square arc panels, floor-mounted power conduits, and raised insulated rubber walkways.',
    radius: 50,
    ringOut: false,
    surfaceType: 'electric',
    friction: 0.92,
    tacticalTip: 'Take the raised insulated walkways when amber floor conduits charge up to avoid EMP shield drain.',
    skyTop: '#163866',
    skyBottom: '#4789c7',
    fogColor: '#2a5a8c',
    fogDensity: 0.0036,
    ambientColor: '#a8d6ff',
    ambientIntensity: 1.4,
    sunColor: '#c9edff',
    sunIntensity: 2.75,
    floorColor: '#3a5068',
    accentColor: '#38e8ff',
    spawns: fourCornerSpawns(26, 0),
    obstacles: [
      { id: 'sg_p0', kind: 'pillar', x: 0, z: 0, width: 6.2, depth: 6.2, height: 10.0, walkable: true },
      // Properly OBB-collided diagonal deflector walls!
      { id: 'sg_w1', kind: 'wall', x: -16, z: -16, width: 2.6, depth: 10.0, height: 4.5, rotation: 0.785, walkable: true },
      { id: 'sg_w2', kind: 'wall', x: 16, z: 16, width: 2.6, depth: 10.0, height: 4.5, rotation: 0.785, walkable: true },
      { id: 'sg_w3', kind: 'wall', x: 16, z: -16, width: 2.6, depth: 10.0, height: 4.5, rotation: -0.785, walkable: true },
      { id: 'sg_w4', kind: 'wall', x: -16, z: 16, width: 2.6, depth: 10.0, height: 4.5, rotation: -0.785, walkable: true },
      // Safe raised insulated walkways crossing energized floor grids
      { id: 'sg_walk_w', kind: 'bridge', x: -26, y: 1.5, z: 0, width: 6.0, depth: 26, height: 1.5, walkable: true },
      { id: 'sg_walk_e', kind: 'bridge', x: 26, y: 1.5, z: 0, width: 6.0, depth: 26, height: 1.5, walkable: true }
    ],
    ramps: [
      { id: 'sg_r_wn', x: -26, z: -16, width: 5.5, length: 6, lowY: 0, highY: 1.5, dirX: 0, dirZ: 1 },
      { id: 'sg_r_ws', x: -26, z: 16, width: 5.5, length: 6, lowY: 0, highY: 1.5, dirX: 0, dirZ: -1 },
      { id: 'sg_r_en', x: 26, z: -16, width: 5.5, length: 6, lowY: 0, highY: 1.5, dirX: 0, dirZ: 1 },
      { id: 'sg_r_es', x: 26, z: 16, width: 5.5, length: 6, lowY: 0, highY: 1.5, dirX: 0, dirZ: -1 }
    ],
    launchPads: [],
    hazards: [
      // Physical rectangular electrified grid panels!
      { id: 'sg_e1', kind: 'electric', shape: 'rect', x: 0, z: -20, width: 14, depth: 10, radius: 6, intensity: 14, period: 6.0, telegraph: 1.6, label: 'Arc Floor Panel' },
      { id: 'sg_e2', kind: 'electric', shape: 'rect', x: 0, z: 20, width: 14, depth: 10, radius: 6, intensity: 14, period: 6.0, telegraph: 1.6, label: 'Arc Floor Panel' },
      // Linear pulsing power conduit channels!
      { id: 'sg_con1', kind: 'surge', shape: 'lane', x: -15, z: 0, width: 6, depth: 24, radius: 5, intensity: 12, period: 7.5, telegraph: 1.8, label: 'Power Conduit' },
      { id: 'sg_con2', kind: 'surge', shape: 'lane', x: 15, z: 0, width: 6, depth: 24, radius: 5, intensity: 12, period: 7.5, telegraph: 1.8, label: 'Power Conduit' }
    ]
  },

  // =========================================================================
  // 4. SCRAP CATHEDRAL — MULTI-LEVEL #2: Massive Industrial Salvage Yard
  // =========================================================================
  {
    id: 'scrap_cathedral',
    name: 'Scrap Cathedral',
    subtitle: 'Multi-Level Mechanical Scrapyard',
    environment: 'Elevated Catwalks / Conveyors / Crusher Presses / Scrap Drops',
    description: 'Colossal multi-level salvage yard with active twin conveyor tracks, overhead hydraulic crushers, falling scrap drops, ramps, and crane deck launch pads.',
    radius: 52,
    ringOut: false,
    surfaceType: 'scrap',
    friction: 0.905,
    tacticalTip: 'Ride conveyors for high-speed flanks, launch up to the elevated crane decks (y=4.4m), and dodge flashing crusher presses.',
    skyTop: '#3d4c61',
    skyBottom: '#c9935a',
    fogColor: '#7a634b',
    fogDensity: 0.0036,
    ambientColor: '#ebd0b0',
    ambientIntensity: 1.38,
    sunColor: '#ffd799',
    sunIntensity: 2.9,
    floorColor: '#635648',
    accentColor: '#f5a623',
    spawns: fourCornerSpawns(28, 0),
    obstacles: [
      // Heavy shipping containers & pillars (all walkable & collided!)
      { id: 'sc_c1', kind: 'crate', x: -18, z: -6, width: 6.5, depth: 4.0, height: 4.4, walkable: true },
      { id: 'sc_c2', kind: 'crate', x: 18, z: 6, width: 6.5, depth: 4.0, height: 4.4, walkable: true },
      { id: 'sc_w1', kind: 'pillar', x: -24, z: 18, width: 4.2, depth: 4.2, height: 9.0, walkable: true },
      { id: 'sc_w2', kind: 'pillar', x: 24, z: -18, width: 4.2, depth: 4.2, height: 9.0, walkable: true },
      // Elevated central salvage deck & outer catwalk decks (y top = 4.4m!)
      { id: 'sc_pl_c', kind: 'platform', x: 0, y: 4.4, z: 0, width: 12, depth: 12, height: 1.2, walkable: true },
      { id: 'sc_cat_w', kind: 'bridge', x: -28, y: 4.4, z: 0, width: 8, depth: 24, height: 1.1, walkable: true },
      { id: 'sc_cat_e', kind: 'bridge', x: 28, y: 4.4, z: 0, width: 8, depth: 24, height: 1.1, walkable: true }
    ],
    ramps: [
      { id: 'sc_r_cn', x: 0, z: -12, width: 6, length: 12, lowY: 0, highY: 4.4, dirX: 0, dirZ: 1 },
      { id: 'sc_r_cs', x: 0, z: 12, width: 6, length: 12, lowY: 0, highY: 4.4, dirX: 0, dirZ: -1 },
      { id: 'sc_r_wn', x: -28, z: -17.5, width: 6, length: 11, lowY: 0, highY: 4.4, dirX: 0, dirZ: 1 },
      { id: 'sc_r_es', x: 28, z: 17.5, width: 6, length: 11, lowY: 0, highY: 4.4, dirX: 0, dirZ: -1 }
    ],
    launchPads: [
      { id: 'sc_lp_w', x: -12, y: 0, z: 0, radius: 2.6, vx: -10, vy: 18, vz: 0, label: 'West Crane Launch' },
      { id: 'sc_lp_e', x: 12, y: 0, z: 0, radius: 2.6, vx: 10, vy: 18, vz: 0, label: 'East Crane Launch' }
    ],
    hazards: [
      { id: 'sc_conv1', kind: 'conveyor', shape: 'lane', x: -10, z: 0, width: 5.5, depth: 34, radius: 5.5, intensity: 13, dirX: 0, dirZ: 1, label: 'Southbound Conveyor' },
      { id: 'sc_conv2', kind: 'conveyor', shape: 'lane', x: 10, z: 0, width: 5.5, depth: 34, radius: 5.5, intensity: 13, dirX: 0, dirZ: -1, label: 'Northbound Conveyor' },
      { id: 'sc_cr1', kind: 'crusher', shape: 'rect', x: 0, z: -24, width: 8, depth: 8, radius: 4.5, intensity: 30, period: 7.5, telegraph: 2.0, label: 'Hydraulic Crusher' },
      { id: 'sc_cr2', kind: 'crusher', shape: 'rect', x: 0, z: 24, width: 8, depth: 8, radius: 4.5, intensity: 30, period: 7.5, telegraph: 2.0, label: 'Hydraulic Crusher' },
      { id: 'sc_drop1', kind: 'scrap_drop', shape: 'rect', x: -20, z: 10, width: 8, depth: 8, radius: 4.0, intensity: 22, period: 8.5, telegraph: 2.2, label: 'Scrap Drop Zone' },
      { id: 'sc_drop2', kind: 'scrap_drop', shape: 'rect', x: 20, z: -10, width: 8, depth: 8, radius: 4.0, intensity: 22, period: 8.5, telegraph: 2.2, label: 'Scrap Drop Zone' }
    ]
  },

  // =========================================================================
  // 5. SKYRAIL CITADEL — MULTI-LEVEL #3: Most Aerial Vertical Skydeck
  // =========================================================================
  {
    id: 'skyrail_citadel',
    name: 'Skyrail Citadel',
    subtitle: 'Multi-Deck Floating Skycitadel',
    environment: '3 Elevation Tiers / Open Drops / Wind Lanes / Launch Pads',
    description: 'High-altitude aerial battleground spanning three suspended elevations connected by bridges, ramps, and boost launch pads — with open ring-out edges everywhere.',
    radius: 44,
    ringOut: true,
    surfaceType: 'sky',
    friction: 0.92,
    tacticalTip: 'Use launch pads and jetpacks to command the y=8.4m Apex Deck — and knock grounded rivals across the wind lanes into the clouds!',
    skyTop: '#1f64bf',
    skyBottom: '#d8efff',
    fogColor: '#9fcceb',
    fogDensity: 0.0026,
    ambientColor: '#e2f2ff',
    ambientIntensity: 1.58,
    sunColor: '#fff8e6',
    sunIntensity: 3.15,
    floorColor: '#6b7d92',
    accentColor: '#f5c842',
    spawns: fourCornerSpawns(22, 0),
    obstacles: [
      // Tier 2 Mid suspended decks (y top = 4.4m)
      { id: 'sr_mid_w', kind: 'platform', x: -20, y: 4.4, z: 0, width: 12, depth: 18, height: 1.2, walkable: true },
      { id: 'sr_mid_e', kind: 'platform', x: 20, y: 4.4, z: 0, width: 12, depth: 18, height: 1.2, walkable: true },
      // Tier 3 Apex central command skybridge (y top = 8.4m!)
      { id: 'sr_top_c', kind: 'platform', x: 0, y: 8.4, z: 0, width: 14, depth: 12, height: 1.2, walkable: true },
      // Flanking high-altitude pylons
      { id: 'sr_t1', kind: 'pillar', x: -12, z: -18, width: 3.2, depth: 3.2, height: 6.2, walkable: true },
      { id: 'sr_t2', kind: 'pillar', x: 12, z: 18, width: 3.2, depth: 3.2, height: 6.2, walkable: true }
    ],
    ramps: [
      { id: 'sr_r_wn', x: -20, z: -15, width: 6, length: 12, lowY: 0, highY: 4.4, dirX: 0, dirZ: 1 },
      { id: 'sr_r_es', x: 20, z: 15, width: 6, length: 12, lowY: 0, highY: 4.4, dirX: 0, dirZ: -1 },
      // Ramps linking mid y=4.4 -> apex y=8.4!
      { id: 'sr_r_topw', x: -10.5, z: 0, width: 5.5, length: 7, lowY: 4.4, highY: 8.4, dirX: 1, dirZ: 0 },
      { id: 'sr_r_tope', x: 10.5, z: 0, width: 5.5, length: 7, lowY: 4.4, highY: 8.4, dirX: -1, dirZ: 0 }
    ],
    launchPads: [
      { id: 'sr_lp_n', x: 0, y: 0, z: -20, radius: 2.8, vx: 0, vy: 22, vz: 10, label: 'North Apex Launch' },
      { id: 'sr_lp_s', x: 0, y: 0, z: 20, radius: 2.8, vx: 0, vy: 22, vz: -10, label: 'South Apex Launch' },
      { id: 'sr_lp_mw', x: -20, y: 4.4, z: 6, radius: 2.4, vx: 11, vy: 15, vz: -3, label: 'Bridge Jump Pad' },
      { id: 'sr_lp_me', x: 20, y: 4.4, z: -6, radius: 2.4, vx: -11, vy: 15, vz: 3, label: 'Bridge Jump Pad' }
    ],
    hazards: [
      { id: 'sr_w1', kind: 'wind', shape: 'lane', x: 0, z: -14, width: 22, depth: 8, radius: 7, intensity: 13, dirX: 1, dirZ: 0, label: 'Crosswind Tunnel' },
      { id: 'sr_w2', kind: 'wind', shape: 'lane', x: 0, z: 14, width: 22, depth: 8, radius: 7, intensity: 13, dirX: -1, dirZ: 0, label: 'Crosswind Tunnel' },
      { id: 'sr_br1', kind: 'collapsing', shape: 'rect', x: -31, z: 0, width: 8, depth: 8, radius: 4, intensity: 10, period: 10.0, telegraph: 2.4, label: 'Failing Span' },
      { id: 'sr_br2', kind: 'collapsing', shape: 'rect', x: 31, z: 0, width: 8, depth: 8, radius: 4, intensity: 10, period: 10.0, telegraph: 2.4, label: 'Failing Span' }
    ]
  },

  // =========================================================================
  // 6. HYDROCORE REACTOR — Grounded Submerged Complex (Water Channels + Currents + Steam + Rotor)
  // =========================================================================
  {
    id: 'hydrocore_reactor',
    name: 'Hydrocore Reactor',
    subtitle: 'Submerged Cooling Complex',
    environment: 'Flooded Channels / Water Currents / Steam Pipes / Solid Rotor',
    description: 'Expanded pressurized underwater reactor deck swept by linear current chutes, erupting brass steam vents, flooded coolant channels, and a solid rotating central barrier.',
    radius: 50,
    ringOut: false,
    surfaceType: 'hydro',
    friction: 0.915,
    tacticalTip: 'Amphibious Propulsors and Hover Skirts surge through water channels. Watch the central rotating steel barrier — it physically knocks back mechs!',
    skyTop: '#0c4e63',
    skyBottom: '#3fa9ba',
    fogColor: '#1f7082',
    fogDensity: 0.0038,
    ambientColor: '#9ce6f0',
    ambientIntensity: 1.48,
    sunColor: '#d0fbff',
    sunIntensity: 2.75,
    floorColor: '#3f6e7c',
    accentColor: '#32f0d9',
    spawns: fourCornerSpawns(26, 0),
    obstacles: [
      { id: 'hc_core', kind: 'pillar', x: 0, z: 0, width: 5.5, depth: 5.5, height: 10.5, walkable: true },
      // Solid rotating turbine arm (now has REAL rotating OBB collision!)
      { id: 'hc_rot1', kind: 'rotor', x: 0, z: 0, width: 24.0, depth: 1.8, height: 3.6, rotSpeed: 0.42 },
      { id: 'hc_c1', kind: 'crate', x: -22, z: 0, width: 4.8, depth: 8.5, height: 4.0, walkable: true },
      { id: 'hc_c2', kind: 'crate', x: 22, z: 0, width: 4.8, depth: 8.5, height: 4.0, walkable: true },
      // Low marine inspection walkways flanking water trenches
      { id: 'hc_wk_n', kind: 'bridge', x: 0, y: 1.4, z: -26, width: 16, depth: 5.5, height: 1.4, walkable: true },
      { id: 'hc_wk_s', kind: 'bridge', x: 0, y: 1.4, z: 26, width: 16, depth: 5.5, height: 1.4, walkable: true }
    ],
    ramps: [
      { id: 'hc_rn', x: -11, z: -26, width: 5.5, length: 6, lowY: 0, highY: 1.4, dirX: 1, dirZ: 0 },
      { id: 'hc_rs', x: 11, z: 26, width: 5.5, length: 6, lowY: 0, highY: 1.4, dirX: -1, dirZ: 0 }
    ],
    launchPads: [],
    hazards: [
      // Flooded rectangular coolant water channels
      { id: 'hc_w1', kind: 'water', shape: 'rect', x: -16, z: 16, width: 18, depth: 12, radius: 7.5, intensity: 1, label: 'Flooded Channel' },
      { id: 'hc_w2', kind: 'water', shape: 'rect', x: 16, z: -16, width: 18, depth: 12, radius: 7.5, intensity: 1, label: 'Flooded Channel' },
      // Directional current chutes
      { id: 'hc_cur1', kind: 'current', shape: 'lane', x: 0, z: -17, width: 22, depth: 6.5, radius: 5, intensity: 14, dirX: 1, dirZ: 0, label: 'East Current Chute' },
      { id: 'hc_cur2', kind: 'current', shape: 'lane', x: 0, z: 17, width: 22, depth: 6.5, radius: 5, intensity: 14, dirX: -1, dirZ: 0, label: 'West Current Chute' },
      // Pressurized brass pipe steam vents
      { id: 'hc_st1', kind: 'steam', shape: 'rect', x: -16, z: -14, width: 8, depth: 6, radius: 4.5, intensity: 13, period: 6.5, telegraph: 1.6, label: 'Steam Pipe Vent' },
      { id: 'hc_st2', kind: 'steam', shape: 'rect', x: 16, z: 14, width: 8, depth: 6, radius: 4.5, intensity: 13, period: 6.5, telegraph: 1.6, label: 'Steam Pipe Vent' }
    ]
  }
];

export function getArena(id: ArenaId): ArenaDef {
  return ARENAS.find((a) => a.id === id) ?? ARENAS[0];
}
