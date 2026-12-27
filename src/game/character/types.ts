export type AttributeId =
  | 'strength'
  | 'agility'
  | 'vitality'
  | 'intelligence'
  | 'mana'
  | 'dexterity'
  | 'perception'
  | 'luck';

export type Attributes = Record<AttributeId, number>;

export type TrainingTrackId =
  | 'sword'
  | 'agility'
  | 'meditation'
  | 'strength'
  | 'magic'
  | 'reflex'
  | 'combat';

export interface TrainingProgress {
  xp: number;
  level: number;
  xpToNext: number;
  totalActions: number;
  recentBurst: number; // decayed sliding counter for diminishing returns
  lastActionAt: number;
}

export interface CombatStatistics {
  strikes: number;
  crits: number;
  dodges: number;
  spellsCast: number;
  damageDealt: number;
  damageTaken: number;
  distanceWalked: number;
  objectsHarvested: number;
  meditations: number;
}

export interface CharacterMilestone {
  id: string;
  title: string;
  desc: string;
  unlockedAt?: number;
}

export interface CharacterState {
  originTitle: string;
  attributes: Attributes;
  training: Record<TrainingTrackId, TrainingProgress>;
  weaponMastery: {
    name: string;
    level: number;
    xp: number;
    xpToNext: number;
  };
  combatStats: CombatStatistics;
  milestonesUnlocked: string[];
}

export interface TrainingResult {
  track: TrainingTrackId;
  xpGained: number;
  efficiency: number; // 0.1 .. 1.0
  leveledUp: boolean;
  newLevel: number;
  attributeBoosts: Partial<Attributes>;
  newMilestones: CharacterMilestone[];
  weaponMasteryUp?: number;
  label: string;
}
