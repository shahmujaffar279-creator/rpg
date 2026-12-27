import { Attributes, TrainingTrackId } from '../character/types';
import { nextUid } from '../data';
import { StatusEffectType } from '../types';
import { WorldBiomeId } from '../world/types';
import {
  AWAKENING_DEFS,
  DELIVERY_DEFS,
  DELIVERY_ORDER,
  ELEMENT_DEFS,
  ELEMENT_ORDER,
  EVOLUTION_LABELS,
  SHAPE_DEFS,
  SHAPE_ORDER,
} from './definitions';
import {
  AbilityBlueprintInput,
  AbilityStatusEffect,
  AbilitySystemState,
  AbilityVfxId,
  AbilityShapeId,
  AwakeningDefinition,
  CombinationValidation,
  DeliveryMethodId,
  DiscoveryEntry,
  DiscoverySource,
  ElementId,
  EvolutionTier,
  ModularAbility,
} from './types';

interface PairSynergyRule {
  title: string;
  bonusMult: number; // e.g. 1.12
  vfx?: AbilityVfxId;
  forceAoe?: 'single' | 'all';
  bonusStatus?: { status: StatusEffectType; chance: number; turns: number };
  healBoost?: number;
  lifestealBoost?: number;
  preferredShapes?: AbilityShapeId[];
}

export function canonicalPairKey(a: ElementId, b: ElementId): string {
  return [a, b].sort().join('+');
}

/**
 * Reusable element-pair synergy table. Unlisted compatible pairs automatically
 * compose procedurally from ElementDefinition traits so thousands of combinations work.
 */
const PAIR_SYNERGIES: Record<string, PairSynergyRule> = {
  'fire+wind': {
    title: 'Inferno Storm',
    bonusMult: 1.16,
    vfx: 'meteor',
    forceAoe: 'all',
    bonusStatus: { status: 'burn', chance: 0.85, turns: 3 },
    preferredShapes: ['storm', 'wave', 'burst'],
  },
  'ice+water': {
    title: 'Frozen Wave',
    bonusMult: 1.15,
    vfx: 'frost',
    forceAoe: 'all',
    bonusStatus: { status: 'freeze', chance: 0.82, turns: 2 },
    preferredShapes: ['wave', 'nova', 'ring'],
  },
  'lightning+wind': {
    title: 'Thunder Dash',
    bonusMult: 1.16,
    vfx: 'lightning',
    bonusStatus: { status: 'haste', chance: 0.65, turns: 2 },
    preferredShapes: ['dash', 'blade', 'bolt'],
  },
  'earth+fire': {
    title: 'Magma Burst',
    bonusMult: 1.17,
    vfx: 'fire',
    forceAoe: 'all',
    bonusStatus: { status: 'burn', chance: 0.78, turns: 2 },
    preferredShapes: ['burst', 'nova', 'wave'],
  },
  'lightning+water': {
    title: 'Conductive Tempest',
    bonusMult: 1.14,
    vfx: 'lightning',
    forceAoe: 'all',
    bonusStatus: { status: 'stun', chance: 0.48, turns: 1 },
  },
  'fire+shadow': {
    title: 'Blackflame',
    bonusMult: 1.16,
    vfx: 'dark',
    bonusStatus: { status: 'burn', chance: 0.75, turns: 3 },
  },
  'nature+poison': {
    title: 'Blightbloom',
    bonusMult: 1.14,
    vfx: 'poison',
    bonusStatus: { status: 'poison', chance: 0.9, turns: 3 },
  },
  'blood+shadow': {
    title: 'Sanguine Eclipse',
    bonusMult: 1.15,
    vfx: 'blood',
    lifestealBoost: 0.22,
  },
  'arcane+light': {
    title: 'Astral Judgment',
    bonusMult: 1.17,
    vfx: 'light',
    bonusStatus: { status: 'ward_shield', chance: 0.6, turns: 2 },
  },
  'ice+wind': {
    title: 'Blizzard Gale',
    bonusMult: 1.14,
    vfx: 'frost',
    forceAoe: 'all',
    bonusStatus: { status: 'freeze', chance: 0.72, turns: 2 },
  },
  'earth+nature': {
    title: 'Thorn Quake',
    bonusMult: 1.12,
    vfx: 'nature',
    bonusStatus: { status: 'guard', chance: 0.65, turns: 2 },
  },
  'fire+light': {
    title: 'Solar Radiance',
    bonusMult: 1.15,
    vfx: 'light',
    bonusStatus: { status: 'burn', chance: 0.7, turns: 2 },
    healBoost: 0.08,
  },
  'nature+water': {
    title: 'Vital Tide',
    bonusMult: 1.1,
    vfx: 'heal',
    healBoost: 0.2,
  },
  'arcane+lightning': {
    title: 'Aether Voltage',
    bonusMult: 1.14,
    vfx: 'lightning',
    bonusStatus: { status: 'stun', chance: 0.42, turns: 1 },
  },
  'blood+fire': {
    title: 'Cinder Rite',
    bonusMult: 1.15,
    vfx: 'blood',
    lifestealBoost: 0.16,
  },
  'earth+ice': {
    title: 'Permafrost Crag',
    bonusMult: 1.13,
    vfx: 'earth',
    bonusStatus: { status: 'freeze', chance: 0.6, turns: 2 },
  },
  'arcane+shadow': {
    title: 'Void Rift',
    bonusMult: 1.15,
    vfx: 'arcane',
    bonusStatus: { status: 'weaken', chance: 0.72, turns: 2 },
  },
  'poison+wind': {
    title: 'Miasma Squall',
    bonusMult: 1.12,
    vfx: 'poison',
    forceAoe: 'all',
    bonusStatus: { status: 'poison', chance: 0.85, turns: 3 },
  },
  'light+shadow': {
    title: 'Twilight Eclipse',
    bonusMult: 1.2,
    vfx: 'arcane',
    bonusStatus: { status: 'weaken', chance: 0.75, turns: 2 },
  },
  'fire+water': {
    title: 'Scalding Steam',
    bonusMult: 1.09,
    vfx: 'water',
    bonusStatus: { status: 'weaken', chance: 0.65, turns: 2 },
  },
};

