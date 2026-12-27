import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Anvil,
  Backpack,
  BookOpen,
  Compass,
  FlaskConical,
  GitBranch,
  KeyRound,
  Pause,
  Sparkles,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AbilityLabModal } from './components/AbilityLabModal';
import { BattleView } from './components/BattleView';
import { CharacterStatusModal } from './components/CharacterStatusModal';
import { CombatHud } from './components/CombatHud';
import { CraftingModal } from './components/CraftingModal';
import {
  BestiaryModal,
  GameOverModal,
  PauseModal,
  VictoryModal,
} from './components/EndModals';
import { InventoryModal } from './components/InventoryModal';
import { OpenWorldCanvas, OpenWorldPopup } from './components/OpenWorldCanvas';
import { ShrineModal } from './components/ShrineModal';
import { SkillTreeModal } from './components/SkillTreeModal';
import { TitleScreen } from './components/TitleScreen';
import { WorldMinimap } from './components/WorldMinimap';
import {
  checkAwakenings,
  computeEffectiveAbilityStats,
  createStarterAbilityState,
  discoverAnyScroll,
  discoverFromBiome,
  discoverFromTraining,
  grantAbilityUsageAndEvolve,
  synthesizeAbility,
} from './game/abilities/combiner';
import { EVOLUTION_LABELS } from './game/abilities/definitions';
import { AbilityBlueprintInput, AbilitySystemState } from './game/abilities/types';
import { audio, MusicTrack } from './game/audio';
import {
  applyTraining,
  createOrdinaryCharacter,
  formatAttributeBoosts,
} from './game/character/training';
import { CharacterState, TrainingTrackId } from './game/character/types';
import { RealTimeCombatEngine } from './game/combat/engine';
import { CombatHudSnapshot } from './game/combat/types';
import {
  addMaterials,
  applyBattleDurabilityWear,
  computeEquipmentAbilitySynergy,
  craftModularItem,
  createStarterCraftingState,
  discoverRandomRecipe,
  fuseExistingGearWithCatalyst,
  gatherMaterialsFromWorldObject,
  getRepairCostGold,
  normalizeCraftingState,
  repairEquipmentItem,
  rollMaterialsFromBattle,
  upgradeEquipmentItem,
} from './game/crafting/engine';
import { MATERIALS } from './game/crafting/definitions';
import {
  CraftBlueprintInput,
  CraftingSystemState,
  MaterialId,
} from './game/crafting/types';
import {
  createConsumable,
  generateGear,
  nextUid,
  RARITY_COLORS,
  SKILL_MAP,
  TOTAL_SKILLS,
} from './game/data';
import {
  addOrStackItem,
  applyStatus,
  applyXpAndLevel,
  calcEnemyDamage,
  calcPlayerDamage,
  computeDerivedStats,
  createBattleEnemy,
  createBattleState,
  createInitialEquipment,
  createInitialHero,
  createInitialInventory,
  createInitialRunStats,
  hasStatus,
  pickEnemyIntent,
  removeOneConsumable,
  rollBattleLoot,
  tickStatuses,
} from './game/engine';
import {
  ActiveModal,
  BattleFloatingText,
  BattleState,
  ConsumableKind,
  EnemyId,
  EquipmentState,
  EquipSlot,
  GameRunStats,
  GameScreen,
  GearItem,
  HeroStats,
  InventoryItem,
  ToastNotice,
} from './game/types';
import { WORLD_BIOMES, sampleBiome } from './game/world/biomes';
import { chunkKey, worldToChunk } from './game/world/chunkGenerator';
import { ChunkManager } from './game/world/chunkManager';
import { normalizeSeed, randomSeedString } from './game/world/noise';
import { DiscoveredPoi, WorldBiomeId, WorldObject } from './game/world/types';
import {
  clearOpenWorldSave,
  loadOpenWorld,
  saveOpenWorld,
} from './game/world/worldStorage';

function sleep(ms: number): Promise<void> {
  return new Promise((res) => window.setTimeout(res, ms));
}

function findWorldPath(
  cm: ChunkManager,
  sx: number,
  sy: number,
  gx: number,
  gy: number,
  maxSteps = 44
): Array<{ x: number; y: number }> {
  if (sx === gx && sy === gy) return [];
  const queue: Array<{ x: number; y: number; path: Array<{ x: number; y: number }> }> = [
    { x: sx, y: sy, path: [] },
  ];
  const visited = new Set<string>([`${sx},${sy}`]);
  const dirs = [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0],
  ];

  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (cur.path.length >= maxSteps) continue;
    for (const [dx, dy] of dirs) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      const key = `${nx},${ny}`;
      if (visited.has(key)) continue;
      if (Math.abs(nx - sx) > 36 || Math.abs(ny - sy) > 36) continue;
      if (nx === gx && ny === gy) {
        const tile = cm.getTile(nx, ny);
        if (tile && tile.walkable) return [...cur.path, { x: nx, y: ny }];
      }
      if (!cm.isWalkable(nx, ny)) continue;
      visited.add(key);
      queue.push({ x: nx, y: ny, path: [...cur.path, { x: nx, y: ny }] });
    }
  }
  return [];
}

