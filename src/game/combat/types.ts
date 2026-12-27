import { ElementId, ModularAbility } from '../abilities/types';
import { MaterialId } from '../crafting/types';
import { SfxName } from '../audio';
import {
  EnemyId,
  EquipmentState,
  GearItem,
  InventoryItem,
  StatusEffectType,
  StatusInstance,
} from '../types';
import { WorldBiomeId } from '../world/types';

export type WeaponCombatCategory =
  | 'sword'
  | 'dagger'
  | 'greatsword'
  | 'bow'
  | 'spear'
  | 'staff'
  | 'shield';

export interface WeaponProfile {
  category: WeaponCombatCategory;
  name: string;
  attackCooldown: number; // seconds
  specialCooldown: number; // seconds
  staminaCost: number;
  secondaryStaminaCost: number;
  specialStaminaCost: number;
  range: number; // tiles
  arcRad: number; // radians for melee arc
  damageMult: number;
  specialMult: number;
  critBonus: number; // extra percentage points
  knockback: number; // tiles/sec impulse
  moveMult: number; // 0.85..1.05
  isRanged: boolean;
  projectileSpeed: number; // tiles/sec
  comboHits: number;
  slashStyle: 'slash' | 'thrust' | 'slam' | 'spin' | 'cast' | 'block';
  color: string;
  sound: SfxName;
  specialSound: SfxName;
  secondaryLabel: string;
  specialLabel: string;
}

export type EnemyArchetype =
  | 'melee'
  | 'ranged'
  | 'fast'
  | 'heavy'
  | 'magic'
  | 'elite'
  | 'boss';

export type EnemyAiState =
  | 'idle'
  | 'patrol'
  | 'detect'
  | 'chase'
  | 'attack'
  | 'dodge'
  | 'retreat'
  | 'return';

export interface ActiveEnemyEntity {
  uid: string;
  worldEnemyId: string | null; // null if summoned minion
  defId: EnemyId;
  name: string;
  spriteKey: string;
  biome: WorldBiomeId;
  archetype: EnemyArchetype;
  size: 'sm' | 'md' | 'lg' | 'boss';
  isElite: boolean;
  isBoss: boolean;
  bossPhase: 1 | 2 | 3;
  enraged: boolean;
  summonCount: number;
  pack: EnemyId[];

  x: number;
  y: number;
  vx: number;
  vy: number;
  knockVx: number;
  knockVy: number;
  originX: number;
  originY: number;
  patrolX: number;
  patrolY: number;
  facingLeft: boolean;

  hp: number;
  maxHp: number;
  atk: number;
  def: number;
  spd: number; // move speed in tiles/sec
  xp: number;
  gold: number;
  dust: number;
  weakness?: 'fire' | 'frost' | 'physical' | 'holy';
  resist?: 'fire' | 'frost' | 'physical';

  aiState: EnemyAiState;
  aiTimer: number;
  attackCooldown: number;
  abilityCooldown: number;
  dodgeCooldown: number;
  retreatCooldown: number;
  statusTickTimer: number;
  windupTimer: number;
  windupDuration: number;
  windupKind: 'melee' | 'heavy' | 'ranged' | 'magic' | 'ring' | 'cataclysm' | 'summon' | null;
  windupTargetX: number;
  windupTargetY: number;
  windupRadius: number;
  hasStruckThisWindup: boolean;

  statuses: StatusInstance[];
  hitFlash: number;
  dying: boolean;
  deathTimer: number;
  radius: number;
}

export interface ActiveProjectile {
  id: string;
  owner: 'player' | 'enemy';
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  element: ElementId | 'physical';
  battleElement: 'physical' | 'fire' | 'frost' | 'holy';
  color: string;
  accentColor: string;
  life: number;
  maxLife: number;
  pierce: boolean;
  hitIds: Set<string>;
  aoeRadius?: number;
  lifestealRatio?: number;
  statuses?: Array<{ status: StatusEffectType; chance: number; turns: number }>;
  isCrit?: boolean;
  isBeam?: boolean;
  startX?: number;
  startY?: number;
  abilityId?: string;
}

export interface ActiveZone {
  id: string;
  owner: 'player' | 'enemy';
  kind: 'trap' | 'storm' | 'ring' | 'aura' | 'cataclysm';
  x: number;
  y: number;
  radius: number;
  damage: number;
  element: ElementId | 'physical';
  battleElement: 'physical' | 'fire' | 'frost' | 'holy';
  color: string;
  life: number;
  maxLife: number;
  tickTimer: number;
  tickInterval: number;
  lifestealRatio?: number;
  statuses?: Array<{ status: StatusEffectType; chance: number; turns: number }>;
  abilityId?: string;
}

