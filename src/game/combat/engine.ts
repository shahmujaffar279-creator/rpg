import { computeEffectiveAbilityStats } from '../abilities/combiner';
import { ELEMENT_DEFS } from '../abilities/definitions';
import { AbilitySystemState, ElementId, ModularAbility } from '../abilities/types';
import { CharacterState } from '../character/types';
import { computeEquipmentAbilitySynergy, rollMaterialsFromBattle } from '../crafting/engine';
import { nextUid } from '../data';
import { applyStatus, computeDerivedStats, hasStatus, rollBattleLoot, tickStatuses } from '../engine';
import { DerivedStats, EquipmentState, HeroStats, StatusEffectType } from '../types';
import { WORLD_BIOMES } from '../world/biomes';
import { ChunkManager } from '../world/chunkManager';
import {
  ActiveEnemyEntity,
  ActiveProjectile,
  ActiveTelegraph,
  ActiveZone,
  Afterimage,
  CombatCallbacks,
  CombatHudSnapshot,
  CombatHudTarget,
  CombatParticle,
  DamagePopup,
  PlayerCombatInput,
  PlayerCombatState,
  SlashArcEffect,
} from './types';
import { spawnEnemyEntityFromWorld, spawnSummonedMinion, stepEnemyAi } from './enemyAi';
import { getArmorMoveMultiplier, getWeaponElementColor, getWeaponProfile } from './weapons';

const DODGE_DURATION = 0.26;
const DODGE_COOLDOWN = 0.72;
const DODGE_STAMINA = 20;
const SPRINT_STAMINA_PER_SEC = 18;
const PERFECT_BLOCK_WINDOW = 0.24;

export interface ExternalCombatSnapshot {
  hero: HeroStats;
  character: CharacterState;
  abilityState: AbilitySystemState;
  equipment: EquipmentState;
  unlockedSkills: string[];
}

function toBattleElement(el?: string): 'physical' | 'fire' | 'frost' | 'holy' {
  if (el && el in ELEMENT_DEFS) {
    return ELEMENT_DEFS[el as ElementId].battleElement;
  }
  return 'physical';
}

export class RealTimeCombatEngine {
  public player: PlayerCombatState;
  public enemies = new Map<string, ActiveEnemyEntity>();
  public projectiles: ActiveProjectile[] = [];
  public zones: ActiveZone[] = [];
  public telegraphs: ActiveTelegraph[] = [];
  public slashes: SlashArcEffect[] = [];
  public particles: CombatParticle[] = [];
  public popups: DamagePopup[] = [];
  public afterimages: Afterimage[] = [];
  public paused = false;

  private chunkManager: ChunkManager;
  private snapshot: ExternalCombatSnapshot;
  private callbacks: CombatCallbacks;
  private lastHudEmit = 0;
  private onHudUpdate: (hud: CombatHudSnapshot) => void;
  private wearTimer = 0;
  private playerMpPool = 18;
  private playerHpPool = 65;

  constructor(
    chunkManager: ChunkManager,
    initialSnapshot: ExternalCombatSnapshot,
    startX: number,
    startY: number,
    callbacks: CombatCallbacks,
    onHudUpdate: (hud: CombatHudSnapshot) => void
  ) {
    this.chunkManager = chunkManager;
    this.snapshot = initialSnapshot;
    this.callbacks = callbacks;
    this.onHudUpdate = onHudUpdate;
    this.playerHpPool = initialSnapshot.hero.hp;
    this.playerMpPool = initialSnapshot.hero.mp;

    this.player = {
      x: startX,
      y: startY,
      vx: 0,
      vy: 0,
      knockVx: 0,
      knockVy: 0,
      facing: 'right',
      aimAngle: 0,
      moving: false,
      sprinting: false,
      stamina: 100,
      maxStamina: 100,
      staminaRegenDelay: 0,
      dodgeTimer: 0,
      dodgeCooldown: 0,
      dodgeDirX: 1,
      dodgeDirY: 0,
      iframeTimer: 0,
      attackCooldown: 0,
      secondaryCooldown: 0,
      specialCooldown: 0,
      comboStep: 0,
      comboResetTimer: 0,
      bowCharge: 0,
      blocking: false,
      perfectBlockWindow: 0,
      hitFlash: 0,
      statusTickTimer: 0,
      statuses: [],
      abilityCooldowns: {},
      abilityMaxCooldowns: {},
      stepsAccum: 0,
      inCombatTimer: 0,
      lastTargetUid: null,
    };
  }

  public syncExternal(chunkManager: ChunkManager, snapshot: ExternalCombatSnapshot): void {
    this.chunkManager = chunkManager;
    this.snapshot = snapshot;
    this.playerHpPool = snapshot.hero.hp;
    this.playerMpPool = snapshot.hero.mp;
    this.player.maxStamina = 100 + Math.round(snapshot.character.attributes.vitality * 3 + snapshot.character.attributes.agility * 2);
    this.player.stamina = Math.min(this.player.stamina, this.player.maxStamina);
  }

  public teleportPlayer(x: number, y: number): void {
    this.player.x = x;
    this.player.y = y;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.knockVx = 0;
    this.player.knockVy = 0;
    this.player.dodgeTimer = 0;
    this.player.iframeTimer = 0.6;
    this.projectiles = [];
    this.zones = [];
    this.telegraphs = [];
    this.syncEnemiesFromChunks();
  }

  public resetForNewWorld(chunkManager: ChunkManager, snapshot: ExternalCombatSnapshot, x: number, y: number): void {
    this.enemies.clear();
    this.projectiles = [];
    this.zones = [];
    this.telegraphs = [];
    this.slashes = [];
    this.particles = [];
    this.popups = [];
    this.afterimages = [];
    this.player.statuses = [];
    this.player.abilityCooldowns = {};
    this.player.abilityMaxCooldowns = {};
    this.player.inCombatTimer = 0;
    this.player.lastTargetUid = null;
    this.syncExternal(chunkManager, snapshot);
    this.player.stamina = this.player.maxStamina;
    this.teleportPlayer(x, y);
  }

  public getDerived(): DerivedStats {
    return computeDerivedStats(
      this.snapshot.hero,
      this.snapshot.equipment,
      this.snapshot.unlockedSkills,
      this.snapshot.character
    );
  }

  public syncEnemiesFromChunks(): void {
    const activeWorldIds = new Set<string>();
    for (const ch of this.chunkManager.getLoadedChunks()) {
      for (const we of ch.enemies) {
        if (we.defeated) continue;
        activeWorldIds.add(we.id);
        const key = `en_${we.id}`;
        if (!this.enemies.has(key)) {
          this.enemies.set(key, spawnEnemyEntityFromWorld(we));
        }
      }
    }
    for (const [uid, en] of this.enemies.entries()) {
      if (en.worldEnemyId && !activeWorldIds.has(en.worldEnemyId) && !en.dying) {
        this.enemies.delete(uid);
      }
    }
  }

