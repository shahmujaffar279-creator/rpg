import { CharacterState } from './character/types';
import {
  createConsumable,
  ENEMY_DEFS,
  generateGear,
  nextUid,
  starterGear,
  TOTAL_SKILLS,
} from './data';
import {
  BattleEnemy,
  BattleState,
  BiomeId,
  DerivedStats,
  EnemyActionKind,
  EnemyId,
  EnemyIntent,
  EquipmentState,
  GameRunStats,
  HeroStats,
  InventoryItem,
  SavePayload,
  StatusEffectType,
  StatusInstance,
} from './types';

export const SAVE_KEY = 'emberdeep_save_v1';

export function createInitialHero(): HeroStats {
  return {
    level: 1,
    xp: 0,
    xpToNext: 50,
    hp: 65,
    maxHp: 65,
    mp: 18,
    maxMp: 18,
    baseAtk: 6,
    baseDef: 2,
    baseSpd: 6,
    baseCrit: 3,
    gold: 25,
    dust: 6,
    keys: 0,
    skillPoints: 0, // Ordinary human start: earn skill points through training, exploration, and combat!
    forgeBonusAtk: 0,
    forgeBonusDef: 0,
    forgeBonusHp: 0,
    phoenixUsedThisBattle: false,
  };
}

export function createInitialEquipment(): EquipmentState {
  const { weapon, armor } = starterGear();
  return {
    weapon,
    armor,
    helm: null,
    relic: null,
  };
}

export function createInitialInventory(): InventoryItem[] {
  return [
    createConsumable('hp_potion', 3),
    createConsumable('mp_potion', 2),
    createConsumable('ember_bomb', 1),
  ];
}

export function createInitialRunStats(): GameRunStats {
  return {
    battlesWon: 0,
    monstersSlain: 0,
    chestsOpened: 0,
    lootFound: 0,
    turnsTaken: 0,
    bossDefeated: false,
    allSkillsUnlocked: false,
    seenEnemies: [],
    shrineRestedFloors: [],
    tomesFound: [],
  };
}

export function computeDerivedStats(
  hero: HeroStats,
  equipment: EquipmentState,
  unlockedSkills: string[],
  character?: CharacterState
): DerivedStats {
  let atk = hero.baseAtk + hero.forgeBonusAtk;
  let def = hero.baseDef + hero.forgeBonusDef;
  let maxHp = hero.maxHp + hero.forgeBonusHp;
  let maxMp = hero.maxMp;
  let spd = hero.baseSpd;
  let crit = hero.baseCrit;
  let critMult = 1.65;
  let dodgeChance = 0;
  let spellPowerMult = 1;
  let lootBonus = 0;
  let mpRegenPerTurn = 0;
  let weaponMasteryBonus = 0;

  if (character) {
    const a = character.attributes;
    atk += Math.round(a.strength * 1.5);
    def += Math.round(a.vitality * 0.5 + a.intelligence * 0.3);
    maxHp += Math.round(a.vitality * 8);
    maxMp += Math.round(a.mana * 6);
    spd += Math.round(a.agility * 0.9);
    crit += a.dexterity * 0.65 + a.perception * 0.45 + a.luck * 0.35;
    critMult += a.dexterity * 0.015;
    dodgeChance = Math.min(45, a.agility * 0.55 + a.perception * 0.55);
    spellPowerMult = 1 + a.intelligence * 0.02;
    lootBonus = a.luck * 0.015;
    mpRegenPerTurn += Math.floor(a.mana / 5);
    weaponMasteryBonus = Math.max(0, character.weaponMastery.level - 1) * 0.04;
    atk = Math.round(atk * (1 + weaponMasteryBonus));
  }

  const gearList = [equipment.weapon, equipment.armor, equipment.helm, equipment.relic];
  for (const g of gearList) {
    if (!g) continue;
    const broken = g.durability !== undefined && g.durability <= 0;
    const eff = broken ? 0.6 : 1;
    atk += Math.round((g.stats.atk || 0) * eff);
    def += Math.round((g.stats.def || 0) * eff);
    maxHp += Math.round((g.stats.maxHp || 0) * eff);
    maxMp += Math.round((g.stats.maxMp || 0) * eff);
    spd += Math.round((g.stats.spd || 0) * eff);
    crit += (g.stats.crit || 0) * eff;
    if (g.passiveBonus?.critDamagePct) {
      critMult += (g.passiveBonus.critDamagePct / 100) * (broken ? 0.5 : 1);
    }
  }

  if (unlockedSkills.includes('keen_edge')) {
    crit += 14;
    critMult += 0.25;
  }
  if (unlockedSkills.includes('executioner')) {
    atk += 8;
  }
  if (unlockedSkills.includes('arcane_well')) {
    maxMp += 30;
    mpRegenPerTurn += 4;
  }
  if (unlockedSkills.includes('meteor_storm')) {
    maxMp += 15;
  }
  if (unlockedSkills.includes('ironclad')) {
    def = Math.round(def * 1.3);
    maxHp += 35;
  }
  if (unlockedSkills.includes('phoenix_grace')) {
    maxHp += 55;
  }

  const hasMastery = unlockedSkills.length >= TOTAL_SKILLS;
  if (hasMastery) {
    atk = Math.round(atk * 1.15);
    def = Math.round(def * 1.15);
    maxHp = Math.round(maxHp * 1.15);
    maxMp = Math.round(maxMp * 1.15);
    crit += 8;
  }

  return {
    atk,
    def,
    maxHp,
    maxMp,
    spd,
    crit: Math.min(75, Math.round(crit)),
    critMult,
    hasMastery,
    dodgeChance,
    spellPowerMult,
    lootBonus,
    mpRegenPerTurn,
    weaponMasteryBonus,
  };
}

