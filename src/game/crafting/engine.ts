import { ElementId } from '../abilities/types';
import { nextUid } from '../data';
import { EquipmentState, GearItem, Rarity } from '../types';
import { WorldBiomeId, WorldObjectType } from '../world/types';
import {
  ALL_RARITY_ORDER,
  CATEGORY_ORDER,
  EQUIPMENT_CATEGORIES,
  MATERIAL_ORDER,
  MATERIALS,
  PROFESSION_ORDER,
  PROFESSIONS,
} from './definitions';
import {
  CraftBlueprintInput,
  CraftingSystemState,
  CraftJournalEntry,
  CraftRecipeRecord,
  CraftValidation,
  EquipmentCategory,
  EquipmentPassiveBonus,
  MaterialId,
  ProfessionId,
  ProfessionProgress,
} from './types';

export const MAX_UPGRADE_LEVEL = 10;

const ICONIC_COMBOS: Record<string, string> = {
  // Swords
  'sword+fire_crystal': 'Flame Sword',
  'sword+lightning_core': 'Thunder Blade',
  'sword+ice_crystal': 'Frostbrand Sword',
  'sword+water_crystal': 'Tidecutter Sword',
  'sword+wind_feather': 'Gale Edge',
  'sword+earth_core': 'Stonebreaker Sword',
  'sword+shadow_essence': 'Nightfall Blade',
  'sword+light_shard': 'Dawnbreaker Sword',
  'sword+blood_vial': 'Crimson Fang',
  'sword+venom_sac': 'Viperblade',
  'sword+arcane_crystal': 'Astral Saber',
  'sword+dragon_scale': 'Dragonfang Sword',
  'sword+astral_ingot': 'Celestial Blade',
  'sword+obsidian_heart': 'Ashen Sovereign Blade',
  // Armor
  'armor+ice_crystal': 'Frost Armor',
  'armor+fire_crystal': 'Emberplate Armor',
  'armor+lightning_core': 'Stormguard Armor',
  'armor+dragon_scale': 'Dragon Armor',
  'armor+earth_core': 'Bastion Plate',
  'armor+shadow_essence': 'Umbral Mail',
  'armor+light_shard': 'Aegis of Dawn',
  'armor+mithril_ore': 'Mithril Cuirass',
  'armor+obsidian_heart': 'Sovereign Obsidian Plate',
  // Greatsword & Spear & Dagger & Bow & Staff
  'greatsword+fire_crystal': 'Inferno Greatsword',
  'greatsword+dragon_scale': 'Wyrmslayer Greatsword',
  'greatsword+lightning_core': 'Tempest Greatsword',
  'dagger+shadow_essence': 'Phantom Dagger',
  'dagger+venom_sac': 'Viperfang Dagger',
  'dagger+blood_vial': 'Sanguine Stiletto',
  'spear+lightning_core': 'Stormlance',
  'spear+ice_crystal': 'Glacier Pike',
  'bow+wind_feather': 'Gale Recurve',
  'bow+fire_crystal': 'Cinder Longbow',
  'staff+arcane_crystal': 'Astral Staff',
  'staff+fire_crystal': 'Pyromancer Staff',
  'staff+ice_crystal': 'Cryomancer Staff',
  'staff+light_shard': 'Radiant Staff',
  // Helm / Shield / Jewelry
  'shield+earth_core': 'Granite Bulwark',
  'shield+dragon_scale': 'Dragonscale Shield',
  'helmet+ice_crystal': 'Frostveil Helm',
  'helmet+dragon_scale': 'Dragoncrest Helm',
  'ring+arcane_crystal': 'Arcane Signet',
  'ring+blood_vial': 'Bloodpact Ring',
  'necklace+light_shard': 'Sunshard Pendant',
  'accessory+wind_feather': 'Zephyr Charm',
};

const UNIQUE_EPITHETS = [
  'of the First Dawn',
  'of Silent Ash',
  'of Eternal Frost',
  'of Breaking Storms',
  'of the Starless Abyss',
  'of Ancient Echoes',
  'of Boundless Ember',
  'of Verdant Oath',
];

const RARITY_STAT_MULT: Record<Rarity, number> = {
  common: 1.0,
  uncommon: 1.28,
  rare: 1.58,
  epic: 1.92,
  legendary: 2.3,
  mythic: 2.7,
  unique: 3.12,
};

const RARITY_VALUE_MULT: Record<Rarity, number> = {
  common: 1,
  uncommon: 1.6,
  rare: 2.6,
  epic: 4.1,
  legendary: 6.2,
  mythic: 9.0,
  unique: 13.0,
};

const TIER_DIFFICULTY: Record<string, number> = {
  common: 1,
  uncommon: 2,
  rare: 4,
  epic: 6,
  legendary: 8,
};

const CATEGORY_ALIASES: Record<string, EquipmentCategory> = {
  blade: 'sword',
  warblade: 'sword',
  claymore: 'greatsword',
  halberd: 'spear',
  helm: 'helmet',
  greathelm: 'helmet',
  sallet: 'helmet',
  crown: 'helmet',
  visor: 'helmet',
  plate: 'armor',
  cuirass: 'armor',
  mail: 'armor',
  brigandine: 'armor',
  signet: 'ring',
  talisman: 'necklace',
  medallion: 'necklace',
  charm: 'accessory',
  reliquary: 'accessory',
};

