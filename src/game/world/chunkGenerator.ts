import { WORLD_BIOMES, sampleBiome } from './biomes';
import { hash2i, hashFloat, mulberry32 } from './noise';
import {
  CHUNK_SIZE,
  ChunkDelta,
  PoiType,
  WorldBiomeId,
  WorldChunk,
  WorldEnemy,
  WorldObject,
  WorldObjectType,
  WorldPoi,
  WorldTile,
  WorldTileType,
} from './types';

export function chunkKey(cx: number, cy: number): string {
  return `${cx},${cy}`;
}

export function worldToChunk(wx: number, wy: number): { cx: number; cy: number; lx: number; ly: number } {
  const cx = Math.floor(wx / CHUNK_SIZE);
  const cy = Math.floor(wy / CHUNK_SIZE);
  const lx = wx - cx * CHUNK_SIZE;
  const ly = wy - cy * CHUNK_SIZE;
  return { cx, cy, lx, ly };
}

/**
 * Determines whether a world coordinate lies on the organic main road network.
 * Main cardinal roads branch from the starting Sanctuary Village (0, 0) with gentle
 * sine/noise wavering so the player always has clear navigable routes between biomes.
 */
function isOnRoad(seed: number, wx: number, wy: number): boolean {
  const swayX = Math.sin(wy * 0.08 + (seed % 11) * 0.6) * 2.4 + Math.cos(wy * 0.03) * 1.4;
  const swayY = Math.sin(wx * 0.08 + (seed % 13) * 0.7) * 2.4 + Math.cos(wx * 0.03) * 1.4;

  // Main N-S and E-W roads meeting at (0, 0)
  if (Math.abs(wx - swayX) < 1.15) return true;
  if (Math.abs(wy - swayY) < 1.15) return true;

  // Secondary ring road around dist ~36 connecting outer biomes
  const dist = Math.hypot(wx, wy);
  const ringSway = Math.sin(Math.atan2(wy, wx) * 4 + (seed % 9)) * 2.5;
  if (Math.abs(dist - (38 + ringSway)) < 1.1) return true;

  return false;
}

const POI_NAMES: Record<PoiType, string[]> = {
  village: ['Sunleaf Hamlet', 'Briarhearth Village', 'Lanternbrook', 'Dawnmeadow Outpost', 'Willowcrest'],
  cave: ['Echoing Hollow', 'Mossfang Cavern', 'Crystal Grotto', 'Sunken Burrow', 'Amber Shaft'],
  ruins: ['Fallen Cloister', 'Suncrest Arch', 'Whispering Sanctum', 'Old Watch Ruins', 'Broken Reliquary'],
  dungeon: ['Ironveil Vault', 'Ashen Crypt', 'Forgotten Keep', 'Shattered Citadel', 'Duskhold Dungeon'],
  abandoned: ['Forsaken Mill', 'Weathered Camp', 'Empty Lodge', 'Overgrown Tower', 'Shattered Shrine'],
};

const REGION_SIZE = 3; // 1 macro-POI opportunity per 3x3 chunk region

/**
 * Returns the deterministic POI centered inside macro-region (rx, ry), if any.
 */
