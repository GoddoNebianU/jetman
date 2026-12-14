import type { MessageKey } from "./i18n";

export const PX_PER_M = 10;

export const TUNING = {
  gravity: 1200,
  thrust: 1680,
  maxFall: 580,
  maxRise: -340,
  playerR: 13,
  baseSpeed: 300,
  maxSpeed: 590,
  turboSpeed: 1.32,
  slowScale: 0.62,
  regionMeters: 700,
  transitionMeters: 90,
  coinR: 9,
  coinPickupR: 18,
  pickupR: 22,
  magnetRadius: 108,
  magnetPull: 940,
  shieldMax: 3,
  invulnMs: 1400,
} as const;

export const CACHE_COINS = 16;

export type BiomeId = "gantry" | "meadow" | "glacier" | "desert" | "night";
export type WeatherKind = "dust" | "pollen" | "snow" | "sand" | "embers";

export interface Biome {
  id: BiomeId;
  nameKey: MessageKey;
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  ground: string;
  groundDeep: string;
  silhouette: string;
  slab: string;
  slabDeep: string;
  accent: string;
  light: string;
  hud: string;
  weather: WeatherKind;
  gapBonus: number;
  sway: number;
  floaterChance: number;
}

export const BIOMES: readonly Biome[] = [
  {
    id: "gantry",
    nameKey: "region.gantry",
    skyTop: "#f3ebd8",
    skyMid: "#e9e0cc",
    skyBottom: "#d9ccb2",
    ground: "#d6c9ae",
    groundDeep: "#c4b394",
    silhouette: "#1a1814",
    slab: "#1a1814",
    slabDeep: "#2b2620",
    accent: "#b03a14",
    light: "#e8c98a",
    hud: "#1a1814",
    weather: "dust",
    gapBonus: 0,
    sway: 15,
    floaterChance: 0.12,
  },
  {
    id: "meadow",
    nameKey: "region.meadow",
    skyTop: "#eef4d6",
    skyMid: "#e2ecc6",
    skyBottom: "#cddcac",
    ground: "#aab77c",
    groundDeep: "#87955c",
    silhouette: "#2c381c",
    slab: "#465a2b",
    slabDeep: "#2c381c",
    accent: "#5d7a30",
    light: "#f2d98d",
    hud: "#232c15",
    weather: "pollen",
    gapBonus: 8,
    sway: 10,
    floaterChance: 0.28,
  },
  {
    id: "glacier",
    nameKey: "region.glacier",
    skyTop: "#e7f2f8",
    skyMid: "#d8e8f1",
    skyBottom: "#c0d7e4",
    ground: "#bdd4e0",
    groundDeep: "#9dbccb",
    silhouette: "#26404d",
    slab: "#c3dbe8",
    slabDeep: "#78a2b8",
    accent: "#3d7388",
    light: "#f7fbff",
    hud: "#162b35",
    weather: "snow",
    gapBonus: -2,
    sway: 22,
    floaterChance: 0.3,
  },
  {
    id: "desert",
    nameKey: "region.desert",
    skyTop: "#f8e6c7",
    skyMid: "#f0d2a4",
    skyBottom: "#e1b680",
    ground: "#d7af7c",
    groundDeep: "#bc9461",
    silhouette: "#4a2e19",
    slab: "#a9663a",
    slabDeep: "#7d4726",
    accent: "#a24c1c",
    light: "#f7dca4",
    hud: "#2c1a0e",
    weather: "sand",
    gapBonus: 0,
    sway: 12,
    floaterChance: 0.28,
  },
  {
    id: "night",
    nameKey: "region.night",
    skyTop: "#0f1a29",
    skyMid: "#16263a",
    skyBottom: "#22384e",
    ground: "#0b1520",
    groundDeep: "#070e17",
    silhouette: "#060c14",
    slab: "#0a1420",
    slabDeep: "#122234",
    accent: "#e0b84e",
    light: "#efe9d2",
    hud: "#f2ead2",
    weather: "embers",
    gapBonus: 4,
    sway: 18,
    floaterChance: 0.32,
  },
];

export type UpgradeId = "thrust" | "glide" | "magnet" | "hull" | "fortune" | "boost";

export interface UpgradeDef {
  id: UpgradeId;
  nameKey: MessageKey;
  descKey: MessageKey;
  max: number;
  costs: readonly number[];
}

export const UPGRADES: readonly UpgradeDef[] = [
  {
    id: "thrust",
    nameKey: "upgrade.thrust.name",
    descKey: "upgrade.thrust.desc",
    max: 3,
    costs: [40, 90, 170],
  },
  {
    id: "glide",
    nameKey: "upgrade.glide.name",
    descKey: "upgrade.glide.desc",
    max: 3,
    costs: [50, 110, 200],
  },
  {
    id: "magnet",
    nameKey: "upgrade.magnet.name",
    descKey: "upgrade.magnet.desc",
    max: 3,
    costs: [45, 100, 180],
  },
  {
    id: "hull",
    nameKey: "upgrade.hull.name",
    descKey: "upgrade.hull.desc",
    max: 2,
    costs: [70, 160],
  },
  {
    id: "fortune",
    nameKey: "upgrade.fortune.name",
    descKey: "upgrade.fortune.desc",
    max: 3,
    costs: [60, 130, 240],
  },
  {
    id: "boost",
    nameKey: "upgrade.boost.name",
    descKey: "upgrade.boost.desc",
    max: 3,
    costs: [55, 120, 210],
  },
];