export function createStarterCraftingState(): CraftingSystemState {
  const materials = {} as Record<MaterialId, number>;
  for (const id of MATERIAL_ORDER) {
    materials[id] = 0;
  }
  materials.iron_ore = 6;
  materials.timber = 5;
  materials.hide = 4;
  materials.cloth = 3;
  materials.coal = 4;
  materials.fire_crystal = 1;
  materials.herb = 3;
  materials.quartz = 2;

  const professions = {} as Record<ProfessionId, ProfessionProgress>;
  for (const id of PROFESSION_ORDER) {
    professions[id] = { level: 1, xp: 0, xpToNext: 45, craftedCount: 0 };
  }

  return {
    materials,
    professions,
    discoveredRecipes: [],
    craftedItemCount: 0,
    experimentCount: 0,
    journal: [
      {
        id: nextUid('cj'),
        title: 'Traveler’s Field Forge',
        detail: 'Combine base materials with elemental crystals or rare monster parts to forge modular gear.',
        source: 'starter',
        discoveredAt: Date.now(),
      },
    ],
  };
}

export function normalizeCraftingState(raw?: Partial<CraftingSystemState> | null): CraftingSystemState {
  const base = createStarterCraftingState();
  if (!raw) return base;
  const materials = { ...base.materials };
  if (raw.materials) {
    for (const id of MATERIAL_ORDER) {
      const val = raw.materials[id];
      if (typeof val === 'number' && Number.isFinite(val)) {
        materials[id] = Math.max(0, Math.floor(val));
      }
    }
  }
  const professions = { ...base.professions };
  if (raw.professions) {
    for (const id of PROFESSION_ORDER) {
      const p = raw.professions[id];
      if (p && typeof p.level === 'number') {
        professions[id] = {
          level: Math.max(1, Math.floor(p.level)),
          xp: Math.max(0, Math.floor(p.xp || 0)),
          xpToNext: Math.max(20, Math.floor(p.xpToNext || 45)),
          craftedCount: Math.max(0, Math.floor(p.craftedCount || 0)),
        };
      }
    }
  }
  return {
    materials,
    professions,
    discoveredRecipes: Array.isArray(raw.discoveredRecipes) ? raw.discoveredRecipes : [],
    craftedItemCount: Math.max(0, Math.floor(raw.craftedItemCount || 0)),
    experimentCount: Math.max(0, Math.floor(raw.experimentCount || 0)),
    journal: Array.isArray(raw.journal) ? raw.journal : base.journal,
  };
}

export function makeRecipeKey(
  category: EquipmentCategory,
  materialId: MaterialId,
  catalystId?: MaterialId
): string {
  return catalystId ? `${category}:${materialId}+${catalystId}` : `${category}:${materialId}`;
}

export function inferProfessionForCraft(
  category: EquipmentCategory,
  materialId: MaterialId,
  catalystId?: MaterialId
): ProfessionId {
  const catDef = EQUIPMENT_CATEGORIES[category];
  if (catalystId) {
    const catMat = MATERIALS[catalystId];
    if (catMat.element === 'poison' || catMat.element === 'nature' || catMat.element === 'blood') {
      return 'alchemist';
    }
    if (catMat.element && catDef.slot !== 'relic') {
      return 'enchanter';
    }
  }
  const mat = MATERIALS[materialId];
  if (mat.element === 'poison' || mat.element === 'nature' || mat.element === 'blood') {
    return 'alchemist';
  }
  return catDef.profession;
}

export function resolveCombinedItemName(
  category: EquipmentCategory,
  materialId: MaterialId,
  catalystId?: MaterialId
): string {
  const catDef = EQUIPMENT_CATEGORIES[category];
  const baseMat = MATERIALS[materialId];
  if (catalystId) {
    const catMat = MATERIALS[catalystId];
    const iconic = ICONIC_COMBOS[`${category}+${catalystId}`] || ICONIC_COMBOS[`${category}+${materialId}`];
    if (iconic) return iconic;
    return `${catMat.prefix} ${catDef.noun}`;
  }
  const singleIconic = ICONIC_COMBOS[`${category}+${materialId}`];
  if (singleIconic) return singleIconic;
  return `${baseMat.prefix} ${catDef.noun}`;
}

export function getCraftMaterialCost(
  category: EquipmentCategory,
  materialId: MaterialId,
  catalystId?: MaterialId
): { materials: Array<{ id: MaterialId; qty: number }>; dustCost: number } {
  const baseQty =
    category === 'armor' || category === 'greatsword' || category === 'shield'
      ? 3
      : category === 'ring' || category === 'necklace' || category === 'accessory'
      ? 1
      : 2;
  const list: Array<{ id: MaterialId; qty: number }> = [{ id: materialId, qty: baseQty }];
  let dustCost = MATERIALS[materialId].tier === 'legendary' ? 12 : MATERIALS[materialId].tier === 'epic' ? 8 : 2;
  if (catalystId) {
    list.push({ id: catalystId, qty: 1 });
    const cTier = MATERIALS[catalystId].tier;
    dustCost += cTier === 'legendary' ? 14 : cTier === 'epic' ? 10 : cTier === 'rare' ? 6 : 3;
  }
  return { materials: list, dustCost };
}