export function getPoiForRegion(seed: number, rx: number, ry: number): WorldPoi | null {
  // Region (0, 0) always hosts the safe starting Village right around (0, 0)
  if (rx === 0 && ry === 0) {
    return {
      id: 'poi_start_village',
      type: 'village',
      name: 'Emberleaf Village',
      biome: 'green_forest',
      wx: 2,
      wy: 2,
      radius: 8,
      description: 'A sunlit sanctuary village where every journey begins.',
    };
  }

  // Guaranteed Final Boss Citadel in region (2, -1) or nearby far region
  if (rx === 2 && ry === -1) {
    const cx = rx * REGION_SIZE + 1;
    const cy = ry * REGION_SIZE + 1;
    const wx = cx * CHUNK_SIZE + 8;
    const wy = cy * CHUNK_SIZE + 8;
    const sample = sampleBiome(seed, wx, wy);
    return {
      id: 'poi_malakor_citadel',
      type: 'dungeon',
      name: 'Obsidian Throne',
      biome: sample.biome,
      wx,
      wy,
      radius: 7,
      description: 'The dark fortress of Malakor, the Ashen Sovereign.',
    };
  }

  const roll = hashFloat(seed + 401, rx, ry);
  if (roll > 0.68) return null; // ~68% of 3x3 regions get a distinct POI

  const rng = mulberry32(hash2i(seed + 911, rx, ry));
  const chunkOffsetX = rng() > 0.5 ? 1 : 0;
  const chunkOffsetY = rng() > 0.5 ? 1 : 0;
  const cx = rx * REGION_SIZE + chunkOffsetX + 1;
  const cy = ry * REGION_SIZE + chunkOffsetY + 1;
  const wx = cx * CHUNK_SIZE + 8;
  const wy = cy * CHUNK_SIZE + 8;
  const sample = sampleBiome(seed, wx, wy);

  const types: PoiType[] = ['village', 'cave', 'ruins', 'dungeon', 'abandoned'];
  const pRoll = rng();
  let type: PoiType = types[Math.floor(pRoll * types.length)];
  if (sample.biome === 'ancient_kingdom' && pRoll < 0.6) type = 'ruins';
  if (sample.biome === 'volcanic_land' && pRoll < 0.55) type = 'dungeon';
  if (sample.biome === 'snow_mountains' && pRoll < 0.5) type = 'cave';

  const names = POI_NAMES[type];
  const name = names[Math.floor(rng() * names.length)];
  const radius = type === 'village' ? 7 : type === 'dungeon' ? 6 : 5;

  const descMap: Record<PoiType, string> = {
    village: 'A quiet hamlet with warm lanterns, supplies, and a healing shrine.',
    cave: 'A mossy hollow concealing treasure crates and lurking beasts.',
    ruins: 'Ancient carved pillars guarding forgotten relics and skill tomes.',
    dungeon: 'A fortified stone courtyard sealed with vault chests and elite guards.',
    abandoned: 'Weathered timber walls left behind by past travelers.',
  };

  return {
    id: `poi_${rx}_${ry}`,
    type,
    name,
    biome: sample.biome,
    wx,
    wy,
    radius,
    description: descMap[type],
  };
}

function getNearbyPois(seed: number, cx: number, cy: number): WorldPoi[] {
  const rxCenter = Math.floor(cx / REGION_SIZE);
  const ryCenter = Math.floor(cy / REGION_SIZE);
  const out: WorldPoi[] = [];
  for (let dry = -1; dry <= 1; dry++) {
    for (let drx = -1; drx <= 1; drx++) {
      const poi = getPoiForRegion(seed, rxCenter + drx, ryCenter + dry);
      if (!poi) continue;
      // Check bounding box overlap with this chunk (+1 margin)
      const minX = cx * CHUNK_SIZE - 1;
      const maxX = (cx + 1) * CHUNK_SIZE + 1;
      const minY = cy * CHUNK_SIZE - 1;
      const maxY = (cy + 1) * CHUNK_SIZE + 1;
      if (
        poi.wx + poi.radius >= minX &&
        poi.wx - poi.radius <= maxX &&
        poi.wy + poi.radius >= minY &&
        poi.wy - poi.radius <= maxY
      ) {
        out.push(poi);
      }
    }
  }
  return out;
}

