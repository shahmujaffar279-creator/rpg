import { EnemyId } from '../types';
import { fbm2D, warpedFbm2D } from './noise';
import { WorldBiomeId, WorldObjectType } from './types';

export type WeatherKind =
  | 'petals'
  | 'fireflies'
  | 'snow'
  | 'sand'
  | 'embers'
  | 'crystals'
  | 'spores'
  | 'sunmotes';

export interface BiomeDefinition {
  id: WorldBiomeId;
  name: string;
  subtitle: string;
  dangerTier: 1 | 2 | 3 | 4;
  musicTrack: 'crypt' | 'catacomb' | 'reliquary' | 'sanctum';
  weather: WeatherKind;
  weatherColor: string;
  ambientTint: string;
  // Anime pixel-art terrain palette (cel-shaded daylight/twilight harmonies)
  grassA: string;
  grassB: string;
  grassHighlight: string;
  grassShadow: string;
  dirt: string;
  pathA: string;
  pathB: string;
  pathBorder: string;
  waterDeep: string;
  waterShallow: string;
  waterFoam: string;
  cliffTop: string;
  cliffFace: string;
  cliffTrim: string;
  stoneFloor: string;
  ruinFloor: string;
  mapColor: string;
  // Generation parameters
  treeType: WorldObjectType;
  treeDensity: number;
  rockType: WorldObjectType;
  rockDensity: number;
  accentType: WorldObjectType;
  accentDensity: number;
  secondaryAccent?: WorldObjectType;
  secondaryDensity?: number;
  hasLava?: boolean;
  waterThreshold: number;
  // Combat encounters
  enemyPacks: EnemyId[][];
  elitePacks: EnemyId[][];
  floorScale: number; // loot & enemy level scaling equivalent
}

