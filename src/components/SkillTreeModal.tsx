import React, { useState } from 'react';
import { Check, Lock, Sparkles, X } from 'lucide-react';
import { SKILL_TREE, TOTAL_SKILLS } from '../game/data';
import { getSpriteDataUrl } from '../game/sprites';
import { SkillBranch, SkillNode } from '../game/types';

interface SkillTreeModalProps {
  unlockedSkills: string[];
  skillPoints: number;
  dust: number;
  onUnlockSkill: (id: string) => void;
  onForgeSkillPoint: () => void;
  onClose: () => void;
}

const BRANCH_META: Record<SkillBranch, { title: string; subtitle: string; color: string }> = {
  blade: { title: 'Blade', subtitle: 'Steel & Offense', color: '#ef7642' },
  arcana: { title: 'Arcana', subtitle: 'Fire & Frost Magic', color: '#5db8ff' },
  ward: { title: 'Ward', subtitle: 'Vitality & Counter', color: '#52d68d' },
};

export const SkillTreeModal: React.FC<SkillTreeModalProps> = ({
  unlockedSkills,
  skillPoints,
  dust,
  onUnlockSkill,
  onForgeSkillPoint,
  onClose,
}) => {
  const [selected, setSelected] = useState<SkillNode>(
    SKILL_TREE.find((s) => !unlockedSkills.includes(s.id) && (!s.requires || unlockedSkills.includes(s.requires))) ||
      SKILL_TREE[0]
  );

  const count = unlockedSkills.length;
  const pct = Math.round((count / TOTAL_SKILLS) * 100);
  const canUnlock = (node: SkillNode) =>
    !unlockedSkills.includes(node.id) &&
    skillPoints > 0 &&
    (!node.requires || unlockedSkills.includes(node.requires));

  const isAvailable = (node: SkillNode) =>
    !unlockedSkills.includes(node.id) && (!node.requires || unlockedSkills.includes(node.requires));

  const branches: SkillBranch[] = ['blade', 'arcana', 'ward'];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="rpg-panel flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-sm">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#4a3f32] px-5 py-3.5">
          <div className="flex items-center gap-4">
            <h2 className="font-pixel text-2xl text-[#f5c768]">Skill Tree</h2>
            <span className="text-xs text-[#d6cab2] font-mono-num">
              {count}/{TOTAL_SKILLS} Unlocked · {skillPoints} SP Available
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close skill tree"
            className="rpg-btn flex h-9 w-9 items-center justify-center rounded-sm cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mastery Progress Bar */}
        <div className="border-b border-[#3a332a] bg-[#0e111b] px-5 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex-1 min-w-[200px]">
            <div className="mb-1 flex justify-between text-[11px] text-[#c7baa2]">
              <span>
                {count >= TOTAL_SKILLS
                  ? 'Mastery Blessing Active (+15% all stats & +8% Crit)'
                  : 'Main Goal: Unlock all 12 skills for the Mastery Blessing'}
              </span>
              <span className="font-mono-num text-[#f5c45e]">{pct}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-sm border border-[#4a3e32] bg-[#171a26]">
              <div
                className="h-full transition-[width] duration-300"
                style={{
                  width: `${pct}%`,
                  background: count >= TOTAL_SKILLS
                    ? 'linear-gradient(90deg, #f5b84c, #fff1a6)'
                    : 'linear-gradient(90deg, #9d5e24, #f0be58)',
                }}
              />
            </div>
          </div>
          <button
            type="button"
            disabled={dust < 35}
            onClick={onForgeSkillPoint}
            className="rpg-btn flex items-center gap-1.5 rounded-sm px-3 py-1.5 text-xs cursor-pointer disabled:opacity-40 whitespace-nowrap"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#c891ff]" />
            Craft +1 SP (35 Dust · You: {dust})
          </button>
        </div>

        {/* Body */}
        <div className="grid flex-1 grid-cols-1 gap-4 overflow-y-auto p-5 md:grid-cols-[1fr_270px]">
          {/* 3-Column Branch Grid */}
          <div className="grid grid-cols-3 gap-4">
            {branches.map((branch) => {
              const meta = BRANCH_META[branch];
              const nodes = SKILL_TREE.filter((s) => s.branch === branch).sort((a, b) => a.tier - b.tier);
              return (
                <div key={branch} className="flex flex-col items-center">
                  <div className="mb-3 text-center">
                    <div className="font-pixel text-lg" style={{ color: meta.color }}>
                      {meta.title}
                    </div>
                    <div className="text-[11px] text-[#aba08d]">{meta.subtitle}</div>
                  </div>
                  <div className="flex w-full flex-col items-center">
                    {nodes.map((node, idx) => {
                      const unlocked = unlockedSkills.includes(node.id);
                      const avail = isAvailable(node);
                      const isSel = selected.id === node.id;
                      return (
                        <React.Fragment key={node.id}>
                          {idx > 0 && (
                            <div
                              className="h-5 w-0.5"
                              style={{
                                backgroundColor: unlocked
                                  ? meta.color
                                  : avail
                                  ? 'rgba(235, 198, 122, 0.5)'
                                  : 'rgba(110, 108, 122, 0.35)',
                              }}
                            />
                          )}
                          <button
                            type="button"
                            onClick={() => setSelected(node)}
                            className={`flex w-full items-center gap-2.5 rounded-sm border p-2.5 text-left transition-colors cursor-pointer ${
                              isSel ? 'ring-1 ring-[#f7cf74]' : ''
                            }`}
                            style={{
                              backgroundColor: unlocked
                                ? 'rgba(38, 44, 62, 0.95)'
                                : avail
                                ? 'rgba(26, 30, 44, 0.92)'
                                : 'rgba(15, 17, 26, 0.8)',
                              borderColor: unlocked
                                ? meta.color
                                : avail
                                ? 'rgba(230, 188, 102, 0.5)'
                                : 'rgba(90, 88, 104, 0.35)',
                              opacity: unlocked || avail ? 1 : 0.65,
                            }}
                          >
                            <div className="relative h-9 w-9 shrink-0 rounded-sm bg-[#0f121b] flex items-center justify-center border border-[#3a3640]">
                              <img
                                src={getSpriteDataUrl(node.iconKey, 2)}
                                alt={node.name}
                                className="h-6 w-6 pixelated"
                              />
                              <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#0f121b] border border-[#4a443c]">
                                {unlocked ? (
                                  <Check className="h-2.5 w-2.5 text-[#75eb9c]" />
                                ) : !avail ? (
                                  <Lock className="h-2.5 w-2.5 text-[#888494]" />
                                ) : (
                                  <span className="h-1.5 w-1.5 rounded-full bg-[#f5c45e]" />
                                )}
                              </span>
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="truncate text-xs font-semibold text-[#f3ead8]">
                                {node.name}
                              </div>
                              <div className="truncate text-[10px] text-[#b3a892]">
                                {node.type === 'passive' ? 'Passive' : `${node.mpCost} MP`}
                                {' · '}T{node.tier}
                              </div>
                            </div>
                          </button>
                        </React.Fragment>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Detail Inspector */}
          <div className="rpg-panel-subtle flex flex-col justify-between rounded-sm p-4">
            <div>
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-sm border border-[#574938] bg-[#0e111b]">
                  <img
                    src={getSpriteDataUrl(selected.iconKey, 3)}
                    alt={selected.name}
                    className="h-8 w-8 pixelated"
                  />
                </div>
                <div>
                  <div className="font-pixel text-xl text-[#f7ecd6]">{selected.name}</div>
                  <div className="text-[11px]" style={{ color: selected.accent }}>
                    {BRANCH_META[selected.branch].title} · Tier {selected.tier} ·{' '}
                    {selected.type === 'passive' ? 'Passive' : selected.type === 'hybrid' ? 'Active & Passive' : 'Active'}
                  </div>
                </div>
              </div>

              <div className="mt-4 text-xs font-semibold text-[#f2cf7e]">{selected.shortEffect}</div>
              <p className="mt-2 text-sm leading-relaxed text-[#d9ceb8]">{selected.description}</p>

              {selected.mpCost > 0 && (
                <div className="mt-3 text-xs text-[#82c6ff] font-mono-num">
                  Mana Cost: {selected.mpCost} MP
                </div>
              )}
              {selected.requires && !unlockedSkills.includes(selected.requires) && (
                <div className="mt-2 text-xs text-[#e09480]">
                  Requires: {SKILL_TREE.find((s) => s.id === selected.requires)?.name}
                </div>
              )}
            </div>

            <div className="mt-5">
              {unlockedSkills.includes(selected.id) ? (
                <div className="flex items-center justify-center gap-1.5 border border-[#52c980]/55 bg-[#1b3326] py-2.5 text-xs font-semibold text-[#8cf0b2] rounded-sm">
                  <Check className="h-4 w-4" /> Unlocked
                </div>
              ) : (
                <button
                  type="button"
                  disabled={!canUnlock(selected)}
                  onClick={() => onUnlockSkill(selected.id)}
                  className="rpg-btn-primary w-full rounded-sm py-2.5 font-pixel text-lg cursor-pointer disabled:opacity-40"
                >
                  {skillPoints <= 0
                    ? 'Need 1 Skill Point'
                    : selected.requires && !unlockedSkills.includes(selected.requires)
                    ? 'Locked (Prior Tier)'
                    : 'Unlock Skill (1 SP)'}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