export function addOrStackItem(inv: InventoryItem[], item: InventoryItem): InventoryItem[] {
  if (item.kind === 'gear') {
    return [...inv, item];
  }
  const existing = inv.find(
    (i) => i.kind === 'consumable' && i.consumableKind === item.consumableKind
  );
  if (existing && existing.kind === 'consumable') {
    return inv.map((i) =>
      i === existing ? { ...existing, qty: existing.qty + item.qty } : i
    );
  }
  return [...inv, item];
}

export function removeOneConsumable(inv: InventoryItem[], kind: string): InventoryItem[] {
  return inv
    .map((item) => {
      if (item.kind === 'consumable' && item.consumableKind === kind) {
        return { ...item, qty: item.qty - 1 };
      }
      return item;
    })
    .filter((item) => item.kind === 'gear' || item.qty > 0);
}

export function hasStatus(list: StatusInstance[], type: StatusEffectType): boolean {
  return list.some((s) => s.type === type && s.turns > 0);
}

export function applyStatus(
  list: StatusInstance[],
  type: StatusEffectType,
  turns: number,
  value?: number
): StatusInstance[] {
  const filtered = list.filter((s) => s.type !== type);
  return [...filtered, { type, turns, value }];
}

export function tickStatuses(list: StatusInstance[]): StatusInstance[] {
  return list
    .map((s) => ({ ...s, turns: s.turns - 1 }))
    .filter((s) => s.turns > 0);
}

