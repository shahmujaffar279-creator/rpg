export type GameScreen =
  | 'TITLE'
  | 'EXPLORE'
  | 'BATTLE'
  | 'GAME_OVER'
  | 'VICTORY';

export type ActiveModal =
  | null
  | 'CHARACTER'
  | 'ABILITIES'
  | 'CRAFTING'
  | 'SKILLS'
  | 'INVENTORY'
  | 'SHRINE'
  | 'PAUSE'
  | 'BESTIARY';

export type BiomeId = 'crypt' | 'catacomb' | 'reliquary' | 'sanctum';

export type TileType =
  | 'void'
  | 'wall'
  | 'floor'
  | 'floor_alt'
  | 'pillar'
  | 'door'
  | 'vault_door'
  | 'stairs_down'
  | 'stairs_up'
  | 'shrine'
  | 'hazard_decor' // moss puddle / iron grate / cracked ice / magma crack (walkable visual or rim)
  | 'rug'
  | 'rune_floor';

export type PropType =
  | 'chest'
  | 'locked_chest'
  | 'mimic_chest'
  | 'crate'
  | 'urn'
  | 'brazier'
  | 'tome'
  | 'key_pickup'
  | 'gold_pile'
  | 'potion_pickup';

export type Rarity =
  | 'common'
  | 'uncommon'
  | 'rare'
  | 'epic'
  | 'legendary'
  | 'mythic'
  | 'unique';

export type EquipSlot = 'weapon' | 'armor' | 'helm' | 'relic';

export type ConsumableKind =
  | 'hp_potion'
  | 'mp_potion'
  | 'elixir_haste'
  | 'ember_bomb'
  | 'antidote'
  | 'vault_key';

export interface StatBonus {
  atk?: number;
  def?: number;
  maxHp?: number;
  maxMp?: number;
  crit?: number; // percentage points, e.g. 5 = +5%
  spd?: number;
}

export interface GearItem {
  id: string;
  kind: 'gear';
  name: string;
  slot: EquipSlot;
  rarity: Rarity;
  level: number;
  stats: StatBonus;
  value: number; // gold value
  dustValue: number;
  iconKey: string;
  desc: string;
  // Phase 4 modular fields (optional for backward compatibility)
  category?: string;
  materialId?: string;
  catalystId?: string;
  element?: string;
  specialEffects?: string[];
  passiveBonus?: {
    elementAmp?: { element: string; pct: number };
    manaCostReductionPct?: number;
    cooldownReduction?: number;
    skillPowerPct?: number;
    lifestealBonusPct?: number;
    critDamagePct?: number;
  };
  durability?: number;
  maxDurability?: number;
  upgradeLevel?: number;
  uniqueIdentity?: string;
  craftedBy?: string;
  recipeKey?: string;
}

export interface ConsumableItem {
  id: string;
  kind: 'consumable';
  consumableKind: ConsumableKind;
  name: string;
  qty: number;
  value: number;
  iconKey: string;
  desc: string;
}

export type InventoryItem = GearItem | ConsumableItem;

export type SkillBranch = 'blade' | 'arcana' | 'ward';

export interface SkillNode {
  id: string;
  name: string;
  branch: SkillBranch;
  tier: 1 | 2 | 3 | 4;
  requires?: string;
  type: 'active' | 'passive' | 'hybrid';
  mpCost: number;
  target?: 'single' | 'all' | 'self';
  element?: 'physical' | 'fire' | 'frost' | 'holy';
  shortEffect: string;
  description: string;
  iconKey: string;
  accent: string;
}

export type EnemyId =
  | 'moss_slime'
  | 'cave_bat'
  | 'goblin_raider'
  | 'bone_guard'
  | 'shadow_hound'
  | 'crypt_spider'
  | 'ember_imp'
  | 'skeleton_archer'
  | 'stone_golem'
  | 'ghoul_stalker'
  | 'frost_wisp'
  | 'ice_drake'
  | 'spectral_knight'
  | 'shadow_cultist'
  | 'treasure_mimic'
  | 'malakor_boss';

export type StatusEffectType =
  | 'burn'
  | 'poison'
  | 'freeze'
  | 'stun'
  | 'guard'
  | 'counter'
  | 'haste'
  | 'weaken'
  | 'ward_shield';

export interface StatusInstance {
  type: StatusEffectType;
  turns: number;
  value?: number;
}

export type EnemyActionKind =
  | 'strike'
  | 'heavy'
  | 'poison_bite'
  | 'fireball'
  | 'frost_bolt'
  | 'drain'
  | 'shield_up'
  | 'aoe_flame'
  | 'summon_imp'
  | 'cataclysm_charge'
  | 'cataclysm_release'
  | 'dark_buff'
  | 'cleave';

export interface EnemyIntent {
  kind: EnemyActionKind;
  label: string;
  estDamage?: number;
  isDanger?: boolean;
}

export interface EnemyDefinition {
  id: EnemyId;
  name: string;
  title?: string;
  spriteKey: string;
  biome: BiomeId[];
  isBoss?: boolean;
  isElite?: boolean;
  baseHp: number;
  baseAtk: number;
  baseDef: number;
  baseSpd: number;
  xp: number;
  gold: number;
  dust: number;
  weakness?: 'fire' | 'frost' | 'physical' | 'holy';
  resist?: 'fire' | 'frost' | 'physical';
  actions: EnemyActionKind[];
  lore: string;
  size: 'sm' | 'md' | 'lg' | 'boss';
}