export function getElementPairSynergy(a: ElementId, b: ElementId): { key: string; rule: PairSynergyRule | null } {
  const key = canonicalPairKey(a, b);
  return { key, rule: PAIR_SYNERGIES[key] ?? null };
}

function buildProceduralSynergyTitle(
  primary: ElementId,
  secondary: ElementId | undefined,
  shape: AbilityShapeId
): string {
  const p = ELEMENT_DEFS[primary];
  const sh = SHAPE_DEFS[shape];
  if (!secondary) {
    return `${p.prefixes[0]} ${sh.noun}`;
  }
  const s = ELEMENT_DEFS[secondary];
  const pair = PAIR_SYNERGIES[canonicalPairKey(primary, secondary)];
  if (pair) return pair.title;
  return `${p.prefixes[0]} ${s.nouns[0]} ${sh.noun}`;
}

export function validateCombination(
  state: AbilitySystemState,
  input: AbilityBlueprintInput
): CombinationValidation {
  const reasons: string[] = [];
  const warnings: string[] = [];

  if (!state.discoveredElements.includes(input.primaryElement)) {
    reasons.push(`${ELEMENT_DEFS[input.primaryElement].name} element is not yet discovered.`);
  }
  if (input.secondaryElement && !state.discoveredElements.includes(input.secondaryElement)) {
    reasons.push(`${ELEMENT_DEFS[input.secondaryElement].name} element is not yet discovered.`);
  }
  if (!state.discoveredShapes.includes(input.shape)) {
    reasons.push(`${SHAPE_DEFS[input.shape].name} shape is not yet discovered.`);
  }
  if (!state.discoveredDeliveries.includes(input.delivery)) {
    reasons.push(`${DELIVERY_DEFS[input.delivery].name} delivery is not yet discovered.`);
  }

  if (input.secondaryElement && input.secondaryElement === input.primaryElement) {
    reasons.push('Choose two different elements to fuse — or evolve an existing single-element skill.');
  }

  const shapeDef = SHAPE_DEFS[input.shape];
  if (shapeDef.incompatibleDeliveries.includes(input.delivery)) {
    reasons.push(
      `${shapeDef.name} shape cannot be paired with ${DELIVERY_DEFS[input.delivery].name} delivery.`
    );
  }

  if (input.delivery === 'self' && input.shape !== 'aura') {
    reasons.push('Self Cast delivery requires the Aura shape.');
  }

  let synergyKey: string | undefined;
  let synergyTitle: string | undefined;
  if (input.secondaryElement && input.secondaryElement !== input.primaryElement) {
    const pDef = ELEMENT_DEFS[input.primaryElement];
    const sDef = ELEMENT_DEFS[input.secondaryElement];
    const hasEclipse = state.unlockedAwakenings.includes('eclipse_heart');
    if (pDef.opposes.includes(sDef.id) && !hasEclipse) {
      reasons.push(
        `${pDef.name} + ${sDef.name} oppose each other! Unlock the Eclipse Resonance awakening first.`
      );
    }
    synergyKey = canonicalPairKey(input.primaryElement, input.secondaryElement);
    const pair = PAIR_SYNERGIES[synergyKey];
    synergyTitle = pair ? pair.title : buildProceduralSynergyTitle(input.primaryElement, input.secondaryElement, input.shape);

    if (synergyKey === 'fire+water' && !['wave', 'burst', 'nova', 'ring', 'aura'].includes(input.shape)) {
      warnings.push('Unstable Steam fusion — Wave/Burst/Nova shapes stabilize it better.');
    }
    if (pair?.preferredShapes && !pair.preferredShapes.includes(input.shape)) {
      warnings.push(`Pairs best with ${pair.preferredShapes.map((sh) => SHAPE_DEFS[sh].name).join('/')} shapes.`);
    }
  }

  const dustCost = input.secondaryElement ? 12 : 4;
  return {
    valid: reasons.length === 0,
    reasons,
    warnings,
    dustCost,
    synergyKey,
    synergyTitle,
  };
}

