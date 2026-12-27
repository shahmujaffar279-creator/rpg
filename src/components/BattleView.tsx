import React, { useMemo, useState } from 'react';
import {
  Flame,
  Heart,
  Shield,
  Skull,
  Snowflake,
  Sparkles,
  Swords,
  Volume2,
  VolumeX,
  Wind,
  Zap,
} from 'lucide-react';
import { RARITY_COLORS, SKILL_TREE } from '../game/data';
import { computeEffectiveAbilityStats } from '../game/abilities/combiner';
import { EVOLUTION_LABELS } from '../game/abilities/definitions';
import { AbilitySystemState, ModularAbility } from '../game/abilities/types';
import { Attributes } from '../game/character/types';
import { BIOME_THEMES, getSpriteDataUrl } from '../game/sprites';
import {
  BattleEnemy,
  BattleState,
  ConsumableItem,
  DerivedStats,
  HeroStats,
  InventoryItem,
  StatusInstance,
} from '../game/types';

interface BattleViewProps {
  battle: BattleState;
  hero: HeroStats;
  derived: DerivedStats;
  unlockedSkills: string[];
  abilityState?: AbilitySystemState;
  characterAttrs?: Attributes;
  inventory: InventoryItem[];
  muted: boolean;
  onToggleMute: () => void;
  onSelectTarget: (uid: string) => void;
  onAttack: () => void;
  onUseSkill: (skillId: string) => void;
  onUseModularAbility?: (abilityId: string) => void;
  onUseItem: (kind: ConsumableItem['consumableKind']) => void;
  onGuard: () => void;
  onFlee: () => void;
  onFinishVictory: () => void;
}

const STATUS_META: Record<StatusInstance['type'], { label: string; color: string }> = {
  burn: { label: 'Burn', color: '#ff8a42' },
  poison: { label: 'Poison', color: '#6ee07a' },
  freeze: { label: 'Freeze', color: '#7de0ff' },
  stun: { label: 'Stun', color: '#ffd65c' },
  guard: { label: 'Guard', color: '#9cc4f5' },
  counter: { label: 'Counter', color: '#7de0c3' },
  haste: { label: 'Haste', color: '#ffd966' },
  weaken: { label: 'Weak', color: '#d499ff' },
  ward_shield: { label: 'Ward', color: '#f5d27a' },
};