export interface ActiveTelegraph {
  id: string;
  owner: 'enemy' | 'player';
  kind: 'circle' | 'line' | 'ring';
  x: number;
  y: number;
  tx: number;
  ty: number;
  radius: number;
  elapsed: number;
  duration: number;
  color: string;
}

export interface SlashArcEffect {
  id: string;
  x: number;
  y: number;
  angle: number;
  arcWidth: number;
  range: number;
  color: string;
  elapsed: number;
  duration: number;
  style: 'slash' | 'thrust' | 'slam' | 'spin' | 'cast' | 'block';
}

export interface CombatParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  gravity?: number;
}

export interface DamagePopup {
  id: string;
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  isCrit?: boolean;
}

export interface Afterimage {
  x: number;
  y: number;
  facingLeft: boolean;
  life: number;
  maxLife: number;
}

export interface PlayerCombatInput {
  moveX: number;
  moveY: number;
  sprint: boolean;
  block: boolean;
  aimX: number; // world tile coordinates
  aimY: number;
  primaryHeld: boolean;
  secondaryHeld: boolean;
}

export interface PlayerCombatState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  knockVx: number;
  knockVy: number;
  facing: 'left' | 'right' | 'up' | 'down';
  aimAngle: number;
  moving: boolean;
  sprinting: boolean;

  stamina: number;
  maxStamina: number;
  staminaRegenDelay: number;

  dodgeTimer: number;
  dodgeCooldown: number;
  dodgeDirX: number;
  dodgeDirY: number;
  iframeTimer: number;

  attackCooldown: number;
  secondaryCooldown: number;
  specialCooldown: number;
  comboStep: number;
  comboResetTimer: number;
  bowCharge: number; // 0..1

  blocking: boolean;
  perfectBlockWindow: number;
  hitFlash: number;
  statusTickTimer: number;
  statuses: StatusInstance[];
  abilityCooldowns: Record<string, number>; // seconds remaining
  abilityMaxCooldowns: Record<string, number>;
  stepsAccum: number;
  inCombatTimer: number; // > 0 when actively fighting
  lastTargetUid: string | null;
}

export interface EnemyKillEvent {
  enemy: ActiveEnemyEntity;
  xp: number;
  gold: number;
  dust: number;
  loot: InventoryItem[];
  materialDrops: Array<{ id: MaterialId; qty: number }>;
  isBoss: boolean;
  isElite: boolean;
  biome: WorldBiomeId;
}

export interface CombatCallbacks {
  onEnemyKilled: (ev: EnemyKillEvent) => void;
  onPlayerDamaged: (newHp: number, damage: number, attackerName: string) => void;
  onPlayerHealed: (newHp: number, newMp: number) => void;
  onManaSpent: (newMp: number) => void;
  onPlayerDied: () => void;
  onPlayerDodged: () => void;
  onPerfectBlock: (attackerName: string) => void;
  onSwordAttack: (isCrit: boolean, dmg: number) => void;
  onAbilityUsed: (ability: ModularAbility, totalDmg: number, crits: number, newCooldown: number) => void;
  onHarvestObject: (wx: number, wy: number) => void;
  onStepTile: (wx: number, wy: number) => void;
  onToast: (text: string, tone: 'amber' | 'emerald' | 'crimson' | 'sky') => void;
  onSfx: (sfx: SfxName) => void;
  onScreenShake: (intensity: number) => void;
  onEquipmentWear: (wearAmount: number) => void;
  onPhoenixRevive: (restoredHp: number) => void;
}

export interface CombatHudTarget {
  uid: string;
  name: string;
  hp: number;
  maxHp: number;
  archetype: EnemyArchetype;
  isElite: boolean;
  isBoss: boolean;
  bossPhase: 1 | 2 | 3;
  enraged: boolean;
}

export interface CombatHudSnapshot {
  stamina: number;
  maxStamina: number;
  dodgeCooldown: number;
  dodgeMaxCooldown: number;
  specialCooldown: number;
  specialMaxCooldown: number;
  weaponCategory: WeaponCombatCategory;
  weaponName: string;
  weaponSpecialLabel: string;
  weaponSecondaryLabel: string;
  blocking: boolean;
  inCombat: boolean;
  bowCharge: number;
  abilityCooldowns: Record<string, number>;
  abilityMaxCooldowns: Record<string, number>;
  statuses: StatusInstance[];
  target: CombatHudTarget | null;
  boss: CombatHudTarget | null;
  activeEnemyCount: number;
}

export interface CombatGearContext {
  equipment: EquipmentState;
  weapon: GearItem | null;
  unlockedSkills: string[];
}
