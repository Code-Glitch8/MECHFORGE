import { COMPONENT_BY_ID, COMPONENTS, getComponent } from './catalog';
import type {
  AbilityDef,
  AbilitySlotAssignments,
  CompatibilityWarning,
  ComponentCategory,
  ComponentDef,
  ComputedModifiers,
  InstalledPart,
  KeyBindings,
  RobotDesign,
  RobotStats,
  SlotRole
} from './types';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function defaultKeyBindings(): KeyBindings {
  return {
    forward: 'KeyW',
    backward: 'KeyS',
    left: 'KeyA',
    right: 'KeyD',
    primary: 'Mouse0',
    secondary: 'Mouse2',
    jump: 'Space',
    boost: 'ShiftLeft',
    ability1: 'KeyQ',
    ability2: 'KeyE',
    ability3: 'KeyR',
    ability4: 'KeyF'
  };
}

export function formatKeyCode(code: string): string {
  if (code === 'Mouse0') return 'LMB';
  if (code === 'Mouse2') return 'RMB';
  if (code === 'Space') return 'SPACE';
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code === 'ShiftLeft' || code === 'ShiftRight') return 'SHIFT';
  return code.toUpperCase();
}

export function defaultTuningFor(component: ComponentDef): Record<string, number> {
  const out: Record<string, number> = {};
  for (const spec of component.tuningSpecs) out[spec.key] = spec.defaultValue;
  return out;
}

export function getTuningVal(part: InstalledPart, key: string, fallback = 50): number {
  const val = part.tuning?.[key];
  return typeof val === 'number' && !Number.isNaN(val) ? val : fallback;
}

export function getLocalRankLabel(rating: number): string {
  if (rating >= 1850) return 'APEX TIER (LOCAL)';
  if (rating >= 1600) return 'TITANIUM (LOCAL)';
  if (rating >= 1380) return 'COBALT (LOCAL)';
  if (rating >= 1200) return 'STEEL (LOCAL)';
  if (rating >= 1050) return 'BRONZE (LOCAL)';
  return 'PROTOTYPE (LOCAL)';
}

export function getRegisteredAbilities(design: RobotDesign): AbilityDef[] {
  const seen = new Set<string>();
  const list: AbilityDef[] = [];
  for (const p of design.parts) {
    const def = COMPONENT_BY_ID[p.componentId];
    if (def?.abilityDef && !seen.has(def.abilityDef.id)) {
      seen.add(def.abilityDef.id);
      list.push(def.abilityDef);
    }
  }
  return list;
}

export function ensureAbilitySlots(design: RobotDesign): AbilitySlotAssignments {
  const avail = getRegisteredAbilities(design);
  const availIds = new Set(avail.map((a) => a.id));
  const current: AbilitySlotAssignments = {
    slot1: design.abilitySlots?.slot1 && availIds.has(design.abilitySlots.slot1) ? design.abilitySlots.slot1 : null,
    slot2: design.abilitySlots?.slot2 && availIds.has(design.abilitySlots.slot2) ? design.abilitySlots.slot2 : null,
    slot3: design.abilitySlots?.slot3 && availIds.has(design.abilitySlots.slot3) ? design.abilitySlots.slot3 : null,
    slot4: design.abilitySlots?.slot4 && availIds.has(design.abilitySlots.slot4) ? design.abilitySlots.slot4 : null
  };
  const assigned = new Set(Object.values(current).filter(Boolean) as string[]);
  const keys: (keyof AbilitySlotAssignments)[] = ['slot1', 'slot2', 'slot3', 'slot4'];
  for (const ab of avail) {
    if (assigned.has(ab.id)) continue;
    const empty = keys.find((k) => !current[k]);
    if (!empty) break;
    current[empty] = ab.id;
    assigned.add(ab.id);
  }
  return current;
}

