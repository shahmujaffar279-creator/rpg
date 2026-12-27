import React, { useEffect, useRef } from 'react';
import { RealTimeCombatEngine } from '../game/combat/engine';
import { getSpriteCanvas } from '../game/sprites';
import { WORLD_BIOMES } from '../game/world/biomes';
import { ChunkManager } from '../game/world/chunkManager';
import { WorldBiomeId, WorldObject } from '../game/world/types';
import { drawWorldObject, drawWorldTile, WORLD_TILE_SIZE } from '../game/world/worldRenderer';

export interface OpenWorldPopup {
  id: string;
  wx: number;
  wy: number;
  text: string;
  color: string;
  createdAt: number;
}

interface OpenWorldCanvasProps {
  chunkManager: ChunkManager;
  combatEngine: RealTimeCombatEngine;
  worldVersion: number;
  currentBiome: WorldBiomeId;
  shakeTick: number;
  shakeIntensity?: number;
  paused: boolean;
  popups: OpenWorldPopup[];
  interactPrompt: string | null;
  onTileInteractClick?: (wx: number, wy: number) => void;
}

interface WeatherMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
}

export const OpenWorldCanvas: React.FC<OpenWorldCanvasProps> = ({
  chunkManager,
  combatEngine,
  worldVersion,
  currentBiome,
  shakeTick,
  shakeIntensity = 0.22,
  paused,
  popups,
  interactPrompt,
  onTileInteractClick,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const inputRef = useRef({
    keys: new Set<string>(),
    mouseScreenX: 640,
    mouseScreenY: 360,
    primaryHeld: false,
    secondaryHeld: false,
  });

  const stateRef = useRef({
    chunkManager,
    combatEngine,
    worldVersion,
    currentBiome,
    paused,
    popups,
    interactPrompt,
    camX: combatEngine.player.x * WORLD_TILE_SIZE,
    camY: combatEngine.player.y * WORLD_TILE_SIZE,
    shakeTime: 0,
    shakeMag: 6,
  });

  const motesRef = useRef<WeatherMote[]>(
    Array.from({ length: 42 }, () => ({
      x: Math.random() * 1600,
      y: Math.random() * 900,
      vx: (Math.random() - 0.5) * 26,
      vy: 14 + Math.random() * 24,
      size: Math.random() > 0.6 ? 4 : 3,
      alpha: 0.28 + Math.random() * 0.5,
    }))
  );

  useEffect(() => {
    const s = stateRef.current;
    const dist = Math.hypot(
      combatEngine.player.x * WORLD_TILE_SIZE - s.camX,
      combatEngine.player.y * WORLD_TILE_SIZE - s.camY
    );
    if (dist > WORLD_TILE_SIZE * 10) {
      s.camX = combatEngine.player.x * WORLD_TILE_SIZE;
      s.camY = combatEngine.player.y * WORLD_TILE_SIZE;
    }
    s.chunkManager = chunkManager;
    s.combatEngine = combatEngine;
    s.worldVersion = worldVersion;
    s.currentBiome = currentBiome;
    s.paused = paused;
    s.popups = popups;
    s.interactPrompt = interactPrompt;
    combatEngine.paused = paused;
    if (paused) {
      inputRef.current.keys.clear();
      inputRef.current.primaryHeld = false;
      inputRef.current.secondaryHeld = false;
    }
  }, [chunkManager, combatEngine, worldVersion, currentBiome, paused, popups, interactPrompt]);

  useEffect(() => {
    if (shakeTick > 0) {
      stateRef.current.shakeTime = Math.max(stateRef.current.shakeTime, 0.2);
      stateRef.current.shakeMag = Math.max(stateRef.current.shakeMag, 4 + shakeIntensity * 14);
    }
  }, [shakeTick, shakeIntensity]);

  // Real-time movement & action key listeners (cleaned up cleanly on unmount)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      const key = e.key.toLowerCase();
      if (stateRef.current.paused) return;
      inputRef.current.keys.add(key);

      if (key === ' ') {
        e.preventDefault();
        const k = inputRef.current.keys;
        const mx = (k.has('d') || k.has('arrowright') ? 1 : 0) - (k.has('a') || k.has('arrowleft') ? 1 : 0);
        const my = (k.has('s') || k.has('arrowdown') ? 1 : 0) - (k.has('w') || k.has('arrowup') ? 1 : 0);
        stateRef.current.combatEngine.triggerDodge(mx, my);
      } else if (key === 'r') {
        stateRef.current.combatEngine.triggerWeaponSpecial();
      } else if (['1', '2', '3', '4', '5', '6'].includes(key)) {
        stateRef.current.combatEngine.triggerModularAbilitySlot(Number(key) - 1);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      inputRef.current.keys.delete(e.key.toLowerCase());
    };
    const onBlur = () => {
      inputRef.current.keys.clear();
      inputRef.current.primaryHeld = false;
      inputRef.current.secondaryHeld = false;
    };
    const onMouseUpWindow = () => {
      inputRef.current.primaryHeld = false;
      inputRef.current.secondaryHeld = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    window.addEventListener('mouseup', onMouseUpWindow);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('mouseup', onMouseUpWindow);
    };
  }, []);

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

    const render = (now: number) => {
      const rawDt = (now - lastTs) / 1000;
      const dt = Math.min(rawDt, 0.05);
      lastTs = now;
      const timeSec = now / 1000;

      const s = stateRef.current;
      const cm = s.chunkManager;
      const ce = s.combatEngine;
      const biomeDef = WORLD_BIOMES[s.currentBiome] || WORLD_BIOMES.green_forest;
      const vw = canvas.clientWidth;
      const vh = canvas.clientHeight;

      // Update real-time combat simulation (delta-time) when not paused
      if (!s.paused) {
        const k = inputRef.current.keys;
        const moveX = (k.has('d') || k.has('arrowright') ? 1 : 0) - (k.has('a') || k.has('arrowleft') ? 1 : 0);
        const moveY = (k.has('s') || k.has('arrowdown') ? 1 : 0) - (k.has('w') || k.has('arrowup') ? 1 : 0);
        const originPreviewX = vw / 2 - s.camX - WORLD_TILE_SIZE / 2;
        const originPreviewY = vh / 2 - s.camY - WORLD_TILE_SIZE / 2;
        const aimX = (inputRef.current.mouseScreenX - originPreviewX) / WORLD_TILE_SIZE - 0.5;
        const aimY = (inputRef.current.mouseScreenY - originPreviewY) / WORLD_TILE_SIZE - 0.5;

        ce.update(
          dt,
          {
            moveX,
            moveY,
            sprint: k.has('shift'),
            block: k.has('q'),
            aimX,
            aimY,
            primaryHeld: inputRef.current.primaryHeld,
            secondaryHeld: inputRef.current.secondaryHeld,
          },
          now
        );
      }

      const heroWorldPxX = ce.player.x * WORLD_TILE_SIZE;
      const heroWorldPxY = ce.player.y * WORLD_TILE_SIZE;
      const cLerp = Math.min(1, dt * 8.5);
      s.camX += (heroWorldPxX - s.camX) * cLerp;
      s.camY += (heroWorldPxY - s.camY) * cLerp;

      let shakeX = 0;
      let shakeY = 0;
      if (s.shakeTime > 0) {
        s.shakeTime = Math.max(0, s.shakeTime - dt);
        const mag = (s.shakeTime / 0.2) * s.shakeMag;
        shakeX = (Math.random() - 0.5) * mag * 2;
        shakeY = (Math.random() - 0.5) * mag * 2;
      }

      const originX = Math.round(vw / 2 - s.camX - WORLD_TILE_SIZE / 2 + shakeX);
      const originY = Math.round(vh / 2 - s.camY - WORLD_TILE_SIZE / 2 + shakeY);

      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = '#181c29';
      ctx.fillRect(0, 0, vw, vh);

      const minWx = Math.floor(-originX / WORLD_TILE_SIZE) - 2;
      const maxWx = Math.ceil((vw - originX) / WORLD_TILE_SIZE) + 2;
      const minWy = Math.floor(-originY / WORLD_TILE_SIZE) - 2;
      const maxWy = Math.ceil((vh - originY) / WORLD_TILE_SIZE) + 2;

      // Pass 1: Terrain tiles
      for (let wy = minWy; wy <= maxWy; wy++) {
        for (let wx = minWx; wx <= maxWx; wx++) {
          const tile = cm.getTile(wx, wy);
          if (!tile) continue;
          drawWorldTile(
            ctx,
            tile,
            wx,
            wy,
            originX + wx * WORLD_TILE_SIZE,
            originY + wy * WORLD_TILE_SIZE,
            WORLD_TILE_SIZE,
            timeSec
          );
        }
      }

      // Pass 1.5: Ground hazard zones & enemy attack telegraphs
      for (const z of ce.zones) {
        const zx = originX + (z.x + 0.5) * WORLD_TILE_SIZE;
        const zy = originY + (z.y + 0.5) * WORLD_TILE_SIZE;
        const rad = z.radius * WORLD_TILE_SIZE;
        const pulse = 0.2 + Math.sin(timeSec * 8) * 0.08;
        ctx.save();
        ctx.fillStyle = z.color;
        ctx.globalAlpha = pulse;
        ctx.beginPath();
        ctx.arc(zx, zy, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.72;
        ctx.strokeStyle = z.color;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      }

      for (const tg of ce.telegraphs) {
        const p = Math.min(1, tg.elapsed / Math.max(0.05, tg.duration));
        ctx.save();
        if (tg.kind === 'line') {
          const sx = originX + (tg.x + 0.5) * WORLD_TILE_SIZE;
          const sy = originY + (tg.y + 0.5) * WORLD_TILE_SIZE;
          const ex = originX + (tg.tx + 0.5) * WORLD_TILE_SIZE;
          const ey = originY + (tg.ty + 0.5) * WORLD_TILE_SIZE;
          ctx.strokeStyle = tg.color;
          ctx.globalAlpha = 0.3 + p * 0.6;
          ctx.lineWidth = 2 + p * 2;
          ctx.setLineDash([6, 4]);
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(ex, ey);
          ctx.stroke();
        } else {
          const cx = originX + (tg.x + 0.5) * WORLD_TILE_SIZE;
          const cy = originY + (tg.y + 0.5) * WORLD_TILE_SIZE;
          const rad = tg.radius * WORLD_TILE_SIZE;
          ctx.strokeStyle = tg.color;
          ctx.globalAlpha = 0.85;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(cx, cy, rad, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = tg.color;
          ctx.globalAlpha = 0.14 + p * 0.24;
          ctx.beginPath();
          ctx.arc(cx, cy, rad * p, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Pass 1.8: Dodge / Dash afterimages
      const heroSpr = getSpriteCanvas(ce.player.moving && Math.floor(timeSec * 10) % 2 === 0 ? 'hero_walk' : 'hero_idle', 3);
      for (const ai of ce.afterimages) {
        const a = Math.max(0, 1 - ai.life / ai.maxLife) * 0.45;
        const ax = originX + ai.x * WORLD_TILE_SIZE;
        const ay = originY + ai.y * WORLD_TILE_SIZE;
        ctx.save();
        ctx.globalAlpha = a;
        if (ai.facingLeft) {
          ctx.translate(Math.round(ax + WORLD_TILE_SIZE), Math.round(ay - 5));
          ctx.scale(-1, 1);
          ctx.drawImage(heroSpr, 0, 0, WORLD_TILE_SIZE, WORLD_TILE_SIZE);
        } else {
          ctx.drawImage(heroSpr, Math.round(ax), Math.round(ay - 5), WORLD_TILE_SIZE, WORLD_TILE_SIZE);
        }
        ctx.restore();
      }

      // Collect Y-sorted drawables (objects, live enemies, hero)
      type DrawItem =
        | { sortY: number; kind: 'obj'; obj: WorldObject; biome: WorldBiomeId }
        | { sortY: number; kind: 'enemy'; uid: string }
        | { sortY: number; kind: 'hero' };

      const drawList: DrawItem[] = [];
      const loadedChunks = cm.getLoadedChunks();
      for (const ch of loadedChunks) {
        for (const obj of ch.objects) {
          if (obj.removed) continue;
          if (obj.wx < minWx - 1 || obj.wx > maxWx + 1 || obj.wy < minWy - 1 || obj.wy > maxWy + 2) continue;
          const b = cm.getTile(obj.wx, obj.wy)?.biome || ch.dominantBiome;
          const isFlat = obj.type === 'flower' || obj.type === 'gold_pile';
          drawList.push({ sortY: isFlat ? obj.wy - 0.8 : obj.wy + 0.05, kind: 'obj', obj, biome: b });
        }
      }
      for (const [uid, en] of ce.enemies.entries()) {
        if (en.x < minWx - 2 || en.x > maxWx + 2 || en.y < minWy - 2 || en.y > maxWy + 2) continue;
        drawList.push({ sortY: en.y + 0.1, kind: 'enemy', uid });
      }
      drawList.push({ sortY: ce.player.y + 0.12, kind: 'hero' });
      drawList.sort((a, b) => a.sortY - b.sortY);

      // Pass 2: Y-sorted entities
      for (const item of drawList) {
        if (item.kind === 'obj') {
          drawWorldObject(
            ctx,
            item.obj,
            originX + item.obj.wx * WORLD_TILE_SIZE,
            originY + item.obj.wy * WORLD_TILE_SIZE,
            WORLD_TILE_SIZE,
            item.biome,
            timeSec
          );
        } else if (item.kind === 'enemy') {
          const en = ce.enemies.get(item.uid);
          if (!en) continue;
          const ex = originX + en.x * WORLD_TILE_SIZE;
          const ey = originY + en.y * WORLD_TILE_SIZE;
          const bob = en.dying ? 0 : Math.sin(timeSec * (en.isBoss ? 2.8 : 4.6) + en.originX) * (en.isBoss ? 3.5 : 2);
          const deathAlpha = en.dying ? Math.max(0, 1 - en.deathTimer / 0.45) : 1;

          ctx.save();
          ctx.globalAlpha = deathAlpha;

          if (en.isBoss) {
            const g = ctx.createRadialGradient(
              ex + WORLD_TILE_SIZE / 2,
              ey + WORLD_TILE_SIZE / 2,
              8,
              ex + WORLD_TILE_SIZE / 2,
              ey + WORLD_TILE_SIZE / 2,
              WORLD_TILE_SIZE * 2.1
            );
            g.addColorStop(0, en.enraged ? 'rgba(255, 36, 70, 0.55)' : 'rgba(255, 82, 42, 0.4)');
            g.addColorStop(1, 'rgba(255, 82, 42, 0)');
            ctx.fillStyle = g;
            ctx.fillRect(ex - WORLD_TILE_SIZE * 1.6, ey - WORLD_TILE_SIZE * 1.6, WORLD_TILE_SIZE * 4.2, WORLD_TILE_SIZE * 4.2);
          }

          ctx.fillStyle = 'rgba(20,16,32,0.42)';
          ctx.beginPath();
          ctx.ellipse(
            ex + WORLD_TILE_SIZE / 2,
            ey + WORLD_TILE_SIZE - 4,
            en.isBoss ? 28 : 14,
            en.isBoss ? 10 : 5,
            0,
            0,
            Math.PI * 2
          );
          ctx.fill();

          const spr = getSpriteCanvas(en.spriteKey, 3);
          const drawScale = en.dying ? 1 + en.deathTimer * 0.6 : 1;
          const dw = (en.isBoss ? WORLD_TILE_SIZE * 2 : WORLD_TILE_SIZE) * drawScale;
          const dh = dw;
          ctx.save();
          if (en.hitFlash > 0) ctx.filter = 'brightness(2.4) contrast(1.2)';
          if (en.facingLeft) {
            ctx.translate(Math.round(ex + WORLD_TILE_SIZE / 2 + dw / 2), Math.round(ey + WORLD_TILE_SIZE - dh + 4 + bob));
            ctx.scale(-1, 1);
            ctx.drawImage(spr, 0, 0, dw, dh);
          } else {
            ctx.drawImage(
              spr,
              Math.round(ex + WORLD_TILE_SIZE / 2 - dw / 2),
              Math.round(ey + WORLD_TILE_SIZE - dh + 4 + bob),
              dw,
              dh
            );
          }
          ctx.restore();

          // Crisp enemy health bar (shown when damaged or elite/boss)
          if (!en.dying && (en.hp < en.maxHp || en.isElite) && !en.isBoss) {
            const bw = en.isElite ? 44 : 34;
            const bx = Math.round(ex + WORLD_TILE_SIZE / 2 - bw / 2);
            const by = Math.round(ey - 10);
            ctx.fillStyle = 'rgba(14, 12, 22, 0.85)';
            ctx.fillRect(bx - 1, by - 1, bw + 2, 6);
            ctx.fillStyle = en.isElite ? '#ffbe4a' : '#ef5564';
            ctx.fillRect(bx, by, Math.round(bw * (en.hp / Math.max(1, en.maxHp))), 4);
          }
          ctx.restore();
        } else {
          const p = ce.player;
          const hx = originX + heroWorldPxX;
          const hy = originY + heroWorldPxY;
          const stepBob = p.moving ? (Math.floor(timeSec * 12) % 2 === 0 ? 0 : -2.5) : Math.sin(timeSec * 3.5) * 1;

          // Bow aiming laser / charge indicator
          if (p.bowCharge > 0.05) {
            ctx.save();
            ctx.strokeStyle = p.bowCharge > 0.85 ? '#ffe16b' : '#9cf0a6';
            ctx.lineWidth = 1.5;
            ctx.globalAlpha = 0.7;
            ctx.setLineDash([5, 5]);
            ctx.beginPath();
            ctx.moveTo(hx + WORLD_TILE_SIZE / 2, hy + WORLD_TILE_SIZE / 2);
            ctx.lineTo(
              hx + WORLD_TILE_SIZE / 2 + Math.cos(p.aimAngle) * (2.5 + p.bowCharge * 4.5) * WORLD_TILE_SIZE,
              hy + WORLD_TILE_SIZE / 2 + Math.sin(p.aimAngle) * (2.5 + p.bowCharge * 4.5) * WORLD_TILE_SIZE
            );
            ctx.stroke();
            ctx.restore();
          }

          ctx.fillStyle = 'rgba(18, 16, 30, 0.42)';
          ctx.beginPath();
          ctx.ellipse(hx + WORLD_TILE_SIZE / 2, hy + WORLD_TILE_SIZE - 4, 13, 5, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.save();
          if (p.hitFlash > 0) ctx.filter = 'brightness(2.2) sepia(0.35)';
          else if (p.iframeTimer > 0) ctx.globalAlpha = 0.72;
          if (p.facing === 'left') {
            ctx.translate(Math.round(hx + WORLD_TILE_SIZE), Math.round(hy - 5 + stepBob));
            ctx.scale(-1, 1);
            ctx.drawImage(heroSpr, 0, 0, WORLD_TILE_SIZE, WORLD_TILE_SIZE);
          } else {
            ctx.drawImage(heroSpr, Math.round(hx), Math.round(hy - 5 + stepBob), WORLD_TILE_SIZE, WORLD_TILE_SIZE);
          }
          ctx.restore();

          // Block shield aura
          if (p.blocking) {
            ctx.save();
            ctx.strokeStyle = p.perfectBlockWindow > 0 ? '#ffe18c' : '#8ac7ff';
            ctx.lineWidth = p.perfectBlockWindow > 0 ? 3 : 2;
            ctx.beginPath();
            ctx.arc(hx + WORLD_TILE_SIZE / 2, hy + WORLD_TILE_SIZE / 2, 24, p.aimAngle - 1.1, p.aimAngle + 1.1);
            ctx.stroke();
            ctx.restore();
          }
        }
      }

      // Pass 2.5: Weapon swing arcs
      for (const sl of ce.slashes) {
        const prog = sl.elapsed / Math.max(0.05, sl.duration);
        const alpha = Math.max(0, 1 - prog);
        const sx = originX + (sl.x + 0.5) * WORLD_TILE_SIZE;
        const sy = originY + (sl.y + 0.5) * WORLD_TILE_SIZE;
        const r = sl.range * WORLD_TILE_SIZE * (0.85 + prog * 0.22);
        ctx.save();
        ctx.globalAlpha = alpha * 0.88;
        ctx.strokeStyle = sl.color;
        ctx.lineWidth = sl.style === 'slam' ? 12 : sl.style === 'spin' ? 8 : 7;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(sx, sy, r * 0.72, sl.angle - sl.arcWidth / 2, sl.angle + sl.arcWidth / 2);
        ctx.stroke();
        ctx.globalAlpha = alpha * 0.24;
        ctx.fillStyle = sl.color;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.arc(sx, sy, r * 0.72, sl.angle - sl.arcWidth / 2, sl.angle + sl.arcWidth / 2);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Pass 2.6: Projectiles & Beams
      for (const pr of ce.projectiles) {
        const px = originX + (pr.x + 0.5) * WORLD_TILE_SIZE;
        const py = originY + (pr.y + 0.5) * WORLD_TILE_SIZE;
        ctx.save();
        if (pr.isBeam && pr.startX !== undefined && pr.startY !== undefined) {
          ctx.strokeStyle = pr.color;
          ctx.lineWidth = 6;
          ctx.globalAlpha = 0.85;
          ctx.beginPath();
          ctx.moveTo(originX + (pr.startX + 0.5) * WORLD_TILE_SIZE, originY + (pr.startY + 0.5) * WORLD_TILE_SIZE);
          ctx.lineTo(px, py);
          ctx.stroke();
        }
        ctx.fillStyle = pr.color;
        ctx.beginPath();
        ctx.arc(px, py, pr.radius * WORLD_TILE_SIZE * 0.85, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = pr.accentColor;
        ctx.beginPath();
        ctx.arc(px, py, pr.radius * WORLD_TILE_SIZE * 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Pass 2.7: Combat particles
      for (const pt of ce.particles) {
        const alpha = Math.max(0, 1 - pt.life / pt.maxLife);
        const px = originX + (pt.x + 0.5) * WORLD_TILE_SIZE;
        const py = originY + (pt.y + 0.5) * WORLD_TILE_SIZE;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = pt.color;
        ctx.fillRect(Math.round(px - pt.size / 2), Math.round(py - pt.size / 2), pt.size, pt.size);
      }
      ctx.globalAlpha = 1;

      // Pass 3: Warm light pools for lanterns & braziers
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const ch of loadedChunks) {
        for (const obj of ch.objects) {
          if (obj.removed || (obj.type !== 'lantern' && obj.type !== 'brazier')) continue;
          if (obj.wx < minWx - 2 || obj.wx > maxWx + 2 || obj.wy < minWy - 2 || obj.wy > maxWy + 2) continue;
          const lx = originX + obj.wx * WORLD_TILE_SIZE + WORLD_TILE_SIZE / 2;
          const ly = originY + obj.wy * WORLD_TILE_SIZE + WORLD_TILE_SIZE * 0.25;
          const r = WORLD_TILE_SIZE * (obj.type === 'brazier' ? 2.4 : 2.1) + Math.sin(timeSec * 6 + obj.wx) * 4;
          const g = ctx.createRadialGradient(lx, ly, 3, lx, ly, r);
          g.addColorStop(0, 'rgba(255, 198, 92, 0.24)');
          g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g;
          ctx.fillRect(lx - r, ly - r, r * 2, r * 2);
        }
      }
      ctx.restore();

      // Pass 4: Ambient biome tint & weather motes
      ctx.fillStyle = biomeDef.ambientTint;
      ctx.fillRect(0, 0, vw, vh);
      for (const m of motesRef.current) {
        let vx = m.vx;
        let vy = m.vy;
        if (biomeDef.weather === 'embers' || biomeDef.weather === 'spores') vy = -Math.abs(vy) * 0.7;
        else if (biomeDef.weather === 'sand') { vx = 68; vy = 8; }
        else if (biomeDef.weather === 'fireflies' || biomeDef.weather === 'crystals') {
          vx = Math.sin(timeSec + m.y * 0.04) * 16;
          vy = Math.cos(timeSec * 0.8 + m.x * 0.04) * 10;
        }
        m.x += vx * dt;
        m.y += vy * dt;
        if (m.x > vw + 12) m.x = -10;
        if (m.x < -12) m.x = vw + 10;
        if (m.y > vh + 12) m.y = -10;
        if (m.y < -12) m.y = vh + 10;

        ctx.globalAlpha = m.alpha * 0.65;
        ctx.fillStyle = biomeDef.weatherColor;
        ctx.fillRect(Math.round(m.x), Math.round(m.y), m.size, m.size);
      }
      ctx.globalAlpha = 1;

      // Pass 5: Contextual interact prompt directly above hero
      if (s.interactPrompt) {
        const hx = originX + heroWorldPxX;
        const hy = originY + heroWorldPxY;
        ctx.font = '600 12px "DM Sans", sans-serif';
        const tw = ctx.measureText(s.interactPrompt).width;
        const bw = tw + 18;
        const bx = Math.round(hx + WORLD_TILE_SIZE / 2 - bw / 2);
        const by = Math.round(hy - 30);
        ctx.fillStyle = 'rgba(18, 17, 30, 0.9)';
        ctx.fillRect(bx, by, bw, 22);
        ctx.strokeStyle = 'rgba(242, 196, 108, 0.8)';
        ctx.lineWidth = 1;
        ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, 21);
        ctx.fillStyle = '#fff1cf';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(s.interactPrompt, hx + WORLD_TILE_SIZE / 2, by + 11.5);
      }

      // Pass 6: Real-time combat damage numbers & world popups
      ctx.textAlign = 'center';
      for (const dp of ce.popups) {
        const alpha = Math.max(0, 1 - dp.life / dp.maxLife);
        const wx = originX + (dp.x + 0.5) * WORLD_TILE_SIZE;
        const wy = originY + dp.y * WORLD_TILE_SIZE;
        ctx.globalAlpha = alpha;
        ctx.font = dp.isCrit ? 'bold 16px "JetBrains Mono", monospace' : 'bold 13px "JetBrains Mono", monospace';
        ctx.fillStyle = '#141020';
        ctx.fillText(dp.text, wx + 1, wy + 1);
        ctx.fillStyle = dp.color;
        ctx.fillText(dp.text, wx, wy);
      }

      ctx.font = 'bold 13px "JetBrains Mono", monospace';
      for (const p of s.popups) {
        const age = (now - p.createdAt) / 1000;
        if (age > 1.3) continue;
        const alpha = Math.max(0, 1 - age / 1.3);
        const wx = originX + p.wx * WORLD_TILE_SIZE + WORLD_TILE_SIZE / 2;
        const wy = originY + p.wy * WORLD_TILE_SIZE - age * 36;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = '#141020';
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

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    inputRef.current.mouseScreenX = e.clientX - rect.left;
    inputRef.current.mouseScreenY = e.clientY - rect.top;
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (stateRef.current.paused) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    inputRef.current.mouseScreenX = mx;
    inputRef.current.mouseScreenY = my;

    if (e.button === 0) {
      inputRef.current.primaryHeld = true;
      stateRef.current.combatEngine.triggerBasicAttack();
      if (onTileInteractClick) {
        const s = stateRef.current;
        const originX = rect.width / 2 - s.camX - WORLD_TILE_SIZE / 2;
        const originY = rect.height / 2 - s.camY - WORLD_TILE_SIZE / 2;
        const wx = Math.floor((mx - originX) / WORLD_TILE_SIZE);
        const wy = Math.floor((my - originY) / WORLD_TILE_SIZE);
        onTileInteractClick(wx, wy);
      }
    } else if (e.button === 2) {
      inputRef.current.secondaryHeld = true;
      stateRef.current.combatEngine.triggerSecondaryAction();
    }
  };

  return (
    <canvas
      ref={canvasRef}
      onMouseMove={handleMouseMove}
      onMouseDown={handleMouseDown}
      onContextMenu={(e) => e.preventDefault()}
      className="block h-full w-full cursor-crosshair select-none"
      aria-label="Real-time open world action RPG canvas"
    />
  );
};
