import { ENEMY_DEFS, FLOOR_META, nextUid } from './data';
import {
  DungeonFloor,
  DungeonRoom,
  EnemyId,
  MapEnemy,
  MapProp,
  TileType,
} from './types';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function makeEmptyGrid<T>(w: number, h: number, val: T): T[][] {
  return Array.from({ length: h }, () => Array.from({ length: w }, () => val));
}

function carveRect(tiles: TileType[][], x: number, y: number, w: number, h: number, tile: TileType = 'floor'): void {
  for (let yy = y; yy < y + h; yy++) {
    for (let xx = x; xx < x + w; xx++) {
      if (yy > 0 && yy < tiles.length - 1 && xx > 0 && xx < tiles[0].length - 1) {
        tiles[yy][xx] = tile;
      }
    }
  }
}

function carveCorridor(tiles: TileType[][], x1: number, y1: number, x2: number, y2: number): void {
  let x = x1;
  let y = y1;
  const horizontalFirst = Math.random() > 0.5;
  if (horizontalFirst) {
    while (x !== x2) {
      if (tiles[y][x] === 'void' || tiles[y][x] === 'wall') tiles[y][x] = 'floor';
      if (y + 1 < tiles.length - 1 && (tiles[y + 1][x] === 'void' || tiles[y + 1][x] === 'wall')) {
        tiles[y + 1][x] = 'floor_alt';
      }
      x += x < x2 ? 1 : -1;
    }
    while (y !== y2) {
      if (tiles[y][x] === 'void' || tiles[y][x] === 'wall') tiles[y][x] = 'floor';
      if (x + 1 < tiles[0].length - 1 && (tiles[y][x + 1] === 'void' || tiles[y][x + 1] === 'wall')) {
        tiles[y][x + 1] = 'floor_alt';
      }
      y += y < y2 ? 1 : -1;
    }
  } else {
    while (y !== y2) {
      if (tiles[y][x] === 'void' || tiles[y][x] === 'wall') tiles[y][x] = 'floor';
      if (x + 1 < tiles[0].length - 1 && (tiles[y][x + 1] === 'void' || tiles[y][x + 1] === 'wall')) {
        tiles[y][x + 1] = 'floor_alt';
      }
      y += y < y2 ? 1 : -1;
    }
    while (x !== x2) {
      if (tiles[y][x] === 'void' || tiles[y][x] === 'wall') tiles[y][x] = 'floor';
      if (y + 1 < tiles.length - 1 && (tiles[y + 1][x] === 'void' || tiles[y + 1][x] === 'wall')) {
        tiles[y + 1][x] = 'floor_alt';
      }
      x += x < x2 ? 1 : -1;
    }
  }
}

function wrapWalls(tiles: TileType[][]): void {
  const h = tiles.length;
  const w = tiles[0].length;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (tiles[y][x] !== 'void') continue;
      let touchesFloor = false;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const ny = y + dy;
          const nx = x + dx;
          if (ny >= 0 && ny < h && nx >= 0 && nx < w) {
            const t = tiles[ny][nx];
            if (t !== 'void' && t !== 'wall') {
              touchesFloor = true;
            }
          }
        }
      }
      if (touchesFloor) tiles[y][x] = 'wall';
    }
  }
}

function overlaps(a: DungeonRoom, b: DungeonRoom, pad = 2): boolean {
  return !(
    a.x + a.w + pad < b.x ||
    b.x + b.w + pad < a.x ||
    a.y + a.h + pad < b.y ||
    b.y + b.h + pad < a.y
  );
}

function pickPack(floorIndex: number, isElite = false): EnemyId[] {
  if (floorIndex === 0) {
    if (isElite) return ['bone_guard', 'goblin_raider', 'moss_slime'];
    const packs: EnemyId[][] = [
      ['moss_slime', 'moss_slime'],
      ['cave_bat', 'moss_slime'],
      ['goblin_raider'],
      ['goblin_raider', 'cave_bat'],
      ['bone_guard'],
      ['shadow_hound', 'cave_bat'],
    ];
    return packs[randInt(0, packs.length - 1)];
  }
  if (floorIndex === 1) {
    if (isElite) return ['stone_golem', 'ember_imp'];
    const packs: EnemyId[][] = [
      ['crypt_spider', 'cave_bat'],
      ['ember_imp', 'ember_imp'],
      ['skeleton_archer', 'bone_guard'],
      ['ghoul_stalker', 'crypt_spider'],
      ['shadow_hound', 'skeleton_archer'],
    ];
    return packs[randInt(0, packs.length - 1)];
  }
  // Floor 2: Frostveil Reliquary
  if (isElite) {
    return Math.random() > 0.5 ? ['ice_drake', 'frost_wisp'] : ['spectral_knight', 'shadow_cultist'];
  }
  const packs: EnemyId[][] = [
    ['frost_wisp', 'frost_wisp'],
    ['skeleton_archer', 'frost_wisp'],
    ['ghoul_stalker', 'shadow_cultist'],
    ['shadow_cultist', 'frost_wisp'],
  ];
  return packs[randInt(0, packs.length - 1)];
}