export function pickEnemyIntent(enemy: BattleEnemy, round: number): EnemyIntent {
  const def = ENEMY_DEFS[enemy.defId];

  if (enemy.isBoss) {
    if (enemy.chargingCataclysm) {
      return {
        kind: 'cataclysm_release',
        label: 'Ashen Cataclysm',
        estDamage: Math.round(enemy.atk * 1.9),
        isDanger: true,
      };
    }
    const hpRatio = enemy.hp / enemy.maxHp;
    const phase: 1 | 2 | 3 = hpRatio <= 0.35 ? 3 : hpRatio <= 0.7 ? 2 : 1;
    if (round > 1 && round % 4 === 0) {
      return { kind: 'cataclysm_charge', label: 'Charging Inferno', isDanger: true };
    }
    if (phase >= 2 && round % 3 === 0) {
      return { kind: 'summon_imp', label: 'Summon Imp' };
    }
    if (phase === 3 || Math.random() > 0.45) {
      return {
        kind: 'aoe_flame',
        label: 'Flame Sweep',
        estDamage: Math.round(enemy.atk * 1.15),
        isDanger: true,
      };
    }
    return {
      kind: 'cleave',
      label: 'Obsidian Cleave',
      estDamage: Math.round(enemy.atk * 1.05),
    };
  }

  const actions = def.actions;
  const pick: EnemyActionKind = actions[Math.floor(Math.random() * actions.length)];
  switch (pick) {
    case 'heavy':
      return { kind: 'heavy', label: 'Heavy Slam', estDamage: Math.round(enemy.atk * 1.35), isDanger: true };
    case 'poison_bite':
      return { kind: 'poison_bite', label: 'Venom Bite', estDamage: Math.round(enemy.atk * 0.9) };
    case 'fireball':
      return { kind: 'fireball', label: 'Firebolt', estDamage: Math.round(enemy.atk * 1.15) };
    case 'frost_bolt':
      return { kind: 'frost_bolt', label: 'Frost Shard', estDamage: Math.round(enemy.atk * 1.12) };
    case 'drain':
      return { kind: 'drain', label: 'Soul Drain', estDamage: Math.round(enemy.atk * 0.95) };
    case 'shield_up':
      return { kind: 'shield_up', label: 'Iron Guard' };
    case 'dark_buff':
      return { kind: 'dark_buff', label: 'Dark Hex' };
    case 'cleave':
      return { kind: 'cleave', label: 'Wide Cleave', estDamage: Math.round(enemy.atk * 1.2), isDanger: true };
    default:
      return { kind: 'strike', label: 'Strike', estDamage: Math.round(enemy.atk * 0.95) };
  }
}

export function createBattleEnemy(defId: EnemyId, floorIndex: number): BattleEnemy {
  const def = ENEMY_DEFS[defId];
  const scale = def.isBoss ? 1 : 1 + floorIndex * 0.14;
  const maxHp = Math.round(def.baseHp * scale);
  const e: BattleEnemy = {
    uid: nextUid('be'),
    defId,
    name: def.title ? `${def.name}, ${def.title}` : def.name,
    spriteKey: def.spriteKey,
    hp: maxHp,
    maxHp,
    atk: Math.round(def.baseAtk * scale),
    def: Math.round(def.baseDef * scale),
    spd: def.baseSpd,
    xp: Math.round(def.xp * (1 + floorIndex * 0.12)),
    gold: Math.round(def.gold * (1 + floorIndex * 0.15)),
    dust: Math.round(def.dust * (1 + floorIndex * 0.15)),
    isBoss: def.isBoss,
    isElite: def.isElite,
    bossPhase: def.isBoss ? 1 : undefined,
    weakness: def.weakness,
    resist: def.resist,
    statuses: [],
    intent: { kind: 'strike', label: 'Strike' },
    alive: true,
    size: def.size,
  };
  e.intent = pickEnemyIntent(e, 1);
  return e;
}

export function createBattleState(
  pack: EnemyId[],
  floorIndex: number,
  biome: BiomeId,
  mapEnemyId: string | null,
  sourcePropId?: string
): BattleState {
  const enemies = pack.map((id) => createBattleEnemy(id, floorIndex));
  const isBossBattle = enemies.some((e) => e.isBoss);
  return {
    mapEnemyId,
    sourcePropId,
    biome,
    isBossBattle,
    enemies,
    selectedTargetUid: enemies[0].uid,
    turn: 'player',
    round: 1,
    heroStatuses: [],
    vfxType: null,
    vfxTick: 0,
    log: isBossBattle
      ? 'Malakor rises from the Obsidian Throne!'
      : enemies.length === 1
      ? `${enemies[0].name} blocks your path!`
      : `Encountered ${enemies.length} foes!`,
    floatingTexts: [],
    bossBanner: isBossBattle ? 'Malakor, The Ashen Sovereign' : null,
  };
}

