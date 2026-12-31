export type ComponentCategory =
  | 'chassis'
  | 'movement'
  | 'weapon'
  | 'defence'
  | 'sensor'
  | 'utility'
  | 'special'
  | 'enhancement';

export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';

export type MountType =
  | 'core'
  | 'movement'
  | 'weapon'
  | 'defence'
  | 'sensor'
  | 'utility'
  | 'special'
  | 'enhancement'
  | 'universal';

export type SlotRole =
  | 'chassis'
  | 'movement'
  | 'primary'
  | 'secondary'
  | 'defence'
  | 'sensor'
  | 'utility'
  | 'special'
  | 'enhancement'
  | 'aux';

export type BotDifficulty = 'low' | 'medium' | 'high';

export type MatchMode =
  | 'quick_1v1'
  | 'ffa_4p'
  | 'private_1v1'
  | 'private_ffa'
  | 'practice'
  | 'bot';

export type ArenaId =
  | 'cinder_basin'
  | 'frostbite_foundry'
  | 'stormglass_grid'
  | 'scrap_cathedral'
  | 'skyrail_citadel'
  | 'hydrocore_reactor';

export interface StatModifiers {
  speedMult?: number;         // additive multiplier delta e.g. +0.16
  maxSpeedAdd?: number;       // m/s additive
  accelMult?: number;         // additive multiplier delta
  turnMult?: number;          // additive multiplier delta
  airHandlingMult?: number;   // additive multiplier delta
  stabilityAdd?: number;      // -50..+50
  armorMult?: number;         // additive multiplier delta
  damageResistAdd?: number;   // 0..0.25
  spreadMult?: number;        // e.g. -0.25 (reduces spread)
  aimAssist?: number;         // 0..0.45 modest reticle magnetism
  recoilMult?: number;        // e.g. -0.35
  energyCapacityAdd?: number;
  energyRegenMult?: number;
  energyCostMult?: number;    // e.g. -0.15
  coolingAdd?: number;        // heat dissipation / sec
  heatGenMult?: number;       // e.g. +0.08
  radarRangeAdd?: number;
  repairMult?: number;
  abilityCooldownMult?: number; // e.g. -0.16
  abilityEnergyMult?: number;   // e.g. -0.12
}

export interface AbilityDef {
  id: string;
  sourceComponentId: string;
  name: string;
  description: string;
  kind:
    | 'shield_dome'
    | 'directional_shield'
    | 'reactive_barrier'
    | 'phase_veil'
    | 'radar_scan'
    | 'repair_drone'
    | 'decoy_beacon'
    | 'tether_anchor'
    | 'sensor_relay'
    | 'dash_burst'
    | 'blink_step'
    | 'gravity_pulse'
    | 'disruption_pulse'
    | 'stealth_veil'
    | 'overdrive'
    | 'stabilizer_field'
    | 'emergency_repair_burst';
  cooldown: number;
  energyCost: number;
  heatCost: number;
  duration: number;
  range?: number;
  color: string;
}

export interface TuningSpec {
  key: string;
  label: string;
  min: number;
  max: number;
  step: number;
  defaultValue: number;
  unit?: string;
  hint: string;
  tradeoff?: string;
}

export interface MountPoint {
  id: string;
  label: string;
  accepts: MountType[];
  position: [number, number, number];
  rotation?: [number, number, number];
  maxWeight?: number;
  size: 'light' | 'medium' | 'heavy';
  offsetLimit: [number, number, number];
}