  public triggerDodge(moveX: number, moveY: number): boolean {
    if (this.paused) return false;
    const p = this.player;
    if (p.dodgeCooldown > 0 || p.dodgeTimer > 0 || p.stamina < DODGE_STAMINA) return false;

    const len = Math.hypot(moveX, moveY);
    if (len > 0.1) {
      p.dodgeDirX = moveX / len;
      p.dodgeDirY = moveY / len;
    } else {
      p.dodgeDirX = Math.cos(p.aimAngle);
      p.dodgeDirY = Math.sin(p.aimAngle);
    }
    p.stamina = Math.max(0, p.stamina - DODGE_STAMINA);
    p.staminaRegenDelay = 0.45;
    p.dodgeTimer = DODGE_DURATION;
    p.dodgeCooldown = DODGE_COOLDOWN;
    p.iframeTimer = DODGE_DURATION + 0.08;
    this.callbacks.onSfx('flee');
    this.spawnBurst(p.x, p.y, '#cfefff', 7);
    this.spawnPopup(p.x, p.y - 0.5, 'DODGE', '#8ee6ff', false);
    this.callbacks.onPlayerDodged();
    return true;
  }

  public triggerBasicAttack(): boolean {
    if (this.paused) return false;
    const p = this.player;
    const wp = getWeaponProfile(this.snapshot.equipment);
    if (p.attackCooldown > 0 || p.dodgeTimer > 0 || p.stamina < wp.staminaCost) return false;

    p.stamina = Math.max(0, p.stamina - wp.staminaCost);
    p.staminaRegenDelay = 0.35;
    p.attackCooldown = wp.attackCooldown;
    p.inCombatTimer = Math.max(p.inCombatTimer, 3.5);

    const d = this.getDerived();
    const wEl = this.snapshot.equipment.weapon?.element;
    const elem = toBattleElement(wEl);
    const color = getWeaponElementColor(this.snapshot.equipment);

    const comboMult = wp.comboHits > 1 && p.comboStep === wp.comboHits - 1 ? 1.28 : 1.0;
    p.comboStep = (p.comboStep + 1) % wp.comboHits;
    p.comboResetTimer = 1.1;

    this.callbacks.onSfx(wp.sound);

    if (wp.isRanged) {
      const spd = wp.projectileSpeed * (wp.category === 'bow' && p.bowCharge > 0.3 ? 1.25 : 1);
      const dmgMult = wp.damageMult * (wp.category === 'bow' ? 1 + p.bowCharge * 0.85 : 1);
      const baseAtk = wp.category === 'staff' ? d.atk * d.spellPowerMult : d.atk;
      const isCrit = Math.random() * 100 < d.crit + wp.critBonus + p.bowCharge * 15;
      const raw = baseAtk * dmgMult * (isCrit ? d.critMult : 1);
      p.bowCharge = 0;

      this.projectiles.push({
        id: nextUid('pp'),
        owner: 'player',
        x: p.x + Math.cos(p.aimAngle) * 0.4,
        y: p.y + Math.sin(p.aimAngle) * 0.4,
        vx: Math.cos(p.aimAngle) * spd,
        vy: Math.sin(p.aimAngle) * spd,
        radius: wp.category === 'staff' ? 0.3 : 0.2,
        damage: Math.max(4, Math.round(raw)),
        element: (this.snapshot.equipment.weapon?.element || (wp.category === 'staff' ? 'arcane' : 'physical')) as ActiveProjectile['element'],
        battleElement: wEl ? elem : wp.category === 'staff' ? 'holy' : 'physical',
        color,
        accentColor: '#ffffff',
        life: 0,
        maxLife: wp.range / spd,
        pierce: false,
        hitIds: new Set(),
        isCrit,
      });
      this.slashes.push({
        id: nextUid('sl'),
        x: p.x,
        y: p.y,
        angle: p.aimAngle,
        arcWidth: 0.35,
        range: 0.9,
        color,
        elapsed: 0,
        duration: 0.14,
        style: wp.slashStyle,
      });
      return true;
    }

    // Melee arc hit detection with strict per-swing deduplication
    const hitSet = new Set<string>();
    this.slashes.push({
      id: nextUid('sl'),
      x: p.x,
      y: p.y,
      angle: p.aimAngle,
      arcWidth: wp.arcRad,
      range: wp.range,
      color,
      elapsed: 0,
      duration: Math.min(0.24, wp.attackCooldown * 0.72),
      style: wp.slashStyle,
    });

    // Small forward lunge step for crisp anime feel
    this.movePlayerWithCollision(Math.cos(p.aimAngle) * 0.16, Math.sin(p.aimAngle) * 0.16);

    let totalDmg = 0;
    let anyCrit = false;
    for (const en of this.enemies.values()) {
      if (en.dying || hitSet.has(en.uid)) continue;
      if (this.isEnemyInArc(en, p.x, p.y, p.aimAngle, wp.arcRad, wp.range)) {
        hitSet.add(en.uid);
        const res = this.damageEnemy(en, d.atk * wp.damageMult * comboMult, d.crit + wp.critBonus, d.critMult, elem, wp.knockback, color);
        totalDmg += res.dmg;
        if (res.isCrit) anyCrit = true;
      }
    }

    // Also allow basic attacks to harvest nearby destructible world objects
    const targetWx = Math.round(p.x + Math.cos(p.aimAngle) * 1.15);
    const targetWy = Math.round(p.y + Math.sin(p.aimAngle) * 1.15);
    const obj = this.chunkManager.getObjectAt(targetWx, targetWy);
    if (obj && obj.destructible && !obj.removed) {
      this.callbacks.onHarvestObject(obj.wx, obj.wy);
      this.spawnBurst(obj.wx, obj.wy, '#d8eb9e', 8);
    }

    if (totalDmg > 0) {
      this.callbacks.onSwordAttack(anyCrit, totalDmg);
      this.wearTimer += 1;
      if (this.wearTimer >= 12) {
        this.wearTimer = 0;
        this.callbacks.onEquipmentWear(1);
      }
    }
    return true;
  }

