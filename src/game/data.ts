import {
  ConsumableItem,
  ConsumableKind,
  EnemyDefinition,
  EnemyId,
  EquipSlot,
  GearItem,
  Rarity,
  SkillNode,
} from './types';

export const TOTAL_SKILLS = 12;

export const SKILL_TREE: SkillNode[] = [
  // BLADE BRANCH
  {
    id: 'power_strike',
    name: 'Power Strike',
    branch: 'blade',
    tier: 1,
    type: 'active',
    mpCost: 8,
    target: 'single',
    element: 'physical',
    shortEffect: '1.75x ATK · Armor break',
    description: 'Deliver a crushing overhead cleave dealing 175% ATK damage and weakening enemy armor for 2 turns.',
    iconKey: 'icon_sword',
    accent: '#ef7642',
  },
  {
    id: 'keen_edge',
    name: 'Keen Edge',
    branch: 'blade',
    tier: 2,
    requires: 'power_strike',
    type: 'passive',
    mpCost: 0,
    shortEffect: '+14% Crit · +25% Crit DMG',
    description: 'Permanent precision training. Raises critical strike chance by 14% and critical damage multiplier by +0.25x.',
    iconKey: 'icon_sword',
    accent: '#ef7642',
  },
  {
    id: 'whirlwind',
    name: 'Whirlwind',
    branch: 'blade',
    tier: 3,
    requires: 'keen_edge',
    type: 'active',
    mpCost: 14,
    target: 'all',
    element: 'physical',
    shortEffect: '1.3x ATK to ALL foes',
    description: 'Spin through the battlefield in a steel tempest, striking every standing enemy for 130% ATK damage.',
    iconKey: 'icon_sword',
    accent: '#ef7642',
  },
  {
    id: 'executioner',
    name: 'Executioner',
    branch: 'blade',
    tier: 4,
    requires: 'whirlwind',
    type: 'hybrid',
    mpCost: 18,
    target: 'single',
    element: 'physical',
    shortEffect: '2.5x ATK · +50% vs low HP',
    description: 'Active: Deal 250% ATK (375% if foe is below 45% HP). Passive: +8 permanent ATK.',
    iconKey: 'icon_sword',
    accent: '#ff5252',
  },

  // ARCANA BRANCH
  {
    id: 'ember_bolt',
    name: 'Ember Bolt',
    branch: 'arcana',
    tier: 1,
    type: 'active',
    mpCost: 9,
    target: 'single',
    element: 'fire',
    shortEffect: 'Fire bolt · Burn 2 turns',
    description: 'Hurl a searing lance of flame dealing 1.55x magic damage and inflicting Burn for 2 turns.',
    iconKey: 'bomb',
    accent: '#f5a623',
  },
  {
    id: 'arcane_well',
    name: 'Arcane Well',
    branch: 'arcana',
    tier: 2,
    requires: 'ember_bolt',
    type: 'passive',
    mpCost: 0,
    shortEffect: '+30 Max MP · +4 MP/turn',
    description: 'Expand your inner reservoir. Permanently gain +30 Max MP and recover +4 MP at the start of every battle turn.',
    iconKey: 'potion_mp',
    accent: '#4aa8ff',
  },
  {
    id: 'frost_nova',
    name: 'Frost Nova',
    branch: 'arcana',
    tier: 3,
    requires: 'arcane_well',
    type: 'active',
    mpCost: 16,
    target: 'all',
    element: 'frost',
    shortEffect: 'Frost AOE · Freeze/Stun',
    description: 'Unleash glacial shards hitting all enemies for 1.35x frost damage and chilling them with Freeze (chance to Stun).',
    iconKey: 'icon_relic',
    accent: '#63d6ff',
  },
  {
    id: 'meteor_storm',
    name: 'Meteor Storm',
    branch: 'arcana',
    tier: 4,
    requires: 'frost_nova',
    type: 'hybrid',
    mpCost: 24,
    target: 'all',
    element: 'fire',
    shortEffect: '2.25x Fire AOE · Burn',
    description: 'Active: Rain blazing comets across all foes for massive fire damage + Burn. Passive: +15 Max MP.',
    iconKey: 'bomb',
    accent: '#ff8a3d',
  },

  // WARD BRANCH
  {
    id: 'mending_light',
    name: 'Mending Light',
    branch: 'ward',
    tier: 1,
    type: 'active',
    mpCost: 10,
    target: 'self',
    element: 'holy',
    shortEffect: 'Heal 48% HP · Cleanse',
    description: 'Restore 48% of your Maximum HP and purge Poison, Burn, and Weaken effects immediately.',
    iconKey: 'potion_hp',
    accent: '#4fd18a',
  },
  {
    id: 'ironclad',
    name: 'Ironclad',
    branch: 'ward',
    tier: 2,
    requires: 'mending_light',
    type: 'passive',
    mpCost: 0,
    shortEffect: '+30% DEF · +35 Max HP',
    description: 'Harden resolve and plate. Permanently boosts Defense by 30% and grants +35 Maximum HP.',
    iconKey: 'icon_armor',
    accent: '#60b8ff',
  },
  {
    id: 'aegis_counter',
    name: 'Aegis Counter',
    branch: 'ward',
    tier: 3,
    requires: 'ironclad',
    type: 'active',
    mpCost: 12,
    target: 'self',
    element: 'holy',
    shortEffect: 'Halve DMG · Counter hit',
    description: 'Raise a radiant ward for 2 turns that halves incoming damage and counters melee attackers automatically.',
    iconKey: 'icon_helm',
    accent: '#7de0c3',
  },
  {
    id: 'phoenix_grace',
    name: 'Phoenix Grace',
    branch: 'ward',
    tier: 4,
    requires: 'aegis_counter',
    type: 'hybrid',
    mpCost: 0,
    target: 'self',
    element: 'holy',
    shortEffect: '+55 Max HP · Auto-Revive',
    description: 'Passive: +55 Max HP. Once per battle, upon taking fatal damage, rise from embers with 45% HP and a shield.',
    iconKey: 'shrine',
    accent: '#f5cb5c',
  },
];

