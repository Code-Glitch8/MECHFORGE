import { COMPONENTS } from './catalog';
import type { CosmeticRarity, MaterialFamily, SkinDef, SkinPattern } from './types';

export interface CosmeticRarityMeta {
  id: CosmeticRarity;
  label: string;
  shortLabel: string;
  color: string;
  glow: string;
  bg: string;
  border: string;
  price: number;
  tierOrder: number;
}

export const COSMETIC_RARITY_ORDER: CosmeticRarity[] = ['standard', 'rare', 'epic', 'legendary', 'mythical'];

export const COSMETIC_RARITY_META: Record<CosmeticRarity, CosmeticRarityMeta> = {
  standard: {
    id: 'standard',
    label: 'Standard',
    shortLabel: 'STD',
    color: '#c2ccd8',
    glow: 'rgba(160, 178, 198, 0.25)',
    bg: 'rgba(130, 146, 166, 0.14)',
    border: 'rgba(155, 174, 196, 0.42)',
    price: 120,
    tierOrder: 0
  },
  rare: {
    id: 'rare',
    label: 'Rare',
    shortLabel: 'RARE',
    color: '#4fc3f7',
    glow: 'rgba(56, 189, 248, 0.35)',
    bg: 'rgba(38, 152, 224, 0.16)',
    border: 'rgba(56, 189, 248, 0.58)',
    price: 260,
    tierOrder: 1
  },
  epic: {
    id: 'epic',
    label: 'Epic',
    shortLabel: 'EPIC',
    color: '#c084fc',
    glow: 'rgba(192, 132, 252, 0.42)',
    bg: 'rgba(168, 85, 247, 0.17)',
    border: 'rgba(192, 132, 252, 0.65)',
    price: 480,
    tierOrder: 2
  },
  legendary: {
    id: 'legendary',
    label: 'Legendary',
    shortLabel: 'LGND',
    color: '#fbbf24',
    glow: 'rgba(251, 191, 36, 0.48)',
    bg: 'rgba(245, 158, 11, 0.18)',
    border: 'rgba(251, 191, 36, 0.72)',
    price: 850,
    tierOrder: 3
  },
  mythical: {
    id: 'mythical',
    label: 'Mythical',
    shortLabel: 'MYTH',
    color: '#ff6ec7',
    glow: 'rgba(255, 110, 199, 0.58)',
    bg: 'linear-gradient(135deg, rgba(255, 92, 184, 0.22), rgba(56, 232, 255, 0.18))',
    border: 'rgba(255, 120, 210, 0.85)',
    price: 1400,
    tierOrder: 4
  }
};

interface ThemePreset {
  slug: string;
  name: string;
  rarity: CosmeticRarity;
  materialFamily: MaterialFamily;
  primary: string;
  secondary: string;
  accent: string;
  metalness: number;
  roughness: number;
  clearcoat: number;
  emissiveColor?: string;
  emissiveIntensity?: number;
  normalStrength?: number;
  pattern: SkinPattern;
  decalText?: string;
  desc: string;
  fxKind?: 'none' | 'pulse' | 'shimmer' | 'plasma';
}

