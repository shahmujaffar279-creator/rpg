import { ElementId } from '../abilities/types';

export type EquipmentCategory =
  | 'sword'
  | 'dagger'
  | 'greatsword'
  | 'bow'
  | 'spear'
  | 'staff'
  | 'shield'
  | 'armor'
  | 'helmet'
  | 'ring'
  | 'necklace'
  | 'accessory';

export type MaterialId =
  | 'iron_ore'
  | 'copper_ore'
  | 'timber'
  | 'hide'
  | 'cloth'
  | 'herb'
  | 'coal'
  | 'quartz'
  | 'fire_crystal'
  | 'water_crystal'
  | 'ice_crystal'
  | 'lightning_core'
  | 'wind_feather'
  | 'earth_core'
  | 'nature_sap'
  | 'light_shard'
  | 'shadow_essence'
  | 'blood_vial'
  | 'venom_sac'
  | 'arcane_crystal'
  | 'mithril_ore'
  | 'dragon_scale'
  | 'astral_ingot'
  | 'phoenix_ash'
  | 'obsidian_heart';

export type MaterialTier = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';

export type ProfessionId =
  | 'blacksmith'
  | 'weaponsmith'
  | 'armorsmith'
  | 'alchemist'
  | 'enchanter'
  | 'jewelcrafter';

export interface ProfessionProgress {
  level: number;
  xp: number;
  xpToNext: number;
  craftedCount: number;
}

export interface EquipmentPassiveBonus {
  elementAmp?: { element: ElementId; pct: number };
  manaCostReductionPct?: number;
  cooldownReduction?: number;
  skillPowerPct?: number;
  lifestealBonusPct?: number;
  critDamagePct?: number;
}

export interface CraftRecipeRecord {
  id: string;
  key: string;
  name: string;
  category: EquipmentCategory;
  materialId: MaterialId;
  catalystId?: MaterialId;
  profession: ProfessionId;
  source: string;
  discoveredAt: number;
}

export interface CraftJournalEntry {
  id: string;
  title: string;
  detail: string;
  source: string;
  discoveredAt: number;
}

export interface CraftBlueprintInput {
  category: EquipmentCategory;
  materialId: MaterialId;
  catalystId?: MaterialId;
  customName?: string;
}

export interface CraftValidation {
  valid: boolean;
  reasons: string[];
  difficulty: number; // 1..10
  requiredProfession: ProfessionId;
  requiredProfLevel: number;
  materialCost: Array<{ id: MaterialId; qty: number }>;
  dustCost: number;
}

export interface CraftingSystemState {
  materials: Record<MaterialId, number>;
  professions: Record<ProfessionId, ProfessionProgress>;
  discoveredRecipes: CraftRecipeRecord[];
  craftedItemCount: number;
  experimentCount: number;
  journal: CraftJournalEntry[];
}
