import { COSMETIC_RARITY_META, getSkinsForComponent } from './skins';
import { createInstalledPart, ensureAbilitySlots } from './stats';
import type { BotDifficulty, CosmeticRarity, RobotDesign, SlotRole } from './types';

export interface BotPreset {
  id: string;
  difficulty: BotDifficulty;
  name: string;
  title: string;
  badgeColor: string;
  description: string;
  hpMult: number;
  dmgMult: number;
  aimSpreadRad: number;       // higher = easier to dodge
  fireChancePerSec: number;   // lower = gentler pacing
  fireRange: number;
  abilityChancePerSec: number;
  dodgeStrength: number;
  jumpChancePerSec: number;
  preferredDist: number;
  usesFlight: boolean;
  creditReward: number;
  design: RobotDesign;
}

function pickSkinByTiers(componentId: string, preferred: CosmeticRarity[]): string | undefined {
  const list = getSkinsForComponent(componentId);
  if (!list.length) return undefined;
  for (const tier of preferred) {
    const match = list.find((s) => s.rarity === tier && !s.isDefault);
    if (match) return match.id;
  }
  const sorted = [...list].sort(
    (a, b) => COSMETIC_RARITY_META[b.rarity].tierOrder - COSMETIC_RARITY_META[a.rarity].tierOrder
  );
  return sorted[0]?.id;
}

function buildBotDesign(
  id: string,
  name: string,
  colors: [string, string, string],
  chassisId: string,
  slots: { componentId: string; role: SlotRole; mountId: string }[],
  skinTiers: CosmeticRarity[] | null
): RobotDesign {
  const parts = [
    createInstalledPart(chassisId, 'chassis', 'core'),
    ...slots.map((s) => createInstalledPart(s.componentId, s.role, s.mountId))
  ];
  const partSkinIds: Record<string, string> = {};
  if (skinTiers) {
    for (const p of parts) {
      const sk = pickSkinByTiers(p.componentId, skinTiers);
      if (sk) partSkinIds[p.uid] = sk;
    }
  }
  const design: RobotDesign = {
    id,
    name,
    primaryColor: colors[0],
    secondaryColor: colors[1],
    accentColor: colors[2],
    chassisId,
    parts,
    partSkinIds,
    abilitySlots: { slot1: null, slot2: null, slot3: null, slot4: null },
    createdAt: 0,
    updatedAt: 0
  };
  design.abilitySlots = ensureAbilitySlots(design);
  return design;
}

export const BOT_PRESETS: Record<BotDifficulty, BotPreset> = {
  low: {
    id: 'bot_low',
    difficulty: 'low',
    name: 'ROOKIE-MK1',
    title: 'Low • Beginner',
    badgeColor: '#34d399',
    description: 'Starter parts, standard finish, relaxed aim & slower firing. Built for learning the ropes.',
    hpMult: 0.72,
    dmgMult: 0.42,
    aimSpreadRad: 0.28,
    fireChancePerSec: 0.85,
    fireRange: 30,
    abilityChancePerSec: 0.08,
    dodgeStrength: 0.35,
    jumpChancePerSec: 0.04,
    preferredDist: 17,
    usesFlight: false,
    creditReward: 120,
    design: buildBotDesign(
      'bot_design_low',
      'ROOKIE-MK1',
      ['#566475', '#b8c4d0', '#4ade80'],
      'scout_frame',
      [
        { componentId: 'bipedal_legs', role: 'movement', mountId: 'movement' },
        { componentId: 'pulse_blaster', role: 'primary', mountId: 'primary' },
        { componentId: 'hazard_scanner', role: 'sensor', mountId: 'sensor' },
        { componentId: 'coolant_loop', role: 'utility', mountId: 'utility' },
        { componentId: 'speed_module', role: 'enhancement', mountId: 'enhancement' }
      ],
      ['standard']
    )
  },
  medium: {
    id: 'bot_medium',
    difficulty: 'medium',
    name: 'STRIKER-V2',
    title: 'Medium • Skilled',
    badgeColor: '#38bdf8',
    description: 'Rare combat loadout with Rare/Epic skins, rocket salvos, strafing, shields & repairs.',
    hpMult: 1.0,
    dmgMult: 0.78,
    aimSpreadRad: 0.12,
    fireChancePerSec: 2.1,
    fireRange: 38,
    abilityChancePerSec: 0.26,
    dodgeStrength: 0.72,
    jumpChancePerSec: 0.16,
    preferredDist: 19,
    usesFlight: false,
    creditReward: 210,
    design: buildBotDesign(
      'bot_design_medium',
      'STRIKER-V2',
      ['#2d4f7c', '#dce8f2', '#38bdf8'],
      'balanced_frame',
      [
        { componentId: 'strider_hex_legs', role: 'movement', mountId: 'movement' },
        { componentId: 'arc_repeater', role: 'primary', mountId: 'primary' },
        { componentId: 'guided_rocket_pod', role: 'secondary', mountId: 'secondary' },
        { componentId: 'directional_shield', role: 'defence', mountId: 'defence' },
        { componentId: 'horizon_sweep_radar', role: 'sensor', mountId: 'sensor' },
        { componentId: 'repair_drone', role: 'utility', mountId: 'utility' },
        { componentId: 'dash_burst', role: 'special', mountId: 'special' },
        { componentId: 'speed_module', role: 'enhancement', mountId: 'enhancement' }
      ],
      ['epic', 'rare']
    )
  },
  high: {
    id: 'bot_high',
    difficulty: 'high',
    name: 'APEX-OMEGA',
    title: 'High • Advanced',
    badgeColor: '#fbbf24',
    description: 'Legendary/Epic arsenal with Mythical & Legendary skins, aerial combat, beams & Graviton Bombs.',
    hpMult: 1.22,
    dmgMult: 1.0,
    aimSpreadRad: 0.04,
    fireChancePerSec: 3.6,
    fireRange: 46,
    abilityChancePerSec: 0.45,
    dodgeStrength: 1.0,
    jumpChancePerSec: 0.34,
    preferredDist: 22,
    usesFlight: true,
    creditReward: 340,
    design: buildBotDesign(
      'bot_design_high',
      'APEX-OMEGA',
      ['#251738', '#ff961f', '#ff5ec4'],
      'nexus_modular_frame',
      [
        { componentId: 'valkyrie_wing_thrusters', role: 'movement', mountId: 'movement' },
        { componentId: 'hyperion_ion_beam', role: 'primary', mountId: 'primary' },
        { componentId: 'graviton_bomb_projector', role: 'secondary', mountId: 'secondary' },
        { componentId: 'prism_deflection_barrier', role: 'defence', mountId: 'defence' },
        { componentId: 'vector_lock_tracker', role: 'sensor', mountId: 'sensor' },
        { componentId: 'flux_power_bus', role: 'utility', mountId: 'utility' },
        { componentId: 'apex_overdrive_core', role: 'special', mountId: 'special' },
        { componentId: 'optic_sync_unit', role: 'enhancement', mountId: 'enhancement' }
      ],
      ['mythical', 'legendary', 'epic']
    )
  }
};

export const BOT_DIFFICULTY_ORDER: BotDifficulty[] = ['low', 'medium', 'high'];

export function getBotPreset(diff: BotDifficulty): BotPreset {
  return BOT_PRESETS[diff] ?? BOT_PRESETS.low;
}
