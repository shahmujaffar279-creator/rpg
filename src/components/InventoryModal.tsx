import React, { useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { RARITY_COLORS } from '../game/data';
import { getSpriteDataUrl } from '../game/sprites';
import {
  ConsumableItem,
  DerivedStats,
  EquipmentState,
  EquipSlot,
  GearItem,
  HeroStats,
  InventoryItem,
} from '../game/types';

interface InventoryModalProps {
  hero: HeroStats;
  derived: DerivedStats;
  equipment: EquipmentState;
  inventory: InventoryItem[];
  onEquip: (gear: GearItem) => void;
  onUnequip: (slot: EquipSlot) => void;
  onUseConsumable: (kind: ConsumableItem['consumableKind']) => void;
  onSalvage: (gear: GearItem) => void;
  onClose: () => void;
}

const SLOT_LABELS: Record<EquipSlot, string> = {
  weapon: 'Weapon',
  armor: 'Armor',
  helm: 'Helm',
  relic: 'Relic',
};

function formatStatDiff(candidate: GearItem, equipped: GearItem | null): string[] {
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
    const a = candidate.stats[k] || 0;
    const b = equipped?.stats[k] || 0;
    const d = a - b;
    if (d !== 0) {
      out.push(`${d > 0 ? '+' : ''}${d} ${label}`);
    }
  }
  return out;
}

function formatPassiveLine(g: GearItem): string {
  const pb = g.passiveBonus;
  if (!pb) return '';
  const parts: string[] = [];
  if (pb.elementAmp) parts.push(`+${pb.elementAmp.pct}% ${pb.elementAmp.element}`);
  if (pb.manaCostReductionPct) parts.push(`-${pb.manaCostReductionPct}% MP`);
  if (pb.cooldownReduction) parts.push(`-${pb.cooldownReduction} CD`);
  if (pb.skillPowerPct) parts.push(`+${pb.skillPowerPct}% Skill`);
  if (pb.lifestealBonusPct) parts.push(`+${pb.lifestealBonusPct}% Leech`);
  if (pb.critDamagePct) parts.push(`+${pb.critDamagePct}% Crit DMG`);
  return parts.join(' · ');
}

function formatStatsLine(stats: GearItem['stats']): string {
  const parts: string[] = [];
  if (stats.atk) parts.push(`+${stats.atk} ATK`);
  if (stats.def) parts.push(`+${stats.def} DEF`);
  if (stats.maxHp) parts.push(`+${stats.maxHp} HP`);
  if (stats.maxMp) parts.push(`+${stats.maxMp} MP`);
  if (stats.crit) parts.push(`+${stats.crit}% Crit`);
  if (stats.spd) parts.push(`+${stats.spd} SPD`);
  return parts.join(' · ') || 'No stat bonus';
}