  public triggerSecondaryAction(): boolean {
    if (this.paused) return false;
    const p = this.player;
    const wp = getWeaponProfile(this.snapshot.equipment);
    if (p.secondaryCooldown > 0 || p.stamina < wp.secondaryStaminaCost) return false;

    const d = this.getDerived();
    const color = getWeaponElementColor(this.snapshot.equipment);

    if (wp.category === 'bow') {
      // Handled smoothly via bowCharge while holding Right Click
      return false;
    }

    if (wp.category === 'shield') {
      p.blocking = true;
      p.perfectBlockWindow = PERFECT_BLOCK_WINDOW;
      p.secondaryCooldown = 0.65;
      p.stamina = Math.max(0, p.stamina - wp.secondaryStaminaCost);
      p.statuses = applyStatus(p.statuses, 'counter', 1.4);
      this.callbacks.onSfx('shield');
      this.slashes.push({
        id: nextUid('sl'),
        x: p.x,
        y: p.y,
        angle: p.aimAngle,
        arcWidth: Math.PI * 1.6,
        range: 1.3,
        color: '#8ac7ff',
        elapsed: 0,
        duration: 0.25,
        style: 'block',
      });
      return true;
    }

    p.stamina = Math.max(0, p.stamina - wp.secondaryStaminaCost);
    p.staminaRegenDelay = 0.45;
    p.secondaryCooldown = 0.9;
    p.inCombatTimer = Math.max(p.inCombatTimer, 3.5);

    if (wp.category === 'staff') {
      this.callbacks.onSfx('skill');
      const pulseRange = 2.6;
      this.slashes.push({
        id: nextUid('sl'),
        x: p.x,
        y: p.y,
        angle: p.aimAngle,
        arcWidth: Math.PI * 2,
        range: pulseRange,
        color,
        elapsed: 0,
        duration: 0.26,
        style: 'spin',
      });
      for (const en of this.enemies.values()) {
        if (en.dying) continue;
        if (Math.hypot(en.x - p.x, en.y - p.y) <= pulseRange + en.radius) {
          this.damageEnemy(en, d.atk * d.spellPowerMult * 1.15, d.crit + 6, d.critMult, 'frost', 6.8, color);
        }
      }
      return true;
    }

    // Melee lunge / sidestep strike
    this.movePlayerWithCollision(Math.cos(p.aimAngle) * 0.72, Math.sin(p.aimAngle) * 0.72);
    this.afterimages.push({ x: p.x, y: p.y, facingLeft: p.facing === 'left', life: 0, maxLife: 0.22 });
    this.callbacks.onSfx(wp.sound);
    this.slashes.push({
      id: nextUid('sl'),
      x: p.x,
      y: p.y,
      angle: p.aimAngle,
      arcWidth: wp.arcRad * 1.15,
      range: wp.range * 1.12,
      color,
      elapsed: 0,
      duration: 0.22,
      style: wp.slashStyle,
    });
    const secEl = this.snapshot.equipment.weapon?.element;
    const secBattleEl = toBattleElement(secEl);
    for (const en of this.enemies.values()) {
      if (en.dying) continue;
      if (this.isEnemyInArc(en, p.x, p.y, p.aimAngle, wp.arcRad * 1.15, wp.range * 1.15)) {
        this.damageEnemy(en, d.atk * wp.damageMult * 1.25, d.crit + wp.critBonus + 6, d.critMult, secBattleEl, wp.knockback * 1.2, color);
      }
    }
    return true;
  }

  public triggerWeaponSpecial(): boolean {
    if (this.paused) return false;
    const p = this.player;
    const wp = getWeaponProfile(this.snapshot.equipment);
    if (p.specialCooldown > 0 || p.stamina < wp.specialStaminaCost) return false;

    const d = this.getDerived();
    const color = getWeaponElementColor(this.snapshot.equipment);
    p.stamina = Math.max(0, p.stamina - wp.specialStaminaCost);
    p.staminaRegenDelay = 0.6;
    p.specialCooldown = wp.specialCooldown;
    p.inCombatTimer = Math.max(p.inCombatTimer, 4.0);
    this.callbacks.onSfx(wp.specialSound);
    this.callbacks.onScreenShake(0.28);

    const spEl = this.snapshot.equipment.weapon?.element;
    const spBattleEl = toBattleElement(spEl);

    if (wp.category === 'bow') {
      // 5-arrow fan volley
      for (let i = -2; i <= 2; i++) {
        const a = p.aimAngle + i * 0.14;
        const spd = wp.projectileSpeed * 1.12;
        this.projectiles.push({
          id: nextUid('pp'),
          owner: 'player',
          x: p.x + Math.cos(a) * 0.4,
          y: p.y + Math.sin(a) * 0.4,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          radius: 0.24,
          damage: Math.max(6, Math.round(d.atk * wp.specialMult)),
          element: (spEl || 'wind') as ActiveProjectile['element'],
          battleElement: spBattleEl,
          color,
          accentColor: '#ffffff',
          life: 0,
          maxLife: 0.85,
          pierce: false,
          hitIds: new Set(),
          isCrit: Math.random() * 100 < d.crit + wp.critBonus + 10,
        });
      }
      return true;
    }

    if (wp.category === 'staff') {
      // Starburst Nova AoE
      this.spawnBurst(p.x, p.y, color, 24);
      this.zones.push({
        id: nextUid('zn'),
        owner: 'player',
        kind: 'ring',
        x: p.x,
        y: p.y,
        radius: 3.4,
        damage: Math.max(8, Math.round(d.atk * d.spellPowerMult * 0.85)),
        element: (spEl || 'arcane') as ActiveZone['element'],
        battleElement: spEl ? spBattleEl : 'holy',
        color,
        life: 0,
        maxLife: 1.5,
        tickTimer: 0,
        tickInterval: 0.45,
      });
      return true;
    }

    // Melee special (Whirlwind / Shadow Flurry / Earthshatter / Impale / Aegis Bash)
    const range = wp.category === 'greatsword' ? 3.2 : wp.category === 'spear' ? 3.8 : 2.65;
    const isFullSpin = wp.category === 'sword' || wp.category === 'greatsword' || wp.category === 'shield';
    if (wp.category === 'spear' || wp.category === 'dagger') {
      this.movePlayerWithCollision(Math.cos(p.aimAngle) * 1.35, Math.sin(p.aimAngle) * 1.35);
      this.afterimages.push({ x: p.x, y: p.y, facingLeft: p.facing === 'left', life: 0, maxLife: 0.28 });
    }
    this.slashes.push({
      id: nextUid('sl'),
      x: p.x,
      y: p.y,
      angle: p.aimAngle,
      arcWidth: isFullSpin ? Math.PI * 2 : wp.arcRad * 1.25,
      range,
      color,
      elapsed: 0,
      duration: 0.34,
      style: isFullSpin ? 'spin' : wp.slashStyle,
    });
    this.spawnBurst(p.x, p.y, color, 16);
    for (const en of this.enemies.values()) {
      if (en.dying) continue;
      const hit = isFullSpin
        ? Math.hypot(en.x - p.x, en.y - p.y) <= range + en.radius
        : this.isEnemyInArc(en, p.x, p.y, p.aimAngle, wp.arcRad * 1.3, range);
      if (hit) {
        this.damageEnemy(en, d.atk * wp.specialMult, d.crit + wp.critBonus + 12, d.critMult, spBattleEl, wp.knockback * 1.5, color);
        if (wp.category === 'shield' || wp.category === 'greatsword') {
          en.statuses = applyStatus(en.statuses, 'stun', 1.1);
        }
      }
    }
    return true;
  }

