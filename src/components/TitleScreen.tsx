import React, { useEffect, useMemo, useState } from 'react';
import { Dices, Volume2, VolumeX } from 'lucide-react';
import { randomSeedString } from '../game/world/noise';

interface TitleScreenProps {
  hasSave: boolean;
  saveSummary?: string;
  saveLevel?: number;
  muted: boolean;
  onStartNew: (seedLabel: string) => void;
  onContinue: () => void;
  onToggleMute: () => void;
}

const TITLE_ART = '/src/assets/images/emberdeep_title_art_1798368104440.jpg';

export const TitleScreen: React.FC<TitleScreenProps> = ({
  hasSave,
  saveSummary,
  saveLevel,
  muted,
  onStartNew,
  onContinue,
  onToggleMute,
}) => {
  const [seedInput, setSeedInput] = useState<string>(() => randomSeedString());

  const embers = useMemo(
    () =>
      Array.from({ length: 18 }, (_, i) => ({
        id: i,
        left: `${6 + ((i * 37) % 88)}%`,
        bottom: `${8 + ((i * 19) % 55)}%`,
        size: i % 3 === 0 ? 4 : 3,
        dur: `${4.5 + (i % 5) * 0.9}s`,
        delay: `${(i * 0.45) % 4}s`,
      })),
    []
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (hasSave) onContinue();
        else onStartNew(seedInput);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [hasSave, onContinue, onStartNew, seedInput]);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#0a0d16]">
      {/* Generated 16-bit SNES pixel-art vista */}
      <img
        src={TITLE_ART}
        alt="Emberdeep anime pixel-art open world vista"
        referrerPolicy="no-referrer"
        className="absolute inset-0 h-full w-full object-cover pixelated scale-[1.01]"
      />

      {/* Measured contrast scrim over upper-left negative space for title lockup */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 68% 72% at 22% 28%, rgba(8, 10, 20, 0.8) 0%, rgba(8, 10, 20, 0.36) 55%, rgba(8, 10, 20, 0.08) 100%), linear-gradient(to top, rgba(8,10,18,0.8) 0%, transparent 26%)',
        }}
      />

      {/* Subtle floating ember motes */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {embers.map((e) => (
          <span
            key={e.id}
            className="absolute rounded-none"
            style={{
              left: e.left,
              bottom: e.bottom,
              width: e.size,
              height: e.size,
              backgroundColor: e.id % 4 === 0 ? '#7ee4ff' : '#ffb84d',
              boxShadow:
                e.id % 4 === 0
                  ? '0 0 8px rgba(126,228,255,0.65)'
                  : '0 0 8px rgba(255,168,52,0.7)',
              animation: `ember-rise ${e.dur} linear ${e.delay} infinite`,
            }}
          />
        ))}
      </div>

      {/* Sound toggle */}
      <button
        type="button"
        onClick={onToggleMute}
        aria-label={muted ? 'Unmute audio' : 'Mute audio'}
        className="rpg-btn absolute right-5 top-5 z-20 flex h-10 w-10 items-center justify-center rounded-sm cursor-pointer"
      >
        {muted ? <VolumeX className="h-4 w-4 text-[#c8bfad]" /> : <Volume2 className="h-4 w-4 text-[#f5c76b]" />}
      </button>

      {/* Main Title Lockup over calm negative space */}
      <div className="relative z-10 flex h-full w-full flex-col justify-between p-8 md:p-14 lg:p-16">
        <div className="max-w-xl pt-4 md:pt-8">
          <svg
            viewBox="0 0 540 124"
            className="h-auto w-full max-w-[460px] drop-shadow-[0_6px_18px_rgba(0,0,0,0.85)]"
            role="img"
            aria-label="Emberdeep"
          >
            <defs>
              <linearGradient id="goldTitle" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#fff3c4" />
                <stop offset="48%" stopColor="#f2b84b" />
                <stop offset="100%" stopColor="#b55d1c" />
              </linearGradient>
            </defs>
            <path d="M12 18 H220 L236 10 L252 18 H320" stroke="#e0a94f" strokeWidth="2.5" fill="none" opacity="0.85" />
            <polygon points="236,3 242,10 236,17 230,10" fill="#ffd978" />
            <text
              x="10"
              y="88"
              fontFamily="'Pixelify Sans', monospace"
              fontWeight="700"
              fontSize="74"
              letterSpacing="4"
              fill="#120b09"
              stroke="#120b09"
              strokeWidth="12"
              strokeLinejoin="round"
            >
              EMBERDEEP
            </text>
            <text
              x="10"
              y="88"
              fontFamily="'Pixelify Sans', monospace"
              fontWeight="700"
              fontSize="74"
              letterSpacing="4"
              fill="url(#goldTitle)"
            >
              EMBERDEEP
            </text>
            <path d="M12 108 H430" stroke="#e0a94f" strokeWidth="2" opacity="0.65" />
            <rect x="434" y="104" width="8" height="8" transform="rotate(45 438 108)" fill="#f5b84c" />
          </svg>

          <p className="mt-4 max-w-md text-base leading-relaxed text-[#e5dcc9]/92 drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
            Roam a seamless procedural anime pixel-art world across eight living biomes, discover villages and ruins, master all twelve skills, and defeat Malakor at the Obsidian Throne.
          </p>

          {/* World Seed selector */}
          <div className="mt-5 flex max-w-xs items-center gap-2">
            <label htmlFor="world-seed" className="text-xs font-medium text-[#d8ccb4] whitespace-nowrap">
              World Seed
            </label>
            <input
              id="world-seed"
              type="text"
              value={seedInput}
              onChange={(e) => setSeedInput(e.target.value.toUpperCase().slice(0, 16))}
              placeholder="EMBER-101"
              className="flex-1 min-w-0 rounded-sm border border-[#6e5d46] bg-[#10131e]/90 px-2.5 py-1.5 font-mono-num text-xs text-[#f5ecd9] focus:border-[#f0be5b] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setSeedInput(randomSeedString())}
              aria-label="Randomize world seed"
              className="rpg-btn flex h-8 w-8 items-center justify-center rounded-sm cursor-pointer shrink-0"
            >
              <Dices className="h-3.5 w-3.5 text-[#f0be5b]" />
            </button>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            {hasSave ? (
              <>
                <button
                  type="button"
                  onClick={onContinue}
                  className="rpg-btn-primary rounded-sm px-7 py-3 font-pixel text-xl tracking-wide cursor-pointer whitespace-nowrap"
                >
                  Continue World
                </button>
                <button
                  type="button"
                  onClick={() => onStartNew(seedInput)}
                  className="rpg-btn rounded-sm px-6 py-3 font-pixel text-lg tracking-wide cursor-pointer whitespace-nowrap"
                >
                  New World
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => onStartNew(seedInput)}
                className="rpg-btn-primary rounded-sm px-8 py-3.5 font-pixel text-xl tracking-wide cursor-pointer whitespace-nowrap"
              >
                Enter World
              </button>
            )}
          </div>

          {hasSave && saveSummary && (
            <p className="mt-3 text-xs tracking-wide text-[#d4c8af]/85 font-mono-num">
              Saved · Lv.{saveLevel ?? 1} · {saveSummary}
            </p>
          )}
        </div>

        {/* Single flat control hint line */}
        <p className="text-xs tracking-wide text-[#cfc4ad]/85 drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]">
          WASD / Arrows Move · Click Tile to Walk · E Interact · K Skills · I Gear · B Bestiary · Esc Pause
        </p>
      </div>
    </div>
  );
};
