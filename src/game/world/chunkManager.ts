import { chunkKey, generateChunk, worldToChunk } from './chunkGenerator';
import {
  ChunkDelta,
  WorldChunk,
  WorldEnemy,
  WorldObject,
  WorldPoi,
  WorldStats,
  WorldTile,
} from './types';

export const LOAD_RADIUS = 2; // 5x5 active chunks (80x80 tiles around player)
export const UNLOAD_RADIUS = 4; // unload chunks farther than 4 chunks away

/**
 * Manages active open-world chunks:
 * - Generates chunks strictly once while loaded (prevents duplicate generation)
 * - Unloads distant chunks to bound memory usage
 * - Reloads evicted chunks deterministically from seed + persisted deltas
 */
export class ChunkManager {
  public seed: number;
  private chunks = new Map<string, WorldChunk>();
  private deltas = new Map<string, ChunkDelta>();
  private totalGenerated = 0;
  private unloadedCount = 0;

  constructor(seed: number, initialDeltas?: Record<string, ChunkDelta>) {
    this.seed = seed;
    if (initialDeltas) {
      for (const [k, d] of Object.entries(initialDeltas)) {
        this.deltas.set(k, {
          removedObjects: [...(d.removedObjects || [])],
          openedObjects: [...(d.openedObjects || [])],
          defeatedEnemies: [...(d.defeatedEnemies || [])],
        });
      }
    }
  }

  public reset(seed: number, initialDeltas?: Record<string, ChunkDelta>): void {
    this.seed = seed;
    this.chunks.clear();
    this.deltas.clear();
    this.totalGenerated = 0;
    this.unloadedCount = 0;
    if (initialDeltas) {
      for (const [k, d] of Object.entries(initialDeltas)) {
        this.deltas.set(k, {
          removedObjects: [...(d.removedObjects || [])],
          openedObjects: [...(d.openedObjects || [])],
          defeatedEnemies: [...(d.defeatedEnemies || [])],
        });
      }
    }
  }

  public getChunk(cx: number, cy: number): WorldChunk | undefined {
    return this.chunks.get(chunkKey(cx, cy));
  }

  public getOrLoadChunk(cx: number, cy: number): WorldChunk {
    const key = chunkKey(cx, cy);
    const existing = this.chunks.get(key);
    if (existing) return existing;
    const chunk = generateChunk(this.seed, cx, cy, this.deltas.get(key));
    this.chunks.set(key, chunk);
    this.totalGenerated += 1;
    return chunk;
  }

  /**
   * Ensures all chunks within LOAD_RADIUS of (heroX, heroY) are loaded, and unloads
   * distant chunks beyond UNLOAD_RADIUS to control memory usage.
   */
  public ensureAround(heroX: number, heroY: number): { changed: boolean; loaded: WorldChunk[] } {
    const { cx: hcx, cy: hcy } = worldToChunk(Math.round(heroX), Math.round(heroY));
    let changed = false;

    for (let dy = -LOAD_RADIUS; dy <= LOAD_RADIUS; dy++) {
      for (let dx = -LOAD_RADIUS; dx <= LOAD_RADIUS; dx++) {
        const key = chunkKey(hcx + dx, hcy + dy);
        if (!this.chunks.has(key)) {
          this.getOrLoadChunk(hcx + dx, hcy + dy);
          changed = true;
        }
      }
    }

    for (const [key, ch] of this.chunks.entries()) {
      if (Math.abs(ch.cx - hcx) > UNLOAD_RADIUS || Math.abs(ch.cy - hcy) > UNLOAD_RADIUS) {
        this.chunks.delete(key);
        this.unloadedCount += 1;
        changed = true;
      }
    }

    return { changed, loaded: Array.from(this.chunks.values()) };
  }

  public getLoadedChunks(): WorldChunk[] {
    return Array.from(this.chunks.values());
  }