export function previewModularAbility(
  state: AbilitySystemState,
  input: AbilityBlueprintInput,
  source: DiscoverySource = 'starter'
): { validation: CombinationValidation; ability: ModularAbility } {
  const validation = validateCombination(state, input);
  const p = ELEMENT_DEFS[input.primaryElement];
  const s = input.secondaryElement && input.secondaryElement !== input.primaryElement
    ? ELEMENT_DEFS[input.secondaryElement]
    : undefined;
  const shape = SHAPE_DEFS[input.shape];
  const delivery = DELIVERY_DEFS[input.delivery];

  const pairInfo = s ? getElementPairSynergy(p.id, s.id) : { key: undefined, rule: null };
  const rule = pairInfo.rule;

  const isSelf = shape.aoe === 'self' || input.delivery === 'self';
  const aoe: 'single' | 'all' | 'self' = isSelf ? 'self' : rule?.forceAoe ?? shape.aoe;

  // Anti-exploit balanced power scaling with soft cap
  const rawPower =
    shape.powerMult *
    delivery.powerMult *
    (s ? 1.08 : 1.0) *
    (rule ? rule.bonusMult : 1.0);
  const softCappedPower = rawPower > 2.1 ? 2.1 + (rawPower - 2.1) * 0.45 : rawPower;
  const powerMult = Math.round(Math.min(2.65, Math.max(0.75, softCappedPower)) * 100) / 100;

  // Balanced mana cost: scales super-linearly for AoE + dual element + high power
  const aoeCostMult = aoe === 'all' ? 1.18 : 1.0;
  const dualCostMult = s ? 1.24 : 1.0;
  const manaCost = Math.max(
    5,
    Math.min(48, Math.round(9 * shape.manaMult * delivery.manaMult * aoeCostMult * dualCostMult))
  );

  // Cooldown scaling: strong AoE or high-multiplier spells require recovery turns
  let cooldown = Math.max(0, shape.cooldownDelta + delivery.cooldownDelta);
  if (s && aoe === 'all') cooldown += 1;
  if (powerMult >= 1.9) cooldown = Math.max(cooldown, 2);
  if (powerMult >= 2.25) cooldown = Math.max(cooldown, 3);
  cooldown = Math.min(5, cooldown);

  const range = Math.max(1, Math.min(5, shape.range + delivery.rangeDelta));

  // Compose up to 2 balanced status effects
  const statuses: AbilityStatusEffect[] = [];
  if (rule?.bonusStatus) {
    statuses.push({
      status: rule.bonusStatus.status,
      chance: Math.min(0.92, rule.bonusStatus.chance + delivery.statusBonus * 0.5),
      turns: rule.bonusStatus.turns,
    });
  } else if (p.primaryStatus) {
    statuses.push({
      status: p.primaryStatus.status,
      chance: Math.min(0.9, p.primaryStatus.chance + delivery.statusBonus),
      turns: p.primaryStatus.turns,
    });
  }
  if (s?.primaryStatus && statuses.length < 2 && s.primaryStatus.status !== statuses[0]?.status) {
    statuses.push({
      status: s.primaryStatus.status,
      chance: Math.min(0.65, s.primaryStatus.chance * 0.7 + delivery.statusBonus * 0.4),
      turns: Math.max(1, s.primaryStatus.turns - (s.primaryStatus.status === 'stun' ? 0 : 1)),
    });
  }

  const rawHeal = (p.healRatio || 0) + (s?.healRatio || 0) * 0.65 + (rule?.healBoost || 0);
  const adjustedHeal = isSelf ? Math.max(0.22, rawHeal * 1.45) : rawHeal;
  const healRatio: number | undefined =
    adjustedHeal > 0 ? Math.min(0.5, Math.round(adjustedHeal * 100) / 100) : undefined;

  const rawLifesteal = (p.lifesteal || 0) + (s?.lifesteal || 0) * 0.6 + (rule?.lifestealBoost || 0);
  const lifestealRatio: number | undefined =
    rawLifesteal > 0 ? Math.min(0.5, Math.round(rawLifesteal * 100) / 100) : undefined;

  const damageType = isSelf && healRatio ? 'healing' : p.damageType === 'true' || s?.damageType === 'true' ? 'true' : p.damageType;
  const vfx: AbilityVfxId = rule?.vfx ?? (isSelf && healRatio ? 'heal' : p.vfx);

  const generatedName =
    input.name?.trim() ||
    buildProceduralSynergyTitle(p.id, s?.id, input.shape);

  const ability: ModularAbility = {
    id: nextUid('mod'),
    name: generatedName.slice(0, 28),
    isCustom: true,
    primaryElement: p.id,
    secondaryElement: s?.id,
    shape: input.shape,
    delivery: input.delivery,
    range,
    aoe,
    damageType,
    powerMult,
    healRatio,
    lifestealRatio,
    statuses,
    manaCost,
    cooldown,
    vfx,
    color: p.color,
    accentColor: s ? s.color : p.accent,
    synergyName: validation.synergyTitle,
    masteryLevel: 1,
    masteryXp: 0,
    masteryXpToNext: 35,
    uses: 0,
    evolutionTier: 1,
    source,
    description: isSelf
      ? `${delivery.name} ${p.name}${s ? ' + ' + s.name : ''} aura.`
      : `${p.name}${s ? ' + ' + s.name : ''} ${shape.name.toLowerCase()} (${delivery.name.toLowerCase()}).`,
    createdAt: Date.now(),
  };

  return { validation, ability };
}

