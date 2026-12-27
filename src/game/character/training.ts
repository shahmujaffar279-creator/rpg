import {
  AttributeId,
  Attributes,
  CharacterMilestone,
  CharacterState,
  TrainingProgress,
  TrainingResult,
  TrainingTrackId,
} from './types';

export interface AttributeMeta {
  id: AttributeId;
  name: string;
  color: string;
  effectText: (value: number) => string;
}

export const ATTRIBUTE_META: Record<AttributeId, AttributeMeta> = {
  strength: {
    id: 'strength',
    name: 'Strength',
    color: '#ef7e4d',
    effectText: (v) => `+${Math.round(v * 1.5)} ATK · +${Math.round(v * 2)}% Gather`,
  },
  agility: {
    id: 'agility',
    name: 'Agility',
    color: '#7ee0a2',
    effectText: (v) => `+${Math.round(v * 0.9)} SPD · +${(v * 0.55).toFixed(1)}% Dodge`,
  },
  vitality: {
    id: 'vitality',
    name: 'Vitality',
    color: '#f28091',
    effectText: (v) => `+${Math.round(v * 8)} Max HP · +${Math.round(v * 0.5)} DEF`,
  },
  intelligence: {
    id: 'intelligence',
    name: 'Intelligence',
    color: '#74bdff',
    effectText: (v) => `+${Math.round(v * 2)}% Spell DMG · +${Math.round(v * 0.3)} DEF`,
  },
  mana: {
    id: 'mana',
    name: 'Mana',
    color: '#6e9eff',
    effectText: (v) => `+${Math.round(v * 6)} Max MP · +${Math.floor(v / 5)} MP/turn`,
  },
  dexterity: {
    id: 'dexterity',
    name: 'Dexterity',
    color: '#ffd466',
    effectText: (v) => `+${(v * 0.65).toFixed(1)}% Crit · +${(v * 0.015).toFixed(2)}× DMG`,
  },
  perception: {
    id: 'perception',
    name: 'Perception',
    color: '#a9f0e0',
    effectText: (v) => `+${(v * 0.55).toFixed(1)}% Dodge · +${(v * 0.45).toFixed(1)}% Crit`,
  },
  luck: {
    id: 'luck',
    name: 'Luck',
    color: '#f7c8ff',
    effectText: (v) => `+${Math.round(v * 1.5)}% Gold/Dust · +${(v * 0.35).toFixed(1)}% Crit`,
  },
};

export const ATTRIBUTE_ORDER: AttributeId[] = [
  'strength',
  'agility',
  'vitality',
  'intelligence',
  'mana',
  'dexterity',
  'perception',
  'luck',
];

export interface TrainingMeta {
  id: TrainingTrackId;
  name: string;
  color: string;
  activityHint: string;
  baseXp: number;
  burstWindowMs: number;
  fullRateActions: number;
  rewards: (newLevel: number) => Partial<Attributes>;
}

export const TRAINING_META: Record<TrainingTrackId, TrainingMeta> = {
  sword: {
    id: 'sword',
    name: 'Swordsmanship',
    color: '#f08654',
    activityHint: 'Use Attack in combat',
    baseXp: 16,
    burstWindowMs: 20000,
    fullRateActions: 6,
    rewards: (lvl) => (lvl % 2 === 0 ? { strength: 1, dexterity: 1 } : { dexterity: 1 }),
  },
  agility: {
    id: 'agility',
    name: 'Agility Training',
    color: '#73e09f',
    activityHint: 'Explore and run across biomes',
    baseXp: 10,
    burstWindowMs: 14000,
    fullRateActions: 6,
    rewards: (lvl) => (lvl % 2 === 0 ? { agility: 1, perception: 1 } : { agility: 1 }),
  },
  meditation: {
    id: 'meditation',
    name: 'Meditation',
    color: '#78b8ff',
    activityHint: 'Press M to meditate peacefully',
    baseXp: 18,
    burstWindowMs: 22000,
    fullRateActions: 3, // strong anti-spam diminishing returns!
    rewards: (lvl) => (lvl % 2 === 0 ? { mana: 1, intelligence: 1 } : { mana: 1 }),
  },
  strength: {
    id: 'strength',
    name: 'Strength Conditioning',
    color: '#f09e54',
    activityHint: 'Chop trees, mine rocks, break crates',
    baseXp: 12,
    burstWindowMs: 16000,
    fullRateActions: 6,
    rewards: (lvl) => (lvl % 2 === 0 ? { strength: 1, vitality: 1 } : { strength: 1 }),
  },
  magic: {
    id: 'magic',
    name: 'Magic Mastery',
    color: '#c299ff',
    activityHint: 'Cast offensive or healing skills',
    baseXp: 20,
    burstWindowMs: 20000,
    fullRateActions: 5,
    rewards: (lvl) => (lvl % 2 === 0 ? { intelligence: 1, mana: 1 } : { intelligence: 1 }),
  },
  reflex: {
    id: 'reflex',
    name: 'Reflexes',
    color: '#80e8d4',
    activityHint: 'Dodge blows or Guard in combat',
    baseXp: 22,
    burstWindowMs: 18000,
    fullRateActions: 4,
    rewards: (lvl) => (lvl % 2 === 0 ? { perception: 1, agility: 1 } : { perception: 1 }),
  },
  combat: {
    id: 'combat',
    name: 'Battle Experience',
    color: '#f27285',
    activityHint: 'Defeat monsters & bosses',
    baseXp: 28,
    burstWindowMs: 24000,
    fullRateActions: 5,
    rewards: (lvl) =>
      lvl % 3 === 0 ? { vitality: 1, luck: 1, strength: 1 } : { vitality: 1, luck: 1 },
  },
};