export const SKILL_MAP: Record<string, SkillNode> = Object.fromEntries(
  SKILL_TREE.map((s) => [s.id, s])
);

export const ENEMY_DEFS: Record<EnemyId, EnemyDefinition> = {
  moss_slime: {
    id: 'moss_slime',
    name: 'Moss Slime',
    spriteKey: 'moss_slime',
    biome: ['crypt'],
    baseHp: 32,
    baseAtk: 9,
    baseDef: 2,
    baseSpd: 6,
    xp: 18,
    gold: 11,
    dust: 3,
    weakness: 'fire',
    resist: 'physical',
    actions: ['strike', 'strike', 'poison_bite'],
    lore: 'A damp gel oozing between mossy flagstones. Weak to fire.',
    size: 'sm',
  },
  cave_bat: {
    id: 'cave_bat',
    name: 'Cave Bat',
    spriteKey: 'cave_bat',
    biome: ['crypt', 'catacomb'],
    baseHp: 26,
    baseAtk: 10,
    baseDef: 1,
    baseSpd: 14,
    xp: 17,
    gold: 9,
    dust: 3,
    weakness: 'frost',
    actions: ['strike', 'drain'],
    lore: 'Swift nocturnal leech clinging to dungeon arches.',
    size: 'sm',
  },
  goblin_raider: {
    id: 'goblin_raider',
    name: 'Goblin Raider',
    spriteKey: 'goblin_raider',
    biome: ['crypt'],
    baseHp: 40,
    baseAtk: 12,
    baseDef: 4,
    baseSpd: 11,
    xp: 25,
    gold: 18,
    dust: 5,
    actions: ['strike', 'strike', 'heavy'],
    lore: 'Opportunistic scavenger armed with a jagged shortsword.',
    size: 'md',
  },
  bone_guard: {
    id: 'bone_guard',
    name: 'Bone Guard',
    spriteKey: 'bone_guard',
    biome: ['crypt', 'catacomb'],
    baseHp: 48,
    baseAtk: 14,
    baseDef: 6,
    baseSpd: 8,
    xp: 30,
    gold: 20,
    dust: 6,
    weakness: 'holy',
    actions: ['strike', 'shield_up', 'heavy'],
    lore: 'Restless sentinel bound to protect forgotten tombs.',
    size: 'md',
  },
  shadow_hound: {
    id: 'shadow_hound',
    name: 'Shadow Hound',
    spriteKey: 'shadow_hound',
    biome: ['crypt', 'catacomb'],
    baseHp: 44,
    baseAtk: 15,
    baseDef: 4,
    baseSpd: 15,
    xp: 29,
    gold: 16,
    dust: 6,
    weakness: 'fire',
    actions: ['strike', 'cleave'],
    lore: 'A lean beast woven from damp shadow and embers.',
    size: 'md',
  },
  crypt_spider: {
    id: 'crypt_spider',
    name: 'Crypt Spider',
    spriteKey: 'crypt_spider',
    biome: ['catacomb'],
    baseHp: 56,
    baseAtk: 17,
    baseDef: 6,
    baseSpd: 13,
    xp: 38,
    gold: 24,
    dust: 8,
    weakness: 'fire',
    actions: ['poison_bite', 'strike', 'poison_bite'],
    lore: 'Venomous weaver nesting behind scorched amber brickwork.',
    size: 'md',
  },
  ember_imp: {
    id: 'ember_imp',
    name: 'Ember Imp',
    spriteKey: 'ember_imp',
    biome: ['catacomb', 'sanctum'],
    baseHp: 52,
    baseAtk: 19,
    baseDef: 5,
    baseSpd: 15,
    xp: 40,
    gold: 26,
    dust: 9,
    weakness: 'frost',
    resist: 'fire',
    actions: ['fireball', 'strike', 'fireball'],
    lore: 'Cackling cinder fiend conjuring volatile flame bolts.',
    size: 'sm',
  },
  skeleton_archer: {
    id: 'skeleton_archer',
    name: 'Skeleton Archer',
    spriteKey: 'skeleton_archer',
    biome: ['catacomb', 'reliquary'],
    baseHp: 60,
    baseAtk: 21,
    baseDef: 6,
    baseSpd: 14,
    xp: 44,
    gold: 28,
    dust: 9,
    weakness: 'holy',
    actions: ['strike', 'heavy'],
    lore: 'Dead-eyed marksman firing bone-tipped volleys from afar.',
    size: 'md',
  },
  stone_golem: {
    id: 'stone_golem',
    name: 'Stone Golem',
    spriteKey: 'stone_golem',
    biome: ['catacomb', 'sanctum'],
    isElite: true,
    baseHp: 112,
    baseAtk: 24,
    baseDef: 13,
    baseSpd: 5,
    xp: 68,
    gold: 46,
    dust: 16,
    weakness: 'frost',
    resist: 'physical',
    actions: ['shield_up', 'heavy', 'strike'],
    lore: 'Ancient masonry guardian powered by a glowing teal core.',
    size: 'lg',
  },
  ghoul_stalker: {
    id: 'ghoul_stalker',
    name: 'Ghoul Stalker',
    spriteKey: 'ghoul_stalker',
    biome: ['catacomb', 'reliquary'],
    baseHp: 74,
    baseAtk: 23,
    baseDef: 7,
    baseSpd: 12,
    xp: 52,
    gold: 32,
    dust: 11,
    weakness: 'fire',
    actions: ['drain', 'poison_bite', 'strike'],
    lore: 'Hunched carrion hunter that siphons vitality with every swipe.',
    size: 'md',
  },
  frost_wisp: {
    id: 'frost_wisp',
    name: 'Frost Wisp',
    spriteKey: 'frost_wisp',
    biome: ['reliquary'],
    baseHp: 78,
    baseAtk: 26,
    baseDef: 9,
    baseSpd: 16,
    xp: 62,
    gold: 38,
    dust: 13,
    weakness: 'fire',
    resist: 'frost',
    actions: ['frost_bolt', 'dark_buff', 'frost_bolt'],
    lore: 'Floating shard of sentinel spirit glowing with bitter rime.',
    size: 'sm',
  },
  ice_drake: {
    id: 'ice_drake',
    name: 'Ice Drake',
    spriteKey: 'ice_drake',
    biome: ['reliquary'],
    isElite: true,
    baseHp: 145,
    baseAtk: 31,
    baseDef: 13,
    baseSpd: 12,
    xp: 96,
    gold: 64,
    dust: 22,
    weakness: 'fire',
    resist: 'frost',
    actions: ['frost_bolt', 'cleave', 'heavy'],
    lore: 'Wingless young dragon armored in crystalline scales.',
    size: 'lg',
  },
  spectral_knight: {
    id: 'spectral_knight',
    name: 'Spectral Knight',
    spriteKey: 'spectral_knight',
    biome: ['reliquary', 'sanctum'],
    isElite: true,
    baseHp: 155,
    baseAtk: 32,
    baseDef: 15,
    baseSpd: 13,
    xp: 108,
    gold: 72,
    dust: 24,
    weakness: 'holy',
    actions: ['shield_up', 'cleave', 'heavy'],
    lore: 'Fallen champion of the Reliquary wielding a ghostly greatsword.',
    size: 'lg',
  },
  shadow_cultist: {
    id: 'shadow_cultist',
    name: 'Shadow Cultist',
    spriteKey: 'shadow_cultist',
    biome: ['reliquary', 'sanctum'],
    baseHp: 96,
    baseAtk: 29,
    baseDef: 10,
    baseSpd: 14,
    xp: 78,
    gold: 50,
    dust: 18,
    weakness: 'holy',
    actions: ['dark_buff', 'drain', 'fireball'],
    lore: 'Zealot serving the Ashen Sovereign from behind violet robes.',
    size: 'md',
  },
  treasure_mimic: {
    id: 'treasure_mimic',
    name: 'Treasure Mimic',
    spriteKey: 'treasure_mimic',
    biome: ['crypt', 'catacomb', 'reliquary'],
    isElite: true,
    baseHp: 95,
    baseAtk: 22,
    baseDef: 9,
    baseSpd: 11,
    xp: 80,
    gold: 95,
    dust: 22,
    actions: ['heavy', 'poison_bite', 'strike'],
    lore: 'A cunning ambush monster disguised as a gilded chest.',
    size: 'md',
  },
  malakor_boss: {
    id: 'malakor_boss',
    name: 'Malakor',
    title: 'The Ashen Sovereign',
    spriteKey: 'malakor_boss',
    biome: ['sanctum'],
    isBoss: true,
    isElite: true,
    baseHp: 560,
    baseAtk: 40,
    baseDef: 16,
    baseSpd: 13,
    xp: 450,
    gold: 500,
    dust: 100,
    weakness: 'frost',
    resist: 'fire',
    actions: ['cleave', 'aoe_flame', 'summon_imp', 'cataclysm_charge'],
    lore: 'Undying sovereign of the Obsidian Throne, forged in stolen embers.',
    size: 'boss',
  },
};