export function validateCraftBlueprint(
  state: CraftingSystemState,
  input: CraftBlueprintInput,
  dustAvailable = Infinity
): CraftValidation {
  const reasons: string[] = [];
  const catDef = EQUIPMENT_CATEGORIES[input.category];
  const baseMat = MATERIALS[input.materialId];
  if (!catDef) reasons.push('Unknown equipment category.');
  if (!baseMat) reasons.push('Unknown base material.');

  const catalystMat = input.catalystId ? MATERIALS[input.catalystId] : undefined;
  if (input.catalystId && !catalystMat) {
    reasons.push('Unknown catalyst material.');
  }
  if (input.catalystId && input.catalystId === input.materialId) {
    reasons.push('Catalyst cannot be identical to the base material.');
  }
  if (catalystMat && !catalystMat.isCatalystFriendly) {
    reasons.push(`${catalystMat.name} cannot act as an infusion catalyst.`);
  }

  const requiredProfession = inferProfessionForCraft(input.category, input.materialId, input.catalystId);
  const baseDiff = baseMat ? TIER_DIFFICULTY[baseMat.tier] || 1 : 1;
  const catDiff = catalystMat ? Math.ceil((TIER_DIFFICULTY[catalystMat.tier] || 1) * 0.6) : 0;
  const difficulty = Math.min(10, Math.max(1, baseDiff + catDiff));
  const requiredProfLevel =
    difficulty >= 9 ? 4 : difficulty >= 7 ? 3 : difficulty >= 5 ? 2 : 1;

  const profProg = state.professions[requiredProfession];
  if (profProg.level < requiredProfLevel) {
    reasons.push(
      `Requires ${PROFESSIONS[requiredProfession].name} Lv.${requiredProfLevel} (currently Lv.${profProg.level}).`
    );
  }

  const cost = getCraftMaterialCost(input.category, input.materialId, input.catalystId);
  for (const req of cost.materials) {
    const owned = state.materials[req.id] || 0;
    if (owned < req.qty) {
      reasons.push(`Need ${req.qty} ${MATERIALS[req.id].name} (have ${owned}).`);
    }
  }
  if (dustAvailable < cost.dustCost) {
    reasons.push(`Need ${cost.dustCost} Arcane Dust (have ${dustAvailable}).`);
  }

  return {
    valid: reasons.length === 0,
    reasons,
    difficulty,
    requiredProfession,
    requiredProfLevel,
    materialCost: cost.materials,
    dustCost: cost.dustCost,
  };
}

export function previewRarityOdds(
  state: CraftingSystemState,
  materialId: MaterialId,
  catalystId?: MaterialId,
  profession: ProfessionId = 'blacksmith'
): Record<Rarity, number> {
  const baseMat = MATERIALS[materialId];
  const catMat = catalystId ? MATERIALS[catalystId] : undefined;
  const profLevel = state.professions[profession]?.level || 1;
  const score =
    baseMat.rarityBoost +
    (catMat ? catMat.rarityBoost * 0.9 : 0) +
    Math.min(0.45, (profLevel - 1) * 0.045) +
    (profession === 'weaponsmith' || profession === 'jewelcrafter' ? (profLevel - 1) * 0.015 : 0);

  const weights: Record<Rarity, number> = {
    common: Math.max(2, Math.round(52 - score * 70)),
    uncommon: Math.max(4, Math.round(30 - score * 12)),
    rare: Math.max(3, Math.round(12 + score * 38)),
    epic: Math.max(1, Math.round(4 + Math.max(0, score - 0.14) * 34)),
    legendary: Math.max(0, Math.round(Math.max(0, score - 0.28) * 28)),
    mythic: Math.max(0, Math.round(Math.max(0, score - 0.48) * 18)),
    unique: Math.max(0, Math.round(Math.max(0, score - 0.65) * 10)),
  };

  const total = Object.values(weights).reduce((s, v) => s + v, 0) || 1;
  const out = {} as Record<Rarity, number>;
  for (const r of ALL_RARITY_ORDER) {
    out[r] = Math.round((weights[r] / total) * 1000) / 10;
  }
  return out;
}

function rollRarityFromOdds(odds: Record<Rarity, number>): Rarity {
  const roll = Math.random() * 100;
  let acc = 0;
  for (const r of ALL_RARITY_ORDER) {
    acc += odds[r];
    if (roll <= acc) return r;
  }
  return 'common';
}