export const TRAINING_ORDER: TrainingTrackId[] = [
  'sword',
  'agility',
  'meditation',
  'strength',
  'magic',
  'reflex',
  'combat',
];

export const ALL_MILESTONES: CharacterMilestone[] = [
  { id: 'first_steps', title: 'First Strides', desc: 'Reach Agility Training Lv.2' },
  { id: 'apprentice_blade', title: 'Steady Hand', desc: 'Reach Swordsmanship Lv.3' },
  { id: 'iron_worker', title: 'Hardened Body', desc: 'Reach Strength Conditioning Lv.3' },
  { id: 'calm_mind', title: 'Awakened Spirit', desc: 'Reach Meditation Lv.3' },
  { id: 'spell_adept', title: 'Arcane Student', desc: 'Reach Magic Mastery Lv.3' },
  { id: 'quick_eye', title: 'Sharp Instincts', desc: 'Reach Reflexes Lv.3' },
  { id: 'battle_tested', title: 'Battle Tested', desc: 'Reach Battle Experience Lv.3' },
  { id: 'first_dodge', title: 'Narrow Escape', desc: 'Dodge an enemy attack in combat' },
  { id: 'seasoned_wanderer', title: 'Seasoned Adventurer', desc: 'Reach 20 combined training levels' },
  { id: 'master_of_self', title: 'Forged Through Effort', desc: 'Reach 35 combined training levels' },
];

function emptyTrack(): TrainingProgress {
  return {
    xp: 0,
    level: 1,
    xpToNext: 45,
    totalActions: 0,
    recentBurst: 0,
    lastActionAt: 0,
  };
}

/**
 * Starts the player as an ordinary human traveler — no legendary bonuses,
 * no predefined class, no advanced skills, balanced humble attributes.
 */
export function createOrdinaryCharacter(): CharacterState {
  return {
    originTitle: 'Ordinary Traveler',
    attributes: {
      strength: 5,
      agility: 5,
      vitality: 5,
      intelligence: 5,
      mana: 4,
      dexterity: 5,
      perception: 5,
      luck: 5,
    },
    training: {
      sword: emptyTrack(),
      agility: emptyTrack(),
      meditation: emptyTrack(),
      strength: emptyTrack(),
      magic: emptyTrack(),
      reflex: emptyTrack(),
      combat: emptyTrack(),
    },
    weaponMastery: {
      name: 'Short Blade',
      level: 1,
      xp: 0,
      xpToNext: 60,
    },
    combatStats: {
      strikes: 0,
      crits: 0,
      dodges: 0,
      spellsCast: 0,
      damageDealt: 0,
      damageTaken: 0,
      distanceWalked: 0,
      objectsHarvested: 0,
      meditations: 0,
    },
    milestonesUnlocked: [],
  };
}

export function getCharacterRankTitle(char: CharacterState): string {
  const sum = TRAINING_ORDER.reduce((acc, k) => acc + char.training[k].level, 0);
  if (sum >= 42) return 'Transcendent Hero';
  if (sum >= 32) return 'Veteran Vanguard';
  if (sum >= 24) return 'Seasoned Adventurer';
  if (sum >= 16) return 'Trained Wanderer';
  if (sum >= 10) return 'Promising Novice';
  return 'Ordinary Traveler';
}

export function getTrainingEfficiency(track: TrainingProgress, meta: TrainingMeta, now: number): number {
  const elapsed = Math.max(0, now - track.lastActionAt);
  const decay = Math.floor(elapsed / (meta.burstWindowMs / 2));
  const effBurst = Math.max(0, track.recentBurst - decay);

  if (effBurst < meta.fullRateActions) return 1.0;
  if (effBurst < meta.fullRateActions + 4) return 0.6;
  if (effBurst < meta.fullRateActions + 8) return 0.3;
  return 0.1;
}