function makeJournalEntry(
  kind: DiscoveryEntry['kind'],
  refId: string,
  name: string,
  source: DiscoverySource,
  detail: string
): DiscoveryEntry {
  return {
    id: nextUid('jr'),
    kind,
    refId,
    name,
    source,
    detail,
    discoveredAt: Date.now(),
  };
}

export function createStarterAbilityState(): AbilitySystemState {
  const starterSkill: ModularAbility = {
    id: 'starter_gust_blade',
    name: 'Gust Blade',
    isCustom: false,
    primaryElement: 'wind',
    shape: 'blade',
    delivery: 'melee',
    range: 1,
    aoe: 'single',
    damageType: 'physical',
    powerMult: 1.24,
    statuses: [{ status: 'haste', chance: 0.35, turns: 1 }],
    manaCost: 6,
    cooldown: 0,
    vfx: 'wind',
    color: ELEMENT_DEFS.wind.color,
    accentColor: ELEMENT_DEFS.wind.accent,
    masteryLevel: 1,
    masteryXp: 0,
    masteryXpToNext: 30,
    uses: 0,
    evolutionTier: 1,
    source: 'starter',
    description: 'A humble wind-swept slash learned on the road to Emberleaf.',
    createdAt: Date.now(),
  };

  return {
    discoveredElements: ['earth', 'wind', 'fire'],
    discoveredShapes: ['blade', 'bolt', 'burst', 'wave'],
    discoveredDeliveries: ['melee', 'projectile', 'area'],
    abilities: [starterSkill],
    equippedAbilityIds: [starterSkill.id],
    discoveredCombos: [],
    unlockedAwakenings: [],
    journal: [
      makeJournalEntry(
        'ability',
        starterSkill.id,
        starterSkill.name,
        'starter',
        'Basic traveler technique. Experiment in the Skill Lab (L) to fuse new powers.'
      ),
    ],
    synthesisCount: 0,
  };
}

