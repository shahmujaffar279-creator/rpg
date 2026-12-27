import { EnemyId } from '../types';

export const CHUNK_SIZE = 16;

export type WorldBiomeId =
  | 'green_forest'
  | 'dark_forest'
  | 'snow_mountains'
  | 'desert'
  | 'volcanic_land'
  | 'crystal_valley'
  | 'swamp'
  | 'ancient_kingdom';

export type WorldTileType =
  | 'grass'
  | 'grass_alt'
  | 'dirt'
  | 'path'
  | 'water'
  | 'shallow_water'
  | 'lava'
  | 'bridge'
  | 'stone_floor'
  | 'ruin_floor'
  | 'cliff';

export type WorldObjectType =
  | 'tree'
  | 'dark_tree'
  | 'pine_tree'
  | 'palm_tree'
  | 'dead_tree'
  | 'crystal_tree'
  | 'rock'
  | 'snow_rock'
  | 'magma_rock'
  | 'crystal_cluster'
  | 'bush'
  | 'flower'
  | 'reeds'
  | 'cactus'
  | 'ruin_pillar'
  | 'broken_wall'
  | 'cottage'
  | 'lantern'
  | 'brazier'
  | 'shrine'
  | 'chest'
  | 'locked_chest'
  | 'mimic_chest'
  | 'tome'
  | 'crate'
  | 'urn'
  | 'key_pickup'
  | 'gold_pile'
  | 'potion_pickup'
  | 'cave_arch'
  | 'dungeon_gate'
  | 'signpost';

export type PoiType =
  | 'village'
  | 'cave'
  | 'ruins'
  | 'dungeon'
  | 'abandoned';

export interface WorldTile {
  type: WorldTileType;
  biome: WorldBiomeId;
  blendBiome?: WorldBiomeId;
  elevation: number;
  moisture: number;
  decorSeed: number;
  walkable: boolean;
  isPoiFloor?: boolean;
}

export interface WorldObject {
  id: string; // deterministic: `${wx},${wy},${type}`
  wx: number;
  wy: number;
  type: WorldObjectType;
  solid: boolean;
  destructible?: boolean;
  interactable?: boolean;
  opened?: boolean;
  removed?: boolean;
  label?: string;
}

export interface WorldEnemy {
  id: string; // deterministic: `en_${cx}_${cy}_${slot}`
  wx: number;
  wy: number;
  leaderId: EnemyId;
  pack: EnemyId[];
  biome: WorldBiomeId;
  isElite?: boolean;
  isBoss?: boolean;
  defeated?: boolean;
}

export interface WorldPoi {
  id: string; // deterministic: `poi_${rx}_${ry}`
  type: PoiType;
  name: string;
  biome: WorldBiomeId;
  wx: number; // world center x
  wy: number; // world center y
  radius: number;
  description: string;
}

export interface WorldChunk {
  cx: number;
  cy: number;
  key: string;
  tiles: WorldTile[][]; // [localY][localX]
  objects: WorldObject[];
  enemies: WorldEnemy[];
  pois: WorldPoi[];
  dominantBiome: WorldBiomeId;
  generatedAt: number;
}

export interface ChunkDelta {
  removedObjects: string[];
  openedObjects: string[];
  defeatedEnemies: string[];
}

export interface WorldStats {
  activeChunks: number;
  totalGenerated: number;
  unloadedCount: number;
}

export interface DiscoveredPoi {
  id: string;
  type: PoiType;
  name: string;
  biome: WorldBiomeId;
  wx: number;
  wy: number;
}