const THEMES_BY_RARITY: Record<CosmeticRarity, ThemePreset[]> = {
  standard: [
    { slug: 'olive_spec', name: 'Field Olive', rarity: 'standard', materialFamily: 'painted_alloy', primary: '#56644c', secondary: '#7a8072', accent: '#d89b3c', metalness: 0.26, roughness: 0.56, clearcoat: 0.14, pattern: 'solid', decalText: 'MF-01', desc: 'Matte tactical olive enamel with subtle industrial edge wear.' },
    { slug: 'foundry_ash', name: 'Foundry Ash', rarity: 'standard', materialFamily: 'dark_polymer', primary: '#5c6673', secondary: '#8b95a3', accent: '#f08a24', metalness: 0.22, roughness: 0.62, clearcoat: 0.1, pattern: 'solid', decalText: 'UNIT', desc: 'Reinforced polymer primer rated for factory proving grounds.' },
    { slug: 'slate_coat', name: 'Slate Primer', rarity: 'standard', materialFamily: 'painted_alloy', primary: '#495a6e', secondary: '#b9c6d4', accent: '#56b4e9', metalness: 0.3, roughness: 0.52, clearcoat: 0.18, pattern: 'solid', decalText: 'STD', desc: 'Low-glare naval slate coat built for high visibility in hangars.' },
    { slug: 'sand_hull', name: 'Sandstone Coat', rarity: 'standard', materialFamily: 'painted_alloy', primary: '#9f8e74', secondary: '#cfc2ab', accent: '#d96b27', metalness: 0.2, roughness: 0.6, clearcoat: 0.12, pattern: 'solid', decalText: 'SEC-4', desc: 'Arid proving-ground enamel with ceramic dust seal.' },
    { slug: 'iron_bark', name: 'Gunmetal Spec', rarity: 'standard', materialFamily: 'reinforced_steel', primary: '#4e555e', secondary: '#89929e', accent: '#e6b83e', metalness: 0.58, roughness: 0.44, clearcoat: 0.16, pattern: 'solid', decalText: 'HVY', desc: 'Unadorned quenched steel casing with clear industrial lacquer.' },
    { slug: 'fleet_blue', name: 'Fleet Cobalt', rarity: 'standard', materialFamily: 'painted_alloy', primary: '#3d638a', secondary: '#c8d6e6', accent: '#f5a623', metalness: 0.32, roughness: 0.48, clearcoat: 0.22, pattern: 'solid', decalText: 'FLT', desc: 'Standard fleet-issue cobalt alloy with satin sheen.' }
  ],
  rare: [
    { slug: 'interceptor_stripe', name: 'Interceptor Stripe', rarity: 'rare', materialFamily: 'painted_alloy', primary: '#2d4f7c', secondary: '#e8eff7', accent: '#ff9624', metalness: 0.38, roughness: 0.38, clearcoat: 0.36, pattern: 'stripes', decalText: 'V-09', desc: 'Two-tone racing stripes with clearcoat alloy finish and unit stencils.' },
    { slug: 'arctic_vector', name: 'Arctic Vector', rarity: 'rare', materialFamily: 'ceramic_armor', primary: '#dce8f2', secondary: '#5e88ad', accent: '#28d2ff', metalness: 0.16, roughness: 0.36, clearcoat: 0.42, pattern: 'twotone', decalText: 'ICE', desc: 'Crisp glacier-white ceramic armor paired with sky-anodized trim.' },
    { slug: 'crimson_guard', name: 'Crimson Vanguard', rarity: 'rare', materialFamily: 'painted_alloy', primary: '#9e2e2f', secondary: '#dce0e6', accent: '#f5b030', metalness: 0.42, roughness: 0.36, clearcoat: 0.38, pattern: 'twotone', decalText: 'R-04', desc: 'Layered crimson plate with stenciled safety chevrons and raw steel seams.' },
    { slug: 'desert_camo', name: 'Dune Recon', rarity: 'rare', materialFamily: 'dark_polymer', primary: '#a98c62', secondary: '#5f4f3c', accent: '#f5a623', metalness: 0.18, roughness: 0.56, clearcoat: 0.18, pattern: 'camo', decalText: 'DX-7', desc: 'Multi-band tactical desert camouflage with matte polymer finish.' },
    { slug: 'tungsten_brush', name: 'Tungsten Brushed', rarity: 'rare', materialFamily: 'brushed_titanium', primary: '#9fb0c4', secondary: '#3e4c5e', accent: '#38e8ff', metalness: 0.82, roughness: 0.28, clearcoat: 0.28, pattern: 'stripes', decalText: 'TI-8', desc: 'Precision linear-brushed titanium shell with cyan identification stripes.' },
    { slug: 'emerald_ops', name: 'Jade Tactical', rarity: 'rare', materialFamily: 'anodized_metal', primary: '#2d7a64', secondary: '#d8e6e1', accent: '#62ffa9', metalness: 0.54, roughness: 0.34, clearcoat: 0.35, pattern: 'camo', decalText: 'OPS', desc: 'Anodized emerald plating with crisp low-visibility combat striping.' }
  ],
  epic: [
    { slug: 'carbon_apex', name: 'Carbon Apex', rarity: 'epic', materialFamily: 'carbon_fiber', primary: '#2b3442', secondary: '#7a8899', accent: '#ff7722', metalness: 0.46, roughness: 0.32, clearcoat: 0.55, emissiveColor: '#ff7722', emissiveIntensity: 0.42, normalStrength: 1.0, pattern: 'carbon', decalText: 'APX', desc: 'High-modulus carbon-fiber twill weave layered over burnt-orange power ribs.' },
    { slug: 'ceramite_hex', name: 'Ceramite Hex', rarity: 'epic', materialFamily: 'ceramic_armor', primary: '#cbd7e8', secondary: '#2f4563', accent: '#38d8ff', metalness: 0.24, roughness: 0.28, clearcoat: 0.65, emissiveColor: '#38d8ff', emissiveIntensity: 0.45, normalStrength: 1.15, pattern: 'hex', decalText: 'HEX', desc: 'Honeycomb reactive ceramic plating with embedded cyan cooling channels.' },
    { slug: 'volt_circuit', name: 'Volt Circuit', rarity: 'epic', materialFamily: 'anodized_metal', primary: '#1d4d80', secondary: '#1b2b40', accent: '#45f0ff', metalness: 0.68, roughness: 0.26, clearcoat: 0.52, emissiveColor: '#38e8ff', emissiveIntensity: 0.62, normalStrength: 0.95, pattern: 'circuit', decalText: 'KV-9', desc: 'Anodized high-voltage armor etched with luminous conductive micro-traces.' },
    { slug: 'oxblood_forge', name: 'Magma Forge', rarity: 'epic', materialFamily: 'reinforced_steel', primary: '#6e231f', secondary: '#2b2424', accent: '#ff8a24', metalness: 0.62, roughness: 0.32, clearcoat: 0.46, emissiveColor: '#ff5c1a', emissiveIntensity: 0.58, normalStrength: 1.05, pattern: 'hex', decalText: 'THM', desc: 'Heat-treated furnace armor with volcanic hexagonal thermal vents.' },
    { slug: 'amethyst_shell', name: 'Phantom Pulse', rarity: 'epic', materialFamily: 'carbon_fiber', primary: '#3d2861', secondary: '#201e2b', accent: '#c084fc', metalness: 0.52, roughness: 0.28, clearcoat: 0.62, emissiveColor: '#a855f7', emissiveIntensity: 0.62, normalStrength: 1.0, pattern: 'circuit', decalText: 'PHM', desc: 'Violet-tinted stealth carbon weave threaded with pulse-sync fiber channels.' },
    { slug: 'copper_foundry', name: 'Forge Copper', rarity: 'epic', materialFamily: 'copper_brass', primary: '#b8703b', secondary: '#2b3340', accent: '#ffd166', metalness: 0.84, roughness: 0.26, clearcoat: 0.42, emissiveColor: '#ffae38', emissiveIntensity: 0.35, normalStrength: 0.9, pattern: 'carbon', decalText: 'CU-5', desc: 'Machined industrial copper plating juxtaposed with dark forged frame links.' }
  ],
  legendary: [
    { slug: 'sovereign_gold', name: 'Sovereign Gold', rarity: 'legendary', materialFamily: 'copper_brass', primary: '#e2a932', secondary: '#232833', accent: '#fff2a6', metalness: 0.94, roughness: 0.18, clearcoat: 0.72, emissiveColor: '#ffbe3d', emissiveIntensity: 0.68, normalStrength: 1.15, pattern: 'damascus', decalText: 'SOV', desc: 'Championship Damascus-etched gold-titanium alloy with radiant amber seamlines.', fxKind: 'shimmer' },
    { slug: 'aegis_damascus', name: 'Aegis Damascus', rarity: 'legendary', materialFamily: 'brushed_titanium', primary: '#c8d6e8', secondary: '#1c2b42', accent: '#5cf2ff', metalness: 0.92, roughness: 0.17, clearcoat: 0.8, emissiveColor: '#38e8ff', emissiveIntensity: 0.8, normalStrength: 1.25, pattern: 'damascus', decalText: 'AEG', desc: 'Folded mirror-titanium damask steel backlit by precision cryo-blue plasma channels.', fxKind: 'shimmer' },
    { slug: 'solaris_prime', name: 'Solaris Prime', rarity: 'legendary', materialFamily: 'anodized_metal', primary: '#d9481e', secondary: '#f2c14e', accent: '#fff1a8', metalness: 0.88, roughness: 0.2, clearcoat: 0.76, emissiveColor: '#ff8a1f', emissiveIntensity: 0.85, normalStrength: 1.1, pattern: 'circuit', decalText: 'SOL', desc: 'Sun-forged anodized crimson and bullion trim etched with solar power conduits.', fxKind: 'pulse' },
    { slug: 'valkyrie_chrome', name: 'Valkyrie Mirror', rarity: 'legendary', materialFamily: 'brushed_titanium', primary: '#e8f0f8', secondary: '#2e3e54', accent: '#48ffa8', metalness: 0.96, roughness: 0.12, clearcoat: 0.9, emissiveColor: '#38e8a8', emissiveIntensity: 0.72, normalStrength: 1.0, pattern: 'hex', decalText: 'VLK', desc: 'Aerospace mirror chrome overlaid with laser-etched emerald flight telemetry.', fxKind: 'shimmer' },
    { slug: 'tempest_core', name: 'Tempest Sovereign', rarity: 'legendary', materialFamily: 'anodized_metal', primary: '#1f539e', secondary: '#f0b840', accent: '#7cf6ff', metalness: 0.9, roughness: 0.18, clearcoat: 0.78, emissiveColor: '#4be8ff', emissiveIntensity: 0.88, normalStrength: 1.15, pattern: 'damascus', decalText: 'TMP', desc: 'Arc-charged cobalt damask steel bordered in milled championship brass.', fxKind: 'pulse' }
  ],
  mythical: [
    { slug: 'astral_prism', name: 'Astral Prism', rarity: 'mythical', materialFamily: 'holographic_mythic', primary: '#6f42f5', secondary: '#21d4fd', accent: '#ff5ec4', metalness: 0.92, roughness: 0.12, clearcoat: 1.0, emissiveColor: '#e056fd', emissiveIntensity: 1.15, normalStrength: 1.35, pattern: 'prism', decalText: 'AST', desc: 'Iridescent prism-forged armor refracting violet, cyan, and magenta plasma veins.', fxKind: 'plasma' },
    { slug: 'voidfire_relic', name: 'Voidfire Relic', rarity: 'mythical', materialFamily: 'holographic_mythic', primary: '#251738', secondary: '#ff3b7c', accent: '#ffd166', metalness: 0.9, roughness: 0.14, clearcoat: 0.96, emissiveColor: '#ff2f73', emissiveIntensity: 1.25, normalStrength: 1.35, pattern: 'damascus', decalText: 'VD-X', desc: 'Living obsidian damask laced with pulsing magenta-gold singularity fractures.', fxKind: 'plasma' },
    { slug: 'celestial_nova', name: 'Celestial Nova', rarity: 'mythical', materialFamily: 'holographic_mythic', primary: '#f0f7ff', secondary: '#ff7ee2', accent: '#38f6ff', metalness: 0.95, roughness: 0.09, clearcoat: 1.0, emissiveColor: '#42f5ff', emissiveIntensity: 1.12, normalStrength: 1.3, pattern: 'prism', decalText: 'NVA', desc: 'Starlight pearl-chrome ceramic housing iridescent twin-spectrum energy halos.', fxKind: 'shimmer' },
    { slug: 'omega_reactor', name: 'Omega Singularity', rarity: 'mythical', materialFamily: 'holographic_mythic', primary: '#1a273d', secondary: '#ff961f', accent: '#48f0ff', metalness: 0.94, roughness: 0.11, clearcoat: 1.0, emissiveColor: '#00f0ff', emissiveIntensity: 1.22, normalStrength: 1.35, pattern: 'circuit', decalText: 'OMG', desc: 'Apex dual-core reactor shell alive with synchronized amber & plasma flux circuits.', fxKind: 'plasma' }
  ]
};

