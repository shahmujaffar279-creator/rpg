import React, { useEffect, useRef } from 'react';
import { ENEMY_DEFS } from '../game/data';
import { BIOME_THEMES, drawTile, getSpriteCanvas } from '../game/sprites';
import { DungeonFloor, MapProp } from '../game/types';

export interface WorldPopup {
  id: string;
  x: number;
  y: number;
  text: string;
  color: string;
  createdAt: number;
}

interface DungeonCanvasProps {
  floor: DungeonFloor;
  heroX: number;
  heroY: number;
  heroFacing: 'left' | 'right' | 'up' | 'down';
  isMoving: boolean;
  shakeTick: number;
  popups: WorldPopup[];
  interactPrompt: string | null;
  onTileClick: (tx: number, ty: number) => void;
}

const TILE_SIZE = 48;

interface DustMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  size: number;
}

export const DungeonCanvas: React.FC<DungeonCanvasProps> = ({
  floor,
  heroX,
  heroY,
  heroFacing,
  isMoving,
  shakeTick,
  popups,
  interactPrompt,
  onTileClick,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({
    floor,
    heroX,
    heroY,
    heroFacing,
    isMoving,
    popups,
    interactPrompt,
    camX: heroX * TILE_SIZE,
    camY: heroY * TILE_SIZE,
    heroVisualX: heroX * TILE_SIZE,
    heroVisualY: heroY * TILE_SIZE,
    shakeTime: 0,
    lastFloorIndex: floor.index,
  });
  const motesRef = useRef<DustMote[]>(
    Array.from({ length: 32 }, () => ({
      x: Math.random() * 1600,
      y: Math.random() * 900,
      vx: (Math.random() - 0.5) * 14,
      vy: -6 - Math.random() * 12,
      alpha: 0.15 + Math.random() * 0.45,
      size: Math.random() > 0.65 ? 3 : 2,
    }))
  );

  // Sync latest props into ref without recreating RAF loop
  useEffect(() => {
    const s = stateRef.current;
    if (s.lastFloorIndex !== floor.index) {
      s.heroVisualX = heroX * TILE_SIZE;
      s.heroVisualY = heroY * TILE_SIZE;
      s.camX = heroX * TILE_SIZE;
      s.camY = heroY * TILE_SIZE;
      s.lastFloorIndex = floor.index;
    }
    s.floor = floor;
    s.heroX = heroX;
    s.heroY = heroY;
    s.heroFacing = heroFacing;
    s.isMoving = isMoving;
    s.popups = popups;
    s.interactPrompt = interactPrompt;
  }, [floor, heroX, heroY, heroFacing, isMoving, popups, interactPrompt]);

  useEffect(() => {
    if (shakeTick > 0) {
      stateRef.current.shakeTime = 0.22;
    }
  }, [shakeTick]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = parent.clientWidth;
      const h = parent.clientHeight;
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = false;
    };

    resize();
    window.addEventListener('resize', resize);

    const drawProp = (prop: MapProp, px: number, py: number, timeSec: number) => {
      if (prop.broken) return;
      let sprKey = '';
      if (prop.type === 'chest' || prop.type === 'mimic_chest') {
        sprKey = prop.opened ? 'chest_open' : 'chest_closed';
      } else if (prop.type === 'locked_chest') {
        sprKey = prop.opened ? 'chest_open' : 'chest_locked';
      } else if (prop.type === 'crate') {
        sprKey = 'crate';
      } else if (prop.type === 'urn') {
        sprKey = 'urn';
      } else if (prop.type === 'brazier') {
        sprKey = Math.floor(timeSec * 5 + prop.x + prop.y) % 2 === 0 ? 'brazier_a' : 'brazier_b';
      } else if (prop.type === 'tome') {
        sprKey = 'tome';
      } else if (prop.type === 'key_pickup') {
        sprKey = 'key_pickup';
      } else if (prop.type === 'gold_pile') {
        sprKey = 'gold_pile';
      } else if (prop.type === 'potion_pickup') {
        sprKey = 'potion_hp';
      }
      if (!sprKey) return;

      // Grounded shadow
      ctx.fillStyle = 'rgba(0,0,0,0.38)';
      ctx.beginPath();
      ctx.ellipse(px + TILE_SIZE / 2, py + TILE_SIZE - 6, 13, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      const bob =
        prop.type === 'tome' || prop.type === 'key_pickup' || prop.type === 'potion_pickup'
          ? Math.sin(timeSec * 3.8 + prop.x) * 3.5
          : 0;

      if (prop.type === 'tome') {
        const pulse = 0.25 + Math.sin(timeSec * 3.2) * 0.14;
        const grad = ctx.createRadialGradient(
          px + TILE_SIZE / 2,
          py + TILE_SIZE / 2,
          2,
          px + TILE_SIZE / 2,
          py + TILE_SIZE / 2,
          TILE_SIZE * 0.95
        );
        grad.addColorStop(0, `rgba(186, 128, 255, ${pulse})`);
        grad.addColorStop(1, 'rgba(186, 128, 255, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(px - TILE_SIZE * 0.5, py - TILE_SIZE * 0.5, TILE_SIZE * 2, TILE_SIZE * 2);
      }

      const spr = getSpriteCanvas(sprKey, 3);
      ctx.drawImage(spr, Math.round(px), Math.round(py - 4 + bob), TILE_SIZE, TILE_SIZE);
    };

    const render = (now: number) => {
      const rawDt = (now - lastTs) / 1000;
      const dt = Math.min(rawDt, 0.05);
      lastTs = now;
      const timeSec = now / 1000;

      const s = stateRef.current;
      const fl = s.floor;
      const theme = BIOME_THEMES[fl.biome] || BIOME_THEMES.crypt;
      const vw = canvas.clientWidth;
      const vh = canvas.clientHeight;

      // Smooth visual interpolation for hero & camera
      const targetHX = s.heroX * TILE_SIZE;
      const targetHY = s.heroY * TILE_SIZE;
      const lerpFactor = Math.min(1, dt * 16);
      s.heroVisualX += (targetHX - s.heroVisualX) * lerpFactor;
      s.heroVisualY += (targetHY - s.heroVisualY) * lerpFactor;

      const camLerp = Math.min(1, dt * 9);
      s.camX += (s.heroVisualX - s.camX) * camLerp;
      s.camY += (s.heroVisualY - s.camY) * camLerp;

      let shakeX = 0;
      let shakeY = 0;
      if (s.shakeTime > 0) {
        s.shakeTime = Math.max(0, s.shakeTime - dt);
        const mag = (s.shakeTime / 0.22) * 7;
        shakeX = (Math.random() - 0.5) * mag * 2;
        shakeY = (Math.random() - 0.5) * mag * 2;
      }

      const originX = Math.round(vw / 2 - s.camX - TILE_SIZE / 2 + shakeX);
      const originY = Math.round(vh / 2 - s.camY - TILE_SIZE / 2 + shakeY);

      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = theme.bg;
      ctx.fillRect(0, 0, vw, vh);

      const minTx = Math.max(0, Math.floor(-originX / TILE_SIZE) - 1);
      const maxTx = Math.min(fl.width - 1, Math.ceil((vw - originX) / TILE_SIZE) + 1);
      const minTy = Math.max(0, Math.floor(-originY / TILE_SIZE) - 1);
      const maxTy = Math.min(fl.height - 1, Math.ceil((vh - originY) / TILE_SIZE) + 1);

      // 1. Draw floor & wall tiles
      for (let ty = minTy; ty <= maxTy; ty++) {
        for (let tx = minTx; tx <= maxTx; tx++) {
          if (!fl.explored[ty]?.[tx]) continue;
          const t = fl.tiles[ty][tx];
          drawTile(ctx, t, tx, ty, originX + tx * TILE_SIZE, originY + ty * TILE_SIZE, TILE_SIZE, fl.biome, timeSec);
        }
      }

      // 2. Draw props
      for (const prop of fl.props) {
        if (!fl.explored[prop.y]?.[prop.x]) continue;
        if (prop.x < minTx - 1 || prop.x > maxTx + 1 || prop.y < minTy - 1 || prop.y > maxTy + 1) continue;
        drawProp(prop, originX + prop.x * TILE_SIZE, originY + prop.y * TILE_SIZE, timeSec);
      }

      // 3. Draw enemies
      for (const en of fl.enemies) {
        if (en.defeated) continue;
        if (!fl.visible[en.y]?.[en.x]) continue;
        const ex = originX + en.x * TILE_SIZE;
        const ey = originY + en.y * TILE_SIZE;
        const bob = Math.sin(timeSec * (en.isBoss ? 2.8 : 4.2) + en.x * 1.7 + en.y) * (en.isBoss ? 3.5 : 2);
        const def = ENEMY_DEFS[en.leaderId];

        // Shadow & aura
        if (en.isBoss) {
          const glow = 0.34 + Math.sin(timeSec * 3.5) * 0.14;
          const grad = ctx.createRadialGradient(
            ex + TILE_SIZE / 2,
            ey + TILE_SIZE / 2,
            8,
            ex + TILE_SIZE / 2,
            ey + TILE_SIZE / 2,
            TILE_SIZE * 1.7
          );
          grad.addColorStop(0, `rgba(255, 92, 42, ${glow})`);
          grad.addColorStop(1, 'rgba(255, 92, 42, 0)');
          ctx.fillStyle = grad;
          ctx.fillRect(ex - TILE_SIZE, ey - TILE_SIZE, TILE_SIZE * 3, TILE_SIZE * 3);
        } else if (en.isElite) {
          ctx.fillStyle = 'rgba(245, 190, 72, 0.22)';
          ctx.beginPath();
          ctx.ellipse(ex + TILE_SIZE / 2, ey + TILE_SIZE - 5, 19, 8, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.fillStyle = 'rgba(0,0,0,0.42)';
        ctx.beginPath();
        ctx.ellipse(
          ex + TILE_SIZE / 2,
          ey + TILE_SIZE - 5,
          en.isBoss ? 28 : 15,
          en.isBoss ? 10 : 6,
          0,
          0,
          Math.PI * 2
        );
        ctx.fill();

        const spr = getSpriteCanvas(def.spriteKey, en.isBoss ? 3 : 3);
        if (en.isBoss) {
          const drawSize = TILE_SIZE * 1.95;
          ctx.drawImage(
            spr,
            Math.round(ex + TILE_SIZE / 2 - drawSize / 2),
            Math.round(ey + TILE_SIZE - drawSize + 4 + bob),
            Math.round(drawSize),
            Math.round(drawSize)
          );
        } else {
          ctx.drawImage(spr, Math.round(ex), Math.round(ey - 6 + bob), TILE_SIZE, TILE_SIZE);
        }

        // Pack count dot if multiple enemies
        if (en.pack.length > 1) {
          ctx.fillStyle = 'rgba(18, 16, 24, 0.88)';
          ctx.fillRect(ex + TILE_SIZE - 15, ey - 8, 16, 13);
          ctx.fillStyle = en.isElite ? '#ffd466' : '#ff9070';
          ctx.font = 'bold 10px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(`x${en.pack.length}`, ex + TILE_SIZE - 7, ey + 2);
        }
      }

      // 4. Draw hero
      const hx = originX + s.heroVisualX;
      const hy = originY + s.heroVisualY;
      const stepBob = Math.floor(timeSec * 6) % 2 === 0 ? 0 : -2;
      const heroSprKey =
        s.isMoving || Math.abs(s.heroVisualX - targetHX) > 3 || Math.abs(s.heroVisualY - targetHY) > 3
          ? Math.floor(timeSec * 10) % 2 === 0
            ? 'hero_walk'
            : 'hero_idle'
          : 'hero_idle';
      const heroSpr = getSpriteCanvas(heroSprKey, 3);

      // Warm hero lantern glow
      const heroGlow = ctx.createRadialGradient(
        hx + TILE_SIZE / 2,
        hy + TILE_SIZE / 2,
        8,
        hx + TILE_SIZE / 2,
        hy + TILE_SIZE / 2,
        TILE_SIZE * 3.8
      );
      heroGlow.addColorStop(0, 'rgba(255, 206, 125, 0.2)');
      heroGlow.addColorStop(1, 'rgba(255, 206, 125, 0)');
      ctx.fillStyle = heroGlow;
      ctx.fillRect(hx - TILE_SIZE * 3.5, hy - TILE_SIZE * 3.5, TILE_SIZE * 8, TILE_SIZE * 8);

      // Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath();
      ctx.ellipse(hx + TILE_SIZE / 2, hy + TILE_SIZE - 4, 14, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      if (s.heroFacing === 'left') {
        ctx.translate(Math.round(hx + TILE_SIZE), Math.round(hy - 6 + stepBob));
        ctx.scale(-1, 1);
        ctx.drawImage(heroSpr, 0, 0, TILE_SIZE, TILE_SIZE);
      } else {
        ctx.drawImage(heroSpr, Math.round(hx), Math.round(hy - 6 + stepBob), TILE_SIZE, TILE_SIZE);
      }
      ctx.restore();

      // 5. Brazier flickering light overlays
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const prop of fl.props) {
        if (prop.type !== 'brazier' || !fl.visible[prop.y]?.[prop.x]) continue;
        const bx = originX + prop.x * TILE_SIZE + TILE_SIZE / 2;
        const by = originY + prop.y * TILE_SIZE + TILE_SIZE * 0.35;
        const r = TILE_SIZE * (2.6 + Math.sin(timeSec * 8 + prop.x * 2) * 0.22);
        const g = ctx.createRadialGradient(bx, by, 4, bx, by, r);
        g.addColorStop(0, theme.torchColor);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(bx - r, by - r, r * 2, r * 2);
      }
      ctx.restore();

      // 6. Soft explored fog shading for non-visible remembered tiles
      for (let ty = minTy; ty <= maxTy; ty++) {
        for (let tx = minTx; tx <= maxTx; tx++) {
          if (fl.explored[ty]?.[tx] && !fl.visible[ty]?.[tx]) {
            ctx.fillStyle = theme.fog;
            ctx.fillRect(originX + tx * TILE_SIZE, originY + ty * TILE_SIZE, TILE_SIZE, TILE_SIZE);
          }
        }
      }

      // 7. Ambient floating dust/ember/frost motes
      for (const m of motesRef.current) {
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        if (m.y < -10) {
          m.y = vh + 10;
          m.x = Math.random() * vw;
        }
        if (m.x < -10) m.x = vw + 10;
        if (m.x > vw + 10) m.x = -10;
        ctx.globalAlpha = m.alpha * 0.5;
        ctx.fillStyle = theme.particleColor;
        ctx.fillRect(Math.round(m.x), Math.round(m.y), m.size, m.size);
      }
      ctx.globalAlpha = 1;

      // 8. Interact prompt right above hero when standing next to/on something
      if (s.interactPrompt) {
        const label = s.interactPrompt;
        ctx.font = '600 12px "DM Sans", sans-serif';
        const tw = ctx.measureText(label).width;
        const bw = tw + 18;
        const bx = Math.round(hx + TILE_SIZE / 2 - bw / 2);
        const by = Math.round(hy - 30);
        ctx.fillStyle = 'rgba(13, 16, 26, 0.92)';
        ctx.fillRect(bx, by, bw, 22);
        ctx.strokeStyle = 'rgba(235, 184, 88, 0.75)';
        ctx.lineWidth = 1;
        ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, 21);
        ctx.fillStyle = '#fff0c7';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, hx + TILE_SIZE / 2, by + 11.5);
      }

      // 9. World floating popups (+Gold, +Key, +1 SP)
      ctx.textAlign = 'center';
      ctx.font = 'bold 13px "JetBrains Mono", monospace';
      for (const p of s.popups) {
        const age = (now - p.createdAt) / 1000;
        if (age > 1.3) continue;
        const alpha = Math.max(0, 1 - age / 1.3);
        const wx = originX + p.x * TILE_SIZE + TILE_SIZE / 2;
        const wy = originY + p.y * TILE_SIZE - age * 36;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = '#0d0b10';
        ctx.fillText(p.text, wx + 1, wy + 1);
        ctx.fillStyle = p.color;
        ctx.fillText(p.text, wx, wy);
      }
      ctx.globalAlpha = 1;

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const s = stateRef.current;
    const originX = Math.round(rect.width / 2 - s.camX - TILE_SIZE / 2);
    const originY = Math.round(rect.height / 2 - s.camY - TILE_SIZE / 2);
    const tx = Math.floor((mx - originX) / TILE_SIZE);
    const ty = Math.floor((my - originY) / TILE_SIZE);
    onTileClick(tx, ty);
  };

  return (
    <canvas
      ref={canvasRef}
      onClick={handleClick}
      className="block h-full w-full cursor-pointer"
      aria-label="Dungeon exploration canvas"
    />
  );
};
