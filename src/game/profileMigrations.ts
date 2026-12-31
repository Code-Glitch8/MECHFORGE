import { STARTER_UNLOCKED_IDS } from './catalog';
import { DEFAULT_SKIN_IDS, SKIN_BY_ID, defaultSkinIdFor } from './skins';
import { defaultKeyBindings, ensureAbilitySlots } from './stats';
import type { PlayerProfile, RobotDesign } from './types';

export const CURRENT_PROFILE_VERSION = 3;

export function migrateRobotDesign(robot: RobotDesign): RobotDesign {
  const validPartUids = new Set(robot.parts.map((p) => p.uid));
  const nextSkinMap: Record<string, string> = {};
  if (robot.partSkinIds && typeof robot.partSkinIds === 'object') {
    for (const [uid, skinId] of Object.entries(robot.partSkinIds)) {
      if (!validPartUids.has(uid) || typeof skinId !== 'string') continue;
      const part = robot.parts.find((p) => p.uid === uid);
      const skin = SKIN_BY_ID[skinId];
      if (part && skin && skin.componentId === part.componentId) {
        nextSkinMap[uid] = skinId;
      }
    }
  }
  // Ensure every installed part has a valid skin ID (defaulting smoothly to Factory Issue)
  for (const part of robot.parts) {
    if (!nextSkinMap[part.uid]) {
      nextSkinMap[part.uid] = defaultSkinIdFor(part.componentId);
    }
  }
  return {
    ...robot,
    partSkinIds: nextSkinMap,
    abilitySlots: ensureAbilitySlots(robot)
  };
}

/**
 * Safely upgrades v1/v2 encrypted profiles to v3 without losing Credits, robots,
 * unlocked components, match history, achievements, friends, or settings.
 */
export function migrateProfile(raw: PlayerProfile, fallbackSettings: PlayerProfile['settings']): PlayerProfile {
  const unlockedParts = Array.from(new Set([...STARTER_UNLOCKED_IDS, ...(raw.unlockedParts ?? [])]));
  const rawSkins = Array.isArray(raw.unlockedSkinIds) ? raw.unlockedSkinIds.filter((id) => typeof id === 'string' && Boolean(SKIN_BY_ID[id])) : [];
  const unlockedSkinIds = Array.from(new Set([...DEFAULT_SKIN_IDS, ...rawSkins]));
  const robots = (raw.robots ?? []).map(migrateRobotDesign);
  const settings = raw.settings?.keybindings
    ? { ...fallbackSettings, ...raw.settings }
    : { ...fallbackSettings, ...(raw.settings ?? {}), keybindings: defaultKeyBindings() };

  return {
    ...raw,
    profileVersion: CURRENT_PROFILE_VERSION,
    unlockedParts,
    unlockedSkinIds,
    crateOpenCount: Math.max(0, Math.floor(Number(raw.crateOpenCount) || 0)),
    robots,
    settings,
    savedBlueprints: (raw.savedBlueprints ?? []).map((bp) => ({
      ...bp,
      design: migrateRobotDesign(bp.design)
    })),
    updatedAt: Date.now()
  };
}
