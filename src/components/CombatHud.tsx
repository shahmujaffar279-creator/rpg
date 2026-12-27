import React from 'react';
import { Shield, Sword, Zap } from 'lucide-react';
import { AbilitySystemState } from '../game/abilities/types';
import { CombatHudSnapshot } from '../game/combat/types';

interface CombatHudProps {
  hud: CombatHudSnapshot;
  abilityState: AbilitySystemState;
  mp: number;
  onActivateSlot: (index: number) => void;
  onSpecial: () => void;
  onDodge: () => void;
}

export const CombatHud: React.FC<CombatHudProps> = ({
  hud,
  abilityState,
  mp,
  onActivateSlot,
  onSpecial,
  onDodge,
}) => {
  const dodgePct = Math.max(
    0,
    Math.min(100, (1 - hud.dodgeCooldown / Math.max(0.01, hud.dodgeMaxCooldown)) * 100)
  );
  const specPct = Math.max(
    0,
    Math.min(100, (1 - hud.specialCooldown / Math.max(0.01, hud.specialMaxCooldown)) * 100)
  );

  return (
    <>
      {/* Top-center Boss Health Bar or Active Target Health Bar */}
      {hud.boss ? (
        <div className="pointer-events-none fixed left-1/2 top-4 z-20 w-[min(92vw,440px)] -translate-x-1/2">
          <div className="rpg-panel rounded-sm px-4 py-2">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-pixel text-lg text-[#ffcb8a] truncate">{hud.boss.name}</span>
              <span className="font-mono-num text-[11px] text-[#ff7d8a]">
                {hud.boss.enraged ? 'ENRAGED · P3' : `Phase ${hud.boss.bossPhase}`}
              </span>
            </div>
            <div className="mt-1 h-2.5 w-full overflow-hidden rounded-sm border border-[#703038] bg-[#1a0d12]">
              <div
                className="h-full transition-[width] duration-150"
                style={{
                  width: `${Math.max(0, Math.min(100, (hud.boss.hp / Math.max(1, hud.boss.maxHp)) * 100))}%`,
                  background: hud.boss.enraged
                    ? 'linear-gradient(90deg, #ff2b4b, #ff9944)'
                    : 'linear-gradient(90deg, #c42847, #ff6c42)',
                }}
              />
            </div>
            <div className="mt-0.5 flex justify-between font-mono-num text-[10px] text-[#e5d6c5]">
              <span>BOSS</span>
              <span>
                {hud.boss.hp}/{hud.boss.maxHp}
              </span>
            </div>
          </div>
        </div>
      ) : hud.target ? (
        <div className="pointer-events-none fixed left-1/2 top-4 z-20 w-64 -translate-x-1/2">
          <div className="rpg-panel-subtle rounded-sm px-3 py-1.5">
            <div className="flex items-baseline justify-between gap-2 text-[11px]">
              <span className="truncate font-semibold text-[#f5ecd9]">{hud.target.name}</span>
              <span className="shrink-0 font-mono-num text-[10px] text-[#ffad7d] capitalize">
                {hud.target.isElite ? 'Elite' : hud.target.archetype}
              </span>
            </div>
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-sm border border-[#4a3235] bg-[#161018]">
              <div
                className="h-full transition-[width] duration-120"
                style={{
                  width: `${Math.max(0, Math.min(100, (hud.target.hp / Math.max(1, hud.target.maxHp)) * 100))}%`,
                  background: 'linear-gradient(90deg, #b83244, #f06e6e)',
                }}
              />
            </div>
          </div>
        </div>
      ) : null}

      {/* Bottom-center Compact Action Bar: Weapon Special, Dodge, Block, 6 Modular Ability Slots */}
      <div className="pointer-events-auto fixed bottom-16 left-1/2 z-20 flex -translate-x-1/2 items-end gap-1.5 xl:bottom-4">
        {/* Equipped Weapon Badge */}
        <div className="hidden lg:flex rpg-panel-subtle h-11 items-center gap-2 rounded-sm px-2.5 text-[11px]">
          <Sword className="h-3.5 w-3.5 text-[#ffd86b]" />
          <div className="leading-tight">
            <div className="font-semibold text-[#f3ead8] max-w-[110px] truncate">{hud.weaponName}</div>
            <div className="text-[9px] text-[#a99e8a]">
              LMB Attack · RMB {hud.weaponSecondaryLabel}
            </div>
          </div>
        </div>

        {/* Dodge (Space) */}
        <button
          type="button"
          onClick={onDodge}
          title="Dodge Roll (Space)"
          className="relative flex h-11 w-11 flex-col items-center justify-center overflow-hidden rounded-sm border border-[#4a4136] bg-[#141926]/92 text-[9px] text-[#cfd8e8] cursor-pointer hover:border-[#8ee6ff]"
        >
          <div
            className="absolute bottom-0 left-0 right-0 bg-[#52c9e6]/18 transition-[height] duration-100"
            style={{ height: `${dodgePct}%` }}
          />
          <Zap className="relative h-3.5 w-3.5 text-[#8ee6ff]" />
          <span className="relative font-mono-num text-[9px]">SPC</span>
        </button>

        {/* Block (Q) indicator */}
        <div
          title="Hold Q to Block (Perfect Timing Parries)"
          className={`flex h-11 w-11 flex-col items-center justify-center rounded-sm border text-[9px] ${
            hud.blocking
              ? 'border-[#8ac7ff] bg-[#1f3454]/95 text-[#cfe8ff]'
              : 'border-[#4a4136] bg-[#141926]/92 text-[#cfd8e8]'
          }`}
        >
          <Shield className="h-3.5 w-3.5 text-[#8ac7ff]" />
          <span className="font-mono-num text-[9px]">Q</span>
        </div>

        {/* Weapon Special (R) */}
        <button
          type="button"
          onClick={onSpecial}
          title={`${hud.weaponSpecialLabel} (R)`}
          className="relative flex h-11 w-12 flex-col items-center justify-center overflow-hidden rounded-sm border border-[#6e5638] bg-[#1c1a28]/92 text-[9px] text-[#ffe1a3] cursor-pointer hover:border-[#f5c45e]"
        >
          <div
            className="absolute bottom-0 left-0 right-0 bg-[#f5c45e]/20 transition-[height] duration-100"
            style={{ height: `${specPct}%` }}
          />
          <span className="relative font-mono-num text-[10px] font-semibold">
            {hud.specialCooldown > 0.05 ? `${hud.specialCooldown.toFixed(1)}s` : 'R'}
          </span>
          <span className="relative max-w-[44px] truncate text-[8px] text-[#dfd1b5]">
            {hud.weaponSpecialLabel.split(' ')[0]}
          </span>
        </button>

        {/* 6 Modular Ability Slots (1-6) */}
        {[0, 1, 2, 3, 4, 5].map((slotIdx) => {
          const abId = abilityState.equippedAbilityIds[slotIdx];
          const ab = abId ? abilityState.abilities.find((a) => a.id === abId) : undefined;
          const cd = ab ? hud.abilityCooldowns[ab.id] || 0 : 0;
          const maxCd = ab ? hud.abilityMaxCooldowns[ab.id] || 1 : 1;
          const cdRatio = ab && cd > 0 ? Math.max(0, Math.min(100, (cd / Math.max(0.1, maxCd)) * 100)) : 0;
          const lowMp = ab ? mp < ab.manaCost : false;

          return (
            <button
              key={slotIdx}
              type="button"
              disabled={!ab}
              onClick={() => onActivateSlot(slotIdx)}
              title={ab ? `${slotIdx + 1}: ${ab.name} (${ab.manaCost} MP)` : `Slot ${slotIdx + 1} (Empty — press L)`}
              className={`relative flex h-11 w-11 flex-col items-center justify-center overflow-hidden rounded-sm border text-center transition-colors ${
                ab
                  ? cd > 0 || lowMp
                    ? 'border-[#3f3834] bg-[#121622]/90 opacity-75 cursor-pointer'
                    : 'bg-[#171c2b]/95 cursor-pointer hover:brightness-115'
                  : 'border-[#2f2b30] bg-[#0e111a]/70 text-[#5d5962] cursor-default'
              }`}
              style={ab ? { borderColor: cd > 0 ? '#3f3834' : ab.color } : undefined}
            >
              {ab && cd > 0 && (
                <div
                  className="pointer-events-none absolute inset-x-0 bottom-0 bg-black/65"
                  style={{ height: `${cdRatio}%` }}
                />
              )}
              <span className="absolute left-1 top-0.5 font-mono-num text-[8px] text-[#b8aa90]">
                {slotIdx + 1}
              </span>
              {ab ? (
                <>
                  <span
                    className="relative mt-1 max-w-[38px] truncate text-[9px] font-semibold leading-none"
                    style={{ color: ab.color }}
                  >
                    {cd > 0.05 ? `${cd.toFixed(1)}s` : ab.name.slice(0, 5)}
                  </span>
                  <span className={`relative font-mono-num text-[8px] ${lowMp ? 'text-[#ff7d8a]' : 'text-[#89c7ff]'}`}>
                    {ab.manaCost}m
                  </span>
                </>
              ) : (
                <span className="text-[10px]">—</span>
              )}
            </button>
          );
        })}
      </div>
    </>
  );
};