function checkMilestones(char: CharacterState): CharacterMilestone[] {
  const unlocked = new Set(char.milestonesUnlocked);
  const added: CharacterMilestone[] = [];
  const totalLvls = TRAINING_ORDER.reduce((acc, k) => acc + char.training[k].level, 0);

  const test = (id: string, cond: boolean) => {
    if (!cond || unlocked.has(id)) return;
    const def = ALL_MILESTONES.find((m) => m.id === id);
    if (def) {
      unlocked.add(id);
      added.push({ ...def, unlockedAt: Date.now() });
    }
  };

  test('first_steps', char.training.agility.level >= 2);
  test('apprentice_blade', char.training.sword.level >= 3);
  test('iron_worker', char.training.strength.level >= 3);
  test('calm_mind', char.training.meditation.level >= 3);
  test('spell_adept', char.training.magic.level >= 3);
  test('quick_eye', char.training.reflex.level >= 3);
  test('battle_tested', char.training.combat.level >= 3);
  test('first_dodge', char.combatStats.dodges >= 1);
  test('seasoned_wanderer', totalLvls >= 20);
  test('master_of_self', totalLvls >= 35);

  return added;
}

/**
 * Pure function applying natural training XP with sliding-window diminishing returns,
 * attribute growth on mastery level-up, weapon mastery advancement, and milestone checks.
 */
export function applyTraining(
  char: CharacterState,
  trackId: TrainingTrackId,
  bonusXp = 0,
  now = Date.now()
): { character: CharacterState; result: TrainingResult } {
  const meta = TRAINING_META[trackId];
  const prevTrack = char.training[trackId];
  const elapsed = Math.max(0, now - prevTrack.lastActionAt);
  const decay = Math.floor(elapsed / (meta.burstWindowMs / 2));
  const decayedBurst = Math.max(0, prevTrack.recentBurst - decay);
  const efficiency = getTrainingEfficiency(prevTrack, meta, now);

  const rawXp = meta.baseXp + bonusXp;
  const xpGained = Math.max(1, Math.round(rawXp * efficiency));

  const nextTrack: TrainingProgress = {
    ...prevTrack,
    xp: prevTrack.xp + xpGained,
    totalActions: prevTrack.totalActions + 1,
    recentBurst: decayedBurst + 1,
    lastActionAt: now,
  };

  const nextAttrs: Attributes = { ...char.attributes };
  const attributeBoosts: Partial<Attributes> = {};
  let leveledUp = false;

  while (nextTrack.xp >= nextTrack.xpToNext) {
    nextTrack.xp -= nextTrack.xpToNext;
    nextTrack.level += 1;
    nextTrack.xpToNext = Math.round(nextTrack.xpToNext * 1.38 + 20);
    leveledUp = true;

    const gains = meta.rewards(nextTrack.level);
    for (const [k, v] of Object.entries(gains) as Array<[AttributeId, number]>) {
      nextAttrs[k] += v;
      attributeBoosts[k] = (attributeBoosts[k] || 0) + v;
    }
  }

  // Advance Sword/Weapon Mastery in parallel with sword training
  let nextWeapon = char.weaponMastery;
  let weaponMasteryUp: number | undefined;
  if (trackId === 'sword') {
    nextWeapon = { ...char.weaponMastery, xp: char.weaponMastery.xp + xpGained };
    while (nextWeapon.xp >= nextWeapon.xpToNext) {
      nextWeapon.xp -= nextWeapon.xpToNext;
      nextWeapon.level += 1;
      nextWeapon.xpToNext = Math.round(nextWeapon.xpToNext * 1.42 + 25);
      weaponMasteryUp = nextWeapon.level;
    }
  }

  const nextChar: CharacterState = {
    ...char,
    attributes: nextAttrs,
    training: {
      ...char.training,
      [trackId]: nextTrack,
    },
    weaponMastery: nextWeapon,
    milestonesUnlocked: [...char.milestonesUnlocked],
  };

  const newMilestones = checkMilestones(nextChar);
  if (newMilestones.length > 0) {
    nextChar.milestonesUnlocked.push(...newMilestones.map((m) => m.id));
  }
  nextChar.originTitle = getCharacterRankTitle(nextChar);

  return {
    character: nextChar,
    result: {
      track: trackId,
      xpGained,
      efficiency,
      leveledUp,
      newLevel: nextTrack.level,
      attributeBoosts,
      newMilestones,
      weaponMasteryUp,
      label: `+${xpGained} ${meta.name} XP${efficiency < 1 ? ` (${Math.round(efficiency * 100)}%)` : ''}`,
    },
  };
}

export function formatAttributeBoosts(boosts: Partial<Attributes>): string {
  return (Object.entries(boosts) as Array<[AttributeId, number]>)
    .map(([k, v]) => `+${v} ${ATTRIBUTE_META[k].name}`)
    .join(', ');
}