export function synthesizeAbility(
  state: AbilitySystemState,
  input: AbilityBlueprintInput,
  source: DiscoverySource = 'exploration'
): { state: AbilitySystemState; ability: ModularAbility | null; validation: CombinationValidation; newCombo: boolean } {
  const { validation, ability } = previewModularAbility(state, input, source);
  if (!validation.valid) {
    return { state, ability: null, validation, newCombo: false };
  }

  let newCombo = false;
  const nextCombos = [...state.discoveredCombos];
  const nextJournal = [...state.journal];

  if (validation.synergyKey && !nextCombos.includes(validation.synergyKey)) {
    nextCombos.push(validation.synergyKey);
    newCombo = true;
    nextJournal.unshift(
      makeJournalEntry(
        'combo',
        validation.synergyKey,
        ability.synergyName || ability.name,
        'exploration',
        `Fused ${ELEMENT_DEFS[ability.primaryElement].name} + ${
          ability.secondaryElement ? ELEMENT_DEFS[ability.secondaryElement].name : ''
        }`
      )
    );
  }

  nextJournal.unshift(
    makeJournalEntry(
      'ability',
      ability.id,
      ability.name,
      source,
      `${ability.description} (${ability.manaCost} MP · ${ability.cooldown} CD)`
    )
  );

  const nextEquipped =
    state.equippedAbilityIds.length < 6
      ? [...state.equippedAbilityIds, ability.id]
      : [...state.equippedAbilityIds];

  const nextState: AbilitySystemState = {
    ...state,
    abilities: [...state.abilities, ability],
    equippedAbilityIds: nextEquipped,
    discoveredCombos: nextCombos,
    journal: nextJournal.slice(0, 60),
    synthesisCount: state.synthesisCount + 1,
  };

  return { state: nextState, ability, validation, newCombo };
}