export function calcPlayerDamage(
  atk: number,
  mult: number,
  targetDef: number,
  critChance: number,
  critMult: number,
  element: 'physical' | 'fire' | 'frost' | 'holy',
  target: BattleEnemy,
  heroStatuses: StatusInstance[]
): { dmg: number; isCrit: boolean; isWeak: boolean; isResist: boolean } {
  const hasteBonus = hasStatus(heroStatuses, 'haste') ? 1.28 : 1;
  const weakenPenalty = hasStatus(heroStatuses, 'weaken') ? 0.82 : 1;
  let raw = atk * mult * hasteBonus * weakenPenalty;

  let isWeak = false;
  let isResist = false;
  if (target.weakness === element) {
    raw *= 1.35;
    isWeak = true;
  } else if (target.resist === element) {
    raw *= 0.72;
    isResist = true;
  }

  const effectiveDef = hasStatus(target.statuses, 'weaken') ? targetDef * 0.65 : targetDef;
  const guardMult = hasStatus(target.statuses, 'guard') ? 0.58 : 1;
  const isCrit = Math.random() * 100 < critChance;
  if (isCrit) raw *= critMult;

  const variance = 0.92 + Math.random() * 0.16;
  const dmg = Math.max(4, Math.round((raw - effectiveDef * 0.55) * guardMult * variance));
  return { dmg, isCrit, isWeak, isResist };
}

export function calcEnemyDamage(
  enemyAtk: number,
  heroDef: number,
  heroStatuses: StatusInstance[],
  enemyStatuses: StatusInstance[],
  mult = 1
): number {
  const weakenMult = hasStatus(enemyStatuses, 'weaken') ? 0.78 : 1;
  const freezeMult = hasStatus(enemyStatuses, 'freeze') ? 0.85 : 1;
  let raw = enemyAtk * mult * weakenMult * freezeMult;
  const guardMult = hasStatus(heroStatuses, 'guard') || hasStatus(heroStatuses, 'counter') ? 0.48 : 1;
  const shieldMult = hasStatus(heroStatuses, 'ward_shield') ? 0.72 : 1;
  const variance = 0.92 + Math.random() * 0.16;
  return Math.max(2, Math.round((raw - heroDef * 0.62) * guardMult * shieldMult * variance));
}

export function rollBattleLoot(
  floorIndex: number,
  hasElite: boolean,
  isBoss: boolean
): InventoryItem[] {
  const items: InventoryItem[] = [];
  if (isBoss) {
    items.push(generateGear(3, 'mythic'));
    items.push(createConsumable('hp_potion', 2));
    return items;
  }
  const gearChance = hasElite ? 0.82 : 0.38;
  if (Math.random() < gearChance) {
    items.push(generateGear(floorIndex, hasElite ? 'rare' : undefined));
  }
  if (Math.random() < (hasElite ? 0.7 : 0.42)) {
    const r = Math.random();
    if (r < 0.45) items.push(createConsumable('hp_potion', 1));
    else if (r < 0.75) items.push(createConsumable('mp_potion', 1));
    else if (r < 0.9) items.push(createConsumable('ember_bomb', 1));
    else items.push(createConsumable('elixir_haste', 1));
  }
  return items;
}

export function applyXpAndLevel(
  hero: HeroStats,
  xpGain: number
): { hero: HeroStats; leveledUp: boolean; spGained: number } {
  const next = { ...hero, xp: hero.xp + xpGain };
  let leveledUp = false;
  let spGained = 0;

  while (next.xp >= next.xpToNext) {
    next.xp -= next.xpToNext;
    next.level += 1;
    next.xpToNext = Math.round(next.xpToNext * 1.32 + 20);
    next.maxHp += 18;
    next.maxMp += 8;
    next.baseAtk += 4;
    next.baseDef += 2;
    next.baseSpd += 1;
    next.hp = next.maxHp + next.forgeBonusHp + 80; // topped nicely after clamp in caller
    next.mp = next.maxMp + 60;
    next.skillPoints += 1;
    spGained += 1;
    leveledUp = true;
  }
  return { hero: next, leveledUp, spGained };
}

export function saveGame(payload: SavePayload): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
  } catch {
    // ignore quota errors
  }
}

export function loadGame(): SavePayload | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavePayload;
    if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.floors)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearSave(): void {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    // ignore
  }
}
