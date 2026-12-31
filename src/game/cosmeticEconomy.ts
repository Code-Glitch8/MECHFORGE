import { COMPONENTS } from './catalog';
import { COSMETIC_RARITY_ORDER, NON_DEFAULT_SKINS, SKIN_BY_ID } from './skins';
import type { CosmeticRarity, CrateDef, CrateTier, PlayerProfile, SkinDef } from './types';

// Pick 20 unique non-default skins matching exact counts, diversified across categories & components!
function selectUniquePool(
  usedGlobal: Set<string>,
  counts: Record<CosmeticRarity, number>
): string[] {
  const picked: string[] = [];
  const usedComponents = new Set<string>();
  const compById = new Map(COMPONENTS.map((c) => [c.id, c]));

  for (const rar of COSMETIC_RARITY_ORDER) {
    const need = counts[rar];
    if (need <= 0) continue;
    const candidates = NON_DEFAULT_SKINS.filter((s) => s.rarity === rar && !usedGlobal.has(s.id));
    // First pass: prefer distinct components & balanced categories
    const catCount = new Map<string, number>();
    const chosen: SkinDef[] = [];
    for (const pass of [0, 1]) {
      for (const s of candidates) {
        if (chosen.length >= need) break;
        if (usedGlobal.has(s.id)) continue;
        if (pass === 0 && usedComponents.has(s.componentId)) continue;
        const cat = compById.get(s.componentId)?.category ?? 'misc';
        if (pass === 0 && (catCount.get(cat) ?? 0) >= Math.max(2, Math.ceil(need / 4))) continue;
        usedGlobal.add(s.id);
        usedComponents.add(s.componentId);
        catCount.set(cat, (catCount.get(cat) ?? 0) + 1);
        chosen.push(s);
      }
    }
    // Safety fallback if pool ever runs tight (reuse skins across crates ONLY if exhausted)
    if (chosen.length < need) {
      const backup = NON_DEFAULT_SKINS.filter((s) => s.rarity === rar && !chosen.some((c) => c.id === s.id));
      for (const s of backup) {
        if (chosen.length >= need) break;
        chosen.push(s);
      }
    }
    for (const s of chosen) picked.push(s.id);
  }
  return picked;
}

const usedAcrossCrates = new Set<string>();

export const CRATES: CrateDef[] = [
  {
    id: 'basic',
    name: 'Basic Supply Case',
    subtitle: '20-Skin Industrial Pool',
    description: 'Clean industrial enamels, field primers, and entry-level two-tone trims across all 8 mech slots.',
    price: 140,
    accentColor: '#9fb0c4',
    odds: { standard: 70, rare: 25, epic: 5, legendary: 0, mythical: 0 },
    counts: { standard: 14, rare: 5, epic: 1, legendary: 0, mythical: 0 },
    skinIds: selectUniquePool(usedAcrossCrates, { standard: 14, rare: 5, epic: 1, legendary: 0, mythical: 0 })
  },
  {
    id: 'epic',
    name: 'Epic Supply Case',
    subtitle: '20-Skin Tactical Carbon Pool',
    description: 'Carbon-fiber twill weaves, reactive hex ceramics, and anodized armor plates with luminous circuit lines.',
    price: 290,
    accentColor: '#c084fc',
    odds: { standard: 15, rare: 30, epic: 45, legendary: 10, mythical: 0 },
    counts: { standard: 3, rare: 6, epic: 9, legendary: 2, mythical: 0 },
    skinIds: selectUniquePool(usedAcrossCrates, { standard: 3, rare: 6, epic: 9, legendary: 2, mythical: 0 })
  },
  {
    id: 'legendary',
    name: 'Legendary Supply Case',
    subtitle: '20-Skin Championship Pool',
    description: 'Mirror chrome, Damascus titanium, and championship bullion finishes with a 5% Mythical chance.',
    price: 520,
    accentColor: '#fbbf24',
    odds: { standard: 5, rare: 15, epic: 40, legendary: 35, mythical: 5 },
    counts: { standard: 1, rare: 3, epic: 8, legendary: 7, mythical: 1 },
    skinIds: selectUniquePool(usedAcrossCrates, { standard: 1, rare: 3, epic: 8, legendary: 7, mythical: 1 })
  },
  {
    id: 'mythical',
    name: 'Mythical Supply Case',
    subtitle: '20-Skin Apex Relic Pool',
    description: 'MECHFORGE’s flagship holographic prism, Voidfire Damascus, and plasma-veined reactor finishes (30% Mythical).',
    price: 820,
    accentColor: '#ff6ec7',
    odds: { standard: 0, rare: 5, epic: 20, legendary: 45, mythical: 30 },
    counts: { standard: 0, rare: 1, epic: 4, legendary: 9, mythical: 6 },
    skinIds: selectUniquePool(usedAcrossCrates, { standard: 0, rare: 1, epic: 4, legendary: 9, mythical: 6 })
  }
];

export const CRATE_BY_ID: Record<CrateTier, CrateDef> = Object.fromEntries(CRATES.map((c) => [c.id, c])) as Record<CrateTier, CrateDef>;

export const DUPLICATE_SALVAGE_RATIO = 0.45;
export const MULTI_OPEN_DISCOUNT: Record<1 | 5 | 10, number> = {
  1: 1.0,
  5: 0.94, // 6% off 5x
  10: 0.90 // 10% off 10x
};

