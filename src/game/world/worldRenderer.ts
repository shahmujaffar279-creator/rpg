import { getSpriteCanvas } from '../sprites';
import { WORLD_BIOMES } from './biomes';
import { CHUNK_SIZE, WorldBiomeId, WorldObject, WorldTile } from './types';

export const WORLD_TILE_SIZE = 44;

function rect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string
): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

export function drawWorldTile(
  ctx: CanvasRenderingContext2D,
  tile: WorldTile,
  wx: number,
  wy: number,
  px: number,
  py: number,
  size: number,
  timeSec: number
): void {
  const b = WORLD_BIOMES[tile.biome];
  const u = size / 16;
  const h = tile.decorSeed;

  // Base terrain tile
  if (tile.type === 'water' || tile.type === 'shallow_water') {
    const isDeep = tile.type === 'water';
    rect(ctx, px, py, size, size, isDeep ? b.waterDeep : b.waterShallow);
    // Shimmering anime water ripples
    const wave = Math.sin(timeSec * 2.4 + wx * 0.8 + wy * 0.55);
    if (wave > 0.2 || (h % 5 === 0)) {
      const off = Math.round(((timeSec * 6 + h) % 6) - 3);
      rect(ctx, px + u * (3 + (h % 4)) + off * 0.5, py + u * (5 + ((h >> 3) % 6)), u * 5, Math.max(1, u * 1.1), b.waterFoam);
    }
    if (!isDeep && (h % 3 === 0)) {
      rect(ctx, px + u * 2, py + u * 12, u * 4, u, 'rgba(255,255,255,0.28)');
    }
    return;
  }

  if (tile.type === 'lava') {
    rect(ctx, px, py, size, size, b.waterDeep);
    const pulse = 0.55 + Math.sin(timeSec * 3.2 + wx * 0.7 + wy * 0.7) * 0.25;
    ctx.fillStyle = `rgba(255, 138, 42, ${pulse})`;
    ctx.fillRect(px + u * 2, py + u * (3 + (h % 4)), u * 9, u * 3);
    ctx.fillRect(px + u * 5, py + u * 9, u * 8, u * 3);
    if (pulse > 0.65) {
      rect(ctx, px + u * 4, py + u * 4, u * 4, u * 1.4, b.waterFoam);
    }
    return;
  }

  if (tile.type === 'bridge') {
    // Water/lava underneath bridge edges
    rect(ctx, px, py, size, size, b.hasLava ? b.waterDeep : b.waterDeep);
    // Wooden plank bridge with crisp anime outline
    rect(ctx, px, py + u, size, size - u * 2, '#3b241c');
    rect(ctx, px, py + u * 2, size, size - u * 4, '#9c673f');
    rect(ctx, px, py + u * 2, size, u * 1.5, '#c48a5a'); // top highlight
    for (let i = 0; i < 4; i++) {
      rect(ctx, px + i * (size / 4), py + u * 2, Math.max(1, u * 0.9), size - u * 4, '#6b4227');
    }
    rect(ctx, px, py + size - u * 3, size, u * 1.4, '#633c23');
    return;
  }

  if (tile.type === 'cliff') {
    rect(ctx, px, py, size, size, b.cliffTop);
    rect(ctx, px, py + size * 0.44, size, size * 0.56, b.cliffFace);
    rect(ctx, px, py + size * 0.36, size, Math.max(2, u * 1.5), b.cliffTrim);
    // Crisp rock facets
    rect(ctx, px + u * 3, py + u * 8, u * 5, u * 4, 'rgba(255,255,255,0.08)');
    rect(ctx, px + u * 10, py + u * 9, u * 4, u * 5, 'rgba(0,0,0,0.22)');
    return;
  }

  if (tile.type === 'path') {
    rect(ctx, px, py, size, size, (wx + wy) % 2 === 0 ? b.pathA : b.pathB);
    if (h % 3 === 0) rect(ctx, px + u * 2, py + u * 3, u * 3, u * 2, b.pathBorder);
    if (h % 7 === 0) rect(ctx, px + u * 10, py + u * 10, u * 3, u * 2, 'rgba(255,255,255,0.22)');
    return;
  }

  if (tile.type === 'stone_floor' || tile.type === 'ruin_floor') {
    const base = tile.type === 'stone_floor' ? b.stoneFloor : b.ruinFloor;
    rect(ctx, px, py, size, size, base);
    rect(ctx, px + u, py + u, size - u * 2, u, 'rgba(255,255,255,0.22)');
    rect(ctx, px, py + size - u, size, u, 'rgba(28,24,42,0.25)');
    rect(ctx, px + size - u, py, u, size, 'rgba(28,24,42,0.22)');
    if (tile.type === 'ruin_floor' && h % 4 === 0) {
      rect(ctx, px + u * 3, py + u * 8, u * 5, u * 2, b.grassShadow);
    }
    return;
  }

  if (tile.type === 'dirt') {
    rect(ctx, px, py, size, size, b.dirt);
    if (h % 4 === 0) rect(ctx, px + u * 4, py + u * 6, u * 3, u * 2, 'rgba(0,0,0,0.12)');
    return;
  }

  // Primary grass / snow / sand / ash / crystal ground
  rect(ctx, px, py, size, size, tile.type === 'grass' ? b.grassA : b.grassB);

  // Subtle biome edge blending dither so transitions between all 8 biomes look soft & natural
  if (tile.blendBiome) {
    const nb = WORLD_BIOMES[tile.blendBiome];
    ctx.globalAlpha = 0.42;
    ctx.fillStyle = nb.grassA;
    if (h % 2 === 0) {
      ctx.fillRect(px + size * 0.5, py, size * 0.5, size * 0.5);
    } else {
      ctx.fillRect(px, py + size * 0.5, size * 0.5, size * 0.5);
    }
    ctx.fillRect(px + u * 6, py + u * 6, u * 4, u * 4);
    ctx.globalAlpha = 1;
  }

  // Anime pixel-art cel-shaded grass tufts / dune ripples / snow sparkle
  if (h % 5 === 0) {
    rect(ctx, px + u * 3, py + u * 5, u * 1.4, u * 3, b.grassHighlight);
    rect(ctx, px + u * 5, py + u * 6, u * 1.4, u * 2, b.grassHighlight);
    rect(ctx, px + u * 3, py + u * 8, u * 3.4, u * 1.1, b.grassShadow);
  } else if (h % 7 === 0) {
    rect(ctx, px + u * 10, py + u * 11, u * 4, u * 1.4, b.grassHighlight);
  }
}

