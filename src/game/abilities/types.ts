import { StatusEffectType } from '../types';

export type ElementId =
  | 'fire'
  | 'water'
  | 'ice'
  | 'lightning'
  | 'wind'
  | 'earth'
  | 'nature'
  | 'light'
  | 'shadow'
  | 'blood'
  | 'poison'
  | 'arcane';

export type AbilityShapeId =
  | 'bolt'
  | 'wave'
  | 'storm'
  | 'dash'
  | 'burst'
  | 'beam'
  | 'nova'
  | 'aura'
  | 'ring'
  | 'blade';

export type DeliveryMethodId =
  | 'projectile'
  | 'melee'
  | 'area'
  | 'self'
  | 'channel'
  | 'trap'
  | 'instant';

export type DamageTypeId = 'physical' | 'magical' | 'hybrid' | 'true' | 'healing';

export type AbilityVfxId =
  | 'fire'
  | 'frost'
  | 'lightning'
  | 'wind'
  | 'earth'
  | 'nature'
  | 'light'
  | 'dark'
  | 'blood'
  | 'poison'
  | 'arcane'
  | 'water'
  | 'meteor'
  | 'whirl'
  | 'heal'
  | 'shield'
  | 'slash';

export type DiscoverySource =
  | 'starter'
  | 'exploration'
  | 'book'
  | 'scroll'
  | 'enemy_drop'
  | 'boss_reward'
  | 'training'
  | 'hidden_location'
  | 'awakening';

export type EvolutionTier = 1 | 2 | 3 | 4;

export interface AbilityStatusEffect {
  status: StatusEffectType;
  chance: number; // 0..1
  turns: number;
}

export interface ModularAbility {
  id: string;
  name: string;
  isCustom: boolean;
  primaryElement: ElementId;
  secondaryElement?: ElementId;
  shape: AbilityShapeId;
  delivery: DeliveryMethodId;
  range: number; // 1..5
  aoe: 'single' | 'all' | 'self';
  damageType: DamageTypeId;
  powerMult: number; // balanced base multiplier before evolution/awakening
  healRatio?: number; // fraction of maxHp healed (e.g. 0.25)
  lifestealRatio?: number; // fraction of damage dealt restored as HP
  statuses: AbilityStatusEffect[];
  manaCost: number;
  cooldown: number; // turns (0..5)
  vfx: AbilityVfxId;
  color: string;
  accentColor: string;
  synergyName?: string;
  masteryLevel: number; // 1..10
  masteryXp: number;
  masteryXpToNext: number;
  uses: number;
  evolutionTier: EvolutionTier;
  awakened?: boolean;
  source: DiscoverySource;
  description: string;
  createdAt: number;
}

export interface AbilityBlueprintInput {
  name?: string;
  primaryElement: ElementId;
  secondaryElement?: ElementId;
  shape: AbilityShapeId;
  delivery: DeliveryMethodId;
}

export interface CombinationValidation {
  valid: boolean;
  reasons: string[];
  warnings: string[];
  dustCost: number;
  synergyKey?: string;
  synergyTitle?: string;
}

export interface AwakeningDefinition {
  id: string;
  name: string;
  element: ElementId;
  conditionDesc: string;
  bonusSummary: string;
  powerBonusPct: number;
  costReductionPct: number;
}

export interface DiscoveryEntry {
  id: string;
  kind: 'element' | 'shape' | 'delivery' | 'ability' | 'awakening' | 'combo';
  refId: string;
  name: string;
  source: DiscoverySource;
  detail: string;
  discoveredAt: number;
}

export interface AbilitySystemState {
  discoveredElements: ElementId[];
  discoveredShapes: AbilityShapeId[];
  discoveredDeliveries: DeliveryMethodId[];
  abilities: ModularAbility[];
  equippedAbilityIds: string[]; // max 6 active battle slots
  discoveredCombos: string[]; // canonical sorted pair keys e.g. "earth+fire"
  unlockedAwakenings: string[];
  journal: DiscoveryEntry[];
  synthesisCount: number;
}