export default function App() {
  const [screen, setScreen] = useState<GameScreen>('TITLE');
  const [modal, setModal] = useState<ActiveModal>(null);
  const [muted, setMuted] = useState(false);

  const initialSeedLabelRef = useRef<string>(randomSeedString());
  const chunkManagerRef = useRef<ChunkManager>(
    new ChunkManager(normalizeSeed(initialSeedLabelRef.current))
  );
  const [seedLabel, setSeedLabel] = useState<string>(initialSeedLabelRef.current);
  const [worldVersion, setWorldVersion] = useState(0);

  const [heroX, setHeroX] = useState(2);
  const [heroY, setHeroY] = useState(4);
  const [heroFacing, setHeroFacing] = useState<'left' | 'right' | 'up' | 'down'>('right');
  const [isMoving, setIsMoving] = useState(false);
  const [shakeTick, setShakeTick] = useState(0);
  const [shakeIntensity, setShakeIntensity] = useState(0.22);
  const [combatHud, setCombatHud] = useState<CombatHudSnapshot>(() => ({
    stamina: 100,
    maxStamina: 100,
    dodgeCooldown: 0,
    dodgeMaxCooldown: 0.72,
    specialCooldown: 0,
    specialMaxCooldown: 4,
    weaponCategory: 'sword',
    weaponName: 'Worn Shortsword',
    weaponSpecialLabel: 'Tempest Spin',
    weaponSecondaryLabel: 'Lunge Slash',
    blocking: false,
    inCombat: false,
    bowCharge: 0,
    abilityCooldowns: {},
    abilityMaxCooldowns: {},
    statuses: [],
    target: null,
    boss: null,
    activeEnemyCount: 0,
  }));

  const [discoveredChunks, setDiscoveredChunks] = useState<string[]>([]);
  const [discoveredBiomes, setDiscoveredBiomes] = useState<WorldBiomeId[]>(['green_forest']);
  const [discoveredPois, setDiscoveredPois] = useState<DiscoveredPoi[]>([]);
  const [discoveryBanner, setDiscoveryBanner] = useState<{ title: string; subtitle: string } | null>(null);

  const [hero, setHero] = useState<HeroStats>(() => createInitialHero());
  const [character, setCharacter] = useState<CharacterState>(() => createOrdinaryCharacter());
  const characterRef = useRef<CharacterState>(character);
  const [abilityState, setAbilityState] = useState<AbilitySystemState>(() => createStarterAbilityState());
  const abilityStateRef = useRef<AbilitySystemState>(abilityState);
  const [craftingState, setCraftingState] = useState<CraftingSystemState>(() => createStarterCraftingState());
  const craftingStateRef = useRef<CraftingSystemState>(craftingState);
  const [equipment, setEquipment] = useState<EquipmentState>(() => createInitialEquipment());
  const [inventory, setInventory] = useState<InventoryItem[]>(() => createInitialInventory());
  const [unlockedSkills, setUnlockedSkills] = useState<string[]>([]);
  const [stats, setStats] = useState<GameRunStats>(() => createInitialRunStats());
  const [battle, setBattle] = useState<BattleState | null>(null);
  const [battleContext, setBattleContext] = useState<{
    enemyId: string | null;
    wx: number;
    wy: number;
    biome: WorldBiomeId;
    floorScale: number;
    isBoss: boolean;
  } | null>(null);

  const [toasts, setToasts] = useState<ToastNotice[]>([]);
  const [popups, setPopups] = useState<OpenWorldPopup[]>([]);

  const [savedMeta, setSavedMeta] = useState<{ summary: string; level: number } | null>(() => {
    const s = loadOpenWorld();
    if (!s) return null;
    const b = sampleBiome(s.seed, s.playerX, s.playerY).biome;
    return { summary: `${s.seedLabel} · ${WORLD_BIOMES[b].name}`, level: s.hero.level };
  });

  const walkQueueRef = useRef<Array<{ x: number; y: number }>>([]);
  const heldKeysRef = useRef<Set<string>>(new Set());
  const lastMoveTimeRef = useRef(0);
  const battleBusyRef = useRef(false);
  const bannerTimerRef = useRef<number | null>(null);
  const stepsSinceTrainRef = useRef(0);

  useEffect(() => {
    characterRef.current = character;
  }, [character]);

  useEffect(() => {
    abilityStateRef.current = abilityState;
  }, [abilityState]);

  useEffect(() => {
    craftingStateRef.current = craftingState;
  }, [craftingState]);

  const currentBiome: WorldBiomeId = useMemo(() => {
    const tile = chunkManagerRef.current.getTile(heroX, heroY);
    if (tile) return tile.biome;
    return sampleBiome(chunkManagerRef.current.seed, heroX, heroY).biome;
  }, [heroX, heroY, worldVersion]);

  const currentBiomeDef = WORLD_BIOMES[currentBiome];

  const derived = useMemo(
    () => computeDerivedStats(hero, equipment, unlockedSkills, character),
    [hero, equipment, unlockedSkills, character]
  );

  const showBanner = useCallback((title: string, subtitle: string) => {
    setDiscoveryBanner({ title, subtitle });
    if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
    bannerTimerRef.current = window.setTimeout(() => setDiscoveryBanner(null), 2600);
  }, []);

  const pushToast = useCallback((text: string, tone: ToastNotice['tone'] = 'amber') => {
    const id = nextUid('toast');
    setToasts((prev) => [...prev.slice(-3), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const pushPopup = useCallback((wx: number, wy: number, text: string, color: string) => {
    const id = nextUid('pop');
    const createdAt = performance.now();
    setPopups((prev) => [...prev.slice(-8), { id, wx, wy, text, color, createdAt }]);
    window.setTimeout(() => {
      setPopups((prev) => prev.filter((p) => p.id !== id));
    }, 1400);
  }, []);

  useEffect(() => {
    setHero((prev) => {
      const clampedHp = Math.min(prev.hp, derived.maxHp);
      const clampedMp = Math.min(prev.mp, derived.maxMp);
      if (clampedHp === prev.hp && clampedMp === prev.mp) return prev;
      return { ...prev, hp: Math.max(0, clampedHp), mp: Math.max(0, clampedMp) };
    });
  }, [derived.maxHp, derived.maxMp]);

  // Dynamic music matched to open-world biome & battle state
  useEffect(() => {
    let track: MusicTrack = 'title';
    if (screen === 'TITLE') track = 'title';
    else if (screen === 'BATTLE') track = battle?.isBossBattle ? 'boss' : 'battle';
    else if (screen === 'VICTORY') track = 'victory';
    else if (screen === 'GAME_OVER') track = 'none';
    else track = currentBiomeDef.musicTrack;
    audio.playMusic(track);
  }, [screen, battle?.isBossBattle, currentBiomeDef.musicTrack]);

  const persistWorld = useCallback(
    (override?: {
      playerX?: number;
      playerY?: number;
      hero?: HeroStats;
      character?: CharacterState;
      abilities?: AbilitySystemState;
      crafting?: CraftingSystemState;
      equipment?: EquipmentState;
      inventory?: InventoryItem[];
      unlockedSkills?: string[];
      stats?: GameRunStats;
      discoveredChunks?: string[];
      discoveredBiomes?: WorldBiomeId[];
      discoveredPois?: DiscoveredPoi[];
      seedLabel?: string;
    }) => {
      const cm = chunkManagerRef.current;
      const px = override?.playerX ?? heroX;
      const py = override?.playerY ?? heroY;
      const h = override?.hero ?? hero;
      const sl = override?.seedLabel ?? seedLabel;
      const b = sampleBiome(cm.seed, px, py).biome;

      saveOpenWorld({
        version: 2,
        seed: cm.seed,
        seedLabel: sl,
        playerX: px,
        playerY: py,
        playerFacing: heroFacing,
        discoveredChunks: override?.discoveredChunks ?? discoveredChunks,
        discoveredBiomes: override?.discoveredBiomes ?? discoveredBiomes,
        discoveredPois: override?.discoveredPois ?? discoveredPois,
        deltas: cm.exportDeltas(),
        hero: h,
        character: override?.character ?? characterRef.current,
        abilities: override?.abilities ?? abilityStateRef.current,
        crafting: override?.crafting ?? craftingStateRef.current,
        equipment: override?.equipment ?? equipment,
        inventory: override?.inventory ?? inventory,
        unlockedSkills: override?.unlockedSkills ?? unlockedSkills,
        stats: override?.stats ?? stats,
        savedAt: Date.now(),
      });
      setSavedMeta({ summary: `${sl} · ${WORLD_BIOMES[b].name}`, level: h.level });
    },
    [
      heroX,
      heroY,
      heroFacing,
      hero,
      seedLabel,
      discoveredChunks,
      discoveredBiomes,
      discoveredPois,
      equipment,
      inventory,
      unlockedSkills,
      stats,
    ]
  );

  const mutateCombatStats = useCallback(
    (updater: (prev: CharacterState['combatStats']) => CharacterState['combatStats']) => {
      const prev = characterRef.current;
      const next: CharacterState = {
        ...prev,
        combatStats: updater(prev.combatStats),
      };
      characterRef.current = next;
      setCharacter(next);
      return next;
    },
    []
  );

  const trainActivity = useCallback(
    (
      trackId: TrainingTrackId,
      bonusXp = 0,
      opts?: { popup?: boolean; wx?: number; wy?: number; toastGain?: boolean }
    ) => {
      const { character: nextChar, result } = applyTraining(characterRef.current, trackId, bonusXp);
      characterRef.current = nextChar;
      setCharacter(nextChar);

      if (result.leveledUp) {
        const boosts = formatAttributeBoosts(result.attributeBoosts);
        audio.sfx('levelUp');
        pushToast(
          `${trackId.charAt(0).toUpperCase() + trackId.slice(1)} Mastery Lv.${result.newLevel}! ${boosts}`,
          'emerald'
        );
        if (opts?.popup && opts.wx !== undefined && opts.wy !== undefined) {
          pushPopup(opts.wx, opts.wy, `${trackId.toUpperCase()} LV.${result.newLevel}!`, '#8ef0b0');
        }
        // Training mastery unlocks modular ability components!
        const unlockRes = discoverFromTraining(abilityStateRef.current, trackId, result.newLevel);
        if (unlockRes.label) {
          abilityStateRef.current = unlockRes.state;
          setAbilityState(unlockRes.state);
          pushToast(`Training Discovery: ${unlockRes.label}! (Lab: L)`, 'sky');
        }
      } else if (opts?.toastGain) {
        pushToast(result.label, result.efficiency < 1 ? 'amber' : 'sky');
      }

      if (result.weaponMasteryUp) {
        pushToast(`Short Blade Mastery Lv.${result.weaponMasteryUp}! (+4% Weapon ATK)`, 'amber');
      }

      for (const m of result.newMilestones) {
        audio.sfx('skill');
        pushToast(`Milestone: ${m.title} — ${m.desc}`, 'emerald');
      }

      return { character: nextChar, result };
    },
    [pushToast, pushPopup]
  );

  // Check chunk loading, unloading, biome discovery, and POI discovery whenever hero moves
  const syncChunksAndDiscovery = useCallback(
    (px: number, py: number) => {
      const cm = chunkManagerRef.current;
      const res = cm.ensureAround(px, py);
      if (res.changed) setWorldVersion((v) => v + 1);

      const { cx, cy } = worldToChunk(px, py);
      const ck = chunkKey(cx, cy);
      let nextDiscChunks = discoveredChunks;
      if (!discoveredChunks.includes(ck)) {
        nextDiscChunks = [...discoveredChunks, ck];
        setDiscoveredChunks(nextDiscChunks);
      }

      const biomeHere = cm.getTile(px, py)?.biome || sampleBiome(cm.seed, px, py).biome;
      let nextDiscBiomes = discoveredBiomes;
      let nextAbilities = abilityStateRef.current;
      if (!discoveredBiomes.includes(biomeHere)) {
        nextDiscBiomes = [...discoveredBiomes, biomeHere];
        setDiscoveredBiomes(nextDiscBiomes);
        showBanner(WORLD_BIOMES[biomeHere].name, WORLD_BIOMES[biomeHere].subtitle);
        audio.sfx('key');
        const bDisc = discoverFromBiome(nextAbilities, biomeHere, 'exploration');
        if (bDisc.label) {
          nextAbilities = bDisc.state;
          pushToast(`Discovered ${bDisc.label}! (Press L for Ability Lab)`, 'sky');
        }
        const awCheck = checkAwakenings(nextAbilities, {
          bossDefeated: stats.bossDefeated,
          biomesDiscovered: nextDiscBiomes.length,
        });
        if (awCheck.unlocked.length > 0) {
          nextAbilities = awCheck.state;
          for (const aw of awCheck.unlocked) {
            audio.sfx('levelUp');
            pushToast(`Awakening Unlocked: ${aw.name}!`, 'amber');
          }
        }
        if (nextAbilities !== abilityStateRef.current) {
          abilityStateRef.current = nextAbilities;
          setAbilityState(nextAbilities);
        }
      }

      const poiHere = cm.getPoiAt(px, py);
      let nextDiscPois = discoveredPois;
      if (poiHere && !discoveredPois.some((p) => p.id === poiHere.id)) {
        nextDiscPois = [
          ...discoveredPois,
          {
            id: poiHere.id,
            type: poiHere.type,
            name: poiHere.name,
            biome: poiHere.biome,
            wx: poiHere.wx,
            wy: poiHere.wy,
          },
        ];
        setDiscoveredPois(nextDiscPois);
        showBanner(poiHere.name, poiHere.description);
        audio.sfx('chest');
        const pDisc = discoverAnyScroll(
          abilityStateRef.current,
          'hidden_location',
          `Uncovered at ${poiHere.name} (${poiHere.type}).`
        );
        if (pDisc.label) {
          nextAbilities = pDisc.state;
          abilityStateRef.current = nextAbilities;
          setAbilityState(nextAbilities);
          pushToast(`Hidden Discovery at ${poiHere.name}: ${pDisc.label}!`, 'sky');
        }
      }

      if (nextDiscChunks !== discoveredChunks || nextDiscBiomes !== discoveredBiomes || nextDiscPois !== discoveredPois) {
        persistWorld({
          playerX: px,
          playerY: py,
          abilities: nextAbilities,
          discoveredChunks: nextDiscChunks,
          discoveredBiomes: nextDiscBiomes,
          discoveredPois: nextDiscPois,
        });
      }
    },
    [discoveredChunks, discoveredBiomes, discoveredPois, showBanner, persistWorld, pushToast, stats.bossDefeated]
  );

  const handleToggleMute = useCallback(() => {
    audio.unlock();
    setMuted(audio.toggleMute());
  }, []);

  const startNewWorld = useCallback(
    (requestedSeed: string) => {
      audio.unlock();
      audio.sfx('ui');
      clearOpenWorldSave();
      const label = requestedSeed.trim() || randomSeedString();
      const numericSeed = normalizeSeed(label);
      chunkManagerRef.current.reset(numericSeed);
      chunkManagerRef.current.ensureAround(2, 4);

      const freshHero = createInitialHero();
      const freshChar = createOrdinaryCharacter();
      const freshAbilities = createStarterAbilityState();
      const freshCrafting = createStarterCraftingState();
      const freshEq = createInitialEquipment();
      const freshInv = createInitialInventory();
      const freshStats = createInitialRunStats();

      characterRef.current = freshChar;
      abilityStateRef.current = freshAbilities;
      craftingStateRef.current = freshCrafting;
      stepsSinceTrainRef.current = 0;

      setSeedLabel(label);
      setHeroX(2);
      setHeroY(4);
      setHeroFacing('right');
      setHero(freshHero);
      setCharacter(freshChar);
      setAbilityState(freshAbilities);
      setCraftingState(freshCrafting);
      setEquipment(freshEq);
      setInventory(freshInv);
      setUnlockedSkills([]);
      setStats(freshStats);
      setDiscoveredChunks(['0,0']);
      setDiscoveredBiomes(['green_forest']);
      setDiscoveredPois([
        {
          id: 'poi_start_village',
          type: 'village',
          name: 'Emberleaf Village',
          biome: 'green_forest',
          wx: 2,
          wy: 2,
        },
      ]);
      setWorldVersion((v) => v + 1);
      setBattle(null);
      setBattleContext(null);
      setModal(null);
      walkQueueRef.current = [];
      combatEngineRef.current?.resetForNewWorld(
        chunkManagerRef.current,
        {
          hero: freshHero,
          character: freshChar,
          abilityState: freshAbilities,
          equipment: freshEq,
          unlockedSkills: [],
        },
        2,
        4
      );
      setScreen('EXPLORE');
      showBanner('Emberleaf Village', `Green Forest · Seed ${label}`);
      pushToast('Real-time combat ready! WASD Move · LMB Attack · Space Dodge · Q Block · 1–6 Skills · G Forge · F Interact.', 'amber');
      saveOpenWorld({
        version: 2,
        seed: numericSeed,
        seedLabel: label,
        playerX: 2,
        playerY: 4,
        playerFacing: 'right',
        discoveredChunks: ['0,0'],
        discoveredBiomes: ['green_forest'],
        discoveredPois: [
          {
            id: 'poi_start_village',
            type: 'village',
            name: 'Emberleaf Village',
            biome: 'green_forest',
            wx: 2,
            wy: 2,
          },
        ],
        deltas: {},
        hero: freshHero,
        character: freshChar,
        abilities: freshAbilities,
        crafting: freshCrafting,
        equipment: freshEq,
        inventory: freshInv,
        unlockedSkills: [],
        stats: freshStats,
        savedAt: Date.now(),
      });
      setSavedMeta({ summary: `${label} · Green Forest`, level: 1 });
    },
    [showBanner, pushToast]
  );

  const continueWorld = useCallback(() => {
    audio.unlock();
    audio.sfx('ui');
    const saved = loadOpenWorld();
    if (!saved) {
      startNewWorld(randomSeedString());
      return;
    }
    const loadedChar = saved.character ?? createOrdinaryCharacter();
    const loadedAbilities = saved.abilities ?? createStarterAbilityState();
    const loadedCrafting = normalizeCraftingState(saved.crafting);
    characterRef.current = loadedChar;
    abilityStateRef.current = loadedAbilities;
    craftingStateRef.current = loadedCrafting;
    stepsSinceTrainRef.current = 0;

    chunkManagerRef.current.reset(saved.seed, saved.deltas);
    chunkManagerRef.current.ensureAround(saved.playerX, saved.playerY);
    setSeedLabel(saved.seedLabel);
    setHeroX(saved.playerX);
    setHeroY(saved.playerY);
    setHeroFacing(saved.playerFacing || 'right');
    setHero(saved.hero);
    setCharacter(loadedChar);
    setAbilityState(loadedAbilities);
    setCraftingState(loadedCrafting);
    setEquipment(saved.equipment);
    setInventory(saved.inventory);
    setUnlockedSkills(saved.unlockedSkills);
    setStats(saved.stats);
    setDiscoveredChunks(saved.discoveredChunks || []);
    setDiscoveredBiomes(saved.discoveredBiomes || ['green_forest']);
    setDiscoveredPois(saved.discoveredPois || []);
    setWorldVersion((v) => v + 1);
    setBattle(null);
    setBattleContext(null);
    setModal(null);
    walkQueueRef.current = [];
    combatEngineRef.current?.resetForNewWorld(
      chunkManagerRef.current,
      {
        hero: saved.hero,
        character: loadedChar,
        abilityState: loadedAbilities,
        equipment: saved.equipment,
        unlockedSkills: saved.unlockedSkills,
      },
      saved.playerX,
      saved.playerY
    );
    setScreen('EXPLORE');
    const bName = WORLD_BIOMES[sampleBiome(saved.seed, saved.playerX, saved.playerY).biome].name;
    showBanner(bName, `Resumed Seed ${saved.seedLabel}`);
  }, [startNewWorld, showBanner]);

  const engageBattle = useCallback(
    (
      pack: EnemyId[],
      worldEnemyId: string | null,
      wx: number,
      wy: number,
      biome: WorldBiomeId,
      isBoss = false
    ) => {
      walkQueueRef.current = [];
      heldKeysRef.current.clear();
      const bDef = WORLD_BIOMES[biome];
      const bs = createBattleState(pack, bDef.floorScale, bDef.musicTrack, worldEnemyId);
      setHero((h) => ({ ...h, phoenixUsedThisBattle: false }));
      setStats((prev) => {
        const seen = new Set(prev.seenEnemies);
        pack.forEach((id) => seen.add(id));
        return { ...prev, seenEnemies: Array.from(seen) };
      });
      setBattleContext({
        enemyId: worldEnemyId,
        wx,
        wy,
        biome,
        floorScale: bDef.floorScale,
        isBoss: isBoss || bs.isBossBattle,
      });
      if (bs.isBossBattle) {
        audio.sfx('bossRoar');
        window.setTimeout(() => {
          setBattle((b) => (b ? { ...b, bossBanner: null } : b));
        }, 2100);
      } else {
        audio.sfx('slash');
      }
      setBattle(bs);
      setScreen('BATTLE');
    },
    []
  );

  // Contextual interact prompt above player
  const interactPrompt = useMemo(() => {
    if (screen !== 'EXPLORE' || modal) return null;
    const cm = chunkManagerRef.current;
    const adj = [
      [0, 0],
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0],
    ];
    for (const [dx, dy] of adj) {
      const obj = cm.getObjectAt(heroX + dx, heroY + dy);
      if (!obj || obj.removed) continue;
      if (obj.type === 'shrine') return 'E · Sanctuary Shrine';
      if (obj.type === 'chest' && !obj.opened) return 'E · Open Chest';
      if (obj.type === 'mimic_chest' && !obj.opened) return 'E · Open Chest';
      if (obj.type === 'locked_chest' && !obj.opened)
        return hero.keys > 0 ? 'E · Unlock Vault Chest' : 'Locked · Needs Vault Key';
      if (obj.type === 'tome' && !obj.opened) return 'E · Claim Skill Tome (+1 SP)';
      if (obj.type === 'signpost' && obj.label) return `Sign · ${obj.label}`;
    }
    return null;
  }, [screen, modal, heroX, heroY, worldVersion, hero.keys]);

  const interactObject = useCallback(
    (obj: WorldObject) => {
      if (obj.removed) return;
      const cm = chunkManagerRef.current;
      const bDef = WORLD_BIOMES[cm.getTile(obj.wx, obj.wy)?.biome || currentBiome];

      if (obj.type === 'shrine') {
        audio.sfx('ui');
        setModal('SHRINE');
        return;
      }

      if (obj.type === 'signpost') {
        audio.sfx('ui');
        pushToast(`${obj.label || 'Crossroads'} — Follow roads east-northeast for the Obsidian Throne.`, 'sky');
        return;
      }

      if (obj.type === 'mimic_chest' && !obj.opened) {
        cm.markObjectOpened(obj);
        setWorldVersion((v) => v + 1);
        persistWorld();
        pushToast('Ambush! The chest was a Treasure Mimic!', 'crimson');
        engageBattle(['treasure_mimic'], null, obj.wx, obj.wy, bDef.id);
        return;
      }

      if (obj.type === 'locked_chest' && !obj.opened) {
        if (hero.keys <= 0) {
          audio.sfx('bump');
          pushToast('Locked Vault Chest — find a Vault Key in caves/dungeons or buy one at a Shrine.', 'amber');
          return;
        }
        audio.sfx('key');
        cm.markObjectOpened(obj);
        const lootGear = generateGear(bDef.floorScale, bDef.floorScale >= 2 ? 'mythic' : 'rare');
        const gold = 80 + bDef.floorScale * 35;
        const dust = 20 + bDef.floorScale * 8;
        const nextHero = {
          ...hero,
          keys: hero.keys - 1,
          gold: hero.gold + gold,
          dust: hero.dust + dust,
        };
        const nextInv = addOrStackItem(removeOneConsumable(inventory, 'vault_key'), lootGear);
        const nextStats = { ...stats, chestsOpened: stats.chestsOpened + 1, lootFound: stats.lootFound + 1 };
        setHero(nextHero);
        setInventory(nextInv);
        setStats(nextStats);
        setWorldVersion((v) => v + 1);
        pushPopup(obj.wx, obj.wy, `+${gold}g · ${RARITY_COLORS[lootGear.rarity].label}`, RARITY_COLORS[lootGear.rarity].text);
        pushToast(`Vault unlocked! Found ${lootGear.name}, ${gold}g & ${dust} Dust!`, 'emerald');
        audio.sfx('chest');
        persistWorld({ hero: nextHero, inventory: nextInv, stats: nextStats });
        return;
      }

      if (obj.type === 'chest' && !obj.opened) {
        audio.sfx('chest');
        cm.markObjectOpened(obj);
        const gold = 34 + bDef.floorScale * 22 + Math.floor(Math.random() * 18);
        const nextHero = { ...hero, gold: hero.gold + gold };
        let nextInv = inventory;
        let foundText = `${gold} Gold`;
        if (Math.random() < 0.72) {
          const gear = generateGear(bDef.floorScale);
          nextInv = addOrStackItem(nextInv, gear);
          foundText = `${gear.name} & ${gold}g`;
        } else {
          const pot = createConsumable(Math.random() > 0.4 ? 'hp_potion' : 'ember_bomb', 1);
          nextInv = addOrStackItem(nextInv, pot);
          foundText = `${pot.name} & ${gold}g`;
        }
        let nextAbilities = abilityStateRef.current;
        if (Math.random() < 0.45) {
          const sc = discoverAnyScroll(nextAbilities, 'scroll', `Found inside a chest in ${bDef.name}.`);
          if (sc.label) {
            nextAbilities = sc.state;
            abilityStateRef.current = nextAbilities;
            setAbilityState(nextAbilities);
            foundText = `${foundText} + ${sc.label}`;
          }
        }
        let nextCrafting = craftingStateRef.current;
        if (Math.random() < 0.55) {
          const rDisc = discoverRandomRecipe(nextCrafting, 'chest', `Found in a chest within ${bDef.name}.`);
          if (rDisc.recipe) {
            nextCrafting = rDisc.state;
            craftingStateRef.current = nextCrafting;
            setCraftingState(nextCrafting);
            foundText = `${foundText} + Recipe: ${rDisc.recipe.name}`;
          }
        }
        const nextStats = { ...stats, chestsOpened: stats.chestsOpened + 1, lootFound: stats.lootFound + 1 };
        setHero(nextHero);
        setInventory(nextInv);
        setStats(nextStats);
        setWorldVersion((v) => v + 1);
        pushPopup(obj.wx, obj.wy, `+${gold}g`, '#ffd86b');
        pushToast(`Opened chest: ${foundText}`, 'amber');
        persistWorld({ hero: nextHero, inventory: nextInv, stats: nextStats, abilities: nextAbilities, crafting: nextCrafting });
        return;
      }

      if (obj.type === 'tome' && !obj.opened) {
        audio.sfx('skill');
        cm.markObjectOpened(obj);
        cm.markObjectRemoved(obj);
        const nextHero = { ...hero, skillPoints: hero.skillPoints + 1 };
        const bookRes = discoverAnyScroll(
          abilityStateRef.current,
          'book',
          `Deciphered from an Ancient Tome in ${bDef.name}.`
        );
        const recRes = discoverRandomRecipe(
          craftingStateRef.current,
          'ancient_book',
          `Recorded inside an Ancient Tome in ${bDef.name}.`
        );
        abilityStateRef.current = bookRes.state;
        craftingStateRef.current = recRes.state;
        setAbilityState(bookRes.state);
        setCraftingState(recRes.state);
        setHero(nextHero);
        setWorldVersion((v) => v + 1);
        pushPopup(obj.wx, obj.wy, bookRes.label ? `+1 SP · ${bookRes.label}` : '+1 Skill Point!', '#d29bff');
        pushToast(
          `Ancient Tome claimed! +1 SP${bookRes.label ? ` · ${bookRes.label}` : ''}${recRes.recipe ? ` · Recipe: ${recRes.recipe.name}` : ''}`,
          'sky'
        );
        persistWorld({ hero: nextHero, abilities: bookRes.state, crafting: recRes.state });
        return;
      }

      if (obj.type === 'key_pickup') {
        audio.sfx('key');
        cm.markObjectRemoved(obj);
        const nextHero = { ...hero, keys: hero.keys + 1 };
        const nextInv = addOrStackItem(inventory, createConsumable('vault_key', 1));
        setHero(nextHero);
        setInventory(nextInv);
        setWorldVersion((v) => v + 1);
        pushPopup(obj.wx, obj.wy, '+1 Vault Key', '#78e6ff');
        persistWorld({ hero: nextHero, inventory: nextInv });
        return;
      }

      if (obj.type === 'gold_pile') {
        audio.sfx('coin');
        cm.markObjectRemoved(obj);
        const gold = 20 + bDef.floorScale * 14;
        const nextHero = { ...hero, gold: hero.gold + gold };
        setHero(nextHero);
        setWorldVersion((v) => v + 1);
        pushPopup(obj.wx, obj.wy, `+${gold}g`, '#ffd86b');
        persistWorld({ hero: nextHero });
        return;
      }

      if (obj.type === 'potion_pickup') {
        audio.sfx('coin');
        cm.markObjectRemoved(obj);
        const nextInv = addOrStackItem(inventory, createConsumable('hp_potion', 1));
        setInventory(nextInv);
        setWorldVersion((v) => v + 1);
        pushPopup(obj.wx, obj.wy, '+1 HP Potion', '#ff9aa8');
        persistWorld({ inventory: nextInv });
        return;
      }

      // Gather / harvest destructible world objects (trees, rocks, crates, urns, crystals, bushes)
      if (obj.destructible) {
        audio.sfx('crate');
        cm.markObjectRemoved(obj);
        setShakeTick((t) => t + 1);
        setWorldVersion((v) => v + 1);
        const gatherMult = 1 + characterRef.current.attributes.strength * 0.02;
        let nextHero = hero;
        let nextInv = inventory;
        if (obj.type === 'crystal_cluster' || obj.type === 'crystal_tree') {
          const dust = Math.round((6 + bDef.floorScale * 2) * gatherMult);
          nextHero = { ...hero, dust: hero.dust + dust };
          pushPopup(obj.wx, obj.wy, `+${dust} Dust`, '#99f0ff');
        } else if (obj.type === 'crate' || obj.type === 'urn') {
          if (Math.random() > 0.4) {
            const gold = Math.round((10 + bDef.floorScale * 6) * gatherMult);
            nextHero = { ...hero, gold: hero.gold + gold };
            pushPopup(obj.wx, obj.wy, `+${gold}g`, '#ffd86b');
          } else {
            const pot = createConsumable(Math.random() > 0.5 ? 'hp_potion' : 'mp_potion', 1);
            nextInv = addOrStackItem(inventory, pot);
            pushPopup(obj.wx, obj.wy, `+1 Potion`, '#8ef0a8');
          }
        } else {
          const gold = Math.round((5 + bDef.floorScale * 3) * gatherMult);
          const dust = Math.round((2 + bDef.floorScale) * gatherMult);
          nextHero = { ...hero, gold: hero.gold + gold, dust: hero.dust + dust };
          pushPopup(obj.wx, obj.wy, `+${gold}g · +${dust}d`, '#d8eb9e');
        }
        const matDrops = gatherMaterialsFromWorldObject(
          obj.type,
          bDef.id,
          characterRef.current.attributes.strength
        );
        const nextCrafting = addMaterials(craftingStateRef.current, matDrops);
        craftingStateRef.current = nextCrafting;
        setCraftingState(nextCrafting);
        if (matDrops.length > 0) {
          pushToast(
            `Gathered: ${matDrops.map((d) => `+${d.qty} ${MATERIALS[d.id].name}`).join(', ')}`,
            'sky'
          );
        }
        mutateCombatStats((cs) => ({ ...cs, objectsHarvested: cs.objectsHarvested + 1 }));
        const { character: trainedChar } = trainActivity('strength', 0, {
          popup: true,
          wx: obj.wx,
          wy: obj.wy,
        });
        setHero(nextHero);
        setInventory(nextInv);
        persistWorld({ hero: nextHero, inventory: nextInv, character: trainedChar, crafting: nextCrafting });
      }
    },
    [
      currentBiome,
      hero,
      inventory,
      stats,
      engageBattle,
      persistWorld,
      pushPopup,
      pushToast,
      mutateCombatStats,
      trainActivity,
    ]
  );

  const handleMeditate = useCallback(() => {
    if (screen !== 'EXPLORE' || modal) return;
    audio.unlock();
    audio.sfx('heal');
    const curAttrs = characterRef.current.attributes;
    const mpGain = Math.max(4, Math.round(5 + curAttrs.mana * 0.7));
    const hpGain = Math.max(2, Math.round(2 + curAttrs.vitality * 0.4));
    const nextHero: HeroStats = {
      ...hero,
      mp: Math.min(derived.maxMp, hero.mp + mpGain),
      hp: Math.min(derived.maxHp, hero.hp + hpGain),
    };
    mutateCombatStats((cs) => ({ ...cs, meditations: cs.meditations + 1 }));
    const { character: trainedChar, result } = trainActivity('meditation', 0, {
      popup: true,
      wx: heroX,
      wy: heroY,
    });
    const effTag = result.efficiency < 1 ? ` · ${Math.round(result.efficiency * 100)}%` : '';
    pushPopup(heroX, heroY, `+${mpGain} MP · +${result.xpGained} XP${effTag}`, '#78b8ff');
    if (result.efficiency < 1) {
      pushToast(`Meditated (+${mpGain} MP, +${hpGain} HP) · ${result.label}`, 'amber');
    } else {
      pushToast(`Calm focus restores +${hpGain} HP, +${mpGain} MP · ${result.label}`, 'sky');
    }
    setHero(nextHero);
    persistWorld({ hero: nextHero, character: trainedChar });
  }, [
    screen,
    modal,
    hero,
    derived.maxHp,
    derived.maxMp,
    heroX,
    heroY,
    mutateCombatStats,
    trainActivity,
    pushPopup,
    pushToast,
    persistWorld,
  ]);

  const triggerInteract = useCallback(() => {
    if (screen !== 'EXPLORE' || modal) return;
    const cm = chunkManagerRef.current;
    const adj = [
      [0, 0],
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0],
    ];
    for (const [dx, dy] of adj) {
      const obj = cm.getObjectAt(heroX + dx, heroY + dy);
      if (!obj || obj.removed) continue;
      if (obj.interactable || obj.type === 'shrine' || obj.type === 'signpost') {
        interactObject(obj);
        return;
      }
    }
  }, [screen, modal, heroX, heroY, interactObject]);

  const tryStep = useCallback(
    (dx: number, dy: number) => {
      if (screen !== 'EXPLORE' || modal) return false;
      const cm = chunkManagerRef.current;
      const nx = heroX + dx;
      const ny = heroY + dy;

      if (dx < 0) setHeroFacing('left');
      else if (dx > 0) setHeroFacing('right');
      else if (dy < 0) setHeroFacing('up');
      else if (dy > 0) setHeroFacing('down');

      // Check enemy collision first
      const en = cm.getEnemyAt(nx, ny);
      if (en) {
        engageBattle(en.pack, en.id, en.wx, en.wy, en.biome, en.isBoss);
        return false;
      }

      const tile = cm.getTile(nx, ny);
      if (!tile || !tile.walkable) {
        audio.sfx('bump');
        return false;
      }

      const obj = cm.getObjectAt(nx, ny);
      if (obj && !obj.removed) {
        if (obj.solid) {
          if (obj.interactable || obj.destructible) {
            interactObject(obj);
          } else {
            audio.sfx('bump');
          }
          return false;
        }
        if (obj.type === 'gold_pile' || obj.type === 'key_pickup' || obj.type === 'potion_pickup' || obj.type === 'tome') {
          interactObject(obj);
        } else if (obj.type === 'shrine') {
          setHeroX(nx);
          setHeroY(ny);
          syncChunksAndDiscovery(nx, ny);
          audio.sfx('ui');
          setModal('SHRINE');
          return false;
        }
      }

      audio.sfx('step');
      setIsMoving(true);
      setHeroX(nx);
      setHeroY(ny);
      syncChunksAndDiscovery(nx, ny);
      mutateCombatStats((cs) => ({ ...cs, distanceWalked: cs.distanceWalked + 1 }));
      stepsSinceTrainRef.current += 1;
      if (stepsSinceTrainRef.current >= 4) {
        stepsSinceTrainRef.current = 0;
        const { character: trainedChar } = trainActivity('agility', 0, {
          popup: true,
          wx: nx,
          wy: ny,
        });
        persistWorld({ playerX: nx, playerY: ny, character: trainedChar });
      }
      window.setTimeout(() => setIsMoving(false), 120);
      return true;
    },
    [
      screen,
      modal,
      heroX,
      heroY,
      engageBattle,
      interactObject,
      syncChunksAndDiscovery,
      mutateCombatStats,
      trainActivity,
      persistWorld,
    ]
  );

  const handleTileClick = useCallback(
    (wx: number, wy: number) => {
      if (screen !== 'EXPLORE' || modal) return;
      audio.unlock();
      if (wx === heroX && wy === heroY) {
        triggerInteract();
        return;
      }
      if (Math.abs(wx - heroX) + Math.abs(wy - heroY) === 1) {
        tryStep(wx - heroX, wy - heroY);
        return;
      }
      const path = findWorldPath(chunkManagerRef.current, heroX, heroY, wx, wy, 42);
      if (path.length > 0) {
        walkQueueRef.current = path;
      }
    },
    [screen, modal, heroX, heroY, tryStep, triggerInteract]
  );

  // Continuous movement is now handled by OpenWorldCanvas delta-time loop (Phase 5).
  useEffect(() => {
    walkQueueRef.current = [];
  }, [screen, modal]);

  // Keyboard shortcuts (non-combat UI & interaction)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      const key = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
        e.preventDefault();
      }
      audio.unlock();

      if (key === 'escape') {
        if (modal) setModal(null);
        else if (screen === 'EXPLORE') setModal('PAUSE');
        return;
      }
      if (screen === 'EXPLORE') {
        if (key === 'c') {
          audio.sfx('ui');
          setModal((m) => (m === 'CHARACTER' ? null : 'CHARACTER'));
          return;
        }
        if (key === 'l') {
          audio.sfx('ui');
          setModal((m) => (m === 'ABILITIES' ? null : 'ABILITIES'));
          return;
        }
        if (key === 'g') {
          audio.sfx('ui');
          setModal((m) => (m === 'CRAFTING' ? null : 'CRAFTING'));
          return;
        }
        if (key === 'm') {
          if (!modal) handleMeditate();
          return;
        }
        if (key === 'k') {
          audio.sfx('ui');
          setModal((m) => (m === 'SKILLS' ? null : 'SKILLS'));
          return;
        }
        if (key === 'i') {
          audio.sfx('ui');
          setModal((m) => (m === 'INVENTORY' ? null : 'INVENTORY'));
          return;
        }
        if (key === 'b') {
          audio.sfx('ui');
          setModal((m) => (m === 'BESTIARY' ? null : 'BESTIARY'));
          return;
        }
        if (
          key === 'e' ||
          key === 'enter' ||
          (key === 'f' && !(combatEngineRef.current && combatEngineRef.current.player.inCombatTimer > 0))
        ) {
          if (!modal) triggerInteract();
          return;
        }
      }
      if (screen === 'BATTLE' && battle?.turn === 'player') {
        if (key === 'tab' || key === 'arrowright' || key === 'arrowleft') {
          const alive = battle.enemies.filter((en) => en.alive);
          if (alive.length > 1) {
            const idx = alive.findIndex((en) => en.uid === battle.selectedTargetUid);
            const nextIdx = (idx + 1) % alive.length;
            setBattle((b) => (b ? { ...b, selectedTargetUid: alive[nextIdx].uid } : b));
          }
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => heldKeysRef.current.delete(e.key.toLowerCase());
    const onBlur = () => heldKeysRef.current.clear();
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [screen, modal, battle, triggerInteract, handleMeditate]);

  // =================== TURN-BASED COMBAT ===================

  const addFloat = (
    list: BattleFloatingText[],
    target: 'hero' | string,
    text: string,
    color: string,
    isCrit = false
  ): BattleFloatingText[] => [
    ...list.slice(-10),
    { id: nextUid('ft'), target, text, color, isCrit },
  ];

  const handleBattleVictory = useCallback(
    async (bState: BattleState, curHero: HeroStats) => {
      const fScale = battleContext?.floorScale ?? 0;
      const luckDerived = computeDerivedStats(curHero, equipment, unlockedSkills, characterRef.current);
      const xp = bState.enemies.reduce((s, e) => s + e.xp, 0);
      const rawGold = bState.enemies.reduce((s, e) => s + e.gold, 0);
      const rawDust = bState.enemies.reduce((s, e) => s + e.dust, 0);
      const gold = Math.round(rawGold * (1 + luckDerived.lootBonus));
      const dust = Math.round(rawDust * (1 + luckDerived.lootBonus));
      const hasElite = bState.enemies.some((e) => e.isElite);
      const loot = rollBattleLoot(fScale, hasElite, bState.isBossBattle);

      const { hero: leveledHero, leveledUp, spGained } = applyXpAndLevel(
        { ...curHero, gold: curHero.gold + gold, dust: curHero.dust + dust },
        xp
      );

      if (battleContext?.enemyId) {
        chunkManagerRef.current.markEnemyDefeated(
          battleContext.enemyId,
          battleContext.wx,
          battleContext.wy
        );
        setWorldVersion((v) => v + 1);
      }

      const { character: trainedChar, result: combatTrain } = trainActivity(
        'combat',
        bState.isBossBattle ? 60 : 0
      );

      const nextDerived = computeDerivedStats(leveledHero, equipment, unlockedSkills, trainedChar);
      if (leveledUp) {
        leveledHero.hp = nextDerived.maxHp;
        leveledHero.mp = nextDerived.maxMp;
        audio.sfx('levelUp');
      } else {
        leveledHero.hp = Math.min(leveledHero.hp, nextDerived.maxHp);
        leveledHero.mp = Math.min(leveledHero.mp, nextDerived.maxMp);
        audio.sfx('victory');
      }

      let nextInv = inventory;
      for (const item of loot) nextInv = addOrStackItem(nextInv, item);

      const nextStats: GameRunStats = {
        ...stats,
        battlesWon: stats.battlesWon + 1,
        monstersSlain: stats.monstersSlain + bState.enemies.length,
        lootFound: stats.lootFound + loot.length,
        bossDefeated: stats.bossDefeated || bState.isBossBattle,
      };

      // Phase 3 discovery drop from enemies/boss + awakening check
      let nextAbilities = abilityStateRef.current;
      if (bState.isBossBattle || Math.random() < (hasElite ? 0.85 : 0.45)) {
        const drop = discoverAnyScroll(
          nextAbilities,
          bState.isBossBattle ? 'boss_reward' : 'enemy_drop',
          bState.isBossBattle
            ? 'Reclaimed from Malakor, The Ashen Sovereign.'
            : `Dropped after defeating foes in ${WORLD_BIOMES[battleContext?.biome || currentBiome].name}.`
        );
        if (drop.label) {
          nextAbilities = drop.state;
          pushToast(
            bState.isBossBattle
              ? `Boss Relic Discovered: ${drop.label}!`
              : `Ability Scroll Dropped: ${drop.label}!`,
            'sky'
          );
        }
      }
      const awCheck = checkAwakenings(nextAbilities, {
        bossDefeated: nextStats.bossDefeated,
        biomesDiscovered: discoveredBiomes.length,
      });
      if (awCheck.unlocked.length > 0) {
        nextAbilities = awCheck.state;
        for (const aw of awCheck.unlocked) {
          audio.sfx('levelUp');
          pushToast(`Awakening Unlocked: ${aw.name}!`, 'amber');
        }
      }
      abilityStateRef.current = nextAbilities;
      setAbilityState(nextAbilities);

      // Phase 4 material drops, recipe discovery & battle durability wear
      const battleBiome = battleContext?.biome || currentBiome;
      const matDrops = rollMaterialsFromBattle(battleBiome, hasElite, bState.isBossBattle);
      let nextCrafting = addMaterials(craftingStateRef.current, matDrops);
      if (bState.isBossBattle || (hasElite && Math.random() < 0.65)) {
        const recDrop = discoverRandomRecipe(
          nextCrafting,
          bState.isBossBattle ? 'boss_drop' : 'elite_drop',
          bState.isBossBattle
            ? 'Recovered from Malakor, The Ashen Sovereign.'
            : `Recovered after defeating an elite foe in ${WORLD_BIOMES[battleBiome].name}.`
        );
        if (recDrop.recipe) {
          nextCrafting = recDrop.state;
          pushToast(`Recipe Discovered: ${recDrop.recipe.name}! (Forge: F)`, 'amber');
        }
      }
      if (matDrops.length > 0) {
        pushToast(
          `Materials: ${matDrops.map((m) => `+${m.qty} ${MATERIALS[m.id].name}`).join(', ')}`,
          'emerald'
        );
      }
      craftingStateRef.current = nextCrafting;
      setCraftingState(nextCrafting);

      const wearRes = applyBattleDurabilityWear(equipment, bState.isBossBattle ? 4 : 2);
      setEquipment(wearRes.equipment);
      if (wearRes.brokenNames.length > 0) {
        pushToast(`Equipment broken: ${wearRes.brokenNames.join(', ')} — repair at Forge (F)!`, 'crimson');
      }

      setHero(leveledHero);
      setInventory(nextInv);
      setStats(nextStats);
      setBattle({
        ...bState,
        turn: 'victory',
        log: bState.isBossBattle
          ? 'Malakor falls in a storm of ash!'
          : `Battle won! (${combatTrain.label})`,
        vfxType: null,
        reward: {
          xp,
          gold,
          dust,
          loot,
          leveledUp,
          newLevel: leveledHero.level,
          spGained,
          bossDefeated: bState.isBossBattle,
        },
      });
      persistWorld({
        hero: leveledHero,
        character: trainedChar,
        abilities: nextAbilities,
        crafting: nextCrafting,
        equipment: wearRes.equipment,
        inventory: nextInv,
        stats: nextStats,
      });
    },
    [battleContext, equipment, unlockedSkills, inventory, stats, persistWorld, trainActivity, currentBiome, discoveredBiomes.length, pushToast]
  );

  const runEnemyTurn = useCallback(
    async (incomingBattle: BattleState, incomingHero: HeroStats) => {
      let curBattle: BattleState = { ...incomingBattle, turn: 'enemy', vfxType: null };
      let curHero = { ...incomingHero };
      const d = computeDerivedStats(curHero, equipment, unlockedSkills, characterRef.current);
      const enemies = curBattle.enemies.map((e) => ({ ...e }));
      let heroStatuses = [...curBattle.heroStatuses];

      for (let i = 0; i < enemies.length; i++) {
        const en = enemies[i];
        if (!en.alive) continue;

        if (hasStatus(en.statuses, 'burn')) {
          const burnDmg = Math.max(4, Math.round(en.maxHp * 0.08));
          en.hp = Math.max(0, en.hp - burnDmg);
          en.hitFlash = Date.now();
          curBattle = {
            ...curBattle,
            enemies: [...enemies],
            floatingTexts: addFloat(curBattle.floatingTexts, en.uid, `-${burnDmg} Burn`, '#ff8a42'),
            log: `${en.name} takes ${burnDmg} Burn damage!`,
          };
          setBattle(curBattle);
          await sleep(360);
          en.hitFlash = 0;
          if (en.hp <= 0) {
            en.alive = false;
            curBattle.enemies = [...enemies];
            continue;
          }
        }

        if (hasStatus(en.statuses, 'stun')) {
          en.statuses = tickStatuses(en.statuses);
          curBattle = {
            ...curBattle,
            enemies: [...enemies],
            floatingTexts: addFloat(curBattle.floatingTexts, en.uid, 'Stunned!', '#ffd65c'),
            log: `${en.name} is frozen solid and cannot act!`,
          };
          setBattle(curBattle);
          await sleep(480);
          continue;
        }

        const intent = en.intent;
        en.lunge = true;
        if (intent.kind === 'shield_up') {
          en.statuses = applyStatus(en.statuses, 'guard', 2);
          audio.sfx('shield');
          curBattle = {
            ...curBattle,
            enemies: [...enemies],
            floatingTexts: addFloat(curBattle.floatingTexts, en.uid, 'Guard!', '#9cc4f5'),
            log: `${en.name} fortifies its defenses!`,
          };
          setBattle(curBattle);
          await sleep(480);
        } else if (intent.kind === 'dark_buff') {
          heroStatuses = applyStatus(heroStatuses, 'weaken', 2);
          audio.sfx('poison');
          curBattle = {
            ...curBattle,
            enemies: [...enemies],
            heroStatuses,
            vfxType: 'dark',
            vfxTarget: 'hero',
            vfxTick: curBattle.vfxTick + 1,
            floatingTexts: addFloat(curBattle.floatingTexts, 'hero', 'Weakened!', '#d499ff'),
            log: `${en.name} curses you with Dark Hex!`,
          };
          setBattle(curBattle);
          await sleep(500);
        } else if (intent.kind === 'cataclysm_charge') {
          en.chargingCataclysm = true;
          audio.sfx('bossRoar');
          curBattle = {
            ...curBattle,
            enemies: [...enemies],
            bossBanner: 'Warning: Guard or Strike Hard!',
            floatingTexts: addFloat(curBattle.floatingTexts, en.uid, 'CHARGING!', '#ff8447', true),
            log: `${en.name} gathers catastrophic embers for Ashen Cataclysm!`,
          };
          setBattle(curBattle);
          await sleep(750);
          curBattle.bossBanner = null;
        } else if (intent.kind === 'summon_imp') {
          audio.sfx('fire');
          if (enemies.filter((x) => x.alive).length < 3) {
            enemies.push(createBattleEnemy('ember_imp', 2));
          }
          curBattle = {
            ...curBattle,
            enemies: [...enemies],
            log: `${en.name} summons an Ember Imp!`,
          };
          setBattle(curBattle);
          await sleep(550);
        } else {
          const mult =
            intent.kind === 'cataclysm_release'
              ? 1.95
              : intent.kind === 'heavy'
              ? 1.35
              : intent.kind === 'cleave'
              ? 1.2
              : intent.kind === 'aoe_flame'
              ? 1.15
              : intent.kind === 'fireball' || intent.kind === 'frost_bolt'
              ? 1.12
              : 0.95;

          const didDodge = intent.kind !== 'cataclysm_release' && Math.random() * 100 < d.dodgeChance;
          if (didDodge) {
            mutateCombatStats((cs) => ({ ...cs, dodges: cs.dodges + 1 }));
            const { result: dodgeTrain } = trainActivity('reflex', 12);
            audio.sfx('flee');
            curBattle = {
              ...curBattle,
              enemies: [...enemies],
              floatingTexts: addFloat(curBattle.floatingTexts, 'hero', 'DODGE!', '#7ee8d4', true),
              log: `You deftly dodge ${en.name}'s ${intent.label}! (${dodgeTrain.label})`,
            };
            setBattle(curBattle);
            await sleep(460);
          } else {
            const dmg = calcEnemyDamage(en.atk, d.def, heroStatuses, en.statuses, mult);
            curHero.hp = Math.max(0, curHero.hp - dmg);
            mutateCombatStats((cs) => ({ ...cs, damageTaken: cs.damageTaken + dmg }));
            if (intent.kind === 'cataclysm_release') en.chargingCataclysm = false;
            if (intent.kind === 'poison_bite' && Math.random() < 0.6) {
              heroStatuses = applyStatus(heroStatuses, 'poison', 3);
            }
            if (intent.kind === 'drain') {
              en.hp = Math.min(en.maxHp, en.hp + Math.round(dmg * 0.45));
            }

            if (intent.kind === 'fireball' || intent.kind === 'aoe_flame' || intent.kind === 'cataclysm_release') audio.sfx('fire');
            else if (intent.kind === 'frost_bolt') audio.sfx('frost');
            else audio.sfx('hurt');

            curBattle = {
              ...curBattle,
              enemies: [...enemies],
              heroStatuses,
              heroHit: true,
              arenaShake: intent.isDanger || intent.kind === 'cataclysm_release',
              vfxType:
                intent.kind === 'fireball' || intent.kind === 'aoe_flame' || intent.kind === 'cataclysm_release'
                  ? 'fire'
                  : intent.kind === 'frost_bolt'
                  ? 'frost'
                  : intent.kind === 'poison_bite'
                  ? 'poison'
                  : 'slash',
              vfxTarget: 'hero',
              vfxTick: curBattle.vfxTick + 1,
              floatingTexts: addFloat(curBattle.floatingTexts, 'hero', `-${dmg}`, '#ff6b78', intent.isDanger),
              log: `${en.name} uses ${intent.label} for ${dmg} damage!`,
            };
            setHero({ ...curHero });
            setBattle(curBattle);
            await sleep(420);
            curBattle.heroHit = false;
            curBattle.arenaShake = false;
          }

          if (hasStatus(heroStatuses, 'counter') && en.alive) {
            const refl = Math.max(6, Math.round(d.atk * 0.85));
            en.hp = Math.max(0, en.hp - refl);
            audio.sfx('slash');
            curBattle = {
              ...curBattle,
              enemies: [...enemies],
              floatingTexts: addFloat(curBattle.floatingTexts, en.uid, `-${refl} Counter`, '#7de0c3'),
              log: `Aegis Counter strikes ${en.name} for ${refl}!`,
            };
            setBattle(curBattle);
            await sleep(340);
            if (en.hp <= 0) en.alive = false;
          }

          if (curHero.hp <= 0 && unlockedSkills.includes('phoenix_grace') && !curHero.phoenixUsedThisBattle) {
            curHero.phoenixUsedThisBattle = true;
            curHero.hp = Math.round(d.maxHp * 0.45);
            heroStatuses = applyStatus(heroStatuses, 'ward_shield', 2);
            audio.sfx('heal');
            curBattle = {
              ...curBattle,
              heroStatuses,
              vfxType: 'heal',
              vfxTarget: 'hero',
              vfxTick: curBattle.vfxTick + 1,
              floatingTexts: addFloat(curBattle.floatingTexts, 'hero', 'Phoenix Rise!', '#ffd970', true),
              log: 'Phoenix Grace restores you from the ashes!',
            };
            setHero({ ...curHero });
            setBattle(curBattle);
            await sleep(650);
          }

          if (curHero.hp <= 0) {
            audio.sfx('gameover');
            setHero({ ...curHero });
            setBattle({ ...curBattle, turn: 'defeat', log: 'You were defeated...' });
            await sleep(900);
            setScreen('GAME_OVER');
            battleBusyRef.current = false;
            return;
          }
        }

        en.lunge = false;
        en.statuses = tickStatuses(en.statuses);
        en.intent = pickEnemyIntent(en, curBattle.round + 1);
      }

      if (enemies.every((e) => !e.alive)) {
        await handleBattleVictory({ ...curBattle, enemies }, curHero);
        battleBusyRef.current = false;
        return;
      }

      if (hasStatus(heroStatuses, 'poison')) {
        const pDmg = Math.max(3, Math.round(d.maxHp * 0.05));
        curHero.hp = Math.max(1, curHero.hp - pDmg);
        curBattle.floatingTexts = addFloat(curBattle.floatingTexts, 'hero', `-${pDmg} Poison`, '#6ee07a');
      }
      if (d.mpRegenPerTurn > 0) {
        curHero.mp = Math.min(d.maxMp, curHero.mp + d.mpRegenPerTurn);
      }
      heroStatuses = tickStatuses(heroStatuses);
      const nextCooldowns: Record<string, number> = {};
      if (curBattle.abilityCooldowns) {
        for (const [aid, cd] of Object.entries(curBattle.abilityCooldowns)) {
          if (cd > 1) nextCooldowns[aid] = cd - 1;
        }
      }
      const firstAlive = enemies.find((e) => e.alive);

      setHero({ ...curHero });
      setBattle({
        ...curBattle,
        enemies,
        selectedTargetUid:
          enemies.find((e) => e.uid === curBattle.selectedTargetUid && e.alive)?.uid ||
          firstAlive?.uid ||
          '',
        heroStatuses,
        abilityCooldowns: nextCooldowns,
        round: curBattle.round + 1,
        turn: 'player',
        vfxType: null,
        log: `Round ${curBattle.round + 1} · Choose your action.`,
      });
      battleBusyRef.current = false;
    },
    [equipment, unlockedSkills, handleBattleVictory, mutateCombatStats, trainActivity]
  );

  const performPlayerAction = useCallback(
    async (kind: 'attack' | 'guard' | 'skill' | 'modular' | 'item', payload?: string) => {
      if (!battle || battle.turn !== 'player' || battleBusyRef.current) return;
      battleBusyRef.current = true;
      audio.unlock();

      let curHero = { ...hero };
      const d = computeDerivedStats(curHero, equipment, unlockedSkills, characterRef.current);
      let enemies = battle.enemies.map((e) => ({ ...e }));
      let heroStatuses = [...battle.heroStatuses];
      let floats = [...battle.floatingTexts];
      let vfxType: BattleState['vfxType'] = null;
      let vfxTarget: BattleState['vfxTarget'] = undefined;
      let log = '';
      let arenaShake = false;

      const targetEnemy =
        enemies.find((e) => e.uid === battle.selectedTargetUid && e.alive) ||
        enemies.find((e) => e.alive)!;

      if (kind === 'guard') {
        audio.sfx('shield');
        heroStatuses = applyStatus(heroStatuses, 'guard', 1);
        curHero.mp = Math.min(d.maxMp, curHero.mp + 6);
        const { result: reflexTrain } = trainActivity('reflex', -8);
        vfxType = 'shield';
        vfxTarget = 'hero';
        floats = addFloat(floats, 'hero', 'Guard · +6 MP', '#89c7ff');
        log = `You brace behind your shield (+6 MP · ${reflexTrain.label}).`;
        setHero(curHero);
        setBattle({ ...battle, heroStatuses, vfxType, vfxTarget, vfxTick: battle.vfxTick + 1, floatingTexts: floats, log, turn: 'animating' });
        await sleep(420);
        await runEnemyTurn({ ...battle, enemies, heroStatuses, floatingTexts: floats, log }, curHero);
        return;
      }

      if (kind === 'attack') {
        const res = calcPlayerDamage(d.atk, 1, targetEnemy.def, d.crit, d.critMult, 'physical', targetEnemy, heroStatuses);
        targetEnemy.hp = Math.max(0, targetEnemy.hp - res.dmg);
        targetEnemy.hitFlash = Date.now();
        mutateCombatStats((cs) => ({
          ...cs,
          strikes: cs.strikes + 1,
          crits: cs.crits + (res.isCrit ? 1 : 0),
          damageDealt: cs.damageDealt + res.dmg,
        }));
        const { result: swordTrain } = trainActivity('sword', res.isCrit ? 6 : 0);
        audio.sfx(res.isCrit ? 'crit' : 'slash');
        vfxType = res.isCrit ? 'heavy' : 'slash';
        vfxTarget = targetEnemy.uid;
        arenaShake = res.isCrit;
        floats = addFloat(floats, targetEnemy.uid, `${res.isCrit ? 'CRIT ' : ''}-${res.dmg}${res.isWeak ? '!' : ''}`, res.isCrit ? '#ffd95e' : '#ffffff', res.isCrit);
        log = `You strike ${targetEnemy.name} for ${res.dmg}. (${swordTrain.label})`;
        if (targetEnemy.hp <= 0) targetEnemy.alive = false;
      }

      if (kind === 'skill' && payload) {
        const sk = SKILL_MAP[payload];
        if (!sk || curHero.mp < sk.mpCost) {
          battleBusyRef.current = false;
          return;
        }
        curHero.mp -= sk.mpCost;
        let skillDmg = 0;
        let skillCrits = 0;
        if (sk.id === 'power_strike') {
          const res = calcPlayerDamage(d.atk, 1.75, targetEnemy.def, d.crit + 8, d.critMult, 'physical', targetEnemy, heroStatuses);
          skillDmg += res.dmg;
          if (res.isCrit) skillCrits += 1;
          targetEnemy.hp = Math.max(0, targetEnemy.hp - res.dmg);
          targetEnemy.statuses = applyStatus(targetEnemy.statuses, 'weaken', 2);
          targetEnemy.hitFlash = Date.now();
          audio.sfx('heavy');
          vfxType = 'heavy';
          vfxTarget = targetEnemy.uid;
          arenaShake = true;
          floats = addFloat(floats, targetEnemy.uid, `-${res.dmg} Break`, '#ffb866', true);
          log = `Power Strike slams ${targetEnemy.name} for ${res.dmg}!`;
          if (targetEnemy.hp <= 0) targetEnemy.alive = false;
        } else if (sk.id === 'whirlwind') {
          audio.sfx('heavy');
          vfxType = 'whirl';
          vfxTarget = 'all';
          arenaShake = true;
          for (const en of enemies) {
            if (!en.alive) continue;
            const res = calcPlayerDamage(d.atk, 1.32, en.def, d.crit, d.critMult, 'physical', en, heroStatuses);
            skillDmg += res.dmg;
            if (res.isCrit) skillCrits += 1;
            en.hp = Math.max(0, en.hp - res.dmg);
            en.hitFlash = Date.now();
            floats = addFloat(floats, en.uid, `-${res.dmg}`, '#bfe0ff', res.isCrit);
            if (en.hp <= 0) en.alive = false;
          }
          log = 'Whirlwind cleaves all foes!';
        } else if (sk.id === 'executioner') {
          const lowHp = targetEnemy.hp / targetEnemy.maxHp < 0.45;
          const res = calcPlayerDamage(d.atk, lowHp ? 3.5 : 2.5, targetEnemy.def, d.crit + 15, d.critMult, 'physical', targetEnemy, heroStatuses);
          skillDmg += res.dmg;
          if (res.isCrit) skillCrits += 1;
          targetEnemy.hp = Math.max(0, targetEnemy.hp - res.dmg);
          targetEnemy.hitFlash = Date.now();
          audio.sfx('crit');
          vfxType = 'heavy';
          vfxTarget = targetEnemy.uid;
          arenaShake = true;
          floats = addFloat(floats, targetEnemy.uid, `EXECUTE -${res.dmg}!`, '#ff6659', true);
          log = `Executioner tears through ${targetEnemy.name} for ${res.dmg}!`;
          if (targetEnemy.hp <= 0) targetEnemy.alive = false;
        } else if (sk.id === 'ember_bolt') {
          const res = calcPlayerDamage(d.atk * d.spellPowerMult, 1.6, targetEnemy.def, d.crit, d.critMult, 'fire', targetEnemy, heroStatuses);
          skillDmg += res.dmg;
          if (res.isCrit) skillCrits += 1;
          targetEnemy.hp = Math.max(0, targetEnemy.hp - res.dmg);
          targetEnemy.statuses = applyStatus(targetEnemy.statuses, 'burn', 2);
          targetEnemy.hitFlash = Date.now();
          audio.sfx('fire');
          vfxType = 'fire';
          vfxTarget = targetEnemy.uid;
          floats = addFloat(floats, targetEnemy.uid, `-${res.dmg} Burn`, '#ff9447', res.isCrit || res.isWeak);
          log = `Ember Bolt scorches ${targetEnemy.name} for ${res.dmg}!`;
          if (targetEnemy.hp <= 0) targetEnemy.alive = false;
        } else if (sk.id === 'frost_nova') {
          audio.sfx('frost');
          vfxType = 'frost';
          vfxTarget = 'all';
          for (const en of enemies) {
            if (!en.alive) continue;
            const res = calcPlayerDamage(d.atk * d.spellPowerMult, 1.4, en.def, d.crit, d.critMult, 'frost', en, heroStatuses);
            skillDmg += res.dmg;
            if (res.isCrit) skillCrits += 1;
            en.hp = Math.max(0, en.hp - res.dmg);
            en.statuses = applyStatus(en.statuses, 'freeze', 2);
            if (Math.random() < (en.isBoss ? 0.35 : 0.6)) en.statuses = applyStatus(en.statuses, 'stun', 1);
            en.hitFlash = Date.now();
            floats = addFloat(floats, en.uid, `-${res.dmg} Chill`, '#88e6ff', res.isWeak);
            if (en.hp <= 0) en.alive = false;
          }
          log = 'Frost Nova freezes every enemy!';
        } else if (sk.id === 'meteor_storm') {
          audio.sfx('fire');
          vfxType = 'meteor';
          vfxTarget = 'all';
          arenaShake = true;
          for (const en of enemies) {
            if (!en.alive) continue;
            const res = calcPlayerDamage(d.atk * d.spellPowerMult, 2.35, en.def, d.crit + 10, d.critMult, 'fire', en, heroStatuses);
            skillDmg += res.dmg;
            if (res.isCrit) skillCrits += 1;
            en.hp = Math.max(0, en.hp - res.dmg);
            en.statuses = applyStatus(en.statuses, 'burn', 2);
            en.hitFlash = Date.now();
            floats = addFloat(floats, en.uid, `-${res.dmg}!`, '#ffb845', true);
            if (en.hp <= 0) en.alive = false;
          }
          log = 'Meteor Storm rains blazing fury!';
        } else if (sk.id === 'mending_light') {
          audio.sfx('heal');
          const heal = Math.round(d.maxHp * 0.48 * (1 + (d.spellPowerMult - 1) * 0.35));
          curHero.hp = Math.min(d.maxHp, curHero.hp + heal);
          heroStatuses = heroStatuses.filter((s) => s.type !== 'poison' && s.type !== 'burn' && s.type !== 'weaken');
          vfxType = 'heal';
          vfxTarget = 'hero';
          floats = addFloat(floats, 'hero', `+${heal} HP`, '#7bf0a8', true);
          log = `Mending Light restores ${heal} HP.`;
        } else if (sk.id === 'aegis_counter') {
          audio.sfx('shield');
          heroStatuses = applyStatus(heroStatuses, 'counter', 2);
          vfxType = 'shield';
          vfxTarget = 'hero';
          floats = addFloat(floats, 'hero', 'Aegis Counter!', '#7de0c3');
          log = 'You raise Aegis Counter for 2 turns!';
        }
        mutateCombatStats((cs) => ({
          ...cs,
          spellsCast: cs.spellsCast + 1,
          crits: cs.crits + skillCrits,
          damageDealt: cs.damageDealt + skillDmg,
        }));
        const { result: magicTrain } = trainActivity('magic');
        log = `${log} (${magicTrain.label})`;
      }

      if (kind === 'item' && payload) {
        const itemKind = payload as ConsumableKind;
        setInventory((inv) => removeOneConsumable(inv, itemKind));
        if (itemKind === 'hp_potion') {
          audio.sfx('heal');
          const heal = Math.round(d.maxHp * 0.55);
          curHero.hp = Math.min(d.maxHp, curHero.hp + heal);
          vfxType = 'heal';
          vfxTarget = 'hero';
          floats = addFloat(floats, 'hero', `+${heal} HP`, '#7bf0a8');
          log = `Drank Health Potion (+${heal} HP).`;
        } else if (itemKind === 'mp_potion') {
          audio.sfx('heal');
          const restore = Math.round(d.maxMp * 0.5);
          curHero.mp = Math.min(d.maxMp, curHero.mp + restore);
          vfxType = 'shield';
          vfxTarget = 'hero';
          floats = addFloat(floats, 'hero', `+${restore} MP`, '#7cc2ff');
          log = `Drank Mana Potion (+${restore} MP).`;
        } else if (itemKind === 'elixir_haste') {
          audio.sfx('skill');
          heroStatuses = applyStatus(heroStatuses, 'haste', 3);
          vfxType = 'shield';
          vfxTarget = 'hero';
          floats = addFloat(floats, 'hero', 'Haste!', '#ffd966');
          log = 'Haste Elixir surges through you!';
        } else if (itemKind === 'antidote') {
          audio.sfx('heal');
          const heal = Math.round(d.maxHp * 0.15);
          curHero.hp = Math.min(d.maxHp, curHero.hp + heal);
          heroStatuses = heroStatuses.filter((s) => s.type !== 'poison' && s.type !== 'burn' && s.type !== 'weaken');
          vfxType = 'heal';
          vfxTarget = 'hero';
          floats = addFloat(floats, 'hero', 'Cleansed!', '#8ef5b0');
          log = `Purge Tonic cleanses ailments (+${heal} HP).`;
        } else if (itemKind === 'ember_bomb') {
          audio.sfx('fire');
          vfxType = 'fire';
          vfxTarget = 'all';
          arenaShake = true;
          const base = 36 + (battleContext?.floorScale ?? 0) * 18;
          for (const en of enemies) {
            if (!en.alive) continue;
            const dmg = en.weakness === 'fire' ? Math.round(base * 1.4) : base;
            en.hp = Math.max(0, en.hp - dmg);
            en.statuses = applyStatus(en.statuses, 'burn', 2);
            en.hitFlash = Date.now();
            floats = addFloat(floats, en.uid, `-${dmg} Boom`, '#ff9447', true);
            if (en.hp <= 0) en.alive = false;
          }
          log = 'Ember Bomb explodes across all enemies!';
        }
      }

      let nextCooldowns: Record<string, number> = { ...(battle.abilityCooldowns || {}) };

      if (kind === 'modular' && payload) {
        const ab = abilityStateRef.current.abilities.find((a) => a.id === payload);
        if (!ab) {
          battleBusyRef.current = false;
          return;
        }
        const eff = computeEffectiveAbilityStats(ab, abilityStateRef.current, characterRef.current.attributes);
        const eqSyn = computeEquipmentAbilitySynergy(equipment);
        const effectiveMana = Math.max(1, Math.round(eff.manaCost * (1 - eqSyn.manaCostReductionPct / 100)));
        const effectiveCooldown = eff.cooldown > 0 ? Math.max(1, eff.cooldown - eqSyn.cooldownReduction) : 0;
        const elemAmpPct =
          (eqSyn.elementAmp[ab.primaryElement] || 0) +
          (ab.secondaryElement ? Math.round((eqSyn.elementAmp[ab.secondaryElement] || 0) * 0.5) : 0);
        const synergyPowerMult = 1 + (eqSyn.skillPowerPct + elemAmpPct) / 100;

        if (curHero.mp < effectiveMana || (nextCooldowns[ab.id] || 0) > 0) {
          battleBusyRef.current = false;
          return;
        }
        curHero.mp -= effectiveMana;
        if (effectiveCooldown > 0) nextCooldowns[ab.id] = effectiveCooldown + 1; // decremented after enemy turn

        vfxType = ab.vfx;
        let modDmg = 0;
        let modCrits = 0;

        if (ab.aoe === 'self') {
          vfxTarget = 'hero';
          if (ab.healRatio) {
            const heal = Math.round(d.maxHp * ab.healRatio * (1 + (d.spellPowerMult - 1) * 0.4) * (1 + eqSyn.skillPowerPct / 200));
            curHero.hp = Math.min(d.maxHp, curHero.hp + heal);
            floats = addFloat(floats, 'hero', `+${heal} HP`, '#7bf0a8', true);
          }
          for (const st of ab.statuses) {
            if (['guard', 'counter', 'haste', 'ward_shield'].includes(st.status)) {
              heroStatuses = applyStatus(heroStatuses, st.status, st.turns);
            }
          }
          audio.sfx('heal');
          log = `Cast ${ab.name}!`;
        } else {
          const targets = ab.aoe === 'all' ? enemies.filter((e) => e.alive) : [targetEnemy];
          vfxTarget = ab.aoe === 'all' ? 'all' : targetEnemy.uid;
          arenaShake = ab.aoe === 'all' || eff.powerMult >= 1.6;
          const baseAtk =
            ab.damageType === 'magical' || ab.damageType === 'true'
              ? d.atk * d.spellPowerMult * eff.attrBonusMult
              : d.atk * eff.attrBonusMult;
          for (const en of targets) {
            const defVal = ab.damageType === 'true' ? en.def * 0.25 : en.def;
            const res = calcPlayerDamage(
              baseAtk,
              eff.powerMult * synergyPowerMult,
              defVal,
              d.crit + (ab.damageType === 'true' ? 6 : 0),
              d.critMult,
              eff.battleElement,
              en,
              heroStatuses
            );
            en.hp = Math.max(0, en.hp - res.dmg);
            en.hitFlash = Date.now();
            modDmg += res.dmg;
            if (res.isCrit) modCrits += 1;
            for (const st of ab.statuses) {
              if (['burn', 'poison', 'freeze', 'stun', 'weaken'].includes(st.status) && Math.random() < st.chance) {
                en.statuses = applyStatus(en.statuses, st.status, st.turns);
              }
            }
            floats = addFloat(floats, en.uid, `${res.isCrit ? 'CRIT ' : ''}-${res.dmg}`, ab.color, res.isCrit || res.isWeak);
            if (en.hp <= 0) en.alive = false;
          }
          const totalLifesteal = (ab.lifestealRatio || 0) + eqSyn.lifestealBonusPct / 100;
          if (totalLifesteal > 0 && modDmg > 0) {
            const siphon = Math.max(2, Math.round(modDmg * totalLifesteal));
            curHero.hp = Math.min(d.maxHp, curHero.hp + siphon);
            floats = addFloat(floats, 'hero', `+${siphon} HP`, '#ff8f9c');
          }
          for (const st of ab.statuses) {
            if (['haste', 'guard', 'ward_shield', 'counter'].includes(st.status) && Math.random() < st.chance) {
              heroStatuses = applyStatus(heroStatuses, st.status, st.turns);
            }
          }
          audio.sfx(ab.primaryElement === 'fire' || ab.primaryElement === 'blood' ? 'fire' : ab.primaryElement === 'ice' || ab.primaryElement === 'water' ? 'frost' : 'crit');
          log = `${ab.name} strikes for ${modDmg}!`;
        }

        // Advance ability mastery & evolution + check awakenings
        const evo = grantAbilityUsageAndEvolve(abilityStateRef.current, ab.id, 14);
        let nextAbState = evo.state;
        const awCheck = checkAwakenings(nextAbState, {
          bossDefeated: stats.bossDefeated,
          biomesDiscovered: discoveredBiomes.length,
        });
        if (awCheck.unlocked.length > 0) {
          nextAbState = awCheck.state;
          for (const aw of awCheck.unlocked) {
            pushToast(`Awakening Unlocked: ${aw.name}!`, 'amber');
          }
        }
        abilityStateRef.current = nextAbState;
        setAbilityState(nextAbState);
        if (evo.evolvedTo) {
          pushToast(`${ab.name} evolved to ${EVOLUTION_LABELS[evo.evolvedTo]}!`, 'emerald');
        }

        mutateCombatStats((cs) => ({
          ...cs,
          spellsCast: cs.spellsCast + 1,
          crits: cs.crits + modCrits,
          damageDealt: cs.damageDealt + modDmg,
        }));
        const { result: magicTrain } = trainActivity('magic', ab.secondaryElement ? 4 : 0);
        log = `${log} (${magicTrain.label})`;
      }

      setHero(curHero);
      setBattle({
        ...battle,
        enemies,
        heroStatuses,
        abilityCooldowns: nextCooldowns,
        heroLunge: kind === 'attack' || ((kind === 'skill' || kind === 'modular') && vfxTarget !== 'hero'),
        arenaShake,
        vfxType,
        vfxTarget,
        vfxTick: battle.vfxTick + 1,
        floatingTexts: floats,
        log,
        turn: 'animating',
      });
      await sleep(460);

      enemies = enemies.map((e) => ({ ...e, hitFlash: 0 }));
      if (enemies.every((e) => !e.alive)) {
        await handleBattleVictory({ ...battle, enemies, heroStatuses, floatingTexts: floats, abilityCooldowns: nextCooldowns }, curHero);
        battleBusyRef.current = false;
        return;
      }

      await runEnemyTurn(
        { ...battle, enemies, heroStatuses, abilityCooldowns: nextCooldowns, heroLunge: false, arenaShake: false, floatingTexts: floats, log },
        curHero
      );
    },
    [battle, hero, equipment, unlockedSkills, battleContext, handleBattleVictory, runEnemyTurn, mutateCombatStats, trainActivity, stats.bossDefeated, discoveredBiomes.length, pushToast]
  );

  const handleFlee = useCallback(() => {
    if (!battle || battle.turn !== 'player' || battle.isBossBattle) return;
    audio.sfx('flee');
    persistWorld();
    setBattle(null);
    setBattleContext(null);
    setScreen('EXPLORE');
    pushToast('Retreated to safety!', 'sky');
  }, [battle, pushToast, persistWorld]);

  const handleFinishVictory = useCallback(() => {
    const bossWasDefeated = battle?.reward?.bossDefeated;
    setBattle(null);
    setBattleContext(null);
    if (bossWasDefeated) setScreen('VICTORY');
    else setScreen('EXPLORE');
  }, [battle]);

  // =================== SKILLS, INVENTORY, SHRINE ===================

  const handleUnlockSkill = useCallback(
    (skillId: string) => {
      const node = SKILL_MAP[skillId];
      if (!node || unlockedSkills.includes(skillId) || hero.skillPoints <= 0) return;
      if (node.requires && !unlockedSkills.includes(node.requires)) return;

      audio.sfx('skill');
      const nextSkills = [...unlockedSkills, skillId];
      const nextHero = { ...hero, skillPoints: hero.skillPoints - 1 };
      const allNow = nextSkills.length >= TOTAL_SKILLS;
      const nextStats = allNow ? { ...stats, allSkillsUnlocked: true } : stats;
      setUnlockedSkills(nextSkills);
      setHero(nextHero);
      setStats(nextStats);
      pushToast(`Unlocked ${node.name}!`, 'emerald');

      if (allNow) {
        audio.sfx('levelUp');
        pushToast('All 12 Skills Mastered! Mastery Blessing (+15% all stats) activated!', 'amber');
        if (nextStats.bossDefeated) {
          setModal(null);
          setScreen('VICTORY');
        }
      }
      persistWorld({ unlockedSkills: nextSkills, hero: nextHero, stats: nextStats });
    },
    [unlockedSkills, hero, stats, persistWorld, pushToast]
  );

  const handleForgeSkillPoint = useCallback(() => {
    if (hero.dust < 35) return;
    audio.sfx('skill');
    const nextHero = { ...hero, dust: hero.dust - 35, skillPoints: hero.skillPoints + 1 };
    setHero(nextHero);
    pushToast('Forged +1 Skill Point from Arcane Dust!', 'sky');
    persistWorld({ hero: nextHero });
  }, [hero, persistWorld, pushToast]);

  const handleEquip = useCallback(
    (gear: GearItem) => {
      audio.sfx('ui');
      const prevEq = equipment[gear.slot];
      const nextEq = { ...equipment, [gear.slot]: gear };
      let nextInv = inventory.filter((i) => i.id !== gear.id);
      if (prevEq) nextInv = [...nextInv, prevEq];
      setEquipment(nextEq);
      setInventory(nextInv);
      pushToast(`Equipped ${gear.name}`, 'amber');
      persistWorld({ equipment: nextEq, inventory: nextInv });
    },
    [equipment, inventory, persistWorld, pushToast]
  );

  const handleUnequip = useCallback(
    (slot: EquipSlot) => {
      const eq = equipment[slot];
      if (!eq) return;
      audio.sfx('ui');
      const nextEq = { ...equipment, [slot]: null };
      const nextInv = [...inventory, eq];
      setEquipment(nextEq);
      setInventory(nextInv);
      persistWorld({ equipment: nextEq, inventory: nextInv });
    },
    [equipment, inventory, persistWorld]
  );

  const handleSalvage = useCallback(
    (gear: GearItem) => {
      audio.sfx('coin');
      const nextInv = inventory.filter((i) => i.id !== gear.id);
      const nextHero = { ...hero, gold: hero.gold + gear.value, dust: hero.dust + gear.dustValue };
      setInventory(nextInv);
      setHero(nextHero);
      pushToast(`Salvaged ${gear.name} (+${gear.value}g, +${gear.dustValue} Dust)`, 'sky');
      persistWorld({ inventory: nextInv, hero: nextHero });
    },
    [inventory, hero, persistWorld, pushToast]
  );

  const handleUseConsumableOutOfBattle = useCallback(
    (kind: ConsumableKind) => {
      if (kind === 'hp_potion') {
        audio.sfx('heal');
        const heal = Math.round(derived.maxHp * 0.55);
        setHero((h) => ({ ...h, hp: Math.min(derived.maxHp, h.hp + heal) }));
        setInventory((inv) => removeOneConsumable(inv, kind));
        pushToast(`Restored +${heal} HP`, 'emerald');
      } else if (kind === 'mp_potion') {
        audio.sfx('heal');
        const restore = Math.round(derived.maxMp * 0.5);
        setHero((h) => ({ ...h, mp: Math.min(derived.maxMp, h.mp + restore) }));
        setInventory((inv) => removeOneConsumable(inv, kind));
        pushToast(`Restored +${restore} MP`, 'sky');
      } else if (kind === 'antidote') {
        audio.sfx('heal');
        const heal = Math.round(derived.maxHp * 0.15);
        setHero((h) => ({ ...h, hp: Math.min(derived.maxHp, h.hp + heal) }));
        setInventory((inv) => removeOneConsumable(inv, kind));
        pushToast(`Purified (+${heal} HP)`, 'emerald');
      }
    },
    [derived.maxHp, derived.maxMp, pushToast]
  );

  const handleShrineRest = useCallback(() => {
    const restKey = Math.floor(heroX / 48) * 100 + Math.floor(heroY / 48);
    const already = stats.shrineRestedFloors.includes(restKey);
    const cost = already ? 20 : 0;
    if (hero.gold < cost) return;
    audio.sfx('heal');
    const nextHero = { ...hero, gold: hero.gold - cost, hp: derived.maxHp, mp: derived.maxMp };
    const nextStats = already
      ? stats
      : { ...stats, shrineRestedFloors: [...stats.shrineRestedFloors, restKey] };
    setHero(nextHero);
    setStats(nextStats);
    pushToast('Restored to full Health & Mana!', 'emerald');
    persistWorld({ hero: nextHero, stats: nextStats });
  }, [heroX, heroY, stats, hero, derived.maxHp, derived.maxMp, persistWorld, pushToast]);

  const handleShrineBuy = useCallback(
    (kind: ConsumableKind, goldCost: number) => {
      if (hero.gold < goldCost) return;
      audio.sfx('coin');
      const nextHero = {
        ...hero,
        gold: hero.gold - goldCost,
        keys: kind === 'vault_key' ? hero.keys + 1 : hero.keys,
      };
      const nextInv = addOrStackItem(inventory, createConsumable(kind, 1));
      setHero(nextHero);
      setInventory(nextInv);
      pushToast(`Purchased ${createConsumable(kind).name}`, 'amber');
      persistWorld({ hero: nextHero, inventory: nextInv });
    },
    [hero, inventory, persistWorld, pushToast]
  );

  const handleForgeUpgrade = useCallback(
    (stat: 'atk' | 'def' | 'hp') => {
      const cost = stat === 'hp' ? 16 : 18;
      if (hero.dust < cost) return;
      audio.sfx('heavy');
      const nextHero = {
        ...hero,
        dust: hero.dust - cost,
        forgeBonusAtk: stat === 'atk' ? hero.forgeBonusAtk + 3 : hero.forgeBonusAtk,
        forgeBonusDef: stat === 'def' ? hero.forgeBonusDef + 2 : hero.forgeBonusDef,
        forgeBonusHp: stat === 'hp' ? hero.forgeBonusHp + 20 : hero.forgeBonusHp,
        hp: stat === 'hp' ? hero.hp + 20 : hero.hp,
      };
      setHero(nextHero);
      pushToast(
        stat === 'atk' ? 'Blade tempered (+3 ATK)!' : stat === 'def' ? 'Armor tempered (+2 DEF)!' : 'Vitality tempered (+20 HP)!',
        'emerald'
      );
      persistWorld({ hero: nextHero });
    },
    [hero, persistWorld, pushToast]
  );

  const handleRecoverVillage = useCallback(() => {
    audio.sfx('heal');
    chunkManagerRef.current.ensureAround(2, 4);
    const nextHero = { ...hero, hp: derived.maxHp, mp: derived.maxMp, phoenixUsedThisBattle: false };
    setHero(nextHero);
    setHeroX(2);
    setHeroY(4);
    combatEngineRef.current?.teleportPlayer(2, 4);
    setWorldVersion((v) => v + 1);
    setBattle(null);
    setBattleContext(null);
    setScreen('EXPLORE');
    showBanner('Emberleaf Village', 'Recovered at Sanctuary');
    persistWorld({ hero: nextHero, playerX: 2, playerY: 4 });
  }, [hero, derived.maxHp, derived.maxMp, showBanner, persistWorld]);

  const handleSynthesizeAbility = useCallback(
    (input: AbilityBlueprintInput, dustCost: number) => {
      if (hero.dust < dustCost) return;
      const res = synthesizeAbility(abilityStateRef.current, input, 'exploration');
      if (!res.ability) {
        pushToast(res.validation.reasons[0] || 'Incompatible ability components.', 'crimson');
        return;
      }
      audio.sfx('skill');
      let nextAbState = res.state;
      const awCheck = checkAwakenings(nextAbState, {
        bossDefeated: stats.bossDefeated,
        biomesDiscovered: discoveredBiomes.length,
      });
      if (awCheck.unlocked.length > 0) {
        nextAbState = awCheck.state;
        for (const aw of awCheck.unlocked) {
          audio.sfx('levelUp');
          pushToast(`Awakening Unlocked: ${aw.name}!`, 'amber');
        }
      }
      const nextHero = { ...hero, dust: hero.dust - dustCost };
      abilityStateRef.current = nextAbState;
      setAbilityState(nextAbState);
      setHero(nextHero);
      pushToast(
        res.newCombo
          ? `New Synergy Created: ${res.ability.name}!`
          : `Synthesized ${res.ability.name}!`,
        'emerald'
      );
      persistWorld({ hero: nextHero, abilities: nextAbState });
    },
    [hero, stats.bossDefeated, discoveredBiomes.length, persistWorld, pushToast]
  );

  const handleToggleEquipAbility = useCallback(
    (abilityId: string) => {
      const cur = abilityStateRef.current;
      const has = cur.equippedAbilityIds.includes(abilityId);
      let nextEq: string[];
      if (has) {
        nextEq = cur.equippedAbilityIds.filter((id) => id !== abilityId);
      } else {
        if (cur.equippedAbilityIds.length >= 6) {
          pushToast('Maximum 6 modular abilities equipped. Unequip one first.', 'amber');
          return;
        }
        nextEq = [...cur.equippedAbilityIds, abilityId];
      }
      const nextState = { ...cur, equippedAbilityIds: nextEq };
      abilityStateRef.current = nextState;
      setAbilityState(nextState);
      audio.sfx('ui');
      persistWorld({ abilities: nextState });
    },
    [persistWorld, pushToast]
  );

  const handleDeleteAbility = useCallback(
    (abilityId: string) => {
      const cur = abilityStateRef.current;
      const nextState: AbilitySystemState = {
        ...cur,
        abilities: cur.abilities.filter((a) => a.id !== abilityId),
        equippedAbilityIds: cur.equippedAbilityIds.filter((id) => id !== abilityId),
      };
      abilityStateRef.current = nextState;
      setAbilityState(nextState);
      audio.sfx('ui');
      pushToast('Dismantled custom ability.', 'sky');
      persistWorld({ abilities: nextState });
    },
    [persistWorld, pushToast]
  );

  // =================== PHASE 4: CRAFTING, FUSION, UPGRADE, REPAIR ===================

  const replaceOwnedGear = useCallback(
    (oldId: string, updated: GearItem) => {
      let nextEq = equipment;
      let nextInv = inventory;
      (['weapon', 'armor', 'helm', 'relic'] as EquipSlot[]).forEach((slot) => {
        if (equipment[slot]?.id === oldId) {
          nextEq = { ...nextEq, [slot]: updated };
        }
      });
      if (nextEq === equipment) {
        nextInv = inventory.map((i) => (i.id === oldId ? updated : i));
      }
      return { nextEq, nextInv };
    },
    [equipment, inventory]
  );

  const handleCraftItem = useCallback(
    (input: CraftBlueprintInput) => {
      const res = craftModularItem(craftingStateRef.current, input, {
        dustAvailable: hero.dust,
        heroLevel: hero.level,
        source: 'experimentation',
      });
      if (!res.item) {
        pushToast(res.validation.reasons[0] || 'Cannot craft this item yet.', 'crimson');
        return;
      }
      audio.sfx('heavy');
      const nextHero = { ...hero, dust: hero.dust - res.validation.dustCost };
      const nextInv = [...inventory, res.item];
      craftingStateRef.current = res.state;
      setCraftingState(res.state);
      setHero(nextHero);
      setInventory(nextInv);
      pushToast(
        `Forged ${RARITY_COLORS[res.item.rarity].label} ${res.item.name}!${res.newRecipe ? ' (New Recipe!)' : ''}`,
        res.item.rarity === 'common' ? 'amber' : 'emerald'
      );
      if (res.profLeveledUp) {
        audio.sfx('levelUp');
        pushToast(`${res.validation.requiredProfession.toUpperCase()} reached Lv.${res.newProfLevel}!`, 'sky');
      }
      persistWorld({ hero: nextHero, inventory: nextInv, crafting: res.state });
    },
    [hero, inventory, persistWorld, pushToast]
  );

  const handleFuseGear = useCallback(
    (item: GearItem, catalystId: MaterialId) => {
      const res = fuseExistingGearWithCatalyst(craftingStateRef.current, item, catalystId, hero.dust);
      if (!res.item) {
        pushToast(res.reason || 'Fusion failed.', 'crimson');
        return;
      }
      audio.sfx('skill');
      const nextHero = { ...hero, dust: hero.dust - res.dustCost };
      const { nextEq, nextInv } = replaceOwnedGear(item.id, res.item);
      craftingStateRef.current = res.state;
      setCraftingState(res.state);
      setHero(nextHero);
      setEquipment(nextEq);
      setInventory(nextInv);
      pushToast(`Fused into ${RARITY_COLORS[res.item.rarity].label} ${res.item.name}!`, 'emerald');
      if (res.profLeveledUp) {
        audio.sfx('levelUp');
        pushToast(`Crafting mastery increased to Lv.${res.newProfLevel}!`, 'sky');
      }
      persistWorld({ hero: nextHero, equipment: nextEq, inventory: nextInv, crafting: res.state });
    },
    [hero, replaceOwnedGear, persistWorld, pushToast]
  );

  const handleUpgradeGear = useCallback(
    (item: GearItem) => {
      const res = upgradeEquipmentItem(craftingStateRef.current, item, hero.dust);
      if (!res.item) {
        pushToast(res.reason || 'Cannot upgrade item.', 'crimson');
        return;
      }
      audio.sfx('heavy');
      const nextHero = { ...hero, dust: hero.dust - res.dustCost };
      const { nextEq, nextInv } = replaceOwnedGear(item.id, res.item);
      craftingStateRef.current = res.state;
      setCraftingState(res.state);
      setHero(nextHero);
      setEquipment(nextEq);
      setInventory(nextInv);
      pushToast(`Upgraded ${res.item.name} to +${res.item.upgradeLevel}!`, 'emerald');
      persistWorld({ hero: nextHero, equipment: nextEq, inventory: nextInv, crafting: res.state });
    },
    [hero, replaceOwnedGear, persistWorld, pushToast]
  );

  const handleRepairGear = useCallback(
    (item: GearItem) => {
      const cost = getRepairCostGold(item);
      if (cost <= 0 || hero.gold < cost) {
        pushToast(`Need ${cost} Gold to repair ${item.name}.`, 'crimson');
        return;
      }
      audio.sfx('coin');
      const repaired = repairEquipmentItem(item);
      const nextHero = { ...hero, gold: hero.gold - cost };
      const { nextEq, nextInv } = replaceOwnedGear(item.id, repaired);
      setHero(nextHero);
      setEquipment(nextEq);
      setInventory(nextInv);
      pushToast(`Repaired ${repaired.name} to full durability!`, 'sky');
      persistWorld({ hero: nextHero, equipment: nextEq, inventory: nextInv });
    },
    [hero, replaceOwnedGear, persistWorld, pushToast]
  );

  // =================== PHASE 5: REAL-TIME COMBAT ENGINE ===================

  const callbacksRef = useRef({
    persistWorld,
    interactObject,
    syncChunksAndDiscovery,
    trainActivity,
    mutateCombatStats,
    pushToast,
  });
  callbacksRef.current = {
    persistWorld,
    interactObject,
    syncChunksAndDiscovery,
    trainActivity,
    mutateCombatStats,
    pushToast,
  };

  const latestRef = useRef({
    hero,
    character,
    abilityState,
    craftingState,
    equipment,
    inventory,
    unlockedSkills,
    stats,
    discoveredBiomes,
    currentBiome,
  });
  latestRef.current = {
    hero,
    character,
    abilityState,
    craftingState,
    equipment,
    inventory,
    unlockedSkills,
    stats,
    discoveredBiomes,
    currentBiome,
  };

  const combatEngineRef = useRef<RealTimeCombatEngine | null>(null);
  if (!combatEngineRef.current) {
    combatEngineRef.current = new RealTimeCombatEngine(
      chunkManagerRef.current,
      { hero, character, abilityState, equipment, unlockedSkills },
      heroX,
      heroY,
      {
        onEnemyKilled: (ev) => {
          const cur = latestRef.current;
          const d = computeDerivedStats(cur.hero, cur.equipment, cur.unlockedSkills, cur.character);
          const gold = Math.round(ev.gold * (1 + d.lootBonus));
          const dust = Math.round(ev.dust * (1 + d.lootBonus));
          const { hero: leveledHero, leveledUp, spGained } = applyXpAndLevel(
            { ...cur.hero, gold: cur.hero.gold + gold, dust: cur.hero.dust + dust },
            ev.xp
          );
          if (leveledUp) {
            leveledHero.hp = d.maxHp + 18;
            leveledHero.mp = d.maxMp + 8;
            audio.sfx('levelUp');
            callbacksRef.current.pushToast(`Level Up! Lv.${leveledHero.level} (+${spGained} SP)`, 'amber');
          }
          let nextInv = cur.inventory;
          for (const item of ev.loot) nextInv = addOrStackItem(nextInv, item);
          let nextCrafting = addMaterials(craftingStateRef.current, ev.materialDrops);
          if (ev.isBoss || (ev.isElite && Math.random() < 0.65)) {
            const recDrop = discoverRandomRecipe(
              nextCrafting,
              ev.isBoss ? 'boss_drop' : 'elite_drop',
              ev.isBoss ? 'Recovered from Malakor, The Ashen Sovereign.' : `Recovered from an elite in ${WORLD_BIOMES[ev.biome].name}.`
            );
            if (recDrop.recipe) {
              nextCrafting = recDrop.state;
              callbacksRef.current.pushToast(`Recipe Discovered: ${recDrop.recipe.name}! (Forge: G)`, 'amber');
            }
          }
          craftingStateRef.current = nextCrafting;
          setCraftingState(nextCrafting);

          let nextAb = abilityStateRef.current;
          if (ev.isBoss || Math.random() < (ev.isElite ? 0.75 : 0.35)) {
            const drop = discoverAnyScroll(
              nextAb,
              ev.isBoss ? 'boss_reward' : 'enemy_drop',
              ev.isBoss ? 'Reclaimed from Malakor.' : `Dropped in ${WORLD_BIOMES[ev.biome].name}.`
            );
            if (drop.label) {
              nextAb = drop.state;
              callbacksRef.current.pushToast(`Discovered: ${drop.label}! (Lab: L)`, 'sky');
            }
          }
          const seen = new Set(cur.stats.seenEnemies);
          ev.enemy.pack.forEach((id) => seen.add(id));
          const nextStats: GameRunStats = {
            ...cur.stats,
            battlesWon: cur.stats.battlesWon + 1,
            monstersSlain: cur.stats.monstersSlain + ev.enemy.pack.length,
            lootFound: cur.stats.lootFound + ev.loot.length,
            bossDefeated: cur.stats.bossDefeated || ev.isBoss,
            seenEnemies: Array.from(seen),
          };
          const awCheck = checkAwakenings(nextAb, {
            bossDefeated: nextStats.bossDefeated,
            biomesDiscovered: cur.discoveredBiomes.length,
          });
          if (awCheck.unlocked.length > 0) {
            nextAb = awCheck.state;
            for (const aw of awCheck.unlocked) callbacksRef.current.pushToast(`Awakening Unlocked: ${aw.name}!`, 'amber');
          }
          abilityStateRef.current = nextAb;
          setAbilityState(nextAb);
          callbacksRef.current.trainActivity('combat', ev.isBoss ? 60 : 8);
          latestRef.current.hero = leveledHero;
          latestRef.current.inventory = nextInv;
          latestRef.current.stats = nextStats;
          setHero(leveledHero);
          setInventory(nextInv);
          setStats(nextStats);
          setWorldVersion((v) => v + 1);
          callbacksRef.current.pushToast(
            `${ev.enemy.name} defeated (+${ev.xp} XP, +${gold}g${ev.materialDrops.length ? `, +${ev.materialDrops.map((m) => `${m.qty} ${MATERIALS[m.id].name}`).join(', ')}` : ''})`,
            'emerald'
          );
          if (ev.isBoss) {
            audio.sfx('victory');
            setScreen('VICTORY');
          }
          callbacksRef.current.persistWorld({
            hero: leveledHero,
            abilities: nextAb,
            crafting: nextCrafting,
            inventory: nextInv,
            stats: nextStats,
          });
        },
        onPlayerDamaged: (newHp, dmg) => {
          callbacksRef.current.mutateCombatStats((cs) => ({ ...cs, damageTaken: cs.damageTaken + dmg }));
          setHero((h) => ({ ...h, hp: newHp }));
        },
        onPlayerHealed: (newHp, newMp) => {
          setHero((h) => ({ ...h, hp: newHp, mp: newMp }));
        },
        onManaSpent: (newMp) => {
          setHero((h) => ({ ...h, mp: newMp }));
        },
        onPlayerDied: () => {
          audio.sfx('gameover');
          setScreen('GAME_OVER');
        },
        onPlayerDodged: () => {
          callbacksRef.current.mutateCombatStats((cs) => ({ ...cs, dodges: cs.dodges + 1 }));
          callbacksRef.current.trainActivity('reflex', 4);
        },
        onPerfectBlock: (attackerName) => {
          callbacksRef.current.trainActivity('reflex', 10);
          callbacksRef.current.pushToast(`Perfect Parry against ${attackerName}!`, 'amber');
        },
        onSwordAttack: (isCrit, dmg) => {
          callbacksRef.current.mutateCombatStats((cs) => ({
            ...cs,
            strikes: cs.strikes + 1,
            crits: cs.crits + (isCrit ? 1 : 0),
            damageDealt: cs.damageDealt + dmg,
          }));
          callbacksRef.current.trainActivity('sword', isCrit ? 4 : 0);
        },
        onAbilityUsed: (ab, totalDmg, crits) => {
          const evo = grantAbilityUsageAndEvolve(abilityStateRef.current, ab.id, 12);
          abilityStateRef.current = evo.state;
          setAbilityState(evo.state);
          if (evo.evolvedTo) {
            callbacksRef.current.pushToast(`${ab.name} evolved to ${EVOLUTION_LABELS[evo.evolvedTo]}!`, 'emerald');
          }
          callbacksRef.current.mutateCombatStats((cs) => ({
            ...cs,
            spellsCast: cs.spellsCast + 1,
            crits: cs.crits + crits,
            damageDealt: cs.damageDealt + totalDmg,
          }));
          callbacksRef.current.trainActivity('magic', ab.secondaryElement ? 4 : 0);
        },
        onHarvestObject: (wx, wy) => {
          const obj = chunkManagerRef.current.getObjectAt(wx, wy);
          if (obj) callbacksRef.current.interactObject(obj);
        },
        onStepTile: (wx, wy) => {
          setHeroX(wx);
          setHeroY(wy);
          callbacksRef.current.syncChunksAndDiscovery(wx, wy);
          callbacksRef.current.mutateCombatStats((cs) => ({ ...cs, distanceWalked: cs.distanceWalked + 1 }));
          stepsSinceTrainRef.current += 1;
          if (stepsSinceTrainRef.current >= 8) {
            stepsSinceTrainRef.current = 0;
            callbacksRef.current.trainActivity('agility', 0);
          }
        },
        onToast: (text, tone) => callbacksRef.current.pushToast(text, tone),
        onSfx: (sfx) => audio.sfx(sfx),
        onScreenShake: (intensity) => {
          setShakeIntensity(intensity);
          setShakeTick((t) => t + 1);
        },
        onEquipmentWear: (wearAmount) => {
          const wearRes = applyBattleDurabilityWear(latestRef.current.equipment, wearAmount);
          latestRef.current.equipment = wearRes.equipment;
          setEquipment(wearRes.equipment);
          if (wearRes.brokenNames.length > 0) {
            callbacksRef.current.pushToast(`Broken: ${wearRes.brokenNames.join(', ')} — repair at Forge (G)!`, 'crimson');
          }
        },
        onPhoenixRevive: (restoredHp) => {
          setHero((h) => ({ ...h, hp: restoredHp, phoenixUsedThisBattle: true }));
          callbacksRef.current.pushToast('Phoenix Grace revives you!', 'amber');
        },
      },
      (hud) => setCombatHud(hud)
    );
  }

  useEffect(() => {
    combatEngineRef.current?.syncExternal(chunkManagerRef.current, {
      hero,
      character,
      abilityState,
      equipment,
      unlockedSkills,
    });
  }, [hero, character, abilityState, equipment, unlockedSkills]);

  useEffect(() => {
    combatEngineRef.current?.syncEnemiesFromChunks();
  }, [worldVersion, screen]);

  // =================== RENDER ===================

  if (screen === 'TITLE') {
    return (
      <TitleScreen
        hasSave={!!savedMeta}
        saveSummary={savedMeta?.summary}
        saveLevel={savedMeta?.level}
        muted={muted}
        onStartNew={startNewWorld}
        onContinue={continueWorld}
        onToggleMute={handleToggleMute}
      />
    );
  }

  if (screen === 'BATTLE' && battle) {
    return (
      <BattleView
        battle={battle}
        hero={hero}
        derived={derived}
        unlockedSkills={unlockedSkills}
        abilityState={abilityState}
        characterAttrs={character.attributes}
        inventory={inventory}
        muted={muted}
        onToggleMute={handleToggleMute}
        onSelectTarget={(uid) => setBattle((b) => (b ? { ...b, selectedTargetUid: uid } : b))}
        onAttack={() => performPlayerAction('attack')}
        onUseSkill={(id) => performPlayerAction('skill', id)}
        onUseModularAbility={(id) => performPlayerAction('modular', id)}
        onUseItem={(kind) => performPlayerAction('item', kind)}
        onGuard={() => performPlayerAction('guard')}
        onFlee={handleFlee}
        onFinishVictory={handleFinishVictory}
      />
    );
  }

  const hpPct = Math.max(0, Math.min(100, Math.round((hero.hp / Math.max(1, derived.maxHp)) * 100)));
  const mpPct = Math.max(0, Math.min(100, Math.round((hero.mp / Math.max(1, derived.maxMp)) * 100)));
  const stamPct = Math.max(0, Math.min(100, Math.round((combatHud.stamina / Math.max(1, combatHud.maxStamina)) * 100)));
  const xpPct = Math.max(0, Math.min(100, Math.round((hero.xp / Math.max(1, hero.xpToNext)) * 100)));

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#181c29]">
      <OpenWorldCanvas
        chunkManager={chunkManagerRef.current}
        combatEngine={combatEngineRef.current!}
        worldVersion={worldVersion}
        currentBiome={currentBiome}
        shakeTick={shakeTick}
        shakeIntensity={shakeIntensity}
        paused={!!modal || screen !== 'EXPLORE'}
        popups={popups}
        interactPrompt={interactPrompt}
        onTileInteractClick={(wx, wy) => {
          const obj = chunkManagerRef.current.getObjectAt(wx, wy);
          if (obj && (obj.interactable || obj.type === 'shrine') && Math.hypot(wx - heroX, wy - heroY) <= 2.2) {
            interactObject(obj);
          }
        }}
      />

      {screen === 'EXPLORE' && !modal && (
        <CombatHud
          hud={combatHud}
          abilityState={abilityState}
          mp={hero.mp}
          onActivateSlot={(idx) => combatEngineRef.current?.triggerModularAbilitySlot(idx)}
          onSpecial={() => combatEngineRef.current?.triggerWeaponSpecial()}
          onDodge={() => combatEngineRef.current?.triggerDodge(0, 0)}
        />
      )}

      {/* Discovery Banner when entering new biome or POI */}
      {discoveryBanner && (
        <div className="pointer-events-none fixed left-1/2 top-14 z-30 -translate-x-1/2">
          <div className="rpg-panel rounded-sm px-7 py-2.5 text-center">
            <div className="font-pixel text-2xl text-[#ffe18c]">{discoveryBanner.title}</div>
            <div className="text-xs text-[#d6cab2]">{discoveryBanner.subtitle}</div>
          </div>
        </div>
      )}

      {/* Minimal Low-Occlusion HUD */}
      <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between p-3.5 md:p-4">
        <div className="flex items-start justify-between gap-4">
          {/* Hero Vitals */}
          <div className="pointer-events-auto rpg-panel-subtle w-60 rounded-sm p-2.5 md:w-72">
            <div className="flex items-baseline justify-between gap-2">
              <span className="truncate font-pixel text-base text-[#f5ecd9]">{character.originTitle}</span>
              <span className="shrink-0 font-mono-num text-[11px] text-[#f0be5b]">
                Lv.{hero.level} · {hero.gold}g · {hero.dust}d
              </span>
            </div>
            <div className="mt-1.5 space-y-1">
              <div className="flex items-center gap-2 text-[10px] font-mono-num">
                <span className="w-5 text-[#f08b94]">HP</span>
                <div className="h-2 flex-1 overflow-hidden rounded-sm bg-[#16121a] border border-[#453a34]">
                  <div
                    className="h-full transition-[width] duration-200"
                    style={{ width: `${hpPct}%`, background: 'linear-gradient(90deg, #b0283d, #f05a68)' }}
                  />
                </div>
                <span className="w-12 text-right text-[#e5dac5]">{hero.hp}/{derived.maxHp}</span>
              </div>
              <div className="flex items-center gap-2 text-[10px] font-mono-num">
                <span className="w-5 text-[#7cc2ff]">MP</span>
                <div className="h-2 flex-1 overflow-hidden rounded-sm bg-[#101521] border border-[#32394a]">
                  <div
                    className="h-full transition-[width] duration-200"
                    style={{ width: `${mpPct}%`, background: 'linear-gradient(90deg, #1f6bc4, #59b3ff)' }}
                  />
                </div>
                <span className="w-12 text-right text-[#e5dac5]">{hero.mp}/{derived.maxMp}</span>
              </div>
              <div className="flex items-center gap-2 text-[10px] font-mono-num">
                <span className="w-5 text-[#86efac]">ST</span>
                <div className="h-1.5 flex-1 overflow-hidden rounded-sm bg-[#0f1713] border border-[#2b4235]">
                  <div
                    className="h-full transition-[width] duration-100"
                    style={{ width: `${stamPct}%`, background: 'linear-gradient(90deg, #1f9a5b, #7ee8a8)' }}
                  />
                </div>
                <span className="w-12 text-right text-[#cfe6d6]">{combatHud.stamina}/{combatHud.maxStamina}</span>
              </div>
              <div className="flex items-center gap-2 text-[10px] font-mono-num">
                <span className="w-5 text-[#f2c464]">XP</span>
                <div className="h-1 flex-1 overflow-hidden rounded-sm bg-[#161722]">
                  <div className="h-full bg-[#f0be5b] transition-[width] duration-200" style={{ width: `${xpPct}%` }} />
                </div>
                {hero.keys > 0 && (
                  <span className="flex items-center gap-0.5 text-[#78e6ff]">
                    <KeyRound className="h-3 w-3" />
                    {hero.keys}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Right Perimeter: Progress + Minimap */}
          <div className="pointer-events-auto flex flex-col items-end gap-2">
            <div className="flex items-center gap-1.5">
              <div className="rpg-panel-subtle rounded-sm px-2.5 py-1.5 text-[11px] font-mono-num text-[#dfd4be] whitespace-nowrap">
                Biomes <span className="text-[#8ef0b0]">{discoveredBiomes.length}/8</span>
                {' · '}
                Skills <span className={unlockedSkills.length >= TOTAL_SKILLS ? 'text-[#7be69b]' : 'text-[#f0be5b]'}>{unlockedSkills.length}/{TOTAL_SKILLS}</span>
              </div>
              <button
                type="button"
                onClick={handleToggleMute}
                aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                className="rpg-btn flex h-8 w-8 items-center justify-center rounded-sm cursor-pointer"
              >
                {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5 text-[#f5c76b]" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  audio.sfx('ui');
                  setModal('PAUSE');
                }}
                aria-label="Pause game"
                className="rpg-btn flex h-8 w-8 items-center justify-center rounded-sm cursor-pointer"
              >
                <Pause className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="hidden sm:block">
              <WorldMinimap
                chunkManager={chunkManagerRef.current}
                worldVersion={worldVersion}
                heroX={heroX}
                heroY={heroY}
                currentBiome={currentBiome}
                seedLabel={seedLabel}
                discoveredPois={discoveredPois}
              />
            </div>
          </div>
        </div>

        {/* Bottom Action Bar + Toasts */}
        <div className="flex items-end justify-between gap-4">
          <div className="pointer-events-auto flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                audio.sfx('ui');
                setModal('CHARACTER');
              }}
              className="rpg-btn flex items-center gap-1.5 rounded-sm px-3 py-2 text-xs font-medium cursor-pointer whitespace-nowrap"
            >
              <User className="h-3.5 w-3.5 text-[#8ef0b0]" />
              Status (C)
            </button>
            <button
              type="button"
              onClick={handleMeditate}
              title="Meditate to restore Mana & train focus"
              className="rpg-btn flex items-center gap-1.5 rounded-sm px-3 py-2 text-xs font-medium cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#78b8ff]" />
              Meditate (M)
            </button>
            <button
              type="button"
              onClick={() => {
                audio.sfx('ui');
                setModal('ABILITIES');
              }}
              className="rpg-btn flex items-center gap-1.5 rounded-sm px-3 py-2 text-xs font-medium cursor-pointer whitespace-nowrap"
            >
              <FlaskConical className="h-3.5 w-3.5 text-[#c89eff]" />
              Lab (L)
            </button>
            <button
              type="button"
              onClick={() => {
                audio.sfx('ui');
                setModal('CRAFTING');
              }}
              className="rpg-btn flex items-center gap-1.5 rounded-sm px-3 py-2 text-xs font-medium cursor-pointer whitespace-nowrap"
            >
              <Anvil className="h-3.5 w-3.5 text-[#ffad7d]" />
              Forge (G)
            </button>
            <button
              type="button"
              onClick={() => {
                audio.sfx('ui');
                setModal('SKILLS');
              }}
              className={`rpg-btn flex items-center gap-1.5 rounded-sm px-3 py-2 text-xs font-medium cursor-pointer whitespace-nowrap ${
                hero.skillPoints > 0 ? 'border-[#f5c45e] text-[#ffe5a3]' : ''
              }`}
            >
              <GitBranch className="h-3.5 w-3.5 text-[#f5c45e]" />
              Skills (K)
              {hero.skillPoints > 0 && <span className="font-mono-num text-[#ffd66b]">+{hero.skillPoints}</span>}
            </button>
            <button
              type="button"
              onClick={() => {
                audio.sfx('ui');
                setModal('INVENTORY');
              }}
              className="rpg-btn flex items-center gap-1.5 rounded-sm px-3 py-2 text-xs font-medium cursor-pointer whitespace-nowrap"
            >
              <Backpack className="h-3.5 w-3.5 text-[#8cc6ff]" />
              Gear (I)
            </button>
            <button
              type="button"
              onClick={() => {
                audio.sfx('ui');
                setModal('BESTIARY');
              }}
              className="rpg-btn flex items-center gap-1.5 rounded-sm px-3 py-2 text-xs font-medium cursor-pointer whitespace-nowrap"
            >
              <BookOpen className="h-3.5 w-3.5 text-[#c8a2ff]" />
              Bestiary (B)
            </button>
            <button
              type="button"
              onClick={handleRecoverVillage}
              title="Return to Emberleaf Village"
              className="rpg-btn flex items-center gap-1.5 rounded-sm px-3 py-2 text-xs font-medium cursor-pointer whitespace-nowrap"
            >
              <Compass className="h-3.5 w-3.5 text-[#7fe6ff]" />
              Village
            </button>
            {interactPrompt && (
              <button
                type="button"
                onClick={triggerInteract}
                className="rpg-btn-primary rounded-sm px-3 py-2 text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                {interactPrompt}
              </button>
            )}
          </div>

          <div className="flex max-w-sm flex-col items-end gap-1.5">
            {toasts.map((t) => (
              <div
                key={t.id}
                className="rpg-panel-subtle rounded-sm px-3 py-1.5 text-xs font-medium"
                style={{
                  color:
                    t.tone === 'emerald'
                      ? '#8ef0b0'
                      : t.tone === 'crimson'
                      ? '#ff9aa3'
                      : t.tone === 'sky'
                      ? '#91d8ff'
                      : '#f7d688',
                }}
              >
                {t.text}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Modals */}
      {modal === 'CHARACTER' && (
        <CharacterStatusModal
          hero={hero}
          derived={derived}
          character={character}
          onClose={() => setModal(null)}
        />
      )}

      {modal === 'ABILITIES' && (
        <AbilityLabModal
          abilityState={abilityState}
          characterAttrs={character.attributes}
          dust={hero.dust}
          onSynthesize={handleSynthesizeAbility}
          onToggleEquip={handleToggleEquipAbility}
          onDeleteAbility={handleDeleteAbility}
          onClose={() => setModal(null)}
        />
      )}

      {modal === 'CRAFTING' && (
        <CraftingModal
          crafting={craftingState}
          equipment={equipment}
          inventory={inventory}
          dust={hero.dust}
          gold={hero.gold}
          heroLevel={hero.level}
          onCraft={handleCraftItem}
          onFuse={handleFuseGear}
          onUpgrade={handleUpgradeGear}
          onRepair={handleRepairGear}
          onClose={() => setModal(null)}
        />
      )}

      {modal === 'SKILLS' && (
        <SkillTreeModal
          unlockedSkills={unlockedSkills}
          skillPoints={hero.skillPoints}
          dust={hero.dust}
          onUnlockSkill={handleUnlockSkill}
          onForgeSkillPoint={handleForgeSkillPoint}
          onClose={() => setModal(null)}
        />
      )}

      {modal === 'INVENTORY' && (
        <InventoryModal
          hero={hero}
          derived={derived}
          equipment={equipment}
          inventory={inventory}
          onEquip={handleEquip}
          onUnequip={handleUnequip}
          onUseConsumable={handleUseConsumableOutOfBattle}
          onSalvage={handleSalvage}
          onClose={() => setModal(null)}
        />
      )}

      {modal === 'SHRINE' && (
        <ShrineModal
          floorName={`${currentBiomeDef.name} · Seed ${seedLabel}`}
          hero={hero}
          alreadyRestedFree={stats.shrineRestedFloors.includes(
            Math.floor(heroX / 48) * 100 + Math.floor(heroY / 48)
          )}
          onRest={handleShrineRest}
          onBuyItem={handleShrineBuy}
          onForgeUpgrade={handleForgeUpgrade}
          onForgeSkillPoint={handleForgeSkillPoint}
          onClose={() => setModal(null)}
        />
      )}

      {modal === 'PAUSE' && (
        <PauseModal
          floorName={`${currentBiomeDef.name} · Seed ${seedLabel} · ${discoveredPois.length} POIs · ${discoveredBiomes.length}/8 Biomes`}
          unlockedCount={unlockedSkills.length}
          bossDefeated={stats.bossDefeated}
          stats={stats}
          muted={muted}
          onToggleMute={handleToggleMute}
          onOpenBestiary={() => setModal('BESTIARY')}
          onResume={() => setModal(null)}
          onReturnTitle={() => {
            persistWorld();
            setModal(null);
            setScreen('TITLE');
          }}
          onNewRun={() => startNewWorld(randomSeedString())}
        />
      )}

      {modal === 'BESTIARY' && (
        <BestiaryModal seenEnemies={stats.seenEnemies} onClose={() => setModal(null)} />
      )}

      {screen === 'GAME_OVER' && (
        <GameOverModal
          floorName={currentBiomeDef.name}
          stats={stats}
          onRetryFloor={handleRecoverVillage}
          onNewRun={() => startNewWorld(randomSeedString())}
        />
      )}

      {screen === 'VICTORY' && (
        <VictoryModal
          unlockedCount={unlockedSkills.length}
          bossDefeated={stats.bossDefeated}
          stats={stats}
          onKeepExploring={() => setScreen('EXPLORE')}
          onNewRun={() => startNewWorld(randomSeedString())}
        />
      )}
    </div>
  );
}