export function computeRobotStats(design: RobotDesign): RobotStats {
  const chassis = getComponent(design.chassisId);
  const warnings: CompatibilityWarning[] = [];

  // Unified capped stat modifier accumulator
  const modCounts: Record<string, number> = {};
  let rawSpeedMult = 0;
  let rawMaxSpeedAdd = 0;
  let rawAccelMult = 0;
  let rawTurnMult = 0;
  let rawAirHandlingMult = 0;
  let rawStabilityAdd = 0;
  let rawArmorMult = 0;
  let rawDamageResist = 0;
  let rawSpreadMult = 0;
  let rawAimAssist = 0;
  let rawRecoilMult = 0;
  let rawEnergyCapAdd = 0;
  let rawEnergyRegenMult = 0;
  let rawEnergyCostMult = 0;
  let rawCoolingAdd = 0;
  let rawHeatGenMult = 0;
  let rawRadarAdd = 0;
  let rawRepairMult = 0;
  let rawAbCdMult = 0;
  let rawAbEnMult = 0;

  let totalMass = chassis.weight;
  const maxMass = chassis.maxWeight ?? 180;
  let coreDurability = chassis.durability;
  let maxShield = 0;
  let energyCapacity = chassis.baseEnergy ?? 110;
  let energyConsumption = chassis.energyCost;
  let heatGeneration = chassis.heatGeneration;
  let coolingEfficiency = chassis.coolingCapacity ?? 28;
  let movementSpeed = 0;
  let acceleration = 0;
  let turningSpeed = 0;
  let stability = 50;
  let jumpPower = 0;
  let flightCapability = 0;
  let flightCeiling = 0;
  let detectionRange = 0;
  let dpsEstimate = 0;
  let damageReduction = 0;
  let repairPower = 0;
  let totalPrice = chassis.price;
  let hasMovement = false;
  let hasWeapon = false;
  let hasRadar = false;
  let canFly = false;
  let canHover = false;
  let isAmphibious = false;
  let hasMagnetic = false;
  let terrainBonus: string | null = null;
  let movementKind = 'none';
  let enhancementCount = 0;
  let utilityScore = 0;
  let meleeScore = 0;
  let rangedScore = 0;

  // Chassis tuning
  const chassisPart = design.parts.find((p) => p.slotRole === 'chassis');
  if (chassisPart) {
    const rein = getTuningVal(chassisPart, 'reinforcement', getTuningVal(chassisPart, 'armour_allocation', 50));
    const coreBias = getTuningVal(chassisPart, 'core_energy', getTuningVal(chassisPart, 'energy_allocation', getTuningVal(chassisPart, 'core_output', 50)));
    const coolBias = getTuningVal(chassisPart, 'cooling_allocation', getTuningVal(chassisPart, 'cooling_distribution', 50));
    coreDurability += (rein - 50) * 2.2;
    totalMass += (rein - 50) * 0.25;
    energyCapacity += (coreBias - 50) * 0.9;
    heatGeneration += Math.max(0, (coreBias - 50) * 0.08);
    coolingEfficiency += (coolBias - 50) * 0.24;
  }

  for (const part of design.parts) {
    if (part.slotRole === 'chassis') continue;
    const def = COMPONENT_BY_ID[part.componentId];
    if (!def) continue;

    totalPrice += def.price;
    totalMass += def.weight;
    coreDurability += def.durability * 0.45;
    energyConsumption += def.energyCost;
    if (def.energyOutput) energyCapacity += def.energyOutput;
    heatGeneration += def.heatGeneration;
    if (def.coolingCapacity) coolingEfficiency += def.coolingCapacity;
    if (def.detectionRange) {
      detectionRange = Math.max(detectionRange, def.detectionRange);
      hasRadar = true;
    }
    if (def.damageReduction) damageReduction += def.damageReduction;
    if (def.repairAmount) repairPower += def.repairAmount;

    // Track Pilot Enhancement module stacking limits (max 2 of identical module)
    if (def.category === 'enhancement') {
      enhancementCount++;
      modCounts[def.id] = (modCounts[def.id] ?? 0) + 1;
      if (modCounts[def.id] > 2) {
        warnings.push({
          severity: 'error',
          code: 'MOD_STACK_LIMIT',
          message: `Stack limit exceeded for ${def.name} (max 2 identical modules).`,
          fixHint: 'Remove the extra duplicate module.'
        });
      }
    }

    // Apply component stat modifiers with tuning influence
    if (def.statModifiers) {
      const m = def.statModifiers;
      const spec = def.tuningSpecs[0];
      const tuneScale = spec ? 0.72 + (getTuningVal(part, spec.key, spec.defaultValue) / 100) * 0.56 : 1;
      rawSpeedMult += (m.speedMult ?? 0) * tuneScale;
      rawMaxSpeedAdd += (m.maxSpeedAdd ?? 0) * tuneScale;
      rawAccelMult += (m.accelMult ?? 0) * tuneScale;
      rawTurnMult += (m.turnMult ?? 0) * tuneScale;
      rawAirHandlingMult += (m.airHandlingMult ?? 0) * tuneScale;
      rawStabilityAdd += (m.stabilityAdd ?? 0) * tuneScale;
      rawArmorMult += (m.armorMult ?? 0) * tuneScale;
      rawDamageResist += (m.damageResistAdd ?? 0) * tuneScale;
      rawSpreadMult += (m.spreadMult ?? 0) * tuneScale;
      rawAimAssist += (m.aimAssist ?? 0) * tuneScale;
      rawRecoilMult += (m.recoilMult ?? 0) * tuneScale;
      rawEnergyCapAdd += (m.energyCapacityAdd ?? 0) * (tuneScale - 1); // base output already added above
      rawEnergyRegenMult += (m.energyRegenMult ?? 0) * tuneScale;
      rawEnergyCostMult += (m.energyCostMult ?? 0) * tuneScale;
      rawCoolingAdd += (m.coolingAdd ?? 0) * (tuneScale - 1);
      rawHeatGenMult += (m.heatGenMult ?? 0) * tuneScale;
      rawRadarAdd += (m.radarRangeAdd ?? 0) * tuneScale;
      rawRepairMult += (m.repairMult ?? 0) * tuneScale;
      rawAbCdMult += (m.abilityCooldownMult ?? 0) * tuneScale;
      rawAbEnMult += (m.abilityEnergyMult ?? 0) * tuneScale;
    }

    if (def.category === 'movement') {
      hasMovement = true;
      movementKind = def.id;
      const spdT = getTuningVal(part, 'max_speed', getTuningVal(part, 'stride_length', getTuningVal(part, 'thrust_output', getTuningVal(part, 'step_frequency', 55))));
      const accT = getTuningVal(part, 'acceleration', getTuningVal(part, 'directional_response', 55));
      const trnT = getTuningVal(part, 'turning_response', getTuningVal(part, 'turning_speed', getTuningVal(part, 'turning_grip', 55)));
      const stbT = getTuningVal(part, 'stability_preference', getTuningVal(part, 'traction', getTuningVal(part, 'magnetic_grip', 60)));

      movementSpeed = Math.max(movementSpeed, (def.speed ?? 12) * (0.85 + spdT * 0.003));
      acceleration = Math.max(acceleration, (def.acceleration ?? 18) * (0.85 + accT * 0.003));
      turningSpeed = Math.max(turningSpeed, (def.turning ?? 3.2) * (0.85 + trnT * 0.003));
      stability = Math.max(stability, (def.stability ?? 55) + (stbT - 50) * 0.25);
      jumpPower = Math.max(jumpPower, def.jumpPower ?? (def.capabilities.includes('legged') ? 8 : 4.5));

      if (def.capabilities.includes('flight')) {
        canFly = true;
        flightCapability = Math.max(flightCapability, def.flightLift ?? 80);
        flightCeiling = Math.max(flightCeiling, def.flightCeiling ?? 28);
      }
      if (def.capabilities.includes('hover')) {
        canHover = true;
        flightCapability = Math.max(flightCapability, 44);
      }
      if (def.capabilities.includes('amphibious')) isAmphibious = true;
      if (def.capabilities.includes('magnetic_lock')) hasMagnetic = true;
      if (def.terrainBonus) terrainBonus = def.terrainBonus;
    }

    if (def.category === 'weapon') {
      hasWeapon = true;
      const freqT = getTuningVal(part, 'firing_frequency', getTuningVal(part, 'pulse_frequency', getTuningVal(part, 'attack_interval', 55)));
      const pwrT = getTuningVal(part, 'energy_per_shot', getTuningVal(part, 'projectile_strength', getTuningVal(part, 'impact_strength', 55)));
      const rawDmg = (def.damage ?? 20) * (0.84 + pwrT * 0.0035);
      const effCd = Math.max(0.28, (def.cooldown ?? 1.2) * (1.2 - freqT * 0.004));
      const dps = rawDmg / effCd;
      dpsEstimate += dps;
      if (def.isMelee) meleeScore += dps;
      else rangedScore += dps;
    }

    if (def.category === 'defence') {
      if (def.armorBonus) coreDurability += def.armorBonus;
      if (def.shieldStrength) {
        const strT = getTuningVal(part, 'shield_strength', getTuningVal(part, 'panel_capacity', getTuningVal(part, 'energy_allocation', 60)));
        maxShield += def.shieldStrength * (0.82 + strT * 0.0036);
      }
      utilityScore += 10;
    }

    if (def.category === 'utility' || def.category === 'sensor' || def.category === 'special') {
      if (def.shieldStrength) maxShield += def.shieldStrength;
      if (def.id === 'micro_generator') {
        const outT = getTuningVal(part, 'energy_output', 65);
        energyCapacity += (outT - 50) * 0.7;
        heatGeneration += (outT - 50) * 0.08;
      }
      if (def.id === 'coolant_loop') {
        const coolT = getTuningVal(part, 'cooling_capacity', 65);
        coolingEfficiency += (coolT - 50) * 0.35;
      }
      utilityScore += 18;
    }

    // Mount compatibility check
    const mount = chassis.mountPoints?.find((m) => m.id === part.mountId);
    if (mount) {
      if (part.slotRole !== 'aux' && !mount.accepts.some((a) => def.compatibleMounts.includes(a))) {
        warnings.push({
          severity: 'error',
          code: 'INCOMPATIBLE_MOUNT',
          message: `Incompatible attachment point: ${def.name} cannot fit ${mount.label}.`,
          fixHint: 'Move it to a matching hardpoint or universal rail.'
        });
      }
      if (def.size === 'heavy' && mount.size === 'light') {
        warnings.push({
          severity: 'error',
          code: 'MOUNT_SIZE',
          message: `Chassis cannot support ${def.name} on ${mount.label}.`,
          fixHint: 'Switch to a larger chassis or move the module to a heavy hardpoint.'
        });
      }
    }
  }

  // Enforce strict hard caps on all stacked stat modifiers
  const modifiers: ComputedModifiers = {
    speedMult: clamp(1 + rawSpeedMult, 0.7, 1.45),
    accelMult: clamp(1 + rawAccelMult, 0.65, 1.55),
    turnMult: clamp(1 + rawTurnMult, 0.65, 1.55),
    airHandlingMult: clamp(1 + rawAirHandlingMult, 0.75, 1.6),
    armorMult: clamp(1 + rawArmorMult, 0.75, 1.45),
    damageResist: clamp(damageReduction + rawDamageResist, 0, 0.48),
    spreadMult: clamp(1 + rawSpreadMult, 0.45, 1.3),
    aimAssist: clamp(rawAimAssist, 0, 0.45),
    recoilMult: clamp(1 + rawRecoilMult, 0.4, 1.25),
    energyRegenMult: clamp(1 + rawEnergyRegenMult, 0.7, 1.6),
    energyCostMult: clamp(1 + rawEnergyCostMult, 0.62, 1.35),
    coolingBonus: clamp(rawCoolingAdd, -15, 80),
    radarRangeAdd: clamp(rawRadarAdd, 0, 45),
    repairMult: clamp(1 + rawRepairMult, 0.75, 1.65),
    abilityCooldownMult: clamp(1 + rawAbCdMult, 0.65, 1.25),
    abilityEnergyMult: clamp(1 + rawAbEnMult, 0.65, 1.25)
  };

  coreDurability *= modifiers.armorMult;
  energyCapacity = Math.max(40, energyCapacity + rawEnergyCapAdd);
  coolingEfficiency = Math.max(10, coolingEfficiency + modifiers.coolingBonus);
  heatGeneration = Math.max(1, heatGeneration * clamp(1 + rawHeatGenMult, 0.65, 1.4));
  energyConsumption = Math.max(0, energyConsumption * modifiers.energyCostMult);
  detectionRange = hasRadar ? detectionRange + modifiers.radarRangeAdd : 0;

  // Mass ratio impact
  const massRatio = totalMass / Math.max(60, maxMass);
  const weightPenalty = massRatio > 1 ? Math.max(0.35, 1 - (massRatio - 1) * 1.45) : clamp(1.16 - massRatio * 0.22, 0.86, 1.16);
  movementSpeed = (movementSpeed + rawMaxSpeedAdd) * weightPenalty * modifiers.speedMult;
  acceleration *= weightPenalty * weightPenalty * modifiers.accelMult;
  turningSpeed *= Math.sqrt(weightPenalty) * modifiers.turnMult;
  stability = clamp(stability + rawStabilityAdd, 10, 100);

  if (chassis.capabilities.includes('aero_chassis') && canFly) {
    flightCapability = clamp(flightCapability + 15, 0, 100);
    movementSpeed *= 1.06;
  }

  const energyNet = energyCapacity - energyConsumption;
  const energyRegen = (14 + energyCapacity * 0.14) * modifiers.energyRegenMult;
  const structuralBalance = clamp(Math.round(100 - Math.abs(massRatio - 0.72) * 85 - (energyNet < 0 ? 25 : 0)), 10, 100);

  // Explicit validation warnings
  if (!hasMovement) {
    warnings.push({
      severity: 'error',
      code: 'NO_MOVEMENT',
      message: 'No movement system installed.',
      fixHint: 'Equip wheels, legs, treads, hover skirt, or flight thrusters.'
    });
  }
  if (!hasWeapon) {
    warnings.push({
      severity: 'error',
      code: 'NO_WEAPON',
      message: 'No combat module installed.',
      fixHint: 'Equip at least one weapon before entering an arena.'
    });
  }
  if (totalMass > maxMass) {
    warnings.push({
      severity: 'error',
      code: 'OVERWEIGHT',
      message: `Chassis cannot support this weight: ${Math.round(totalMass)}t / ${maxMass}t limit.`,
      fixHint: 'Swap to lighter modules or a heavier chassis (Bulwark / Siege).'
    });
  } else if (massRatio > 0.9) {
    warnings.push({
      severity: 'warning',
      code: 'NEAR_WEIGHT_CAP',
      message: `Near weight ceiling (${Math.round(massRatio * 100)}%). Acceleration reduced.`,
      fixHint: 'Trim weight slightly to regain responsiveness.'
    });
  }
  if (energyNet < 0) {
    warnings.push({
      severity: 'error',
      code: 'ENERGY_DEFICIT',
      message: `Insufficient energy capacity (${Math.round(energyConsumption)}/${Math.round(energyCapacity)} MW).`,
      fixHint: 'Install a Micro-Generator, Reactor Efficiency Module, or lower-drain weapons.'
    });
  } else if (energyNet < 16) {
    warnings.push({
      severity: 'warning',
      code: 'ENERGY_TIGHT',
      message: `Tight energy margin (+${Math.round(energyNet)} MW). Abilities may recharge slowly.`
    });
  }
  if (heatGeneration > coolingEfficiency * 1.45) {
    warnings.push({
      severity: 'warning',
      code: 'LOW_COOLING',
      message: `Cooling requirement not met (${Math.round(heatGeneration)} heat vs ${Math.round(coolingEfficiency)} cooling).`,
      fixHint: 'Add a Coolant Loop, Heat Sink Armour, or Cooling Module.'
    });
  }
  if (enhancementCount > 3) {
    warnings.push({
      severity: 'error',
      code: 'TOO_MANY_ENHANCEMENTS',
      message: 'Maximum 3 Pilot Enhancement Modules allowed per robot.',
      fixHint: 'Remove extra enhancement modules.'
    });
  }

  const effectiveHp = coreDurability + maxShield * 1.1 + repairPower * 0.8 * modifiers.repairMult;
  const offensiveRating = clamp(Math.round(dpsEstimate * 1.18), 10, 100);
  const defensiveRating = clamp(Math.round((effectiveHp / 13.5) + modifiers.damageResist * 120 + stability * 0.2), 10, 100);
  const utilityRating = clamp(Math.round(utilityScore + (hasRadar ? 20 : 0) + (repairPower > 0 ? 18 : 0)), 10, 100);
  const availableAbilities = getRegisteredAbilities(design);

  let archetype = 'Balanced';
  if (canFly) archetype = 'Aerial';
  else if (canHover) archetype = 'Hovercraft';
  else if (meleeScore > rangedScore * 1.2) archetype = 'Brawler';
  else if (defensiveRating > 74 && movementSpeed < 17.5) archetype = 'Heavy Tank';
  else if (movementSpeed > 24.0) archetype = 'Scout';
  else if (repairPower > 12) archetype = 'Support';
  else if (design.parts.some((p) => p.componentId === 'quadruped_legs')) archetype = 'Walker';

  return {
    simple: {
      durability: clamp(Math.round(coreDurability / 11.2), 8, 100),
      speed: clamp(Math.round((movementSpeed / 31) * 100), 8, 100),
      mobility: clamp(Math.round(turningSpeed * 12 + acceleration * 1.2 + flightCapability * 0.25), 8, 100),
      attack: offensiveRating,
      defence: defensiveRating,
      energy: clamp(Math.round((energyCapacity / 230) * 100), 10, 100)
    },
    totalMass: Math.round(totalMass),
    maxMass,
    coreDurability: Math.round(coreDurability),
    maxShield: Math.round(maxShield),
    energyCapacity: Math.round(energyCapacity),
    energyConsumption: Math.round(energyConsumption),
    energyNet: Math.round(energyNet),
    energyRegen: Math.round(energyRegen * 10) / 10,
    heatGeneration: Math.round(heatGeneration * 10) / 10,
    coolingEfficiency: Math.round(coolingEfficiency * 10) / 10,
    movementSpeed: Math.round(movementSpeed * 10) / 10,
    turningSpeed: Math.round(turningSpeed * 10) / 10,
    acceleration: Math.round(acceleration * 10) / 10,
    stability: Math.round(stability),
    flightCapability: Math.round(flightCapability),
    flightCeiling: Math.round(flightCeiling),
    structuralBalance,
    offensiveRating,
    defensiveRating,
    utilityRating,
    detectionRange: Math.round(detectionRange),
    dpsEstimate: Math.round(dpsEstimate * 10) / 10,
    effectiveHp: Math.round(effectiveHp),
    jumpPower: Math.round(jumpPower * 10) / 10,
    canFly,
    canHover,
    isAmphibious,
    hasMagnetic,
    hasRadar,
    terrainBonus,
    movementKind,
    modifiers,
    availableAbilities,
    totalPrice,
    warnings,
    isValid: !warnings.some((w) => w.severity === 'error'),
    archetype
  };
}