function buildPassiveBonusAndEffects(
  category: EquipmentCategory,
  materialId: MaterialId,
  catalystId: MaterialId | undefined,
  rarity: Rarity,
  profession: ProfessionId,
  profLevel: number
): { element?: ElementId; passiveBonus?: EquipmentPassiveBonus; specialEffects: string[] } {
  const baseMat = MATERIALS[materialId];
  const catMat = catalystId ? MATERIALS[catalystId] : undefined;
  const element = catMat?.element || baseMat.element;
  const rarityIdx = ALL_RARITY_ORDER.indexOf(rarity);
  const enchanterBonus = profession === 'enchanter' ? Math.min(12, (profLevel - 1) * 2) : 0;
  const alchemistBonus = profession === 'alchemist' ? Math.min(8, (profLevel - 1) * 2) : 0;

  const passiveBonus: EquipmentPassiveBonus = {};
  const specialEffects: string[] = [];

  if (element) {
    const pct = Math.min(35, 8 + rarityIdx * 3 + (catMat ? 4 : 0) + enchanterBonus);
    passiveBonus.elementAmp = { element, pct };
    specialEffects.push(`+${pct}% ${element.charAt(0).toUpperCase() + element.slice(1)} Ability Power`);
  }

  if (category === 'staff' || materialId === 'arcane_crystal' || catalystId === 'arcane_crystal' || materialId === 'light_shard' || catalystId === 'light_shard') {
    const red = Math.min(18, 6 + rarityIdx * 2 + Math.floor(enchanterBonus / 2));
    passiveBonus.manaCostReductionPct = red;
    specialEffects.push(`-${red}% Ability Mana Cost`);
  }

  if (catalystId === 'lightning_core' || catalystId === 'astral_ingot' || materialId === 'astral_ingot' || catalystId === 'obsidian_heart' || materialId === 'obsidian_heart' || rarity === 'mythic' || rarity === 'unique') {
    passiveBonus.cooldownReduction = 1;
    specialEffects.push('-1 Ability Cooldown (min 1)');
  }

  if (materialId === 'mithril_ore' || catalystId === 'mithril_ore' || materialId === 'dragon_scale' || catalystId === 'dragon_scale' || materialId === 'obsidian_heart' || catalystId === 'obsidian_heart' || rarityIdx >= 3) {
    const sp = Math.min(25, 5 + rarityIdx * 3);
    passiveBonus.skillPowerPct = sp;
    specialEffects.push(`+${sp}% Modular Skill Power`);
  }

  if (materialId === 'blood_vial' || catalystId === 'blood_vial') {
    const ls = Math.min(12, 4 + rarityIdx + Math.floor(alchemistBonus / 2));
    passiveBonus.lifestealBonusPct = ls;
    specialEffects.push(`+${ls}% Ability Lifesteal`);
  }

  if (materialId === 'shadow_essence' || catalystId === 'shadow_essence' || category === 'dagger' || category === 'ring') {
    const cd = Math.min(40, 8 + rarityIdx * 4);
    passiveBonus.critDamagePct = cd;
    specialEffects.push(`+${cd}% Critical Damage`);
  }

  if (baseMat.specialLabel && !specialEffects.length) specialEffects.push(baseMat.specialLabel);
  if (catMat?.specialLabel && !specialEffects.includes(catMat.specialLabel)) {
    specialEffects.push(catMat.specialLabel);
  }

  return {
    element,
    passiveBonus: Object.keys(passiveBonus).length > 0 ? passiveBonus : undefined,
    specialEffects,
  };
}

export function grantProfessionXp(
  state: CraftingSystemState,
  profession: ProfessionId,
  xpGain: number,
  countCraft = true
): { state: CraftingSystemState; leveledUp: boolean; newLevel: number } {
  const prev = state.professions[profession];
  let xp = prev.xp + Math.max(1, Math.round(xpGain));
  let level = prev.level;
  let xpToNext = prev.xpToNext;
  let leveledUp = false;
  while (xp >= xpToNext) {
    xp -= xpToNext;
    level += 1;
    xpToNext = Math.round(xpToNext * 1.28 + 20);
    leveledUp = true;
  }
  const nextProf: ProfessionProgress = {
    level,
    xp,
    xpToNext,
    craftedCount: prev.craftedCount + (countCraft ? 1 : 0),
  };
  return {
    state: {
      ...state,
      professions: {
        ...state.professions,
        [profession]: nextProf,
      },
    },
    leveledUp,
    newLevel: level,
  };
}

function recordRecipeIfNew(
  state: CraftingSystemState,
  recipe: Omit<CraftRecipeRecord, 'id' | 'discoveredAt'>
): { state: CraftingSystemState; isNew: boolean } {
  if (state.discoveredRecipes.some((r) => r.key === recipe.key)) {
    return { state, isNew: false };
  }
  const record: CraftRecipeRecord = {
    ...recipe,
    id: nextUid('rec'),
    discoveredAt: Date.now(),
  };
  const journalEntry: CraftJournalEntry = {
    id: nextUid('cj'),
    title: `Recipe: ${recipe.name}`,
    detail: `Discovered via ${recipe.source} (${PROFESSIONS[recipe.profession].name}).`,
    source: recipe.source,
    discoveredAt: Date.now(),
  };
  return {
    state: {
      ...state,
      discoveredRecipes: [record, ...state.discoveredRecipes].slice(0, 80),
      journal: [journalEntry, ...state.journal].slice(0, 40),
    },
    isNew: true,
  };
}