export interface BattleEnemy {
  uid: string;
  defId: EnemyId;
  name: string;
  spriteKey: string;
  hp: number;
  maxHp: number;
  atk: number;
  def: number;
  spd: number;
  xp: number;
  gold: number;
  dust: number;
  isBoss?: boolean;
  isElite?: boolean;
  bossPhase?: 1 | 2 | 3;
  chargingCataclysm?: boolean;
  weakness?: 'fire' | 'frost' | 'physical' | 'holy';
  resist?: 'fire' | 'frost' | 'physical';
  statuses: StatusInstance[];
  intent: EnemyIntent;
  alive: boolean;
  hitFlash?: number;
  lunge?: boolean;
  size: 'sm' | 'md' | 'lg' | 'boss';
}

export interface MapProp {
  id: string;
  x: number;
  y: number;
  type: PropType;
  opened?: boolean;
  broken?: boolean;
  label?: string;
}

export interface MapEnemy {
  id: string;
  x: number;
  y: number;
  leaderId: EnemyId;
  pack: EnemyId[];
  defeated?: boolean;
  patrolOriginX: number;
  patrolOriginY: number;
  isBoss?: boolean;
  isElite?: boolean;
}

export interface DungeonRoom {
  x: number;
  y: number;
  w: number;
  h: number;
  cx: number;
  cy: number;
  tag?: 'start' | 'stairs' | 'shrine' | 'vault' | 'tome' | 'boss' | 'normal';
}

export interface DungeonFloor {
  index: number; // 0..3
  name: string;
  subtitle: string;
  biome: BiomeId;
  width: number;
  height: number;
  tiles: TileType[][];
  explored: boolean[][];
  visible: boolean[][];
  rooms: DungeonRoom[];
  props: MapProp[];
  enemies: MapEnemy[];
  stairsUp?: { x: number; y: number };
  stairsDown?: { x: number; y: number };
  shrinePos?: { x: number; y: number };
  tomeCollected?: boolean;
  clearedBonusAwarded?: boolean;
}

export interface HeroStats {
  level: number;
  xp: number;
  xpToNext: number;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  baseAtk: number;
  baseDef: number;
  baseSpd: number;
  baseCrit: number;
  gold: number;
  dust: number;
  keys: number;
  skillPoints: number;
  forgeBonusAtk: number;
  forgeBonusDef: number;
  forgeBonusHp: number;
  phoenixUsedThisBattle: boolean;
}

export interface DerivedStats {
  atk: number;
  def: number;
  maxHp: number;
  maxMp: number;
  spd: number;
  crit: number;
  critMult: number;
  hasMastery: boolean;
  dodgeChance: number;
  spellPowerMult: number;
  lootBonus: number;
  mpRegenPerTurn: number;
  weaponMasteryBonus: number;
}

export interface EquipmentState {
  weapon: GearItem | null;
  armor: GearItem | null;
  helm: GearItem | null;
  relic: GearItem | null;
}

export interface BattleFloatingText {
  id: string;
  target: 'hero' | string; // 'hero' or enemy uid
  text: string;
  color: string;
  isCrit?: boolean;
}

export interface BattleRewardSummary {
  xp: number;
  gold: number;
  dust: number;
  loot: InventoryItem[];
  leveledUp: boolean;
  newLevel: number;
  spGained: number;
  bossDefeated?: boolean;
  floorClearedBonus?: boolean;
}

export interface BattleState {
  mapEnemyId: string | null;
  sourcePropId?: string;
  biome: BiomeId;
  isBossBattle: boolean;
  enemies: BattleEnemy[];
  selectedTargetUid: string;
  turn: 'player' | 'enemy' | 'animating' | 'victory' | 'defeat';
  round: number;
  heroStatuses: StatusInstance[];
  heroLunge?: boolean;
  heroHit?: boolean;
  arenaShake?: boolean;
  vfxType?:
    | 'slash'
    | 'heavy'
    | 'whirl'
    | 'fire'
    | 'frost'
    | 'lightning'
    | 'wind'
    | 'earth'
    | 'nature'
    | 'light'
    | 'blood'
    | 'water'
    | 'arcane'
    | 'meteor'
    | 'heal'
    | 'shield'
    | 'dark'
    | 'poison'
    | null;
  vfxTarget?: 'hero' | 'all' | string;
  vfxTick: number;
  log: string;
  floatingTexts: BattleFloatingText[];
  reward?: BattleRewardSummary;
  bossBanner?: string | null;
  usedPhoenix?: boolean;
  abilityCooldowns?: Record<string, number>;
}

export interface ToastNotice {
  id: string;
  text: string;
  tone: 'amber' | 'emerald' | 'crimson' | 'sky';
}

export interface GameRunStats {
  battlesWon: number;
  monstersSlain: number;
  chestsOpened: number;
  lootFound: number;
  turnsTaken: number;
  bossDefeated: boolean;
  allSkillsUnlocked: boolean;
  seenEnemies: EnemyId[];
  shrineRestedFloors: number[];
  tomesFound: number[];
}

export interface SavePayload {
  version: number;
  floorIndex: number;
  heroX: number;
  heroY: number;
  heroFacing: 'left' | 'right' | 'up' | 'down';
  hero: HeroStats;
  equipment: EquipmentState;
  inventory: InventoryItem[];
  unlockedSkills: string[];
  floors: DungeonFloor[];
  stats: GameRunStats;
}
