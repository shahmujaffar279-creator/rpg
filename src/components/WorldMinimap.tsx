import React, { useEffect, useRef } from 'react';
import { WORLD_BIOMES, sampleBiome } from '../game/world/biomes';
import { ChunkManager } from '../game/world/chunkManager';
import { DiscoveredPoi, WorldBiomeId } from '../game/world/types';

interface WorldMinimapProps {
  chunkManager: ChunkManager;
  worldVersion: number;
  heroX: number;
  heroY: number;
  currentBiome: WorldBiomeId;
  seedLabel: string;
  discoveredPois: DiscoveredPoi[];
}

const VIEW_RADIUS = 38; // 76x76 tiles shown around player on minimap
const PX_PER_TILE = 2;

export const WorldMinimap: React.FC<WorldMinimapProps> = ({
  chunkManager,
  worldVersion,
  heroX,
  heroY,
  currentBiome,
  seedLabel,
  discoveredPois,
}) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const bDef = WORLD_BIOMES[currentBiome];

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;

    const side = VIEW_RADIUS * 2;
    c.width = side * PX_PER_TILE;
    c.height = side * PX_PER_TILE;

    ctx.fillStyle = '#0d101b';
    ctx.fillRect(0, 0, c.width, c.height);

    // Draw terrain around hero (uses live chunk tile if loaded, else fast climate preview)
    for (let dy = -VIEW_RADIUS; dy < VIEW_RADIUS; dy++) {
      for (let dx = -VIEW_RADIUS; dx < VIEW_RADIUS; dx++) {
        const wx = heroX + dx;
        const wy = heroY + dy;
        const tile = chunkManager.getTile(wx, wy);
        const mx = (dx + VIEW_RADIUS) * PX_PER_TILE;
        const my = (dy + VIEW_RADIUS) * PX_PER_TILE;

        if (tile) {
          const tb = WORLD_BIOMES[tile.biome];
          if (tile.type === 'water' || tile.type === 'shallow_water') ctx.fillStyle = tb.waterDeep;
          else if (tile.type === 'lava') ctx.fillStyle = '#ff6a26';
          else if (tile.type === 'bridge') ctx.fillStyle = '#b87d48';
          else if (tile.type === 'path') ctx.fillStyle = tb.pathA;
          else if (tile.type === 'cliff') ctx.fillStyle = tb.cliffFace;
          else if (tile.type === 'stone_floor' || tile.type === 'ruin_floor') ctx.fillStyle = tb.stoneFloor;
          else ctx.fillStyle = tb.mapColor;
          ctx.fillRect(mx, my, PX_PER_TILE, PX_PER_TILE);
        } else {
          const sample = sampleBiome(chunkManager.seed, wx, wy);
          ctx.globalAlpha = 0.42;
          ctx.fillStyle = WORLD_BIOMES[sample.biome].mapColor;
          ctx.fillRect(mx, my, PX_PER_TILE, PX_PER_TILE);
          ctx.globalAlpha = 1;
        }
      }
    }

    // Loaded chunk POI & enemy markers
    for (const ch of chunkManager.getLoadedChunks()) {
      for (const poi of ch.pois) {
        const dx = poi.wx - heroX;
        const dy = poi.wy - heroY;
        if (Math.abs(dx) >= VIEW_RADIUS || Math.abs(dy) >= VIEW_RADIUS) continue;
        const mx = (dx + VIEW_RADIUS) * PX_PER_TILE;
        const my = (dy + VIEW_RADIUS) * PX_PER_TILE;
        ctx.fillStyle =
          poi.id === 'poi_malakor_citadel'
            ? '#ff384c'
            : poi.type === 'village'
            ? '#7cf0ff'
            : poi.type === 'ruins'
            ? '#c89bff'
            : '#f5c758';
        ctx.fillRect(mx - 2, my - 2, 5, 5);
      }
      for (const en of ch.enemies) {
        if (en.defeated) continue;
        const dx = en.wx - heroX;
        const dy = en.wy - heroY;
        if (Math.abs(dx) >= VIEW_RADIUS || Math.abs(dy) >= VIEW_RADIUS) continue;
        const mx = (dx + VIEW_RADIUS) * PX_PER_TILE;
        const my = (dy + VIEW_RADIUS) * PX_PER_TILE;
        ctx.fillStyle = en.isBoss ? '#ff2942' : '#ff6b6b';
        ctx.fillRect(mx - 1, my - 1, en.isBoss ? 5 : 3, en.isBoss ? 5 : 3);
      }
    }

    // Discovered POI pins even when chunks unloaded
    for (const poi of discoveredPois) {
      const dx = poi.wx - heroX;
      const dy = poi.wy - heroY;
      if (Math.abs(dx) >= VIEW_RADIUS || Math.abs(dy) >= VIEW_RADIUS) continue;
      const mx = (dx + VIEW_RADIUS) * PX_PER_TILE;
      const my = (dy + VIEW_RADIUS) * PX_PER_TILE;
      ctx.fillStyle = '#fff3b8';
      ctx.fillRect(mx - 1, my - 1, 3, 3);
    }

    // Player marker at center
    const cx = VIEW_RADIUS * PX_PER_TILE;
    const cy = VIEW_RADIUS * PX_PER_TILE;
    ctx.fillStyle = '#11101c';
    ctx.fillRect(cx - 3, cy - 3, 6, 6);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - 2, cy - 2, 4, 4);
  }, [chunkManager, worldVersion, heroX, heroY, discoveredPois]);

  return (
    <div className="rpg-panel-subtle rounded-sm p-2">
      <div className="mb-1 flex items-center justify-between gap-2 text-[11px] font-medium text-[#ede2cd]">
        <span className="truncate">{bDef.name}</span>
        <span className="font-mono-num text-[10px] text-[#f0c464] shrink-0">
          {heroX},{heroY}
        </span>
      </div>
      <canvas ref={ref} className="block h-[140px] w-[140px] border border-[#4a4138] pixelated" />
      <div className="mt-1 flex items-center justify-between text-[10px] text-[#b8aa90] font-mono-num">
        <span className="truncate">Seed: {seedLabel}</span>
        <span className="shrink-0">{discoveredPois.length} POIs</span>
      </div>
      <div className="mt-1 flex items-center justify-between text-[9px] text-[#a69b86]">
        <span><span className="text-[#7cf0ff]">■</span>Town</span>
        <span><span className="text-[#c89bff]">■</span>Ruin</span>
        <span><span className="text-[#f5c758]">■</span>POI</span>
        <span><span className="text-[#ff384c]">■</span>Boss</span>
      </div>
    </div>
  );
};