export interface ComponentDef {
  id: string;
  index: number;
  name: string;
  category: ComponentCategory;
  typeLabel: string;
  rarity: Rarity;
  description: string;
  pros: string[];
  cons: string[];
  weight: number;
  durability: number;
  energyCost: number;
  energyOutput?: number;
  heatGeneration: number;
  coolingCapacity?: number;
  price: number;
  starter?: boolean;
  unlockHint?: string;
  compatibleMounts: MountType[];
  capabilities: string[];
  size: 'light' | 'medium' | 'heavy';
  // Chassis stats
  maxWeight?: number;
  baseEnergy?: number;
  mountPoints?: MountPoint[];
  structuralSlots?: number;
  // Movement stats
  speed?: number;
  acceleration?: number;
  turning?: number;
  stability?: number;
  jumpPower?: number;
  hoverHeight?: number;
  flightLift?: number;
  flightCeiling?: number;
  terrainBonus?: 'rough' | 'ice' | 'water' | 'metal' | 'air';
  // Weapon stats
  damage?: number;
  range?: number;
  cooldown?: number;
  projectileSpeed?: number;
  isMelee?: boolean;
  aoeRadius?: number;
  spread?: number;
  weaponKind?:
    | 'pulse'
    | 'arc'
    | 'burst'
    | 'beam'
    | 'drone'
    | 'rocket'
    | 'disc'
    | 'sonic'
    | 'gravity'
    | 'cryo'
    | 'ram'
    | 'punch'
    | 'blade'
    | 'shock'
    | 'hammer'
    | 'harpoon'
    | 'bomb';
  // Defence stats
  shieldStrength?: number;
  armorBonus?: number;
  damageReduction?: number;
  knockbackResist?: number;
  regenRate?: number;
  // Sensor stats
  detectionRange?: number;
  fov?: number;
  leadAccuracy?: number;
  hazardDetect?: number;
  stealthDetect?: number;
  // Utility stats
  repairAmount?: number;
  salvageBonus?: number;
  // Special stats
  specialCooldown?: number;
  specialDuration?: number;
  // Pilot Enhancement stat modifiers (components 71-80 and select passive gear)
  statModifiers?: StatModifiers;
  abilityDef?: AbilityDef;
  tuningSpecs: TuningSpec[];
  colorAccent: string;
}

export interface InstalledPart {
  uid: string;
  componentId: string;
  mountId: string;
  slotRole: SlotRole;
  offset: [number, number, number];
  rotation: [number, number, number];
  mirror: boolean;
  tuning: Record<string, number>;
}

export interface AbilitySlotAssignments {
  slot1: string | null; // Q
  slot2: string | null; // E
  slot3: string | null; // R
  slot4: string | null; // F
}

export type CosmeticRarity = 'standard' | 'rare' | 'epic' | 'legendary' | 'mythical';

export type CrateTier = 'basic' | 'epic' | 'legendary' | 'mythical';

export type MaterialFamily =
  | 'painted_alloy'
  | 'brushed_titanium'
  | 'reinforced_steel'
  | 'ceramic_armor'
  | 'carbon_fiber'
  | 'dark_polymer'
  | 'anodized_metal'
  | 'copper_brass'
  | 'holographic_mythic';

export type SkinPattern =
  | 'solid'
  | 'twotone'
  | 'stripes'
  | 'camo'
  | 'hex'
  | 'carbon'
  | 'circuit'
  | 'damascus'
  | 'prism';

export interface SkinDef {
  id: string;
  componentId: string;
  name: string;
  description: string;
  rarity: CosmeticRarity;
  materialFamily: MaterialFamily;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  metalness: number;
  roughness: number;
  clearcoat: number;
  emissiveColor?: string;
  emissiveIntensity?: number;
  normalStrength?: number;
  pattern: SkinPattern;
  decalText?: string;
  price: number;
  isDefault?: boolean;
  fxKind?: 'none' | 'pulse' | 'shimmer' | 'plasma';
}

export interface CrateDef {
  id: CrateTier;
  name: string;
  subtitle: string;
  description: string;
  price: number;
  accentColor: string;
  odds: Record<CosmeticRarity, number>;
  counts: Record<CosmeticRarity, number>;
  skinIds: string[];
}

export interface RobotDesign {
  id: string;
  name: string;
  description?: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  chassisId: string;
  parts: InstalledPart[];
  partSkinIds?: Record<string, string>; // keyed by InstalledPart.uid
  abilitySlots: AbilitySlotAssignments;
  createdAt: number;
  updatedAt: number;
  author?: string;
  wins?: number;
  losses?: number;
}

export interface CompatibilityWarning {
  severity: 'error' | 'warning' | 'info';
  code: string;
  message: string;
  fixHint?: string;
}