export const InventoryModal: React.FC<InventoryModalProps> = ({
  hero,
  derived,
  equipment,
  inventory,
  onEquip,
  onUnequip,
  onUseConsumable,
  onSalvage,
  onClose,
}) => {
  const [tab, setTab] = useState<'all' | 'gear' | 'items'>('all');

  const filtered = inventory.filter((item) => {
    if (tab === 'gear') return item.kind === 'gear';
    if (tab === 'items') return item.kind === 'consumable';
    return true;
  });

  const slots: EquipSlot[] = ['weapon', 'armor', 'helm', 'relic'];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="rpg-panel flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-sm">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#4a3f32] px-5 py-3.5">
          <div className="flex items-center gap-4">
            <h2 className="font-pixel text-2xl text-[#f5c768]">Inventory & Gear</h2>
            <span className="text-xs font-mono-num text-[#d8ccb5]">
              {hero.gold} Gold · {hero.dust} Dust · {hero.keys} Keys
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close inventory"
            className="rpg-btn flex h-9 w-9 items-center justify-center rounded-sm cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid flex-1 grid-cols-1 gap-4 overflow-y-auto p-5 md:grid-cols-[270px_1fr]">
          {/* Equipped & Hero Summary */}
          <div className="flex flex-col gap-3">
            <div className="rpg-panel-subtle rounded-sm p-3.5">
              <div className="flex items-baseline justify-between">
                <span className="font-pixel text-lg text-[#f3ead8]">Hero Stats</span>
                <span className="font-mono-num text-xs text-[#f0be5b]">Lv.{hero.level}</span>
              </div>
              <div className="mt-2.5 grid grid-cols-2 gap-y-1.5 text-xs font-mono-num text-[#dfd4bf]">
                <span>ATK: <strong className="text-[#ffad7d]">{derived.atk}</strong></span>
                <span>DEF: <strong className="text-[#8ac7ff]">{derived.def}</strong></span>
                <span>HP: <strong className="text-[#f28590]">{hero.hp}/{derived.maxHp}</strong></span>
                <span>MP: <strong className="text-[#78c0ff]">{hero.mp}/{derived.maxMp}</strong></span>
                <span>Crit: <strong className="text-[#ffd875]">{derived.crit}%</strong></span>
                <span>SPD: <strong className="text-[#9ae6b4]">{derived.spd}</strong></span>
              </div>
              {derived.hasMastery && (
                <div className="mt-2 text-[11px] text-[#f5cf70]">Mastery Blessing active (+15%)</div>
              )}
            </div>

            <div className="space-y-2">
              <div className="text-xs font-medium text-[#b8aa90]">Equipped</div>
              {slots.map((slot) => {
                const eq = equipment[slot];
                return (
                  <div
                    key={slot}
                    className="flex items-center justify-between gap-2 rounded-sm border border-[#423930] bg-[#121622]/90 px-3 py-2"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border border-[#3a3538] bg-[#0b0e17]">
                        {eq ? (
                          <img
                            src={getSpriteDataUrl(eq.iconKey, 2)}
                            alt={eq.name}
                            className="h-6 w-6 pixelated"
                          />
                        ) : (
                          <span className="text-[10px] text-[#6d6870]">—</span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="text-[10px] text-[#9e9380]">{SLOT_LABELS[slot]}</div>
                        {eq ? (
                          <>
                            <div
                              className="truncate text-xs font-semibold"
                              style={{ color: RARITY_COLORS[eq.rarity].text }}
                            >
                              {eq.name}
                              {eq.upgradeLevel ? <span className="ml-1 font-mono-num text-[#ffd86b]">+{eq.upgradeLevel}</span> : null}
                            </div>
                            <div className="truncate text-[10px] text-[#b8ac95]">
                              {formatStatsLine(eq.stats)}
                            </div>
                            {eq.maxDurability !== undefined && (
                              <div className={`text-[10px] font-mono-num ${(eq.durability ?? eq.maxDurability) <= Math.ceil(eq.maxDurability * 0.25) ? 'text-[#ff7d8a]' : 'text-[#8ec4a2]'}`}>
                                DUR {eq.durability ?? eq.maxDurability}/{eq.maxDurability}
                                {eq.element ? ` · ${eq.element}` : ''}
                              </div>
                            )}
                            {eq.passiveBonus && (
                              <div className="truncate text-[10px] text-[#d5b3ff]">
                                {formatPassiveLine(eq)}
                              </div>
                            )}
                          </>
                        ) : (
                          <div className="text-xs text-[#6f6870]">Empty</div>
                        )}
                      </div>
                    </div>
                    {eq && (
                      <button
                        type="button"
                        onClick={() => onUnequip(slot)}
                        className="text-[11px] text-[#c7baa2] hover:text-[#f5c768] cursor-pointer shrink-0"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Bag List */}
          <div className="flex flex-col">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1 rounded-sm bg-[#0f121c] p-1 border border-[#3a332b]">
                {(['all', 'gear', 'items'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTab(t)}
                    className={`rounded-sm px-3 py-1 text-xs font-medium cursor-pointer transition-colors ${
                      tab === t ? 'bg-[#2a3146] text-[#f5c768]' : 'text-[#afa38e] hover:text-[#ece2ce]'
                    }`}
                  >
                    {t === 'all' ? 'All' : t === 'gear' ? 'Gear' : 'Items'}
                  </button>
                ))}
              </div>
              <span className="text-xs text-[#9e9380] font-mono-num">{filtered.length} entries</span>
            </div>

            {filtered.length === 0 ? (
              <div className="flex flex-1 items-center justify-center rounded-sm border border-[#2f2b30] bg-[#10131e]/60 p-8 text-sm text-[#9c907b]">
                No items in this category yet. Explore chests and defeat monsters for loot.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {filtered.map((item) => {
                  if (item.kind === 'consumable') {
                    const usableOutOfBattle =
                      item.consumableKind === 'hp_potion' ||
                      item.consumableKind === 'mp_potion' ||
                      item.consumableKind === 'antidote';
                    return (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2 rounded-sm border border-[#3c352d] bg-[#131724]/90 p-2.5"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={getSpriteDataUrl(item.iconKey, 2)}
                            alt={item.name}
                            className="h-8 w-8 pixelated shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="truncate text-xs font-semibold text-[#f3ead8]">
                              {item.name} <span className="font-mono-num text-[#f0c464]">x{item.qty}</span>
                            </div>
                            <div className="truncate text-[10px] text-[#aba08d]">{item.desc}</div>
                          </div>
                        </div>
                        {usableOutOfBattle && (
                          <button
                            type="button"
                            onClick={() => onUseConsumable(item.consumableKind)}
                            className="rpg-btn rounded-sm px-2.5 py-1 text-[11px] font-medium cursor-pointer shrink-0"
                          >
                            Use
                          </button>
                        )}
                      </div>
                    );
                  }

                  const r = RARITY_COLORS[item.rarity];
                  const diffs = formatStatDiff(item, equipment[item.slot]);
                  return (
                    <div
                      key={item.id}
                      className="flex flex-col justify-between gap-2 rounded-sm border p-2.5"
                      style={{ borderColor: r.border, backgroundColor: r.bg }}
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <img
                          src={getSpriteDataUrl(item.iconKey, 2)}
                          alt={item.name}
                          className="h-8 w-8 pixelated shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-xs font-semibold" style={{ color: r.text }}>
                            {item.name}
                            {item.upgradeLevel ? <span className="ml-1 font-mono-num text-[#ffd86b]">+{item.upgradeLevel}</span> : null}
                          </div>
                          <div className="text-[10px] text-[#bfb39d]">
                            {r.label} {SLOT_LABELS[item.slot]} · {formatStatsLine(item.stats)}
                          </div>
                          {item.maxDurability !== undefined && (
                            <div className={`text-[10px] font-mono-num ${(item.durability ?? item.maxDurability) <= Math.ceil(item.maxDurability * 0.25) ? 'text-[#ff7d8a]' : 'text-[#8ec4a2]'}`}>
                              DUR {item.durability ?? item.maxDurability}/{item.maxDurability}
                              {item.element ? ` · ${item.element}` : ''}
                            </div>
                          )}
                          {item.passiveBonus && (
                            <div className="truncate text-[10px] text-[#d5b3ff]">
                              {formatPassiveLine(item)}
                            </div>
                          )}
                          {diffs.length > 0 && (
                            <div className="mt-0.5 text-[10px] font-mono-num text-[#d8ccb6]">
                              vs equipped:{' '}
                              {diffs.map((d, i) => (
                                <span
                                  key={i}
                                  className={d.startsWith('+') ? 'text-[#7be69b]' : 'text-[#f28a8a]'}
                                >
                                  {i > 0 ? ' ' : ''}
                                  {d}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => onSalvage(item)}
                          title={`Salvage for ${item.value} Gold & ${item.dustValue} Dust`}
                          className="rpg-btn flex items-center gap-1 rounded-sm px-2 py-1 text-[11px] text-[#d6c2a0] cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" /> +{item.dustValue} Dust
                        </button>
                        <button
                          type="button"
                          onClick={() => onEquip(item)}
                          className="rpg-btn-primary rounded-sm px-3 py-1 text-[11px] font-semibold cursor-pointer"
                        >
                          Equip
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