export function isPartCompatible(def: ComponentDef, design: RobotDesign): { ok: boolean; reason?: string } {
  const chassis = getComponent(design.chassisId);
  if (def.category === 'chassis' || def.category === 'movement' || def.category === 'enhancement') {
    return { ok: true };
  }
  const accepts = chassis.mountPoints?.some((m) => m.accepts.some((a) => def.compatibleMounts.includes(a)));
  if (!accepts) return { ok: false, reason: 'Incompatible attachment point' };
  return { ok: true };
}

export function getRecommendedParts(design: RobotDesign, category: ComponentCategory, unlockedIds: string[]): string[] {
  const chassis = getComponent(design.chassisId);
  const stats = computeRobotStats(design);
  const pool = COMPONENTS.filter((c) => c.category === category && unlockedIds.includes(c.id));

  const scored = pool.map((c) => {
    let score = 0;
    if (category === 'movement') {
      if (chassis.capabilities.includes('aero_chassis') && (c.capabilities.includes('flight') || c.capabilities.includes('hover'))) score += 50;
      if (chassis.capabilities.includes('heavy_chassis') && (c.id === 'tank_treads' || c.id === 'quadruped_legs')) score += 45;
      if (chassis.capabilities.includes('walker_chassis') && c.capabilities.includes('legged')) score += 45;
      if (chassis.capabilities.includes('light_chassis') && (c.speed ?? 0) >= 17) score += 40;
    }
    if (category === 'utility' && stats.energyNet < 25 && c.energyOutput) score += 60;
    if (category === 'utility' && stats.heatGeneration > stats.coolingEfficiency && c.coolingCapacity) score += 55;
    if (category === 'enhancement') {
      if (stats.heatGeneration > stats.coolingEfficiency && c.id === 'cooling_module') score += 50;
      if (stats.energyNet < 25 && c.id === 'reactor_efficiency_module') score += 50;
      if (stats.archetype === 'Heavy Tank' && c.id === 'defense_module') score += 45;
      if (stats.archetype === 'Scout' && c.id === 'speed_module') score += 45;
    }
    score += c.rarity === 'legendary' ? 8 : c.rarity === 'epic' ? 5 : 2;
    return { id: c.id, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, 3).map((s) => s.id);
}

export function createInstalledPart(
  componentId: string,
  slotRole: SlotRole,
  mountId: string,
  mirror = false
): InstalledPart {
  const def = getComponent(componentId);
  return {
    uid: `${slotRole}_${componentId}_${Math.random().toString(36).slice(2, 7)}`,
    componentId,
    mountId,
    slotRole,
    offset: [0, 0, 0],
    rotation: [0, 0, 0],
    mirror,
    tuning: defaultTuningFor(def)
  };
}

export function equipPartOnDesign(
  design: RobotDesign,
  componentId: string,
  targetSlotRole?: SlotRole
): RobotDesign {
  const def = getComponent(componentId);
  const next: RobotDesign = {
    ...design,
    updatedAt: Date.now(),
    parts: design.parts.map((p) => ({ ...p, offset: [...p.offset], rotation: [...p.rotation], tuning: { ...p.tuning } })),
    partSkinIds: { ...(design.partSkinIds ?? {}) },
    abilitySlots: { ...(design.abilitySlots ?? { slot1: null, slot2: null, slot3: null, slot4: null }) }
  };

  if (def.category === 'chassis') {
    next.chassisId = def.id;
    const idx = next.parts.findIndex((p) => p.slotRole === 'chassis');
    const cp = createInstalledPart(def.id, 'chassis', 'core');
    if (idx >= 0) {
      const oldUid = next.parts[idx].uid;
      if (next.partSkinIds?.[oldUid]) delete next.partSkinIds[oldUid];
      next.parts[idx] = cp;
    } else next.parts.unshift(cp);
    next.abilitySlots = ensureAbilitySlots(next);
    return next;
  }

  let role: SlotRole = targetSlotRole ?? 'primary';
  let mountId = 'primary';

  if (def.category === 'movement') { role = 'movement'; mountId = 'movement'; }
  else if (def.category === 'weapon') {
    role = targetSlotRole === 'secondary' ? 'secondary' : 'primary';
    mountId = role;
  } else if (def.category === 'defence') { role = 'defence'; mountId = 'defence'; }
  else if (def.category === 'sensor') { role = 'sensor'; mountId = 'sensor'; }
  else if (def.category === 'utility') { role = 'utility'; mountId = 'utility'; }
  else if (def.category === 'special') { role = 'special'; mountId = 'special'; }
  else if (def.category === 'enhancement') { role = 'enhancement'; mountId = 'enhancement'; }

  const newPart = createInstalledPart(def.id, role, mountId);
  const existingIdx = next.parts.findIndex((p) => p.slotRole === role);
  if (existingIdx >= 0) {
    const oldUid = next.parts[existingIdx].uid;
    if (next.partSkinIds?.[oldUid]) delete next.partSkinIds[oldUid];
    next.parts[existingIdx] = newPart;
  } else next.parts.push(newPart);

  next.abilitySlots = ensureAbilitySlots(next);
  return next;
}

export function generateQuickBuild(unlockedIds: string[]): RobotDesign {
  const pick = (cat: ComponentCategory) => {
    const pool = COMPONENTS.filter((c) => c.category === cat && unlockedIds.includes(c.id));
    if (pool.length === 0) return COMPONENTS.find((c) => c.category === cat)!.id;
    return pool[Math.floor(Math.random() * pool.length)].id;
  };
  const palettes = [
    ['#2f3c4c', '#53687e', '#e69d1e'],
    ['#2a3533', '#49635c', '#48b89f'],
    ['#36343d', '#5c555f', '#e06e3e'],
    ['#263442', '#4c657c', '#38bdf8'],
    ['#3a3228', '#685b49', '#e5be4f']
  ];
  const pal = palettes[Math.floor(Math.random() * palettes.length)];
  const chassisId = pick('chassis');
  const chassis = getComponent(chassisId);

  let movPool = COMPONENTS.filter((c) => c.category === 'movement' && unlockedIds.includes(c.id));
  if (chassis.capabilities.includes('aero_chassis')) {
    const air = movPool.filter((m) => m.capabilities.includes('flight') || m.capabilities.includes('hover'));
    if (air.length) movPool = air;
  } else if (chassis.capabilities.includes('heavy_chassis')) {
    const heavy = movPool.filter((m) => m.id === 'tank_treads' || m.id === 'quadruped_legs' || m.id === 'bipedal_legs');
    if (heavy.length) movPool = heavy;
  }
  const movId = movPool[Math.floor(Math.random() * movPool.length)]?.id ?? 'bipedal_legs';

  const design: RobotDesign = {
    id: `bot_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    name: `FORGE-${Math.floor(100 + Math.random() * 899)}`,
    primaryColor: pal[0],
    secondaryColor: pal[1],
    accentColor: pal[2],
    chassisId,
    parts: [
      createInstalledPart(chassisId, 'chassis', 'core'),
      createInstalledPart(movId, 'movement', 'movement'),
      createInstalledPart(pick('weapon'), 'primary', 'primary'),
      createInstalledPart(pick('weapon'), 'secondary', 'secondary'),
      createInstalledPart(pick('defence'), 'defence', 'defence'),
      createInstalledPart(pick('sensor'), 'sensor', 'sensor'),
      createInstalledPart(unlockedIds.includes('micro_generator') ? 'micro_generator' : pick('utility'), 'utility', 'utility'),
      createInstalledPart(pick('special'), 'special', 'special'),
      createInstalledPart(pick('enhancement'), 'enhancement', 'enhancement')
    ],
    abilitySlots: { slot1: null, slot2: null, slot3: null, slot4: null },
    createdAt: Date.now(),
    updatedAt: Date.now()
  };
  design.abilitySlots = ensureAbilitySlots(design);

  const stats = computeRobotStats(design);
  if (!stats.isValid) {
    return equipPartOnDesign(
      equipPartOnDesign(design, unlockedIds.includes('balanced_frame') ? 'balanced_frame' : 'scout_frame'),
      unlockedIds.includes('micro_generator') ? 'micro_generator' : 'coolant_loop',
      'utility'
    );
  }
  return design;
}

export function exportBlueprintString(design: RobotDesign): string {
  return JSON.stringify({ format: 'MECHFORGE_BP_V2', design }, null, 2);
}

export function importBlueprintString(raw: string, unlockedIds?: string[]): { design: RobotDesign | null; warnings: string[] } {
  try {
    const parsed = JSON.parse(raw);
    const candidate = parsed?.design ?? parsed;
    if (!candidate || typeof candidate.chassisId !== 'string' || !Array.isArray(candidate.parts)) {
      return { design: null, warnings: ['Invalid blueprint JSON structure.'] };
    }
    if (!COMPONENT_BY_ID[candidate.chassisId]) {
      return { design: null, warnings: [`Unknown chassis ID: ${candidate.chassisId}`] };
    }
    // Remap legacy AI processor parts if an old blueprint is imported
    const warnings: string[] = [];
    const cleanParts: InstalledPart[] = [];
    for (const p of candidate.parts) {
      if (!p || typeof p.componentId !== 'string') continue;
      if (p.slotRole === 'processor' || !COMPONENT_BY_ID[p.componentId]) {
        if (String(p.componentId).startsWith('ai_')) {
          warnings.push(`Replaced legacy module "${p.componentId}" with Speed Module.`);
          cleanParts.push(createInstalledPart('speed_module', 'enhancement', 'enhancement'));
        } else {
          warnings.push(`Skipped unknown component "${p.componentId}".`);
        }
        continue;
      }
      if (unlockedIds && !unlockedIds.includes(p.componentId)) {
        warnings.push(`Component "${COMPONENT_BY_ID[p.componentId].name}" is not yet unlocked on this profile.`);
      }
      cleanParts.push(p);
    }

    const design: RobotDesign = {
      id: `imp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      name: String(candidate.name || 'IMPORTED MECH').slice(0, 28),
      description: candidate.description ? String(candidate.description).slice(0, 200) : undefined,
      primaryColor: typeof candidate.primaryColor === 'string' ? candidate.primaryColor : '#2b394a',
      secondaryColor: typeof candidate.secondaryColor === 'string' ? candidate.secondaryColor : '#536a82',
      accentColor: typeof candidate.accentColor === 'string' ? candidate.accentColor : '#e69d1e',
      chassisId: candidate.chassisId,
      parts: cleanParts,
      partSkinIds: candidate.partSkinIds && typeof candidate.partSkinIds === 'object' ? { ...candidate.partSkinIds } : {},
      abilitySlots: candidate.abilitySlots ?? { slot1: null, slot2: null, slot3: null, slot4: null },
      createdAt: Date.now(),
      updatedAt: Date.now()
    };
    design.abilitySlots = ensureAbilitySlots(design);
    const stats = computeRobotStats(design);
    if (!stats.isValid) {
      warnings.push('Imported build currently has compatibility errors — review in Garage before deploying.');
    }
    return { design, warnings };
  } catch {
    return { design: null, warnings: ['Malformed JSON string.'] };
  }
}