export function discoverComponent(
  state: AbilitySystemState,
  kind: 'element' | 'shape' | 'delivery',
  refId: string,
  source: DiscoverySource,
  detail: string
): { state: AbilitySystemState; added: boolean; label: string } {
  if (kind === 'element') {
    const id = refId as ElementId;
    if (state.discoveredElements.includes(id)) return { state, added: false, label: ELEMENT_DEFS[id].name };
    const name = ELEMENT_DEFS[id].name;
    return {
      state: {
        ...state,
        discoveredElements: [...state.discoveredElements, id],
        journal: [makeJournalEntry('element', id, `${name} Element`, source, detail), ...state.journal].slice(0, 60),
      },
      added: true,
      label: `${name} Element`,
    };
  }
  if (kind === 'shape') {
    const id = refId as AbilityShapeId;
    if (state.discoveredShapes.includes(id)) return { state, added: false, label: SHAPE_DEFS[id].name };
    const name = SHAPE_DEFS[id].name;
    return {
      state: {
        ...state,
        discoveredShapes: [...state.discoveredShapes, id],
        journal: [makeJournalEntry('shape', id, `${name} Shape`, source, detail), ...state.journal].slice(0, 60),
      },
      added: true,
      label: `${name} Shape`,
    };
  }
  const id = refId as DeliveryMethodId;
  if (state.discoveredDeliveries.includes(id)) return { state, added: false, label: DELIVERY_DEFS[id].name };
  const name = DELIVERY_DEFS[id].name;
  return {
    state: {
      ...state,
      discoveredDeliveries: [...state.discoveredDeliveries, id],
      journal: [makeJournalEntry('delivery', id, `${name} Delivery`, source, detail), ...state.journal].slice(0, 60),
    },
    added: true,
    label: `${name} Delivery`,
  };
}

export function discoverFromBiome(
  state: AbilitySystemState,
  biome: WorldBiomeId,
  source: DiscoverySource = 'exploration'
): { state: AbilitySystemState; label: string | null } {
  const candidates = ELEMENT_ORDER.filter(
    (el) => ELEMENT_DEFS[el].biomes.includes(biome) && !state.discoveredElements.includes(el)
  );
  if (candidates.length > 0) {
    const res = discoverComponent(
      state,
      'element',
      candidates[0],
      source,
      `Attuned while exploring ${biome.replace(/_/g, ' ')}.`
    );
    return { state: res.state, label: res.added ? res.label : null };
  }
  return { state, label: null };
}

export function discoverAnyScroll(
  state: AbilitySystemState,
  source: DiscoverySource,
  detail: string
): { state: AbilitySystemState; label: string | null } {
  const missingEls = ELEMENT_ORDER.filter((e) => !state.discoveredElements.includes(e));
  if (missingEls.length > 0) {
    const pick = missingEls[Math.floor(Math.random() * missingEls.length)];
    const r = discoverComponent(state, 'element', pick, source, detail);
    return { state: r.state, label: r.added ? r.label : null };
  }
  const missingShapes = SHAPE_ORDER.filter((s) => !state.discoveredShapes.includes(s));
  if (missingShapes.length > 0) {
    const pick = missingShapes[Math.floor(Math.random() * missingShapes.length)];
    const r = discoverComponent(state, 'shape', pick, source, detail);
    return { state: r.state, label: r.added ? r.label : null };
  }
  const missingDel = DELIVERY_ORDER.filter((d) => !state.discoveredDeliveries.includes(d));
  if (missingDel.length > 0) {
    const pick = missingDel[Math.floor(Math.random() * missingDel.length)];
    const r = discoverComponent(state, 'delivery', pick, source, detail);
    return { state: r.state, label: r.added ? r.label : null };
  }
  return { state, label: null };
}

