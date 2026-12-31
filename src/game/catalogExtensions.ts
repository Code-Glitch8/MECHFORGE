import type { ComponentDef, MountPoint, TuningSpec } from './types';

function t(
  key: string,
  label: string,
  min: number,
  max: number,
  step: number,
  defaultValue: number,
  hint: string,
  unit = '',
  tradeoff?: string
): TuningSpec {
  return { key, label, min, max, step, defaultValue, hint, unit, tradeoff };
}

const STANDARD_MOUNTS = (overrides?: Partial<Record<string, MountPoint>>): MountPoint[] => {
  const base: MountPoint[] = [
    { id: 'movement', label: 'Legs & Propulsion', accepts: ['movement'], position: [0, 0, 0], size: 'heavy', offsetLimit: [0.25, 0.2, 0.25] },
    { id: 'primary', label: 'Right Arm Weapon (R)', accepts: ['weapon', 'universal'], position: [0.99, 1.24, 0], size: 'heavy', offsetLimit: [0.45, 0.45, 0.55] },
    { id: 'secondary', label: 'Left Arm Weapon (L)', accepts: ['weapon', 'universal'], position: [-0.99, 1.24, 0], size: 'medium', offsetLimit: [0.45, 0.45, 0.55] },
    { id: 'defence', label: 'Chest / Shield Mount', accepts: ['defence', 'universal'], position: [0, 1.06, 0.62], size: 'heavy', offsetLimit: [0.35, 0.35, 0.35] },
    { id: 'sensor', label: 'Head / Sensor Visor', accepts: ['sensor', 'universal'], position: [0, 1.66, 0.02], size: 'light', offsetLimit: [0.25, 0.25, 0.25] },
    { id: 'utility', label: 'Back Utility Pack', accepts: ['utility', 'universal'], position: [0, 0.88, -0.78], size: 'medium', offsetLimit: [0.35, 0.35, 0.35] },
    { id: 'special', label: 'Dorsal Core Slot', accepts: ['special', 'universal'], position: [0, 1.34, -0.74], size: 'medium', offsetLimit: [0.35, 0.35, 0.35] },
    { id: 'enhancement', label: 'Spine Core Module', accepts: ['enhancement'], position: [0, 1.12, -0.40], size: 'light', offsetLimit: [0.15, 0.15, 0.15] }
  ];
  return base.map((m) => (overrides && overrides[m.id] ? { ...m, ...overrides[m.id] } : m));
};

/**
 * 40 new MECHFORGE components (EXACTLY 5 added to each of the 8 categories)
 * Bringing the catalogue total from 80 -> 120 without altering any existing component IDs.
 */