function createSanctumFloor(): DungeonFloor {
  const meta = FLOOR_META[3];
  const w = 34;
  const h = 38;
  const tiles = makeEmptyGrid<TileType>(w, h, 'void');
  const explored = makeEmptyGrid<boolean>(w, h, false);
  const visible = makeEmptyGrid<boolean>(w, h, false);
  const props: MapProp[] = [];
  const enemies: MapEnemy[] = [];

  // Entry hall (bottom)
  const entry: DungeonRoom = { x: 12, y: 29, w: 10, h: 6, cx: 17, cy: 32, tag: 'start' };
  carveRect(tiles, entry.x, entry.y, entry.w, entry.h, 'floor');

  // Sanctuary approach hall
  const mid: DungeonRoom = { x: 11, y: 19, w: 12, h: 7, cx: 17, cy: 22, tag: 'shrine' };
  carveRect(tiles, mid.x, mid.y, mid.w, mid.h, 'floor');

  // Boss Throne Arena (top)
  const boss: DungeonRoom = { x: 7, y: 4, w: 20, h: 12, cx: 17, cy: 9, tag: 'boss' };
  carveRect(tiles, boss.x, boss.y, boss.w, boss.h, 'floor');

  // Grand crimson carpet corridor
  carveRect(tiles, 15, 16, 4, 14, 'floor');
  for (let y = 8; y <= 33; y++) {
    tiles[y][16] = 'rug';
    tiles[y][17] = 'rug';
  }

  // Magma fissures & boss runes
  for (const [rx, ry] of [
    [9, 6], [10, 6], [23, 6], [24, 6],
    [9, 13], [10, 13], [23, 13], [24, 13],
    [12, 21], [21, 21],
  ]) {
    tiles[ry][rx] = 'hazard_decor';
  }
  for (let x = 14; x <= 19; x++) {
    tiles[7][x] = 'rune_floor';
    tiles[11][x] = 'rune_floor';
  }
  tiles[8][14] = 'rune_floor'; tiles[9][14] = 'rune_floor'; tiles[10][14] = 'rune_floor';
  tiles[8][19] = 'rune_floor'; tiles[9][19] = 'rune_floor'; tiles[10][19] = 'rune_floor';

  // Pillars
  for (const [px, py] of [
    [11, 7], [22, 7], [11, 12], [22, 12],
    [13, 20], [20, 20], [13, 24], [20, 24],
  ]) {
    tiles[py][px] = 'pillar';
  }

  wrapWalls(tiles);

  // Braziers lining the carpet
  for (const [bx, by] of [
    [14, 29], [19, 29], [14, 25], [19, 25],
    [14, 17], [19, 17], [12, 9], [21, 9],
  ]) {
    props.push({ id: nextUid('prop'), x: bx, y: by, type: 'brazier' });
  }

  // Stairs back up
  const stairsUp = { x: 16, y: 33 };
  tiles[stairsUp.y][stairsUp.x] = 'stairs_up';

  // Sanctuary shrine
  const shrinePos = { x: 13, y: 22 };
  tiles[shrinePos.y][shrinePos.x] = 'shrine';

  // Final Ancient Skill Tome on right alcove of mid hall
  props.push({ id: nextUid('tome'), x: 20, y: 22, type: 'tome' });

  // Bonus mythic chests before the boss
  props.push({ id: nextUid('chest'), x: 12, y: 24, type: 'chest' });
  props.push({ id: nextUid('chest'), x: 21, y: 24, type: 'chest' });

  // Two elite obsidian guards flanking approach
  enemies.push({
    id: nextUid('mob'),
    x: 15,
    y: 19,
    leaderId: 'spectral_knight',
    pack: ['spectral_knight', 'shadow_cultist'],
    patrolOriginX: 15,
    patrolOriginY: 19,
    isElite: true,
  });
  enemies.push({
    id: nextUid('mob'),
    x: 19,
    y: 19,
    leaderId: 'stone_golem',
    pack: ['stone_golem', 'ember_imp'],
    patrolOriginX: 19,
    patrolOriginY: 19,
    isElite: true,
  });

  // Final Boss Malakor!
  enemies.push({
    id: 'malakor_map_boss',
    x: 16,
    y: 9,
    leaderId: 'malakor_boss',
    pack: ['malakor_boss'],
    patrolOriginX: 16,
    patrolOriginY: 9,
    isBoss: true,
    isElite: true,
  });

  return {
    index: 3,
    name: meta.name,
    subtitle: meta.subtitle,
    biome: meta.biome,
    width: w,
    height: h,
    tiles,
    explored,
    visible,
    rooms: [entry, mid, boss],
    props,
    enemies,
    stairsUp,
    shrinePos,
  };
}