export function discoverFromTraining(
  state: AbilitySystemState,
  track: TrainingTrackId,
  newLevel: number
): { state: AbilitySystemState; label: string | null } {
  const unlocks: Partial<Record<TrainingTrackId, Array<{ lvl: number; kind: 'element' | 'shape' | 'delivery'; id: string }>>> = {
    sword: [{ lvl: 2, kind: 'shape', id: 'dash' }],
    agility: [{ lvl: 2, kind: 'delivery', id: 'instant' }],
    meditation: [
      { lvl: 2, kind: 'element', id: 'arcane' },
      { lvl: 3, kind: 'shape', id: 'aura' },
      { lvl: 4, kind: 'delivery', id: 'self' },
    ],
    magic: [
      { lvl: 2, kind: 'shape', id: 'storm' },
      { lvl: 3, kind: 'delivery', id: 'channel' },
      { lvl: 4, kind: 'shape', id: 'beam' },
    ],
    strength: [{ lvl: 3, kind: 'shape', id: 'nova' }],
    reflex: [
      { lvl: 2, kind: 'element', id: 'lightning' },
      { lvl: 3, kind: 'delivery', id: 'trap' },
    ],
    combat: [
      { lvl: 2, kind: 'shape', id: 'ring' },
      { lvl: 3, kind: 'element', id: 'blood' },
    ],
  };

  const list = unlocks[track] || [];
  let cur = state;
  for (const u of list) {
    if (newLevel >= u.lvl) {
      const res = discoverComponent(cur, u.kind, u.id, 'training', `Unlocked through ${track} training Lv.${u.lvl}.`);
      if (res.added) {
        return { state: res.state, label: res.label };
      }
    }
  }
  return { state, label: null };
}

export function grantAbilityUsageAndEvolve(
  state: AbilitySystemState,
  abilityId: string,
  xpGain = 14
): { state: AbilitySystemState; leveledUp: boolean; evolvedTo?: EvolutionTier; abilityName?: string } {
  let leveledUp = false;
  let evolvedTo: EvolutionTier | undefined;
  let abilityName: string | undefined;

  const nextAbilities = state.abilities.map((ab) => {
    if (ab.id !== abilityId) return ab;
    abilityName = ab.name;
    let xp = ab.masteryXp + xpGain;
    let level = ab.masteryLevel;
    let xpToNext = ab.masteryXpToNext;
    const prevTier = ab.evolutionTier;

    while (level < 10 && xp >= xpToNext) {
      xp -= xpToNext;
      level += 1;
      xpToNext = Math.round(xpToNext * 1.24 + 12);
      leveledUp = true;
    }

    const evolutionTier: EvolutionTier =
      level >= 9 ? 4 : level >= 6 ? 3 : level >= 3 ? 2 : 1;
    if (evolutionTier > prevTier) {
      evolvedTo = evolutionTier;
    }

    return {
      ...ab,
      uses: ab.uses + 1,
      masteryLevel: level,
      masteryXp: xp,
      masteryXpToNext: xpToNext,
      evolutionTier,
      awakened: evolutionTier === 4 ? true : ab.awakened,
    };
  });

  const nextJournal = evolvedTo && abilityName
    ? [
        makeJournalEntry(
          'ability',
          abilityId,
          `${abilityName} → ${EVOLUTION_LABELS[evolvedTo]}`,
          'training',
          `Evolved to Tier ${evolvedTo} through mastery.`
        ),
        ...state.journal,
      ].slice(0, 60)
    : state.journal;

  return {
    state: { ...state, abilities: nextAbilities, journal: nextJournal },
    leveledUp,
    evolvedTo,
    abilityName,
  };
}

