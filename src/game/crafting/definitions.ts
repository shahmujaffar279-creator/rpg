import { ElementId } from '../abilities/types';
import { EquipSlot, Rarity } from '../types';
import { WorldBiomeId } from '../world/types';
import { EquipmentCategory, MaterialId, MaterialTier, ProfessionId } from './types';

export interface EquipmentCategoryDef {
  id: EquipmentCategory;
  name: string;
  noun: string;
  slot: EquipSlot;
  iconKey: string;
  profession: ProfessionId;
  baseDurability: number;
  baseStats: {
    atk?: number;
    def?: number;
    maxHp?: number;
    maxMp?: number;
    crit?: number;
    spd?: number;
  };
  desc: string;
}

export const EQUIPMENT_CATEGORIES: Record<EquipmentCategory, EquipmentCategoryDef> = {
  sword: {
    id: 'sword',
    name: 'Sword',
    noun: 'Sword',
    slot: 'weapon',
    iconKey: 'icon_sword',
    profession: 'weaponsmith',
    baseDurability: 55,
    baseStats: { atk: 6, crit: 3 },
    desc: 'Balanced one-handed blade suited for elemental infusion.',
  },
  dagger: {
    id: 'dagger',
    name: 'Dagger',
    noun: 'Dagger',
    slot: 'weapon',
    iconKey: 'icon_sword',
    profession: 'weaponsmith',
    baseDurability: 42,
    baseStats: { atk: 4, crit: 8, spd: 3 },
    desc: 'Swift light blade built for critical strikes.',
  },
  greatsword: {
    id: 'greatsword',
    name: 'Greatsword',
    noun: 'Greatsword',
    slot: 'weapon',
    iconKey: 'icon_sword',
    profession: 'blacksmith',
    baseDurability: 68,
    baseStats: { atk: 10, crit: 2 },
    desc: 'Heavy two-handed steel with massive raw power.',
  },
  bow: {
    id: 'bow',
    name: 'Bow',
    noun: 'Bow',
    slot: 'weapon',
    iconKey: 'icon_sword',
    profession: 'weaponsmith',
    baseDurability: 48,
    baseStats: { atk: 6, crit: 6, spd: 2 },
    desc: 'Ranged limb weapon favoring agility and precision.',
  },
  spear: {
    id: 'spear',
    name: 'Spear',
    noun: 'Spear',
    slot: 'weapon',
    iconKey: 'icon_sword',
    profession: 'weaponsmith',
    baseDurability: 60,
    baseStats: { atk: 7, def: 1, crit: 4 },
    desc: 'Long polearm balancing offense and reach.',
  },
  staff: {
    id: 'staff',
    name: 'Staff',
    noun: 'Staff',
    slot: 'weapon',
    iconKey: 'icon_relic',
    profession: 'enchanter',
    baseDurability: 46,
    baseStats: { atk: 4, maxMp: 18 },
    desc: 'Arcane conduit amplifying spells and mana flow.',
  },
  shield: {
    id: 'shield',
    name: 'Shield',
    noun: 'Shield',
    slot: 'helm',
    iconKey: 'icon_helm',
    profession: 'armorsmith',
    baseDurability: 72,
    baseStats: { def: 5, maxHp: 14 },
    desc: 'Reinforced bulwark reducing incoming blows.',
  },
  armor: {
    id: 'armor',
    name: 'Armor',
    noun: 'Armor',
    slot: 'armor',
    iconKey: 'icon_armor',
    profession: 'armorsmith',
    baseDurability: 78,
    baseStats: { def: 6, maxHp: 24 },
    desc: 'Protective chest plate forged for endurance.',
  },
  helmet: {
    id: 'helmet',
    name: 'Helmet',
    noun: 'Helmet',
    slot: 'helm',
    iconKey: 'icon_helm',
    profession: 'armorsmith',
    baseDurability: 58,
    baseStats: { def: 3, maxHp: 14 },
    desc: 'Fitted headgear protecting focus and brow.',
  },
  ring: {
    id: 'ring',
    name: 'Ring',
    noun: 'Ring',
    slot: 'relic',
    iconKey: 'icon_relic',
    profession: 'jewelcrafter',
    baseDurability: 60,
    baseStats: { maxMp: 10, crit: 4 },
    desc: 'Inscribed band enhancing crit and arcane focus.',
  },
  necklace: {
    id: 'necklace',
    name: 'Necklace',
    noun: 'Necklace',
    slot: 'relic',
    iconKey: 'icon_relic',
    profession: 'jewelcrafter',
    baseDurability: 55,
    baseStats: { maxHp: 12, maxMp: 12 },
    desc: 'Talisman pendant harmonizing body and spirit.',
  },
  accessory: {
    id: 'accessory',
    name: 'Accessory',
    noun: 'Charm',
    slot: 'relic',
    iconKey: 'icon_relic',
    profession: 'jewelcrafter',
    baseDurability: 50,
    baseStats: { spd: 2, crit: 3, maxMp: 8 },
    desc: 'Versatile traveler charm bearing subtle enchantments.',
  },
};

