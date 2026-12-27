import React, { useMemo, useState } from 'react';
import {
  Anvil,
  Award,
  BookMarked,
  Boxes,
  Flame,
  Hammer,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import {
  ALL_RARITY_ORDER,
  CATEGORY_ORDER,
  EQUIPMENT_CATEGORIES,
  MATERIAL_ORDER,
  MATERIALS,
  PROFESSION_ORDER,
  PROFESSIONS,
} from '../game/crafting/definitions';
import {
  getRepairCostGold,
  getUpgradeCostDust,
  MAX_UPGRADE_LEVEL,
  previewRarityOdds,
  resolveCombinedItemName,
  resolveItemCategory,
  validateCraftBlueprint,
} from '../game/crafting/engine';
import {
  CraftBlueprintInput,
  CraftingSystemState,
  EquipmentCategory,
  MaterialId,
  MaterialTier,
} from '../game/crafting/types';
import { RARITY_COLORS } from '../game/data';
import { getSpriteDataUrl } from '../game/sprites';
import { EquipmentState, EquipSlot, GearItem, InventoryItem } from '../game/types';

interface CraftingModalProps {
  crafting: CraftingSystemState;
  equipment: EquipmentState;
  inventory: InventoryItem[];
  dust: number;
  gold: number;
  heroLevel: number;
  onCraft: (input: CraftBlueprintInput) => void;
  onFuse: (item: GearItem, catalystId: MaterialId) => void;
  onUpgrade: (item: GearItem) => void;
  onRepair: (item: GearItem) => void;
  onClose: () => void;
}

const TIER_COLORS: Record<MaterialTier, string> = {
  common: '#aeb8c7',
  uncommon: '#6be088',
  rare: '#69c2ff',
  epic: '#c58cff',
  legendary: '#ff9e52',
};

const SLOT_LABELS: Record<EquipSlot, string> = {
  weapon: 'Weapon',
  armor: 'Armor',
  helm: 'Helm',
  relic: 'Relic',
};

function formatPassiveSummary(g: GearItem): string[] {
  const out: string[] = [];
  const pb = g.passiveBonus;
  if (!pb) return out;
  if (pb.elementAmp) out.push(`+${pb.elementAmp.pct}% ${pb.elementAmp.element} power`);
  if (pb.manaCostReductionPct) out.push(`-${pb.manaCostReductionPct}% MP cost`);
  if (pb.cooldownReduction) out.push(`-${pb.cooldownReduction} CD`);
  if (pb.skillPowerPct) out.push(`+${pb.skillPowerPct}% Skill DMG`);
  if (pb.lifestealBonusPct) out.push(`+${pb.lifestealBonusPct}% Lifesteal`);
  if (pb.critDamagePct) out.push(`+${pb.critDamagePct}% Crit DMG`);
  return out;
}

function formatStatsInline(stats: GearItem['stats']): string {
  const p: string[] = [];
  if (stats.atk) p.push(`+${stats.atk} ATK`);
  if (stats.def) p.push(`+${stats.def} DEF`);
  if (stats.maxHp) p.push(`+${stats.maxHp} HP`);
  if (stats.maxMp) p.push(`+${stats.maxMp} MP`);
  if (stats.crit) p.push(`+${stats.crit}% Crit`);
  if (stats.spd) p.push(`+${stats.spd} SPD`);
  return p.join(' · ') || '—';
}

function formatCompareDiff(candidate: GearItem, equipped: GearItem | null): string[] {
  if (!equipped || equipped.id === candidate.id) return [];
  const keys: Array<[keyof GearItem['stats'], string]> = [
    ['atk', 'ATK'],
    ['def', 'DEF'],
    ['maxHp', 'HP'],
    ['maxMp', 'MP'],
    ['crit', 'Crit%'],
    ['spd', 'SPD'],
  ];
  const out: string[] = [];
  for (const [k, label] of keys) {
    const d = (candidate.stats[k] || 0) - (equipped.stats[k] || 0);
    if (d !== 0) out.push(`${d > 0 ? '+' : ''}${d} ${label}`);
  }
  return out;
}

export const CraftingModal: React.FC<CraftingModalProps> = ({
  crafting,
  equipment,
  inventory,
  dust,
  gold,
  heroLevel,
  onCraft,
  onFuse,
  onUpgrade,
  onRepair,
  onClose,
}) => {
  const [tab, setTab] = useState<'forge' | 'upgrade' | 'materials' | 'recipes' | 'professions'>('forge');
  const [forgeMode, setForgeMode] = useState<'craft' | 'fuse'>('craft');
  const [category, setCategory] = useState<EquipmentCategory>('sword');
  const [materialId, setMaterialId] = useState<MaterialId>('iron_ore');
  const [catalystId, setCatalystId] = useState<MaterialId | ''>('fire_crystal');
  const [customName, setCustomName] = useState('');
  const [selectedGearId, setSelectedGearId] = useState<string>('');
  const [fuseCatalystId, setFuseCatalystId] = useState<MaterialId>('fire_crystal');

  const allGear: Array<{ item: GearItem; equippedSlot: EquipSlot | null }> = useMemo(() => {
    const list: Array<{ item: GearItem; equippedSlot: EquipSlot | null }> = [];
    (['weapon', 'armor', 'helm', 'relic'] as EquipSlot[]).forEach((slot) => {
      const g = equipment[slot];
      if (g) list.push({ item: g, equippedSlot: slot });
    });
    for (const invItem of inventory) {
      if (invItem.kind === 'gear') list.push({ item: invItem, equippedSlot: null });
    }
    return list;
  }, [equipment, inventory]);

  const activeFuseGear = useMemo(
    () => allGear.find((e) => e.item.id === selectedGearId)?.item || allGear[0]?.item || null,
    [allGear, selectedGearId]
  );

  const blueprint: CraftBlueprintInput = useMemo(
    () => ({
      category,
      materialId,
      catalystId: catalystId || undefined,
      customName: customName.trim() || undefined,
    }),
    [category, materialId, catalystId, customName]
  );

  const validation = useMemo(
    () => validateCraftBlueprint(crafting, blueprint, dust),
    [crafting, blueprint, dust]
  );

  const previewName = useMemo(
    () => customName.trim() || resolveCombinedItemName(category, materialId, catalystId || undefined),
    [category, materialId, catalystId, customName]
  );

  const odds = useMemo(
    () => previewRarityOdds(crafting, materialId, catalystId || undefined, validation.requiredProfession),
    [crafting, materialId, catalystId, validation.requiredProfession]
  );

  const catalystList = useMemo(
    () => MATERIAL_ORDER.filter((id) => MATERIALS[id].isCatalystFriendly),
    []
  );

  const fuseCatMat = MATERIALS[fuseCatalystId];
  const fuseDustCost =
    fuseCatMat.tier === 'legendary' ? 14 : fuseCatMat.tier === 'epic' ? 10 : fuseCatMat.tier === 'rare' ? 6 : 4;
  const canFuse =
    !!activeFuseGear &&
    (crafting.materials[fuseCatalystId] || 0) >= 1 &&
    dust >= fuseDustCost;

  const fusePreviewName = activeFuseGear
    ? resolveCombinedItemName(
        resolveItemCategory(activeFuseGear),
        (activeFuseGear.materialId as MaterialId) || 'iron_ore',
        fuseCatalystId
      )
    : '—';

  const ownedMaterialsCount = useMemo(
    () => MATERIAL_ORDER.filter((id) => (crafting.materials[id] || 0) > 0).length,
    [crafting.materials]
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="rpg-panel flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-sm">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#4a3f32] px-5 py-3">
          <div className="flex items-center gap-3">
            <Anvil className="h-5 w-5 text-[#ffad7d]" />
            <div>
              <h2 className="font-pixel text-2xl leading-none text-[#f5c768]">Crafting Forge</h2>
              <div className="mt-1 text-[11px] font-mono-num text-[#cfc2aa]">
                {gold}g · {dust} Dust · {ownedMaterialsCount}/{MATERIAL_ORDER.length} Materials ·{' '}
                {crafting.discoveredRecipes.length} Recipes · Lv.{heroLevel}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close crafting forge"
            className="rpg-btn flex h-9 w-9 items-center justify-center rounded-sm cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 border-b border-[#3a332b] bg-[#0e121c] px-5 py-2">
          {(
            [
              ['forge', 'Forge & Combine', Flame],
              ['upgrade', 'Upgrade & Repair', Wrench],
              ['materials', 'Materials', Boxes],
              ['recipes', 'Recipes', BookMarked],
              ['professions', 'Professions', Award],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`flex items-center gap-1.5 rounded-sm border px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                tab === id
                  ? 'border-[#e0a84b] bg-[#2a2f43] text-[#ffe19c]'
                  : 'border-transparent bg-[#151a27] text-[#b8aa90] hover:text-[#f0e6d2]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5">
          {tab === 'forge' && (
            <div className="space-y-4">
              {/* Mode Switch */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setForgeMode('craft')}
                  className={`rpg-btn flex items-center gap-1.5 rounded-sm px-3 py-1.5 text-xs font-medium cursor-pointer ${
                    forgeMode === 'craft' ? 'border-[#f5c45e] bg-[#2a3146] text-[#ffe19c]' : ''
                  }`}
                >
                  <Hammer className="h-3.5 w-3.5" /> Forge New Item
                </button>
                <button
                  type="button"
                  onClick={() => setForgeMode('fuse')}
                  className={`rpg-btn flex items-center gap-1.5 rounded-sm px-3 py-1.5 text-xs font-medium cursor-pointer ${
                    forgeMode === 'fuse' ? 'border-[#c58cff] bg-[#2b2442] text-[#e1c6ff]' : ''
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" /> Fuse Existing Gear
                </button>
              </div>

              {forgeMode === 'craft' ? (
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_320px]">
                  <div className="space-y-4">
                    {/* Equipment Category */}
                    <div className="rpg-panel-subtle rounded-sm p-3.5">
                      <div className="mb-2 text-xs font-medium text-[#d8ccb5]">1. Equipment Category (12)</div>
                      <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4">
                        {CATEGORY_ORDER.map((cat) => {
                          const def = EQUIPMENT_CATEGORIES[cat];
                          const active = category === cat;
                          return (
                            <button
                              key={cat}
                              type="button"
                              onClick={() => setCategory(cat)}
                              className={`flex flex-col items-start rounded-sm border px-2.5 py-1.5 text-left cursor-pointer transition-colors ${
                                active
                                  ? 'border-[#f5c45e] bg-[#2d3247] text-[#ffe5a3]'
                                  : 'border-[#3a342e] bg-[#111520] text-[#c7baa2] hover:border-[#6e604b]'
                              }`}
                            >
                              <span className="text-xs font-semibold">{def.name}</span>
                              <span className="text-[10px] text-[#9e9380]">{SLOT_LABELS[def.slot]}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Base Material */}
                    <div className="rpg-panel-subtle rounded-sm p-3.5">
                      <div className="mb-2 text-xs font-medium text-[#d8ccb5]">2. Base Material</div>
                      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                        {MATERIAL_ORDER.map((id) => {
                          const m = MATERIALS[id];
                          const qty = crafting.materials[id] || 0;
                          const active = materialId === id;
                          return (
                            <button
                              key={id}
                              type="button"
                              onClick={() => setMaterialId(id)}
                              className={`flex items-center justify-between gap-2 rounded-sm border px-2.5 py-1.5 text-left cursor-pointer transition-colors ${
                                active
                                  ? 'border-[#f5c45e] bg-[#2d3247]'
                                  : qty > 0
                                  ? 'border-[#3f3830] bg-[#121622] hover:border-[#6e604b]'
                                  : 'border-[#2b2626] bg-[#0e111a] opacity-60 hover:opacity-90'
                              }`}
                            >
                              <span className="truncate text-xs font-medium" style={{ color: m.color }}>
                                {m.name}
                              </span>
                              <span className="font-mono-num text-[11px] text-[#e5dac5]">x{qty}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Optional Catalyst */}
                    <div className="rpg-panel-subtle rounded-sm p-3.5">
                      <div className="mb-2 flex items-center justify-between">
                        <span className="text-xs font-medium text-[#d8ccb5]">3. Elemental / Rare Catalyst (Optional)</span>
                        {catalystId && (
                          <button
                            type="button"
                            onClick={() => setCatalystId('')}
                            className="text-[11px] text-[#9ec4ff] hover:text-[#ffe19c] cursor-pointer"
                          >
                            Clear
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                        {catalystList.map((id) => {
                          const m = MATERIALS[id];
                          const qty = crafting.materials[id] || 0;
                          const active = catalystId === id;
                          return (
                            <button
                              key={id}
                              type="button"
                              onClick={() => setCatalystId(active ? '' : id)}
                              className={`flex items-center justify-between gap-2 rounded-sm border px-2.5 py-1.5 text-left cursor-pointer transition-colors ${
                                active
                                  ? 'border-[#c58cff] bg-[#2a2342]'
                                  : qty > 0
                                  ? 'border-[#3f3830] bg-[#121622] hover:border-[#786194]'
                                  : 'border-[#2b2626] bg-[#0e111a] opacity-55 hover:opacity-90'
                              }`}
                            >
                              <span className="truncate text-xs" style={{ color: m.color }}>
                                {m.name}
                              </span>
                              <span className="font-mono-num text-[11px] text-[#e5dac5]">x{qty}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Preview Panel */}
                  <div className="flex flex-col gap-3">
                    <div className="rpg-panel-subtle rounded-sm p-4 space-y-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-sm border border-[#4a3f32] bg-[#0d1018]">
                          <img
                            src={getSpriteDataUrl(EQUIPMENT_CATEGORIES[category].iconKey, 2)}
                            alt={previewName}
                            className="h-8 w-8 pixelated"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="font-pixel text-xl leading-tight text-[#ffe18c] truncate">
                            {previewName}
                          </div>
                          <div className="text-[11px] text-[#b8aa90]">
                            {PROFESSIONS[validation.requiredProfession].name} Lv.{validation.requiredProfLevel}+ · Diff {validation.difficulty}/10
                          </div>
                        </div>
                      </div>

                      <div>
                        <label className="block text-[10px] text-[#9e9380] mb-1">Custom Name (optional)</label>
                        <input
                          type="text"
                          maxLength={28}
                          value={customName}
                          onChange={(e) => setCustomName(e.target.value)}
                          placeholder={resolveCombinedItemName(category, materialId, catalystId || undefined)}
                          className="w-full rounded-sm border border-[#453a30] bg-[#0d111b] px-2.5 py-1.5 text-xs text-[#f3ead8] focus:border-[#e0a84b] focus:outline-none"
                        />
                      </div>

                      <div className="border-t border-[#3a332b] pt-2.5 text-xs space-y-1">
                        <div className="text-[11px] text-[#b8aa90]">Material Cost</div>
                        {validation.materialCost.map((req) => {
                          const have = crafting.materials[req.id] || 0;
                          const ok = have >= req.qty;
                          return (
                            <div key={req.id} className="flex justify-between font-mono-num text-[11px]">
                              <span style={{ color: MATERIALS[req.id].color }}>{MATERIALS[req.id].name}</span>
                              <span className={ok ? 'text-[#7be69b]' : 'text-[#ff7d8a]'}>
                                {have}/{req.qty}
                              </span>
                            </div>
                          );
                        })}
                        <div className="flex justify-between font-mono-num text-[11px]">
                          <span className="text-[#c5a8ff]">Arcane Dust</span>
                          <span className={dust >= validation.dustCost ? 'text-[#7be69b]' : 'text-[#ff7d8a]'}>
                            {dust}/{validation.dustCost}
                          </span>
                        </div>
                      </div>

                      <div className="border-t border-[#3a332b] pt-2.5 space-y-1">
                        <div className="text-[11px] text-[#b8aa90]">Rarity Odds</div>
                        <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-[10px] font-mono-num">
                          {ALL_RARITY_ORDER.map((r) =>
                            odds[r] > 0 ? (
                              <div key={r} className="flex justify-between">
                                <span style={{ color: RARITY_COLORS[r].text }}>{RARITY_COLORS[r].label}</span>
                                <span className="text-[#dcd0ba]">{odds[r]}%</span>
                              </div>
                            ) : null
                          )}
                        </div>
                      </div>

                      {(MATERIALS[materialId].specialLabel || (catalystId && MATERIALS[catalystId].specialLabel)) && (
                        <div className="border-t border-[#3a332b] pt-2.5 space-y-1 text-[11px]">
                          <div className="text-[#b8aa90]">Synergy Traits</div>
                          {MATERIALS[materialId].specialLabel && (
                            <div className="text-[#91d8ff]">• {MATERIALS[materialId].specialLabel}</div>
                          )}
                          {catalystId && MATERIALS[catalystId].specialLabel && (
                            <div className="text-[#d4b0ff]">• {MATERIALS[catalystId].specialLabel}</div>
                          )}
                        </div>
                      )}

                      {!validation.valid && (
                        <div className="rounded-sm border border-[#703038] bg-[#2a1216]/80 p-2 text-[11px] text-[#ff9aa3] space-y-0.5">
                          {validation.reasons.map((r, i) => (
                            <div key={i}>• {r}</div>
                          ))}
                        </div>
                      )}

                      <button
                        type="button"
                        disabled={!validation.valid}
                        onClick={() => onCraft(blueprint)}
                        className="rpg-btn-primary w-full rounded-sm py-2.5 text-sm font-semibold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                      >
                        Forge {EQUIPMENT_CATEGORIES[category].name}
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_320px]">
                  <div className="space-y-4">
                    <div className="rpg-panel-subtle rounded-sm p-3.5">
                      <div className="mb-2 text-xs font-medium text-[#d8ccb5]">1. Choose Existing Equipment</div>
                      <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                        {allGear.map(({ item, equippedSlot }) => {
                          const active = activeFuseGear?.id === item.id;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => setSelectedGearId(item.id)}
                              className={`flex items-center justify-between gap-2 rounded-sm border px-3 py-2 text-left cursor-pointer ${
                                active
                                  ? 'border-[#c58cff] bg-[#2a2342]'
                                  : 'border-[#3a342e] bg-[#111520] hover:border-[#6e604b]'
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="truncate text-xs font-semibold" style={{ color: RARITY_COLORS[item.rarity].text }}>
                                  {item.name}{item.upgradeLevel ? ` +${item.upgradeLevel}` : ''}
                                </div>
                                <div className="truncate text-[10px] text-[#9e9380]">
                                  {equippedSlot ? `Equipped (${SLOT_LABELS[equippedSlot]})` : SLOT_LABELS[item.slot]} · {formatStatsInline(item.stats)}
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="rpg-panel-subtle rounded-sm p-3.5">
                      <div className="mb-2 text-xs font-medium text-[#d8ccb5]">2. Choose Infusion Catalyst</div>
                      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                        {catalystList.map((id) => {
                          const m = MATERIALS[id];
                          const qty = crafting.materials[id] || 0;
                          const active = fuseCatalystId === id;
                          return (
                            <button
                              key={id}
                              type="button"
                              onClick={() => setFuseCatalystId(id)}
                              className={`flex items-center justify-between gap-2 rounded-sm border px-2.5 py-1.5 text-left cursor-pointer ${
                                active
                                  ? 'border-[#c58cff] bg-[#2a2342]'
                                  : qty > 0
                                  ? 'border-[#3f3830] bg-[#121622]'
                                  : 'border-[#2b2626] bg-[#0e111a] opacity-55'
                              }`}
                            >
                              <span className="truncate text-xs" style={{ color: m.color }}>
                                {m.name}
                              </span>
                              <span className="font-mono-num text-[11px] text-[#e5dac5]">x{qty}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  <div className="rpg-panel-subtle h-fit rounded-sm p-4 space-y-3">
                    <div className="text-[11px] text-[#b8aa90]">Fusion Result Preview</div>
                    <div className="font-pixel text-2xl text-[#e2c6ff]">{fusePreviewName}</div>
                    {activeFuseGear && (
                      <div className="text-xs text-[#cfc2aa]">
                        Upgrades <strong style={{ color: RARITY_COLORS[activeFuseGear.rarity].text }}>{activeFuseGear.name}</strong> with{' '}
                        <strong style={{ color: fuseCatMat.color }}>{fuseCatMat.name}</strong>, boosting rarity, stats, durability & Phase 3 ability synergy.
                      </div>
                    )}
                    <div className="border-t border-[#3a332b] pt-2.5 text-[11px] font-mono-num space-y-1">
                      <div className="flex justify-between">
                        <span style={{ color: fuseCatMat.color }}>{fuseCatMat.name}</span>
                        <span className={(crafting.materials[fuseCatalystId] || 0) >= 1 ? 'text-[#7be69b]' : 'text-[#ff7d8a]'}>
                          {crafting.materials[fuseCatalystId] || 0}/1
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#c5a8ff]">Arcane Dust</span>
                        <span className={dust >= fuseDustCost ? 'text-[#7be69b]' : 'text-[#ff7d8a]'}>
                          {dust}/{fuseDustCost}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!canFuse || !activeFuseGear}
                      onClick={() => activeFuseGear && onFuse(activeFuseGear, fuseCatalystId)}
                      className="rpg-btn-primary w-full rounded-sm py-2.5 text-sm font-semibold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                    >
                      Fuse Equipment
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'upgrade' && (
            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
              {allGear.length === 0 ? (
                <div className="col-span-full rounded-sm border border-[#3a332b] bg-[#101420] p-8 text-center text-sm text-[#a69a84]">
                  No equipment available.
                </div>
              ) : (
                allGear.map(({ item, equippedSlot }) => {
                  const r = RARITY_COLORS[item.rarity];
                  const maxD = item.maxDurability ?? 55;
                  const curD = item.durability ?? maxD;
                  const upLv = item.upgradeLevel || 0;
                  const dustCost = getUpgradeCostDust(item);
                  const goldCost = getRepairCostGold(item);
                  const diff = equippedSlot ? [] : formatCompareDiff(item, equipment[item.slot]);
                  const passives = formatPassiveSummary(item);
                  const lowDur = curD <= Math.ceil(maxD * 0.25);

                  return (
                    <div
                      key={item.id}
                      className="flex flex-col justify-between gap-2.5 rounded-sm border p-3"
                      style={{ borderColor: r.border, backgroundColor: r.bg }}
                    >
                      <div className="flex items-start gap-2.5">
                        <img
                          src={getSpriteDataUrl(item.iconKey, 2)}
                          alt={item.name}
                          className="h-8 w-8 pixelated shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate text-sm font-semibold" style={{ color: r.text }}>
                              {item.name}
                              {upLv > 0 && <span className="ml-1 font-mono-num text-[#ffd86b]">+{upLv}</span>}
                            </span>
                            <span className="shrink-0 text-[10px] font-mono-num text-[#dfd4be]">
                              {equippedSlot ? `EQ·${SLOT_LABELS[equippedSlot]}` : SLOT_LABELS[item.slot]}
                            </span>
                          </div>
                          <div className="text-[11px] text-[#d6cab2]">
                            {r.label} · {formatStatsInline(item.stats)}
                          </div>
                          <div className={`text-[10px] font-mono-num ${lowDur ? 'text-[#ff7d8a]' : 'text-[#9ec7a8]'}`}>
                            Durability {curD}/{maxD}
                            {curD <= 0 ? ' (BROKEN: -40% stats, -50% passives)' : ''}
                          </div>
                          {passives.length > 0 && (
                            <div className="mt-0.5 text-[10px] text-[#d5b3ff]">
                              {passives.join(' · ')}
                            </div>
                          )}
                          {diff.length > 0 && (
                            <div className="mt-0.5 text-[10px] font-mono-num text-[#cfc2aa]">
                              vs equipped:{' '}
                              {diff.map((d, i) => (
                                <span key={i} className={d.startsWith('+') ? 'text-[#7be69b]' : 'text-[#f28a8a]'}>
                                  {i > 0 ? ' ' : ''}{d}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-end gap-2">
                        {goldCost > 0 && (
                          <button
                            type="button"
                            disabled={gold < goldCost}
                            onClick={() => onRepair(item)}
                            className="rpg-btn rounded-sm px-2.5 py-1 text-[11px] font-medium cursor-pointer disabled:opacity-40"
                          >
                            Repair ({goldCost}g)
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={upLv >= MAX_UPGRADE_LEVEL || dust < dustCost}
                          onClick={() => onUpgrade(item)}
                          className="rpg-btn-primary rounded-sm px-3 py-1 text-[11px] font-semibold cursor-pointer disabled:opacity-40"
                        >
                          {upLv >= MAX_UPGRADE_LEVEL ? 'Maxed (+10)' : `Upgrade +1 (${dustCost}d)`}
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {tab === 'materials' && (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {MATERIAL_ORDER.map((id) => {
                const m = MATERIALS[id];
                const qty = crafting.materials[id] || 0;
                return (
                  <div
                    key={id}
                    className={`rounded-sm border p-3 ${qty > 0 ? 'bg-[#141826]' : 'bg-[#0e111a] opacity-65'}`}
                    style={{ borderColor: qty > 0 ? TIER_COLORS[m.tier] : '#332e2c' }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold" style={{ color: m.color }}>
                        {m.name}
                      </span>
                      <span className="font-mono-num text-xs text-[#f5ecd9]">x{qty}</span>
                    </div>
                    <div className="mt-0.5 text-[10px] capitalize text-[#9e9380]">
                      {m.tier} {m.element ? `· ${m.element}` : ''}
                    </div>
                    {m.specialLabel && (
                      <div className="mt-1 text-[10px] text-[#c7aaff]">{m.specialLabel}</div>
                    )}
                    <div className="mt-1 text-[10px] text-[#b4a78f]">{m.sourceHint}</div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'recipes' && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.2fr_1fr]">
              <div className="space-y-2">
                <div className="text-xs font-medium text-[#d8ccb5]">
                  Discovered Recipes ({crafting.discoveredRecipes.length})
                </div>
                {crafting.discoveredRecipes.length === 0 ? (
                  <div className="rounded-sm border border-[#3a332b] bg-[#101420] p-6 text-xs text-[#9e9380]">
                    Experiment at the forge, open chests, claim ancient tomes, or defeat bosses to uncover recipes.
                  </div>
                ) : (
                  crafting.discoveredRecipes.map((rec) => (
                    <div
                      key={rec.id}
                      className="flex items-center justify-between gap-3 rounded-sm border border-[#3f3830] bg-[#141826] p-2.5"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#ffe19c]">{rec.name}</div>
                        <div className="text-[10px] text-[#b8aa90]">
                          {EQUIPMENT_CATEGORIES[rec.category].name}: {MATERIALS[rec.materialId].name}
                          {rec.catalystId ? ` + ${MATERIALS[rec.catalystId].name}` : ''}
                        </div>
                        <div className="text-[10px] text-[#8fa9c7]">
                          {PROFESSIONS[rec.profession].name} · {rec.source}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setCategory(rec.category);
                          setMaterialId(rec.materialId);
                          setCatalystId(rec.catalystId || '');
                          setForgeMode('craft');
                          setTab('forge');
                        }}
                        className="rpg-btn rounded-sm px-2.5 py-1 text-[11px] cursor-pointer shrink-0"
                      >
                        Load
                      </button>
                    </div>
                  ))
                )}
              </div>

              <div className="space-y-2">
                <div className="text-xs font-medium text-[#d8ccb5]">Discovery Journal</div>
                <div className="space-y-2">
                  {crafting.journal.map((entry) => (
                    <div
                      key={entry.id}
                      className="rounded-sm border border-[#36312d] bg-[#111520] p-2.5"
                    >
                      <div className="text-xs font-medium text-[#f0e6d2]">{entry.title}</div>
                      <div className="mt-0.5 text-[10px] text-[#aba08d]">{entry.detail}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'professions' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {PROFESSION_ORDER.map((id) => {
                const def = PROFESSIONS[id];
                const prog = crafting.professions[id];
                const pct = Math.max(0, Math.min(100, Math.round((prog.xp / Math.max(1, prog.xpToNext)) * 100)));
                return (
                  <div
                    key={id}
                    className="rounded-sm border border-[#423930] bg-[#141826] p-3.5 space-y-2"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-pixel text-lg" style={{ color: def.color }}>
                        {def.name}
                      </span>
                      <span className="font-mono-num text-xs text-[#ffe19c]">Lv.{prog.level}</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-sm border border-[#3b342c] bg-[#0b0e17]">
                      <div
                        className="h-full transition-[width] duration-200"
                        style={{ width: `${pct}%`, backgroundColor: def.color }}
                      />
                    </div>
                    <div className="flex justify-between text-[10px] font-mono-num text-[#b8aa90]">
                      <span>{prog.xp}/{prog.xpToNext} XP</span>
                      <span>{prog.craftedCount} crafted</span>
                    </div>
                    <div className="text-[11px] text-[#d6cab2]">{def.bonusText}</div>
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