  public triggerModularAbilitySlot(slotIndex: number): boolean {
    if (this.paused) return false;
    const abId = this.snapshot.abilityState.equippedAbilityIds[slotIndex];
    if (!abId) return false;
    const ab = this.snapshot.abilityState.abilities.find((a) => a.id === abId);
    if (!ab) return false;

    const p = this.player;
    if ((p.abilityCooldowns[ab.id] || 0) > 0) {
      this.callbacks.onToast(`${ab.name} recharging (${(p.abilityCooldowns[ab.id] || 0).toFixed(1)}s).`, 'amber');
      return false;
    }

    const eff = computeEffectiveAbilityStats(ab, this.snapshot.abilityState, this.snapshot.character.attributes);
    const eqSyn = computeEquipmentAbilitySynergy(this.snapshot.equipment);
    const manaCost = Math.max(1, Math.round(eff.manaCost * (1 - eqSyn.manaCostReductionPct / 100)));
    if (this.playerMpPool < manaCost) {
      this.callbacks.onToast(`Need ${manaCost} MP for ${ab.name}.`, 'crimson');
      return false;
    }

    this.playerMpPool -= manaCost;
    this.callbacks.onManaSpent(Math.max(0, Math.round(this.playerMpPool)));

    // Convert turn cooldowns (0..5) into crisp real-time cooldown seconds
    const baseCdSec = Math.max(1.2, eff.cooldown * 1.65 - eqSyn.cooldownReduction * 1.2);
    p.abilityCooldowns[ab.id] = baseCdSec;
    p.abilityMaxCooldowns[ab.id] = baseCdSec;
    p.inCombatTimer = Math.max(p.inCombatTimer, 4.0);

    const d = this.getDerived();
    const elemAmp =
      (eqSyn.elementAmp[ab.primaryElement] || 0) +
      (ab.secondaryElement ? Math.round((eqSyn.elementAmp[ab.secondaryElement] || 0) * 0.5) : 0);
    const synMult = 1 + (eqSyn.skillPowerPct + elemAmp) / 100;
    const baseAtk =
      ab.damageType === 'magical' || ab.damageType === 'true'
        ? d.atk * d.spellPowerMult * eff.attrBonusMult
        : d.atk * eff.attrBonusMult;
    const totalLifesteal = (ab.lifestealRatio || 0) + eqSyn.lifestealBonusPct / 100;

    let totalDmg = 0;
    let totalCrits = 0;

    this.callbacks.onSfx(
      ab.primaryElement === 'fire' || ab.primaryElement === 'blood'
        ? 'fire'
        : ab.primaryElement === 'ice' || ab.primaryElement === 'water'
        ? 'frost'
        : ab.damageType === 'healing'
        ? 'heal'
        : 'skill'
    );

    if (ab.delivery === 'self' || ab.aoe === 'self') {
      if (ab.healRatio) {
        const heal = Math.round(d.maxHp * ab.healRatio * (1 + (d.spellPowerMult - 1) * 0.4));
        this.playerHpPool = Math.min(d.maxHp, this.playerHpPool + heal);
        this.callbacks.onPlayerHealed(Math.round(this.playerHpPool), Math.round(this.playerMpPool));
        this.spawnPopup(p.x, p.y - 0.6, `+${heal} HP`, '#7bf0a8', true);
      }
      for (const st of ab.statuses) {
        if (['guard', 'counter', 'haste', 'ward_shield'].includes(st.status)) {
          p.statuses = applyStatus(p.statuses, st.status, Math.max(2.5, st.turns * 1.8));
        }
      }
      this.spawnBurst(p.x, p.y, ab.color, 18);
    } else if (ab.shape === 'dash') {
      const dist = 2.4 + ab.range * 0.35;
      const startX = p.x;
      const startY = p.y;
      for (let i = 0; i < 6; i++) {
        this.afterimages.push({ x: p.x, y: p.y, facingLeft: p.facing === 'left', life: 0, maxLife: 0.28 });
        this.movePlayerWithCollision((Math.cos(p.aimAngle) * dist) / 6, (Math.sin(p.aimAngle) * dist) / 6);
      }
      p.iframeTimer = Math.max(p.iframeTimer, 0.28);
      for (const en of this.enemies.values()) {
        if (en.dying) continue;
        if (this.pointToSegmentDist(en.x, en.y, startX, startY, p.x, p.y) <= 1.25 + en.radius) {
          const r = this.damageEnemy(en, baseAtk * eff.powerMult * synMult, d.crit + 10, d.critMult, eff.battleElement, 5.5, ab.color, ab.statuses, totalLifesteal);
          totalDmg += r.dmg;
          if (r.isCrit) totalCrits += 1;
        }
      }
      this.spawnBurst(p.x, p.y, ab.color, 16);
    } else if (ab.delivery === 'projectile' || ab.shape === 'bolt' || ab.shape === 'beam') {
      const isBeam = ab.shape === 'beam';
      const spd = isBeam ? 16 : 11.5;
      const range = 4.2 + ab.range * 1.15;
      this.projectiles.push({
        id: nextUid('abp'),
        owner: 'player',
        x: p.x + Math.cos(p.aimAngle) * 0.45,
        y: p.y + Math.sin(p.aimAngle) * 0.45,
        startX: p.x,
        startY: p.y,
        vx: Math.cos(p.aimAngle) * spd,
        vy: Math.sin(p.aimAngle) * spd,
        radius: isBeam ? 0.42 : ab.shape === 'wave' ? 0.58 : 0.34,
        damage: Math.max(6, Math.round(baseAtk * eff.powerMult * synMult)),
        element: ab.primaryElement,
        battleElement: eff.battleElement,
        color: ab.color,
        accentColor: ab.accentColor,
        life: 0,
        maxLife: range / spd,
        pierce: isBeam || ab.shape === 'wave' || ab.aoe === 'all',
        hitIds: new Set(),
        aoeRadius: ab.shape === 'burst' || ab.shape === 'nova' ? 2.1 : undefined,
        lifestealRatio: totalLifesteal,
        statuses: ab.statuses,
        isBeam,
        abilityId: ab.id,
      });
    } else if (ab.delivery === 'melee' || ab.shape === 'blade') {
      const range = 2.4 + ab.range * 0.25;
      this.slashes.push({
        id: nextUid('sl'),
        x: p.x,
        y: p.y,
        angle: p.aimAngle,
        arcWidth: Math.PI * 0.95,
        range,
        color: ab.color,
        elapsed: 0,
        duration: 0.28,
        style: 'slash',
      });
      for (const en of this.enemies.values()) {
        if (en.dying) continue;
        if (this.isEnemyInArc(en, p.x, p.y, p.aimAngle, Math.PI * 1.0, range)) {
          const r = this.damageEnemy(en, baseAtk * eff.powerMult * synMult, d.crit + 6, d.critMult, eff.battleElement, 5.2, ab.color, ab.statuses, totalLifesteal);
          totalDmg += r.dmg;
          if (r.isCrit) totalCrits += 1;
        }
      }
    } else if (ab.delivery === 'trap' || ab.delivery === 'channel' || ab.shape === 'storm' || ab.shape === 'ring' || ab.shape === 'aura') {
      const tx = p.x + Math.cos(p.aimAngle) * Math.min(3.5, ab.range * 0.65);
      const ty = p.y + Math.sin(p.aimAngle) * Math.min(3.5, ab.range * 0.65);
      this.zones.push({
        id: nextUid('zn'),
        owner: 'player',
        kind: ab.delivery === 'trap' ? 'trap' : ab.shape === 'storm' ? 'storm' : 'ring',
        x: ab.shape === 'ring' || ab.shape === 'aura' ? p.x : tx,
        y: ab.shape === 'ring' || ab.shape === 'aura' ? p.y : ty,
        radius: 2.3 + ab.range * 0.22,
        damage: Math.max(5, Math.round(baseAtk * eff.powerMult * synMult * 0.55)),
        element: ab.primaryElement,
        battleElement: eff.battleElement,
        color: ab.color,
        life: 0,
        maxLife: ab.delivery === 'trap' ? 6.0 : 2.8,
        tickTimer: 0,
        tickInterval: 0.55,
        lifestealRatio: totalLifesteal,
        statuses: ab.statuses,
        abilityId: ab.id,
      });
      this.spawnBurst(tx, ty, ab.color, 18);
    } else {
      // Instant / Area burst / Nova
      const radius = 2.8 + ab.range * 0.28;
      this.callbacks.onScreenShake(0.26);
      this.spawnBurst(p.x, p.y, ab.color, 26);
      this.slashes.push({
        id: nextUid('sl'),
        x: p.x,
        y: p.y,
        angle: p.aimAngle,
        arcWidth: Math.PI * 2,
        range: radius,
        color: ab.color,
        elapsed: 0,
        duration: 0.34,
        style: 'spin',
      });
      for (const en of this.enemies.values()) {
        if (en.dying) continue;
        if (Math.hypot(en.x - p.x, en.y - p.y) <= radius + en.radius) {
          const r = this.damageEnemy(en, baseAtk * eff.powerMult * synMult, d.crit + 6, d.critMult, eff.battleElement, 6.0, ab.color, ab.statuses, totalLifesteal);
          totalDmg += r.dmg;
          if (r.isCrit) totalCrits += 1;
        }
      }
    }

    this.callbacks.onAbilityUsed(ab, totalDmg, totalCrits, baseCdSec);
    return true;
  }

