import { resolveItemCategory } from '../crafting/engine';
import { EquipmentState } from '../types';
import { WeaponCombatCategory, WeaponProfile } from './types';

export const WEAPON_PROFILES: Record<WeaponCombatCategory, WeaponProfile> = {
  sword: {
    category: 'sword',
    name: 'Sword',
    attackCooldown: 0.34,
    specialCooldown: 4.0,
    staminaCost: 8,
    secondaryStaminaCost: 14,
    specialStaminaCost: 22,
    range: 2.05,
    arcRad: Math.PI * 0.72,
    damageMult: 1.0,
    specialMult: 1.75,
    critBonus: 4,
    knockback: 4.2,
    moveMult: 1.0,
    isRanged: false,
    projectileSpeed: 0,
    comboHits: 3,
    slashStyle: 'slash',
    color: '#ffe8a8',
    sound: 'slash',
    specialSound: 'heavy',
    secondaryLabel: 'Lunge Slash',
    specialLabel: 'Tempest Spin',
  },
  dagger: {
    category: 'dagger',
    name: 'Dagger',
    attackCooldown: 0.2,
    specialCooldown: 3.2,
    staminaCost: 5,
    secondaryStaminaCost: 12,
    specialStaminaCost: 18,
    range: 1.55,
    arcRad: Math.PI * 0.62,
    damageMult: 0.78,
    specialMult: 1.9,
    critBonus: 18,
    knockback: 2.6,
    moveMult: 1.08,
    isRanged: false,
    projectileSpeed: 0,
    comboHits: 4,
    slashStyle: 'thrust',
    color: '#c9f0ff',
    sound: 'slash',
    specialSound: 'crit',
    secondaryLabel: 'Blink Stab',
    specialLabel: 'Shadow Flurry',
  },
  greatsword: {
    category: 'greatsword',
    name: 'Greatsword',
    attackCooldown: 0.62,
    specialCooldown: 5.5,
    staminaCost: 16,
    secondaryStaminaCost: 22,
    specialStaminaCost: 30,
    range: 2.65,
    arcRad: Math.PI * 0.95,
    damageMult: 1.55,
    specialMult: 2.45,
    critBonus: 2,
    knockback: 7.4,
    moveMult: 0.92,
    isRanged: false,
    projectileSpeed: 0,
    comboHits: 2,
    slashStyle: 'slam',
    color: '#ffb46e',
    sound: 'heavy',
    specialSound: 'bossRoar',
    secondaryLabel: 'Guard Cleave',
    specialLabel: 'Earthshatter',
  },
  bow: {
    category: 'bow',
    name: 'Bow',
    attackCooldown: 0.42,
    specialCooldown: 4.5,
    staminaCost: 7,
    secondaryStaminaCost: 10,
    specialStaminaCost: 20,
    range: 8.5,
    arcRad: 0.25,
    damageMult: 0.92,
    specialMult: 1.15,
    critBonus: 12,
    knockback: 3.1,
    moveMult: 1.02,
    isRanged: true,
    projectileSpeed: 13.5,
    comboHits: 1,
    slashStyle: 'thrust',
    color: '#9cf0a6',
    sound: 'flee',
    specialSound: 'crit',
    secondaryLabel: 'Charged Aim',
    specialLabel: 'Arrow Volley',
  },
  spear: {
    category: 'spear',
    name: 'Spear',
    attackCooldown: 0.4,
    specialCooldown: 4.2,
    staminaCost: 10,
    secondaryStaminaCost: 15,
    specialStaminaCost: 22,
    range: 2.95,
    arcRad: Math.PI * 0.36,
    damageMult: 1.1,
    specialMult: 1.85,
    critBonus: 8,
    knockback: 5.5,
    moveMult: 0.98,
    isRanged: false,
    projectileSpeed: 0,
    comboHits: 2,
    slashStyle: 'thrust',
    color: '#d9ecff',
    sound: 'slash',
    specialSound: 'heavy',
    secondaryLabel: 'Sweep Thrust',
    specialLabel: 'Impale Charge',
  },
  staff: {
    category: 'staff',
    name: 'Staff',
    attackCooldown: 0.48,
    specialCooldown: 4.8,
    staminaCost: 6,
    secondaryStaminaCost: 10,
    specialStaminaCost: 18,
    range: 7.5,
    arcRad: 0.45,
    damageMult: 1.05,
    specialMult: 1.65,
    critBonus: 5,
    knockback: 3.4,
    moveMult: 0.99,
    isRanged: true,
    projectileSpeed: 10.5,
    comboHits: 1,
    slashStyle: 'cast',
    color: '#cfa8ff',
    sound: 'skill',
    specialSound: 'fire',
    secondaryLabel: 'Arcane Pulse',
    specialLabel: 'Starburst Nova',
  },
  shield: {
    category: 'shield',
    name: 'Shield',
    attackCooldown: 0.46,
    specialCooldown: 4.8,
    staminaCost: 11,
    secondaryStaminaCost: 8,
    specialStaminaCost: 20,
    range: 1.85,
    arcRad: Math.PI * 0.8,
    damageMult: 0.88,
    specialMult: 1.55,
    critBonus: 2,
    knockback: 8.2,
    moveMult: 0.94,
    isRanged: false,
    projectileSpeed: 0,
    comboHits: 2,
    slashStyle: 'block',
    color: '#95c9ff',
    sound: 'shield',
    specialSound: 'heavy',
    secondaryLabel: 'Fortify Guard',
    specialLabel: 'Aegis Bash',
  },
};

export function resolveEquippedWeaponCategory(equipment: EquipmentState): WeaponCombatCategory {
  if (equipment.weapon) {
    const cat = resolveItemCategory(equipment.weapon);
    if (cat in WEAPON_PROFILES) {
      return cat as WeaponCombatCategory;
    }
  }
  if (equipment.helm && resolveItemCategory(equipment.helm) === 'shield') {
    return 'shield';
  }
  return 'sword';
}

export function getWeaponProfile(equipment: EquipmentState): WeaponProfile {
  return WEAPON_PROFILES[resolveEquippedWeaponCategory(equipment)];
}

export function getArmorMoveMultiplier(equipment: EquipmentState): number {
  let mult = 1.0;
  if (equipment.armor) {
    const cat = resolveItemCategory(equipment.armor);
    const mat = equipment.armor.materialId || '';
    if (cat === 'armor') {
      mult -= mat === 'hide' || mat === 'cloth' ? 0.01 : mat === 'mithril_ore' ? 0 : 0.05;
    }
  }
  if (equipment.helm && resolveItemCategory(equipment.helm) === 'shield') {
    mult -= 0.03;
  }
  if (equipment.weapon) {
    mult *= getWeaponProfile(equipment).moveMult;
  }
  return Math.max(0.84, Math.min(1.1, mult));
}

export function getWeaponElementColor(equipment: EquipmentState): string {
  const el = equipment.weapon?.element;
  switch (el) {
    case 'fire': return '#ff8243';
    case 'water': return '#4dbdff';
    case 'ice': return '#8be9ff';
    case 'lightning': return '#ffe259';
    case 'wind': return '#96f2c7';
    case 'earth': return '#d1a36f';
    case 'nature': return '#70e388';
    case 'light': return '#fff0a3';
    case 'shadow': return '#b07dff';
    case 'blood': return '#e84f63';
    case 'poison': return '#76eb6c';
    case 'arcane': return '#c49eff';
    default: return getWeaponProfile(equipment).color;
  }
}