export function craftModularItem(
  state: CraftingSystemState,
  input: CraftBlueprintInput,
  options?: { dustAvailable?: number; heroLevel?: number; forcedRarity?: Rarity; source?: string }
): {
  state: CraftingSystemState;
  item: GearItem | null;
  validation: CraftValidation;
  newRecipe: boolean;
  profLeveledUp: boolean;
  newProfLevel: number;
} {
  const validation = validateCraftBlueprint(state, input, options?.dustAvailable ?? Infinity);
  if (!validation.valid) {
    return {
      state,
      item: null,
      validation,
      newRecipe: false,
      profLeveledUp: false,
      newProfLevel: state.professions[validation.requiredProfession].level,
    };
  }

  const nextMats = { ...state.materials };
  for (const req of validation.materialCost) {
    nextMats[req.id] = Math.max(0, (nextMats[req.id] || 0) - req.qty);
  }

  const catDef = EQUIPMENT_CATEGORIES[input.category];
  const baseMat = MATERIALS[input.materialId];
  const catMat = input.catalystId ? MATERIALS[input.catalystId] : undefined;
  const prof = validation.requiredProfession;
  const profLevel = state.professions[prof].level;

  const odds = previewRarityOdds(state, input.materialId, input.catalystId, prof);
  const rarity = options?.forcedRarity || rollRarityFromOdds(odds);
  const rarityIdx = ALL_RARITY_ORDER.indexOf(rarity);
  const heroLevel = Math.max(1, options?.heroLevel ?? 1);
  const levelScale = 1 + (heroLevel - 1) * 0.08;

  const combinedMult =
    RARITY_STAT_MULT[rarity] *
    baseMat.statMult *
    (catMat ? 1 + (catMat.statMult - 1) * 0.45 : 1) *
    levelScale;

  const stats: GearItem['stats'] = {};
  if (catDef.baseStats.atk) stats.atk = Math.max(1, Math.round(catDef.baseStats.atk * combinedMult));
  if (catDef.baseStats.def) {
    const armorBonus = prof === 'armorsmith' ? 1 + (profLevel - 1) * 0.04 : 1;
    stats.def = Math.max(1, Math.round(catDef.baseStats.def * combinedMult * armorBonus));
  }
  if (catDef.baseStats.maxHp) stats.maxHp = Math.max(4, Math.round(catDef.baseStats.maxHp * combinedMult));
  if (catDef.baseStats.maxMp) stats.maxMp = Math.max(4, Math.round(catDef.baseStats.maxMp * combinedMult));
  if (catDef.baseStats.crit) {
    const jewelBonus = prof === 'jewelcrafter' ? profLevel - 1 : 0;
    stats.crit = Math.min(28, Math.round(catDef.baseStats.crit + rarityIdx * 1.8 + jewelBonus));
  }
  if (catDef.baseStats.spd) stats.spd = Math.max(1, Math.round(catDef.baseStats.spd + rarityIdx * 0.6));

  const maxDurability = Math.round(
    (catDef.baseDurability +
      baseMat.durabilityBonus +
      (catMat?.durabilityBonus ? Math.round(catMat.durabilityBonus * 0.5) : 0) +
      rarityIdx * 8 +
      (prof === 'blacksmith' ? (profLevel - 1) * 5 : 0)) *
      (prof === 'armorsmith' && catDef.slot !== 'weapon' ? 1 + (profLevel - 1) * 0.04 : 1)
  );

  const { element, passiveBonus, specialEffects } = buildPassiveBonusAndEffects(
    input.category,
    input.materialId,
    input.catalystId,
    rarity,
    prof,
    profLevel
  );

  const baseName = input.customName?.trim() || resolveCombinedItemName(input.category, input.materialId, input.catalystId);
  const uniqueIdentity =
    rarity === 'legendary' || rarity === 'mythic' || rarity === 'unique'
      ? `${baseName} ${UNIQUE_EPITHETS[(baseName.length + rarityIdx + state.craftedItemCount) % UNIQUE_EPITHETS.length]}`
      : undefined;
  const finalName = rarity === 'unique' && uniqueIdentity ? uniqueIdentity : baseName;
  const recipeKey = makeRecipeKey(input.category, input.materialId, input.catalystId);

  const item: GearItem = {
    id: nextUid('gear'),
    kind: 'gear',
    name: finalName,
    slot: catDef.slot,
    rarity,
    level: heroLevel,
    stats,
    value: Math.round((20 + validation.difficulty * 12) * RARITY_VALUE_MULT[rarity]),
    dustValue: Math.round((5 + validation.difficulty * 3) * (1 + rarityIdx * 0.45)),
    iconKey: catDef.iconKey,
    desc: `${PROFESSIONS[prof].name}-crafted ${catDef.name.toLowerCase()} forged from ${baseMat.name}${catMat ? ` infused with ${catMat.name}` : ''}.`,
    category: input.category,
    materialId: input.materialId,
    catalystId: input.catalystId,
    element,
    specialEffects,
    passiveBonus,
    durability: maxDurability,
    maxDurability,
    upgradeLevel: 0,
    uniqueIdentity,
    craftedBy: PROFESSIONS[prof].name,
    recipeKey,
  };

  let nextState: CraftingSystemState = {
    ...state,
    materials: nextMats,
    craftedItemCount: state.craftedItemCount + 1,
    experimentCount: state.experimentCount + 1,
  };
  const xpGain = 14 + validation.difficulty * 7 + (catMat ? 8 : 0);
  const profRes = grantProfessionXp(nextState, prof, xpGain, true);
  nextState = profRes.state;

  const recRes = recordRecipeIfNew(nextState, {
    key: recipeKey,
    name: baseName,
    category: input.category,
    materialId: input.materialId,
    catalystId: input.catalystId,
    profession: prof,
    source: options?.source || 'experimentation',
  });
  nextState = recRes.state;

  return {
    state: nextState,
    item,
    validation,
    newRecipe: recRes.isNew,
    profLeveledUp: profRes.leveledUp,
    newProfLevel: profRes.newLevel,
  };
}

export function resolveItemCategory(item: GearItem): EquipmentCategory {
  if (item.category && item.category in EQUIPMENT_CATEGORIES) {
    return item.category as EquipmentCategory;
  }
  const lower = item.name.toLowerCase();
  for (const c of CATEGORY_ORDER) {
    if (lower.includes(c)) return c;
  }
  for (const [alias, mapped] of Object.entries(CATEGORY_ALIASES)) {
    if (lower.includes(alias)) return mapped;
  }
  if (item.slot === 'weapon') return 'sword';
  if (item.slot === 'armor') return 'armor';
  if (item.slot === 'helm') return 'helmet';
  return 'accessory';
}

