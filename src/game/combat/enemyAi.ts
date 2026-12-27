import { ElementId } from '../abilities/types';
import { ENEMY_DEFS, nextUid } from '../data';
import { hasStatus } from '../engine';
import { EnemyId, StatusEffectType } from '../types';
import { WORLD_BIOMES } from '../world/biomes';
import { ChunkManager } from '../world/chunkManager';
import { WorldBiomeId, WorldEnemy } from '../world/types';
import {
  ActiveEnemyEntity,
  ActiveProjectile,
  ActiveTelegraph,
  EnemyArchetype,
} from './types';

export function classifyEnemyArchetype(
  defId: EnemyId,
  isElite?: boolean,
  isBoss?: boolean
): EnemyArchetype {
  if (isBoss || defId === 'malakor_boss') return 'boss';
  switch (defId) {
    case 'stone_golem':
    case 'spectral_knight':
      return 'heavy';
    case 'skeleton_archer':
      return 'ranged';
    case 'cave_bat':
    case 'shadow_hound':
    case 'crypt_spider':
      return 'fast';
    case 'ember_imp':
    case 'frost_wisp':
    case 'shadow_cultist':
      return 'magic';
  }
  if (isElite || defId === 'ice_drake') return 'elite';
  return 'melee';
}

export function spawnEnemyEntityFromWorld(we: WorldEnemy): ActiveEnemyEntity {
  const def = ENEMY_DEFS[we.leaderId];
  const bDef = WORLD_BIOMES[we.biome] || WORLD_BIOMES.green_forest;
  const archetype = classifyEnemyArchetype(we.leaderId, we.isElite, we.isBoss);
  const scale = def.isBoss ? 1 : 1 + bDef.floorScale * 0.18 + (we.pack.length > 1 ? 0.12 : 0);
  const maxHp = Math.round(def.baseHp * scale * (def.isBoss ? 1.5 : 1.0));
  const moveSpd =
    archetype === 'fast'
      ? 3.7
      : archetype === 'heavy'
      ? 1.95
      : archetype === 'boss'
      ? 2.25
      : archetype === 'ranged' || archetype === 'magic'
      ? 2.55
      : 2.75;

  return {
    uid: `en_${we.id}`,
    worldEnemyId: we.id,
    defId: we.leaderId,
    name: def.title ? `${def.name}, ${def.title}` : def.name,
    spriteKey: def.spriteKey,
    biome: we.biome,
    archetype,
    size: def.size,
    isElite: !!(we.isElite || def.isElite),
    isBoss: !!(we.isBoss || def.isBoss),
    bossPhase: 1,
    enraged: false,
    summonCount: 0,
    pack: we.pack,

    x: we.wx,
    y: we.wy,
    vx: 0,
    vy: 0,
    knockVx: 0,
    knockVy: 0,
    originX: we.wx,
    originY: we.wy,
    patrolX: we.wx,
    patrolY: we.wy,
    facingLeft: false,

    hp: maxHp,
    maxHp,
    atk: Math.round(def.baseAtk * scale),
    def: Math.round(def.baseDef * scale),
    spd: moveSpd,
    xp: Math.round(def.xp * (1 + bDef.floorScale * 0.16) * (we.pack.length > 1 ? 1.25 : 1)),
    gold: Math.round(def.gold * (1 + bDef.floorScale * 0.18)),
    dust: Math.round(def.dust * (1 + bDef.floorScale * 0.18)),
    weakness: def.weakness,
    resist: def.resist,

    aiState: 'idle',
    aiTimer: 0.6 + Math.random() * 1.4,
    attackCooldown: 0.6 + Math.random() * 0.6,
    abilityCooldown: 2.4 + Math.random() * 1.2,
    dodgeCooldown: 2.5,
    retreatCooldown: 0,
    statusTickTimer: 0,
    windupTimer: 0,
    windupDuration: 0,
    windupKind: null,
    windupTargetX: we.wx,
    windupTargetY: we.wy,
    windupRadius: 1.5,
    hasStruckThisWindup: false,

    statuses: [],
    hitFlash: 0,
    dying: false,
    deathTimer: 0,
    radius: def.isBoss ? 0.72 : def.size === 'lg' ? 0.48 : 0.38,
  };
}

