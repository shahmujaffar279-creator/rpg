import React from 'react';
import { Award, Check, Swords, X } from 'lucide-react';
import {
  ALL_MILESTONES,
  ATTRIBUTE_META,
  ATTRIBUTE_ORDER,
  TRAINING_META,
  TRAINING_ORDER,
  getTrainingEfficiency,
} from '../game/character/training';
import { CharacterState } from '../game/character/types';
import { getSpriteDataUrl } from '../game/sprites';
import { DerivedStats, HeroStats } from '../game/types';

interface CharacterStatusModalProps {
  hero: HeroStats;
  derived: DerivedStats;
  character: CharacterState;
  onClose: () => void;
}

export const CharacterStatusModal: React.FC<CharacterStatusModalProps> = ({
  hero,
  derived,
  character,
  onClose,
}) => {
  const now = Date.now();
  const xpPct = Math.max(0, Math.min(100, Math.round((hero.xp / Math.max(1, hero.xpToNext)) * 100)));
  const wm = character.weaponMastery;
  const wmPct = Math.max(0, Math.min(100, Math.round((wm.xp / Math.max(1, wm.xpToNext)) * 100)));
  const cs = character.combatStats;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/72 p-4">
      <div className="rpg-panel flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-sm">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#4a3f32] px-5 py-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-sm border border-[#5c4c38] bg-[#10131e]">
              <img src={getSpriteDataUrl('hero_idle', 3)} alt="Character" className="h-9 w-9 pixelated" />
            </div>
            <div>
              <h2 className="font-pixel text-2xl text-[#f5c768]">Character Status</h2>
              <div className="text-xs text-[#d6cab2] font-mono-num">
                {character.originTitle} · Lv.{hero.level} · XP {hero.xp}/{hero.xpToNext}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close character status"
            className="rpg-btn flex h-9 w-9 items-center justify-center rounded-sm cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Character XP Strip */}
        <div className="border-b border-[#3a332a] bg-[#0e111b] px-5 py-2">
          <div className="h-2 w-full overflow-hidden rounded-sm border border-[#4a3e32] bg-[#171a26]">
            <div
              className="h-full transition-[width] duration-300"
              style={{ width: `${xpPct}%`, background: 'linear-gradient(90deg, #9d5e24, #f0be58)' }}
            />
          </div>
        </div>

        {/* Body */}
        <div className="grid flex-1 grid-cols-1 gap-5 overflow-y-auto p-5 md:grid-cols-[1fr_1.15fr]">
          {/* Left Column: 8 Attributes + Weapon Mastery + Derived Stats */}
          <div className="space-y-4">
            <section>
              <h3 className="mb-2 text-xs font-semibold text-[#f0be5b]">Attributes</h3>
              <div className="grid grid-cols-2 gap-2">
                {ATTRIBUTE_ORDER.map((id) => {
                  const meta = ATTRIBUTE_META[id];
                  const val = character.attributes[id];
                  return (
                    <div
                      key={id}
                      className="rounded-sm border border-[#3d352e] bg-[#131724]/90 px-3 py-2"
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-xs font-semibold" style={{ color: meta.color }}>
                          {meta.name}
                        </span>
                        <span className="font-mono-num text-sm font-bold text-[#f5ecd9]">{val}</span>
                      </div>
                      <div className="mt-0.5 text-[10px] text-[#b3a791] leading-snug">
                        {meta.effectText(val)}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Weapon Mastery */}
            <section className="rounded-sm border border-[#4c4034] bg-[#141724]/90 p-3">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 font-semibold text-[#f3ead8]">
                  <Swords className="h-3.5 w-3.5 text-[#f08654]" />
                  Weapon Mastery · {wm.name}
                </span>
                <span className="font-mono-num text-[#f5c768]">Lv.{wm.level}</span>
              </div>
              <div className="mt-1.5 h-2 w-full overflow-hidden rounded-sm bg-[#0e111b] border border-[#3d352e]">
                <div
                  className="h-full transition-[width] duration-200"
                  style={{ width: `${wmPct}%`, background: 'linear-gradient(90deg, #b8532a, #f09e54)' }}
                />
              </div>
              <div className="mt-1 flex justify-between text-[10px] font-mono-num text-[#b8aa90]">
                <span>+{Math.round(derived.weaponMasteryBonus * 100)}% weapon ATK</span>
                <span>{wm.xp}/{wm.xpToNext} XP</span>
              </div>
            </section>

            {/* Derived Combat Summary */}
            <section className="rounded-sm border border-[#3a332d] bg-[#111420]/90 p-3">
              <h3 className="mb-1.5 text-xs font-semibold text-[#d8ccb5]">Combat Ratings</h3>
              <div className="grid grid-cols-2 gap-y-1 text-[11px] font-mono-num text-[#dfd4be]">
                <span>ATK: <strong className="text-[#ffad7d]">{derived.atk}</strong></span>
                <span>DEF: <strong className="text-[#8ac7ff]">{derived.def}</strong></span>
                <span>HP: <strong className="text-[#f28590]">{hero.hp}/{derived.maxHp}</strong></span>
                <span>MP: <strong className="text-[#78c0ff]">{hero.mp}/{derived.maxMp}</strong></span>
                <span>Crit: <strong className="text-[#ffd875]">{derived.crit}%</strong></span>
                <span>Dodge: <strong className="text-[#80e8c6]">{derived.dodgeChance.toFixed(1)}%</strong></span>
                <span>Spell: <strong className="text-[#c299ff]">{Math.round(derived.spellPowerMult * 100)}%</strong></span>
                <span>MP/Turn: <strong className="text-[#78b8ff]">+{derived.mpRegenPerTurn}</strong></span>
              </div>
            </section>
          </div>

          {/* Right Column: 7 Natural Training Tracks + Combat Stats + Milestones */}
          <div className="space-y-4">
            <section>
              <h3 className="mb-2 text-xs font-semibold text-[#8be6b2]">Natural Training</h3>
              <div className="space-y-2">
                {TRAINING_ORDER.map((tid) => {
                  const meta = TRAINING_META[tid];
                  const tr = character.training[tid];
                  const pct = Math.max(0, Math.min(100, Math.round((tr.xp / Math.max(1, tr.xpToNext)) * 100)));
                  const eff = Math.round(getTrainingEfficiency(tr, meta, now) * 100);
                  return (
                    <div
                      key={tid}
                      className="rounded-sm border border-[#3a342e] bg-[#131724]/90 px-3 py-2"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold" style={{ color: meta.color }}>
                          {meta.name}
                        </span>
                        <span className="font-mono-num text-[11px] text-[#e8ddc8]">
                          Lv.{tr.level} · {tr.xp}/{tr.xpToNext} XP
                          {eff < 100 && <span className="ml-1.5 text-[#f0a875]">({eff}% rate)</span>}
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-sm bg-[#0d1018]">
                        <div
                          className="h-full transition-[width] duration-200"
                          style={{ width: `${pct}%`, backgroundColor: meta.color }}
                        />
                      </div>
                      <div className="mt-0.5 flex justify-between text-[10px] text-[#a69a86]">
                        <span>{meta.activityHint}</span>
                        <span className="font-mono-num">{tr.totalActions} actions</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="rounded-sm border border-[#3a332d] bg-[#111420]/90 p-3">
              <h3 className="mb-1.5 text-xs font-semibold text-[#d8ccb5]">Activity Statistics</h3>
              <div className="grid grid-cols-3 gap-2 text-center text-[10px] font-mono-num text-[#cfc3ac]">
                <div><div className="text-sm text-[#f3ead8]">{cs.strikes}</div>Strikes</div>
                <div><div className="text-sm text-[#ffd875]">{cs.crits}</div>Crits</div>
                <div><div className="text-sm text-[#80e8c6]">{cs.dodges}</div>Dodges</div>
                <div><div className="text-sm text-[#c299ff]">{cs.spellsCast}</div>Spells</div>
                <div><div className="text-sm text-[#f5b482]">{cs.damageDealt}</div>DMG Dealt</div>
                <div><div className="text-sm text-[#f28a94]">{cs.damageTaken}</div>DMG Taken</div>
                <div><div className="text-sm text-[#9ae6b4]">{cs.distanceWalked}</div>Steps</div>
                <div><div className="text-sm text-[#f0be5b]">{cs.objectsHarvested}</div>Harvested</div>
                <div><div className="text-sm text-[#78b8ff]">{cs.meditations}</div>Meditations</div>
              </div>
            </section>

            <section>
              <h3 className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#f5c768]">
                <Award className="h-3.5 w-3.5" /> Milestones ({character.milestonesUnlocked.length}/{ALL_MILESTONES.length})
              </h3>
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {ALL_MILESTONES.map((ms) => {
                  const done = character.milestonesUnlocked.includes(ms.id);
                  return (
                    <div
                      key={ms.id}
                      className={`flex items-center gap-2 rounded-sm border px-2.5 py-1.5 text-[11px] ${
                        done
                          ? 'border-[#6be088]/50 bg-[#182e22]/85 text-[#d8f7e0]'
                          : 'border-[#2f2b30] bg-[#10131e]/70 text-[#8f8578]'
                      }`}
                    >
                      {done ? <Check className="h-3.5 w-3.5 text-[#6be088] shrink-0" /> : <span className="h-2 w-2 rounded-full bg-[#4a434c] shrink-0" />}
                      <div className="min-w-0">
                        <div className="truncate font-semibold">{ms.title}</div>
                        <div className="truncate text-[10px] opacity-80">{ms.desc}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};