export const CATEGORY_ORDER: EquipmentCategory[] = [
  'sword',
  'dagger',
  'greatsword',
  'bow',
  'spear',
  'staff',
  'shield',
  'armor',
  'helmet',
  'ring',
  'necklace',
  'accessory',
];

export interface MaterialDef {
  id: MaterialId;
  name: string;
  tier: MaterialTier;
  color: string;
  statMult: number;
  durabilityBonus: number;
  element?: ElementId;
  prefix: string;
  rarityBoost: number;
  sourceHint: string;
  biomes: WorldBiomeId[];
  isCatalystFriendly: boolean;
  specialLabel?: string;
}

export const MATERIALS: Record<MaterialId, MaterialDef> = {
  iron_ore: {
    id: 'iron_ore', name: 'Iron Ore', tier: 'common', color: '#aeb8c7',
    statMult: 1.0, durabilityBonus: 12, prefix: 'Iron', rarityBoost: 0,
    sourceHint: 'Mining rocks & crates', biomes: ['green_forest', 'dark_forest', 'snow_mountains'], isCatalystFriendly: false,
  },
  copper_ore: {
    id: 'copper_ore', name: 'Copper Ore', tier: 'common', color: '#d48d63',
    statMult: 0.96, durabilityBonus: 8, prefix: 'Copper', rarityBoost: 0,
    sourceHint: 'Mining rocks & desert ruins', biomes: ['desert', 'green_forest'], isCatalystFriendly: false,
  },
  timber: {
    id: 'timber', name: 'Oak Timber', tier: 'common', color: '#a87d52',
    statMult: 0.92, durabilityBonus: 4, prefix: 'Oak', rarityBoost: 0,
    sourceHint: 'Chopping trees', biomes: ['green_forest', 'dark_forest'], isCatalystFriendly: false,
  },
  hide: {
    id: 'hide', name: 'Beast Hide', tier: 'common', color: '#ba926a',
    statMult: 0.95, durabilityBonus: 6, prefix: 'Leather', rarityBoost: 0,
    sourceHint: 'Beasts & village crates', biomes: ['green_forest', 'swamp', 'desert'], isCatalystFriendly: false,
  },
  cloth: {
    id: 'cloth', name: 'Linen Cloth', tier: 'common', color: '#d9ccb8',
    statMult: 0.9, durabilityBonus: 2, prefix: 'Woven', rarityBoost: 0,
    sourceHint: 'Crates, urns & raiders', biomes: ['ancient_kingdom', 'green_forest'], isCatalystFriendly: false,
  },
  herb: {
    id: 'herb', name: 'Sunherb', tier: 'common', color: '#7de08c',
    statMult: 0.94, durabilityBonus: 0, element: 'nature', prefix: 'Herbal', rarityBoost: 0.04,
    sourceHint: 'Forest bushes & swamp reeds', biomes: ['green_forest', 'swamp'], isCatalystFriendly: true,
  },
  coal: {
    id: 'coal', name: 'Forge Coal', tier: 'common', color: '#767985',
    statMult: 0.98, durabilityBonus: 10, prefix: 'Tempered', rarityBoost: 0.02,
    sourceHint: 'Mining & volcanic rocks', biomes: ['volcanic_land', 'snow_mountains', 'green_forest'], isCatalystFriendly: true,
  },
  quartz: {
    id: 'quartz', name: 'Clear Quartz', tier: 'uncommon', color: '#d8e8f5',
    statMult: 1.08, durabilityBonus: 10, prefix: 'Quartz', rarityBoost: 0.08,
    sourceHint: 'Caves & Crystal Valley', biomes: ['crystal_valley', 'snow_mountains'], isCatalystFriendly: true,
  },
  fire_crystal: {
    id: 'fire_crystal', name: 'Fire Crystal', tier: 'uncommon', color: '#ff7a3b',
    statMult: 1.18, durabilityBonus: 8, element: 'fire', prefix: 'Flame', rarityBoost: 0.14,
    sourceHint: 'Deserts, Volcanic Land & imps', biomes: ['desert', 'volcanic_land'], isCatalystFriendly: true,
    specialLabel: '+Fire Power & Burn Edge',
  },
  water_crystal: {
    id: 'water_crystal', name: 'Water Crystal', tier: 'uncommon', color: '#4ab8ff',
    statMult: 1.16, durabilityBonus: 10, element: 'water', prefix: 'Tidal', rarityBoost: 0.13,
    sourceHint: 'Swamp pools & shrines', biomes: ['swamp', 'snow_mountains'], isCatalystFriendly: true,
    specialLabel: '+Water Power & Mana Flow',
  },
  ice_crystal: {
    id: 'ice_crystal', name: 'Ice Crystal', tier: 'rare', color: '#82e6ff',
    statMult: 1.24, durabilityBonus: 14, element: 'ice', prefix: 'Frost', rarityBoost: 0.18,
    sourceHint: 'Snow Mountains & Frost Wisps', biomes: ['snow_mountains', 'crystal_valley'], isCatalystFriendly: true,
    specialLabel: '+Ice Power & Chill Guard',
  },
  lightning_core: {
    id: 'lightning_core', name: 'Lightning Core', tier: 'rare', color: '#ffe052',
    statMult: 1.28, durabilityBonus: 10, element: 'lightning', prefix: 'Thunder', rarityBoost: 0.2,
    sourceHint: 'Crystal Valley & Ancient Kingdom', biomes: ['crystal_valley', 'ancient_kingdom'], isCatalystFriendly: true,
    specialLabel: '+Lightning Power & Quick Cast',
  },
  wind_feather: {
    id: 'wind_feather', name: 'Wind Feather', tier: 'uncommon', color: '#8ef0c5',
    statMult: 1.14, durabilityBonus: 4, element: 'wind', prefix: 'Tempest', rarityBoost: 0.12,
    sourceHint: 'Bats, peaks & meadows', biomes: ['green_forest', 'snow_mountains'], isCatalystFriendly: true,
    specialLabel: '+Wind Power & Agility',
  },
  earth_core: {
    id: 'earth_core', name: 'Earth Core', tier: 'uncommon', color: '#c49a6c',
    statMult: 1.18, durabilityBonus: 24, element: 'earth', prefix: 'Granite', rarityBoost: 0.14,
    sourceHint: 'Stone Golems & deep rocks', biomes: ['desert', 'green_forest'], isCatalystFriendly: true,
    specialLabel: '+Earth Power & Durability',
  },
  nature_sap: {
    id: 'nature_sap', name: 'Elder Sap', tier: 'uncommon', color: '#63d979',
    statMult: 1.15, durabilityBonus: 12, element: 'nature', prefix: 'Sylvan', rarityBoost: 0.13,
    sourceHint: 'Harvesting ancient trees', biomes: ['green_forest', 'swamp'], isCatalystFriendly: true,
    specialLabel: '+Nature Power & Vitality',
  },
  light_shard: {
    id: 'light_shard', name: 'Light Shard', tier: 'rare', color: '#ffe994',
    statMult: 1.26, durabilityBonus: 14, element: 'light', prefix: 'Solar', rarityBoost: 0.22,
    sourceHint: 'Ancient Kingdom & vaults', biomes: ['ancient_kingdom', 'desert'], isCatalystFriendly: true,
    specialLabel: '+Light Power & Efficiency',
  },
  shadow_essence: {
    id: 'shadow_essence', name: 'Shadow Essence', tier: 'rare', color: '#a875ff',
    statMult: 1.26, durabilityBonus: 10, element: 'shadow', prefix: 'Umbral', rarityBoost: 0.22,
    sourceHint: 'Dark Forest & cultists', biomes: ['dark_forest', 'volcanic_land'], isCatalystFriendly: true,
    specialLabel: '+Shadow Power & Crit DMG',
  },
  blood_vial: {
    id: 'blood_vial', name: 'Crimson Vial', tier: 'rare', color: '#e0485a',
    statMult: 1.25, durabilityBonus: 8, element: 'blood', prefix: 'Sanguine', rarityBoost: 0.2,
    sourceHint: 'Ghouls, cultists & Volcanic Land', biomes: ['volcanic_land', 'dark_forest'], isCatalystFriendly: true,
    specialLabel: '+Blood Power & Lifesteal',
  },
  venom_sac: {
    id: 'venom_sac', name: 'Venom Sac', tier: 'uncommon', color: '#6ce063',
    statMult: 1.16, durabilityBonus: 6, element: 'poison', prefix: 'Venom', rarityBoost: 0.14,
    sourceHint: 'Crypt Spiders & Swamp mobs', biomes: ['swamp', 'dark_forest'], isCatalystFriendly: true,
    specialLabel: '+Poison Power & Bane',
  },
  arcane_crystal: {
    id: 'arcane_crystal', name: 'Arcane Crystal', tier: 'rare', color: '#b894ff',
    statMult: 1.3, durabilityBonus: 12, element: 'arcane', prefix: 'Astral', rarityBoost: 0.24,
    sourceHint: 'Crystal Valley & Tomes', biomes: ['crystal_valley', 'ancient_kingdom'], isCatalystFriendly: true,
    specialLabel: '+Arcane Power & -Mana Cost',
  },
  mithril_ore: {
    id: 'mithril_ore', name: 'Mithril Ore', tier: 'epic', color: '#9cf2ff',
    statMult: 1.48, durabilityBonus: 34, prefix: 'Mithril', rarityBoost: 0.34,
    sourceHint: 'Rare mining in high-tier biomes', biomes: ['snow_mountains', 'crystal_valley'], isCatalystFriendly: true,
    specialLabel: '+All Skill Power & High Durability',
  },
  dragon_scale: {
    id: 'dragon_scale', name: 'Dragon Scale', tier: 'legendary', color: '#ff8a5b',
    statMult: 1.65, durabilityBonus: 48, element: 'fire', prefix: 'Dragon', rarityBoost: 0.45,
    sourceHint: 'Ice Drakes, elites & bosses', biomes: ['snow_mountains', 'volcanic_land'], isCatalystFriendly: true,
    specialLabel: '+Dragonic Resilience & Skill Power',
  },
  astral_ingot: {
    id: 'astral_ingot', name: 'Astral Ingot', tier: 'legendary', color: '#d7a8ff',
    statMult: 1.68, durabilityBonus: 40, element: 'arcane', prefix: 'Celestial', rarityBoost: 0.48,
    sourceHint: 'Vault chests & boss rewards', biomes: ['crystal_valley', 'ancient_kingdom'], isCatalystFriendly: true,
    specialLabel: '-1 Cooldown & +Arcane Mastery',
  },
  phoenix_ash: {
    id: 'phoenix_ash', name: 'Phoenix Ash', tier: 'epic', color: '#ffd166',
    statMult: 1.5, durabilityBonus: 26, element: 'fire', prefix: 'Phoenix', rarityBoost: 0.36,
    sourceHint: 'Volcanic ruins & rare chests', biomes: ['volcanic_land'], isCatalystFriendly: true,
    specialLabel: '+Fire/Light Power & Recovery',
  },
  obsidian_heart: {
    id: 'obsidian_heart', name: 'Obsidian Heart', tier: 'legendary', color: '#ff5270',
    statMult: 1.75, durabilityBonus: 55, element: 'shadow', prefix: 'Sovereign', rarityBoost: 0.52,
    sourceHint: 'Malakor, The Ashen Sovereign', biomes: ['volcanic_land'], isCatalystFriendly: true,
    specialLabel: 'Mythic Synergy · -1 CD & +Skill Power',
  },
};