export function spawnSummonedMinion(
  defId: EnemyId,
  x: number,
  y: number,
  biome: WorldBiomeId
): ActiveEnemyEntity {
  const def = ENEMY_DEFS[defId];
  return {
    uid: nextUid('sum'),
    worldEnemyId: null,
    defId,
    name: def.name,
    spriteKey: def.spriteKey,
    biome,
    archetype: classifyEnemyArchetype(defId),
    size: def.size,
    isElite: false,
    isBoss: false,
    bossPhase: 1,
    enraged: false,
    summonCount: 0,
    pack: [defId],
    x,
    y,
    vx: 0,
    vy: 0,
    knockVx: 0,
    knockVy: 0,
    originX: x,
    originY: y,
    patrolX: x,
    patrolY: y,
    facingLeft: false,
    hp: Math.round(def.baseHp * 0.8),
    maxHp: Math.round(def.baseHp * 0.8),
    atk: Math.round(def.baseAtk * 0.9),
    def: def.baseDef,
    spd: 2.85,
    xp: Math.round(def.xp * 0.5),
    gold: Math.round(def.gold * 0.4),
    dust: Math.round(def.dust * 0.5),
    weakness: def.weakness,
    resist: def.resist,
    aiState: 'chase',
    aiTimer: 0.4,
    attackCooldown: 0.9,
    abilityCooldown: 2.5,
    dodgeCooldown: 3.0,
    retreatCooldown: 0,
    statusTickTimer: 0,
    windupTimer: 0,
    windupDuration: 0,
    windupKind: null,
    windupTargetX: x,
    windupTargetY: y,
    windupRadius: 1.2,
    hasStruckThisWindup: false,
    statuses: [],
    hitFlash: 0,
    dying: false,
    deathTimer: 0,
    radius: 0.36,
  };
}

export interface EnemyAiEnv {
  playerX: number;
  playerY: number;
  chunkManager: ChunkManager;
  spawnProjectile: (p: ActiveProjectile) => void;
  spawnTelegraph: (t: ActiveTelegraph) => void;
  spawnHazardZone: (
    x: number,
    y: number,
    radius: number,
    damage: number,
    color: string,
    duration: number,
    element: ElementId | 'physical',
    statuses?: Array<{ status: StatusEffectType; chance: number; turns: number }>
  ) => void;
  onMeleeHit: (en: ActiveEnemyEntity, dmgMult: number, status?: StatusEffectType) => void;
  onBossSummon: (boss: ActiveEnemyEntity) => void;
  onBossPhaseChange: (boss: ActiveEnemyEntity, phase: 2 | 3) => void;
  onBurstParticles: (x: number, y: number, color: string, count: number) => void;
}

function canMoveTo(cm: ChunkManager, x: number, y: number): boolean {
  return cm.isWalkable(Math.round(x), Math.round(y));
}

function steerMove(en: ActiveEnemyEntity, dirX: number, dirY: number, speed: number, dt: number, cm: ChunkManager): void {
  const len = Math.hypot(dirX, dirY);
  if (len < 0.001) return;
  const nx = (dirX / len) * speed * dt;
  const ny = (dirY / len) * speed * dt;
  if (canMoveTo(cm, en.x + nx, en.y)) {
    en.x += nx;
    en.vx = (dirX / len) * speed;
  } else {
    // Simple perpendicular slide around trees/rocks
    const perpX = (-dirY / len) * speed * dt * 0.7;
    if (canMoveTo(cm, en.x + perpX, en.y)) en.x += perpX;
  }
  if (canMoveTo(cm, en.x, en.y + ny)) {
    en.y += ny;
    en.vy = (dirY / len) * speed;
  } else {
    const perpY = (dirX / len) * speed * dt * 0.7;
    if (canMoveTo(cm, en.x, en.y + perpY)) en.y += perpY;
  }
  if (Math.abs(dirX) > 0.05) en.facingLeft = dirX < 0;
}

