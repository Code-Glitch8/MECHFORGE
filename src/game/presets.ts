import { createInstalledPart, ensureAbilitySlots } from './stats';
import type { BlueprintEntry, RobotDesign } from './types';

function makeRobot(opts: {
  id: string;
  name: string;
  description?: string;
  author?: string;
  colors: [string, string, string];
  chassis: string;
  movement: string;
  primary: string;
  secondary?: string;
  defence: string;
  sensor: string;
  utility: string;
  special: string;
  enhancement: string;
}): RobotDesign {
  const parts = [
    createInstalledPart(opts.chassis, 'chassis', 'core'),
    createInstalledPart(opts.movement, 'movement', 'movement'),
    createInstalledPart(opts.primary, 'primary', 'primary')
  ];
  if (opts.secondary) parts.push(createInstalledPart(opts.secondary, 'secondary', 'secondary'));
  parts.push(
    createInstalledPart(opts.defence, 'defence', 'defence'),
    createInstalledPart(opts.sensor, 'sensor', 'sensor'),
    createInstalledPart(opts.utility, 'utility', 'utility'),
    createInstalledPart(opts.special, 'special', 'special'),
    createInstalledPart(opts.enhancement, 'enhancement', 'enhancement')
  );
  const design: RobotDesign = {
    id: opts.id,
    name: opts.name,
    description: opts.description,
    author: opts.author,
    primaryColor: opts.colors[0],
    secondaryColor: opts.colors[1],
    accentColor: opts.colors[2],
    chassisId: opts.chassis,
    parts,
    abilitySlots: { slot1: null, slot2: null, slot3: null, slot4: null },
    createdAt: Date.now() - 86400000 * 3,
    updatedAt: Date.now(),
    wins: 0,
    losses: 0
  };
  design.abilitySlots = ensureAbilitySlots(design);
  return design;
}

export const STARTER_ROBOTS: RobotDesign[] = [
  makeRobot({
    id: 'starter_vanguard',
    name: 'VANGUARD MK-IV',
    description: 'Balanced bipedal striker combining Pulse Blaster fire with Guided Energy Rockets and Dome Barrier.',
    author: 'Pilot',
    colors: ['#2b394a', '#536a82', '#e69d1e'],
    chassis: 'balanced_frame',
    movement: 'bipedal_legs',
    primary: 'pulse_blaster',
    secondary: 'guided_rocket_pod',
    defence: 'energy_dome_shield',
    sensor: 'radar_dome',
    utility: 'micro_generator',
    special: 'overdrive',
    enhancement: 'aim_assist_module'
  }),
  makeRobot({
    id: 'starter_scout',
    name: 'STRIDER RECON',
    description: 'Fast wheeled scout tuned for hit-and-run flanking, dash evasion, and thermal tracking.',
    author: 'Pilot',
    colors: ['#233642', '#4a7086', '#4fc3f7'],
    chassis: 'scout_frame',
    movement: 'racing_wheels',
    primary: 'arc_repeater',
    secondary: 'pulse_blaster',
    defence: 'light_alloy_plating',
    sensor: 'thermal_scanner',
    utility: 'coolant_loop',
    special: 'dash_burst',
    enhancement: 'speed_module'
  }),
  makeRobot({
    id: 'starter_bulwark',
    name: 'BASTION HEAVY',
    description: 'Armored tracked tank built to hold ground under heavy fire with Burst Cannon bursts.',
    author: 'Pilot',
    colors: ['#3b3830', '#635c4b', '#d98a2b'],
    chassis: 'bulwark_frame',
    movement: 'tank_treads',
    primary: 'burst_capacitor_cannon',
    secondary: 'impact_ram',
    defence: 'composite_armour',
    sensor: 'radar_dome',
    utility: 'repair_drone',
    special: 'overdrive',
    enhancement: 'defense_module'
  })
];