export type UpgradeLevels = Record<UpgradeId, number>;

export function emptyLevels(): UpgradeLevels {
  return { thrust: 0, glide: 0, magnet: 0, hull: 0, fortune: 0, boost: 0 };
}

export function normalizeLevels(raw: unknown): UpgradeLevels {
  const levels = emptyLevels();
  if (!raw || typeof raw !== "object") return levels;
  const record = raw as Record<string, unknown>;
  for (const def of UPGRADES) {
    const value = record[def.id];
    if (typeof value === "number" && Number.isFinite(value)) {
      levels[def.id] = Math.min(def.max, Math.max(0, Math.floor(value)));
    }
  }
  return levels;
}

export function upgradeById(id: string): UpgradeDef | null {
  return UPGRADES.find((def) => def.id === id) ?? null;
}

export function upgradeCost(id: UpgradeId, currentLevel: number): number | null {
  const def = UPGRADES.find((item) => item.id === id);
  if (!def || currentLevel < 0 || currentLevel >= def.max) return null;
  return def.costs[currentLevel] ?? null;
}

export interface PurchaseResult {
  levels: UpgradeLevels;
  wallet: number;
  cost: number;
}

export function purchase(levels: UpgradeLevels, id: UpgradeId, wallet: number): PurchaseResult | null {
  const cost = upgradeCost(id, levels[id]);
  if (cost === null || wallet < cost) return null;
  return {
    levels: { ...levels, [id]: levels[id] + 1 },
    wallet: wallet - cost,
    cost,
  };
}

export interface RunStats {
  thrust: number;
  gravity: number;
  pickupRadius: number;
  magnetRadius: number;
  shieldCharges: number;
  coinMultiplier: number;
  powerScale: number;
}

export function runStats(levels: UpgradeLevels): RunStats {
  return {
    thrust: TUNING.thrust * (1 + 0.1 * levels.thrust),
    gravity: TUNING.gravity * (1 - 0.07 * levels.glide),
    pickupRadius: TUNING.coinPickupR + 10 * levels.magnet,
    magnetRadius: TUNING.magnetRadius + 26 * levels.magnet,
    shieldCharges: levels.hull,
    coinMultiplier: 1 + 0.2 * levels.fortune,
    powerScale: 1 + 0.25 * levels.boost,
  };
}

export interface RegionState {
  region: number;
  biomeIndex: number;
  previousBiomeIndex: number;
  blend: number;
  progress: number;
  metersIntoRegion: number;
}

export function regionAt(meters: number): RegionState {
  const safe = Number.isFinite(meters) && meters > 0 ? meters : 0;
  const region = Math.floor(safe / TUNING.regionMeters);
  const biomeIndex = region % BIOMES.length;
  const previousBiomeIndex = region === 0 ? biomeIndex : (biomeIndex - 1 + BIOMES.length) % BIOMES.length;
  const metersIntoRegion = safe - region * TUNING.regionMeters;
  const blend = region === 0 ? 1 : Math.min(1, metersIntoRegion / TUNING.transitionMeters);
  return {
    region,
    biomeIndex,
    previousBiomeIndex,
    blend,
    progress: metersIntoRegion / TUNING.regionMeters,
    metersIntoRegion,
  };
}

export function biomeAt(meters: number): Biome {
  return BIOMES[regionAt(meters).biomeIndex] ?? BIOMES[0]!;
}

export type ObstacleKind = "gate" | "top" | "bottom" | "floater";

export interface ObstaclePlan {
  kind: ObstacleKind;
  sway: number;
}

export function planObstacle(biomeIndex: number, kindRoll: number, swayRoll: number): ObstaclePlan {
  const biome = BIOMES[biomeIndex] ?? BIOMES[0]!;
  let kind: ObstacleKind;
  if (kindRoll < 0.26) kind = "gate";
  else if (kindRoll < 0.46) kind = "top";
  else if (kindRoll < 0.64) kind = "bottom";
  else if (kindRoll < 0.64 + biome.floaterChance) kind = "floater";
  else kind = "gate";
  const sway = swayRoll < 0.36 ? biome.sway : 0;
  return { kind, sway };
}

export function gapHeight(biomeIndex: number, difficulty: number): number {
  const biome = BIOMES[biomeIndex] ?? BIOMES[0]!;
  const eased = Math.min(1, Math.max(0, difficulty));
  return Math.max(128, Math.min(258, 250 - 92 * eased + biome.gapBonus));
}

