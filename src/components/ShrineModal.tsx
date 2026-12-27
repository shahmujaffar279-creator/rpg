import React from 'react';
import { Hammer, Heart, Sparkles, X } from 'lucide-react';
import { SHRINE_SHOP_ITEMS, createConsumable } from '../game/data';
import { getSpriteDataUrl } from '../game/sprites';
import { ConsumableKind, HeroStats } from '../game/types';

interface ShrineModalProps {
  floorName: string;
  hero: HeroStats;
  alreadyRestedFree: boolean;
  onRest: () => void;
  onBuyItem: (kind: ConsumableKind, goldCost: number) => void;
  onForgeUpgrade: (stat: 'atk' | 'def' | 'hp') => void;
  onForgeSkillPoint: () => void;
  onClose: () => void;
}

export const ShrineModal: React.FC<ShrineModalProps> = ({
  floorName,
  hero,
  alreadyRestedFree,
  onRest,
  onBuyItem,
  onForgeUpgrade,
  onForgeSkillPoint,
  onClose,
}) => {
  const restCost = alreadyRestedFree ? 20 : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="rpg-panel flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-sm">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#4a3f32] px-5 py-3.5">
          <div className="flex items-center gap-3">
            <img src={getSpriteDataUrl('shrine', 2)} alt="Shrine" className="h-7 w-7 pixelated" />
            <div>
              <h2 className="font-pixel text-2xl text-[#7fe6ff]">Sanctuary Shrine</h2>
              <p className="text-[11px] text-[#b9ae98]">{floorName}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-mono-num text-xs text-[#f0c464]">
              {hero.gold} Gold · {hero.dust} Dust
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close shrine"
              className="rpg-btn flex h-9 w-9 items-center justify-center rounded-sm cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="space-y-5 overflow-y-auto p-5">
          {/* Rest & Heal */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-sm border border-[#3d6a7a]/60 bg-[#12202b]/80 p-4">
            <div className="flex items-center gap-3">
              <Heart className="h-5 w-5 text-[#7de0b0]" />
              <div>
                <div className="text-sm font-semibold text-[#eaf6ff]">Restore Health & Mana</div>
                <div className="text-xs text-[#a8c5d6]">
                  {alreadyRestedFree
                    ? 'First blessing used on this floor. Subsequent rests cost 20 Gold.'
                    : 'Your first sanctuary rest on each floor is free.'}
                </div>
              </div>
            </div>
            <button
              type="button"
              disabled={restCost > 0 && hero.gold < restCost}
              onClick={onRest}
              className="rpg-btn-primary rounded-sm px-5 py-2 font-pixel text-base cursor-pointer disabled:opacity-40 whitespace-nowrap"
            >
              {restCost === 0 ? 'Rest (Free)' : `Rest (${restCost} Gold)`}
            </button>
          </div>

          {/* Ember Anvil Forge (Arcane Dust) */}
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-[#f5c768]">
              <Hammer className="h-3.5 w-3.5" /> Ember Forge (Spend Arcane Dust)
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
              <button
                type="button"
                disabled={hero.dust < 18}
                onClick={() => onForgeUpgrade('atk')}
                className="rpg-btn flex flex-col items-start gap-1 rounded-sm p-3 text-left cursor-pointer disabled:opacity-40"
              >
                <span className="text-xs font-semibold text-[#ffad7d]">+3 Permanent ATK</span>
                <span className="font-mono-num text-[11px] text-[#c7baa2]">18 Dust</span>
              </button>
              <button
                type="button"
                disabled={hero.dust < 18}
                onClick={() => onForgeUpgrade('def')}
                className="rpg-btn flex flex-col items-start gap-1 rounded-sm p-3 text-left cursor-pointer disabled:opacity-40"
              >
                <span className="text-xs font-semibold text-[#89c7ff]">+2 Permanent DEF</span>
                <span className="font-mono-num text-[11px] text-[#c7baa2]">18 Dust</span>
              </button>
              <button
                type="button"
                disabled={hero.dust < 16}
                onClick={() => onForgeUpgrade('hp')}
                className="rpg-btn flex flex-col items-start gap-1 rounded-sm p-3 text-left cursor-pointer disabled:opacity-40"
              >
                <span className="text-xs font-semibold text-[#f28a94]">+20 Permanent HP</span>
                <span className="font-mono-num text-[11px] text-[#c7baa2]">16 Dust</span>
              </button>
              <button
                type="button"
                disabled={hero.dust < 35}
                onClick={onForgeSkillPoint}
                className="rpg-btn flex flex-col items-start gap-1 rounded-sm p-3 text-left cursor-pointer disabled:opacity-40"
              >
                <span className="flex items-center gap-1 text-xs font-semibold text-[#d3a3ff]">
                  <Sparkles className="h-3 w-3" /> +1 Skill Point
                </span>
                <span className="font-mono-num text-[11px] text-[#c7baa2]">35 Dust</span>
              </button>
            </div>
          </div>

          {/* Merchant Supplies */}
          <div>
            <div className="mb-2 text-xs font-semibold text-[#e5d9c3]">Supplies Merchant</div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {SHRINE_SHOP_ITEMS.map((entry) => {
                const sample = createConsumable(entry.kind, 1);
                const canAfford = hero.gold >= entry.goldCost;
                return (
                  <button
                    key={entry.kind}
                    type="button"
                    disabled={!canAfford}
                    onClick={() => onBuyItem(entry.kind, entry.goldCost)}
                    className="rpg-btn flex items-center justify-between gap-2 rounded-sm p-2.5 text-left cursor-pointer disabled:opacity-40"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <img
                        src={getSpriteDataUrl(sample.iconKey, 2)}
                        alt={entry.label}
                        className="h-7 w-7 pixelated shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold">{entry.label}</div>
                        <div className="truncate text-[10px] text-[#b0a48f]">{sample.desc}</div>
                      </div>
                    </div>
                    <span className="font-mono-num text-xs text-[#f0c464] shrink-0">{entry.goldCost}g</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