function getPreferredRange(arch: EnemyArchetype): { detect: number; leash: number; attack: number; minKeep: number } {
  switch (arch) {
    case 'boss':
      return { detect: 12, leash: 22, attack: 2.8, minKeep: 1.4 };
    case 'elite':
      return { detect: 9.5, leash: 17, attack: 2.4, minKeep: 1.1 };
    case 'ranged':
      return { detect: 9.5, leash: 16, attack: 7.2, minKeep: 3.4 };
    case 'magic':
      return { detect: 9.0, leash: 15, attack: 6.4, minKeep: 2.8 };
    case 'fast':
      return { detect: 8.5, leash: 14, attack: 1.55, minKeep: 0.7 };
    case 'heavy':
      return { detect: 7.5, leash: 13, attack: 2.0, minKeep: 0.9 };
    default:
      return { detect: 7.8, leash: 13, attack: 1.65, minKeep: 0.75 };
  }
}

export function stepEnemyAi(en: ActiveEnemyEntity, dt: number, env: EnemyAiEnv): void {
  if (en.dying) {
    en.deathTimer += dt;
    return;
  }

  // Decay hit flash & knockback
  if (en.hitFlash > 0) en.hitFlash = Math.max(0, en.hitFlash - dt);
  if (Math.abs(en.knockVx) > 0.05 || Math.abs(en.knockVy) > 0.05) {
    const kx = en.knockVx * dt;
    const ky = en.knockVy * dt;
    if (canMoveTo(env.chunkManager, en.x + kx, en.y)) en.x += kx;
    if (canMoveTo(env.chunkManager, en.x, en.y + ky)) en.y += ky;
    const drag = Math.exp(-9 * dt);
    en.knockVx *= drag;
    en.knockVy *= drag;
  }

  // Cooldowns
  en.attackCooldown = Math.max(0, en.attackCooldown - dt);
  en.abilityCooldown = Math.max(0, en.abilityCooldown - dt);
  en.dodgeCooldown = Math.max(0, en.dodgeCooldown - dt);
  en.retreatCooldown = Math.max(0, en.retreatCooldown - dt);
  en.aiTimer = Math.max(0, en.aiTimer - dt);

  // Stunned / frozen check
  if (hasStatus(en.statuses, 'stun')) {
    en.windupKind = null;
    en.windupTimer = 0;
    return;
  }

  const freezeMult = hasStatus(en.statuses, 'freeze') ? 0.55 : 1;
  const effSpd = en.spd * freezeMult * (en.enraged ? 1.25 : 1);

  // Boss phase transitions
  if (en.isBoss) {
    const hpRatio = en.hp / en.maxHp;
    if (en.bossPhase === 1 && hpRatio <= 0.7) {
      en.bossPhase = 2;
      env.onBossPhaseChange(en, 2);
      env.onBurstParticles(en.x, en.y, '#ff7a3b', 18);
    } else if (en.bossPhase < 3 && hpRatio <= 0.35) {
      en.bossPhase = 3;
      en.enraged = true;
      env.onBossPhaseChange(en, 3);
      env.onBurstParticles(en.x, en.y, '#ff455b', 26);
    }
  }

  const dx = env.playerX - en.x;
  const dy = env.playerY - en.y;
  const distToPlayer = Math.hypot(dx, dy);
  const distFromOrigin = Math.hypot(en.x - en.originX, en.y - en.originY);
  const ranges = getPreferredRange(en.archetype);

  // Resolve active attack windup
  if (en.windupKind) {
    en.windupTimer += dt;
    if (en.windupTimer >= en.windupDuration) {
      resolveEnemyWindup(en, env);
      en.windupKind = null;
      en.windupTimer = 0;
      en.aiState = 'chase';
    }
    return;
  }

  // Leash & return to origin (bosses don't reset easily while player is near)
  if (!en.isBoss && distFromOrigin > ranges.leash && en.aiState !== 'return') {
    en.aiState = 'return';
  }

  switch (en.aiState) {
    case 'idle': {
      en.vx = 0;
      en.vy = 0;
      if (distToPlayer <= ranges.detect) {
        en.aiState = 'detect';
        en.aiTimer = 0.25;
      } else if (en.aiTimer <= 0) {
        const ang = Math.random() * Math.PI * 2;
        const r = 1.2 + Math.random() * 2.2;
        en.patrolX = en.originX + Math.cos(ang) * r;
        en.patrolY = en.originY + Math.sin(ang) * r;
        en.aiState = 'patrol';
        en.aiTimer = 2.0 + Math.random() * 1.5;
      }
      break;
    }

    case 'patrol': {
      if (distToPlayer <= ranges.detect) {
        en.aiState = 'detect';
        en.aiTimer = 0.22;
        break;
      }
      const pdx = en.patrolX - en.x;
      const pdy = en.patrolY - en.y;
      if (Math.hypot(pdx, pdy) < 0.35 || en.aiTimer <= 0) {
        en.aiState = 'idle';
        en.aiTimer = 1.4 + Math.random() * 1.4;
      } else {
        steerMove(en, pdx, pdy, effSpd * 0.48, dt, env.chunkManager);
      }
      break;
    }

    case 'detect': {
      en.facingLeft = dx < 0;
      if (en.aiTimer <= 0) {
        en.aiState = 'chase';
      }
      break;
    }

    case 'return': {
      const rdx = en.originX - en.x;
      const rdy = en.originY - en.y;
      if (Math.hypot(rdx, rdy) < 0.6) {
        en.aiState = 'idle';
        en.aiTimer = 1.0;
        en.hp = Math.min(en.maxHp, Math.round(en.hp + en.maxHp * 0.08));
      } else {
        steerMove(en, rdx, rdy, effSpd * 0.85, dt, env.chunkManager);
      }
      break;
    }

    case 'dodge': {
      steerMove(en, en.vx, en.vy, effSpd * 1.6, dt, env.chunkManager);
      if (en.aiTimer <= 0) {
        en.aiState = 'chase';
      }
      break;
    }

    case 'retreat': {
      steerMove(en, -dx, -dy, effSpd * 0.92, dt, env.chunkManager);
      if (en.aiTimer <= 0 || distToPlayer > ranges.attack * 1.15) {
        en.aiState = 'chase';
      }
      break;
    }

    case 'chase':
    case 'attack': {
      en.facingLeft = dx < 0;
      if (distToPlayer > ranges.detect * 1.75 && !en.isBoss) {
        en.aiState = 'return';
        break;
      }

      // Low HP retreat for skirmisher/ranged/cultist enemies
      const lowHp = en.hp / en.maxHp < 0.28;
      if (
        lowHp &&
        en.retreatCooldown <= 0 &&
        (en.defId === 'goblin_raider' || en.defId === 'skeleton_archer' || en.defId === 'shadow_cultist')
      ) {
        en.aiState = 'retreat';
        en.aiTimer = 1.3;
        en.retreatCooldown = 7.0;
        break;
      }

      // Fast enemies sidestep dodge periodically
      if (en.archetype === 'fast' && en.dodgeCooldown <= 0 && distToPlayer < 4.0 && Math.random() < 0.02) {
        const perp = Math.random() > 0.5 ? 1 : -1;
        en.vx = -dy * perp;
        en.vy = dx * perp;
        en.aiState = 'dodge';
        en.aiTimer = 0.28;
        en.dodgeCooldown = 3.6;
        break;
      }

      // Keep preferred distance for ranged/magic
      if ((en.archetype === 'ranged' || en.archetype === 'magic') && distToPlayer < ranges.minKeep) {
        steerMove(en, -dx, -dy, effSpd * 0.8, dt, env.chunkManager);
      } else if (distToPlayer > ranges.attack * 0.92) {
        steerMove(en, dx, dy, effSpd, dt, env.chunkManager);
      }

      // Trigger attacks strictly respecting cooldowns!
      if (en.isBoss) {
        tryStartBossAttack(en, dx, dy, distToPlayer, env);
      } else if (en.archetype === 'elite' && en.abilityCooldown <= 0 && distToPlayer <= 6.2) {
        startWindup(en, 'ring', 0.85, env.playerX, env.playerY, 2.3, '#82e6ff', env);
        en.abilityCooldown = 4.6;
        en.attackCooldown = 1.4;
      } else if (en.attackCooldown <= 0 && distToPlayer <= ranges.attack) {
        if (en.archetype === 'ranged') {
          startWindup(en, 'ranged', 0.45, env.playerX, env.playerY, 0.5, '#d8c8a2', env);
          en.attackCooldown = 2.1;
        } else if (en.archetype === 'magic') {
          const color =
            en.defId === 'frost_wisp' ? '#82e6ff' : en.defId === 'shadow_cultist' ? '#b88aff' : '#ff8a42';
          startWindup(en, 'magic', 0.58, env.playerX, env.playerY, 1.4, color, env);
          en.attackCooldown = 2.4;
        } else if (en.archetype === 'heavy') {
          startWindup(en, 'heavy', 0.82, env.playerX, env.playerY, 2.05, '#ff6f5e', env);
          en.attackCooldown = 2.35;
        } else if (en.archetype === 'fast') {
          startWindup(en, 'melee', 0.28, env.playerX, env.playerY, 1.45, '#ffd080', env);
          en.attackCooldown = 1.05;
        } else {
          startWindup(en, 'melee', 0.42, env.playerX, env.playerY, 1.6, '#ffa07a', env);
          en.attackCooldown = 1.45;
        }
      }
      break;
    }
  }
}