export const MATERIAL_ORDER: MaterialId[] = Object.keys(MATERIALS) as MaterialId[];

export interface ProfessionDef {
  id: ProfessionId;
  name: string;
  color: string;
  bonusText: string;
}

export const PROFESSIONS: Record<ProfessionId, ProfessionDef> = {
  blacksmith: { id: 'blacksmith', name: 'Blacksmith', color: '#f08c54', bonusText: '+5 Durability & Upgrade Mastery' },
  weaponsmith: { id: 'weaponsmith', name: 'Weaponsmith', color: '#ffad7d', bonusText: '+3% Weapon Rarity Odds / lvl' },
  armorsmith: { id: 'armorsmith', name: 'Armorsmith', color: '#8ac7ff', bonusText: '+4% Armor Durability & DEF / lvl' },
  alchemist: { id: 'alchemist', name: 'Alchemist', color: '#7be69b', bonusText: '+Poison/Nature/Blood Synergy' },
  enchanter: { id: 'enchanter', name: 'Enchanter', color: '#c89eff', bonusText: '+Elemental Amp & Mana Efficiency' },
  jewelcrafter: { id: 'jewelcrafter', name: 'Jewelcrafter', color: '#ffd86b', bonusText: '+Crit & Relic Rarity Odds / lvl' },
};

export const PROFESSION_ORDER: ProfessionId[] = [
  'blacksmith',
  'weaponsmith',
  'armorsmith',
  'alchemist',
  'enchanter',
  'jewelcrafter',
];

export const ALL_RARITY_ORDER: Rarity[] = [
  'common',
  'uncommon',
  'rare',
  'epic',
  'legendary',
  'mythic',
  'unique',
];
