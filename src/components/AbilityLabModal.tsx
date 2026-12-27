import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BookOpen,
  Check,
  FlaskConical,
  Lock,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  computeEffectiveAbilityStats,
  previewModularAbility,
} from '../game/abilities/combiner';
import {
  AWAKENING_DEFS,
  DELIVERY_DEFS,
  DELIVERY_ORDER,
  ELEMENT_DEFS,
  ELEMENT_ORDER,
  EVOLUTION_LABELS,
  SHAPE_DEFS,
  SHAPE_ORDER,
} from '../game/abilities/definitions';
import {
  AbilityBlueprintInput,
  AbilityShapeId,
  AbilitySystemState,
  DeliveryMethodId,
  ElementId,
  ModularAbility,
} from '../game/abilities/types';
import { Attributes } from '../game/character/types';

interface AbilityLabModalProps {
  abilityState: AbilitySystemState;
  characterAttrs: Attributes;
  dust: number;
  onSynthesize: (input: AbilityBlueprintInput, dustCost: number) => void;
  onToggleEquip: (abilityId: string) => void;
  onDeleteAbility: (abilityId: string) => void;
  onClose: () => void;
}

type LabTab = 'lab' | 'collection' | 'journal' | 'awakenings';

const SOURCE_LABELS: Record<string, string> = {
  starter: 'Starter',
  exploration: 'Exploration',
  book: 'Ancient Book',
  scroll: 'Scroll',
  enemy_drop: 'Enemy Drop',
  boss_reward: 'Boss Reward',
  training: 'Training',
  hidden_location: 'Hidden Site',
  awakening: 'Awakening',
};