export const WORLD_BIOMES: Record<WorldBiomeId, BiomeDefinition> = {
  green_forest: {
    id: 'green_forest',
    name: 'Green Forest',
    subtitle: 'Sunlit Meadow Sanctuary',
    dangerTier: 1,
    musicTrack: 'crypt',
    weather: 'petals',
    weatherColor: '#ffd4e6',
    ambientTint: 'rgba(255, 244, 210, 0.04)',
    grassA: '#64ad54',
    grassB: '#599e4b',
    grassHighlight: '#88cc68',
    grassShadow: '#3f783b',
    dirt: '#b08b63',
    pathA: '#d9be92',
    pathB: '#c9a97c',
    pathBorder: '#9e7d54',
    waterDeep: '#337cb5',
    waterShallow: '#58b4e3',
    waterFoam: '#d9f6ff',
    cliffTop: '#7c8f73',
    cliffFace: '#5d5b66',
    cliffTrim: '#88a871',
    stoneFloor: '#b5b8c2',
    ruinFloor: '#8c968d',
    mapColor: '#67b357',
    treeType: 'tree',
    treeDensity: 0.14,
    rockType: 'rock',
    rockDensity: 0.032,
    accentType: 'flower',
    accentDensity: 0.09,
    secondaryAccent: 'bush',
    secondaryDensity: 0.055,
    waterThreshold: 0.24,
    floorScale: 0,
    enemyPacks: [
      ['moss_slime', 'moss_slime'],
      ['goblin_raider'],
      ['cave_bat', 'moss_slime'],
    ],
    elitePacks: [['bone_guard', 'goblin_raider']],
  },

  dark_forest: {
    id: 'dark_forest',
    name: 'Dark Forest',
    subtitle: 'Twilight Whispering Woods',
    dangerTier: 2,
    musicTrack: 'crypt',
    weather: 'fireflies',
    weatherColor: '#caff7a',
    ambientTint: 'rgba(28, 36, 72, 0.16)',
    grassA: '#2f524c',
    grassB: '#284542',
    grassHighlight: '#457569',
    grassShadow: '#1b3033',
    dirt: '#473e45',
    pathA: '#5f5b69',
    pathB: '#524e5c',
    pathBorder: '#3b3745',
    waterDeep: '#203b59',
    waterShallow: '#315b7d',
    waterFoam: '#8ecae6',
    cliffTop: '#3e4259',
    cliffFace: '#29293b',
    cliffTrim: '#5c6680',
    stoneFloor: '#545569',
    ruinFloor: '#3e4454',
    mapColor: '#315750',
    treeType: 'dark_tree',
    treeDensity: 0.22,
    rockType: 'rock',
    rockDensity: 0.04,
    accentType: 'bush',
    accentDensity: 0.07,
    secondaryAccent: 'reeds',
    secondaryDensity: 0.03,
    waterThreshold: 0.25,
    floorScale: 1,
    enemyPacks: [
      ['shadow_hound', 'cave_bat'],
      ['bone_guard', 'cave_bat'],
      ['ghoul_stalker'],
    ],
    elitePacks: [['shadow_cultist', 'shadow_hound']],
  },

  snow_mountains: {
    id: 'snow_mountains',
    name: 'Snow Mountains',
    subtitle: 'Frostpeak Highlands',
    dangerTier: 3,
    musicTrack: 'reliquary',
    weather: 'snow',
    weatherColor: '#f0faff',
    ambientTint: 'rgba(182, 224, 255, 0.07)',
    grassA: '#dbeaf5',
    grassB: '#c9dceb',
    grassHighlight: '#f5fbff',
    grassShadow: '#9db7cf',
    dirt: '#8fa3b5',
    pathA: '#b4c6d9',
    pathB: '#a1b5c9',
    pathBorder: '#7c93ab',
    waterDeep: '#2e689c',
    waterShallow: '#68b7e3',
    waterFoam: '#f2fcff',
    cliffTop: '#e3effa',
    cliffFace: '#5e738f',
    cliffTrim: '#a8cbe8',
    stoneFloor: '#9db0c7',
    ruinFloor: '#7f93ab',
    mapColor: '#d9ebf7',
    treeType: 'pine_tree',
    treeDensity: 0.14,
    rockType: 'snow_rock',
    rockDensity: 0.065,
    accentType: 'bush',
    accentDensity: 0.02,
    waterThreshold: 0.22,
    floorScale: 2,
    enemyPacks: [
      ['frost_wisp', 'frost_wisp'],
      ['skeleton_archer', 'frost_wisp'],
    ],
    elitePacks: [['ice_drake', 'frost_wisp']],
  },

  desert: {
    id: 'desert',
    name: 'Desert',
    subtitle: 'Sunstone Golden Dunes',
    dangerTier: 2,
    musicTrack: 'catacomb',
    weather: 'sand',
    weatherColor: '#ffe0a1',
    ambientTint: 'rgba(255, 210, 128, 0.08)',
    grassA: '#e3bd7b',
    grassB: '#d6ac69',
    grassHighlight: '#f7d99c',
    grassShadow: '#b08446',
    dirt: '#c29055',
    pathA: '#edd2a1',
    pathB: '#e0be86',
    pathBorder: '#b88c52',
    waterDeep: '#2a859e',
    waterShallow: '#4cc0c9',
    waterFoam: '#dcfaff',
    cliffTop: '#d49d61',
    cliffFace: '#8f5d38',
    cliffTrim: '#e8bc84',
    stoneFloor: '#cfbb9b',
    ruinFloor: '#b59a72',
    mapColor: '#e3bc78',
    treeType: 'palm_tree',
    treeDensity: 0.035,
    rockType: 'rock',
    rockDensity: 0.045,
    accentType: 'cactus',
    accentDensity: 0.055,
    secondaryAccent: 'bush',
    secondaryDensity: 0.015,
    waterThreshold: 0.18,
    floorScale: 1,
    enemyPacks: [
      ['goblin_raider', 'goblin_raider'],
      ['crypt_spider', 'skeleton_archer'],
      ['bone_guard', 'ember_imp'],
    ],
    elitePacks: [['stone_golem', 'ember_imp']],
  },

  volcanic_land: {
    id: 'volcanic_land',
    name: 'Volcanic Land',
    subtitle: 'Ashen Caldera Wastes',
    dangerTier: 4,
    musicTrack: 'sanctum',
    weather: 'embers',
    weatherColor: '#ff7b3b',
    ambientTint: 'rgba(92, 22, 16, 0.16)',
    grassA: '#45353d',
    grassB: '#382a32',
    grassHighlight: '#614a52',
    grassShadow: '#241a21',
    dirt: '#5c3c36',
    pathA: '#6b4c45',
    pathB: '#593e38',
    pathBorder: '#3b2826',
    waterDeep: '#c93822',
    waterShallow: '#ff7a29',
    waterFoam: '#ffe57a',
    cliffTop: '#543c40',
    cliffFace: '#2e2026',
    cliffTrim: '#b84930',
    stoneFloor: '#54464d',
    ruinFloor: '#403139',
    mapColor: '#6e342d',
    treeType: 'dead_tree',
    treeDensity: 0.06,
    rockType: 'magma_rock',
    rockDensity: 0.085,
    accentType: 'brazier',
    accentDensity: 0.008,
    hasLava: true,
    waterThreshold: 0.25,
    floorScale: 3,
    enemyPacks: [
      ['ember_imp', 'ember_imp'],
      ['shadow_cultist', 'ember_imp'],
    ],
    elitePacks: [
      ['stone_golem', 'ember_imp'],
      ['spectral_knight', 'shadow_cultist'],
    ],
  },

  crystal_valley: {
    id: 'crystal_valley',
    name: 'Crystal Valley',
    subtitle: 'Prismbloom Sanctum',
    dangerTier: 3,
    musicTrack: 'reliquary',
    weather: 'crystals',
    weatherColor: '#b3f5ff',
    ambientTint: 'rgba(138, 128, 255, 0.09)',
    grassA: '#4a5a8c',
    grassB: '#3f4e7d',
    grassHighlight: '#7385bd',
    grassShadow: '#2c355c',
    dirt: '#615d8f',
    pathA: '#9eb2db',
    pathB: '#859bc9',
    pathBorder: '#5f73a3',
    waterDeep: '#4852a8',
    waterShallow: '#71d6f7',
    waterFoam: '#f0fdff',
    cliffTop: '#8894c9',
    cliffFace: '#484a7d',
    cliffTrim: '#94f0ff',
    stoneFloor: '#96a5d1',
    ruinFloor: '#6b78a8',
    mapColor: '#6f85cc',
    treeType: 'crystal_tree',
    treeDensity: 0.12,
    rockType: 'crystal_cluster',
    rockDensity: 0.075,
    accentType: 'flower',
    accentDensity: 0.06,
    waterThreshold: 0.24,
    floorScale: 2,
    enemyPacks: [
      ['frost_wisp', 'shadow_cultist'],
      ['spectral_knight'],
    ],
    elitePacks: [['spectral_knight', 'frost_wisp']],
  },

  swamp: {
    id: 'swamp',
    name: 'Swamp',
    subtitle: 'Mireveil Marshlands',
    dangerTier: 2,
    musicTrack: 'crypt',
    weather: 'spores',
    weatherColor: '#9cf59b',
    ambientTint: 'rgba(32, 68, 52, 0.13)',
    grassA: '#4d734b',
    grassB: '#426641',
    grassHighlight: '#6b9661',
    grassShadow: '#2f4a32',
    dirt: '#544a3b',
    pathA: '#85775c',
    pathB: '#73664f',
    pathBorder: '#4f4636',
    waterDeep: '#2e594d',
    waterShallow: '#48826a',
    waterFoam: '#a1e3bd',
    cliffTop: '#586954',
    cliffFace: '#384038',
    cliffTrim: '#6f8c66',
    stoneFloor: '#6e7569',
    ruinFloor: '#52594e',
    mapColor: '#4c754d',
    treeType: 'dead_tree',
    treeDensity: 0.11,
    rockType: 'rock',
    rockDensity: 0.03,
    accentType: 'reeds',
    accentDensity: 0.11,
    secondaryAccent: 'bush',
    secondaryDensity: 0.04,
    waterThreshold: 0.34,
    floorScale: 1,
    enemyPacks: [
      ['moss_slime', 'crypt_spider'],
      ['ghoul_stalker', 'moss_slime'],
      ['crypt_spider', 'cave_bat'],
    ],
    elitePacks: [['ghoul_stalker', 'crypt_spider']],
  },

  ancient_kingdom: {
    id: 'ancient_kingdom',
    name: 'Ancient Kingdom',
    subtitle: 'Suncrest Fallen Capital',
    dangerTier: 3,
    musicTrack: 'catacomb',
    weather: 'sunmotes',
    weatherColor: '#ffeba3',
    ambientTint: 'rgba(255, 224, 150, 0.06)',
    grassA: '#7ea863',
    grassB: '#709957',
    grassHighlight: '#a5cc82',
    grassShadow: '#517340',
    dirt: '#b8a895',
    pathA: '#e3d9c8',
    pathB: '#cfc2ad',
    pathBorder: '#a3927c',
    waterDeep: '#356ea8',
    waterShallow: '#68b0e3',
    waterFoam: '#eef9ff',
    cliffTop: '#d4ccb8',
    cliffFace: '#7a7582',
    cliffTrim: '#e8c474',
    stoneFloor: '#e3ddd0',
    ruinFloor: '#c4bcae',
    mapColor: '#d9ccb2',
    treeType: 'tree',
    treeDensity: 0.06,
    rockType: 'ruin_pillar',
    rockDensity: 0.055,
    accentType: 'flower',
    accentDensity: 0.065,
    secondaryAccent: 'lantern',
    secondaryDensity: 0.012,
    waterThreshold: 0.21,
    floorScale: 2,
    enemyPacks: [
      ['bone_guard', 'skeleton_archer'],
      ['shadow_cultist', 'bone_guard'],
    ],
    elitePacks: [['spectral_knight', 'skeleton_archer']],
  },
};