  public getTile(wx: number, wy: number): WorldTile | null {
    const { cx, cy, lx, ly } = worldToChunk(wx, wy);
    const ch = this.chunks.get(chunkKey(cx, cy));
    if (!ch) return null;
    return ch.tiles[ly]?.[lx] ?? null;
  }

  public getObjectAt(wx: number, wy: number): WorldObject | null {
    const { cx, cy } = worldToChunk(wx, wy);
    const ch = this.chunks.get(chunkKey(cx, cy));
    if (!ch) return null;
    return ch.objects.find((o) => o.wx === wx && o.wy === wy && !o.removed) ?? null;
  }

  public getEnemyAt(wx: number, wy: number): WorldEnemy | null {
    const { cx, cy } = worldToChunk(wx, wy);
    const ch = this.chunks.get(chunkKey(cx, cy));
    if (!ch) return null;
    return (
      ch.enemies.find((e) => {
        if (e.defeated) return false;
        if (e.isBoss) return Math.abs(e.wx - wx) <= 1 && Math.abs(e.wy - wy) <= 1;
        return e.wx === wx && e.wy === wy;
      }) ?? null
    );
  }

  public getPoiAt(wx: number, wy: number): WorldPoi | null {
    for (const ch of this.chunks.values()) {
      for (const poi of ch.pois) {
        if (Math.hypot(wx - poi.wx, wy - poi.wy) <= poi.radius) {
          return poi;
        }
      }
    }
    return null;
  }

  public isWalkable(wx: number, wy: number): boolean {
    const tile = this.getTile(wx, wy);
    if (!tile || !tile.walkable) return false;
    const obj = this.getObjectAt(wx, wy);
    if (obj && obj.solid) return false;
    return true;
  }

  private getOrCreateDelta(key: string): ChunkDelta {
    let d = this.deltas.get(key);
    if (!d) {
      d = { removedObjects: [], openedObjects: [], defeatedEnemies: [] };
      this.deltas.set(key, d);
    }
    return d;
  }

  public markObjectRemoved(obj: WorldObject): void {
    obj.removed = true;
    const { cx, cy } = worldToChunk(obj.wx, obj.wy);
    const key = chunkKey(cx, cy);
    const d = this.getOrCreateDelta(key);
    if (!d.removedObjects.includes(obj.id)) d.removedObjects.push(obj.id);
  }

  public markObjectOpened(obj: WorldObject): void {
    obj.opened = true;
    const { cx, cy } = worldToChunk(obj.wx, obj.wy);
    const key = chunkKey(cx, cy);
    const d = this.getOrCreateDelta(key);
    if (!d.openedObjects.includes(obj.id)) d.openedObjects.push(obj.id);
  }

  public markEnemyDefeated(enemyId: string, wx: number, wy: number): void {
    const { cx, cy } = worldToChunk(wx, wy);
    const key = chunkKey(cx, cy);
    const ch = this.chunks.get(key);
    if (ch) {
      const target = ch.enemies.find((e) => e.id === enemyId);
      if (target) target.defeated = true;
    }
    const d = this.getOrCreateDelta(key);
    if (!d.defeatedEnemies.includes(enemyId)) d.defeatedEnemies.push(enemyId);
  }

  public exportDeltas(): Record<string, ChunkDelta> {
    const out: Record<string, ChunkDelta> = {};
    for (const [k, d] of this.deltas.entries()) {
      if (
        d.removedObjects.length > 0 ||
        d.openedObjects.length > 0 ||
        d.defeatedEnemies.length > 0
      ) {
        out[k] = {
          removedObjects: [...d.removedObjects],
          openedObjects: [...d.openedObjects],
          defeatedEnemies: [...d.defeatedEnemies],
        };
      }
    }
    return out;
  }

  public getStats(): WorldStats {
    return {
      activeChunks: this.chunks.size,
      totalGenerated: this.totalGenerated,
      unloadedCount: this.unloadedCount,
    };
  }
}