function tryStartBossAttack(
  boss: ActiveEnemyEntity,
  _dx: number,
  _dy: number,
  distToPlayer: number,
  env: EnemyAiEnv
): void {
  const cdScale = boss.enraged ? 0.72 : boss.bossPhase === 2 ? 0.86 : 1.0;
  if (boss.abilityCooldown <= 0) {
    const roll = Math.random();
    if (boss.bossPhase >= 2 && boss.summonCount < (boss.enraged ? 4 : 2) && roll < 0.28) {
      startWindup(boss, 'summon', 0.7, boss.x, boss.y, 1.8, '#ff9c47', env);
      boss.abilityCooldown = 7.5 * cdScale;
      boss.attackCooldown = 1.3;
      return;
    }
    if (boss.enraged && roll < 0.65) {
      startWindup(boss, 'cataclysm', 1.15, env.playerX, env.playerY, 3.2, '#ff3f5c', env);
      boss.abilityCooldown = 4.8 * cdScale;
      boss.attackCooldown = 1.5;
      return;
    }
    startWindup(boss, 'ring', 0.9, boss.x, boss.y, 3.3, '#ff7733', env);
    boss.abilityCooldown = 4.2 * cdScale;
    boss.attackCooldown = 1.2;
    return;
  }

  if (boss.attackCooldown <= 0) {
    if (distToPlayer <= 2.95) {
      startWindup(boss, 'heavy', 0.62, env.playerX, env.playerY, 2.75, '#ff5d47', env);
      boss.attackCooldown = 1.7 * cdScale;
    } else if (distToPlayer <= 10) {
      startWindup(boss, 'magic', 0.55, env.playerX, env.playerY, 1.2, '#ff8f3a', env);
      boss.attackCooldown = 1.85 * cdScale;
    }
  }
}