export function fuseExistingGearWithCatalyst(
  state: CraftingSystemState,
  item: GearItem,
  catalystId: MaterialId,
  dustAvailable = Infinity
): {
  state: CraftingSystemState;
  item: GearItem | null;
  reason?: string;
  dustCost: number;
  profLeveledUp: boolean;
  newProfLevel: number;
} {
  const catMat = MATERIALS[catalystId];
  if (!catMat || !catMat.isCatalystFriendly) {
    return { state, item: null, reason: 'That material cannot be fused into equipment.', dustCost: 0, profLeveledUp: false, newProfLevel: 1 };
  }
  if ((state.materials[catalystId] || 0) < 1) {
    return { state, item: null, reason: `Need 1 ${catMat.name}.`, dustCost: 0, profLeveledUp: false, newProfLevel: 1 };
  }
  const dustCost = catMat.tier === 'legendary' ? 14 : catMat.tier === 'epic' ? 10 : catMat.tier === 'rare' ? 6 : 4;
  if (dustAvailable < dustCost) {
    return { state, item: null, reason: `Need ${dustCost} Arcane Dust.`, dustCost, profLeveledUp: false, newProfLevel: 1 };
  }

  const category = resolveItemCategory(item);
  const prof = inferProfessionForCraft(category, (item.materialId as MaterialId) || 'iron_ore', catalystId);
  const profLevel = state.professions[prof].level;
  const curIdx = ALL_RARITY_ORDER.indexOf(item.rarity);
  const nextIdx = Math.min(ALL_RARITY_ORDER.length - 1, curIdx + (catMat.tier === 'legendary' ? 2 : 1));
  const nextRarity = ALL_RARITY_ORDER[nextIdx];

  const boostMult = 1 + (catMat.statMult - 1) * 0.45 + 0.08;
  const nextStats: GearItem['stats'] = {};
  if (item.stats.atk) nextStats.atk = Math.max(item.stats.atk + 1, Math.round(item.stats.atk * boostMult));
  if (item.stats.def) nextStats.def = Math.max(item.stats.def + 1, Math.round(item.stats.def * boostMult));
  if (item.stats.maxHp) nextStats.maxHp = Math.round(item.stats.maxHp * boostMult);
  if (item.stats.maxMp) nextStats.maxMp = Math.round(item.stats.maxMp * boostMult);
  if (item.stats.crit) nextStats.crit = Math.min(32, item.stats.crit + 2);
  if (item.stats.spd) nextStats.spd = item.stats.spd + 1;

  const { element, passiveBonus, specialEffects } = buildPassiveBonusAndEffects(
    category,
    (item.materialId as MaterialId) || 'iron_ore',
    catalystId,
    nextRarity,
    prof,
    profLevel
  );

  const newName = resolveCombinedItemName(category, (item.materialId as MaterialId) || 'iron_ore', catalystId);
  const maxDurability = Math.max(item.maxDurability || EQUIPMENT_CATEGORIES[category].baseDurability, 40) + Math.round(catMat.durabilityBonus * 0.7);
  const uniqueIdentity =
    nextRarity === 'legendary' || nextRarity === 'mythic' || nextRarity === 'unique'
      ? `${newName} ${UNIQUE_EPITHETS[(newName.length + nextIdx + state.craftedItemCount) % UNIQUE_EPITHETS.length]}`
      : item.uniqueIdentity;

  const fused: GearItem = {
    ...item,
    name: nextRarity === 'unique' && uniqueIdentity ? uniqueIdentity : newName,
    rarity: nextRarity,
    stats: nextStats,
    value: Math.round(item.value * 1.5),
    dustValue: Math.round(item.dustValue * 1.4),
    category,
    catalystId,
    element: element || item.element,
    passiveBonus: passiveBonus || item.passiveBonus,
    specialEffects: Array.from(new Set([...(item.specialEffects || []), ...specialEffects])),
    durability: maxDurability,
    maxDurability,
    uniqueIdentity,
    craftedBy: `${PROFESSIONS[prof].name} (Fused)`,
    desc: `${item.name} infused with ${catMat.name}.`,
  };

  let nextState: CraftingSystemState = {
    ...state,
    materials: {
      ...state.materials,
      [catalystId]: Math.max(0, state.materials[catalystId] - 1),
    },
    craftedItemCount: state.craftedItemCount + 1,
    experimentCount: state.experimentCount + 1,
  };
  const profRes = grantProfessionXp(nextState, prof, 24, true);
  nextState = profRes.state;
  const recKey = makeRecipeKey(category, (item.materialId as MaterialId) || 'iron_ore', catalystId);
  nextState = recordRecipeIfNew(nextState, {
    key: recKey,
    name: newName,
    category,
    materialId: (item.materialId as MaterialId) || 'iron_ore',
    catalystId,
    profession: prof,
    source: 'fusion',
  }).state;

  return {
    state: nextState,
    item: fused,
    dustCost,
    profLeveledUp: profRes.leveledUp,
    newProfLevel: profRes.newLevel,
  };
}

export function getUpgradeCostDust(item: GearItem): number {
  const lv = item.upgradeLevel || 0;
  return 6 + lv * 5 + ALL_RARITY_ORDER.indexOf(item.rarity) * 2;
}

export function upgradeEquipmentItem(
  state: CraftingSystemState,
  item: GearItem,
  dustAvailable: number
): { state: CraftingSystemState; item: GearItem | null; dustCost: number; reason?: string } {
  const curLv = item.upgradeLevel || 0;
  if (curLv >= MAX_UPGRADE_LEVEL) {
    return { state, item: null, dustCost: 0, reason: `Maximum upgrade level (+${MAX_UPGRADE_LEVEL}) reached.` };
  }
  const dustCost = getUpgradeCostDust(item);
  if (dustAvailable < dustCost) {
    return { state, item: null, dustCost, reason: `Need ${dustCost} Arcane Dust.` };
  }
  const nextStats: GearItem['stats'] = {};
  if (item.stats.atk) nextStats.atk = Math.max(item.stats.atk + 1, Math.round(item.stats.atk * 1.12));
  if (item.stats.def) nextStats.def = Math.max(item.stats.def + 1, Math.round(item.stats.def * 1.12));
  if (item.stats.maxHp) nextStats.maxHp = Math.round(item.stats.maxHp * 1.1);
  if (item.stats.maxMp) nextStats.maxMp = Math.round(item.stats.maxMp * 1.1);
  if (item.stats.crit) nextStats.crit = Math.min(35, item.stats.crit + 1);
  if (item.stats.spd) nextStats.spd = item.stats.spd + (curLv % 2 === 1 ? 1 : 0);

  const maxDurability = (item.maxDurability || 50) + 6;
  const upgraded: GearItem = {
    ...item,
    upgradeLevel: curLv + 1,
    stats: nextStats,
    durability: maxDurability,
    maxDurability,
    value: Math.round(item.value * 1.18),
    dustValue: Math.round(item.dustValue * 1.15),
  };

  const profRes = grantProfessionXp(state, 'blacksmith', 16 + curLv * 4, false);
  return { state: profRes.state, item: upgraded, dustCost };
}