export function getCrateBundlePrice(crate: CrateDef, count: 1 | 5 | 10): number {
  return Math.round(crate.price * count * MULTI_OPEN_DISCOUNT[count]);
}

export interface CrateRollOutcome {
  skin: SkinDef;
  isDuplicate: boolean;
  refundCredits: number;
  reelStrip: SkinDef[];
  winnerIndex: number;
}

export const ROULETTE_STRIP_LEN = 38;
export const ROULETTE_WINNER_INDEX = 29;

function secureRandomFloat(): number {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return buf[0] / 4294967296;
  }
  return Math.random();
}

export function pickSkinFromCrate(crate: CrateDef, rng: () => number = secureRandomFloat): SkinDef {
  // Choose rarity using exact crate odds summing to 100%, then uniformly pick one of the crate's skins in that tier.
  const r = rng() * 100;
  let acc = 0;
  let chosenRarity: CosmeticRarity = 'standard';
  for (const rar of COSMETIC_RARITY_ORDER) {
    const w = crate.odds[rar];
    if (w <= 0) continue;
    acc += w;
    if (r < acc) {
      chosenRarity = rar;
      break;
    }
  }
  const pool = crate.skinIds
    .map((id) => SKIN_BY_ID[id])
    .filter((s): s is SkinDef => Boolean(s) && s.rarity === chosenRarity);
  if (pool.length === 0) {
    return SKIN_BY_ID[crate.skinIds[0]];
  }
  const idx = Math.min(pool.length - 1, Math.floor(rng() * pool.length));
  return pool[idx];
}

export function buildRouletteStrip(crate: CrateDef, winner: SkinDef, rng: () => number = secureRandomFloat): SkinDef[] {
  const pool = crate.skinIds.map((id) => SKIN_BY_ID[id]).filter((s): s is SkinDef => Boolean(s));
  const strip: SkinDef[] = [];
  for (let i = 0; i < ROULETTE_STRIP_LEN; i++) {
    if (i === ROULETTE_WINNER_INDEX) {
      strip.push(winner);
    } else {
      // Sample authentically from the crate's own pool so odds visually match the real case!
      strip.push(pickSkinFromCrate(crate, rng) || pool[Math.floor(rng() * pool.length)]);
    }
  }
  return strip;
}

export function purchaseSkinAtomic(
  profile: PlayerProfile,
  skinId: string
): { nextProfile: PlayerProfile; error?: string; skin?: SkinDef } {
  const skin = SKIN_BY_ID[skinId];
  if (!skin) return { nextProfile: profile, error: 'Skin not found.' };
  const owned = new Set(profile.unlockedSkinIds ?? []);
  if (skin.isDefault || owned.has(skin.id)) {
    return { nextProfile: profile, error: `${skin.name} is already owned.` };
  }
  if (profile.credits < skin.price) {
    return { nextProfile: profile, error: `Need ${skin.price - profile.credits} more Credits for ${skin.name}.` };
  }
  owned.add(skin.id);
  return {
    nextProfile: {
      ...profile,
      credits: profile.credits - skin.price,
      unlockedSkinIds: Array.from(owned),
      updatedAt: Date.now()
    },
    skin
  };
}

export function rollCratesAtomic(
  profile: PlayerProfile,
  crateId: CrateTier,
  count: 1 | 5 | 10,
  rng: () => number = secureRandomFloat
): {
  nextProfile: PlayerProfile;
  outcomes: CrateRollOutcome[];
  totalCost: number;
  totalRefund: number;
  error?: string;
} {
  const crate = CRATE_BY_ID[crateId];
  if (!crate) return { nextProfile: profile, outcomes: [], totalCost: 0, totalRefund: 0, error: 'Case not found.' };
  const totalCost = getCrateBundlePrice(crate, count);
  if (profile.credits < totalCost) {
    return {
      nextProfile: profile,
      outcomes: [],
      totalCost,
      totalRefund: 0,
      error: `Need ${totalCost - profile.credits} more Credits to open ${count}× ${crate.name}.`
    };
  }

  const owned = new Set(profile.unlockedSkinIds ?? []);
  const outcomes: CrateRollOutcome[] = [];
  let totalRefund = 0;

  for (let i = 0; i < count; i++) {
    const skin = pickSkinFromCrate(crate, rng);
    const isDuplicate = owned.has(skin.id);
    const refundCredits = isDuplicate ? Math.round(skin.price * DUPLICATE_SALVAGE_RATIO) : 0;
    if (!isDuplicate) owned.add(skin.id);
    totalRefund += refundCredits;
    outcomes.push({
      skin,
      isDuplicate,
      refundCredits,
      reelStrip: buildRouletteStrip(crate, skin, rng),
      winnerIndex: ROULETTE_WINNER_INDEX
    });
  }

  const nextProfile: PlayerProfile = {
    ...profile,
    credits: profile.credits - totalCost + totalRefund,
    unlockedSkinIds: Array.from(owned),
    crateOpenCount: (profile.crateOpenCount ?? 0) + count,
    updatedAt: Date.now()
  };

  return { nextProfile, outcomes, totalCost, totalRefund };
}