export interface ComputedModifiers {
  speedMult: number;
  accelMult: number;
  turnMult: number;
  airHandlingMult: number;
  armorMult: number;
  damageResist: number;
  spreadMult: number;
  aimAssist: number;
  recoilMult: number;
  energyRegenMult: number;
  energyCostMult: number;
  coolingBonus: number;
  radarRangeAdd: number;
  repairMult: number;
  abilityCooldownMult: number;
  abilityEnergyMult: number;
}

export interface RobotStats {
  simple: {
    durability: number;
    speed: number;
    mobility: number;
    attack: number;
    defence: number;
    energy: number;
  };
  totalMass: number;
  maxMass: number;
  coreDurability: number;
  maxShield: number;
  energyCapacity: number;
  energyConsumption: number;
  energyNet: number;
  energyRegen: number;
  heatGeneration: number;
  coolingEfficiency: number;
  movementSpeed: number;
  turningSpeed: number;
  acceleration: number;
  stability: number;
  flightCapability: number;
  flightCeiling: number;
  structuralBalance: number;
  offensiveRating: number;
  defensiveRating: number;
  utilityRating: number;
  detectionRange: number;
  dpsEstimate: number;
  effectiveHp: number;
  jumpPower: number;
  canFly: boolean;
  canHover: boolean;
  isAmphibious: boolean;
  hasMagnetic: boolean;
  hasRadar: boolean;
  terrainBonus: string | null;
  movementKind: string;
  modifiers: ComputedModifiers;
  availableAbilities: AbilityDef[];
  totalPrice: number;
  warnings: CompatibilityWarning[];
  isValid: boolean;
  archetype: string;
}

export interface ArenaHazard {
  id: string;
  kind: 'lava' | 'cryo' | 'electric' | 'steam' | 'water' | 'current' | 'wind' | 'conveyor' | 'crusher' | 'collapsing' | 'surge' | 'thin_ice' | 'scrap_drop';
  x: number;
  z: number;
  y?: number;
  width?: number;
  depth?: number;
  radius: number;
  shape?: 'rect' | 'pit' | 'lane';
  intensity: number;
  period?: number;
  telegraph?: number;
  dirX?: number;
  dirZ?: number;
  label?: string;
}

export interface ArenaRamp {
  id: string;
  x: number;
  z: number;
  width: number;
  length: number;
  lowY: number;
  highY: number;
  /** Direction vector from low edge toward high edge (unit or normalized at runtime). */
  dirX: number;
  dirZ: number;
}

export interface ArenaLaunchPad {
  id: string;
  x: number;
  y: number;
  z: number;
  radius: number;
  /** Launch velocity impulse applied to robots stepping onto the pad. */
  vx: number;
  vy: number;
  vz: number;
  cooldown?: number;
  label?: string;
}

export interface ArenaObstacle {
  id: string;
  kind: 'pillar' | 'wall' | 'crate' | 'bridge' | 'platform' | 'rotor' | 'structure';
  x: number;
  y?: number;
  z: number;
  width: number;
  depth: number;
  height: number;
  rotation?: number;
  rotSpeed?: number;
  unstable?: boolean;
  /** Whether robots can stand/walk on top of this obstacle (default true for bridge/platform/crate/pillar). */
  walkable?: boolean;
}

export interface ArenaSpawn {
  x: number;
  y: number;
  z: number;
  facing: number;
}

export interface ArenaDef {
  id: ArenaId;
  name: string;
  subtitle: string;
  environment: string;
  description: string;
  radius: number;
  ringOut: boolean;
  surfaceType: 'volcanic' | 'ice' | 'electric' | 'scrap' | 'sky' | 'hydro';
  friction: number;
  tacticalTip: string;
  skyTop: string;
  skyBottom: string;
  fogColor: string;
  fogDensity: number;
  ambientColor: string;
  ambientIntensity: number;
  sunColor: string;
  sunIntensity: number;
  floorColor: string;
  accentColor: string;
  /** Base pit floor Y below platforms (e.g. -2.4 for Cinder Basin lava sea; 0 for grounded arenas). */
  pitFloorY?: number;
  /** Whether pitFloorY is molten lava that damages & lets players jump/boost back up. */
  hasLavaFloor?: boolean;
  spawns: [ArenaSpawn, ArenaSpawn, ArenaSpawn, ArenaSpawn];
  obstacles: ArenaObstacle[];
  ramps?: ArenaRamp[];
  launchPads?: ArenaLaunchPad[];
  hazards: ArenaHazard[];
}