export function getRepairCostGold(item: GearItem): number {
  const maxD = item.maxDurability || 50;
  const curD = item.durability ?? maxD;
  const missing = Math.max(0, maxD - curD);
  if (missing === 0) return 0;
  const mult = 0.25 + ALL_RARITY_ORDER.indexOf(item.rarity) * 0.08;
  return Math.max(4, Math.round(missing * mult));
}

export function repairEquipmentItem(item: GearItem): GearItem {
  const maxD = item.maxDurability || 50;
  return { ...item, durability: maxD };
}

export function applyBattleDurabilityWear(
  equipment: EquipmentState,
  amount = 2
): { equipment: EquipmentState; brokenNames: string[] } {
  const brokenNames: string[] = [];
  const next: EquipmentState = { ...equipment };
  const slots: Array<keyof EquipmentState> = ['weapon', 'armor', 'helm', 'relic'];
  for (const slot of slots) {
    const g = equipment[slot];
    if (!g) continue;
    const maxD = g.maxDurability ?? 55;
    const curD = g.durability ?? maxD;
    const wear = slot === 'weapon' ? amount : Math.max(1, amount - 1);
    const nextD = Math.max(0, curD - wear);
    if (curD > 0 && nextD === 0) brokenNames.push(g.name);
    next[slot] = { ...g, durability: nextD, maxDurability: maxD };
  }
  return { equipment: next, brokenNames };
}

export interface EquipmentAbilitySynergy {
  elementAmp: Partial<Record<ElementId, number>>;
  manaCostReductionPct: number;
  cooldownReduction: number;
  skillPowerPct: number;
  lifestealBonusPct: number;
  critDamagePct: number;
}

export function computeEquipmentAbilitySynergy(equipment: EquipmentState): EquipmentAbilitySynergy {
  const elementAmp: Partial<Record<ElementId, number>> = {};
  let manaCostReductionPct = 0;
  let cooldownReduction = 0;
  let skillPowerPct = 0;
  let lifestealBonusPct = 0;
  let critDamagePct = 0;

  const list = [equipment.weapon, equipment.armor, equipment.helm, equipment.relic];
  for (const g of list) {
    if (!g || !g.passiveBonus) continue;
    const eff = g.durability !== undefined && g.durability <= 0 ? 0.5 : 1;
    const pb = g.passiveBonus;
    if (pb.elementAmp) {
      const el = pb.elementAmp.element as ElementId;
      elementAmp[el] = (elementAmp[el] || 0) + Math.round(pb.elementAmp.pct * eff);
    }
    if (pb.manaCostReductionPct) manaCostReductionPct += Math.round(pb.manaCostReductionPct * eff);
    if (pb.cooldownReduction && eff >= 1) cooldownReduction += pb.cooldownReduction;
    if (pb.skillPowerPct) skillPowerPct += Math.round(pb.skillPowerPct * eff);
    if (pb.lifestealBonusPct) lifestealBonusPct += Math.round(pb.lifestealBonusPct * eff);
    if (pb.critDamagePct) critDamagePct += Math.round(pb.critDamagePct * eff);
  }

  return {
    elementAmp,
    manaCostReductionPct: Math.min(35, manaCostReductionPct),
    cooldownReduction: Math.min(1, cooldownReduction),
    skillPowerPct: Math.min(45, skillPowerPct),
    lifestealBonusPct: Math.min(20, lifestealBonusPct),
    critDamagePct: Math.min(80, critDamagePct),
  };
}

export function addMaterials(
  state: CraftingSystemState,
  drops: Array<{ id: MaterialId; qty: number }>
): CraftingSystemState {
  if (drops.length === 0) return state;
  const next = { ...state.materials };
  for (const d of drops) {
    next[d.id] = (next[d.id] || 0) + Math.max(1, d.qty);
  }
  return { ...state, materials: next };
}