export const EXTRA_COMPONENTS: ComponentDef[] = [
  // =========================================================================
  // CATEGORY 1: CHASSIS & CORE FRAMES (+5 -> 13 total)
  // =========================================================================
  {
    id: 'zephyr_light_frame',
    index: 81,
    name: 'Zephyr Agile Frame',
    category: 'chassis',
    typeLabel: 'Ultra-Light Skirmish Chassis',
    rarity: 'rare',
    description: 'Skeletonized titanium-carbon rib cage built for razor-fast directional changes and flank ambushes.',
    pros: ['Extremely light chassis mass', 'Built-in +8% turn agility', 'Sleek low-drag profile'],
    cons: ['Thin armor envelope', 'Moderate max payload'],
    weight: 26,
    durability: 285,
    energyCost: 0,
    heatGeneration: 4,
    coolingCapacity: 28,
    maxWeight: 145,
    baseEnergy: 108,
    structuralSlots: 8,
    price: 620,
    compatibleMounts: ['core'],
    capabilities: ['light_chassis', 'fast_chassis'],
    size: 'light',
    colorAccent: '#38e8ff',
    statModifiers: { turnMult: 0.08, accelMult: 0.06 },
    mountPoints: STANDARD_MOUNTS({
      primary: { id: 'primary', label: 'Right Arm Weapon (R)', accepts: ['weapon', 'universal'], position: [0.73, 1.24, 0], size: 'medium', offsetLimit: [0.35, 0.35, 0.45] },
      secondary: { id: 'secondary', label: 'Left Arm Weapon (L)', accepts: ['weapon', 'universal'], position: [-0.73, 1.24, 0], size: 'medium', offsetLimit: [0.35, 0.35, 0.45] },
      defence: { id: 'defence', label: 'Chest / Shield Mount', accepts: ['defence', 'universal'], position: [0, 1.06, 0.52], size: 'medium', offsetLimit: [0.25, 0.25, 0.25] }
    }),
    tuningSpecs: [
      t('structural_balance', 'Airframe Balance', 0, 100, 1, 65, 'Shifts mass bias for quicker strafe snaps.', '%'),
      t('reinforcement', 'Cross-Rib Bracing', 0, 100, 1, 38, 'Adds durability at the cost of weight.', '%', 'Increases total mass.')
    ]
  },
  {
    id: 'foundry_rig_frame',
    index: 82,
    name: 'Foundry Industrial Frame',
    category: 'chassis',
    typeLabel: 'Reinforced Smelter Chassis',
    rarity: 'uncommon',
    description: 'Heavy-duty roll-cage smelter hull clad in heat-resistant ceramic-steel plating and dual exhaust chimneys.',
    pros: ['Excellent thermal dissipation', 'High weight ceiling', 'Strong baseline hull integrity'],
    cons: ['Boxy industrial drag', 'Heavier empty mass'],
    weight: 68,
    durability: 615,
    energyCost: 0,
    heatGeneration: 5,
    coolingCapacity: 42,
    maxWeight: 245,
    baseEnergy: 128,
    structuralSlots: 8,
    price: 520,
    compatibleMounts: ['core'],
    capabilities: ['heavy_chassis', 'balanced_chassis'],
    size: 'heavy',
    colorAccent: '#ff962e',
    statModifiers: { damageResistAdd: 0.04, stabilityAdd: 8 },
    mountPoints: STANDARD_MOUNTS({
      primary: { id: 'primary', label: 'Right Arm Weapon (R)', accepts: ['weapon', 'universal'], position: [1.23, 1.24, 0], size: 'heavy', offsetLimit: [0.45, 0.4, 0.5] },
      secondary: { id: 'secondary', label: 'Left Arm Weapon (L)', accepts: ['weapon', 'universal'], position: [-1.23, 1.24, 0], size: 'heavy', offsetLimit: [0.45, 0.4, 0.5] },
      defence: { id: 'defence', label: 'Chest / Shield Mount', accepts: ['defence', 'universal'], position: [0, 1.06, 0.74], size: 'heavy', offsetLimit: [0.35, 0.35, 0.35] }
    }),
    tuningSpecs: [
      t('armour_allocation', 'Cage Reinforcement', 0, 100, 1, 60, 'Strengthens welded outer armor cage.', '%', 'Slightly lowers speed.'),
      t('cooling_distribution', 'Chimney Vent Rate', 0, 100, 1, 65, 'Channels furnace heat upward faster.', '%')
    ]
  },
  {
    id: 'nautilus_hydro_frame',
    index: 83,
    name: 'Nautilus Amphibious Frame',
    category: 'chassis',
    typeLabel: 'Sealed Pressure Hull Chassis',
    rarity: 'rare',
    description: 'Round-beveled bathyscaphe pressure hull with ballast pods, porthole canopy, and anti-corrosion titanium trim.',
    pros: ['Amphibious pressure seal', 'High shield synergy', 'Strong water/cryo cooling'],
    cons: ['Moderate land acceleration'],
    weight: 56,
    durability: 535,
    energyCost: 0,
    heatGeneration: 4,
    coolingCapacity: 40,
    maxWeight: 210,
    baseEnergy: 142,
    structuralSlots: 8,
    price: 780,
    compatibleMounts: ['core'],
    capabilities: ['balanced_chassis', 'amphibious', 'universal_chassis'],
    size: 'medium',
    colorAccent: '#2ee8d4',
    statModifiers: { damageResistAdd: 0.05, coolingAdd: 6 },
    mountPoints: STANDARD_MOUNTS({
      primary: { id: 'primary', label: 'Right Arm Weapon (R)', accepts: ['weapon', 'universal'], position: [1.08, 1.24, 0], size: 'heavy', offsetLimit: [0.45, 0.4, 0.5] },
      secondary: { id: 'secondary', label: 'Left Arm Weapon (L)', accepts: ['weapon', 'universal'], position: [-1.08, 1.24, 0], size: 'heavy', offsetLimit: [0.45, 0.4, 0.5] },
      defence: { id: 'defence', label: 'Bow Chest Shield', accepts: ['defence', 'universal'], position: [0, 1.06, 0.80], size: 'heavy', offsetLimit: [0.35, 0.35, 0.35] }
    }),
    tuningSpecs: [
      t('armour_distribution', 'Hull Pressure Trim', 0, 100, 1, 58, 'Optimizes sealed hull integrity.', '%'),
      t('core_energy', 'Ballast Power Buffer', 0, 100, 1, 55, 'Boosts capacitor reserves for water combat.', '%')
    ]
  },
  {
    id: 'kestrel_vectored_frame',
    index: 84,
    name: 'Kestrel Aerial Frame',
    category: 'chassis',
    typeLabel: 'Twin-Boom Flight Chassis',
    rarity: 'epic',
    description: 'Forward-swept interceptor fuselage with dual tail booms and vectored intake nacelles for agile sky combat.',
    pros: ['Built-in flight stabilization', 'High reactor output', 'Exceptional air control'],
    cons: ['Lighter ground armor', 'High credit cost'],
    weight: 36,
    durability: 380,
    energyCost: 0,
    heatGeneration: 6,
    coolingCapacity: 35,
    maxWeight: 180,
    baseEnergy: 170,
    structuralSlots: 8,
    price: 1080,
    compatibleMounts: ['core'],
    capabilities: ['aero_chassis', 'flight_support'],
    size: 'medium',
    colorAccent: '#6bc6ff',
    statModifiers: { airHandlingMult: 0.16, speedMult: 0.05 },
    mountPoints: STANDARD_MOUNTS({
      primary: { id: 'primary', label: 'Right Arm / Boom (R)', accepts: ['weapon', 'universal'], position: [0.91, 1.24, 0], size: 'medium', offsetLimit: [0.45, 0.35, 0.5] },
      secondary: { id: 'secondary', label: 'Left Arm / Boom (L)', accepts: ['weapon', 'universal'], position: [-0.91, 1.24, 0], size: 'medium', offsetLimit: [0.45, 0.35, 0.5] }
    }),
    tuningSpecs: [
      t('flight_stability', 'Canard Trim', 0, 100, 1, 70, 'Balances pitch damping during sharp banks.', '%'),
      t('core_energy', 'Turbine Output', 0, 100, 1, 60, 'Raises peak thrust energy.', '%', 'Generates extra heat.')
    ]
  },
  {
    id: 'nexus_modular_frame',
    index: 85,
    name: 'Nexus Modular Frame',
    category: 'chassis',
    typeLabel: 'Tri-Rail Prototype Chassis',
    rarity: 'legendary',
    description: 'Precision hexagonal exo-frame with triple quick-swap power rails, ceramic armor segments, and harmonic cooling.',
    pros: ['Massive energy & cooling balance', 'Wide heavy hardpoint support', '+6% ability cooldown speed'],
    cons: ['Expensive flagship frame', 'Moderate weight'],
    weight: 54,
    durability: 525,
    energyCost: 0,
    heatGeneration: 5,
    coolingCapacity: 44,
    maxWeight: 235,
    baseEnergy: 178,
    structuralSlots: 8,
    price: 1550,
    compatibleMounts: ['core'],
    capabilities: ['balanced_chassis', 'universal_chassis', 'flight_support'],
    size: 'medium',
    colorAccent: '#f5c842',
    statModifiers: { energyRegenMult: 0.10, abilityCooldownMult: -0.06 },
    mountPoints: STANDARD_MOUNTS({
      primary: { id: 'primary', label: 'Right Rail Arm (R)', accepts: ['weapon', 'universal'], position: [1.07, 1.24, 0], size: 'heavy', offsetLimit: [0.45, 0.45, 0.55] },
      secondary: { id: 'secondary', label: 'Left Rail Arm (L)', accepts: ['weapon', 'universal'], position: [-1.07, 1.24, 0], size: 'heavy', offsetLimit: [0.45, 0.45, 0.55] }
    }),
    tuningSpecs: [
      t('core_energy', 'Bus Distribution', 0, 100, 1, 60, 'Prioritizes weapon vs ability rails.', '%'),
      t('reinforcement', 'Ceramic Segment Lock', 0, 100, 1, 55, 'Reinforces modular rail junctions.', '%')
    ]
  },

  // =========================================================================
  // CATEGORY 2: MOVEMENT SYSTEMS (+5 -> 17 total)
  // =========================================================================
  {
    id: 'strider_hex_legs',
    index: 86,
    name: 'Mantis Articulated Legs',
    category: 'movement',
    typeLabel: 'Reverse-Joint Precision Legs',
    rarity: 'rare',
    description: 'Digitigrade reverse-joint legs packed with dual hydraulic shock dampers for snappy leaps and agile footing.',
    pros: ['Very high jump impulse', 'Sharp pivot acceleration', 'Rugged shock absorption'],
    cons: ['Higher energy draw than standard legs'],
    weight: 28,
    durability: 185,
    energyCost: 11,
    heatGeneration: 4,
    speed: 27.2,
    acceleration: 41.0,
    turning: 5.9,
    stability: 76,
    jumpPower: 13.5,
    price: 720,
    compatibleMounts: ['movement'],
    capabilities: ['legged', 'ground'],
    size: 'medium',
    colorAccent: '#48e89e',
    tuningSpecs: [
      t('stride_length', 'Spring Stride', 0, 100, 1, 62, 'Extends forward leap distance.', '%'),
      t('turning_response', 'Ankle Response', 0, 100, 1, 66, 'Quickens lateral pivot speed.', '%')
    ]
  },
  {
    id: 'apex_drive_wheels',
    index: 87,
    name: 'Apex Torque Wheels',
    category: 'movement',
    typeLabel: '6-Wheel Suspension Bogie',
    rarity: 'uncommon',
    description: 'Heavy-tread six-wheel independent suspension drive engineered for explosive launch torque and corner grip.',
    pros: ['Fast top speed & acceleration', 'Superb rough-deck traction', 'Low heat output'],
    cons: ['Lower vertical jump'],
    weight: 24,
    durability: 170,
    energyCost: 8,
    heatGeneration: 3,
    speed: 32.8,
    acceleration: 46.8,
    turning: 5.4,
    stability: 68,
    jumpPower: 4.8,
    terrainBonus: 'rough',
    price: 490,
    compatibleMounts: ['movement'],
    capabilities: ['wheeled', 'ground'],
    size: 'medium',
    colorAccent: '#ff962e',
    tuningSpecs: [
      t('max_speed', 'Drive Gear Ratio', 0, 100, 1, 64, 'Shifts top velocity vs hill climb torque.', '%'),
      t('traction', 'Tire Grip', 0, 100, 1, 62, 'Reduces drift on slick floors.', '%')
    ]
  },
  {
    id: 'colossus_heavy_treads',
    index: 88,
    name: 'Colossus Siege Treads',
    category: 'movement',
    typeLabel: 'Quad-Pod Articulated Tracks',
    rarity: 'epic',
    description: 'Four armored articulated track pods distributing recoil cleanly across uneven decks with immense knockback resistance.',
    pros: ['Extreme stability & armor', 'Shrugs off heavy explosions', 'Built-in +6% damage resist'],
    cons: ['Slow top speed', 'Heavy chassis load'],
    weight: 56,
    durability: 360,
    energyCost: 12,
    heatGeneration: 5,
    speed: 18.4,
    acceleration: 28.8,
    turning: 3.6,
    stability: 98,
    jumpPower: 2.0,
    terrainBonus: 'metal',
    price: 960,
    compatibleMounts: ['movement'],
    capabilities: ['tracked', 'ground', 'magnetic_lock'],
    size: 'heavy',
    colorAccent: '#d98a2b',
    statModifiers: { damageResistAdd: 0.06, recoilMult: -0.14 },
    tuningSpecs: [
      t('stability_preference', 'Hydraulic Bracing', 0, 100, 1, 75, 'Locks bogies firmly against ramming.', '%'),
      t('max_speed', 'Track Tension', 0, 100, 1, 50, 'Small speed boost vs durability.', '%')
    ]
  },
  {
    id: 'nimbus_vectored_hover',
    index: 89,
    name: 'Nimbus Omnihover Array',
    category: 'movement',
    typeLabel: 'Quad-Ducted Hover Platform',
    rarity: 'rare',
    description: 'Four independently vectored ducted fan nacelles delivering silky frictionless strafing over ice and water.',
    pros: ['Ignores ice & water slowdown', 'Instant strafe transitions', 'Smooth hover elevation'],
    cons: ['Moderate knockback resistance', 'Continuous power draw'],
    weight: 22,
    durability: 155,
    energyCost: 15,
    heatGeneration: 6,
    speed: 30.4,
    acceleration: 44.0,
    turning: 6.4,
    stability: 58,
    hoverHeight: 0.9,
    jumpPower: 7.2,
    terrainBonus: 'ice',
    price: 780,
    compatibleMounts: ['movement'],
    capabilities: ['hover', 'amphibious'],
    size: 'medium',
    colorAccent: '#38e8ff',
    tuningSpecs: [
      t('directional_response', 'Vane Vector Speed', 0, 100, 1, 66, 'Quickens strafe reversal response.', '%'),
      t('thrust_output', 'Fan Output', 0, 100, 1, 58, 'Raises top hover speed.', '%', 'Increases heat generation.')
    ]
  },
  {
    id: 'valkyrie_wing_thrusters',
    index: 90,
    name: 'Valkyrie Skyjet Module',
    category: 'movement',
    typeLabel: 'Delta-Wing Afterburner Pack',
    rarity: 'legendary',
    description: 'Variable-sweep armored delta wings housing twin plasma afterburners for sustained aerial superiority.',
    pros: ['Highest sustained flight lift', 'Blazing aerial speed', 'Immune to floor hazards'],
    cons: ['Very high power drain', 'Light structural plating'],
    weight: 26,
    durability: 145,
    energyCost: 22,
    heatGeneration: 10,
    speed: 35.2,
    acceleration: 50.0,
    turning: 6.1,
    stability: 52,
    flightLift: 96,
    flightCeiling: 34,
    jumpPower: 14.0,
    terrainBonus: 'air',
    price: 1520,
    compatibleMounts: ['movement'],
    capabilities: ['flight', 'hover'],
    size: 'medium',
    colorAccent: '#68b8ff',
    tuningSpecs: [
      t('thrust_output', 'Afterburner Ratio', 0, 100, 1, 68, 'Boosts cruise thrust and climb rate.', '%', 'Consumes energy faster.'),
      t('turning_response', 'Aileron Authority', 0, 100, 1, 64, 'Sharpens banking turns in flight.', '%')
    ]
  },

  // =========================================================================
  // CATEGORY 3: COMBAT MODULES (+5 -> 21 total)
  // =========================================================================
  {
    id: 'helios_precision_lance',
    index: 91,
    name: 'Helios Precision Lance',
    category: 'weapon',
    typeLabel: 'Precision Energy Beam Rifle',
    rarity: 'epic',
    description: 'Extended twin-rail optical collimator delivering razor-sharp solar energy beams at extreme range.',
    pros: ['Extreme long-range accuracy', 'High single-shot impact', 'Minimal spread'],
    cons: ['Longer recharge cycle', 'Substantial energy cost'],
    weight: 24,
    durability: 140,
    energyCost: 20,
    heatGeneration: 13,
    damage: 83,
    range: 48,
    cooldown: 1.85,
    projectileSpeed: 140,
    spread: 0.008,
    weaponKind: 'beam',
    price: 1120,
    compatibleMounts: ['weapon', 'universal'],
    capabilities: ['ranged', 'beam', 'energy'],
    size: 'heavy',
    colorAccent: '#ffca3d',
    tuningSpecs: [
      t('energy_per_shot', 'Lens Focus', 0, 100, 1, 64, 'Amplifies beam intensity.', '%', 'Increases heat per shot.'),
      t('firing_frequency', 'Capacitor Cycle', 0, 100, 1, 50, 'Shortens time between lances.', '%')
    ]
  },
  {
    id: 'vulcan_rotary_autocannon',
    index: 92,
    name: 'Vulcan Rotary Repeater',
    category: 'weapon',
    typeLabel: '6-Barrel Kinetic Tracer Pod',
    rarity: 'rare',
    description: 'Motorized six-barrel rotary autocannon firing glowing high-velocity armor-piercing tracer bursts.',
    pros: ['Relentless burst cadence', 'Low energy per volley', 'Intimidating muzzle flash'],
    cons: ['Moderate recoil & spread', 'Heavy barrel assembly'],
    weight: 26,
    durability: 165,
    energyCost: 11,
    heatGeneration: 9,
    damage: 53,
    range: 32,
    cooldown: 0.72,
    projectileSpeed: 68,
    spread: 0.055,
    weaponKind: 'burst',
    price: 740,
    compatibleMounts: ['weapon', 'universal'],
    capabilities: ['ranged', 'kinetic', 'burst'],
    size: 'heavy',
    colorAccent: '#ff8f33',
    tuningSpecs: [
      t('firing_frequency', 'Spool RPM', 0, 100, 1, 62, 'Increases burst cycle tempo.', '%', 'Builds heat quickly.'),
      t('projectile_strength', 'Slug Load', 0, 100, 1, 55, 'Adds punch per tracer round.', '%')
    ]
  },
  {
    id: 'nova_plasma_mortar',
    index: 93,
    name: 'Nova Plasma Launcher',
    category: 'weapon',
    typeLabel: 'Heavy Energy Canister Launcher',
    rarity: 'epic',
    description: 'Wide-bore containment launcher firing twin superheated plasma canisters that detonate with radial shockwaves.',
    pros: ['Large splash blast radius', 'Devastating cluster damage', 'Strong knockback visual punch'],
    cons: ['Heavy mass & slow velocity', 'High thermal load'],
    weight: 30,
    durability: 175,
    energyCost: 22,
    heatGeneration: 15,
    damage: 85,
    range: 36,
    cooldown: 2.05,
    projectileSpeed: 34,
    aoeRadius: 4.8,
    spread: 0.035,
    weaponKind: 'rocket',
    price: 1180,
    compatibleMounts: ['weapon', 'universal'],
    capabilities: ['ranged', 'explosive', 'energy'],
    size: 'heavy',
    colorAccent: '#ff527a',
    tuningSpecs: [
      t('projectile_strength', 'Plasma Charge', 0, 100, 1, 65, 'Boosts detonation yield.', '%', 'Raises energy draw.'),
      t('firing_frequency', 'Reload Feed', 0, 100, 1, 48, 'Trims cycle cooldown slightly.', '%')
    ]
  },
  {
    id: 'glacier_shard_cannon',
    index: 94,
    name: 'Glacier Shard Cannon',
    category: 'weapon',
    typeLabel: 'Cryogenic Spike Projector',
    rarity: 'rare',
    description: 'Liquid-nitrogen rail accelerator launching crystalline frost spikes that chill targets and spawn slow zones.',
    pros: ['Slows hit enemies on impact', 'Low heat generation', 'Crisp cryo burst effect'],
    cons: ['Shorter effective range than beams'],
    weight: 19,
    durability: 125,
    energyCost: 14,
    heatGeneration: 2,
    damage: 45,
    range: 29,
    cooldown: 1.05,
    projectileSpeed: 54,
    aoeRadius: 2.2,
    spread: 0.025,
    weaponKind: 'cryo',
    price: 820,
    compatibleMounts: ['weapon', 'universal'],
    capabilities: ['ranged', 'cryo', 'slow'],
    size: 'medium',
    colorAccent: '#68ecff',
    tuningSpecs: [
      t('projectile_strength', 'Chill Pressure', 0, 100, 1, 60, 'Dense crystal bolt damage.', '%'),
      t('firing_frequency', 'Valve Cycling', 0, 100, 1, 56, 'Shorter nitrogen recharge.', '%')
    ]
  },
  {
    id: 'hyperion_ion_beam',
    index: 95,
    name: 'Hyperion Ion Beam',
    category: 'weapon',
    typeLabel: 'Twin-Harmonic Ion Cutter',
    rarity: 'legendary',
    description: 'Dual-emitter harmonic ion accelerator firing vibrant cyan-white plasma beams with rapid cycling.',
    pros: ['Premier beam DPS', 'Zero projectile drop', 'Brilliant visual clarity'],
    cons: ['Very high reactor & thermal load', 'Heavy flagship mount'],
    weight: 28,
    durability: 160,
    energyCost: 24,
    heatGeneration: 16,
    damage: 93,
    range: 44,
    cooldown: 1.75,
    projectileSpeed: 150,
    spread: 0.005,
    weaponKind: 'beam',
    price: 1680,
    compatibleMounts: ['weapon', 'universal'],
    capabilities: ['ranged', 'beam', 'energy'],
    size: 'heavy',
    colorAccent: '#38f0ff',
    tuningSpecs: [
      t('energy_per_shot', 'Harmonic Gain', 0, 100, 1, 66, 'Increases peak ion beam power.', '%', 'Severe heat spike.'),
      t('firing_frequency', 'Emitter Pulse', 0, 100, 1, 58, 'Reduces emitter reset delay.', '%')
    ]
  },

  // =========================================================================
  // CATEGORY 4: DEFENSIVE MODULES (+5 -> 15 total)
  // =========================================================================
  {
    id: 'titan_reactive_plates',
    index: 96,
    name: 'Titan Reactive Plates',
    category: 'defence',
    typeLabel: 'Explosive Reactive Armor Blocks',
    rarity: 'rare',
    description: 'Angled layered ERA armor bricks bolted across the front glacis to disperse kinetic and blast energy.',
    pros: ['Strong flat armor bonus', '+10% impact resistance', 'High knockback stability'],
    cons: ['Adds heavy front mass'],
    weight: 28,
    durability: 220,
    energyCost: 2,
    heatGeneration: 2,
    armorBonus: 210,
    damageReduction: 0.1,
    knockbackResist: 0.25,
    price: 680,
    compatibleMounts: ['defence', 'universal'],
    capabilities: ['armour', 'heavy_defence'],
    size: 'heavy',
    colorAccent: '#e69d1e',
    tuningSpecs: [
      t('panel_capacity', 'Plate Density', 0, 100, 1, 65, 'Adds thicker ceramic core tiles.', '%', 'Raises mass slightly.')
    ]
  },
  {
    id: 'aegis_energy_matrix',
    index: 97,
    name: 'Aegis Energy Matrix',
    category: 'defence',
    typeLabel: 'Tri-Node Hex Shield Generator',
    rarity: 'epic',
    description: 'Three synchronized hexagonal emitters projecting a reinforced energy barrier with steady regeneration.',
    pros: ['Huge shield capacity', 'Active dome shield ability', 'Crisp energy protection'],
    cons: ['High energy drain'],
    weight: 18,
    durability: 110,
    energyCost: 18,
    heatGeneration: 7,
    shieldStrength: 245,
    regenRate: 9,
    price: 1090,
    compatibleMounts: ['defence', 'universal'],
    capabilities: ['shield', 'energy_defence'],
    size: 'medium',
    colorAccent: '#38e8ff',
    abilityDef: {
      id: 'ab_aegis_matrix', sourceComponentId: 'aegis_energy_matrix', name: 'Aegis Matrix',
      description: 'Deploys a reinforced hexagonal energy barrier absorbing heavy incoming damage.',
      kind: 'shield_dome', cooldown: 8.5, energyCost: 20, heatCost: 7, duration: 4.2, color: '#38e8ff'
    },
    tuningSpecs: [
      t('shield_strength', 'Emitter Harmonic', 0, 100, 1, 66, 'Scales shield pool thickness.', '%', 'Higher heat output.')
    ]
  },
  {
    id: 'bastion_arc_bulwark',
    index: 98,
    name: 'Bastion Arc Bulwark',
    category: 'defence',
    typeLabel: 'Curved Directional Riot Shield',
    rarity: 'rare',
    description: 'Wide curved alloy shield frame lined with glowing blue plasma panes for holding choke points.',
    pros: ['High front damage resistance', 'Includes Front Bulwark ability', 'Durable frame'],
    cons: ['Wide front silhouette'],
    weight: 22,
    durability: 175,
    energyCost: 11,
    heatGeneration: 4,
    armorBonus: 120,
    shieldStrength: 150,
    damageReduction: 0.08,
    price: 760,
    compatibleMounts: ['defence', 'universal'],
    capabilities: ['shield', 'directional_shield'],
    size: 'heavy',
    colorAccent: '#4cc8ff',
    abilityDef: {
      id: 'ab_arc_bulwark', sourceComponentId: 'bastion_arc_bulwark', name: 'Arc Bulwark',
      description: 'Raises a curved frontal energy wall deflecting incoming fire.',
      kind: 'directional_shield', cooldown: 7.0, energyCost: 15, heatCost: 5, duration: 4.5, color: '#4cc8ff'
    },
    tuningSpecs: [
      t('shield_strength', 'Barrier Thickness', 0, 100, 1, 62, 'Reinforces plasma pane density.', '%')
    ]
  },
  {
    id: 'prism_deflection_barrier',
    index: 99,
    name: 'Prism Deflection Field',
    category: 'defence',
    typeLabel: 'Refractive Barrier Projector',
    rarity: 'legendary',
    description: 'Multi-prism optical shield array designed to bend high-energy beams and phase incoming volleys.',
    pros: ['Grants Phase Deflect ability', 'Balanced armor & shield pool', 'Fast recharge'],
    cons: ['Premium energy & credit cost'],
    weight: 16,
    durability: 130,
    energyCost: 19,
    heatGeneration: 8,
    shieldStrength: 190,
    damageReduction: 0.11,
    price: 1460,
    compatibleMounts: ['defence', 'universal'],
    capabilities: ['shield', 'phase'],
    size: 'medium',
    colorAccent: '#a87dff',
    abilityDef: {
      id: 'ab_prism_deflect', sourceComponentId: 'prism_deflection_barrier', name: 'Prism Deflect',
      description: 'Refracts incoming energy and projectiles to reduce damage by 60% briefly.',
      kind: 'phase_veil', cooldown: 11.0, energyCost: 24, heatCost: 8, duration: 2.8, color: '#a87dff'
    },
    tuningSpecs: [
      t('energy_allocation', 'Prism Refraction', 0, 100, 1, 64, 'Optimizes refractive field absorption.', '%')
    ]
  },
  {
    id: 'nanite_mender_core',
    index: 100,
    name: 'Nanite Mender Core',
    category: 'defence',
    typeLabel: 'Active Hull Recovery Module',
    rarity: 'epic',
    description: 'Twin pressurized canisters housing self-bonding repair nanites that mend micro-fractures during skirmishes.',
    pros: ['Active hull repair surge', 'Steady passive repair rating', '+15% repair efficiency'],
    cons: ['Lower raw armor than ERA plates'],
    weight: 16,
    durability: 145,
    energyCost: 10,
    heatGeneration: 4,
    armorBonus: 95,
    repairAmount: 42,
    price: 1020,
    compatibleMounts: ['defence', 'universal'],
    capabilities: ['repair', 'self_sustain'],
    size: 'medium',
    colorAccent: '#48e89e',
    statModifiers: { repairMult: 0.15 },
    abilityDef: {
      id: 'ab_nanite_mend', sourceComponentId: 'nanite_mender_core', name: 'Nanite Surge',
      description: 'Releases repair nanites to patch armor plating and purge slowdown effects.',
      kind: 'repair_drone', cooldown: 11.5, energyCost: 20, heatCost: 5, duration: 3.8, color: '#48e89e'
    },
    tuningSpecs: [
      t('panel_capacity', 'Nanite Flow', 0, 100, 1, 60, 'Balances canister release pressure.', '%')
    ]
  },

  // =========================================================================
  // CATEGORY 5: SENSORS & TARGETING (+5 -> 13 total)
  // =========================================================================
  {
    id: 'horizon_sweep_radar',
    index: 101,
    name: 'Horizon Sweep Radar',
    category: 'sensor',
    typeLabel: 'Twin-Dish Long-Range Radar',
    rarity: 'rare',
    description: 'Elevated twin rotating dish mast delivering expansive minimap tracking and early hazard telemetry.',
    pros: ['Wide 78m detection range', 'Active Radar Sweep ability', 'Reduces long-range spread'],
    cons: ['Tall visual profile'],
    weight: 9,
    durability: 85,
    energyCost: 7,
    heatGeneration: 2,
    detectionRange: 78,
    fov: 360,
    hazardDetect: 0.9,
    price: 640,
    compatibleMounts: ['sensor', 'universal'],
    capabilities: ['radar', 'long_range'],
    size: 'light',
    colorAccent: '#38bdf8',
    statModifiers: { spreadMult: -0.05 },
    abilityDef: {
      id: 'ab_horizon_sweep', sourceComponentId: 'horizon_sweep_radar', name: 'Horizon Sweep',
      description: 'Long-range radar pulse exposing all rivals across the arena.',
      kind: 'radar_scan', cooldown: 7.5, energyCost: 11, heatCost: 2, duration: 5.0, color: '#38bdf8'
    },
    tuningSpecs: [
      t('field_of_view', 'Sweep RPM', 0, 100, 1, 65, 'Balances scan speed vs clarity.', '%')
    ]
  },
  {
    id: 'pyro_thermal_array',
    index: 102,
    name: 'Pyro Thermal Array',
    category: 'sensor',
    typeLabel: 'Triple-Lens IR Gimbal Pod',
    rarity: 'uncommon',
    description: 'Three stabilized infrared optics spotting reactor signatures through steam, smoke, and cloaks.',
    pros: ['High stealth detection', 'Includes Thermal Flare scan', 'Lightweight housing'],
    cons: ['Slightly shorter range than radar dishes'],
    weight: 7,
    durability: 70,
    energyCost: 6,
    heatGeneration: 1,
    detectionRange: 64,
    stealthDetect: 0.92,
    price: 480,
    compatibleMounts: ['sensor', 'universal'],
    capabilities: ['radar', 'thermal'],
    size: 'light',
    colorAccent: '#ff7b3b',
    abilityDef: {
      id: 'ab_pyro_scan', sourceComponentId: 'pyro_thermal_array', name: 'IR Lock',
      description: 'Illuminates thermal exhaust signatures including cloaked mechs.',
      kind: 'radar_scan', cooldown: 8.0, energyCost: 10, heatCost: 2, duration: 4.8, color: '#ff7b3b'
    },
    tuningSpecs: [
      t('field_of_view', 'IR Sensitivity', 0, 100, 1, 64, 'Improves heat signature contrast.', '%')
    ]
  },
  {
    id: 'hawkeye_target_optic',
    index: 103,
    name: 'Hawkeye Target Optic',
    category: 'sensor',
    typeLabel: 'High-Resolution Telemetry Turret',
    rarity: 'epic',
    description: 'Precision zoom monocular optic with active laser rangefinding that tightens projectile grouping.',
    pros: ['-14% weapon spread', '+0.16 reticle aim assist', 'Extended detection range'],
    cons: ['Higher power requirement'],
    weight: 8,
    durability: 78,
    energyCost: 9,
    heatGeneration: 3,
    detectionRange: 74,
    leadAccuracy: 0.94,
    price: 980,
    compatibleMounts: ['sensor', 'universal'],
    capabilities: ['radar', 'targeting'],
    size: 'light',
    colorAccent: '#f5c842',
    statModifiers: { spreadMult: -0.14, aimAssist: 0.16 },
    tuningSpecs: [
      t('field_of_view', 'Focal Calibration', 0, 100, 1, 68, 'Tunes tight grouping at distance.', '%')
    ]
  },
  {
    id: 'omni_dome_array',
    index: 104,
    name: 'Omni Dome Array',
    category: 'sensor',
    typeLabel: 'Multi-Directional Faceted Sensor',
    rarity: 'rare',
    description: 'Low-profile four-quadrant sensor globe providing uninterrupted 360-degree situational awareness.',
    pros: ['Compact armored globe', 'Instant 360° pulse scan', 'Boosts turn tracking'],
    cons: ['Lower lead accuracy bonus than turrets'],
    weight: 6,
    durability: 95,
    energyCost: 6,
    heatGeneration: 2,
    detectionRange: 66,
    fov: 360,
    price: 690,
    compatibleMounts: ['sensor', 'universal'],
    capabilities: ['radar', 'panoramic'],
    size: 'light',
    colorAccent: '#38e8d2',
    statModifiers: { radarRangeAdd: 10 },
    abilityDef: {
      id: 'ab_omni_ping', sourceComponentId: 'omni_dome_array', name: 'Omni Ping',
      description: '360-degree multi-band sweep tracking flanking rivals.',
      kind: 'radar_scan', cooldown: 6.8, energyCost: 9, heatCost: 2, duration: 4.0, color: '#38e8d2'
    },
    tuningSpecs: [
      t('field_of_view', 'Band Width', 0, 100, 1, 60, 'Balances range vs refresh speed.', '%')
    ]
  },
  {
    id: 'vector_lock_tracker',
    index: 105,
    name: 'Vector Lock Tracker',
    category: 'sensor',
    typeLabel: 'Gyroscopic Ballistic Array',
    rarity: 'legendary',
    description: 'Dual gimballed ring tracker continuously computing target motion vectors for maximum shot precision.',
    pros: ['Huge 88m tracking range', '-16% spread & -12% recoil', 'Includes Lock Relay ping'],
    cons: ['High credit cost'],
    weight: 10,
    durability: 90,
    energyCost: 11,
    heatGeneration: 4,
    detectionRange: 88,
    leadAccuracy: 0.98,
    stealthDetect: 0.85,
    price: 1380,
    compatibleMounts: ['sensor', 'universal'],
    capabilities: ['radar', 'targeting', 'long_range'],
    size: 'light',
    colorAccent: '#58b8ff',
    statModifiers: { spreadMult: -0.16, recoilMult: -0.12, aimAssist: 0.14 },
    abilityDef: {
      id: 'ab_vector_lock', sourceComponentId: 'vector_lock_tracker', name: 'Vector Ping',
      description: 'Precision telemetry sweep tagging targets across the arena.',
      kind: 'sensor_relay', cooldown: 9.0, energyCost: 12, heatCost: 3, duration: 5.8, color: '#58b8ff'
    },
    tuningSpecs: [
      t('field_of_view', 'Predictive Lead', 0, 100, 1, 70, 'Weights velocity prediction smoothing.', '%')
    ]
  },

  // =========================================================================
  // CATEGORY 6: SUPPORT & UTILITY (+5 -> 13 total)
  // =========================================================================
  {
    id: 'cryo_radiator_bank',
    index: 106,
    name: 'Cryo Radiator Bank',
    category: 'utility',
    typeLabel: 'Liquid-Nitrogen Cooling Tower',
    rarity: 'rare',
    description: 'High-surface-area finned radiator tower cycling chilled coolant to eliminate overheating spikes.',
    pros: ['Massive +38 cooling capacity', 'Low energy draw', 'Crisp industrial profile'],
    cons: ['Adds rear bulk and weight'],
    weight: 16,
    durability: 115,
    energyCost: 5,
    heatGeneration: 0,
    coolingCapacity: 38,
    price: 680,
    compatibleMounts: ['utility', 'universal'],
    capabilities: ['cooling', 'support'],
    size: 'medium',
    colorAccent: '#5ee8ff',
    tuningSpecs: [
      t('cooling_capacity', 'Pump Flow', 0, 100, 1, 68, 'Increases heat dissipation ceiling.', '%')
    ]
  },
  {
    id: 'flux_power_bus',
    index: 107,
    name: 'Flux Power Bus',
    category: 'utility',
    typeLabel: 'Copper-Coil Energy Regulator',
    rarity: 'epic',
    description: 'Heavy copper busbar bank storing +52 MW reserve energy while smoothing recharge spikes.',
    pros: ['+52 MW energy reserve', '+18% energy regeneration', '-8% weapon energy cost'],
    cons: ['Moderate heat emission'],
    weight: 15,
    durability: 110,
    energyCost: 0,
    energyOutput: 52,
    heatGeneration: 5,
    price: 1040,
    compatibleMounts: ['utility', 'universal'],
    capabilities: ['power', 'energy_regen'],
    size: 'medium',
    colorAccent: '#f5b832',
    statModifiers: { energyRegenMult: 0.18, energyCostMult: -0.08 },
    tuningSpecs: [
      t('energy_output', 'Bus Voltage', 0, 100, 1, 65, 'Trades thermal safety for higher output.', '%')
    ]
  },
  {
    id: 'medkit_drone_bay',
    index: 108,
    name: 'Medkit Drone Bay',
    category: 'utility',
    typeLabel: 'Twin Micro-Repair Drone Hangar',
    rarity: 'rare',
    description: 'Armored utility bay deploying synchronized repair drones to restore hull plating mid-battle.',
    pros: ['Strong repair burst ability', '+18% repair efficiency', 'Clears debuffs on cast'],
    cons: ['Moderate weight'],
    weight: 14,
    durability: 120,
    energyCost: 8,
    heatGeneration: 3,
    repairAmount: 36,
    price: 760,
    compatibleMounts: ['utility', 'universal'],
    capabilities: ['repair', 'drone'],
    size: 'medium',
    colorAccent: '#42e098',
    statModifiers: { repairMult: 0.18 },
    abilityDef: {
      id: 'ab_medkit_drone', sourceComponentId: 'medkit_drone_bay', name: 'Drone Repair',
      description: 'Launches twin repair drones restoring substantial hull integrity.',
      kind: 'repair_drone', cooldown: 11.0, energyCost: 20, heatCost: 5, duration: 4.0, color: '#42e098'
    },
    tuningSpecs: [
      t('cooling_capacity', 'Welder Rate', 0, 100, 1, 60, 'Tunes drone patch speed.', '%')
    ]
  },
  {
    id: 'mirage_decoy_pod',
    index: 109,
    name: 'Mirage Decoy Pod',
    category: 'utility',
    typeLabel: 'Holographic Projection Turret',
    rarity: 'uncommon',
    description: 'Compact twin-emitter projector throwing a convincing glowing mech silhouette to disrupt aim.',
    pros: ['Lightweight tactical utility', 'Long decoy duration', 'Low energy drain'],
    cons: ['No passive armor or power boost'],
    weight: 9,
    durability: 80,
    energyCost: 6,
    heatGeneration: 2,
    price: 510,
    compatibleMounts: ['utility', 'universal'],
    capabilities: ['decoy', 'tactical'],
    size: 'light',
    colorAccent: '#ffaa38',
    abilityDef: {
      id: 'ab_mirage_decoy', sourceComponentId: 'mirage_decoy_pod', name: 'Mirage Decoy',
      description: 'Projects a holographic decoy beacon behind your mech.',
      kind: 'decoy_beacon', cooldown: 10.0, energyCost: 14, heatCost: 3, duration: 7.0, color: '#ffaa38'
    },
    tuningSpecs: [
      t('cooling_capacity', 'Emitter Persist', 0, 100, 1, 62, 'Stabilizes holographic clarity.', '%')
    ]
  },
  {
    id: 'titan_aux_generator',
    index: 110,
    name: 'Titan Aux Generator',
    category: 'utility',
    typeLabel: 'Industrial Rotary Backup Turbine',
    rarity: 'legendary',
    description: 'High-output industrial turbine pack adding +70 MW capacity and steady cooling airflow.',
    pros: ['Huge +70 MW energy output', '+14 cooling airflow', 'Strong durability'],
    cons: ['Heavy mass', 'High credit cost'],
    weight: 22,
    durability: 145,
    energyCost: 0,
    energyOutput: 70,
    coolingCapacity: 14,
    heatGeneration: 7,
    price: 1490,
    compatibleMounts: ['utility', 'universal'],
    capabilities: ['power', 'cooling'],
    size: 'heavy',
    colorAccent: '#ffd147',
    statModifiers: { energyRegenMult: 0.14 },
    tuningSpecs: [
      t('energy_output', 'Turbine Throttle', 0, 100, 1, 68, 'Balances output vs heat load.', '%')
    ]
  },

  // =========================================================================
  // CATEGORY 7: SPECIAL ABILITIES (+5 -> 13 total)
  // =========================================================================
  {
    id: 'vector_surge_jets',
    index: 111,
    name: 'Vector Surge Jets',
    category: 'special',
    typeLabel: 'High-Impulse Dash Thruster Pack',
    rarity: 'rare',
    description: 'Twin steerable afterburner nozzles granting rapid evade lunges with dramatic exhaust shockwaves.',
    pros: ['Short 3.8s evade cooldown', 'Crisp horizontal thrust burst', 'Light chassis load'],
    cons: ['Modest heat spike per dash'],
    weight: 9,
    durability: 85,
    energyCost: 4,
    heatGeneration: 3,
    specialCooldown: 3.8,
    specialDuration: 0.5,
    price: 690,
    compatibleMounts: ['special', 'universal'],
    capabilities: ['special', 'dash'],
    size: 'light',
    colorAccent: '#ff962e',
    abilityDef: {
      id: 'ab_vector_surge', sourceComponentId: 'vector_surge_jets', name: 'Vector Surge',
      description: 'Explosive lateral jet impulse for dodging incoming barrages.',
      kind: 'dash_burst', cooldown: 3.8, energyCost: 13, heatCost: 7, duration: 0.5, color: '#ff962e'
    },
    tuningSpecs: [
      t('output_level', 'Impulse Yield', 0, 100, 1, 65, 'Tunes surge burst response.', '%')
    ]
  },
  {
    id: 'aegis_field_projector',
    index: 112,
    name: 'Aegis Field Projector',
    category: 'special',
    typeLabel: 'Protective Brace Ring Emitter',
    rarity: 'rare',
    description: 'Hexagonal deck-brace emitter generating a golden stability ring cutting knockback and incoming damage.',
    pros: ['Reduces incoming damage & pushback', 'Low energy activation', 'Great on Skyrail Citadel'],
    cons: ['Stationary combat style rewarded'],
    weight: 11,
    durability: 105,
    energyCost: 5,
    heatGeneration: 2,
    specialCooldown: 8.8,
    specialDuration: 5.0,
    price: 740,
    compatibleMounts: ['special', 'universal'],
    capabilities: ['special', 'shield'],
    size: 'medium',
    colorAccent: '#f5c842',
    abilityDef: {
      id: 'ab_aegis_brace', sourceComponentId: 'aegis_field_projector', name: 'Aegis Field',
      description: 'Projects a golden stability barrier damping incoming hits.',
      kind: 'stabilizer_field', cooldown: 8.8, energyCost: 14, heatCost: 4, duration: 5.0, color: '#f5c842'
    },
    tuningSpecs: [
      t('output_level', 'Ring Cohesion', 0, 100, 1, 60, 'Balances field strength vs recharge.', '%')
    ]
  },
  {
    id: 'phase_shift_drive',
    index: 113,
    name: 'Phase Shift Drive',
    category: 'special',
    typeLabel: 'Spatial Blink Translocator',
    rarity: 'epic',
    description: 'Rotating ringed warp core displacing your mech cleanly across short gaps toward movement input.',
    pros: ['Longer 13m teleport hop', 'Clears enemy sightlines instantly', 'Fast getaway tool'],
    cons: ['High energy cost', 'Moderate heat generation'],
    weight: 10,
    durability: 78,
    energyCost: 7,
    heatGeneration: 4,
    specialCooldown: 6.8,
    specialDuration: 0.25,
    price: 1120,
    compatibleMounts: ['special', 'universal'],
    capabilities: ['special', 'blink'],
    size: 'light',
    colorAccent: '#5ef0ff',
    abilityDef: {
      id: 'ab_phase_shift_drv', sourceComponentId: 'phase_shift_drive', name: 'Phase Warp',
      description: 'Teleports your mech 13m along your movement direction.',
      kind: 'blink_step', cooldown: 6.8, energyCost: 22, heatCost: 9, duration: 0.25, range: 13, color: '#5ef0ff'
    },
    tuningSpecs: [
      t('output_level', 'Jump Calibration', 0, 100, 1, 66, 'Stabilizes exit warp ring.', '%')
    ]
  },
  {
    id: 'emp_arc_disruptor',
    index: 114,
    name: 'EMP Arc Disruptor',
    category: 'special',
    typeLabel: 'Tesla Electromagnetic Spire',
    rarity: 'epic',
    description: 'Copper-wound Tesla coil spire discharging wide cyan EMP rings across surrounding combat space.',
    pros: ['Wide disruption shockwave', 'Stunning electrical visual burst', 'Solid hull'],
    cons: ['Noticeable heat spike'],
    weight: 12,
    durability: 100,
    energyCost: 6,
    heatGeneration: 5,
    specialCooldown: 8.6,
    specialDuration: 2.8,
    price: 1040,
    compatibleMounts: ['special', 'universal'],
    capabilities: ['special', 'emp'],
    size: 'medium',
    colorAccent: '#38d8ff',
    abilityDef: {
      id: 'ab_emp_arc', sourceComponentId: 'emp_arc_disruptor', name: 'EMP Nova',
      description: 'Detonates a wide electromagnetic shockwave shredding shields.',
      kind: 'disruption_pulse', cooldown: 8.6, energyCost: 20, heatCost: 10, duration: 2.8, range: 16, color: '#38d8ff'
    },
    tuningSpecs: [
      t('output_level', 'Coil Voltage', 0, 100, 1, 65, 'Tunes pulse charge intensity.', '%')
    ]
  },
  {
    id: 'apex_overdrive_core',
    index: 115,
    name: 'Apex Overdrive Core',
    category: 'special',
    typeLabel: 'Super-Capacitor Surge Cell',
    rarity: 'legendary',
    description: 'Crimson-amber reactor boost core supercharging movement speed, weapon cadence, and energy recharge.',
    pros: ['5.2s full reactor overdrive', 'Strong fire-rate & speed spike', 'Compact flagship cell'],
    cons: ['High heat buildup', 'Longer cooldown'],
    weight: 13,
    durability: 95,
    energyCost: 5,
    heatGeneration: 6,
    specialCooldown: 11.2,
    specialDuration: 5.2,
    price: 1580,
    compatibleMounts: ['special', 'universal'],
    capabilities: ['special', 'overdrive'],
    size: 'medium',
    colorAccent: '#ff5c38',
    abilityDef: {
      id: 'ab_apex_overdrive', sourceComponentId: 'apex_overdrive_core', name: 'Apex Surge',
      description: 'Overclocks drive speed, energy regen, and weapon cooldowns for 5.2s.',
      kind: 'overdrive', cooldown: 11.2, energyCost: 11, heatCost: 16, duration: 5.2, color: '#ff5c38'
    },
    tuningSpecs: [
      t('output_level', 'Overclock Gain', 0, 100, 1, 70, 'Maximizes output window.', '%', 'Significant heat spike.')
    ]
  },

  // =========================================================================
  // CATEGORY 8: PILOT ENHANCEMENTS (+5 -> 15 total)
  // =========================================================================
  {
    id: 'gyro_stabilizer_chip',
    index: 116,
    name: 'Gyro Stabilizer Unit',
    category: 'enhancement',
    typeLabel: 'Dual-Axis Stability Module',
    rarity: 'rare',
    description: 'Compact spinning-ring gimbal unit dampening weapon recoil and boosting aerial & turn responsiveness.',
    pros: ['+12% turn & air handling', '+12 stability rating', '-10% weapon recoil'],
    cons: ['Minor energy drain'],
    weight: 4,
    durability: 55,
    energyCost: 4,
    heatGeneration: 2,
    price: 620,
    compatibleMounts: ['enhancement', 'universal'],
    capabilities: ['enhancement', 'stability_boost'],
    size: 'light',
    colorAccent: '#48e8ff',
    statModifiers: { turnMult: 0.12, airHandlingMult: 0.12, stabilityAdd: 12, recoilMult: -0.1 },
    tuningSpecs: [
      t('gain', 'Gyro Trim', 0, 100, 1, 62, 'Balances handling crispness vs damping.', '%')
    ]
  },
  {
    id: 'reactor_governor_unit',
    index: 117,
    name: 'Reactor Governor Unit',
    category: 'enhancement',
    typeLabel: 'Power Distribution Regulator',
    rarity: 'epic',
    description: 'Solid-state copper bus controller reducing system energy drain and boosting capacitor regeneration.',
    pros: ['+22% energy regen rate', '-12% weapon energy cost', '+20 MW headroom'],
    cons: ['Slightly warmer baseline idle'],
    weight: 5,
    durability: 60,
    energyCost: 0,
    energyOutput: 20,
    heatGeneration: 3,
    price: 940,
    compatibleMounts: ['enhancement', 'universal'],
    capabilities: ['enhancement', 'energy_boost'],
    size: 'light',
    colorAccent: '#f5b832',
    statModifiers: { energyRegenMult: 0.22, energyCostMult: -0.12 },
    tuningSpecs: [
      t('gain', 'Governor Bias', 0, 100, 1, 60, 'Shifts reserve vs recharge rate.', '%')
    ]
  },
  {
    id: 'armor_balancer_unit',
    index: 118,
    name: 'Armor Balancer Unit',
    category: 'enhancement',
    typeLabel: 'Load-Bearing Defence Controller',
    rarity: 'rare',
    description: 'Active load strut equalizer reinforcing armor segments and distributing blast impact across the chassis.',
    pros: ['+12% armor durability', '+6% damage resistance', '+8 stability'],
    cons: ['Minor -4% top speed'],
    weight: 6,
    durability: 80,
    energyCost: 3,
    heatGeneration: 1,
    price: 690,
    compatibleMounts: ['enhancement', 'universal'],
    capabilities: ['enhancement', 'defence_boost'],
    size: 'light',
    colorAccent: '#58d68d',
    statModifiers: { armorMult: 0.12, damageResistAdd: 0.06, stabilityAdd: 8, speedMult: -0.04 },
    tuningSpecs: [
      t('gain', 'Load Equalization', 0, 100, 1, 65, 'Prioritizes structural bracing.', '%')
    ]
  },
  {
    id: 'thermal_shunt_unit',
    index: 119,
    name: 'Thermal Shunt Unit',
    category: 'enhancement',
    typeLabel: 'Copper Heat-Pipe Regulator',
    rarity: 'uncommon',
    description: 'Precision copper manifold channeling weapon heat directly out through chassis radiator ducts.',
    pros: ['+16 cooling efficiency', '-12% weapon heat buildup', 'Ultra-light fit'],
    cons: ['Minimal armor contribution'],
    weight: 4,
    durability: 45,
    energyCost: 2,
    heatGeneration: 0,
    coolingCapacity: 16,
    price: 490,
    compatibleMounts: ['enhancement', 'universal'],
    capabilities: ['enhancement', 'cooling_boost'],
    size: 'light',
    colorAccent: '#ff8a38',
    statModifiers: { heatGenMult: -0.12 },
    tuningSpecs: [
      t('gain', 'Shunt Flow', 0, 100, 1, 65, 'Maximizes peak heat rejection.', '%')
    ]
  },
  {
    id: 'optic_sync_unit',
    index: 120,
    name: 'Optic Sync Unit',
    category: 'enhancement',
    typeLabel: 'Sensor Fusion Co-Processor',
    rarity: 'legendary',
    description: 'High-speed optical waveguide module fusing radar range, reticle stability, and faster ability lock cycles.',
    pros: ['+24m radar range', '-14% spread & +0.12 aim assist', '-8% ability cooldown'],
    cons: ['Higher energy cost', 'Flagship price'],
    weight: 4,
    durability: 52,
    energyCost: 6,
    heatGeneration: 3,
    price: 1290,
    compatibleMounts: ['enhancement', 'universal'],
    capabilities: ['enhancement', 'sensor_boost', 'accuracy_boost'],
    size: 'light',
    colorAccent: '#a87dff',
    statModifiers: { radarRangeAdd: 24, spreadMult: -0.14, aimAssist: 0.12, abilityCooldownMult: -0.08 },
    tuningSpecs: [
      t('gain', 'Fusion Sync', 0, 100, 1, 66, 'Tunes multi-sensor alignment speed.', '%')
    ]
  },
  // Dedicated back-mounted Jetpack movement module for vertical traversal
  {
    id: 'skyburner_jetpack',
    index: 121,
    name: 'Skyburner Jump Jetpack',
    category: 'movement',
    typeLabel: 'Back-Mounted Vertical Jetpack',
    rarity: 'uncommon',
    description: 'Twin-nozzle armored humanoid thruster backpack paired with shock-braced sprint legs for controlled jumps, air bursts, and vertical arena traversal.',
    pros: ['Controlled vertical jet lift', 'Strong burst speed on jumps', 'Maintains agile humanoid leg profile'],
    cons: ['Moderate fuel/energy draw when hovering', 'Slightly lighter leg armor'],
    weight: 21,
    durability: 175,
    energyCost: 13,
    heatGeneration: 6,
    speed: 27.8,
    acceleration: 42.5,
    turning: 5.6,
    stability: 70,
    jumpPower: 14.5,
    flightLift: 74,
    flightCeiling: 26,
    terrainBonus: 'air',
    price: 420,
    starter: true,
    compatibleMounts: ['movement'],
    capabilities: ['legged', 'flight', 'hover'],
    size: 'medium',
    colorAccent: '#ff962e',
    tuningSpecs: [
      t('thrust_output', 'Nozzle Lift', 0, 100, 1, 65, 'Boosts vertical climb velocity.', '%', 'Consumes energy faster.'),
      t('turning_response', 'Thruster Vectoring', 0, 100, 1, 60, 'Sharpens mid-air directional steering.', '%')
    ]
  },
  // Dedicated Heavy Arcing Bomb Launcher (#122) — authored in Blender mechforge_parts.glb
  {
    id: 'graviton_bomb_projector',
    index: 122,
    name: 'Graviton Bomb Projector',
    category: 'weapon',
    typeLabel: 'Parabolic Gravity Mortar Cannon',
    rarity: 'epic',
    description: 'Armored wide-bore containment mortar lobbing heavy graviton plasma bombs on a parabolic arc that detonate in a massive area-of-effect shockwave.',
    pros: ['Huge 6.5m blast radius', 'Arcs cleanly over low cover', 'Heavy explosive knockback'],
    cons: ['Slow arcing shell requires lead', 'High heat & reload cycle'],
    weight: 30,
    durability: 195,
    energyCost: 20,
    heatGeneration: 14,
    damage: 98,
    range: 42,
    cooldown: 2.6,
    projectileSpeed: 28,
    aoeRadius: 6.5,
    spread: 0.025,
    weaponKind: 'bomb',
    price: 980,
    compatibleMounts: ['weapon', 'universal'],
    capabilities: ['ranged', 'explosive', 'aoe', 'arc_bomb'],
    size: 'heavy',
    colorAccent: '#a87dff',
    tuningSpecs: [
      t('projectile_strength', 'Core Yield', 0, 100, 1, 65, 'Increases blast detonation damage.', '%', 'Raises energy draw.'),
      t('firing_frequency', 'Chamber Feed', 0, 100, 1, 50, 'Reduces cycle time between bombs.', '%')
    ]
  }
];
