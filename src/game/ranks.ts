/**
 * Complete MECHFORGE Competitive Rank System (Local Profile Rating)
 * - 6 distinct rank tiers with divisions III / II / I (and APEX pinnacle tier).
 * - Preserves existing rating thresholds:
 *     PROTOTYPE: <1050, BRONZE: 1050-1199, STEEL: 1200-1379,
 *     COBALT: 1380-1599, TITANIUM: 1600-1849, APEX: 1850+
 */

export type RankTierId = 'prototype' | 'bronze' | 'steel' | 'cobalt' | 'titanium' | 'apex';

export interface RankTierDef {
  id: RankTierId;
  name: string;
  minRating: number;
  maxRating: number; // exclusive upper bound (9999 for apex)
  color: string;
  glow: string;
  metalPrimary: string;
  metalSecondary: string;
  accent: string;
  hasDivisions: boolean;
}

export interface RankInfo {
  tier: RankTierDef;
  division: 'III' | 'II' | 'I' | '';
  fullLabel: string;
  rating: number;
  tierMin: number;
  tierMax: number;
  nextTier: RankTierDef | null;
  ratingToNext: number;
  progressPct: number; // 0..100 within current tier
}

export const RANK_TIERS: RankTierDef[] = [
  {
    id: 'prototype',
    name: 'Prototype',
    minRating: 800,
    maxRating: 1050,
    color: '#9aa8b8',
    glow: 'rgba(154, 168, 184, 0.35)',
    metalPrimary: '#6b7785',
    metalSecondary: '#3b444f',
    accent: '#c8d4e0',
    hasDivisions: true
  },
  {
    id: 'bronze',
    name: 'Bronze',
    minRating: 1050,
    maxRating: 1200,
    color: '#d98c4a',
    glow: 'rgba(217, 140, 74, 0.42)',
    metalPrimary: '#b86c32',
    metalSecondary: '#593317',
    accent: '#f0b878',
    hasDivisions: true
  },
  {
    id: 'steel',
    name: 'Steel',
    minRating: 1200,
    maxRating: 1380,
    color: '#b8cce0',
    glow: 'rgba(184, 204, 224, 0.45)',
    metalPrimary: '#9cb3c9',
    metalSecondary: '#3d4d5e',
    accent: '#e2f0ff',
    hasDivisions: true
  },
  {
    id: 'cobalt',
    name: 'Cobalt',
    minRating: 1380,
    maxRating: 1600,
    color: '#4fc3f7',
    glow: 'rgba(56, 189, 248, 0.5)',
    metalPrimary: '#2088d8',
    metalSecondary: '#112e54',
    accent: '#8cf0ff',
    hasDivisions: true
  },
  {
    id: 'titanium',
    name: 'Titanium',
    minRating: 1600,
    maxRating: 1850,
    color: '#c084fc',
    glow: 'rgba(192, 132, 252, 0.52)',
    metalPrimary: '#8b5cf6',
    metalSecondary: '#2d1c4d',
    accent: '#e9d5ff',
    hasDivisions: true
  },
  {
    id: 'apex',
    name: 'Apex',
    minRating: 1850,
    maxRating: 2600,
    color: '#fbbf24',
    glow: 'rgba(251, 191, 36, 0.65)',
    metalPrimary: '#f59e0b',
    metalSecondary: '#382209',
    accent: '#fff3a8',
    hasDivisions: false
  }
];

export function getRankTier(rating: number): RankTierDef {
  for (let i = RANK_TIERS.length - 1; i >= 0; i--) {
    if (rating >= RANK_TIERS[i].minRating) return RANK_TIERS[i];
  }
  return RANK_TIERS[0];
}

export function getRankInfo(rating: number): RankInfo {
  const safeRating = Math.max(800, Math.round(rating));
  const tierIdx = (() => {
    for (let i = RANK_TIERS.length - 1; i >= 0; i--) {
      if (safeRating >= RANK_TIERS[i].minRating) return i;
    }
    return 0;
  })();
  const tier = RANK_TIERS[tierIdx];
  const nextTier = tierIdx < RANK_TIERS.length - 1 ? RANK_TIERS[tierIdx + 1] : null;
  const span = Math.max(1, tier.maxRating - tier.minRating);
  const offset = Math.max(0, Math.min(span, safeRating - tier.minRating));
  const pct = nextTier ? Math.round((offset / span) * 100) : Math.min(100, Math.round((offset / span) * 100));

  let division: RankInfo['division'] = '';
  if (tier.hasDivisions) {
    const third = offset / span;
    division = third >= 0.666 ? 'I' : third >= 0.333 ? 'II' : 'III';
  }
  const fullLabel = division ? `${tier.name} ${division}` : tier.name;

  return {
    tier,
    division,
    fullLabel,
    rating: safeRating,
    tierMin: tier.minRating,
    tierMax: tier.maxRating,
    nextTier,
    ratingToNext: nextTier ? Math.max(0, nextTier.minRating - safeRating) : 0,
    progressPct: Math.max(0, Math.min(100, pct))
  };
}

export function didRankUp(prevRating: number, nextRating: number): { rankedUp: boolean; prev: RankInfo; next: RankInfo } {
  const prev = getRankInfo(prevRating);
  const next = getRankInfo(nextRating);
  const tierUp = RANK_TIERS.findIndex((t) => t.id === next.tier.id) > RANK_TIERS.findIndex((t) => t.id === prev.tier.id);
  const divOrder = { '': 0, III: 1, II: 2, I: 3 };
  const divUp = next.tier.id === prev.tier.id && divOrder[next.division] > divOrder[prev.division];
  return { rankedUp: tierUp || divUp, prev, next };
}