export const BUILTIN_BLUEPRINTS: BlueprintEntry[] = [
  {
    id: 'bp_vanguard_std',
    name: 'VANGUARD MK-IV',
    author: 'MECHFORGE Lab',
    description: 'Versatile mid-range starter chassis with solid durability, rockets, and Overdrive burst.',
    tags: ['Balanced', 'Starter', '1v1'],
    design: STARTER_ROBOTS[0],
    createdAt: Date.now() - 86400000 * 14,
    isBuiltIn: true
  },
  {
    id: 'bp_skyhawk_aerial',
    name: 'SKYHAWK VALKYRIE',
    author: 'MECHFORGE Lab',
    description: 'Winged aerial interceptor pairing Beam Projector precision with Blink Step mobility.',
    tags: ['Aerial', 'High-Skill', 'FFA'],
    isBuiltIn: true,
    createdAt: Date.now() - 86400000 * 10,
    design: makeRobot({
      id: 'tpl_skyhawk',
      name: 'SKYHAWK VALKYRIE',
      colors: ['#233447', '#5a80a3', '#38bdf8'],
      chassis: 'aero_frame',
      movement: 'mechanical_wings',
      primary: 'beam_projector',
      secondary: 'guided_rocket_pod',
      defence: 'phase_veil',
      sensor: 'predictive_tracker',
      utility: 'micro_generator',
      special: 'blink_step',
      enhancement: 'cooling_module'
    })
  },
  {
    id: 'bp_ironclad_tank',
    name: 'IRONCLAD TREAD-09',
    author: 'MECHFORGE Lab',
    description: 'Heavy tracked siege platform built around Seismic Hammer knockback and Tether Harpoon pulls.',
    tags: ['Heavy Tank', 'Melee', 'Control'],
    isBuiltIn: true,
    createdAt: Date.now() - 86400000 * 8,
    design: makeRobot({
      id: 'tpl_ironclad',
      name: 'IRONCLAD TREAD-09',
      colors: ['#3b3830', '#635c4b', '#d98a2b'],
      chassis: 'siege_frame',
      movement: 'tank_treads',
      primary: 'seismic_hammer',
      secondary: 'tether_harpoon',
      defence: 'directional_shield',
      sensor: 'hazard_scanner',
      utility: 'coolant_loop',
      special: 'emergency_repair_burst',
      enhancement: 'defense_module'
    })
  },
  {
    id: 'bp_wraith_hover',
    name: 'WRAITH HOVER-S',
    author: 'MECHFORGE Lab',
    description: 'Slippery hover skirmisher using Ricochet Discs, Cryo Mist slow clouds, and Stealth Veil.',
    tags: ['Hovercraft', 'Stealth', 'Hydro'],
    isBuiltIn: true,
    createdAt: Date.now() - 86400000 * 6,
    design: makeRobot({
      id: 'tpl_wraith',
      name: 'WRAITH HOVER-S',
      colors: ['#1e303b', '#416c80', '#7be0ff'],
      chassis: 'scout_frame',
      movement: 'hover_skirt',
      primary: 'ricochet_disc_launcher',
      secondary: 'cryo_mist_projector',
      defence: 'reactive_barrier',
      sensor: 'motion_lidar',
      utility: 'micro_generator',
      special: 'stealth_veil',
      enhancement: 'mobility_handling_module'
    })
  },
  {
    id: 'bp_support_spider',
    name: 'TARANTULA REPAIR',
    author: 'MECHFORGE Lab',
    description: 'Four-legged endurance platform maximizing Auto-Patch, Repair Drone, and Gravity Control.',
    tags: ['Walker', 'Support', 'Endurance'],
    isBuiltIn: true,
    createdAt: Date.now() - 86400000 * 4,
    design: makeRobot({
      id: 'tpl_spider',
      name: 'TARANTULA REPAIR',
      colors: ['#2b2e33', '#525861', '#58d68d'],
      chassis: 'crawler_frame',
      movement: 'quadruped_legs',
      primary: 'arc_repeater',
      secondary: 'gravity_well_projector',
      defence: 'auto_patch_lattice',
      sensor: 'acoustic_sonar',
      utility: 'repair_drone',
      special: 'disruption_pulse',
      enhancement: 'repair_efficiency_module'
    })
  }
];
