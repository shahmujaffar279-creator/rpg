import React, { useEffect, useRef } from 'react';
import { DungeonFloor } from '../game/types';

interface MinimapProps {
  floor: DungeonFloor;
  heroX: number;
  heroY: number;
}

export const Minimap: React.FC<MinimapProps> = ({ floor, heroX, heroY }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;

    const scale = 3.5;
    c.width = Math.ceil(floor.width * scale);
    c.height = Math.ceil(floor.height * scale);

    ctx.fillStyle = 'rgba(10, 13, 22, 0.92)';
    ctx.fillRect(0, 0, c.width, c.height);

    for (let y = 0; y < floor.height; y++) {
      for (let x = 0; x < floor.width; x++) {
        if (!floor.explored[y]?.[x]) continue;
        const t = floor.tiles[y][x];
        if (t === 'void') continue;
        if (t === 'wall') ctx.fillStyle = '#475066';
        else if (t === 'pillar') ctx.fillStyle = '#626d85';
        else if (t === 'stairs_down') ctx.fillStyle = '#f5be4a';
        else if (t === 'stairs_up') ctx.fillStyle = '#a4c7e8';
        else if (t === 'shrine') ctx.fillStyle = '#5ee6ff';
        else if (t === 'rug') ctx.fillStyle = '#8f303c';
        else ctx.fillStyle = floor.visible[y]?.[x] ? '#333b4f' : '#212736';
        ctx.fillRect(x * scale, y * scale, scale, scale);
      }
    }

    // Unopened chests & tome
    for (const p of floor.props) {
      if (!floor.explored[p.y]?.[p.x] || p.opened || p.broken) continue;
      if (p.type === 'tome') ctx.fillStyle = '#c880ff';
      else if (p.type === 'locked_chest' || p.type === 'chest' || p.type === 'mimic_chest')
        ctx.fillStyle = '#f0c451';
      else if (p.type === 'key_pickup') ctx.fillStyle = '#6ee7ff';
      else continue;
      ctx.fillRect(p.x * scale, p.y * scale, scale, scale);
    }

    // Living monsters
    for (const en of floor.enemies) {
      if (en.defeated || !floor.explored[en.y]?.[en.x]) continue;
      ctx.fillStyle = en.isBoss ? '#ff3b4f' : en.isElite ? '#ff9f43' : '#e05858';
      const sz = en.isBoss ? scale * 2 : scale;
      ctx.fillRect(en.x * scale - (en.isBoss ? scale * 0.5 : 0), en.y * scale - (en.isBoss ? scale * 0.5 : 0), sz, sz);
    }

    // Hero
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(heroX * scale - 0.5, heroY * scale - 0.5, scale + 1, scale + 1);
  }, [floor, heroX, heroY]);

  return (
    <div className="rpg-panel-subtle rounded-sm p-2">
      <div className="mb-1 flex items-center justify-between gap-3 text-[11px] font-medium text-[#d8ccb6]">
        <span className="truncate">{floor.name}</span>
        <span className="font-mono-num text-[#f0be5b] shrink-0">F{floor.index + 1}/4</span>
      </div>
      <canvas ref={ref} className="block max-w-[148px] max-h-[126px] border border-[#3e3730] pixelated" />
      <div className="mt-1.5 flex items-center justify-between text-[10px] text-[#afa38e]">
        <span><span className="text-[#f5be4a]">■</span> Stairs</span>
        <span><span className="text-[#5ee6ff]">■</span> Shrine</span>
        <span><span className="text-[#c880ff]">■</span> Tome</span>
        <span><span className="text-[#e05858]">■</span> Foe</span>
      </div>
    </div>
  );
};