export function defaultSkinIdFor(componentId: string): string {
  return `skin_${componentId}_default`;
}

// Build complete skin registry covering ALL 121 components!
// Every component receives: 1 free Factory Default + 3 distinct multi-tier skins (zero stat changes).
const allSkins: SkinDef[] = [];
const skinsByComponent = new Map<string, SkinDef[]>();

COMPONENTS.forEach((comp, idx) => {
  const list: SkinDef[] = [];
  const defaultSkin: SkinDef = {
    id: defaultSkinIdFor(comp.id),
    componentId: comp.id,
    name: 'Factory Issue',
    description: `Standard factory finish engineered for ${comp.name}. Uses your robot's custom paint swatches.`,
    rarity: 'standard',
    materialFamily: comp.category === 'defence' ? 'ceramic_armor' : comp.category === 'sensor' ? 'brushed_titanium' : 'painted_alloy',
    primaryColor: '#3f6ea6',
    secondaryColor: '#dce6f2',
    accentColor: comp.colorAccent,
    metalness: 0.34,
    roughness: 0.42,
    clearcoat: 0.28,
    normalStrength: 0.65,
    pattern: 'solid',
    price: 0,
    isDefault: true,
    fxKind: 'none'
  };
  allSkins.push(defaultSkin);
  list.push(defaultSkin);

  // Give EVERY single component deterministic skins spanning Standard -> Rare -> Epic -> Legendary -> Mythical
  const tierTriplets: CosmeticRarity[][] = [
    ['standard', 'rare', 'epic'],
    ['standard', 'rare', 'legendary'],
    ['standard', 'epic', 'legendary'],
    ['rare', 'epic', 'mythical'],
    ['standard', 'rare', 'mythical']
  ];
  const triplet = tierTriplets[idx % tierTriplets.length];
  triplet.forEach((rar, slotIdx) => {
    const pool = THEMES_BY_RARITY[rar];
    const theme = pool[(idx + slotIdx * 2) % pool.length];
    const def: SkinDef = {
      id: `skin_${comp.id}_${theme.slug}`,
      componentId: comp.id,
      name: theme.name,
      description: `${theme.desc} Tailored for ${comp.name}.`,
      rarity: rar,
      materialFamily: theme.materialFamily,
      primaryColor: theme.primary,
      secondaryColor: theme.secondary,
      accentColor: theme.accent,
      metalness: theme.metalness,
      roughness: theme.roughness,
      clearcoat: theme.clearcoat,
      emissiveColor: theme.emissiveColor,
      emissiveIntensity: theme.emissiveIntensity,
      normalStrength: theme.normalStrength,
      pattern: theme.pattern,
      decalText: theme.decalText,
      price: COSMETIC_RARITY_META[rar].price,
      fxKind: theme.fxKind ?? 'none'
    };
    allSkins.push(def);
    list.push(def);
  });

  skinsByComponent.set(comp.id, list);
});

export const SKINS: SkinDef[] = allSkins;
export const NON_DEFAULT_SKINS: SkinDef[] = allSkins.filter((s) => !s.isDefault);
export const SKIN_BY_ID: Record<string, SkinDef> = Object.fromEntries(allSkins.map((s) => [s.id, s]));
export const DEFAULT_SKIN_IDS: string[] = allSkins.filter((s) => s.isDefault).map((s) => s.id);

export function getSkinsForComponent(componentId: string): SkinDef[] {
  return skinsByComponent.get(componentId) ?? [];
}

export function getSkin(skinId?: string | null): SkinDef | undefined {
  if (!skinId) return undefined;
  return SKIN_BY_ID[skinId];
}

export function resolveSkin(skinId: string | null | undefined, componentId: string): SkinDef {
  if (skinId) {
    const found = SKIN_BY_ID[skinId];
    if (found && found.componentId === componentId) return found;
  }
  return SKIN_BY_ID[defaultSkinIdFor(componentId)] ?? allSkins[0];
}