const VfxBurst: React.FC<{ type: BattleState['vfxType'] }> = ({ type }) => {
  if (!type) return null;
  if (type === 'slash' || type === 'heavy' || type === 'whirl') {
    const color = type === 'heavy' ? '#ffcf6e' : type === 'whirl' ? '#9ed4ff' : '#ffffff';
    return (
      <svg viewBox="0 0 120 120" className="pointer-events-none h-32 w-32 drop-shadow-[0_0_14px_rgba(255,215,120,0.85)]">
        <path
          d={type === 'whirl' ? 'M14 68 C 36 22, 92 22, 108 62 C 88 94, 34 94, 18 58' : 'M18 102 L102 18 L92 14 L12 92 Z'}
          fill={color}
          opacity="0.92"
        />
        {type === 'heavy' && (
          <path d="M18 18 L102 102 L92 108 L10 26 Z" fill="#ff9447" opacity="0.88" />
        )}
      </svg>
    );
  }
  if (type === 'fire' || type === 'meteor') {
    return (
      <svg viewBox="0 0 120 120" className="pointer-events-none h-36 w-36 drop-shadow-[0_0_18px_rgba(255,112,38,0.9)]">
        <circle cx="60" cy="60" r={type === 'meteor' ? 48 : 34} fill="rgba(255,96,32,0.45)" />
        <polygon points="60,12 74,48 108,42 80,68 96,104 60,82 24,104 40,68 12,42 46,48" fill="#ffb845" />
        <circle cx="60" cy="62" r="18" fill="#fff2a8" />
      </svg>
    );
  }
  if (type === 'frost') {
    return (
      <svg viewBox="0 0 120 120" className="pointer-events-none h-36 w-36 drop-shadow-[0_0_18px_rgba(110,220,255,0.9)]">
        <path d="M60 10 L60 110 M10 60 L110 60 M24 24 L96 96 M96 24 L24 96" stroke="#b8f2ff" strokeWidth="7" strokeLinecap="round" />
        <polygon points="60,26 84,60 60,94 36,60" fill="rgba(122,224,255,0.6)" stroke="#eefcff" strokeWidth="3" />
      </svg>
    );
  }
  if (type === 'heal' || type === 'shield') {
    const col = type === 'heal' ? '#62e89d' : '#7fd8ff';
    return (
      <svg viewBox="0 0 120 120" className="pointer-events-none h-36 w-36">
        <circle cx="60" cy="60" r="44" fill="none" stroke={col} strokeWidth="6" opacity="0.85" />
        {type === 'heal' ? (
          <path d="M50 30 H70 V50 H90 V70 H70 V90 H50 V70 H30 V50 H50 Z" fill="#a8ffd0" opacity="0.9" />
        ) : (
          <path d="M60 22 L92 36 V62 C92 84 60 100 60 100 C60 100 28 84 28 62 V36 Z" fill="rgba(127,216,255,0.35)" stroke="#d9f6ff" strokeWidth="4" />
        )}
      </svg>
    );
  }
  if (type === 'lightning') {
    return (
      <svg viewBox="0 0 120 120" className="pointer-events-none h-36 w-36 drop-shadow-[0_0_16px_rgba(255,224,82,0.95)]">
        <polygon points="68,8 28,64 56,64 44,112 94,50 64,50" fill="#ffe866" stroke="#ffffff" strokeWidth="3" />
      </svg>
    );
  }
  if (type === 'wind' || type === 'water') {
    const col = type === 'water' ? '#4ab8ff' : '#8ef0c5';
    return (
      <svg viewBox="0 0 120 120" className="pointer-events-none h-36 w-36">
        <path d="M12 72 Q 52 16, 108 48" fill="none" stroke={col} strokeWidth="8" strokeLinecap="round" opacity="0.9" />
        <path d="M20 92 Q 60 38, 104 72" fill="none" stroke="#e8fbff" strokeWidth="5" strokeLinecap="round" opacity="0.85" />
      </svg>
    );
  }
  if (type === 'earth') {
    return (
      <svg viewBox="0 0 120 120" className="pointer-events-none h-36 w-36">
        <polygon points="24,104 42,36 62,104" fill="#c49a6c" stroke="#f0d5b4" strokeWidth="3" />
        <polygon points="50,104 70,22 92,104" fill="#9c734b" stroke="#f0d5b4" strokeWidth="3" />
        <polygon points="78,104 94,54 108,104" fill="#c49a6c" stroke="#f0d5b4" strokeWidth="2" />
      </svg>
    );
  }
  if (type === 'light' || type === 'arcane') {
    const col = type === 'light' ? '#ffe994' : '#c89eff';
    return (
      <svg viewBox="0 0 120 120" className="pointer-events-none h-36 w-36">
        <circle cx="60" cy="60" r="40" fill="none" stroke={col} strokeWidth="5" opacity="0.9" />
        <polygon points="60,12 72,48 108,60 72,72 60,108 48,72 12,60 48,48" fill={col} opacity="0.82" />
      </svg>
    );
  }
  if (type === 'nature' || type === 'blood') {
    const col = type === 'nature' ? '#63d979' : '#e0485a';
    const hi = type === 'nature' ? '#c9ffd2' : '#ffa8b2';
    return (
      <svg viewBox="0 0 120 120" className="pointer-events-none h-36 w-36">
        <circle cx="60" cy="60" r="36" fill={`${col}66`} />
        <path d="M26 88 C 44 26, 76 26, 94 88" fill="none" stroke={hi} strokeWidth="6" strokeLinecap="round" />
        <circle cx="60" cy="54" r="14" fill={col} />
      </svg>
    );
  }
  // dark / poison
  return (
    <svg viewBox="0 0 120 120" className="pointer-events-none h-32 w-32">
      <circle cx="60" cy="60" r="38" fill={type === 'poison' ? 'rgba(92,224,114,0.45)' : 'rgba(182,82,255,0.45)'} />
      <circle cx="42" cy="48" r="10" fill={type === 'poison' ? '#85ff96' : '#df94ff'} />
      <circle cx="76" cy="72" r="12" fill={type === 'poison' ? '#4ec968' : '#9c40d9'} />
    </svg>
  );
};