export type CoinPatternKind = "line" | "arc" | "wave" | "ring" | "cluster";

export interface CoinSeed {
  x: number;
  y: number;
  value: number;
}

const COIN_STEP = 26;

export function coinPattern(
  kind: CoinPatternKind,
  x: number,
  yMin: number,
  yMax: number,
  count: number,
  value = 1,
): CoinSeed[] {
  const seeds: CoinSeed[] = [];
  const low = Math.min(yMin, yMax);
  const high = Math.max(yMin, yMax);
  const safeCount = Math.max(1, Math.floor(count));
  const mid = (low + high) / 2;
  const half = Math.max(0, (high - low) / 2);
  const clampY = (y: number): number => Math.min(high, Math.max(low, y));

  if (kind === "ring") {
    const radius = Math.min(34, Math.max(12, half - 2));
    for (let i = 0; i < safeCount; i++) {
      const angle = (i / safeCount) * Math.PI * 2 - Math.PI / 2;
      seeds.push({
        x: x + Math.cos(angle) * radius,
        y: clampY(mid + Math.sin(angle) * radius),
        value,
      });
    }
    return seeds;
  }

  for (let i = 0; i < safeCount; i++) {
    const t = safeCount === 1 ? 0.5 : i / (safeCount - 1);
    const offset = (i - (safeCount - 1) / 2) * COIN_STEP;
    let y = mid;
    if (kind === "arc") y = mid - Math.sin(t * Math.PI) * half;
    else if (kind === "wave") y = mid + Math.sin(t * Math.PI * 2) * half * 0.8;
    else if (kind === "cluster") y = mid + ((i % 2) * 2 - 1) * Math.min(20, half * 0.5);
    seeds.push({ x: x + offset, y: clampY(y), value });
  }
  return seeds;
}

export function coinPatternRoll(roll: number): CoinPatternKind {
  if (roll < 0.4) return "line";
  if (roll < 0.62) return "arc";
  if (roll < 0.78) return "wave";
  if (roll < 0.9) return "cluster";
  return "ring";
}

export type PowerUpKind = "shield" | "magnet" | "turbo" | "slow" | "cache";

export interface PowerUpDef {
  id: PowerUpKind;
  nameKey: MessageKey;
  shortKey: MessageKey;
  baseDuration: number;
}

export const POWER_UPS: readonly PowerUpDef[] = [
  { id: "shield", nameKey: "power.shield.name", shortKey: "power.shield.short", baseDuration: 0 },
  { id: "magnet", nameKey: "power.magnet.name", shortKey: "power.magnet.short", baseDuration: 12 },
  { id: "turbo", nameKey: "power.turbo.name", shortKey: "power.turbo.short", baseDuration: 9 },
  { id: "slow", nameKey: "power.slow.name", shortKey: "power.slow.short", baseDuration: 6.5 },
  { id: "cache", nameKey: "power.cache.name", shortKey: "power.cache.short", baseDuration: 0 },
];

export function powerUpById(id: PowerUpKind): PowerUpDef {
  return POWER_UPS.find((def) => def.id === id) ?? POWER_UPS[0]!;
}

export function powerDuration(kind: PowerUpKind, boostLevel = 0): number {
  const def = powerUpById(kind);
  const scale = 1 + 0.25 * Math.max(0, Math.min(3, boostLevel));
  return def.baseDuration * scale;
}

export function powerUpRoll(roll: number): PowerUpKind {
  if (roll < 0.26) return "shield";
  if (roll < 0.52) return "magnet";
  if (roll < 0.72) return "turbo";
  if (roll < 0.88) return "slow";
  return "cache";
}

export interface ActiveEffects {
  magnet: number;
  turbo: number;
  slow: number;
  shields: number;
}

export function createEffects(shields = 0): ActiveEffects {
  return { magnet: 0, turbo: 0, slow: 0, shields };
}

export function tickEffects(effects: ActiveEffects, dt: number): void {
  effects.magnet = Math.max(0, effects.magnet - dt);
  effects.turbo = Math.max(0, effects.turbo - dt);
  effects.slow = Math.max(0, effects.slow - dt);
}

export function applyPowerUp(effects: ActiveEffects, kind: PowerUpKind, boostLevel = 0): number {
  if (kind === "shield") {
    effects.shields = Math.min(TUNING.shieldMax, effects.shields + 1);
    return 0;
  }
  if (kind === "cache") return CACHE_COINS;
  const duration = powerDuration(kind, boostLevel);
  if (kind === "magnet") effects.magnet = Math.max(effects.magnet, duration);
  else if (kind === "turbo") effects.turbo = Math.max(effects.turbo, duration);
  else effects.slow = Math.max(effects.slow, duration);
  return 0;
}

export function coinValue(base: number, fortuneLevel: number, turbo: boolean): number {
  const scaled = Math.round(base * (1 + 0.2 * Math.max(0, fortuneLevel)));
  return turbo ? scaled * 2 : scaled;
}