export type PartDamageState = 'healthy' | 'damaged' | 'heavy_damaged' | 'disabled' | 'destroyed';
export type HitZoneId = 'head' | 'torso' | 'arm_r' | 'arm_l' | 'leg_r' | 'leg_l' | 'back';

export interface PartRuntimeState {
  uid: string;
  componentId: string;
  slotRole: SlotRole;
  mountId: string;
  category: ComponentCategory;
  label: string;
  hp: number;
  maxHp: number;
  state: PartDamageState;
  disabled: boolean;
  destroyed: boolean;
}

export interface LimbRuntimeState {
  legR: { hp: number; maxHp: number; disabled: boolean; destroyed: boolean };
  legL: { hp: number; maxHp: number; disabled: boolean; destroyed: boolean };
}

export interface MatchStanding {
  playerId: string;
  name: string;
  robotName: string;
  placement: number; // 1..4
  kills: number;
  damageDealt: number;
  damageTaken: number;
  remainingHp: number;
  maxHp: number;
  eliminated: boolean;
  score: number;
}

export interface MatchRecord {
  id: string;
  timestamp: number;
  mode: MatchMode;
  arenaId: ArenaId;
  playerRobotName: string;
  opponents: string[];
  placement: number;
  totalPlayers: number;
  result: 'win' | 'loss' | 'draw';
  duration: number;
  damageDealt: number;
  damageTaken: number;
  kills: number;
  creditsEarned: number;
  ratingDelta: number;
  rewardBreakdown?: {
    base: number;
    victory: number;
    performance: number;
  };
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  reward: number;
  progress: number;
  target: number;
  unlocked: boolean;
}

export interface BlueprintEntry {
  id: string;
  name: string;
  author: string;
  description: string;
  tags: string[];
  design: RobotDesign;
  createdAt: number;
  isBuiltIn?: boolean;
}

export interface LocalFriend {
  id: string;
  name: string;
  note: string;
  addedAt: number;
}

export interface KeyBindings {
  forward: string;
  backward: string;
  left: string;
  right: string;
  primary: string;
  secondary: string;
  jump: string;
  boost: string;
  ability1: string;
  ability2: string;
  ability3: string;
  ability4: string;
}

export interface GameSettings {
  audioEnabled: boolean;
  sfxVolume: number;
  graphicsQuality: 'high' | 'medium' | 'low';
  reducedEffects: boolean;
  mouseSensitivity: number;
  invertY: boolean;
  controllerEnabled: boolean;
  defaultBuilderMode: 'simple' | 'advanced';
  keybindings: KeyBindings;
}

export interface PlayerProfile {
  profileVersion: number;
  profileId: string;
  username: string;
  credits: number;
  localRating: number; // Explicitly player-reported & local only
  lastRankKey?: string;
  wins: number;
  losses: number;
  ffaWins: number;
  matchesPlayed: number;
  totalKills: number;
  totalDamage: number;
  favoriteRobotId: string;
  activeRobotId: string;
  unlockedParts: string[];
  unlockedSkinIds?: string[];
  crateOpenCount?: number;
  tutorialCompleted?: boolean;
  robots: RobotDesign[];
  savedBlueprints: BlueprintEntry[];
  matchHistory: MatchRecord[];
  achievements: Achievement[];
  friends: LocalFriend[];
  settings: GameSettings;
  createdAt: number;
  updatedAt: number;
}

export type AppView =
  | 'menu'
  | 'garage'
  | 'battle'
  | 'market'
  | 'collection'
  | 'blueprints'
  | 'friends'
  | 'profile'
  | 'settings';