export function generateChunk(
  seed: number,
  cx: number,
  cy: number,
  delta?: ChunkDelta
): WorldChunk {
  const startWx = cx * CHUNK_SIZE;
  const startWy = cy * CHUNK_SIZE;
  const tiles: WorldTile[][] = [];
  const objects: WorldObject[] = [];
  const enemies: WorldEnemy[] = [];
  const nearbyPois = getNearbyPois(seed, cx, cy);
  const biomeCounts = new Map<WorldBiomeId, number>();
  const occupied = new Set<string>();

  const removedSet = new Set(delta?.removedObjects || []);
  const openedSet = new Set(delta?.openedObjects || []);
  const defeatedSet = new Set(delta?.defeatedEnemies || []);

  const addObject = (obj: WorldObject) => {
    const key = `${obj.wx},${obj.wy}`;
    if (occupied.has(key)) return;
    occupied.add(key);
    if (removedSet.has(obj.id)) obj.removed = true;
    if (openedSet.has(obj.id)) obj.opened = true;
    objects.push(obj);
  };

  // Pass 1: Terrain tiles, biome transitions, roads, bridges, and POI plazas
  for (let ly = 0; ly < CHUNK_SIZE; ly++) {
    const row: WorldTile[] = [];
    for (let lx = 0; lx < CHUNK_SIZE; lx++) {
      const wx = startWx + lx;
      const wy = startWy + ly;
      const sample = sampleBiome(seed, wx, wy);
      const bDef = WORLD_BIOMES[sample.biome];
      biomeCounts.set(sample.biome, (biomeCounts.get(sample.biome) || 0) + 1);

      // Neighbor biome check for smooth edge transition blending
      let blendBiome: WorldBiomeId | undefined;
      const right = sampleBiome(seed, wx + 2, wy).biome;
      const down = sampleBiome(seed, wx, wy + 2).biome;
      if (right !== sample.biome) blendBiome = right;
      else if (down !== sample.biome) blendBiome = down;

      const distFromOrigin = Math.hypot(wx, wy);
      const road = isOnRoad(seed, wx, wy);

      // Check POI overlap
      let activePoi: WorldPoi | null = null;
      let poiDist = 999;
      for (const p of nearbyPois) {
        const d = Math.hypot(wx - p.wx, wy - p.wy);
        if (d <= p.radius && d < poiDist) {
          activePoi = p;
          poiDist = d;
        }
      }

      let type: WorldTileType = hashFloat(seed + 19, wx, wy) > 0.52 ? 'grass' : 'grass_alt';
      let walkable = true;
      let isPoiFloor = false;

      if (activePoi) {
        isPoiFloor = true;
        if (activePoi.type === 'village') {
          type = poiDist < 3.4 ? 'stone_floor' : poiDist < 5.6 ? 'path' : 'grass';
        } else if (activePoi.type === 'dungeon' || activePoi.type === 'ruins') {
          type = poiDist < activePoi.radius - 1.2 ? 'ruin_floor' : 'stone_floor';
        } else if (activePoi.type === 'cave') {
          type = 'dirt';
        } else {
          type = poiDist < 3 ? 'dirt' : 'grass_alt';
        }
      } else {
        // Natural water / lava pools outside the safe spawn ring
        const isSafeZone = distFromOrigin < 12;
        if (!isSafeZone && sample.elevation < bDef.waterThreshold) {
          if (bDef.hasLava) {
            type = 'lava';
            walkable = false;
          } else if (sample.elevation < bDef.waterThreshold - 0.05) {
            type = 'water';
            walkable = false;
          } else {
            type = 'shallow_water';
            walkable = true;
          }
        } else if (!isSafeZone && sample.elevation > 0.8) {
          type = 'cliff';
          walkable = false;
        } else if (hashFloat(seed + 37, wx, wy) > 0.88 && sample.elevation > 0.45) {
          type = 'dirt';
        }
      }

      // Roads carve guaranteed walkable paths and auto-place wooden bridges over water/lava/cliffs
      if (road && !isPoiFloor) {
        if (type === 'water' || type === 'lava' || type === 'shallow_water') {
          type = 'bridge';
          walkable = true;
        } else if (type === 'cliff') {
          type = 'path';
          walkable = true;
        } else {
          type = 'path';
          walkable = true;
        }
      }

      row.push({
        type,
        biome: sample.biome,
        blendBiome,
        elevation: sample.elevation,
        moisture: sample.moisture,
        decorSeed: hash2i(seed + 5, wx, wy),
        walkable,
        isPoiFloor,
      });
    }
    tiles.push(row);
  }

  // Pass 2: Stamp POI structures & key objects deterministically
  for (const poi of nearbyPois) {
    const inChunk = (wx: number, wy: number) =>
      wx >= startWx && wx < startWx + CHUNK_SIZE && wy >= startWy && wy < startWy + CHUNK_SIZE;

    const place = (
      wx: number,
      wy: number,
      type: WorldObjectType,
      opts: Partial<WorldObject> = {}
    ) => {
      if (!inChunk(wx, wy)) return;
      const obj: WorldObject = {
        id: `${wx},${wy},${type}`,
        wx,
        wy,
        type,
        solid: opts.solid ?? true,
        destructible: opts.destructible,
        interactable: opts.interactable,
        label: opts.label,
      };
      addObject(obj);
      // Keep the tile directly beneath POI objects walkable where needed
      const lx = wx - startWx;
      const ly = wy - startWy;
      if (tiles[ly]?.[lx]) {
        if (!tiles[ly][lx].walkable) {
          tiles[ly][lx].type = 'stone_floor';
          tiles[ly][lx].walkable = true;
        }
      }
    };

    if (poi.type === 'village') {
      // Sanctuary Shrine in center plaza
      place(poi.wx, poi.wy, 'shrine', { solid: false, interactable: true, label: 'Sanctuary Shrine' });
      // Cozy cottages flanking the plaza
      place(poi.wx - 3, poi.wy - 3, 'cottage', { solid: true });
      place(poi.wx + 3, poi.wy - 3, 'cottage', { solid: true });
      // Warm street lanterns
      place(poi.wx - 2, poi.wy + 2, 'lantern', { solid: true });
      place(poi.wx + 2, poi.wy + 2, 'lantern', { solid: true });
      // Welcome chest & crates
      place(poi.wx - 3, poi.wy + 1, 'chest', { solid: true, interactable: true, label: 'Village Chest' });
      place(poi.wx + 3, poi.wy + 1, 'crate', { solid: true, destructible: true });
      place(poi.wx + 4, poi.wy + 1, 'urn', { solid: true, destructible: true });
      place(poi.wx, poi.wy + 3, 'signpost', { solid: true, interactable: true, label: poi.name });
      // Give starting village a free Vault Key nearby so players discover locks early
      if (poi.id === 'poi_start_village') {
        place(poi.wx - 1, poi.wy + 2, 'gold_pile', { solid: false, interactable: true });
        place(poi.wx + 1, poi.wy + 2, 'potion_pickup', { solid: false, interactable: true });
      }
    } else if (poi.type === 'cave') {
      place(poi.wx, poi.wy - 2, 'cave_arch', { solid: true });
      place(poi.wx - 2, poi.wy - 1, 'rock', { solid: true, destructible: true });
      place(poi.wx + 2, poi.wy - 1, 'rock', { solid: true, destructible: true });
      place(poi.wx, poi.wy, 'chest', { solid: true, interactable: true, label: 'Cave Chest' });
      place(poi.wx - 1, poi.wy + 1, 'crate', { solid: true, destructible: true });
      place(poi.wx + 1, poi.wy + 1, 'gold_pile', { solid: false, interactable: true });
      place(poi.wx + 2, poi.wy + 1, 'key_pickup', { solid: false, interactable: true });
      if (inChunk(poi.wx, poi.wy + 2)) {
        const bDef = WORLD_BIOMES[poi.biome];
        const pack = bDef.enemyPacks[hash2i(seed + 13, poi.wx, poi.wy) % bDef.enemyPacks.length];
        const eid = `en_poi_${poi.id}_0`;
        enemies.push({
          id: eid,
          wx: poi.wx,
          wy: poi.wy + 2,
          leaderId: pack[0],
          pack,
          biome: poi.biome,
          defeated: defeatedSet.has(eid),
        });
      }
    } else if (poi.type === 'ruins') {
      place(poi.wx - 3, poi.wy - 2, 'ruin_pillar', { solid: true });
      place(poi.wx + 3, poi.wy - 2, 'ruin_pillar', { solid: true });
      place(poi.wx - 3, poi.wy + 2, 'ruin_pillar', { solid: true });
      place(poi.wx + 3, poi.wy + 2, 'ruin_pillar', { solid: true });
      place(poi.wx, poi.wy, 'tome', { solid: false, interactable: true, label: 'Skill Tome (+1 SP)' });
      place(poi.wx - 1, poi.wy - 2, 'brazier', { solid: true });
      place(poi.wx + 1, poi.wy - 2, 'brazier', { solid: true });
      place(poi.wx + 2, poi.wy, 'urn', { solid: true, destructible: true });
      if (inChunk(poi.wx, poi.wy + 2)) {
        const bDef = WORLD_BIOMES[poi.biome];
        const pack = bDef.elitePacks[0] || bDef.enemyPacks[0];
        const eid = `en_poi_${poi.id}_0`;
        enemies.push({
          id: eid,
          wx: poi.wx,
          wy: poi.wy + 2,
          leaderId: pack[0],
          pack,
          biome: poi.biome,
          isElite: true,
          defeated: defeatedSet.has(eid),
        });
      }
    } else if (poi.type === 'dungeon') {
      const isBossCitadel = poi.id === 'poi_malakor_citadel';
      place(poi.wx, poi.wy - 3, 'dungeon_gate', { solid: true });
      place(poi.wx - 2, poi.wy - 2, 'brazier', { solid: true });
      place(poi.wx + 2, poi.wy - 2, 'brazier', { solid: true });
      place(poi.wx - 3, poi.wy + 2, 'ruin_pillar', { solid: true });
      place(poi.wx + 3, poi.wy + 2, 'ruin_pillar', { solid: true });
      if (isBossCitadel) {
        place(poi.wx - 2, poi.wy + 3, 'shrine', { solid: false, interactable: true, label: 'Sanctuary Shrine' });
        place(poi.wx + 2, poi.wy + 3, 'locked_chest', { solid: true, interactable: true, label: 'Obsidian Vault' });
        place(poi.wx + 3, poi.wy, 'tome', { solid: false, interactable: true, label: 'Skill Tome (+1 SP)' });
        if (inChunk(poi.wx, poi.wy)) {
          const eid = 'en_malakor_world_boss';
          enemies.push({
            id: eid,
            wx: poi.wx,
            wy: poi.wy,
            leaderId: 'malakor_boss',
            pack: ['malakor_boss'],
            biome: 'volcanic_land',
            isElite: true,
            isBoss: true,
            defeated: defeatedSet.has(eid),
          });
        }
      } else {
        place(poi.wx, poi.wy, 'locked_chest', { solid: true, interactable: true, label: 'Vault Chest' });
        place(poi.wx - 2, poi.wy, 'key_pickup', { solid: false, interactable: true });
        place(poi.wx + 2, poi.wy, 'urn', { solid: true, destructible: true });
        if (inChunk(poi.wx, poi.wy + 2)) {
          const bDef = WORLD_BIOMES[poi.biome];
          const pack = bDef.elitePacks[0] || ['bone_guard', 'goblin_raider'];
          const eid = `en_poi_${poi.id}_0`;
          enemies.push({
            id: eid,
            wx: poi.wx,
            wy: poi.wy + 2,
            leaderId: pack[0],
            pack,
            biome: poi.biome,
            isElite: true,
            defeated: defeatedSet.has(eid),
          });
        }
      }
    } else if (poi.type === 'abandoned') {
      place(poi.wx - 2, poi.wy - 2, 'broken_wall', { solid: true });
      place(poi.wx - 1, poi.wy - 2, 'broken_wall', { solid: true });
      place(poi.wx + 2, poi.wy - 1, 'broken_wall', { solid: true });
      place(poi.wx, poi.wy, hashFloat(seed + 77, poi.wx, poi.wy) > 0.65 ? 'mimic_chest' : 'chest', {
        solid: true,
        interactable: true,
        label: 'Old Chest',
      });
      place(poi.wx - 1, poi.wy + 1, 'crate', { solid: true, destructible: true });
      place(poi.wx + 1, poi.wy + 1, 'urn', { solid: true, destructible: true });
    }
  }

  // Pass 3: Scatter natural trees, rocks, flowers, crystals, reeds & environmental decor
  const rng = mulberry32(hash2i(seed + 257, cx, cy));
  for (let ly = 0; ly < CHUNK_SIZE; ly++) {
    for (let lx = 0; lx < CHUNK_SIZE; lx++) {
      const wx = startWx + lx;
      const wy = startWy + ly;
      const tile = tiles[ly][lx];
      if (!tile.walkable || tile.type === 'path' || tile.type === 'bridge' || tile.isPoiFloor) continue;
      if (occupied.has(`${wx},${wy}`)) continue;
      // Keep immediate spawn pad clear
      if (Math.hypot(wx, wy) < 4.5) continue;

      const bDef = WORLD_BIOMES[tile.biome];
      const r = rng();

      if (r < bDef.treeDensity) {
        addObject({
          id: `${wx},${wy},${bDef.treeType}`,
          wx,
          wy,
          type: bDef.treeType,
          solid: true,
          destructible: true,
        });
      } else if (r < bDef.treeDensity + bDef.rockDensity) {
        addObject({
          id: `${wx},${wy},${bDef.rockType}`,
          wx,
          wy,
          type: bDef.rockType,
          solid: true,
          destructible: true,
        });
      } else if (r < bDef.treeDensity + bDef.rockDensity + bDef.accentDensity) {
        const isSolid = bDef.accentType === 'brazier' || bDef.accentType === 'cactus' || bDef.accentType === 'lantern';
        addObject({
          id: `${wx},${wy},${bDef.accentType}`,
          wx,
          wy,
          type: bDef.accentType,
          solid: isSolid,
          destructible: bDef.accentType === 'cactus',
        });
      } else if (
        bDef.secondaryAccent &&
        bDef.secondaryDensity &&
        r < bDef.treeDensity + bDef.rockDensity + bDef.accentDensity + bDef.secondaryDensity
      ) {
        addObject({
          id: `${wx},${wy},${bDef.secondaryAccent}`,
          wx,
          wy,
          type: bDef.secondaryAccent,
          solid: bDef.secondaryAccent === 'lantern',
          destructible: bDef.secondaryAccent === 'bush',
        });
      }
    }
  }

  // Pass 4: Spawn roaming biome fantasy monsters outside the safe starting area & villages
  const chunkCenterWx = startWx + CHUNK_SIZE / 2;
  const chunkCenterWy = startWy + CHUNK_SIZE / 2;
  const centerDist = Math.hypot(chunkCenterWx, chunkCenterWy);
  const insideVillage = nearbyPois.some(
    (p) => p.type === 'village' && Math.hypot(chunkCenterWx - p.wx, chunkCenterWy - p.wy) < p.radius + 7
  );

  if (centerDist > 16 && !insideVillage) {
    const spawnCount = rng() > 0.35 ? 1 : 0;
    for (let s = 0; s < spawnCount; s++) {
      for (let attempt = 0; attempt < 10; attempt++) {
        const lx = Math.floor(rng() * (CHUNK_SIZE - 2)) + 1;
        const ly = Math.floor(rng() * (CHUNK_SIZE - 2)) + 1;
        const wx = startWx + lx;
        const wy = startWy + ly;
        const t = tiles[ly][lx];
        if (!t.walkable || occupied.has(`${wx},${wy}`) || Math.hypot(wx, wy) < 16) continue;
        const bDef = WORLD_BIOMES[t.biome];
        const useElite = centerDist > 38 && rng() > 0.72 && bDef.elitePacks.length > 0;
        const pool = useElite ? bDef.elitePacks : bDef.enemyPacks;
        const pack = pool[Math.floor(rng() * pool.length)];
        const eid = `en_${cx}_${cy}_${s}`;
        enemies.push({
          id: eid,
          wx,
          wy,
          leaderId: pack[0],
          pack,
          biome: t.biome,
          isElite: useElite,
          defeated: defeatedSet.has(eid),
        });
        break;
      }
    }
  }

  // Dominant biome for quick UI / chunk metadata
  let dominantBiome: WorldBiomeId = 'green_forest';
  let maxCount = -1;
  biomeCounts.forEach((count, b) => {
    if (count > maxCount) {
      maxCount = count;
      dominantBiome = b;
    }
  });

  return {
    cx,
    cy,
    key: chunkKey(cx, cy),
    tiles,
    objects,
    enemies,
    pois: nearbyPois.filter(
      (p) =>
        p.wx >= startWx &&
        p.wx < startWx + CHUNK_SIZE &&
        p.wy >= startWy &&
        p.wy < startWy + CHUNK_SIZE
    ),
    dominantBiome,
    generatedAt: performance.now(),
  };
}