  public update(dt: number, input: PlayerCombatInput, nowMs: number): void {
    if (this.paused) return;
    const p = this.player;
    const d = this.getDerived();

    // Update aim angle toward cursor
    p.aimAngle = Math.atan2(input.aimY - p.y, input.aimX - p.x);
    if (Math.abs(input.moveX) > 0.1) p.facing = input.moveX < 0 ? 'left' : 'right';
    else if (Math.abs(Math.cos(p.aimAngle)) > 0.2) p.facing = Math.cos(p.aimAngle) < 0 ? 'left' : 'right';

    // Timers
    p.dodgeCooldown = Math.max(0, p.dodgeCooldown - dt);
    p.iframeTimer = Math.max(0, p.iframeTimer - dt);
    p.attackCooldown = Math.max(0, p.attackCooldown - dt);
    p.secondaryCooldown = Math.max(0, p.secondaryCooldown - dt);
    p.specialCooldown = Math.max(0, p.specialCooldown - dt);
    p.hitFlash = Math.max(0, p.hitFlash - dt);
    p.perfectBlockWindow = Math.max(0, p.perfectBlockWindow - dt);
    p.inCombatTimer = Math.max(0, p.inCombatTimer - dt);
    if (p.comboResetTimer > 0) {
      p.comboResetTimer -= dt;
      if (p.comboResetTimer <= 0) p.comboStep = 0;
    }

    // Cooldowns on abilities
    for (const id of Object.keys(p.abilityCooldowns)) {
      p.abilityCooldowns[id] = Math.max(0, p.abilityCooldowns[id] - dt);
      if (p.abilityCooldowns[id] <= 0) delete p.abilityCooldowns[id];
    }

    // Block stance
    const wasBlocking = p.blocking;
    p.blocking = input.block && p.dodgeTimer <= 0 && p.stamina > 2;
    if (p.blocking && !wasBlocking) {
      p.perfectBlockWindow = PERFECT_BLOCK_WINDOW;
      this.callbacks.onSfx('shield');
    }

    // Bow charged aim when holding right-click
    const wp = getWeaponProfile(this.snapshot.equipment);
    if (wp.category === 'bow' && input.secondaryHeld && p.dodgeTimer <= 0) {
      p.bowCharge = Math.min(1, p.bowCharge + dt * 1.15);
    } else if (!input.secondaryHeld && p.bowCharge > 0) {
      this.triggerBasicAttack();
    }

    // Player movement (dodge overrides normal walking)
    const armorMult = getArmorMoveMultiplier(this.snapshot.equipment);
    const hasteMult = hasStatus(p.statuses, 'haste') ? 1.25 : 1.0;
    const baseSpeed = (4.8 + this.snapshot.character.attributes.agility * 0.14) * armorMult * hasteMult;

    if (p.dodgeTimer > 0) {
      p.dodgeTimer = Math.max(0, p.dodgeTimer - dt);
      const dodgeSpeed = 11.4;
      this.movePlayerWithCollision(p.dodgeDirX * dodgeSpeed * dt, p.dodgeDirY * dodgeSpeed * dt);
      if (Math.random() < 0.65) {
        this.afterimages.push({ x: p.x, y: p.y, facingLeft: p.facing === 'left', life: 0, maxLife: 0.2 });
      }
    } else {
      const mLen = Math.hypot(input.moveX, input.moveY);
      const wantsMove = mLen > 0.05;
      p.moving = wantsMove;
      p.sprinting = wantsMove && input.sprint && !p.blocking && p.stamina > 1;
      if (p.sprinting) {
        p.stamina = Math.max(0, p.stamina - SPRINT_STAMINA_PER_SEC * dt);
        p.staminaRegenDelay = 0.35;
      }
      if (wantsMove) {
        const speed = baseSpeed * (p.sprinting ? 1.48 : 1.0) * (p.blocking ? 0.55 : 1.0);
        const mx = (input.moveX / mLen) * speed * dt;
        const my = (input.moveY / mLen) * speed * dt;
        const prevTileX = Math.round(p.x);
        const prevTileY = Math.round(p.y);
        this.movePlayerWithCollision(mx, my);
        if (Math.round(p.x) !== prevTileX || Math.round(p.y) !== prevTileY) {
          this.callbacks.onStepTile(Math.round(p.x), Math.round(p.y));
        }
        p.stepsAccum += Math.hypot(mx, my);
      }
    }

    // Knockback on player
    if (Math.abs(p.knockVx) > 0.05 || Math.abs(p.knockVy) > 0.05) {
      this.movePlayerWithCollision(p.knockVx * dt, p.knockVy * dt);
      const drag = Math.exp(-10 * dt);
      p.knockVx *= drag;
      p.knockVy *= drag;
    }

    // Stamina regeneration
    if (p.staminaRegenDelay > 0) {
      p.staminaRegenDelay = Math.max(0, p.staminaRegenDelay - dt);
    } else if (!p.sprinting && !p.blocking && p.dodgeTimer <= 0) {
      p.stamina = Math.min(p.maxStamina, p.stamina + (28 + this.snapshot.character.attributes.vitality * 1.1) * dt);
    }

    // Held primary attack
    if (input.primaryHeld && p.attackCooldown <= 0 && !p.blocking) {
      this.triggerBasicAttack();
    }

    // Status ticking (real-time)
    p.statusTickTimer += dt;
    if (p.statusTickTimer >= 1.0) {
      p.statusTickTimer = 0;
      if (hasStatus(p.statuses, 'poison')) {
        const pDmg = Math.max(2, Math.round(d.maxHp * 0.04));
        this.playerHpPool = Math.max(1, this.playerHpPool - pDmg);
        this.spawnPopup(p.x, p.y - 0.5, `-${pDmg} Poison`, '#6ee07a', false);
        this.callbacks.onPlayerDamaged(Math.round(this.playerHpPool), pDmg, 'Poison');
      }
      if (hasStatus(p.statuses, 'burn')) {
        const bDmg = Math.max(2, Math.round(d.maxHp * 0.04));
        this.playerHpPool = Math.max(1, this.playerHpPool - bDmg);
        this.spawnPopup(p.x, p.y - 0.5, `-${bDmg} Burn`, '#ff8a42', false);
        this.callbacks.onPlayerDamaged(Math.round(this.playerHpPool), bDmg, 'Burn');
      }
      p.statuses = tickStatuses(p.statuses);
    }

    // Gentle passive MP regen in real-time
    if (d.mpRegenPerTurn > 0 && this.playerMpPool < d.maxMp) {
      this.playerMpPool = Math.min(d.maxMp, this.playerMpPool + d.mpRegenPerTurn * 0.25 * dt);
    }

    // Enemies update
    const aiEnv = {
      playerX: p.x,
      playerY: p.y,
      chunkManager: this.chunkManager,
      spawnProjectile: (proj: ActiveProjectile) => this.projectiles.push(proj),
      spawnTelegraph: (tg: ActiveTelegraph) => this.telegraphs.push(tg),
      spawnHazardZone: (
        x: number,
        y: number,
        radius: number,
        damage: number,
        color: string,
        duration: number,
        element: ActiveZone['element'],
        statuses?: ActiveZone['statuses']
      ) => {
        this.zones.push({
          id: nextUid('ez'),
          owner: 'enemy',
          kind: 'cataclysm',
          x,
          y,
          radius,
          damage,
          element,
          battleElement: 'fire',
          color,
          life: 0,
          maxLife: duration,
          tickTimer: 0,
          tickInterval: 0.65,
          statuses,
        });
      },
      onMeleeHit: (en: ActiveEnemyEntity, dmgMult: number, status?: StatusEffectType) =>
        this.handleEnemyHitPlayer(en, Math.round(en.atk * dmgMult), status),
      onBossSummon: (boss: ActiveEnemyEntity) => {
        const ang = Math.random() * Math.PI * 2;
        const sx = boss.x + Math.cos(ang) * 2.2;
        const sy = boss.y + Math.sin(ang) * 2.2;
        const minion = spawnSummonedMinion('ember_imp', sx, sy, boss.biome);
        this.enemies.set(minion.uid, minion);
        this.callbacks.onToast(`${boss.name} summons an Ember Imp!`, 'amber');
      },
      onBossPhaseChange: (boss: ActiveEnemyEntity, phase: 2 | 3) => {
        this.callbacks.onSfx('bossRoar');
        this.callbacks.onScreenShake(0.42);
        this.callbacks.onToast(
          phase === 3
            ? `${boss.name} enters ENRAGED Phase 3!`
            : `${boss.name} ignites Phase 2!`,
          'crimson'
        );
      },
      onBurstParticles: (x: number, y: number, color: string, count: number) =>
        this.spawnBurst(x, y, color, count),
    };

    for (const [uid, en] of this.enemies.entries()) {
      if (en.dying) {
        en.deathTimer += dt;
        if (en.deathTimer >= 0.45) this.enemies.delete(uid);
        continue;
      }
      // Enemy real-time status ticks
      en.statusTickTimer += dt;
      if (en.statusTickTimer >= 1.0) {
        en.statusTickTimer = 0;
        if (hasStatus(en.statuses, 'burn')) {
          const bDmg = Math.max(4, Math.round(en.maxHp * 0.06));
          this.applyRawEnemyDamage(en, bDmg, '#ff8a42', false, ' Burn');
        }
        if (hasStatus(en.statuses, 'poison')) {
          const pDmg = Math.max(3, Math.round(en.maxHp * 0.05));
          this.applyRawEnemyDamage(en, pDmg, '#6ee07a', false, ' Poison');
        }
        en.statuses = tickStatuses(en.statuses);
      }
      if (!en.dying) stepEnemyAi(en, dt, aiEnv);
    }

    // Projectiles update
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.life += dt;
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      if (pr.life >= pr.maxLife || (!pr.pierce && !this.chunkManager.isWalkable(Math.round(pr.x), Math.round(pr.y)))) {
        this.spawnBurst(pr.x, pr.y, pr.color, 5);
        this.projectiles.splice(i, 1);
        continue;
      }

      if (pr.owner === 'player') {
        for (const en of this.enemies.values()) {
          if (en.dying || pr.hitIds.has(en.uid)) continue;
          if (Math.hypot(en.x - pr.x, en.y - pr.y) <= pr.radius + en.radius) {
            pr.hitIds.add(en.uid);
            this.damageEnemy(
              en,
              pr.damage,
              pr.isCrit ? 100 : 0,
              1.0,
              pr.battleElement,
              3.5,
              pr.color,
              pr.statuses,
              pr.lifestealRatio
            );
            if (pr.aoeRadius) {
              this.spawnBurst(pr.x, pr.y, pr.color, 14);
              for (const other of this.enemies.values()) {
                if (other.dying || other.uid === en.uid) continue;
                if (Math.hypot(other.x - pr.x, other.y - pr.y) <= pr.aoeRadius) {
                  this.applyRawEnemyDamage(other, Math.round(pr.damage * 0.65), pr.color, false);
                }
              }
            }
            if (!pr.pierce) {
              this.projectiles.splice(i, 1);
              break;
            }
          }
        }
      } else {
        if (Math.hypot(p.x - pr.x, p.y - pr.y) <= pr.radius + 0.36) {
          this.handleEnemyHitPlayer(null, pr.damage, pr.statuses?.[0]?.status, pr.x, pr.y, 'Enemy Bolt');
          this.projectiles.splice(i, 1);
        }
      }
    }