export const FLOOR_META = [
  {
    index: 0,
    name: 'Sunken Moss Crypts',
    subtitle: 'Floor 1 · Ancient Entryway',
    biome: 'crypt' as const,
  },
  {
    index: 1,
    name: 'Amber Torch Catacombs',
    subtitle: 'Floor 2 · The Scorched Halls',
    biome: 'catacomb' as const,
  },
  {
    index: 2,
    name: 'Frostveil Reliquary',
    subtitle: 'Floor 3 · Frozen Vaults',
    biome: 'reliquary' as const,
  },
  {
    index: 3,
    name: 'Obsidian Throne',
    subtitle: 'Floor 4 · Sanctum of Malakor',
    biome: 'sanctum' as const,
  },
];

let uidCounter = 1;
export function nextUid(prefix = 'id'): string {
  uidCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${uidCounter}`;
}

export function createConsumable(kind: ConsumableKind, qty = 1): ConsumableItem {
  switch (kind) {
    case 'hp_potion':
      return {
        id: `cons_hp`,
        kind: 'consumable',
        consumableKind: 'hp_potion',
        name: 'Health Potion',
        qty,
        value: 28,
        iconKey: 'potion_hp',
        desc: 'Restores 55% of Max HP.',
      };
    case 'mp_potion':
      return {
        id: `cons_mp`,
        kind: 'consumable',
        consumableKind: 'mp_potion',
        name: 'Mana Potion',
        qty,
        value: 26,
        iconKey: 'potion_mp',
        desc: 'Restores 50% of Max MP.',
      };
    case 'elixir_haste':
      return {
        id: `cons_haste`,
        kind: 'consumable',
        consumableKind: 'elixir_haste',
        name: 'Haste Elixir',
        qty,
        value: 45,
        iconKey: 'elixir',
        desc: 'Grants Haste (+30% ATK & SPD) for 3 turns.',
      };
    case 'ember_bomb':
      return {
        id: `cons_bomb`,
        kind: 'consumable',
        consumableKind: 'ember_bomb',
        name: 'Ember Bomb',
        qty,
        value: 40,
        iconKey: 'bomb',
        desc: 'Deals heavy Fire damage + Burn to all enemies.',
      };
    case 'antidote':
      return {
        id: `cons_antidote`,
        kind: 'consumable',
        consumableKind: 'antidote',
        name: 'Purge Tonic',
        qty,
        value: 22,
        iconKey: 'antidote',
        desc: 'Cures Poison, Burn, and Weaken, +15% HP.',
      };
    case 'vault_key':
      return {
        id: `cons_key`,
        kind: 'consumable',
        consumableKind: 'vault_key',
        name: 'Vault Key',
        qty,
        value: 60,
        iconKey: 'key_pickup',
        desc: 'Unlocks a sealed Treasure Vault or gilded chest.',
      };
  }
}

const RARITY_MULT: Record<Rarity, number> = {
  common: 1,
  uncommon: 1.32,
  rare: 1.68,
  epic: 2.02,
  legendary: 2.38,
  mythic: 2.75,
  unique: 3.1,
};

const RARITY_LABEL: Record<Rarity, string[]> = {
  common: ['Iron', 'Worn', 'Sturdy', 'Tempered'],
  uncommon: ['Mossforged', 'Bronze', 'Runed', 'Vanguard'],
  rare: ['Frostveil', 'Gilded', 'Sunfire', 'Spectral'],
  epic: ['Stormforged', 'Crystal', 'Obsidian', 'Duskborn'],
  legendary: ['Dragonic', 'Celestial', 'Phoenix', 'Ancient'],
  mythic: ['Ashen', 'Sovereign', 'Astral', 'Emberborn'],
  unique: ['Primordial', 'Eternal', 'Worldshaker', 'Mythwoven'],
};

const SLOT_NOUNS: Record<EquipSlot, string[]> = {
  weapon: ['Blade', 'Greatsword', 'Halberd', 'Claymore', 'Warblade'],
  armor: ['Plate', 'Cuirass', 'Brigandine', 'Mail', 'Aegis'],
  helm: ['Helm', 'Sallet', 'Crown', 'Visor', 'Greathelm'],
  relic: ['Signet', 'Talisman', 'Medallion', 'Charm', 'Reliquary'],
};

export const RARITY_COLORS: Record<Rarity, { text: string; border: string; bg: string; label: string }> = {
  common: {
    text: '#c8cdd6',
    border: 'rgba(160, 170, 185, 0.4)',
    bg: 'rgba(110, 120, 138, 0.14)',
    label: 'Common',
  },
  uncommon: {
    text: '#6be088',
    border: 'rgba(92, 214, 126, 0.45)',
    bg: 'rgba(56, 176, 92, 0.14)',
    label: 'Uncommon',
  },
  rare: {
    text: '#69c2ff',
    border: 'rgba(84, 182, 255, 0.5)',
    bg: 'rgba(54, 148, 232, 0.16)',
    label: 'Rare',
  },
  epic: {
    text: '#c58cff',
    border: 'rgba(197, 140, 255, 0.55)',
    bg: 'rgba(148, 86, 232, 0.17)',
    label: 'Epic',
  },
  legendary: {
    text: '#ff9e52',
    border: 'rgba(255, 158, 82, 0.62)',
    bg: 'rgba(235, 118, 42, 0.18)',
    label: 'Legendary',
  },
  mythic: {
    text: '#f5c74c',
    border: 'rgba(245, 199, 76, 0.68)',
    bg: 'rgba(232, 168, 36, 0.18)',
    label: 'Mythic',
  },
  unique: {
    text: '#ff6e9c',
    border: 'rgba(255, 110, 156, 0.72)',
    bg: 'rgba(232, 58, 122, 0.2)',
    label: 'Unique',
  },
};

export function generateGear(floorIndex: number, minRarity?: Rarity): GearItem {
  const slots: EquipSlot[] = ['weapon', 'armor', 'helm', 'relic'];
  const slot = slots[Math.floor(Math.random() * slots.length)];

  const roll = Math.random() + floorIndex * 0.16;
  let rarity: Rarity = 'common';
  if (roll > 1.32) rarity = 'mythic';
  else if (roll > 1.08) rarity = 'legendary';
  else if (roll > 0.88) rarity = 'epic';
  else if (roll > 0.68) rarity = 'rare';
  else if (roll > 0.36) rarity = 'uncommon';

  const order: Rarity[] = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic', 'unique'];
  if (minRarity && order.indexOf(rarity) < order.indexOf(minRarity)) {
    rarity = minRarity;
  }

  const mult = RARITY_MULT[rarity] * (1 + floorIndex * 0.36);
  const prefixes = RARITY_LABEL[rarity];
  const nouns = SLOT_NOUNS[slot];
  const name = `${prefixes[Math.floor(Math.random() * prefixes.length)]} ${
    nouns[Math.floor(Math.random() * nouns.length)]
  }`;

  const stats: GearItem['stats'] = {};
  let desc = '';

  if (slot === 'weapon') {
    stats.atk = Math.max(3, Math.round((5 + Math.random() * 3) * mult));
    if (rarity !== 'common') stats.crit = Math.round((2 + order.indexOf(rarity) * 2.5));
    desc = `Balanced ${rarity} blade honed for deep-delving combat.`;
  } else if (slot === 'armor') {
    stats.def = Math.max(2, Math.round((3.5 + Math.random() * 2) * mult));
    stats.maxHp = Math.round((16 + Math.random() * 10) * mult);
    desc = `Layered ${rarity} plate absorbing heavy blows.`;
  } else if (slot === 'helm') {
    stats.def = Math.max(1, Math.round((2 + Math.random() * 1.5) * mult));
    stats.maxHp = Math.round((10 + Math.random() * 6) * mult);
    if (rarity === 'rare' || rarity === 'mythic') {
      stats.maxMp = Math.round(10 * mult);
    }
    desc = `Sturdy ${rarity} headpiece guarding focus and brow.`;
  } else {
    stats.maxMp = Math.round((12 + Math.random() * 6) * mult);
    stats.spd = Math.max(1, Math.round(1.5 * mult));
    stats.crit = Math.round(2 + order.indexOf(rarity) * 2);
    if (rarity === 'rare' || rarity === 'mythic') {
      stats.atk = Math.round(2.5 * mult);
    }
    desc = `Arcane ${rarity} relic humming with dungeon resonance.`;
  }

  const iconKey =
    slot === 'weapon'
      ? 'icon_sword'
      : slot === 'armor'
      ? 'icon_armor'
      : slot === 'helm'
      ? 'icon_helm'
      : 'icon_relic';

  return {
    id: nextUid('gear'),
    kind: 'gear',
    name,
    slot,
    rarity,
    level: floorIndex + 1,
    stats,
    value: Math.round(26 * mult),
    dustValue: Math.round(6 * mult),
    iconKey,
    desc,
    durability: 45 + floorIndex * 10,
    maxDurability: 45 + floorIndex * 10,
    upgradeLevel: 0,
  };
}

export function starterGear(): { weapon: GearItem; armor: GearItem } {
  return {
    weapon: {
      id: 'starter_sword',
      kind: 'gear',
      name: 'Worn Shortsword',
      slot: 'weapon',
      rarity: 'common',
      level: 1,
      stats: { atk: 2 },
      value: 12,
      dustValue: 3,
      iconKey: 'icon_sword',
      desc: 'A plain iron blade suited for a beginner learning swordplay.',
      category: 'sword',
      materialId: 'iron_ore',
      durability: 45,
      maxDurability: 45,
      upgradeLevel: 0,
    },
    armor: {
      id: 'starter_armor',
      kind: 'gear',
      name: 'Traveler Tunic',
      slot: 'armor',
      rarity: 'common',
      level: 1,
      stats: { def: 1, maxHp: 6 },
      value: 12,
      dustValue: 3,
      iconKey: 'icon_armor',
      desc: 'Simple stitched wool and leather made for long roads.',
      category: 'armor',
      materialId: 'hide',
      durability: 50,
      maxDurability: 50,
      upgradeLevel: 0,
    },
  };
}

export const SHRINE_SHOP_ITEMS: Array<{
  kind: ConsumableKind;
  goldCost: number;
  label: string;
}> = [
  { kind: 'hp_potion', goldCost: 28, label: 'Health Potion' },
  { kind: 'mp_potion', goldCost: 24, label: 'Mana Potion' },
  { kind: 'elixir_haste', goldCost: 48, label: 'Haste Elixir' },
  { kind: 'ember_bomb', goldCost: 42, label: 'Ember Bomb' },
  { kind: 'antidote', goldCost: 20, label: 'Purge Tonic' },
  { kind: 'vault_key', goldCost: 65, label: 'Vault Key' },
];