export function drawWorldObject(
  ctx: CanvasRenderingContext2D,
  obj: WorldObject,
  px: number,
  py: number,
  size: number,
  biome: WorldBiomeId,
  timeSec: number
): void {
  if (obj.removed) return;
  const u = size / 16;
  const cx = px + size / 2;

  // Reuse crisp pixel sprites for existing RPG items/props
  if (obj.type === 'chest' || obj.type === 'mimic_chest') {
    drawShadow(ctx, cx, py + size - u * 2, 13, 5);
    const spr = getSpriteCanvas(obj.opened ? 'chest_open' : 'chest_closed', 3);
    ctx.drawImage(spr, px, py - u * 2, size, size);
    return;
  }
  if (obj.type === 'locked_chest') {
    drawShadow(ctx, cx, py + size - u * 2, 13, 5);
    const spr = getSpriteCanvas(obj.opened ? 'chest_open' : 'chest_locked', 3);
    ctx.drawImage(spr, px, py - u * 2, size, size);
    return;
  }
  if (obj.type === 'crate' || obj.type === 'urn' || obj.type === 'tome' || obj.type === 'key_pickup' || obj.type === 'gold_pile' || obj.type === 'potion_pickup' || obj.type === 'shrine') {
    drawShadow(ctx, cx, py + size - u * 2, obj.type === 'shrine' ? 16 : 11, 5);
    const bob =
      obj.type === 'tome' || obj.type === 'key_pickup' || obj.type === 'potion_pickup'
        ? Math.sin(timeSec * 3.6 + obj.wx) * 3
        : 0;
    const sprKey = obj.type === 'potion_pickup' ? 'potion_hp' : obj.type;
    if (obj.type === 'tome') {
      const g = ctx.createRadialGradient(cx, py + size / 2, 2, cx, py + size / 2, size);
      g.addColorStop(0, 'rgba(196, 138, 255, 0.38)');
      g.addColorStop(1, 'rgba(196, 138, 255, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(px - size * 0.5, py - size * 0.5, size * 2, size * 2);
    }
    if (obj.type === 'shrine') {
      const g = ctx.createRadialGradient(cx, py + size / 2, 4, cx, py + size / 2, size * 1.15);
      g.addColorStop(0, 'rgba(104, 228, 255, 0.32)');
      g.addColorStop(1, 'rgba(104, 228, 255, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(px - size * 0.6, py - size * 0.6, size * 2.2, size * 2.2);
    }
    const spr = getSpriteCanvas(sprKey, 3);
    ctx.drawImage(spr, px, py - u * 2 + bob, size, size);
    return;
  }
  if (obj.type === 'brazier') {
    drawShadow(ctx, cx, py + size - u * 2, 11, 4);
    const key = Math.floor(timeSec * 5 + obj.wx + obj.wy) % 2 === 0 ? 'brazier_a' : 'brazier_b';
    const spr = getSpriteCanvas(key, 3);
    ctx.drawImage(spr, px, py - u * 2, size, size);
    return;
  }

  // Anime Pixel-Art Trees (layered cel-shaded canopy + gentle breeze sway!)
  if (
    obj.type === 'tree' ||
    obj.type === 'dark_tree' ||
    obj.type === 'pine_tree' ||
    obj.type === 'crystal_tree'
  ) {
    const sway = Math.sin(timeSec * 1.7 + obj.wx * 0.9 + obj.wy * 0.4) * 1.4;
    drawShadow(ctx, cx, py + size - u * 1.5, size * 0.42, size * 0.16);
    // Trunk
    rect(ctx, cx - u * 2.6, py + u * 6, u * 5.2, u * 8.5, '#2b1e29'); // dark-violet outline
    rect(ctx, cx - u * 1.8, py + u * 6, u * 3.6, u * 7.8, obj.type === 'crystal_tree' ? '#564c7d' : '#7a523c');
    rect(ctx, cx - u * 1.2, py + u * 6, u * 1.3, u * 7.2, obj.type === 'crystal_tree' ? '#7b6ea8' : '#a17150');

    const pal =
      obj.type === 'dark_tree'
        ? { out: '#18142b', dark: '#213f47', mid: '#326363', hi: '#59968c' }
        : obj.type === 'pine_tree'
        ? { out: '#1b263b', dark: '#2d5259', mid: '#487d7d', hi: '#e6f5ff' }
        : obj.type === 'crystal_tree'
        ? { out: '#211c42', dark: '#4c5bb8', mid: '#78a2ed', hi: '#ccf9ff' }
        : { out: '#202630', dark: '#2d6e3f', mid: '#49a350', hi: '#8ede6d' };

    if (obj.type === 'pine_tree') {
      // Tiered alpine pine with snow caps
      for (let tier = 0; tier < 3; tier++) {
        const tw = size * (1.05 - tier * 0.22);
        const ty = py - u * (2 + tier * 5.5);
        rect(ctx, cx - tw / 2 + sway * (tier * 0.35), ty, tw, u * 7, pal.out);
        rect(ctx, cx - tw / 2 + u + sway * (tier * 0.35), ty + u, tw - u * 2, u * 5, pal.dark);
        rect(ctx, cx - tw / 2 + u * 2 + sway * (tier * 0.35), ty + u, tw - u * 4, u * 3, pal.mid);
        rect(ctx, cx - tw / 2 + u * 2.5 + sway * (tier * 0.35), ty + u, tw - u * 5, u * 1.6, pal.hi);
      }
      return;
    }

    // Lush layered anime crown
    const ox = sway;
    rect(ctx, px - u * 1.5 + ox, py - u * 8, size + u * 3, u * 15.5, pal.out);
    rect(ctx, px - u * 0.5 + ox, py - u * 9, size + u, u * 14, pal.out);
    // Deep shade
    rect(ctx, px - u * 0.5 + ox, py - u * 5, size + u, u * 11, pal.dark);
    // Midtone puffs
    rect(ctx, px - u * 0.5 + ox, py - u * 7.5, size + u, u * 10, pal.mid);
    rect(ctx, px + u * 1.5 + ox, py - u * 8.5, size - u * 3, u * 8, pal.mid);
    // Sunlit top-left anime highlight puffs
    rect(ctx, px + u * 1.5 + ox, py - u * 7.5, u * 6.5, u * 4.5, pal.hi);
    rect(ctx, px + u * 7.5 + ox, py - u * 6.5, u * 4, u * 3, pal.hi);
    // Sakura blossom speckles in Green Forest!
    if (biome === 'green_forest' && (obj.wx + obj.wy) % 4 === 0) {
      rect(ctx, px + u * 3 + ox, py - u * 4, u * 2, u * 1.6, '#ffc2dc');
      rect(ctx, px + u * 9 + ox, py - u * 2, u * 2, u * 1.6, '#ffe0ed');
      rect(ctx, px + u * 6 + ox, py - u * 7, u * 2, u * 1.5, '#ffbad7');
    }
    return;
  }

  if (obj.type === 'palm_tree') {
    const sway = Math.sin(timeSec * 1.8 + obj.wx) * 2;
    drawShadow(ctx, cx, py + size - u * 1.5, 14, 5);
    rect(ctx, cx - u * 1.8, py - u * 5, u * 3.6, u * 18, '#38241d');
    rect(ctx, cx - u, py - u * 5, u * 2.2, u * 17, '#c2925d');
    rect(ctx, cx - u * 9 + sway, py - u * 9, u * 18, u * 4.5, '#2b4a2e');
    rect(ctx, cx - u * 8 + sway, py - u * 8.5, u * 16, u * 2.5, '#64ad54');
    rect(ctx, cx - u * 5 + sway, py - u * 10.5, u * 10, u * 2.5, '#8ee06e');
    return;
  }

  if (obj.type === 'dead_tree') {
    drawShadow(ctx, cx, py + size - u * 1.5, 12, 4);
    rect(ctx, cx - u * 2.2, py - u * 4, u * 4.4, u * 17, '#1f1924');
    rect(ctx, cx - u * 1.4, py - u * 3, u * 2.8, u * 15, '#594a4f');
    rect(ctx, cx - u * 6.5, py - u * 3, u * 6, u * 2, '#3d3238');
    rect(ctx, cx + u * 1.2, py - u * 6, u * 6, u * 2, '#3d3238');
    if (biome === 'volcanic_land') {
      rect(ctx, cx - u * 1, py + u * 2, u * 1.6, u * 4, '#ff7733');
    }
    return;
  }

  if (obj.type === 'cottage') {
    // Cozy anime village house (warm cream stucco + cobalt/terracotta roof + lit windows!)
    drawShadow(ctx, cx, py + size - u, size * 0.62, 7);
    const rx = px - u * 5;
    const ry = py - u * 11;
    const rw = size + u * 10;
    const rh = size + u * 9;
    // Wall outline & stucco
    rect(ctx, rx + u * 1.5, ry + u * 10, rw - u * 3, rh - u * 11, '#261e2e');
    rect(ctx, rx + u * 2.5, ry + u * 10.5, rw - u * 5, rh - u * 12.5, '#f2e8d5');
    rect(ctx, rx + u * 2.5, ry + u * 10.5, rw - u * 5, u * 2, '#d4c3a7'); // eave shadow
    // Warm wooden door
    rect(ctx, cx - u * 2.6, py + u * 6.5, u * 5.2, u * 7.5, '#40261e');
    rect(ctx, cx - u * 1.8, py + u * 7.2, u * 3.6, u * 6.2, '#9c6238');
    rect(ctx, cx + u * 0.8, py + u * 10.5, u * 0.9, u * 0.9, '#ffd666');
    // Glowing anime amber windows
    rect(ctx, rx + u * 4, py + u * 6, u * 4, u * 3.8, '#2c2233');
    rect(ctx, rx + u * 4.6, py + u * 6.6, u * 2.8, u * 2.6, '#ffcf6e');
    rect(ctx, rx + rw - u * 8, py + u * 6, u * 4, u * 3.8, '#2c2233');
    rect(ctx, rx + rw - u * 7.4, py + u * 6.6, u * 2.8, u * 2.6, '#ffcf6e');
    // Sloped roof (cel-shaded crimson/cobalt)
    rect(ctx, rx, ry + u * 2.5, rw, u * 9, '#241a2b');
    rect(ctx, rx + u, ry + u * 3, rw - u * 2, u * 7.5, '#a83c3c');
    rect(ctx, rx + u * 2, ry + u * 1.5, rw - u * 4, u * 5.5, '#d6584f');
    rect(ctx, rx + u * 3, ry + u * 2, rw - u * 6, u * 2.2, '#f2806d');
    return;
  }

  if (obj.type === 'lantern') {
    drawShadow(ctx, cx, py + size - u * 2, 7, 3);
    rect(ctx, cx - u * 1.2, py + u, u * 2.4, u * 13, '#262030');
    rect(ctx, cx - u * 2.5, py - u * 2, u * 5, u * 4.5, '#262030');
    rect(ctx, cx - u * 1.6, py - u * 1.2, u * 3.2, u * 2.8, '#ffe07d');
    return;
  }

  if (obj.type === 'rock' || obj.type === 'snow_rock' || obj.type === 'magma_rock') {
    drawShadow(ctx, cx, py + size - u * 2, 12, 4.5);
    const out = '#231f2e';
    const base = obj.type === 'snow_rock' ? '#7b91ab' : obj.type === 'magma_rock' ? '#45353d' : '#6e7280';
    const hi = obj.type === 'snow_rock' ? '#edf7ff' : obj.type === 'magma_rock' ? '#ff7a33' : '#a1a8b8';
    rect(ctx, px + u * 2, py + u * 5, u * 12, u * 8.5, out);
    rect(ctx, px + u * 3, py + u * 3.5, u * 10, u * 9, base);
    rect(ctx, px + u * 4, py + u * 4, u * 6, u * 3, hi);
    return;
  }

  if (obj.type === 'crystal_cluster') {
    const pulse = 0.25 + Math.sin(timeSec * 3 + obj.wx + obj.wy) * 0.12;
    const g = ctx.createRadialGradient(cx, py + size / 2, 2, cx, py + size / 2, size);
    g.addColorStop(0, `rgba(118, 228, 255, ${pulse})`);
    g.addColorStop(1, 'rgba(118, 228, 255, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(px - size * 0.5, py - size * 0.5, size * 2, size * 2);
    rect(ctx, px + u * 4, py + u * 2, u * 4.5, u * 11, '#1d1b38');
    rect(ctx, px + u * 4.8, py + u * 3, u * 3, u * 9, '#6ee7ff');
    rect(ctx, px + u * 8.5, py + u * 5, u * 4, u * 8, '#9194ff');
    rect(ctx, px + u * 5, py + u * 3.5, u * 1.3, u * 5, '#ebfdff');
    return;
  }

  if (obj.type === 'bush') {
    drawShadow(ctx, cx, py + size - u * 2, 11, 4);
    rect(ctx, px + u * 2.5, py + u * 6, u * 11, u * 7, '#1d2b24');
    rect(ctx, px + u * 3.5, py + u * 6.5, u * 9, u * 5, '#3b7d48');
    rect(ctx, px + u * 4, py + u * 6.8, u * 5, u * 2.5, '#76cc68');
    return;
  }

  if (obj.type === 'flower') {
    const col = obj.wx % 3 === 0 ? '#ffd666' : obj.wx % 2 === 0 ? '#ff94bd' : '#fff5f7';
    rect(ctx, px + u * 5, py + u * 8, u * 1.4, u * 3, '#3b8042');
    rect(ctx, px + u * 4.2, py + u * 6.5, u * 3, u * 2.2, col);
    rect(ctx, px + u * 10, py + u * 10, u * 2.5, u * 2, '#ffda78');
    return;
  }

  if (obj.type === 'reeds') {
    rect(ctx, px + u * 4, py + u * 4, u * 1.4, u * 9, '#3e6e48');
    rect(ctx, px + u * 8, py + u * 3, u * 1.4, u * 10, '#4f8556');
    rect(ctx, px + u * 7.6, py + u * 2.5, u * 2.2, u * 3, '#734b30');
    return;
  }

  if (obj.type === 'cactus') {
    drawShadow(ctx, cx, py + size - u * 2, 9, 3.5);
    rect(ctx, cx - u * 2.4, py + u * 2, u * 4.8, u * 11.5, '#1d3622');
    rect(ctx, cx - u * 1.6, py + u * 3, u * 3.2, u * 10, '#4ea358');
    rect(ctx, cx - u * 5, py + u * 5.5, u * 3.2, u * 2.2, '#4ea358');
    rect(ctx, cx + u * 1.8, py + u * 4.5, u * 3.2, u * 2.2, '#4ea358');
    return;
  }

  if (obj.type === 'ruin_pillar' || obj.type === 'broken_wall') {
    drawShadow(ctx, cx, py + size - u * 1.5, 13, 5);
    rect(ctx, px + u * 2.5, py - u * 2, u * 11, u * 15.5, '#2b2836');
    rect(ctx, px + u * 3.5, py - u, u * 9, u * 13.5, '#c2bdb4');
    rect(ctx, px + u * 4, py - u, u * 3, u * 12, '#e6e1d6');
    if (obj.type === 'ruin_pillar') {
      rect(ctx, px + u * 2, py - u * 2.5, u * 12, u * 2.4, '#e3d5b3');
    }
    return;
  }

  if (obj.type === 'cave_arch' || obj.type === 'dungeon_gate') {
    const isDungeon = obj.type === 'dungeon_gate';
    const ax = px - u * 6;
    const ay = py - u * 8;
    const aw = size + u * 12;
    const ah = size + u * 7;
    rect(ctx, ax, ay, aw, ah, '#1c1824');
    rect(ctx, ax + u * 1.5, ay + u * 1.5, aw - u * 3, ah - u * 2.5, isDungeon ? '#4f4459' : '#635c69');
    rect(ctx, ax + u * 5.5, ay + u * 6.5, aw - u * 11, ah - u * 7, '#0d0c14');
    if (isDungeon) {
      rect(ctx, ax + u * 1, ay + u * 1, aw - u * 2, u * 2.5, '#c98842');
      rect(ctx, cx - u * 2, ay + u * 3, u * 4, u * 2.5, '#ff7744');
    }
    return;
  }

  if (obj.type === 'signpost') {
    drawShadow(ctx, cx, py + size - u * 2, 7, 3);
    rect(ctx, cx - u, py + u * 5, u * 2, u * 9, '#5e3c24');
    rect(ctx, px + u * 2, py + u * 2, u * 12, u * 5, '#3b2418');
    rect(ctx, px + u * 3, py + u * 2.8, u * 10, u * 3.4, '#c4905a');
  }
}

function drawShadow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number
): void {
  ctx.fillStyle = 'rgba(20, 18, 34, 0.34)';
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function getChunkBoundsLabel(wx: number, wy: number): string {
  return `${Math.floor(wx / CHUNK_SIZE)},${Math.floor(wy / CHUNK_SIZE)}`;
}