    // Active zones (traps, storms, rings, boss cataclysm)
    for (let i = this.zones.length - 1; i >= 0; i--) {
      const z = this.zones[i];
      z.life += dt;
      z.tickTimer += dt;
      if (z.tickTimer >= z.tickInterval) {
        z.tickTimer = 0;
        if (z.owner === 'player') {
          for (const en of this.enemies.values()) {
            if (en.dying) continue;
            if (Math.hypot(en.x - z.x, en.y - z.y) <= z.radius + en.radius) {
              this.damageEnemy(en, z.damage, 10, 1.5, z.battleElement, 1.5, z.color, z.statuses, z.lifestealRatio);
            }
          }
        } else if (Math.hypot(p.x - z.x, p.y - z.y) <= z.radius + 0.3) {
          this.handleEnemyHitPlayer(null, z.damage, z.statuses?.[0]?.status, z.x, z.y, 'Ashen Flame');
        }
      }
      if (z.life >= z.maxLife) this.zones.splice(i, 1);
    }

    // Visual effects decay
    for (let i = this.telegraphs.length - 1; i >= 0; i--) {
      this.telegraphs[i].elapsed += dt;
      if (this.telegraphs[i].elapsed >= this.telegraphs[i].duration) this.telegraphs.splice(i, 1);
    }
    for (let i = this.slashes.length - 1; i >= 0; i--) {
      this.slashes[i].elapsed += dt;
      if (this.slashes[i].elapsed >= this.slashes[i].duration) this.slashes.splice(i, 1);
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life += dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= Math.exp(-5 * dt);
      pt.vy *= Math.exp(-5 * dt);
      if (pt.life >= pt.maxLife) this.particles.splice(i, 1);
    }
    for (let i = this.popups.length - 1; i >= 0; i--) {
      this.popups[i].life += dt;
      this.popups[i].y -= dt * 0.95;
      if (this.popups[i].life >= this.popups[i].maxLife) this.popups.splice(i, 1);
    }
    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      this.afterimages[i].life += dt;
      if (this.afterimages[i].life >= this.afterimages[i].maxLife) this.afterimages.splice(i, 1);
    }

    // Throttled HUD emission (~12 Hz)
    if (nowMs - this.lastHudEmit >= 80) {
      this.lastHudEmit = nowMs;
      this.onHudUpdate(this.exportHudSnapshot());
    }
  }

  public exportHudSnapshot(): CombatHudSnapshot {
    const p = this.player;
    const wp = getWeaponProfile(this.snapshot.equipment);
    let boss: CombatHudTarget | null = null;
    let target: CombatHudTarget | null = null;
    let activeEnemyCount = 0;

    for (const en of this.enemies.values()) {
      if (en.dying) continue;
      const dist = Math.hypot(en.x - p.x, en.y - p.y);
      if (dist <= 14) activeEnemyCount += 1;
      if (en.isBoss && dist <= 18) {
        boss = {
          uid: en.uid,
          name: en.name,
          hp: en.hp,
          maxHp: en.maxHp,
          archetype: en.archetype,
          isElite: en.isElite,
          isBoss: true,
          bossPhase: en.bossPhase,
          enraged: en.enraged,
        };
      }
      if (en.uid === p.lastTargetUid && dist <= 15) {
        target = {
          uid: en.uid,
          name: en.name,
          hp: en.hp,
          maxHp: en.maxHp,
          archetype: en.archetype,
          isElite: en.isElite,
          isBoss: en.isBoss,
          bossPhase: en.bossPhase,
          enraged: en.enraged,
        };
      }
    }

    return {
      stamina: Math.round(p.stamina),
      maxStamina: p.maxStamina,
      dodgeCooldown: p.dodgeCooldown,
      dodgeMaxCooldown: DODGE_COOLDOWN,
      specialCooldown: p.specialCooldown,
      specialMaxCooldown: wp.specialCooldown,
      weaponCategory: wp.category,
      weaponName: this.snapshot.equipment.weapon?.name || wp.name,
      weaponSpecialLabel: wp.specialLabel,
      weaponSecondaryLabel: wp.secondaryLabel,
      blocking: p.blocking,
      inCombat: p.inCombatTimer > 0 || !!boss,
      bowCharge: p.bowCharge,
      abilityCooldowns: { ...p.abilityCooldowns },
      abilityMaxCooldowns: { ...p.abilityMaxCooldowns },
      statuses: [...p.statuses],
      target,
      boss,
      activeEnemyCount,
    };
  }

  private handleEnemyHitPlayer(
    attacker: ActiveEnemyEntity | null,
    rawDmg: number,
    status?: StatusEffectType,
    srcX?: number,
    srcY?: number,
    label = 'Enemy'
  ): void {
    const p = this.player;
    const d = this.getDerived();
    p.inCombatTimer = Math.max(p.inCombatTimer, 4.0);

    // Dodge roll invulnerability frames
    if (p.iframeTimer > 0) {
      this.spawnPopup(p.x, p.y - 0.55, 'EVADE', '#7ee8d4', false);
      return;
    }

    // Natural agility/perception dodge chance
    if (Math.random() * 100 < d.dodgeChance * 0.55) {
      this.spawnPopup(p.x, p.y - 0.55, 'DODGE!', '#7ee8d4', true);
      this.callbacks.onPlayerDodged();
      return;
    }

    // Perfectly timed block triggers counterattack & stun!
    if (p.blocking && p.perfectBlockWindow > 0) {
      this.callbacks.onSfx('crit');
      this.callbacks.onScreenShake(0.2);
      this.spawnBurst(p.x, p.y, '#ffe18c', 14);
      this.spawnPopup(p.x, p.y - 0.65, 'PARRY!', '#ffe18c', true);
      p.stamina = Math.min(p.maxStamina, p.stamina + 18);
      if (attacker && !attacker.dying) {
        attacker.statuses = applyStatus(attacker.statuses, 'stun', 1.3);
        const refl = Math.max(6, Math.round(d.atk * 0.95));
        this.applyRawEnemyDamage(attacker, refl, '#ffe18c', true, ' Parry');
        this.callbacks.onPerfectBlock(attacker.name);
      }
      return;
    }

    let mult = 1.0;
    if (p.blocking) {
      mult *= 0.35;
      p.stamina = Math.max(0, p.stamina - 10);
      this.callbacks.onSfx('shield');
      this.spawnPopup(p.x, p.y - 0.55, 'BLOCK', '#89c7ff', false);
    }
    if (hasStatus(p.statuses, 'ward_shield')) mult *= 0.72;
    if (hasStatus(p.statuses, 'guard')) mult *= 0.58;

    const dmg = Math.max(2, Math.round((rawDmg - d.def * 0.52) * mult * (0.92 + Math.random() * 0.16)));
    this.playerHpPool = Math.max(0, this.playerHpPool - dmg);
    p.hitFlash = 0.18;

    const ax = attacker ? attacker.x : (srcX ?? p.x - 1);
    const ay = attacker ? attacker.y : (srcY ?? p.y);
    const ang = Math.atan2(p.y - ay, p.x - ax);
    p.knockVx = Math.cos(ang) * 4.2;
    p.knockVy = Math.sin(ang) * 4.2;

    if (status && !p.blocking && Math.random() < 0.5) {
      p.statuses = applyStatus(p.statuses, status, 3.0);
    }

    this.callbacks.onSfx('hurt');
    this.callbacks.onScreenShake(0.22);
    this.spawnBurst(p.x, p.y, '#ff6b78', 8);
    this.spawnPopup(p.x, p.y - 0.55, `-${dmg}`, '#ff6b78', dmg >= 22);
    this.callbacks.onPlayerDamaged(Math.round(this.playerHpPool), dmg, attacker?.name || label);

    if (this.playerHpPool <= 0) {
      if (this.snapshot.unlockedSkills.includes('phoenix_grace') && !this.snapshot.hero.phoenixUsedThisBattle) {
        const revived = Math.round(d.maxHp * 0.45);
        this.playerHpPool = revived;
        p.iframeTimer = 1.6;
        p.statuses = applyStatus(p.statuses, 'ward_shield', 3.0);
        this.callbacks.onSfx('heal');
        this.spawnPopup(p.x, p.y - 0.7, 'PHOENIX RISE!', '#ffd970', true);
        this.callbacks.onPhoenixRevive(revived);
      } else {
        this.callbacks.onPlayerDied();
      }
    }
  }

  private damageEnemy(
    en: ActiveEnemyEntity,
    rawAtk: number,
    critChance: number,
    critMult: number,
    battleElement: 'physical' | 'fire' | 'frost' | 'holy',
    knockback: number,
    color: string,
    statuses?: Array<{ status: StatusEffectType; chance: number; turns: number }>,
    lifestealRatio?: number
  ): { dmg: number; isCrit: boolean } {
    let raw = rawAtk;
    if (en.weakness === battleElement) raw *= 1.35;
    else if (en.resist === battleElement) raw *= 0.75;
    const isCrit = Math.random() * 100 < critChance;
    if (isCrit) raw *= critMult;
    const defVal = hasStatus(en.statuses, 'weaken') ? en.def * 0.65 : en.def;
    const dmg = Math.max(4, Math.round((raw - defVal * 0.45) * (0.92 + Math.random() * 0.16)));

    const ang = Math.atan2(en.y - this.player.y, en.x - this.player.x);
    en.knockVx += Math.cos(ang) * knockback * (en.isBoss ? 0.18 : 0.7);
    en.knockVy += Math.sin(ang) * knockback * (en.isBoss ? 0.18 : 0.7);

    if (statuses) {
      for (const st of statuses) {
        if (['burn', 'poison', 'freeze', 'stun', 'weaken'].includes(st.status) && Math.random() < st.chance) {
          en.statuses = applyStatus(en.statuses, st.status, Math.max(2, st.turns * 1.4));
        }
      }
    }

    if (lifestealRatio && lifestealRatio > 0) {
      const d = this.getDerived();
      const heal = Math.max(1, Math.round(dmg * lifestealRatio));
      this.playerHpPool = Math.min(d.maxHp, this.playerHpPool + heal);
      this.callbacks.onPlayerHealed(Math.round(this.playerHpPool), Math.round(this.playerMpPool));
    }

    if (isCrit) this.callbacks.onScreenShake(0.18);
    this.applyRawEnemyDamage(en, dmg, color, isCrit);
    this.player.lastTargetUid = en.uid;
    return { dmg, isCrit };
  }

  private applyRawEnemyDamage(
    en: ActiveEnemyEntity,
    dmg: number,
    color: string,
    isCrit: boolean,
    suffix = ''
  ): void {
    if (en.dying) return;
    en.hp = Math.max(0, en.hp - dmg);
    en.hitFlash = 0.14;
    if (en.aiState === 'idle' || en.aiState === 'patrol') en.aiState = 'chase';
    this.spawnBurst(en.x, en.y, color, isCrit ? 12 : 6);
    this.spawnPopup(
      en.x + (Math.random() - 0.5) * 0.3,
      en.y - 0.55,
      `${isCrit ? 'CRIT ' : ''}-${dmg}${suffix}`,
      isCrit ? '#ffe16b' : color,
      isCrit
    );

    if (en.hp <= 0) {
      en.dying = true;
      en.deathTimer = 0;
      if (en.worldEnemyId) {
        this.chunkManager.markEnemyDefeated(en.worldEnemyId, Math.round(en.originX), Math.round(en.originY));
      }
      const bDef = WORLD_BIOMES[en.biome] || WORLD_BIOMES.green_forest;
      const loot = rollBattleLoot(bDef.floorScale, en.isElite, en.isBoss);
      const materialDrops = rollMaterialsFromBattle(en.biome, en.isElite, en.isBoss);
      this.spawnBurst(en.x, en.y, en.isBoss ? '#ff7744' : '#ffe099', en.isBoss ? 34 : 14);
      this.callbacks.onEnemyKilled({
        enemy: en,
        xp: en.xp,
        gold: en.gold,
        dust: en.dust,
        loot,
        materialDrops,
        isBoss: en.isBoss,
        isElite: en.isElite,
        biome: en.biome,
      });
    }
  }

  private movePlayerWithCollision(dx: number, dy: number): void {
    const p = this.player;
    const r = 0.3;
    const nx = p.x + dx;
    if (
      this.chunkManager.isWalkable(Math.round(nx + r), Math.round(p.y)) &&
      this.chunkManager.isWalkable(Math.round(nx - r), Math.round(p.y))
    ) {
      p.x = nx;
    }
    const ny = p.y + dy;
    if (
      this.chunkManager.isWalkable(Math.round(p.x), Math.round(ny + r)) &&
      this.chunkManager.isWalkable(Math.round(p.x), Math.round(ny - r))
    ) {
      p.y = ny;
    }
  }

  private isEnemyInArc(
    en: ActiveEnemyEntity,
    ox: number,
    oy: number,
    aimAngle: number,
    arcWidth: number,
    range: number
  ): boolean {
    const dx = en.x - ox;
    const dy = en.y - oy;
    const dist = Math.hypot(dx, dy);
    if (dist > range + en.radius) return false;
    if (dist < 0.65) return true;
    const ang = Math.atan2(dy, dx);
    let diff = ang - aimAngle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    return Math.abs(diff) <= arcWidth / 2 + 0.18;
  }

  private pointToSegmentDist(px: number, py: number, x1: number, y1: number, x2: number, y2: number): number {
    const l2 = (x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1);
    if (l2 < 0.0001) return Math.hypot(px - x1, py - y1);
    let t = ((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / l2;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (x1 + t * (x2 - x1)), py - (y1 + t * (y2 - y1)));
  }

  private spawnBurst(x: number, y: number, color: string, count: number): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 1.4 + Math.random() * 4.2;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: Math.random() > 0.5 ? 5 : 3,
        color,
        life: 0,
        maxLife: 0.25 + Math.random() * 0.25,
      });
    }
  }

  private spawnPopup(x: number, y: number, text: string, color: string, isCrit: boolean): void {
    this.popups.push({
      id: nextUid('dp'),
      x,
      y,
      text,
      color,
      life: 0,
      maxLife: isCrit ? 0.95 : 0.72,
      isCrit,
    });
  }
}