export const BattleView: React.FC<BattleViewProps> = ({
  battle,
  hero,
  derived,
  unlockedSkills,
  abilityState,
  characterAttrs,
  inventory,
  muted,
  onToggleMute,
  onSelectTarget,
  onAttack,
  onUseSkill,
  onUseModularAbility,
  onUseItem,
  onGuard,
  onFlee,
  onFinishVictory,
}) => {
  const [subMenu, setSubMenu] = useState<'root' | 'skills' | 'items'>('root');

  const theme = BIOME_THEMES[battle.biome] || BIOME_THEMES.crypt;
  const heroSpr = useMemo(() => getSpriteDataUrl('hero_idle', 6), []);
  const brazierSpr = useMemo(() => getSpriteDataUrl('brazier_a', 4), []);

  const activeSkills = useMemo(
    () =>
      SKILL_TREE.filter(
        (s) =>
          unlockedSkills.includes(s.id) &&
          (s.type === 'active' || (s.type === 'hybrid' && s.mpCost > 0))
      ),
    [unlockedSkills]
  );

  const equippedModular: ModularAbility[] = useMemo(() => {
    if (!abilityState) return [];
    return abilityState.equippedAbilityIds
      .map((id) => abilityState.abilities.find((a) => a.id === id))
      .filter((a): a is ModularAbility => Boolean(a));
  }, [abilityState]);

  const battleItems = useMemo(
    () =>
      inventory.filter(
        (i): i is ConsumableItem =>
          i.kind === 'consumable' && i.consumableKind !== 'vault_key' && i.qty > 0
      ),
    [inventory]
  );

  const hpPct = Math.max(0, Math.min(100, Math.round((hero.hp / Math.max(1, derived.maxHp)) * 100)));
  const mpPct = Math.max(0, Math.min(100, Math.round((hero.mp / Math.max(1, derived.maxMp)) * 100)));
  const isPlayerTurn = battle.turn === 'player';

  const renderEnemySlot = (en: BattleEnemy) => {
    const isTarget = en.uid === battle.selectedTargetUid && en.alive;
    const sprUrl = getSpriteDataUrl(en.spriteKey, en.isBoss ? 5 : 5);
    const ePct = Math.max(0, Math.min(100, Math.round((en.hp / Math.max(1, en.maxHp)) * 100)));
    const showVfx = battle.vfxType && (battle.vfxTarget === 'all' || battle.vfxTarget === en.uid);
    const floats = battle.floatingTexts.filter((f) => f.target === en.uid);

    const sizeClass = en.isBoss
      ? 'h-48 w-48 md:h-64 md:w-64'
      : en.size === 'lg'
      ? 'h-36 w-36 md:h-44 md:w-44'
      : en.size === 'sm'
      ? 'h-24 w-24 md:h-28 md:w-28'
      : 'h-28 w-28 md:h-36 md:w-36';

    return (
      <div
        key={en.uid}
        onClick={() => en.alive && onSelectTarget(en.uid)}
        className={`relative flex flex-col items-center transition-opacity duration-200 ${
          en.alive ? 'cursor-pointer' : 'pointer-events-none opacity-0'
        }`}
      >
        {/* Enemy Intent Telegraph */}
        {en.alive && (
          <div
            className={`mb-2 rounded-sm border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${
              en.intent.isDanger
                ? 'border-[#ff6b4a]/80 bg-[#3a1614]/95 text-[#ffd1c2]'
                : 'border-[#6e6456]/60 bg-[#141724]/92 text-[#dfd6c4]'
            }`}
          >
            {en.intent.isDanger && <Zap className="mr-1 inline h-3 w-3 text-[#ff8855]" />}
            <span>{en.intent.label}</span>
            {en.intent.estDamage ? (
              <span className="ml-1 font-mono-num text-[#ffad7d]">{en.intent.estDamage}</span>
            ) : null}
          </div>
        )}

        {/* Sprite Container */}
        <div className="relative flex items-center justify-center">
          {/* Target selection ring on ground */}
          {isTarget && (
            <div
              className="pointer-events-none absolute -bottom-2 h-6 w-28 rounded-full border-2 border-[#f5c45e]/90"
              style={{ boxShadow: '0 0 18px rgba(245,196,94,0.45)' }}
            />
          )}
          {/* Ground shadow */}
          <div
            className={`pointer-events-none absolute -bottom-1 rounded-full bg-black/50 ${
              en.isBoss ? 'h-7 w-44' : 'h-4 w-24'
            }`}
          />

          <img
            src={sprUrl}
            alt={en.name}
            className={`pixelated select-none object-contain ${sizeClass} ${
              en.hitFlash
                ? 'anim-hit'
                : en.lunge
                ? 'anim-lunge-left'
                : en.isBoss
                ? 'anim-boss'
                : 'anim-idle'
            }`}
            style={{
              filter: isTarget ? 'drop-shadow(0 0 12px rgba(245, 198, 92, 0.55))' : 'drop-shadow(0 10px 10px rgba(0,0,0,0.45))',
            }}
          />

          {showVfx && (
            <div key={battle.vfxTick} className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <VfxBurst type={battle.vfxType} />
            </div>
          )}

          {/* Floating Damage Numbers */}
          {floats.map((f) => (
            <span
              key={f.id}
              className={`anim-dmg-pop pointer-events-none absolute left-1/2 top-4 z-20 font-mono-num font-bold whitespace-nowrap drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)] ${
                f.isCrit ? 'text-2xl' : 'text-lg'
              }`}
              style={{ color: f.color }}
            >
              {f.text}
            </span>
          ))}
        </div>

        {/* Name + HP Bar */}
        <div className="mt-3 w-36 md:w-44">
          <div className="mb-1 flex items-center justify-between gap-2 text-xs">
            <span className={`truncate font-semibold ${en.isBoss ? 'font-pixel text-base text-[#ffcf78]' : isTarget ? 'text-[#ffe39c]' : 'text-[#e5dcc9]'}`}>
              {en.isBoss ? 'Malakor' : en.name}
            </span>
            <span className="font-mono-num text-[11px] text-[#d6cbb7] shrink-0">
              {en.hp}/{en.maxHp}
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-sm border border-[#4a4138] bg-[#141219]">
            <div
              className="h-full transition-[width] duration-200"
              style={{
                width: `${ePct}%`,
                background: en.isBoss
                  ? 'linear-gradient(90deg, #b8292f, #ff6b35)'
                  : 'linear-gradient(90deg, #b8323f, #eb5757)',
              }}
            />
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px]">
            {en.weakness && (
              <span className="text-[#c8bda6]/80">Weak: {en.weakness}</span>
            )}
            {en.statuses.map((st, idx) => (
              <span
                key={`${st.type}_${idx}`}
                className="font-medium"
                style={{ color: STATUS_META[st.type].color }}
              >
                · {STATUS_META[st.type].label}({st.turns})
              </span>
            ))}
          </div>
        </div>
      </div>
    );
  };

  const heroFloats = battle.floatingTexts.filter((f) => f.target === 'hero');
  const showHeroVfx = battle.vfxType && (battle.vfxTarget === 'hero' || battle.vfxTarget === 'hero_all');

  return (
    <div
      className={`relative flex h-screen w-screen flex-col overflow-hidden ${
        battle.arenaShake ? 'anim-arena-shake' : ''
      }`}
      style={{
        background: `linear-gradient(180deg, ${theme.battleBgTop} 0%, ${theme.battleBgBottom} 62%, ${theme.battleFloor} 100%)`,
      }}
    >
      {/* Top Minimal Battle Strip */}
      <div className="relative z-10 flex items-center justify-between px-5 py-3">
        <div className="flex items-center gap-3 text-xs text-[#dfd4be]">
          <span className="font-pixel text-base text-[#f3c468]">
            {battle.isBossBattle ? 'Final Boss · Obsidian Throne' : `Round ${battle.round}`}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {battle.turn === 'player'
              ? 'Your Turn'
              : battle.turn === 'enemy'
              ? 'Enemy Turn'
              : battle.turn === 'victory'
              ? 'Victory'
              : 'Battle'}
          </span>
        </div>
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'Unmute audio' : 'Mute audio'}
          className="rpg-btn flex h-9 w-9 items-center justify-center rounded-sm cursor-pointer"
        >
          {muted ? <VolumeX className="h-4 w-4 text-[#c4bba8]" /> : <Volume2 className="h-4 w-4 text-[#f5c76b]" />}
        </button>
      </div>

      {/* Boss Phase Banner */}
      {battle.bossBanner && (
        <div className="pointer-events-none absolute left-1/2 top-14 z-30 -translate-x-1/2">
          <div className="rpg-panel px-6 py-2 text-center rounded-sm">
            <div className="font-pixel text-xl text-[#ffb85c] tracking-wide">{battle.bossBanner}</div>
          </div>
        </div>
      )}

      {/* Main Arena Stage */}
      <div className="relative flex flex-1 items-center justify-center overflow-hidden px-4 md:px-12">
        {/* Pixelated stone arches & braziers decoration */}
        <div className="pointer-events-none absolute inset-x-0 bottom-[26%] h-px bg-[#ede2cc]/15" />
        <img
          src={brazierSpr}
          alt=""
          className="pointer-events-none absolute left-[12%] top-[24%] h-14 w-14 pixelated opacity-80"
        />
        <img
          src={brazierSpr}
          alt=""
          className="pointer-events-none absolute right-[12%] top-[24%] h-14 w-14 pixelated opacity-80"
        />
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[36%]"
          style={{
            background:
              'repeating-linear-gradient(90deg, rgba(255,255,255,0.03) 0px, rgba(255,255,255,0.03) 64px, rgba(0,0,0,0.08) 64px, rgba(0,0,0,0.08) 128px)',
          }}
        />

        {/* Combatants Layout */}
        <div className="relative z-10 flex w-full max-w-5xl items-center justify-between gap-4 md:gap-10">
          {/* HERO SIDE (Left) */}
          <div className="relative flex flex-col items-center">
            <div className="relative flex items-center justify-center">
              <div className="pointer-events-none absolute -bottom-1 h-5 w-28 rounded-full bg-black/50" />
              <img
                src={heroSpr}
                alt="Hero Knight"
                className={`pixelated h-36 w-36 md:h-44 md:w-44 object-contain ${
                  battle.heroHit ? 'anim-hit' : battle.heroLunge ? 'anim-lunge-right' : 'anim-idle'
                }`}
                style={{ filter: 'drop-shadow(0 10px 12px rgba(0,0,0,0.5))' }}
              />
              {showHeroVfx && (
                <div key={battle.vfxTick} className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <VfxBurst type={battle.vfxType} />
                </div>
              )}
              {heroFloats.map((f) => (
                <span
                  key={f.id}
                  className="anim-dmg-pop pointer-events-none absolute left-1/2 top-4 z-20 font-mono-num text-xl font-bold whitespace-nowrap drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]"
                  style={{ color: f.color }}
                >
                  {f.text}
                </span>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5 text-[11px]">
              {battle.heroStatuses.map((st, idx) => (
                <span
                  key={`${st.type}_${idx}`}
                  className="font-medium"
                  style={{ color: STATUS_META[st.type].color }}
                >
                  {STATUS_META[st.type].label}({st.turns})
                </span>
              ))}
            </div>
          </div>

          {/* ENEMY SIDE (Right) */}
          <div className="flex flex-wrap items-end justify-center gap-4 md:gap-8">
            {battle.enemies.map(renderEnemySlot)}
          </div>
        </div>

        {/* Victory Loot Overlay inside arena */}
        {battle.turn === 'victory' && battle.reward && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/55 p-4">
            <div className="rpg-panel w-full max-w-md rounded-sm p-6 text-center">
              <div className="font-pixel text-3xl text-[#f5c45e]">
                {battle.reward.bossDefeated ? 'Sovereign Vanquished!' : 'Victory'}
              </div>
              <p className="mt-1 text-xs text-[#cbbda4]">
                +{battle.reward.xp} XP · +{battle.reward.gold} Gold · +{battle.reward.dust} Arcane Dust
              </p>

              {battle.reward.leveledUp && (
                <div className="mt-3 border border-[#f5c45e]/55 bg-[#2d2414]/80 px-3 py-2 text-sm text-[#ffe29e]">
                  Level Up! Now Level <span className="font-mono-num font-bold">{battle.reward.newLevel}</span>
                  {' · '}
                  +{battle.reward.spGained} Skill Point
                </div>
              )}

              {battle.reward.floorClearedBonus && (
                <div className="mt-2 border border-[#a978ff]/55 bg-[#211833]/80 px-3 py-1.5 text-xs text-[#e0c8ff]">
                  Floor Cleared Bonus · +1 Skill Point
                </div>
              )}

              {battle.reward.loot.length > 0 && (
                <div className="mt-4 space-y-2 text-left">
                  <div className="text-[11px] font-medium text-[#b8aa90]">Loot Collected</div>
                  {battle.reward.loot.map((item) => {
                    const color =
                      item.kind === 'gear' ? RARITY_COLORS[item.rarity].text : '#e6dcc8';
                    return (
                      <div
                        key={item.id}
                        className="flex items-center justify-between border border-[#3d3630] bg-[#141724]/90 px-3 py-2 text-xs"
                      >
                        <div className="flex items-center gap-2.5">
                          <img
                            src={getSpriteDataUrl(item.iconKey, 2)}
                            alt={item.name}
                            className="h-6 w-6 pixelated"
                          />
                          <span style={{ color }} className="font-semibold">
                            {item.name}
                          </span>
                        </div>
                        <span className="text-[#aba08a]">
                          {item.kind === 'consumable' ? `x${item.qty}` : RARITY_COLORS[item.rarity].label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}

              <button
                type="button"
                onClick={onFinishVictory}
                className="rpg-btn-primary mt-5 w-full rounded-sm py-2.5 font-pixel text-lg cursor-pointer"
              >
                {battle.reward.bossDefeated ? 'Claim Victory' : 'Continue Exploring'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bottom SNES-style Battle Command Deck */}
      <div className="relative z-20 border-t-2 border-[#594b39] bg-[#10131e]/98 px-4 py-3 md:px-8 md:py-4">
        <div className="mx-auto flex max-w-5xl flex-col gap-3 md:flex-row md:items-stretch">
          {/* Hero Vitals Box */}
          <div className="rpg-panel-subtle flex flex-col justify-center rounded-sm p-3 md:w-64 shrink-0">
            <div className="flex items-baseline justify-between">
              <span className="font-pixel text-lg text-[#f2e8d4]">Hero</span>
              <span className="font-mono-num text-xs text-[#e8be66]">Lv.{hero.level}</span>
            </div>
            {/* HP */}
            <div className="mt-2">
              <div className="flex justify-between text-[11px] font-mono-num">
                <span className="text-[#f08b94]"><Heart className="mr-1 inline h-3 w-3" />HP</span>
                <span>{hero.hp} / {derived.maxHp}</span>
              </div>
              <div className="mt-0.5 h-2.5 w-full overflow-hidden rounded-sm border border-[#4a3e38] bg-[#171219]">
                <div
                  className="h-full transition-[width] duration-200"
                  style={{ width: `${hpPct}%`, background: 'linear-gradient(90deg, #b0283d, #f05a68)' }}
                />
              </div>
            </div>
            {/* MP */}
            <div className="mt-2">
              <div className="flex justify-between text-[11px] font-mono-num">
                <span className="text-[#78c0ff]"><Sparkles className="mr-1 inline h-3 w-3" />MP</span>
                <span>{hero.mp} / {derived.maxMp}</span>
              </div>
              <div className="mt-0.5 h-2 w-full overflow-hidden rounded-sm border border-[#363d4f] bg-[#111622]">
                <div
                  className="h-full transition-[width] duration-200"
                  style={{ width: `${mpPct}%`, background: 'linear-gradient(90deg, #1f6bc4, #59b3ff)' }}
                />
              </div>
            </div>
          </div>

          {/* Command & Log Pane */}
          <div className="flex flex-1 flex-col gap-2">
            <div className="flex min-h-[24px] items-center justify-between gap-2 text-xs text-[#e8ddc8]">
              <span className="truncate font-medium">{battle.log}</span>
              {subMenu !== 'root' && (
                <button
                  type="button"
                  onClick={() => setSubMenu('root')}
                  className="text-xs text-[#f0be5b] hover:underline cursor-pointer whitespace-nowrap shrink-0"
                >
                  Back
                </button>
              )}
            </div>

            {subMenu === 'root' && (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                <button
                  type="button"
                  disabled={!isPlayerTurn}
                  onClick={onAttack}
                  className="rpg-btn-primary flex items-center justify-center gap-1.5 rounded-sm px-3 py-3 text-sm font-semibold cursor-pointer disabled:opacity-45 whitespace-nowrap"
                >
                  <Swords className="h-4 w-4" /> Attack
                </button>
                <button
                  type="button"
                  disabled={!isPlayerTurn}
                  onClick={() => setSubMenu('skills')}
                  className="rpg-btn flex items-center justify-center gap-1.5 rounded-sm px-3 py-3 text-sm font-semibold cursor-pointer disabled:opacity-45 whitespace-nowrap"
                >
                  <Flame className="h-4 w-4 text-[#f5b84c]" /> Skills ({activeSkills.length + equippedModular.length})
                </button>
                <button
                  type="button"
                  disabled={!isPlayerTurn}
                  onClick={() => setSubMenu('items')}
                  className="rpg-btn flex items-center justify-center gap-1.5 rounded-sm px-3 py-3 text-sm font-semibold cursor-pointer disabled:opacity-45 whitespace-nowrap"
                >
                  <Heart className="h-4 w-4 text-[#f07d8e]" /> Items
                </button>
                <button
                  type="button"
                  disabled={!isPlayerTurn}
                  onClick={onGuard}
                  className="rpg-btn flex items-center justify-center gap-1.5 rounded-sm px-3 py-3 text-sm font-semibold cursor-pointer disabled:opacity-45 whitespace-nowrap"
                >
                  <Shield className="h-4 w-4 text-[#82b9ff]" /> Guard
                </button>
                <button
                  type="button"
                  disabled={!isPlayerTurn || battle.isBossBattle}
                  onClick={onFlee}
                  className="rpg-btn flex items-center justify-center gap-1.5 rounded-sm px-3 py-3 text-sm font-semibold cursor-pointer disabled:opacity-35 whitespace-nowrap col-span-2 sm:col-span-1"
                >
                  <Wind className="h-4 w-4 text-[#a8c4cf]" /> Flee
                </button>
              </div>
            )}

            {subMenu === 'skills' && (
              <div className="grid max-h-36 grid-cols-1 gap-2 overflow-y-auto sm:grid-cols-2 lg:grid-cols-3">
                {activeSkills.length === 0 && equippedModular.length === 0 ? (
                  <div className="col-span-full py-2 text-xs text-[#b8aa90]">
                    No active skills unlocked yet. Craft custom abilities in the Lab (L) or spend Skill Points (K).
                  </div>
                ) : (
                  <>
                    {equippedModular.map((ab) => {
                      const eff = abilityState
                        ? computeEffectiveAbilityStats(ab, abilityState, characterAttrs)
                        : { manaCost: ab.manaCost, powerMult: ab.powerMult, cooldown: ab.cooldown, attrBonusMult: 1, battleElement: 'physical' as const };
                      const cdLeft = battle.abilityCooldowns?.[ab.id] || 0;
                      const affordable = hero.mp >= eff.manaCost && cdLeft === 0;
                      return (
                        <button
                          key={ab.id}
                          type="button"
                          disabled={!isPlayerTurn || !affordable || !onUseModularAbility}
                          onClick={() => {
                            onUseModularAbility?.(ab.id);
                            setSubMenu('root');
                          }}
                          className="rpg-btn flex items-center justify-between gap-2 rounded-sm px-3 py-2 text-left cursor-pointer disabled:opacity-40"
                          style={{ borderColor: cdLeft > 0 ? '#4d4745' : `${ab.color}88` }}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#f3ead8]">
                              <span
                                className="h-2 w-2 shrink-0 rounded-full"
                                style={{ backgroundColor: ab.color }}
                              />
                              <span className="truncate">{ab.name}</span>
                              <span className="text-[9px] text-[#c8a2ff]">
                                {EVOLUTION_LABELS[ab.evolutionTier][0]}
                              </span>
                            </div>
                            <div className="truncate text-[10px] text-[#b8ac95]">
                              {Math.round(eff.powerMult * 100)}% · {ab.aoe.toUpperCase()}
                              {cdLeft > 0 ? ` · CD ${cdLeft}t` : ''}
                            </div>
                          </div>
                          <span className="font-mono-num text-[11px] text-[#7cc2ff] shrink-0">
                            {eff.manaCost} MP
                          </span>
                        </button>
                      );
                    })}
                    {activeSkills.map((sk) => {
                      const affordable = hero.mp >= sk.mpCost;
                      const Icon =
                        sk.element === 'fire'
                          ? Flame
                          : sk.element === 'frost'
                          ? Snowflake
                          : sk.element === 'holy'
                          ? Shield
                          : Swords;
                      return (
                        <button
                          key={sk.id}
                          type="button"
                          disabled={!isPlayerTurn || !affordable}
                          onClick={() => {
                            onUseSkill(sk.id);
                            setSubMenu('root');
                          }}
                          className="rpg-btn flex items-center justify-between gap-2 rounded-sm px-3 py-2 text-left cursor-pointer disabled:opacity-40"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#f3ead8]">
                              <Icon className="h-3.5 w-3.5 shrink-0" style={{ color: sk.accent }} />
                              <span className="truncate">{sk.name}</span>
                            </div>
                            <div className="truncate text-[10px] text-[#b8ac95]">{sk.shortEffect}</div>
                          </div>
                          <span className="font-mono-num text-[11px] text-[#7cc2ff] shrink-0">
                            {sk.mpCost} MP
                          </span>
                        </button>
                      );
                    })}
                  </>
                )}
              </div>
            )}

            {subMenu === 'items' && (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {battleItems.length === 0 ? (
                  <div className="col-span-full py-2 text-xs text-[#b8aa90]">
                    No usable battle items left.
                  </div>
                ) : (
                  battleItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      disabled={!isPlayerTurn}
                      onClick={() => {
                        onUseItem(item.consumableKind);
                        setSubMenu('root');
                      }}
                      className="rpg-btn flex items-center justify-between gap-2 rounded-sm px-3 py-2 text-left cursor-pointer disabled:opacity-40"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <img
                          src={getSpriteDataUrl(item.iconKey, 2)}
                          alt={item.name}
                          className="h-6 w-6 pixelated shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="truncate text-xs font-semibold">{item.name}</div>
                          <div className="truncate text-[10px] text-[#b8ac95]">{item.desc}</div>
                        </div>
                      </div>
                      <span className="font-mono-num text-xs text-[#f0c464] shrink-0">x{item.qty}</span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Tiny defeat safety icon */}
      {battle.turn === 'defeat' && (
        <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center bg-black/55">
          <div className="flex items-center gap-2 text-2xl font-pixel text-[#ff6b78]">
            <Skull className="h-7 w-7" /> Fallen in Battle
          </div>
        </div>
      )}
    </div>
  );
};
