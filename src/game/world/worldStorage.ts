import { AbilitySystemState } from '../abilities/types';
import { CharacterState } from '../character/types';
import { CraftingSystemState } from '../crafting/types';
import { EquipmentState, GameRunStats, HeroStats, InventoryItem } from '../types';
import { ChunkDelta, DiscoveredPoi, WorldBiomeId } from './types';

export const OPEN_WORLD_SAVE_KEY = 'emberdeep_openworld_v1';

export interface OpenWorldSavePayload {
  version: 2;
  seed: number;
  seedLabel: string;
  playerX: number;
  playerY: number;
  playerFacing: 'left' | 'right' | 'up' | 'down';
  discoveredChunks: string[];
  discoveredBiomes: WorldBiomeId[];
  discoveredPois: DiscoveredPoi[];
  deltas: Record<string, ChunkDelta>;
  hero: HeroStats;
  character?: CharacterState;
  abilities?: AbilitySystemState;
  crafting?: CraftingSystemState;
  equipment: EquipmentState;
  inventory: InventoryItem[];
  unlockedSkills: string[];
  stats: GameRunStats;
  savedAt: number;
}

export function saveOpenWorld(payload: OpenWorldSavePayload): void {
  try {
    localStorage.setItem(OPEN_WORLD_SAVE_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage quota limits cleanly
  }
}

export function loadOpenWorld(): OpenWorldSavePayload | null {
  try {
    const raw = localStorage.getItem(OPEN_WORLD_SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as OpenWorldSavePayload;
    if (!parsed || parsed.version !== 2 || typeof parsed.seed !== 'number') return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearOpenWorldSave(): void {
  try {
    localStorage.removeItem(OPEN_WORLD_SAVE_KEY);
  } catch {
    // ignore
  }
}