export function gatherMaterialsFromWorldObject(
  objType: WorldObjectType,
  biome: WorldBiomeId,
  strengthAttr: number
): Array<{ id: MaterialId; qty: number }> {
  const bonus = strengthAttr >= 14 && Math.random() < 0.35 ? 1 : 0;
  const out: Array<{ id: MaterialId; qty: number }> = [];

  if (objType === 'tree' || objType === 'dark_tree' || objType === 'pine_tree' || objType === 'palm_tree' || objType === 'dead_tree') {
    out.push({ id: 'timber', qty: 1 + bonus });
    if (Math.random() < 0.32) out.push({ id: 'nature_sap', qty: 1 });
    else if (biome === 'dark_forest' && Math.random() < 0.25) out.push({ id: 'shadow_essence', qty: 1 });
  } else if (objType === 'crystal_cluster' || objType === 'crystal_tree') {
    out.push({ id: 'quartz', qty: 1 + bonus });
    const crystalPool: MaterialId[] =
      biome === 'snow_mountains'
        ? ['ice_crystal', 'mithril_ore']
        : biome === 'volcanic_land'
        ? ['fire_crystal', 'phoenix_ash']
        : biome === 'crystal_valley'
        ? ['arcane_crystal', 'lightning_core', 'mithril_ore']
        : ['fire_crystal', 'water_crystal', 'arcane_crystal'];
    out.push({ id: crystalPool[Math.floor(Math.random() * crystalPool.length)], qty: 1 });
  } else if (objType === 'rock' || objType === 'snow_rock' || objType === 'magma_rock') {
    out.push({ id: biome === 'desert' ? 'copper_ore' : 'iron_ore', qty: 1 + bonus });
    if (objType === 'magma_rock' && Math.random() < 0.5) out.push({ id: 'coal', qty: 1 });
    else if (Math.random() < 0.28) out.push({ id: 'coal', qty: 1 });
    if (Math.random() < (biome === 'snow_mountains' ? 0.2 : 0.08)) out.push({ id: 'mithril_ore', qty: 1 });
    if (biome === 'volcanic_land' && Math.random() < 0.22) out.push({ id: 'fire_crystal', qty: 1 });
    if (biome === 'desert' && Math.random() < 0.2) out.push({ id: 'earth_core', qty: 1 });
  } else if (objType === 'bush' || objType === 'flower' || objType === 'reeds' || objType === 'cactus') {
    out.push({ id: 'herb', qty: 1 + bonus });
    if (biome === 'swamp' && Math.random() < 0.28) out.push({ id: 'venom_sac', qty: 1 });
  } else if (objType === 'crate' || objType === 'urn') {
    const pool: MaterialId[] = ['cloth', 'hide', 'iron_ore', 'copper_ore', 'coal'];
    out.push({ id: pool[Math.floor(Math.random() * pool.length)], qty: 1 });
    if (Math.random() < 0.2) out.push({ id: 'quartz', qty: 1 });
  }
  return out;
}

export function rollMaterialsFromBattle(
  biome: WorldBiomeId,
  hasElite: boolean,
  isBoss: boolean
): Array<{ id: MaterialId; qty: number }> {
  if (isBoss) {
    return [
      { id: 'obsidian_heart', qty: 1 },
      { id: 'dragon_scale', qty: 2 },
      { id: 'astral_ingot', qty: 1 },
    ];
  }
  const drops: Array<{ id: MaterialId; qty: number }> = [];
  const biomePool = MATERIAL_ORDER.filter((id) => MATERIALS[id].biomes.includes(biome) && MATERIALS[id].tier !== 'legendary');
  const commonPool: MaterialId[] = ['iron_ore', 'hide', 'cloth', 'timber', 'coal', 'herb'];
  const pickPool = biomePool.length > 0 ? biomePool : commonPool;

  const baseId = pickPool[Math.floor(Math.random() * pickPool.length)];
  drops.push({ id: baseId, qty: hasElite ? 2 : 1 });

  if (hasElite || Math.random() < 0.45) {
    const rarePick = pickPool[Math.floor(Math.random() * pickPool.length)];
    if (rarePick !== baseId) drops.push({ id: rarePick, qty: 1 });
  }
  if (hasElite && Math.random() < 0.45) {
    drops.push({ id: biome === 'volcanic_land' || biome === 'snow_mountains' ? 'dragon_scale' : 'mithril_ore', qty: 1 });
  }
  return drops;
}

export function discoverRandomRecipe(
  state: CraftingSystemState,
  source: string,
  detail?: string
): { state: CraftingSystemState; recipe: CraftRecipeRecord | null } {
  const candidates = Object.keys(ICONIC_COMBOS).filter((comboKey) => {
    const [cat, mat] = comboKey.split('+');
    return !state.discoveredRecipes.some((r) => r.category === cat && r.catalystId === mat);
  });
  if (candidates.length === 0) return { state, recipe: null };
  const pick = candidates[Math.floor(Math.random() * candidates.length)];
  const [catStr, matStr] = pick.split('+');
  const category = catStr as EquipmentCategory;
  const catalystId = matStr as MaterialId;
  const materialId: MaterialId =
    category === 'staff' || category === 'bow'
      ? 'timber'
      : category === 'armor' || category === 'sword' || category === 'greatsword' || category === 'spear' || category === 'shield' || category === 'helmet'
      ? 'iron_ore'
      : 'quartz';
  const name = ICONIC_COMBOS[pick];
  const profession = inferProfessionForCraft(category, materialId, catalystId);
  const key = makeRecipeKey(category, materialId, catalystId);
  const record: CraftRecipeRecord = {
    id: nextUid('rec'),
    key,
    name,
    category,
    materialId,
    catalystId,
    profession,
    source,
    discoveredAt: Date.now(),
  };
  const entry: CraftJournalEntry = {
    id: nextUid('cj'),
    title: `Recipe: ${name}`,
    detail: detail || `Combine ${MATERIALS[materialId].name} + ${MATERIALS[catalystId].name} (${EQUIPMENT_CATEGORIES[category].name}).`,
    source,
    discoveredAt: Date.now(),
  };
  return {
    state: {
      ...state,
      discoveredRecipes: [record, ...state.discoveredRecipes].slice(0, 80),
      journal: [entry, ...state.journal].slice(0, 40),
    },
    recipe: record,
  };
}
