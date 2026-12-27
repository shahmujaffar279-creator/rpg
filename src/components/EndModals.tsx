import React from 'react';
import { Award, Check, RotateCcw, Skull, Volume2, VolumeX, X } from 'lucide-react';
import { ENEMY_DEFS, TOTAL_SKILLS } from '../game/data';
import { getSpriteDataUrl } from '../game/sprites';
import { EnemyId, GameRunStats } from '../game/types';

interface PauseModalProps {
  floorName: string;
  unlockedCount: number;
  bossDefeated: boolean;
  stats: GameRunStats;
  muted: boolean;
  onToggleMute: () => void;
  onOpenBestiary: () => void;
  onResume: () => void;
  onReturnTitle: () => void;
  onNewRun: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  floorName,
  unlockedCount,
  bossDefeated,
  stats,
  muted,
  onToggleMute,
  onOpenBestiary,
  onResume,
  onReturnTitle,
  onNewRun,
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="rpg-panel w-full max-w-md rounded-sm p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-pixel text-3xl text-[#f5c768]">Paused</h2>
          <button
            type="button"
            onClick={onResume}
            aria-label="Resume game"
            className="rpg-btn flex h-9 w-9 items-center justify-center rounded-sm cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="mt-1 text-xs text-[#bdb099]">{floorName}</p>

        {/* Main Quest Objectives */}
        <div className="mt-4 space-y-2 rounded-sm border border-[#3f382e] bg-[#10131e] p-3.5 text-xs">
          <div className="font-semibold text-[#e6dac3]">Main Objectives</div>
          <div className="flex items-center justify-between">
            <span className="text-[#c9bda6]">Unlock all skill tree nodes</span>
            <span className={`font-mono-num flex items-center gap-1 ${unlockedCount >= TOTAL_SKILLS ? 'text-[#7be69b]' : 'text-[#f0c464]'}`}>
              {unlockedCount >= TOTAL_SKILLS && <Check className="h-3.5 w-3.5" />}
              {unlockedCount}/{TOTAL_SKILLS}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[#c9bda6]">Defeat Malakor (Floor 4)</span>
            <span className={`font-mono-num flex items-center gap-1 ${bossDefeated ? 'text-[#7be69b]' : 'text-[#f09070]'}`}>
              {bossDefeated ? <><Check className="h-3.5 w-3.5" /> Defeated</> : 'Pending'}
            </span>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2 text-center text-[11px] font-mono-num text-[#d8ccb4]">
          <div className="rounded-sm border border-[#36312d] bg-[#121622] py-2">
            <div className="text-base text-[#f3ead8]">{stats.monstersSlain}</div>
            <div className="text-[10px] text-[#9e9380]">Slain</div>
          </div>
          <div className="rounded-sm border border-[#36312d] bg-[#121622] py-2">
            <div className="text-base text-[#f3ead8]">{stats.chestsOpened}</div>
            <div className="text-[10px] text-[#9e9380]">Chests</div>
          </div>
          <div className="rounded-sm border border-[#36312d] bg-[#121622] py-2">
            <div className="text-base text-[#f3ead8]">{stats.seenEnemies.length}/16</div>
            <div className="text-[10px] text-[#9e9380]">Bestiary</div>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-2">
          <button
            type="button"
            onClick={onResume}
            className="rpg-btn-primary w-full rounded-sm py-2.5 font-pixel text-lg cursor-pointer"
          >
            Resume
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onOpenBestiary}
              className="rpg-btn rounded-sm py-2 text-xs font-medium cursor-pointer"
            >
              Bestiary
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              className="rpg-btn flex items-center justify-center gap-1.5 rounded-sm py-2 text-xs font-medium cursor-pointer"
            >
              {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
              {muted ? 'Unmute' : 'Mute Audio'}
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onReturnTitle}
              className="rpg-btn rounded-sm py-2 text-xs font-medium cursor-pointer"
            >
              Title Screen
            </button>
            <button
              type="button"
              onClick={onNewRun}
              className="rpg-btn flex items-center justify-center gap-1 rounded-sm py-2 text-xs font-medium text-[#f2a08a] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Restart Run
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface BestiaryModalProps {
  seenEnemies: EnemyId[];
  onClose: () => void;
}

export const BestiaryModal: React.FC<BestiaryModalProps> = ({ seenEnemies, onClose }) => {
  const allDefs = Object.values(ENEMY_DEFS);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="rpg-panel flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-sm">
        <div className="flex items-center justify-between border-b border-[#4a3f32] px-5 py-3.5">
          <div>
            <h2 className="font-pixel text-2xl text-[#f5c768]">Bestiary</h2>
            <p className="text-xs text-[#b8aa90] font-mono-num">
              {seenEnemies.length} / {allDefs.length} Creatures Discovered
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close bestiary"
            className="rpg-btn flex h-9 w-9 items-center justify-center rounded-sm cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="grid grid-cols-1 gap-2.5 overflow-y-auto p-5 sm:grid-cols-2 lg:grid-cols-3">
          {allDefs.map((def) => {
            const seen = seenEnemies.includes(def.id);
            return (
              <div
                key={def.id}
                className={`flex items-center gap-3 rounded-sm border p-3 ${
                  seen
                    ? def.isBoss
                      ? 'border-[#e06a4a]/65 bg-[#291518]/85'
                      : 'border-[#3f3830] bg-[#141824]/90'
                    : 'border-[#2b272e] bg-[#0e1019]/75 opacity-60'
                }`}
              >
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-sm bg-[#0b0d14] border border-[#2f2b36]">
                  <img
                    src={getSpriteDataUrl(def.spriteKey, 3)}
                    alt={seen ? def.name : 'Undiscovered'}
                    className={`h-10 w-10 pixelated object-contain ${seen ? '' : 'brightness-0 opacity-60'}`}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className={`truncate text-xs font-semibold ${def.isBoss ? 'text-[#ffcf78]' : 'text-[#f2e8d5]'}`}>
                    {seen ? (def.title ? `${def.name}, ${def.title}` : def.name) : '???'}
                  </div>
                  {seen ? (
                    <>
                      <div className="text-[10px] font-mono-num text-[#c0b39c]">
                        HP {def.baseHp} · ATK {def.baseAtk} · DEF {def.baseDef}
                      </div>
                      <div className="mt-0.5 line-clamp-2 text-[10px] text-[#9e927f]">{def.lore}</div>
                    </>
                  ) : (
                    <div className="text-[10px] text-[#7c7580]">Encounter to record entry</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

interface GameOverModalProps {
  floorName: string;
  stats: GameRunStats;
  onRetryFloor: () => void;
  onNewRun: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  floorName,
  stats,
  onRetryFloor,
  onNewRun,
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
      <div className="rpg-panel w-full max-w-md rounded-sm p-7 text-center">
        <Skull className="mx-auto h-10 w-10 text-[#f05c6b]" />
        <h2 className="mt-2 font-pixel text-4xl text-[#f57a85]">You Fell</h2>
        <p className="mt-1 text-sm text-[#c8bba4]">Overwhelmed in {floorName}.</p>
        <div className="mt-4 flex justify-center gap-6 text-xs font-mono-num text-[#d8ccb4]">
          <span>Battles: {stats.battlesWon}</span>
          <span>Slain: {stats.monstersSlain}</span>
          <span>Chests: {stats.chestsOpened}</span>
        </div>
        <div className="mt-6 flex flex-col gap-2">
          <button
            type="button"
            onClick={onRetryFloor}
            className="rpg-btn-primary w-full rounded-sm py-3 font-pixel text-lg cursor-pointer"
          >
            Recover at Floor Start
          </button>
          <button
            type="button"
            onClick={onNewRun}
            className="rpg-btn w-full rounded-sm py-2.5 text-sm cursor-pointer"
          >
            New Run
          </button>
        </div>
      </div>
    </div>
  );
};

interface VictoryModalProps {
  unlockedCount: number;
  bossDefeated: boolean;
  stats: GameRunStats;
  onKeepExploring: () => void;
  onNewRun: () => void;
}

export const VictoryModal: React.FC<VictoryModalProps> = ({
  unlockedCount,
  bossDefeated,
  stats,
  onKeepExploring,
  onNewRun,
}) => {
  const fullVictory = bossDefeated && unlockedCount >= TOTAL_SKILLS;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
      <div className="rpg-panel w-full max-w-lg rounded-sm p-7 text-center">
        <Award className="mx-auto h-12 w-12 text-[#f5c758]" />
        <h2 className="mt-2 font-pixel text-4xl text-[#ffe08a]">
          {fullVictory ? 'Grand Mastery Victory!' : 'Malakor Defeated!'}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#dfd3bc]">
          {fullVictory
            ? 'You mastered every skill across Blade, Arcana, and Ward and shattered the Ashen Sovereign atop the Obsidian Throne.'
            : `The Ashen Sovereign has fallen, though ${TOTAL_SKILLS - unlockedCount} skill node${
                TOTAL_SKILLS - unlockedCount === 1 ? '' : 's'
              } remain locked. Continue exploring to achieve 100% Skill Mastery!`}
        </p>

        <div className="mt-5 grid grid-cols-2 gap-2 text-xs font-mono-num sm:grid-cols-4">
          <div className="rounded-sm border border-[#443b30] bg-[#121622] py-2.5">
            <div className="text-lg text-[#f5c758]">{unlockedCount}/{TOTAL_SKILLS}</div>
            <div className="text-[10px] text-[#a69b86]">Skills</div>
          </div>
          <div className="rounded-sm border border-[#443b30] bg-[#121622] py-2.5">
            <div className="text-lg text-[#f3ead8]">{stats.monstersSlain}</div>
            <div className="text-[10px] text-[#a69b86]">Slain</div>
          </div>
          <div className="rounded-sm border border-[#443b30] bg-[#121622] py-2.5">
            <div className="text-lg text-[#f3ead8]">{stats.chestsOpened}</div>
            <div className="text-[10px] text-[#a69b86]">Chests</div>
          </div>
          <div className="rounded-sm border border-[#443b30] bg-[#121622] py-2.5">
            <div className="text-lg text-[#f3ead8]">{stats.seenEnemies.length}/16</div>
            <div className="text-[10px] text-[#a69b86]">Bestiary</div>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-2 sm:flex-row">
          {!fullVictory && (
            <button
              type="button"
              onClick={onKeepExploring}
              className="rpg-btn-primary flex-1 rounded-sm py-3 font-pixel text-lg cursor-pointer"
            >
              Finish Skill Tree
            </button>
          )}
          <button
            type="button"
            onClick={onNewRun}
            className={`${fullVictory ? 'rpg-btn-primary' : 'rpg-btn'} flex-1 rounded-sm py-3 font-pixel text-lg cursor-pointer`}
          >
            Play Again
          </button>
        </div>
      </div>
    </div>
  );
};