export const AbilityLabModal: React.FC<AbilityLabModalProps> = ({
  abilityState,
  characterAttrs,
  dust,
  onSynthesize,
  onToggleEquip,
  onDeleteAbility,
  onClose,
}) => {
  const [tab, setTab] = useState<LabTab>('lab');
  const [primaryElement, setPrimaryElement] = useState<ElementId>(
    abilityState.discoveredElements[0] || 'wind'
  );
  const [secondaryElement, setSecondaryElement] = useState<ElementId | ''>('');
  const [shape, setShape] = useState<AbilityShapeId>(
    abilityState.discoveredShapes[0] || 'blade'
  );
  const [delivery, setDelivery] = useState<DeliveryMethodId>(
    abilityState.discoveredDeliveries[0] || 'melee'
  );
  const [customName, setCustomName] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(
    abilityState.abilities[0]?.id ?? null
  );

  const blueprint: AbilityBlueprintInput = useMemo(
    () => ({
      name: customName,
      primaryElement,
      secondaryElement: secondaryElement || undefined,
      shape,
      delivery,
    }),
    [customName, primaryElement, secondaryElement, shape, delivery]
  );

  const preview = useMemo(
    () => previewModularAbility(abilityState, blueprint, 'exploration'),
    [abilityState, blueprint]
  );

  const canAfford = dust >= preview.validation.dustCost;
  const selectedAbility: ModularAbility | undefined = abilityState.abilities.find(
    (a) => a.id === selectedId
  );

  const handleForge = () => {
    if (!preview.validation.valid || !canAfford) return;
    onSynthesize(blueprint, preview.validation.dustCost);
    setCustomName('');
    setTab('collection');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="rpg-panel flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-sm">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#4a3f32] px-5 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-sm border border-[#6e5694] bg-[#1a152b]">
              <FlaskConical className="h-5 w-5 text-[#c89eff]" />
            </div>
            <div>
              <h2 className="font-pixel text-2xl text-[#f5c768]">Ability Grimoire & Lab</h2>
              <div className="text-xs font-mono-num text-[#c9bca2]">
                Elements {abilityState.discoveredElements.length}/{ELEMENT_ORDER.length}
                {' · '}Shapes {abilityState.discoveredShapes.length}/{SHAPE_ORDER.length}
                {' · '}Deliveries {abilityState.discoveredDeliveries.length}/{DELIVERY_ORDER.length}
                {' · '}Dust <span className="text-[#99f0ff]">{dust}</span>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close ability lab"
            className="rpg-btn flex h-9 w-9 items-center justify-center rounded-sm cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1.5 border-b border-[#3a332a] bg-[#0e111b] px-5 py-2 overflow-x-auto">
          {(
            [
              { id: 'lab', label: 'Skill Laboratory', icon: FlaskConical },
              { id: 'collection', label: `Collection (${abilityState.abilities.length})`, icon: Sparkles },
              { id: 'journal', label: 'Discovery Journal', icon: BookOpen },
              { id: 'awakenings', label: `Awakenings (${abilityState.unlockedAwakenings.length}/${AWAKENING_DEFS.length})`, icon: Award },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`flex items-center gap-1.5 rounded-sm px-3 py-1.5 text-xs font-medium cursor-pointer whitespace-nowrap transition-colors ${
                tab === id
                  ? 'border border-[#f0be5b] bg-[#29221a] text-[#ffe29e]'
                  : 'border border-transparent text-[#b8aa90] hover:bg-[#191d2b] hover:text-[#e8ddc8]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5">
          {tab === 'lab' && (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.25fr_0.95fr]">
              {/* Left: Component Selectors */}
              <div className="space-y-4">
                {/* Primary Element */}
                <section>
                  <div className="mb-1.5 text-xs font-semibold text-[#f0be5b]">
                    1. Primary Element
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4">
                    {ELEMENT_ORDER.map((id) => {
                      const def = ELEMENT_DEFS[id];
                      const unlocked = abilityState.discoveredElements.includes(id);
                      const active = primaryElement === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          disabled={!unlocked}
                          onClick={() => setPrimaryElement(id)}
                          className={`flex items-center justify-between rounded-sm border px-2.5 py-2 text-xs transition-colors ${
                            !unlocked
                              ? 'border-[#27242c] bg-[#0f1119] text-[#605966] cursor-not-allowed'
                              : active
                              ? 'bg-[#211d2d] text-[#fff4dc] cursor-pointer'
                              : 'border-[#3a332e] bg-[#131724] text-[#d6cab2] hover:bg-[#1b2030] cursor-pointer'
                          }`}
                          style={active ? { borderColor: def.color } : undefined}
                        >
                          <span className="truncate font-medium" style={unlocked ? { color: def.color } : undefined}>
                            {def.name}
                          </span>
                          {!unlocked && <Lock className="h-3 w-3 shrink-0 opacity-60" />}
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* Secondary Element (optional fusion) */}
                <section>
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#c89eff]">2. Secondary Element (Optional Fusion)</span>
                    {secondaryElement && (
                      <button
                        type="button"
                        onClick={() => setSecondaryElement('')}
                        className="text-[11px] text-[#f0be5b] hover:underline cursor-pointer"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4">
                    {ELEMENT_ORDER.map((id) => {
                      const def = ELEMENT_DEFS[id];
                      const unlocked = abilityState.discoveredElements.includes(id);
                      const active = secondaryElement === id;
                      const sameAsPrimary = primaryElement === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          disabled={!unlocked || sameAsPrimary}
                          onClick={() => setSecondaryElement(active ? '' : id)}
                          className={`flex items-center justify-between rounded-sm border px-2.5 py-1.5 text-[11px] transition-colors ${
                            !unlocked || sameAsPrimary
                              ? 'border-[#252229] bg-[#0e1017] text-[#595261] cursor-not-allowed'
                              : active
                              ? 'bg-[#221a30] text-[#fff4dc] cursor-pointer'
                              : 'border-[#332e2e] bg-[#121622] text-[#cfc3ac] hover:bg-[#1b2030] cursor-pointer'
                          }`}
                          style={active ? { borderColor: def.color } : undefined}
                        >
                          <span className="truncate">{def.name}</span>
                          {!unlocked && <Lock className="h-2.5 w-2.5 shrink-0 opacity-60" />}
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* Shape & Delivery */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <section>
                    <div className="mb-1.5 text-xs font-semibold text-[#8be6b2]">3. Ability Shape</div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {SHAPE_ORDER.map((id) => {
                        const def = SHAPE_DEFS[id];
                        const unlocked = abilityState.discoveredShapes.includes(id);
                        const active = shape === id;
                        return (
                          <button
                            key={id}
                            type="button"
                            disabled={!unlocked}
                            onClick={() => setShape(id)}
                            className={`flex items-center justify-between rounded-sm border px-2.5 py-1.5 text-xs ${
                              !unlocked
                                ? 'border-[#252229] bg-[#0e1017] text-[#595261] cursor-not-allowed'
                                : active
                                ? 'border-[#8be6b2] bg-[#162822] text-[#e6ffef] cursor-pointer'
                                : 'border-[#36332e] bg-[#131724] text-[#d6cab2] hover:bg-[#1c2233] cursor-pointer'
                            }`}
                          >
                            <span className="truncate">{def.name}</span>
                            {!unlocked && <Lock className="h-2.5 w-2.5 shrink-0 opacity-60" />}
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  <section>
                    <div className="mb-1.5 text-xs font-semibold text-[#78b8ff]">4. Delivery Method</div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {DELIVERY_ORDER.map((id) => {
                        const def = DELIVERY_DEFS[id];
                        const unlocked = abilityState.discoveredDeliveries.includes(id);
                        const active = delivery === id;
                        return (
                          <button
                            key={id}
                            type="button"
                            disabled={!unlocked}
                            onClick={() => setDelivery(id)}
                            className={`flex items-center justify-between rounded-sm border px-2.5 py-1.5 text-xs ${
                              !unlocked
                                ? 'border-[#252229] bg-[#0e1017] text-[#595261] cursor-not-allowed'
                                : active
                                ? 'border-[#78b8ff] bg-[#152033] text-[#e3f1ff] cursor-pointer'
                                : 'border-[#36332e] bg-[#131724] text-[#d6cab2] hover:bg-[#1c2233] cursor-pointer'
                            }`}
                          >
                            <span className="truncate">{def.name}</span>
                            {!unlocked && <Lock className="h-2.5 w-2.5 shrink-0 opacity-60" />}
                          </button>
                        );
                      })}
                    </div>
                  </section>
                </div>

                {/* Custom Name */}
                <section>
                  <label className="mb-1 block text-xs font-semibold text-[#d8ccb5]">
                    Ability Name (optional)
                  </label>
                  <input
                    type="text"
                    maxLength={28}
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    placeholder={preview.ability.name}
                    className="w-full rounded-sm border border-[#4a4035] bg-[#0f131f] px-3 py-2 text-sm text-[#f5ecd9] placeholder:text-[#6f6659] focus:border-[#f0be5b] focus:outline-none"
                  />
                </section>
              </div>

              {/* Right: Live Synthesis Preview */}
              <div className="flex flex-col justify-between rounded-sm border border-[#4f4259] bg-[#121524] p-4">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-pixel text-xl" style={{ color: preview.ability.color }}>
                        {preview.ability.name}
                      </div>
                      <div className="text-[11px] text-[#c2b59c]">
                        {preview.ability.synergyName
                          ? `Synergy · ${preview.ability.synergyName}`
                          : 'Single-Element Technique'}
                      </div>
                    </div>
                    <div
                      className="h-9 w-9 shrink-0 rounded-sm border"
                      style={{
                        borderColor: preview.ability.color,
                        background: `radial-gradient(circle, ${preview.ability.accentColor} 0%, ${preview.ability.color} 60%, #101320 100%)`,
                      }}
                    />
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2 text-xs font-mono-num">
                    <div className="rounded-sm border border-[#322f3c] bg-[#0e111b] px-2.5 py-1.5">
                      <span className="text-[#a89c87]">Power</span>
                      <div className="text-sm font-bold text-[#ffad7d]">
                        {Math.round(preview.ability.powerMult * 100)}%
                      </div>
                    </div>
                    <div className="rounded-sm border border-[#322f3c] bg-[#0e111b] px-2.5 py-1.5">
                      <span className="text-[#a89c87]">Mana Cost</span>
                      <div className="text-sm font-bold text-[#7cc2ff]">
                        {preview.ability.manaCost} MP
                      </div>
                    </div>
                    <div className="rounded-sm border border-[#322f3c] bg-[#0e111b] px-2.5 py-1.5">
                      <span className="text-[#a89c87]">Cooldown</span>
                      <div className="text-sm font-bold text-[#e8ddc8]">
                        {preview.ability.cooldown === 0 ? 'None' : `${preview.ability.cooldown} turns`}
                      </div>
                    </div>
                    <div className="rounded-sm border border-[#322f3c] bg-[#0e111b] px-2.5 py-1.5">
                      <span className="text-[#a89c87]">Target / Range</span>
                      <div className="text-sm font-bold text-[#8be6b2]">
                        {preview.ability.aoe.toUpperCase()} · R{preview.ability.range}
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 space-y-1 text-xs text-[#cfc3ac]">
                    <div>
                      Type: <span className="capitalize text-[#f3ead8]">{preview.ability.damageType}</span>
                    </div>
                    {preview.ability.statuses.length > 0 && (
                      <div>
                        Statuses:{' '}
                        {preview.ability.statuses
                          .map((st) => `${st.status} ${Math.round(st.chance * 100)}% (${st.turns}t)`)
                          .join(', ')}
                      </div>
                    )}
                    {preview.ability.healRatio && (
                      <div className="text-[#7bf0a8]">
                        Heals {Math.round(preview.ability.healRatio * 100)}% Max HP
                      </div>
                    )}
                    {preview.ability.lifestealRatio && (
                      <div className="text-[#ff8f9c]">
                        Siphons {Math.round(preview.ability.lifestealRatio * 100)}% of damage dealt
                      </div>
                    )}
                  </div>

                  {preview.validation.reasons.length > 0 && (
                    <div className="mt-3 rounded-sm border border-[#b84452]/70 bg-[#2e151a] p-2.5 text-xs text-[#ffb0b8]">
                      <div className="mb-1 flex items-center gap-1.5 font-semibold">
                        <AlertTriangle className="h-3.5 w-3.5" /> Incompatible Blueprint
                      </div>
                      {preview.validation.reasons.map((r, i) => (
                        <div key={i} className="text-[11px] leading-snug">· {r}</div>
                      ))}
                    </div>
                  )}

                  {preview.validation.valid && preview.validation.warnings.length > 0 && (
                    <div className="mt-3 rounded-sm border border-[#b88b3d]/60 bg-[#2a2013] p-2.5 text-[11px] text-[#f5d595]">
                      {preview.validation.warnings.map((w, i) => (
                        <div key={i}>· {w}</div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mt-5">
                  <div className="mb-2 flex justify-between text-xs font-mono-num text-[#c7baa2]">
                    <span>Synthesis Cost</span>
                    <span className={canAfford ? 'text-[#99f0ff]' : 'text-[#ff8891]'}>
                      {preview.validation.dustCost} Dust
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={!preview.validation.valid || !canAfford}
                    onClick={handleForge}
                    className="rpg-btn-primary w-full rounded-sm py-2.5 font-pixel text-lg cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Synthesize Ability
                  </button>
                </div>
              </div>
            </div>
          )}

          {tab === 'collection' && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.2fr_0.9fr]">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-[#cbbda4]">
                  <span>Equipped for Battle</span>
                  <span className="font-mono-num text-[#f0be5b]">
                    {abilityState.equippedAbilityIds.length}/6 slots
                  </span>
                </div>
                {abilityState.abilities.map((ab) => {
                  const equipped = abilityState.equippedAbilityIds.includes(ab.id);
                  const eff = computeEffectiveAbilityStats(ab, abilityState, characterAttrs);
                  const pct = Math.max(0, Math.min(100, Math.round((ab.masteryXp / Math.max(1, ab.masteryXpToNext)) * 100)));
                  return (
                    <div
                      key={ab.id}
                      onClick={() => setSelectedId(ab.id)}
                      className={`rounded-sm border p-3 cursor-pointer transition-colors ${
                        selectedId === ab.id
                          ? 'border-[#f0be5b] bg-[#1e1b29]'
                          : 'border-[#383333] bg-[#131724] hover:bg-[#191f2e]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span
                              className="h-2.5 w-2.5 shrink-0 rounded-full"
                              style={{ backgroundColor: ab.color }}
                            />
                            <span className="truncate text-sm font-semibold text-[#f5ecd9]">
                              {ab.name}
                            </span>
                            <span className="text-[10px] font-mono-num text-[#c8a2ff]">
                              {EVOLUTION_LABELS[ab.evolutionTier]}
                            </span>
                          </div>
                          <div className="mt-0.5 text-[11px] font-mono-num text-[#b8aa90]">
                            Lv.{ab.masteryLevel} · {eff.manaCost} MP ·{' '}
                            {eff.cooldown > 0 ? `${eff.cooldown} CD` : '0 CD'} · {ab.aoe.toUpperCase()}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleEquip(ab.id);
                          }}
                          className={`rounded-sm border px-2.5 py-1 text-[11px] font-medium cursor-pointer whitespace-nowrap ${
                            equipped
                              ? 'border-[#6be088] bg-[#183024] text-[#b4ffd0]'
                              : 'border-[#4d453b] bg-[#101420] text-[#dfd4be] hover:border-[#f0be5b]'
                          }`}
                        >
                          {equipped ? 'Equipped' : 'Equip'}
                        </button>
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-sm bg-[#0d1018]">
                        <div
                          className="h-full transition-[width] duration-200"
                          style={{ width: `${pct}%`, backgroundColor: ab.color }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Detail Inspector */}
              <div className="rounded-sm border border-[#443d3c] bg-[#121524] p-4">
                {selectedAbility ? (
                  (() => {
                    const eff = computeEffectiveAbilityStats(selectedAbility, abilityState, characterAttrs);
                    const equipped = abilityState.equippedAbilityIds.includes(selectedAbility.id);
                    return (
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="font-pixel text-2xl" style={{ color: selectedAbility.color }}>
                              {selectedAbility.name}
                            </h3>
                            <div className="text-xs text-[#c7baa2]">
                              {ELEMENT_DEFS[selectedAbility.primaryElement].name}
                              {selectedAbility.secondaryElement
                                ? ` + ${ELEMENT_DEFS[selectedAbility.secondaryElement].name}`
                                : ''}{' '}
                              · {SHAPE_DEFS[selectedAbility.shape].name} ·{' '}
                              {DELIVERY_DEFS[selectedAbility.delivery].name}
                            </div>
                          </div>
                        </div>
                        <p className="text-xs text-[#d9ceb8]">{selectedAbility.description}</p>
                        <div className="grid grid-cols-2 gap-2 text-[11px] font-mono-num text-[#dfd4be]">
                          <span>Effective Power: <strong className="text-[#ffad7d]">{Math.round(eff.powerMult * 100)}%</strong></span>
                          <span>Attr Scale: <strong className="text-[#8be6b2]">{Math.round(eff.attrBonusMult * 100)}%</strong></span>
                          <span>Mana Cost: <strong className="text-[#7cc2ff]">{eff.manaCost} MP</strong></span>
                          <span>Cooldown: <strong>{eff.cooldown === 0 ? 'None' : `${eff.cooldown} turns`}</strong></span>
                          <span>Evolution: <strong className="text-[#c8a2ff]">Tier {selectedAbility.evolutionTier} ({EVOLUTION_LABELS[selectedAbility.evolutionTier]})</strong></span>
                          <span>Uses: <strong>{selectedAbility.uses}</strong></span>
                          <span>Mastery: <strong>Lv.{selectedAbility.masteryLevel}/10</strong></span>
                          <span>Source: <strong>{SOURCE_LABELS[selectedAbility.source] || selectedAbility.source}</strong></span>
                        </div>
                        <div className="rounded-sm border border-[#322e36] bg-[#0e111b] p-2.5 text-[11px] text-[#b8aa90]">
                          Evolution milestones: Tier 2 at Lv.3 (+12% Power, -10% MP), Tier 3 at Lv.6 (+26% Power, -18% MP), Tier 4 Awakened at Lv.9 (+42% Power, -22% MP, -1 CD).
                        </div>
                        {selectedAbility.isCustom && !equipped && (
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteAbility(selectedAbility.id);
                              setSelectedId(abilityState.abilities[0]?.id ?? null);
                            }}
                            className="flex items-center gap-1.5 rounded-sm border border-[#963e4a] bg-[#291418] px-3 py-1.5 text-xs text-[#ffb0b8] cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Dismantle Ability
                          </button>
                        )}
                      </div>
                    );
                  })()
                ) : (
                  <div className="text-xs text-[#9c907c]">Select an ability to inspect its details.</div>
                )}
              </div>
            </div>
          )}

          {tab === 'journal' && (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_1.2fr]">
              <div className="space-y-3">
                <div className="rounded-sm border border-[#383333] bg-[#131724] p-3">
                  <div className="mb-2 text-xs font-semibold text-[#f0be5b]">
                    Discovered Elements ({abilityState.discoveredElements.length}/{ELEMENT_ORDER.length})
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {ELEMENT_ORDER.map((id) => {
                      const got = abilityState.discoveredElements.includes(id);
                      const def = ELEMENT_DEFS[id];
                      return (
                        <span
                          key={id}
                          className="rounded-sm border px-2 py-0.5 text-[11px]"
                          style={{
                            borderColor: got ? def.color : '#2c2930',
                            color: got ? def.color : '#696270',
                          }}
                        >
                          {got ? def.name : '???'}
                        </span>
                      );
                    })}
                  </div>
                </div>
                <div className="rounded-sm border border-[#383333] bg-[#131724] p-3 text-xs text-[#cfc3ac]">
                  <div className="mb-1.5 font-semibold text-[#c89eff]">
                    Unique Combinations ({abilityState.discoveredCombos.length})
                  </div>
                  {abilityState.discoveredCombos.length === 0 ? (
                    <div className="text-[11px] text-[#8f8472]">Fuse two elements in the Skill Lab to record synergies.</div>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {abilityState.discoveredCombos.map((key) => (
                        <span key={key} className="rounded-sm border border-[#5b4875] bg-[#1e172c] px-2 py-0.5 text-[11px] capitalize text-[#e0c8ff]">
                          {key.replace('+', ' + ')}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-semibold text-[#8be6b2]">Discovery Log</div>
                {abilityState.journal.map((entry) => (
                  <div
                    key={entry.id}
                    className="rounded-sm border border-[#343030] bg-[#131724] px-3 py-2 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#f3ead8]">{entry.name}</span>
                      <span className="text-[10px] font-mono-num text-[#f0be5b]">
                        {SOURCE_LABELS[entry.source] || entry.source}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#b5a992]">{entry.detail}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'awakenings' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {AWAKENING_DEFS.map((aw) => {
                const done = abilityState.unlockedAwakenings.includes(aw.id);
                const elColor = ELEMENT_DEFS[aw.element].color;
                return (
                  <div
                    key={aw.id}
                    className={`rounded-sm border p-4 ${
                      done ? 'bg-[#172226]' : 'border-[#332e33] bg-[#111420]'
                    }`}
                    style={done ? { borderColor: elColor } : undefined}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-pixel text-lg" style={{ color: done ? elColor : '#9c9288' }}>
                        {aw.name}
                      </div>
                      {done ? (
                        <Check className="h-4 w-4 text-[#6be088]" />
                      ) : (
                        <Lock className="h-4 w-4 text-[#6e6568]" />
                      )}
                    </div>
                    <div className="mt-1 text-xs text-[#cfc3ac]">{aw.conditionDesc}</div>
                    <div className="mt-2 text-[11px] font-mono-num text-[#f5c768]">
                      {aw.bonusSummary}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