function startWindup(
  en: ActiveEnemyEntity,
  kind: NonNullable<ActiveEnemyEntity['windupKind']>,
  duration: number,
  tx: number,
  ty: number,
  radius: number,
  color: string,
  env: EnemyAiEnv
): void {
  en.aiState = 'attack';
  en.windupKind = kind;
  en.windupTimer = 0;
  en.windupDuration = duration;
  en.windupTargetX = tx;
  en.windupTargetY = ty;
  en.windupRadius = radius;
  en.hasStruckThisWindup = false;

  if (kind === 'heavy' || kind === 'ring' || kind === 'cataclysm' || kind === 'summon') {
    env.spawnTelegraph({
      id: nextUid('tg'),
      owner: 'enemy',
      kind: kind === 'ring' ? 'ring' : 'circle',
      x: kind === 'ring' || kind === 'summon' ? en.x : tx,
      y: kind === 'ring' || kind === 'summon' ? en.y : ty,
      tx,
      ty,
      radius,
      elapsed: 0,
      duration,
      color,
    });
  } else if (kind === 'ranged' || kind === 'magic') {
    env.spawnTelegraph({
      id: nextUid('tg'),
      owner: 'enemy',
      kind: 'line',
      x: en.x,
      y: en.y,
      tx,
      ty,
      radius: 0.25,
      elapsed: 0,
      duration,
      color,
    });
  }
}