export function generateFloor(floorIndex: number): DungeonFloor {
  if (floorIndex === 3) return createSanctumFloor();

  const meta = FLOOR_META[floorIndex];
  const w = 40;
  const h = 34;
  const tiles = makeEmptyGrid<TileType>(w, h, 'void');
  const explored = makeEmptyGrid<boolean>(w, h, false);
  const visible = makeEmptyGrid<boolean>(w, h, false);
  const rooms: DungeonRoom[] = [];
  const props: MapProp[] = [];
  const enemies: MapEnemy[] = [];

  // Place 9 well-spaced rooms
  for (let attempt = 0; attempt < 180 && rooms.length < 9; attempt++) {
    const rw = randInt(5, 8);
    const rh = randInt(5, 7);
    const rx = randInt(2, w - rw - 3);
    const ry = randInt(2, h - rh - 3);
    const room: DungeonRoom = {
      x: rx,
      y: ry,
      w: rw,
      h: rh,
      cx: Math.floor(rx + rw / 2),
      cy: Math.floor(ry + rh / 2),
      tag: 'normal',
    };
    if (rooms.some((other) => overlaps(room, other, 2))) continue;
    carveRect(tiles, room.x, room.y, room.w, room.h, 'floor');
    rooms.push(room);
  }

  // Fallback guaranteed rooms if generation was unlucky
  if (rooms.length < 5) {
    const fallback: DungeonRoom[] = [
      { x: 3, y: 3, w: 7, h: 6, cx: 6, cy: 6, tag: 'normal' },
      { x: 16, y: 4, w: 7, h: 6, cx: 19, cy: 7, tag: 'normal' },
      { x: 29, y: 4, w: 7, h: 6, cx: 32, cy: 7, tag: 'normal' },
      { x: 6, y: 18, w: 7, h: 6, cx: 9, cy: 21, tag: 'normal' },
      { x: 24, y: 19, w: 8, h: 7, cx: 28, cy: 22, tag: 'normal' },
    ];
    for (const r of fallback) {
      if (!rooms.some((o) => overlaps(r, o, 1))) {
        carveRect(tiles, r.x, r.y, r.w, r.h, 'floor');
        rooms.push(r);
      }
    }
  }

  // Sort rooms left-to-right for clean progression flow
  rooms.sort((a, b) => a.cx - b.cx);

  // Connect rooms in chain + 2 extra loop corridors
  for (let i = 1; i < rooms.length; i++) {
    carveCorridor(tiles, rooms[i - 1].cx, rooms[i - 1].cy, rooms[i].cx, rooms[i].cy);
  }
  if (rooms.length >= 5) {
    carveCorridor(tiles, rooms[0].cx, rooms[0].cy, rooms[Math.floor(rooms.length / 2)].cx, rooms[Math.floor(rooms.length / 2)].cy);
    carveCorridor(tiles, rooms[2].cx, rooms[2].cy, rooms[rooms.length - 1].cx, rooms[rooms.length - 1].cy);
  }

  wrapWalls(tiles);

  // Assign room tags
  const startRoom = rooms[0];
  startRoom.tag = 'start';

  const stairsRoom = rooms[rooms.length - 1];
  stairsRoom.tag = 'stairs';

  const shrineRoom = rooms[Math.min(1, rooms.length - 1)];
  if (shrineRoom !== startRoom && shrineRoom !== stairsRoom) shrineRoom.tag = 'shrine';

  const tomeRoom = rooms[Math.floor(rooms.length * 0.55)];
  if (tomeRoom.tag === 'normal') tomeRoom.tag = 'tome';

  const vaultRoom = rooms.find((r) => r.tag === 'normal');
  if (vaultRoom) vaultRoom.tag = 'vault';

  // Stairs
  let stairsUp: { x: number; y: number } | undefined;
  if (floorIndex > 0) {
    stairsUp = { x: startRoom.cx - 1, y: startRoom.cy };
    tiles[stairsUp.y][stairsUp.x] = 'stairs_up';
  }
  const stairsDown = { x: stairsRoom.cx, y: stairsRoom.cy };
  tiles[stairsDown.y][stairsDown.x] = 'stairs_down';

  // Shrine
  const shrinePos = { x: shrineRoom.cx, y: shrineRoom.cy };
  tiles[shrinePos.y][shrinePos.x] = 'shrine';

  // Occupied lookup
  const occupied = new Set<string>();
  occupied.add(`${startRoom.cx},${startRoom.cy}`);
  if (stairsUp) occupied.add(`${stairsUp.x},${stairsUp.y}`);
  occupied.add(`${stairsDown.x},${stairsDown.y}`);
  occupied.add(`${shrinePos.x},${shrinePos.y}`);

  // Decor & pillars inside larger rooms
  for (const r of rooms) {
    // Braziers in corners
    const corners: [number, number][] = [
      [r.x + 1, r.y + 1],
      [r.x + r.w - 2, r.y + 1],
    ];
    for (const [cx, cy] of corners) {
      if (!occupied.has(`${cx},${cy}`) && tiles[cy][cx] !== 'wall') {
        if (r.tag === 'start' || r.tag === 'shrine' || r.tag === 'stairs' || Math.random() > 0.5) {
          props.push({ id: nextUid('prop'), x: cx, y: cy, type: 'brazier' });
          occupied.add(`${cx},${cy}`);
        }
      }
    }

    // Subtle floor accents (puddles, moss, ice, grates)
    for (let i = 0; i < 3; i++) {
      const dx = randInt(r.x + 1, r.x + r.w - 2);
      const dy = randInt(r.y + 1, r.y + r.h - 2);
      if (!occupied.has(`${dx},${dy}`) && tiles[dy][dx] === 'floor') {
        tiles[dy][dx] = 'hazard_decor';
      }
    }

    // Occasional pillar
    if (r.w >= 7 && r.h >= 6 && r.tag === 'normal') {
      const px = r.x + 2;
      const py = r.y + 2;
      if (!occupied.has(`${px},${py}`)) {
        tiles[py][px] = 'pillar';
        occupied.add(`${px},${py}`);
      }
    }

    // Crates & urns
    const crateCount = randInt(1, 2);
    for (let c = 0; c < crateCount; c++) {
      const cx = randInt(r.x, r.x + r.w - 1);
      const cy = randInt(r.y, r.y + r.h - 1);
      if (!occupied.has(`${cx},${cy}`) && (tiles[cy][cx] === 'floor' || tiles[cy][cx] === 'floor_alt')) {
        props.push({
          id: nextUid('prop'),
          x: cx,
          y: cy,
          type: Math.random() > 0.45 ? 'crate' : 'urn',
        });
        occupied.add(`${cx},${cy}`);
      }
    }
  }

  // Ancient Skill Tome (+1 SP!)
  const tomeX = tomeRoom.cx;
  const tomeY = tomeRoom.cy;
  if (!occupied.has(`${tomeX},${tomeY}`)) {
    props.push({ id: nextUid('tome'), x: tomeX, y: tomeY, type: 'tome' });
    occupied.add(`${tomeX},${tomeY}`);
  }

  // Locked chest (needs Vault Key) & regular chests & 1 key pickup on floor
  const normalRooms = rooms.filter((r) => r.tag === 'normal' || r.tag === 'vault');
  if (vaultRoom) {
    const vx = vaultRoom.cx;
    const vy = vaultRoom.cy;
    props.push({ id: nextUid('chest'), x: vx, y: vy, type: 'locked_chest' });
    occupied.add(`${vx},${vy}`);
    // Extra gold pile next to vault chest
    if (!occupied.has(`${vx + 1},${vy}`)) {
      props.push({ id: nextUid('gold'), x: vx + 1, y: vy, type: 'gold_pile' });
      occupied.add(`${vx + 1},${vy}`);
    }
  }

  // Place a Vault Key in a different room
  const keyRoom = normalRooms.find((r) => r !== vaultRoom) || tomeRoom;
  for (let tries = 0; tries < 10; tries++) {
    const kx = randInt(keyRoom.x + 1, keyRoom.x + keyRoom.w - 2);
    const ky = randInt(keyRoom.y + 1, keyRoom.y + keyRoom.h - 2);
    if (!occupied.has(`${kx},${ky}`) && tiles[ky][kx] !== 'pillar') {
      props.push({ id: nextUid('key'), x: kx, y: ky, type: 'key_pickup' });
      occupied.add(`${kx},${ky}`);
      break;
    }
  }

  // Place 3 treasure chests (one might be a surprise Mimic on floors >= 0!)
  let mimicPlaced = false;
  for (let i = 0; i < Math.min(3, normalRooms.length); i++) {
    const r = normalRooms[i];
    const tx = randInt(r.x + 1, r.x + r.w - 2);
    const ty = randInt(r.y + 1, r.y + r.h - 2);
    if (occupied.has(`${tx},${ty}`) || tiles[ty][tx] === 'pillar') continue;
    const makeMimic = !mimicPlaced && i === normalRooms.length - 1 && floorIndex >= 0 && Math.random() > 0.35;
    if (makeMimic) mimicPlaced = true;
    props.push({
      id: nextUid('chest'),
      x: tx,
      y: ty,
      type: makeMimic ? 'mimic_chest' : 'chest',
    });
    occupied.add(`${tx},${ty}`);
  }

  // Scattered potion/gold pickup
  for (const r of rooms) {
    if (Math.random() > 0.55 || r.tag === 'start') continue;
    const px = randInt(r.x + 1, r.x + r.w - 2);
    const py = randInt(r.y + 1, r.y + r.h - 2);
    if (!occupied.has(`${px},${py}`) && tiles[py][px] !== 'pillar') {
      props.push({
        id: nextUid('pick'),
        x: px,
        y: py,
        type: Math.random() > 0.55 ? 'gold_pile' : 'potion_pickup',
      });
      occupied.add(`${px},${py}`);
    }
  }

  // Populate monsters across non-start rooms
  const desiredEnemies = 6 + floorIndex;
  for (let i = 0; i < rooms.length && enemies.length < desiredEnemies; i++) {
    const r = rooms[i];
    if (r.tag === 'start' || r.tag === 'shrine') continue;
    const isElite = r.tag === 'stairs' || r.tag === 'vault';
    const countInRoom = r.tag === 'stairs' ? 1 : randInt(1, 2);
    for (let c = 0; c < countInRoom && enemies.length < desiredEnemies; c++) {
      for (let t = 0; t < 12; t++) {
        const ex = randInt(r.x + 1, r.x + r.w - 2);
        const ey = randInt(r.y + 1, r.y + r.h - 2);
        if (occupied.has(`${ex},${ey}`) || tiles[ey][ex] === 'pillar') continue;
        const pack = pickPack(floorIndex, isElite && c === 0);
        enemies.push({
          id: nextUid('mob'),
          x: ex,
          y: ey,
          leaderId: pack[0],
          pack,
          patrolOriginX: ex,
          patrolOriginY: ey,
          isElite: isElite && c === 0 && ENEMY_DEFS[pack[0]].isElite,
        });
        occupied.add(`${ex},${ey}`);
        break;
      }
    }
  }

  return {
    index: floorIndex,
    name: meta.name,
    subtitle: meta.subtitle,
    biome: meta.biome,
    width: w,
    height: h,
    tiles,
    explored,
    visible,
    rooms,
    props,
    enemies,
    stairsUp,
    stairsDown,
    shrinePos,
  };
}

export function generateAllFloors(): DungeonFloor[] {
  return [0, 1, 2, 3].map((i) => generateFloor(i));
}

export function revealFog(floor: DungeonFloor, cx: number, cy: number, radius = 6): void {
  for (let y = 0; y < floor.height; y++) {
    for (let x = 0; x < floor.width; x++) {
      floor.visible[y][x] = false;
    }
  }
  const r2 = radius * radius;
  for (let y = Math.max(0, cy - radius); y <= Math.min(floor.height - 1, cy + radius); y++) {
    for (let x = Math.max(0, cx - radius); x <= Math.min(floor.width - 1, cx + radius); x++) {
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy <= r2) {
        floor.visible[y][x] = true;
        floor.explored[y][x] = true;
      }
    }
  }
}

export function isWalkable(floor: DungeonFloor, x: number, y: number): boolean {
  if (x < 0 || y < 0 || x >= floor.width || y >= floor.height) return false;
  const t = floor.tiles[y][x];
  if (t === 'void' || t === 'wall' || t === 'pillar') return false;
  return true;
}