export const ALL_BIOME_IDS: WorldBiomeId[] = Object.keys(WORLD_BIOMES) as WorldBiomeId[];

export interface BiomeSample {
  biome: WorldBiomeId;
  elevation: number;
  moisture: number;
  temperature: number;
  weirdness: number;
}

/**
 * Deterministic biome climate sampler.
 * Guarantees a lush, safe Green Forest sanctuary around (0, 0) while arranging all
 * 8 distinct biomes organically across reachable distances (~25–60 tiles from origin).
 */
export function sampleBiome(seed: number, wx: number, wy: number): BiomeSample {
  const distFromOrigin = Math.hypot(wx, wy);

  const elevation = fbm2D(seed + 11, wx * 0.028, wy * 0.028, 4);
  const moisture = warpedFbm2D(seed + 29, wx, wy, 0.024);
  const temperature = warpedFbm2D(seed + 71, wx, wy, 0.022);
  const weirdness = fbm2D(seed + 131, wx * 0.02, wy * 0.02, 3);

  // Safe beginner starting zone around origin (0, 0)
  if (distFromOrigin < 15) {
    return {
      biome: 'green_forest',
      elevation: Math.max(0.45, elevation),
      moisture,
      temperature: 0.55,
      weirdness: 0.4,
    };
  }

  // Bias biome diversity smoothly with directional sectors + organic noise so players
  // naturally find all 8 biomes within a fun exploration radius without jarring straight walls
  const angle = Math.atan2(wy, wx); // -PI..PI
  const tempBias = Math.sin(angle + (seed % 7) * 0.45) * 0.22;
  const moistBias = Math.cos(angle - (seed % 5) * 0.35) * 0.22;

  const t = Math.max(0, Math.min(1, temperature + tempBias));
  const m = Math.max(0, Math.min(1, moisture + moistBias));

  // Ancient Kingdom ruins & crystal valleys emerge in distinct scenic pockets
  if (distFromOrigin > 20 && weirdness > 0.67 && t > 0.32 && t < 0.72) {
    return { biome: 'ancient_kingdom', elevation, moisture: m, temperature: t, weirdness };
  }
  if (distFromOrigin > 22 && weirdness < 0.31 && m > 0.42) {
    return { biome: 'crystal_valley', elevation, moisture: m, temperature: t, weirdness };
  }

  // Cold region
  if (t < 0.32) {
    return { biome: 'snow_mountains', elevation, moisture: m, temperature: t, weirdness };
  }

  // Hot region
  if (t > 0.69) {
    if (m < 0.46) {
      return { biome: 'desert', elevation, moisture: m, temperature: t, weirdness };
    }
    return { biome: 'volcanic_land', elevation, moisture: m, temperature: t, weirdness };
  }

  // Temperate region
  if (m > 0.65) {
    return { biome: 'swamp', elevation, moisture: m, temperature: t, weirdness };
  }
  if (m < 0.38) {
    return { biome: 'dark_forest', elevation, moisture: m, temperature: t, weirdness };
  }

  return { biome: 'green_forest', elevation, moisture: m, temperature: t, weirdness };
}