function resolveEnemyWindup(en: ActiveEnemyEntity, env: EnemyAiEnv): void {
  const dx = env.playerX - en.x;
  const dy = env.playerY - en.y;
  const dist = Math.hypot(dx, dy);
  const angle = Math.atan2(en.windupTargetY - en.y, en.windupTargetX - en.x);

  switch (en.windupKind) {
    case 'melee': {
      if (dist <= en.windupRadius + 0.35) {
        const st: StatusEffectType | undefined =
          en.defId === 'crypt_spider' ? 'poison' : undefined;
        env.onMeleeHit(en, 1.0, st);
      }
      break;
    }
    case 'heavy': {
      const targetDist = Math.hypot(env.playerX - en.windupTargetX, env.playerY - en.windupTargetY);
      env.onBurstParticles(en.windupTargetX, en.windupTargetY, '#ff7a52', 12);
      if (targetDist <= en.windupRadius + 0.3) {
        env.onMeleeHit(en, en.isBoss ? 1.45 : 1.38);
      }
      break;
    }
    case 'ranged': {
      const spd = 8.4;
      env.spawnProjectile({
        id: nextUid('ep'),
        owner: 'enemy',
        x: en.x,
        y: en.y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        radius: 0.24,
        damage: Math.round(en.atk * 1.0),
        element: 'physical',
        battleElement: 'physical',
        color: '#e8dcc0',
        accentColor: '#9e8f75',
        life: 0,
        maxLife: 1.5,
        pierce: false,
        hitIds: new Set(),
      });
      break;
    }
    case 'magic': {
      const count = en.isBoss ? (en.enraged ? 5 : 3) : 1;
      const spread = en.isBoss ? 0.24 : 0;
      const el: ElementId =
        en.defId === 'frost_wisp' ? 'ice' : en.defId === 'shadow_cultist' ? 'shadow' : 'fire';
      const color = el === 'ice' ? '#82e6ff' : el === 'shadow' ? '#b88aff' : '#ff7b3b';
      const status: StatusEffectType | undefined =
        el === 'ice' ? 'freeze' : el === 'shadow' ? 'weaken' : 'burn';
      for (let i = 0; i < count; i++) {
        const off = (i - (count - 1) / 2) * spread;
        const a = angle + off;
        const spd = en.isBoss ? 7.6 : 6.6;
        env.spawnProjectile({
          id: nextUid('ep'),
          owner: 'enemy',
          x: en.x,
          y: en.y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          radius: en.isBoss ? 0.34 : 0.28,
          damage: Math.round(en.atk * (en.isBoss ? 1.15 : 1.05)),
          element: el,
          battleElement: el === 'ice' ? 'frost' : el === 'fire' ? 'fire' : 'physical',
          color,
          accentColor: '#ffffff',
          life: 0,
          maxLife: 1.8,
          pierce: false,
          hitIds: new Set(),
          statuses: status ? [{ status, chance: 0.45, turns: 2 }] : undefined,
        });
      }
      break;
    }
    case 'ring': {
      const color = en.defId === 'ice_drake' ? '#7ce6ff' : '#ff6b35';
      const el: ElementId = en.defId === 'ice_drake' ? 'ice' : 'fire';
      env.onBurstParticles(en.x, en.y, color, 20);
      if (dist <= en.windupRadius + 0.35) {
        env.onMeleeHit(en, en.isBoss ? 1.35 : 1.25, el === 'ice' ? 'freeze' : 'burn');
      }
      break;
    }
    case 'cataclysm': {
      env.spawnHazardZone(
        en.windupTargetX,
        en.windupTargetY,
        en.windupRadius,
        Math.round(en.atk * 1.1),
        '#ff3e5a',
        2.6,
        'fire',
        [{ status: 'burn', chance: 0.7, turns: 2 }]
      );
      env.onBurstParticles(en.windupTargetX, en.windupTargetY, '#ff5938', 26);
      if (Math.hypot(env.playerX - en.windupTargetX, env.playerY - en.windupTargetY) <= en.windupRadius + 0.25) {
        env.onMeleeHit(en, 1.65, 'burn');
      }
      break;
    }
    case 'summon': {
      en.summonCount += 1;
      env.onBossSummon(en);
      env.onBurstParticles(en.x, en.y, '#ffaa4a', 18);
      break;
    }
  }
}