export function checkAwakenings(
  state: AbilitySystemState,
  ctx: { bossDefeated: boolean; biomesDiscovered: number }
): { state: AbilitySystemState; unlocked: AwakeningDefinition[] } {
  const already = new Set(state.unlockedAwakenings);
  const newly: AwakeningDefinition[] = [];
  const totalUses = state.abilities.reduce((s, a) => s + a.uses, 0);
  const hasTier3 = state.abilities.some((a) => a.evolutionTier >= 3);

  const test = (id: string, cond: boolean) => {
    if (!cond || already.has(id)) return;
    const def = AWAKENING_DEFS.find((d) => d.id === id);
    if (def) {
      already.add(id);
      newly.push(def);
    }
  };

  test('ashen_sovereign', ctx.bossDefeated);
  test('world_walker', ctx.biomesDiscovered >= 8);
  test('master_alchemist', state.discoveredCombos.length >= 5);
  test(
    'eclipse_heart',
    state.discoveredElements.includes('light') &&
      state.discoveredElements.includes('shadow') &&
      hasTier3
  );
  test('frost_monarch', totalUses >= 25);
  test('crimson_bloom', state.discoveredElements.length >= 9);

  if (newly.length === 0) return { state, unlocked: [] };

  return {
    state: {
      ...state,
      unlockedAwakenings: Array.from(already),
      journal: [
        ...newly.map((n) => makeJournalEntry('awakening', n.id, n.name, 'awakening', n.bonusSummary)),
        ...state.journal,
      ].slice(0, 60),
    },
    unlocked: newly,
  };
}

/**
 * Computes effective combat stats for a modular ability factoring in Evolution Tier,
 * active Awakenings, and Phase 2 character attributes.
 */
export function computeEffectiveAbilityStats(
  ability: ModularAbility,
  state: AbilitySystemState,
  attrs?: Attributes
): {
  powerMult: number;
  manaCost: number;
  cooldown: number;
  attrBonusMult: number;
  battleElement: 'physical' | 'fire' | 'frost' | 'holy';
} {
  const tierPowerBonus =
    ability.evolutionTier === 4 ? 1.42 : ability.evolutionTier === 3 ? 1.26 : ability.evolutionTier === 2 ? 1.12 : 1.0;
  const tierCostMult =
    ability.evolutionTier === 4 ? 0.78 : ability.evolutionTier === 3 ? 0.82 : ability.evolutionTier === 2 ? 0.9 : 1.0;
  const tierCdDelta = ability.evolutionTier === 4 ? -1 : 0;

  let awakeningPowerMult = 1.0;
  let awakeningCostMult = 1.0;
  const elements = [ability.primaryElement, ability.secondaryElement].filter(Boolean) as ElementId[];
  for (const awId of state.unlockedAwakenings) {
    const def = AWAKENING_DEFS.find((d) => d.id === awId);
    if (!def) continue;
    const applies =
      elements.includes(def.element) ||
      (def.id === 'world_walker' && elements.includes('lightning')) ||
      (def.id === 'master_alchemist' && elements.length > 1) ||
      (def.id === 'frost_monarch' && elements.includes('water')) ||
      (def.id === 'crimson_bloom' && (elements.includes('nature') || elements.includes('poison')));
    if (applies) {
      awakeningPowerMult += def.powerBonusPct / 100;
      awakeningCostMult *= 1 - def.costReductionPct / 100;
    }
  }

  let attrBonusMult = 1.0;
  if (attrs) {
    const pStat = ELEMENT_DEFS[ability.primaryElement].primaryStat;
    const pVal = attrs[pStat] || 5;
    attrBonusMult += Math.max(0, pVal - 4) * 0.025;
    if (ability.secondaryElement) {
      const sStat = ELEMENT_DEFS[ability.secondaryElement].primaryStat;
      attrBonusMult += Math.max(0, (attrs[sStat] || 5) - 4) * 0.012;
    }
  }

  return {
    powerMult: Math.round(ability.powerMult * tierPowerBonus * awakeningPowerMult * 100) / 100,
    manaCost: Math.max(4, Math.round(ability.manaCost * tierCostMult * awakeningCostMult)),
    cooldown: ability.cooldown > 0 ? Math.max(1, ability.cooldown + tierCdDelta) : 0,
    attrBonusMult: Math.min(1.85, Math.round(attrBonusMult * 100) / 100),
    battleElement: ELEMENT_DEFS[ability.primaryElement].battleElement,
  };
}
