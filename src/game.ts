import "./style.css";
import {
  BIOMES,
  TUNING,
  UPGRADES,
  applyPowerUp,
  coinPattern,
  coinPatternRoll,
  coinValue,
  createEffects,
  emptyLevels,
  gapHeight,
  normalizeLevels,
  planObstacle,
  powerUpById,
  powerUpRoll,
  purchase,
  regionAt,
  runStats,
  tickEffects,
  upgradeById,
  upgradeCost,
  type ActiveEffects,
  type Biome,
  type CoinPatternKind,
  type ObstacleKind,
  type PowerUpKind,
  type RegionState,
  type UpgradeId,
  type UpgradeLevels,
} from "./config";
import { initI18n, onLanguageChange, setLang, t, type MessageKey } from "./i18n";

const INK = cssVar("--ink", "#1a1814");
const PAPER = cssVar("--paper", "#e9e0cc");
const PAPER_HI = cssVar("--paper-hi", "#f4ecd9");
const GOLD = cssVar("--gold", "#b98a24");
const SIGNAL = cssVar("--signal", "#b03a14");
const SIGNAL_HOT = cssVar("--signal-hot", "#d9572b");
const MONO_FONT = '"Nimbus Mono PS", "Liberation Mono", ui-monospace, SFMono-Regular, monospace';

const PX_PER_M = 10;
const PLAYER_R = TUNING.playerR;

const STORE = {
  best: "jetman.best",
  coins: "jetman.coins",
  levels: "jetman.upgrades",
};

const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
let reduceMotion = motionQuery.matches;

motionQuery.addEventListener("change", (event) => {
  reduceMotion = event.matches;
});

const canvas = byId<HTMLCanvasElement>("world");
const maybeContext = canvas.getContext("2d");
if (!maybeContext) {
  throw new Error("This browser does not support Canvas 2D");
}
const ctx2d: CanvasRenderingContext2D = maybeContext;

const hud = byId<HTMLElement>("hud");
const distanceEl = byId<HTMLElement>("distance");
const speedEl = byId<HTMLElement>("speed");
const pauseBtn = byId<HTMLButtonElement>("pause");
const soundBtn = byId<HTMLButtonElement>("sound");
const hint = byId<HTMLElement>("hint");
const readyOverlay = byId<HTMLElement>("ready");
const overOverlay = byId<HTMLElement>("over");
const pausedOverlay = byId<HTMLElement>("paused");
const startBtn = byId<HTMLButtonElement>("start");
const restartBtn = byId<HTMLButtonElement>("restart");
const resumeBtn = byId<HTMLButtonElement>("resume");
const restartPauseBtn = byId<HTMLButtonElement>("restartPause");
const hangarBtn = byId<HTMLButtonElement>("hangar");
const hangarPauseBtn = byId<HTMLButtonElement>("hangarPause");
const causeEl = byId<HTMLElement>("cause");
const finalDistEl = byId<HTMLElement>("finalDist");
const bestNoteEl = byId<HTMLElement>("bestNote");
const newBestEl = byId<HTMLElement>("newBest");
const bestReadyEl = byId<HTMLElement>("bestReady");
const liveEl = byId<HTMLElement>("live");
const regionLabelEl = byId<HTMLElement>("regionLabel");
const regionNameEl = byId<HTMLElement>("regionName");
const regionFillEl = byId<HTMLElement>("regionFill");
const runCoinsEl = byId<HTMLElement>("runCoins");
const bankCoinsEl = byId<HTMLElement>("bankCoins");
const powersEl = byId<HTMLElement>("powers");
const walletReadyEl = byId<HTMLElement>("walletReady");
const shopListEl = byId<HTMLElement>("shopList");
const runCoinsEndEl = byId<HTMLElement>("runCoinsEnd");
const bankEndEl = byId<HTMLElement>("bankEnd");
const pauseZoneEl = byId<HTMLElement>("pauseZone");

const searchParams = new URLSearchParams(window.location.search);
const shotMeters = Number.parseInt(searchParams.get("at") ?? "", 10);
const shotMode = Number.isFinite(shotMeters) && shotMeters > 0;

type GameState = "ready" | "playing" | "paused" | "over";

interface Obstacle {
  x: number;
  w: number;
  kind: ObstacleKind;
  gapTop: number;
  gapBottom: number;
  baseGapTop: number;
  baseGapBottom: number;
  gapSize: number;
  y: number;
  baseY: number;
  h: number;
  sway: number;
  swaySpeed: number;
  swayPhase: number;
  seed: number;
  passed: boolean;
  biome: number;
}

interface Coin {
  x: number;
  y: number;
  value: number;
  phase: number;
}

interface Pickup {
  x: number;
  y: number;
  kind: PowerUpKind;
  phase: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  kind: "smoke" | "spark";
}

interface FloatText {
  x: number;
  y: number;
  text: string;
  life: number;
  maxLife: number;
}

interface Streak {
  x: number;
  y: number;
  len: number;
  v: number;
}

interface WeatherParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  phase: number;
  depth: number;
}

interface Banner {
  title: string;
  sub: string;
  life: number;
  maxLife: number;
}

interface ShopRow {
  root: HTMLElement;
  button: HTMLButtonElement;
  pips: HTMLElement[];
  name: HTMLElement;
  desc: HTMLElement;
}

const player = { x: 0, y: 0, vy: 0 };
const obstacles: Obstacle[] = [];
const coins: Coin[] = [];
const pickups: Pickup[] = [];
const particles: Particle[] = [];
const floats: FloatText[] = [];
const streaks: Streak[] = [];
const weather: WeatherParticle[] = [];
const pointerIds = new Set<number>();
const effects: ActiveEffects = createEffects(0);
const shopRows = new Map<UpgradeId, ShopRow>();

let state: GameState = "ready";
let width = 1;
let height = 1;
let dpr = 1;
let ceiling = 70;
let floor = 700;
let cameraX = 0;
let distance = 0;
let speed = 0;
let nextMilestone = 100;
let nextSpawnX = 0;
let nextPickupX = 0;
let spawnCount = 0;
let prevCenter = 0;
let best = readNumber(STORE.best, 0);
let wallet = readNumber(STORE.coins, 0);
let upgradeLevels: UpgradeLevels = loadLevels();
let stats = runStats(upgradeLevels);
let runCoins = 0;
let lastCauseKey: MessageKey = "over.cause.beam";
let lastBestIsRecord = false;
let overAt = 0;
let shake = 0;
let crashed = false;
let elapsed = 0;
let worldClock = 0;
let hintTimer = 0;
let keyHeld = false;
let lastHudMeters = -1;
let lastHudSpeed = -1;
let lastRunCoins = -1;
let lastBank = -1;
let lastRegionPct = -1;
let lastPowersSig = "";
let lastThrustSound = false;
let thrustAccumulator = 0;
let waitingForInput = true;
let initialized = false;
let invulnUntil = 0;
let banner: Banner | null = null;
let region: RegionState = regionAt(0);
let lastRegionEntered = 0;
let skyGradients: CanvasGradient[] = [];
let edgeGradient: CanvasGradient | null = null;
let lastFrame = performance.now();

function byId<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) {
    throw new Error(`Missing #${id}`);
  }
  return node as T;
}

function cssVar(name: string, fallback: string): string {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return value || fallback;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function rgba(hex: string, alpha: number): string {
  const value = Number.parseInt(hex.replace("#", ""), 16);
  const r = (value >> 16) & 255;
  const g = (value >> 8) & 255;
  const b = value & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function hexChannels(hex: string): [number, number, number] {
  const value = Number.parseInt(hex.replace("#", ""), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function mixColor(a: string, b: string, amount: number): string {
  if (amount <= 0) return a;
  if (amount >= 1) return b;
  const [ar, ag, ab] = hexChannels(a);
  const [br, bg, bb] = hexChannels(b);
  return `rgb(${Math.round(ar + (br - ar) * amount)}, ${Math.round(ag + (bg - ag) * amount)}, ${Math.round(
    ab + (bb - ab) * amount,
  )})`;
}

function hash(value: number): number {
  const n = Math.sin(value * 127.1 + 311.7) * 43758.5453;
  return n - Math.floor(n);
}

function readNumber(key: string, fallback: number): number {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = Number.parseInt(raw, 10);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function writeNumber(key: string, value: number): void {
  try {
    window.localStorage.setItem(key, String(value));
  } catch {
    // Private mode can reject storage; the run still counts in this tab.
  }
}

function loadLevels(): UpgradeLevels {
  try {
    const raw = window.localStorage.getItem(STORE.levels);
    return raw ? normalizeLevels(JSON.parse(raw)) : emptyLevels();
  } catch {
    return emptyLevels();
  }
}

function saveLevels(): void {
  try {
    window.localStorage.setItem(STORE.levels, JSON.stringify(upgradeLevels));
  } catch {
    // Upgrades still apply for this session.
  }
}

function readSoundOn(): boolean {
  try {
    return window.localStorage.getItem("jetman.sound") !== "off";
  } catch {
    return true;
  }
}

function writeSoundOn(on: boolean): void {
  try {
    window.localStorage.setItem("jetman.sound", on ? "on" : "off");
  } catch {
    // Preference persistence is optional.
  }
}

function playerX(): number {
  return Math.max(74, Math.min(300, width * 0.27));
}

function announce(message: string): void {
  liveEl.textContent = message;
}

function isPressing(): boolean {
  return keyHeld || pointerIds.size > 0;
}

function resize(): void {
  const rect = canvas.getBoundingClientRect();
  const nextWidth = Math.max(1, rect.width);
  const nextHeight = Math.max(1, rect.height);
  const oldCeiling = ceiling;
  const oldFloor = floor;
  const oldSpan = oldFloor - oldCeiling;

  width = nextWidth;
  height = nextHeight;
  dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);

  ceiling = clamp(height * 0.1, 56, 110);
  floor = height - clamp(height * 0.075, 40, 78);
  if (floor - ceiling < 220) {
    ceiling = Math.max(36, height * 0.12);
    floor = height - Math.max(28, height * 0.06);
  }

  if (initialized && oldSpan > 100) {
    const span = floor - ceiling;
    const scaleY = (y: number): number => ceiling + ((y - oldCeiling) / oldSpan) * span;
    for (const obstacle of obstacles) {
      obstacle.gapTop = scaleY(obstacle.gapTop);
      obstacle.gapBottom = scaleY(obstacle.gapBottom);
      obstacle.baseGapTop = scaleY(obstacle.baseGapTop);
      obstacle.baseGapBottom = scaleY(obstacle.baseGapBottom);
      obstacle.y = scaleY(obstacle.y);
      obstacle.baseY = scaleY(obstacle.baseY);
      obstacle.h = Math.max(40, obstacle.h * (span / oldSpan));
      obstacle.gapSize *= span / oldSpan;
    }
    for (const coin of coins) coin.y = scaleY(coin.y);
    for (const pickup of pickups) pickup.y = scaleY(pickup.y);
    player.y = scaleY(player.y);
    prevCenter = scaleY(prevCenter);
  }

  player.x = playerX();
  player.y = clamp(player.y, ceiling + PLAYER_R, floor - PLAYER_R);

  buildSkyGradients();
  edgeGradient = ctx2d.createRadialGradient(
    width / 2,
    height * 0.46,
    Math.min(width, height) * 0.24,
    width / 2,
    height * 0.5,
    Math.max(width, height) * 0.72,
  );
  edgeGradient.addColorStop(0, "rgba(26, 24, 20, 0)");
  edgeGradient.addColorStop(1, "rgba(26, 24, 20, 0.13)");

  initializeStreaks();
  seedWeather();
  initialized = true;
}

function buildSkyGradients(): void {
  skyGradients = BIOMES.map((biome) => {
    const gradient = ctx2d.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, biome.skyTop);
    gradient.addColorStop(0.55, biome.skyMid);
    gradient.addColorStop(1, biome.skyBottom);
    return gradient;
  });
}

function initializeStreaks(): void {
  streaks.length = 0;
  for (let i = 0; i < 16; i++) {
    streaks.push({
      x: Math.random() * width,
      y: ceiling + 20 + Math.random() * Math.max(20, floor - ceiling - 40),
      len: 24 + Math.random() * 72,
      v: 180 + Math.random() * 340,
    });
  }
}

function seedWeather(): void {
  weather.length = 0;
  const kind = (BIOMES[region.biomeIndex] ?? BIOMES[0]!).weather;
  const count =
    kind === "snow" ? 64 : kind === "sand" ? 42 : kind === "pollen" ? 38 : kind === "embers" ? 30 : 22;
  for (let i = 0; i < count; i++) {
    const depth = Math.random();
    const size = 1 + depth * 2.6;
    let vx = -20;
    let vy = 8;
    if (kind === "snow") {
      vx = -20 - Math.random() * 40;
      vy = 45 + Math.random() * 85;
    } else if (kind === "sand") {
      vx = -150 - Math.random() * 190;
      vy = (Math.random() * 2 - 1) * 12;
    } else if (kind === "pollen") {
      vx = -16 - Math.random() * 30;
      vy = -6 + Math.random() * 14;
    } else if (kind === "embers") {
      vx = -14 - Math.random() * 30;
      vy = -14 - Math.random() * 42;
    } else {
      vx = -8 - Math.random() * 22;
      vy = (Math.random() * 2 - 1) * 6;
    }
    weather.push({
      x: Math.random() * width,
      y: Math.random() * height,
      vx,
      vy,
      size,
      phase: Math.random() * Math.PI * 2,
      depth,
    });
  }
}

function updateWeather(dt: number): void {
  const drift = state === "playing" ? speed * 0.12 : 12;
  for (const particle of weather) {
    particle.x += (particle.vx - drift) * dt;
    particle.y += particle.vy * dt;
    if (particle.x < -24) particle.x = width + 24;
    if (particle.x > width + 24) particle.x = -24;
    if (particle.y < -16) particle.y = height + 16;
    if (particle.y > height + 16) particle.y = -16;
  }
}

function nextSpacing(): number {
  const difficulty = clamp(distance / 1400, 0, 1);
  return (500 - 170 * difficulty) * (0.94 + Math.random() * 0.14);
}

function spawnObstacle(atX: number): void {
  const spawnMeters = distance + (atX - cameraX) / PX_PER_M;
  const biomeIndex = regionAt(spawnMeters).biomeIndex;
  const tutorial = spawnCount === 0;
  const difficulty = clamp(distance / 1600, 0, 1);
  const span = floor - ceiling;
  const gap = tutorial
    ? Math.max(230, Math.min(280, span - 150))
    : Math.min(gapHeight(biomeIndex, difficulty), span - 160);
  const pad = Math.min(54, Math.max(18, (span - gap) / 2 - 4));
  const minCenter = ceiling + gap / 2 + pad;
  const maxCenter = floor - gap / 2 - pad;
  const center = tutorial
    ? clamp((ceiling + floor) / 2, minCenter, maxCenter)
    : clamp(prevCenter + (Math.random() * 2 - 1) * 190, minCenter, maxCenter);

  let plan = tutorial ? { kind: "gate" as ObstacleKind, sway: 0 } : planObstacle(biomeIndex, Math.random(), Math.random());
  if (plan.kind === "floater" && span < 460) plan = { kind: "gate", sway: plan.sway };

  let gapTop = center - gap / 2;
  let gapBottom = center + gap / 2;
  let y = 0;
  let h = 0;
  let w = 46;

  if (plan.kind === "top") {
    gapTop = clamp(center - gap / 2, ceiling + 60, Math.max(ceiling + 60, floor - gap - 30));
    gapBottom = floor;
    prevCenter = (gapTop + floor) / 2;
  } else if (plan.kind === "bottom") {
    gapTop = ceiling;
    gapBottom = clamp(center + gap / 2, Math.min(floor - 60, ceiling + gap + 30), floor - 60);
    prevCenter = (ceiling + gapBottom) / 2;
  } else if (plan.kind === "floater") {
    h = clamp(span * 0.16, 54, 94);
    w = 50 + Math.random() * 24;
    const room = span - h - 2 * 92;
    if (room <= 0) {
      plan = { kind: "gate", sway: plan.sway };
    } else {
      y = clamp(center, ceiling + h / 2 + 92, floor - h / 2 - 92);
      prevCenter = Math.random() < 0.5 ? (ceiling + y - h / 2) / 2 : (y + h / 2 + floor) / 2;
    }
  }

  if (plan.kind !== "floater") {
    gapTop = clamp(gapTop, ceiling + pad, floor - gap - pad);
    gapBottom = gapTop + gap;
    prevCenter = (gapTop + gapBottom) / 2;
  }

  const obstacle: Obstacle = {
    x: atX,
    w,
    kind: plan.kind,
    gapTop,
    gapBottom,
    baseGapTop: gapTop,
    baseGapBottom: gapBottom,
    gapSize: gapBottom - gapTop,
    y,
    baseY: y,
    h,
    sway: plan.sway,
    swaySpeed: 0.45 + Math.random() * 0.7,
    swayPhase: Math.random() * Math.PI * 2,
    seed: Math.random() * 997,
    passed: false,
    biome: biomeIndex,
  };
  obstacles.push(obstacle);
  spawnCoinsForObstacle(obstacle);
  spawnCount += 1;
}

function spawnCoinsForObstacle(obstacle: Obstacle): void {
  let low = ceiling + 44;
  let high = floor - 44;
  if (obstacle.kind === "gate") {
    low = obstacle.gapTop + 30;
    high = obstacle.gapBottom - 30;
  } else if (obstacle.kind === "top") {
    low = obstacle.gapTop + 30;
    high = floor - 44;
  } else if (obstacle.kind === "bottom") {
    low = ceiling + 44;
    high = obstacle.gapBottom - 30;
  } else {
    const top = obstacle.y - obstacle.h / 2;
    const bottom = obstacle.y + obstacle.h / 2;
    if (Math.random() < 0.5 && top - ceiling > 120) {
      high = top - 30;
    } else {
      low = bottom + 30;
    }
  }
  if (high - low < 24) {
    low = ceiling + 44;
    high = floor - 44;
  }
  const kind: CoinPatternKind = coinPatternRoll(Math.random());
  const count = 4 + Math.floor(Math.random() * 3);
  const value = Math.random() < 0.12 ? 5 : 1;
  const seeds = coinPattern(kind, obstacle.x + obstacle.w / 2, low, high, count, value);
  for (const seed of seeds) {
    coins.push({ x: seed.x, y: seed.y, value: seed.value, phase: Math.random() * Math.PI * 2 });
  }
}

function spawnFreeCoins(x: number, spread: number): void {
  const kind: CoinPatternKind = Math.random() < 0.6 ? "line" : "wave";
  const count = 4 + Math.floor(Math.random() * 3);
  const seeds = coinPattern(
    kind,
    x,
    ceiling + 48,
    floor - 48,
    count,
    Math.random() < 0.08 ? 5 : 1,
  );
  for (const seed of seeds) {
    coins.push({
      x: seed.x + (Math.random() * 2 - 1) * spread * 0.1,
      y: seed.y,
      value: seed.value,
      phase: Math.random() * Math.PI * 2,
    });
  }
}

function spawnNext(): void {
  const spacing = nextSpacing();
  spawnObstacle(nextSpawnX);
  if (Math.random() < 0.72) spawnFreeCoins(nextSpawnX + spacing * 0.5, spacing);
  nextSpawnX += spacing;
}

function findFreeY(worldX: number, clearance: number): number | null {
  for (let attempt = 0; attempt < 10; attempt++) {
    const y = ceiling + 74 + Math.random() * Math.max(20, floor - ceiling - 148);
    let blocked = false;
    for (const obstacle of obstacles) {
      if (obstacle.x > worldX + clearance || obstacle.x + obstacle.w < worldX - clearance) continue;
      if (obstacle.kind === "floater") {
        if (y > obstacle.y - obstacle.h / 2 - clearance && y < obstacle.y + obstacle.h / 2 + clearance) {
          blocked = true;
          break;
        }
      } else if (obstacle.kind !== "bottom" && y < obstacle.gapTop + clearance) {
        blocked = true;
        break;
      } else if (obstacle.kind !== "top" && y > obstacle.gapBottom - clearance) {
        blocked = true;
        break;
      }
    }
    if (!blocked) return y;
  }
  return null;
}

function spawnPickups(): void {
  while (nextPickupX < cameraX + width + 180) {
    const px = nextPickupX;
    nextPickupX += 470 + Math.random() * 300;
    const y = findFreeY(px, 34);
    if (y === null) continue;
    pickups.push({ x: px, y, kind: powerUpRoll(Math.random()), phase: Math.random() * Math.PI * 2 });
  }
}

function resetRun(): void {
  cameraX = 0;
  distance = 0;
  speed = 0;
  nextMilestone = 100;
  hintTimer = 0;
  thrustAccumulator = 0;
  shake = 0;
  crashed = false;
  waitingForInput = true;
  overAt = 0;
  worldClock = 0;
  invulnUntil = 0;
  runCoins = 0;
  banner = null;
  effects.magnet = 0;
  effects.turbo = 0;
  effects.slow = 0;
  effects.shields = stats.shieldCharges;

  player.x = playerX();
  player.y = (ceiling + floor) / 2;
  player.vy = 0;

  obstacles.length = 0;
  coins.length = 0;
  pickups.length = 0;
  particles.length = 0;
  floats.length = 0;
  pointerIds.clear();
  keyHeld = false;

  spawnCount = 0;
  prevCenter = (ceiling + floor) / 2;
  region = regionAt(0);
  lastRegionEntered = 0;
  applyBiomeSkin();

  nextSpawnX = Math.max(width * 0.82, 780);
  while (nextSpawnX < cameraX + width + 180) {
    spawnNext();
  }
  nextPickupX = cameraX + Math.max(width * 0.9, 700);
  spawnPickups();

  lastHudMeters = -1;
  lastHudSpeed = -1;
  lastRunCoins = -1;
  lastBank = -1;
  lastPowersSig = "";
  lastRegionPct = -1;
  updateReadouts(true);
  updatePowers(true);
  refreshRegionHud();
  initializeStreaks();
  seedWeather();
}

function startRun(): void {
  stats = runStats(upgradeLevels);
  readyOverlay.hidden = true;
  overOverlay.hidden = true;
  pausedOverlay.hidden = true;
  resetRun();
  state = "playing";
  syncBodyState();
  crashed = false;
  hud.hidden = false;
  hint.hidden = false;
  hintTimer = 7;
  pauseBtn.hidden = false;
  updatePauseButton();
  lastThrustSound = false;
  sound.start();
  announce(t("announce.ready"));
  blurActive();
  if (shotMode) applyShotMode();
}

function applyShotMode(): void {
  distance = shotMeters;
  cameraX = shotMeters * PX_PER_M;
  speed = Math.min(TUNING.maxSpeed, TUNING.baseSpeed + shotMeters * 0.33);
  waitingForInput = false;
  effects.shields = TUNING.shieldMax;
  obstacles.length = 0;
  coins.length = 0;
  pickups.length = 0;
  spawnCount = 24;
  prevCenter = (ceiling + floor) / 2;
  nextSpawnX = cameraX + width * 0.4;
  while (nextSpawnX < cameraX + width + 420) {
    spawnNext();
  }
  nextPickupX = cameraX + 180;
  spawnPickups();
  region = regionAt(distance);
  lastRegionEntered = region.region;
  applyBiomeSkin();
  refreshRegionHud();
  seedWeather();
  player.y = (ceiling + floor) / 2;
  const biome = BIOMES[region.biomeIndex] ?? BIOMES[0]!;
  banner = { title: t(biome.nameKey), sub: regionLabel(region.region), life: 5, maxLife: 5 };
  updateReadouts(true);
}

function toReady(): void {
  if (state === "playing" || state === "paused") recordRun(Math.floor(distance));
  writeNumber(STORE.coins, wallet);
  saveLevels();
  state = "ready";
  readyOverlay.hidden = false;
  overOverlay.hidden = true;
  pausedOverlay.hidden = true;
  pauseBtn.hidden = true;
  hud.hidden = true;
  hint.hidden = true;
  stats = runStats(upgradeLevels);
  resetRun();
  state = "ready";
  syncBodyState();
  bestReadyEl.textContent = best > 0 ? `${best} m` : t("ready.none");
  updateShop();
  updateReadouts(true);
  announce(t("announce.ready"));
  blurActive();
}

function togglePause(): void {
  if (state === "playing") {
    state = "paused";
    syncBodyState();
    keyHeld = false;
    pointerIds.clear();
    hideHint();
    lastThrustSound = false;
    sound.stop();
    pausedOverlay.hidden = false;
    pauseZoneEl.textContent = t((BIOMES[region.biomeIndex] ?? BIOMES[0]!).nameKey);
    updatePauseButton();
    announce(t("announce.pause"));
    resumeBtn.focus({ preventScroll: true });
  } else if (state === "paused") {
    state = "playing";
    syncBodyState();
    pausedOverlay.hidden = true;
    lastThrustSound = false;
    sound.start();
    updatePauseButton();
    announce(t("announce.resume"));
    blurActive();
  }
}

function updatePauseButton(): void {
  const paused = state === "paused";
  pauseBtn.textContent = t(paused ? "hud.resume" : "hud.pause");
  pauseBtn.setAttribute("aria-label", t(paused ? "hud.resumeAria" : "hud.pauseAria"));
}

function syncBodyState(): void {
  document.body.dataset.state = state;
}

function blurActive(): void {
  const active = document.activeElement;
  if (active instanceof HTMLElement) {
    active.blur();
  }
}

function hideHint(): void {
  hintTimer = 0;
  hint.hidden = true;
}

function applyBiomeSkin(): void {
  const biome = BIOMES[region.biomeIndex] ?? BIOMES[0]!;
  document.body.dataset.biome = biome.id;
  const theme = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (theme) theme.content = biome.skyMid;
}

function regionLabel(n: number): string {
  return t("region.label", { n: String(n + 1).padStart(2, "0") });
}

function refreshRegionHud(): void {
  const biome = BIOMES[region.biomeIndex] ?? BIOMES[0]!;
  regionNameEl.textContent = t(biome.nameKey);
  regionLabelEl.textContent = regionLabel(region.region);
  lastRegionPct = -1;
}

function enterRegion(next: RegionState): void {
  region = next;
  if (next.region === lastRegionEntered) return;
  lastRegionEntered = next.region;
  const biome = BIOMES[next.biomeIndex] ?? BIOMES[0]!;
  banner = { title: t(biome.nameKey), sub: regionLabel(next.region), life: 3.6, maxLife: 3.6 };
  applyBiomeSkin();
  seedWeather();
  sound.region();
  announce(t("announce.region", { name: t(biome.nameKey), n: next.region + 1 }));
  refreshRegionHud();
}

function launchIfWaiting(): void {
  if (!waitingForInput) return;
  waitingForInput = false;
  speed = TUNING.baseSpeed;
  player.vy = Math.min(player.vy, -200);
  hideHint();
}

function recordRun(finalMeters: number): boolean {
  const isRecord = finalMeters > best;
  if (isRecord) {
    best = finalMeters;
    writeNumber(STORE.best, best);
  }
  lastBestIsRecord = isRecord;
  bestReadyEl.textContent = best > 0 ? `${best} m` : t("ready.none");
  return isRecord;
}

function absorbHit(): boolean {
  const now = performance.now();
  if (effects.shields <= 0 || now < invulnUntil) return false;
  effects.shields -= 1;
  invulnUntil = now + TUNING.invulnMs;
  shake = reduceMotion ? 0 : 0.7;
  spawnShieldBurst();
  sound.shieldBreak();
  addFloat(t("power.shield.short"), player.x - 16, player.y - 44);
  announce(t("announce.shieldBreak"));
  updatePowers(true);
  return true;
}

function crash(causeKey: MessageKey): void {
  if (state !== "playing") return;

  state = "over";
  syncBodyState();
  crashed = true;
  waitingForInput = false;
  overAt = performance.now();
  shake = reduceMotion ? 0 : 1;
  hideHint();
  spawnCrashBurst();
  lastThrustSound = false;
  sound.stop();
  sound.crash();
  pauseBtn.hidden = true;
  writeNumber(STORE.coins, wallet);

  const finalMeters = Math.floor(distance);
  const isRecord = recordRun(finalMeters);
  lastCauseKey = causeKey;

  causeEl.textContent = t(causeKey);
  finalDistEl.textContent = String(finalMeters).padStart(3, "0");
  distanceEl.textContent = String(finalMeters).padStart(4, "0");
  lastHudMeters = finalMeters;
  runCoinsEndEl.textContent = String(runCoins);
  bankEndEl.textContent = String(wallet);
  bestNoteEl.textContent = t(isRecord ? "over.record" : "over.best", { m: best });
  newBestEl.hidden = !isRecord;
  announce(
    t(isRecord ? "announce.overRecord" : "announce.over", {
      m: finalMeters,
      cause: t(causeKey),
    }),
  );

  window.setTimeout(() => {
    if (state !== "over") return;
    overOverlay.hidden = false;
  }, 480);
}

function autopilotThrust(): boolean {
  let target = (ceiling + floor) / 2;
  const worldX = cameraX + player.x;
  for (const obstacle of obstacles) {
    if (obstacle.x + obstacle.w < worldX - 8) continue;
    if (obstacle.kind === "floater") {
      const above = obstacle.y - obstacle.h / 2;
      const below = obstacle.y + obstacle.h / 2;
      target = above - ceiling > floor - below ? (ceiling + above) / 2 : (below + floor) / 2;
    } else {
      target = (obstacle.gapTop + obstacle.gapBottom) / 2;
    }
    break;
  }
  return player.y + player.vy * 0.16 > target + 4;
}

function updatePlaying(dt: number): void {
  const thrusting = shotMode ? autopilotThrust() : isPressing();

  if (thrusting !== lastThrustSound) {
    lastThrustSound = thrusting;
    sound.setThrust(thrusting);
  }

  if (waitingForInput) {
    if (!thrusting) {
      player.vy = 0;
      return;
    }
    waitingForInput = false;
    speed = TUNING.baseSpeed;
  }

  tickEffects(effects, dt);
  const timeScale = effects.slow > 0 ? TUNING.slowScale : 1;
  const wdt = dt * timeScale;
  worldClock += wdt;

  if (thrusting) {
    player.vy -= stats.thrust * wdt;
    if (hintTimer > 0) hideHint();
  } else {
    player.vy += stats.gravity * wdt;
  }
  player.vy = clamp(player.vy, TUNING.maxRise, TUNING.maxFall);
  player.y += player.vy * wdt;

  const cruise = Math.min(TUNING.maxSpeed, TUNING.baseSpeed + distance * 0.33);
  speed = cruise * (effects.turbo > 0 ? TUNING.turboSpeed : 1);
  cameraX += speed * wdt;
  distance = cameraX / PX_PER_M;

  const nextRegion = regionAt(distance);
  if (nextRegion.region !== lastRegionEntered) enterRegion(nextRegion);
  else region = nextRegion;

  while (nextSpawnX < cameraX + width + 180) {
    spawnNext();
  }
  spawnPickups();
  updateObstacleMotion();

  const now = performance.now();
  if (player.y - PLAYER_R <= ceiling) {
    if (absorbHit()) {
      player.y = ceiling + PLAYER_R + 2;
      player.vy = 190;
    } else if (now < invulnUntil) {
      player.y = ceiling + PLAYER_R + 2;
      player.vy = 190;
    } else {
      crash("over.cause.ceiling");
      return;
    }
  }
  if (player.y + PLAYER_R >= floor) {
    if (absorbHit()) {
      player.y = floor - PLAYER_R - 1;
      player.vy = -230;
    } else if (now < invulnUntil) {
      player.y = floor - PLAYER_R - 1;
      player.vy = -230;
    } else {
      crash("over.cause.ground");
      return;
    }
  }

  const worldX = cameraX + player.x;
  if (now >= invulnUntil) {
    for (const obstacle of obstacles) {
      if (obstacle.x + obstacle.w < worldX - PLAYER_R || obstacle.x > worldX + PLAYER_R) continue;
      if (collides(obstacle, worldX, player.y)) {
        if (!absorbHit()) {
          crash("over.cause.beam");
          return;
        }
        break;
      }
    }
  }

  collectCoins(wdt);
  collectPickups();

  for (const obstacle of obstacles) {
    if (obstacle.passed) continue;
    if (obstacle.x + obstacle.w < worldX - PLAYER_R) {
      obstacle.passed = true;
      const clearance = gapClearance(obstacle, player.y);
      if (clearance !== null && clearance >= 0 && clearance < 10) {
        spawnNearMiss();
      }
    }
  }

  for (let i = obstacles.length - 1; i >= 0; i--) {
    const obstacle = obstacles[i];
    if (obstacle && obstacle.x + obstacle.w < cameraX - 140) obstacles.splice(i, 1);
  }
  for (let i = coins.length - 1; i >= 0; i--) {
    const coin = coins[i];
    if (coin && coin.x < cameraX - 100) coins.splice(i, 1);
  }
  for (let i = pickups.length - 1; i >= 0; i--) {
    const pickup = pickups[i];
    if (pickup && pickup.x < cameraX - 100) pickups.splice(i, 1);
  }

  while (distance >= nextMilestone) {
    addFloat(`${nextMilestone} m`, player.x + 30, player.y - 70);
    sound.milestone();
    nextMilestone += 100;
  }

  if (thrusting) emitThrust(wdt);
  if (hintTimer > 0) {
    hintTimer -= dt;
    if (hintTimer <= 0) hint.hidden = true;
  }

  updateParticles(wdt);
  updateStreaks(wdt);
  updateFloats(dt);
  updatePowers();
  updateReadouts();
}

function updateObstacleMotion(): void {
  for (const obstacle of obstacles) {
    if (obstacle.sway <= 0) continue;
    const offset = Math.sin(worldClock * obstacle.swaySpeed + obstacle.swayPhase) * obstacle.sway;
    if (obstacle.kind === "floater") {
      obstacle.y = clamp(obstacle.baseY + offset, ceiling + obstacle.h / 2 + 84, floor - obstacle.h / 2 - 84);
    } else if (obstacle.kind === "top") {
      obstacle.gapTop = clamp(obstacle.baseGapTop + offset, ceiling + 58, floor - 62);
    } else if (obstacle.kind === "bottom") {
      obstacle.gapBottom = clamp(obstacle.baseGapBottom + offset, ceiling + 62, floor - 58);
    } else {
      const top = clamp(obstacle.baseGapTop + offset, ceiling + 22, floor - obstacle.gapSize - 22);
      obstacle.gapTop = top;
      obstacle.gapBottom = top + obstacle.gapSize;
    }
  }
}

function collides(obstacle: Obstacle, worldX: number, y: number): boolean {
  if (obstacle.kind === "floater") {
    return circleHitsRect(worldX, y, PLAYER_R, obstacle.x, obstacle.y - obstacle.h / 2, obstacle.w, obstacle.h);
  }
  if (obstacle.kind !== "bottom") {
    if (circleHitsRect(worldX, y, PLAYER_R, obstacle.x, ceiling, obstacle.w, obstacle.gapTop - ceiling)) {
      return true;
    }
  }
  if (obstacle.kind !== "top") {
    if (circleHitsRect(worldX, y, PLAYER_R, obstacle.x, obstacle.gapBottom, obstacle.w, floor - obstacle.gapBottom)) {
      return true;
    }
  }
  return false;
}

function circleHitsRect(
  cx: number,
  cy: number,
  radius: number,
  rectX: number,
  rectY: number,
  rectW: number,
  rectH: number,
): boolean {
  if (rectW <= 0 || rectH <= 0) return false;
  const nearestX = clamp(cx, rectX, rectX + rectW);
  const nearestY = clamp(cy, rectY, rectY + rectH);
  const dx = cx - nearestX;
  const dy = cy - nearestY;
  return dx * dx + dy * dy < radius * radius;
}

function gapClearance(obstacle: Obstacle, y: number): number | null {
  if (obstacle.kind === "floater") {
    const top = obstacle.y - obstacle.h / 2;
    const bottom = obstacle.y + obstacle.h / 2;
    return Math.min(y - PLAYER_R - top, bottom - (y + PLAYER_R));
  }
  let clearance: number | null = null;
  if (obstacle.kind !== "bottom") {
    clearance = y - PLAYER_R - obstacle.gapTop;
  }
  if (obstacle.kind !== "top") {
    const below = obstacle.gapBottom - (y + PLAYER_R);
    clearance = clearance === null ? below : Math.min(clearance, below);
  }
  return clearance;
}

function collectCoins(wdt: number): void {
  const pickupRadius = stats.pickupRadius;
  const magnetOn = effects.magnet > 0;
  const playerWorldX = cameraX + player.x;
  for (let i = coins.length - 1; i >= 0; i--) {
    const coin = coins[i];
    if (!coin) continue;
    const dx = playerWorldX - coin.x;
    const dy = player.y - coin.y;
    const dist = Math.hypot(dx, dy);
    if (magnetOn && dist < stats.magnetRadius && dist > pickupRadius) {
      const step = Math.min(1, (TUNING.magnetPull * wdt) / Math.max(1, dist));
      coin.x += dx * step;
      coin.y += dy * step;
    }
    if (dist < pickupRadius + TUNING.coinR) {
      const gain = coinValue(coin.value, upgradeLevels.fortune, effects.turbo > 0);
      runCoins += gain;
      wallet += gain;
      addFloat(`+${gain}`, coin.x - cameraX - 6, coin.y - 16);
      sound.coin();
      coins.splice(i, 1);
    }
  }
}

function collectPickups(): void {
  const playerWorldX = cameraX + player.x;
  for (let i = pickups.length - 1; i >= 0; i--) {
    const pickup = pickups[i];
    if (!pickup) continue;
    const dx = playerWorldX - pickup.x;
    const dy = player.y - pickup.y;
    if (dx * dx + dy * dy > (TUNING.pickupR + PLAYER_R) * (TUNING.pickupR + PLAYER_R)) continue;
    const gained = applyPowerUp(effects, pickup.kind, upgradeLevels.boost);
    if (gained > 0) {
      runCoins += gained;
      wallet += gained;
      addFloat(`+${gained}`, player.x + 18, player.y - 42);
    }
    const def = powerUpById(pickup.kind);
    addFloat(t(def.shortKey), player.x - 22, player.y - 58);
    sound.power(pickup.kind);
    announce(t("announce.power", { name: t(def.nameKey) }));
    pickups.splice(i, 1);
    updatePowers(true);
    updateReadouts(true);
  }
}

function emitThrust(dt: number): void {
  thrustAccumulator = Math.min(0.1, thrustAccumulator + dt);
  const step = 1 / 52;
  while (thrustAccumulator >= step) {
    thrustAccumulator -= step;
    const puffs = reduceMotion ? 1 : Math.random() < 0.55 ? 1 : 2;
    for (let i = 0; i < puffs; i++) {
      particles.push({
        x: player.x - 14 + Math.random() * 9,
        y: player.y + 14 + Math.random() * 5,
        vx: -speed * 0.34 - Math.random() * 50,
        vy: 50 + Math.random() * 120,
        life: 0.34 + Math.random() * 0.3,
        maxLife: 0.64,
        size: 2 + Math.random() * 3.2,
        kind: "smoke",
      });
    }
    if (!reduceMotion && Math.random() < 0.35) {
      particles.push({
        x: player.x - 13,
        y: player.y + 18,
        vx: -speed * 0.4 + (Math.random() * 2 - 1) * 70,
        vy: 120 + Math.random() * 170,
        life: 0.24 + Math.random() * 0.18,
        maxLife: 0.42,
        size: 1 + Math.random() * 1.4,
        kind: "spark",
      });
    }
  }
  if (particles.length > 280) {
    particles.splice(0, particles.length - 280);
  }
}

function spawnShieldBurst(): void {
  const count = reduceMotion ? 12 : 26;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    particles.push({
      x: player.x + Math.cos(angle) * (PLAYER_R + 6),
      y: player.y + Math.sin(angle) * (PLAYER_R + 6),
      vx: Math.cos(angle) * 220,
      vy: Math.sin(angle) * 220,
      life: 0.3 + Math.random() * 0.3,
      maxLife: 0.6,
      size: 1.4 + Math.random() * 1.6,
      kind: "spark",
    });
  }
}

function spawnNearMiss(): void {
  for (let i = 0; i < 5; i++) {
    particles.push({
      x: player.x - 4,
      y: player.y + (Math.random() * 2 - 1) * 16,
      vx: -speed * 0.35 - Math.random() * 60,
      vy: (Math.random() * 2 - 1) * 150,
      life: 0.18 + Math.random() * 0.16,
      maxLife: 0.34,
      size: 1 + Math.random() * 1.2,
      kind: "spark",
    });
  }
}

function spawnCrashBurst(): void {
  const count = reduceMotion ? 18 : 46;
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const force = 60 + Math.random() * 400;
    const spark = i % 2 === 0;
    particles.push({
      x: player.x + (Math.random() * 2 - 1) * 12,
      y: player.y + (Math.random() * 2 - 1) * 14,
      vx: Math.cos(angle) * force,
      vy: Math.sin(angle) * force,
      life: 0.4 + Math.random() * 0.65,
      maxLife: 1.05,
      size: spark ? 1 + Math.random() * 2 : 3 + Math.random() * 6,
      kind: spark ? "spark" : "smoke",
    });
  }
}

function updateParticles(dt: number): void {
  for (let i = particles.length - 1; i >= 0; i--) {
    const particle = particles[i];
    if (!particle) continue;
    particle.life -= dt;
    if (particle.life <= 0) {
      particles.splice(i, 1);
      continue;
    }
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    if (particle.kind === "spark") {
      particle.vy += 520 * dt;
    } else {
      particle.vx *= 0.985;
      particle.size += 8 * dt;
    }
  }
}

function updateStreaks(dt: number): void {
  for (const streak of streaks) {
    streak.x -= (speed * 1.2 + streak.v) * dt;
    if (streak.x + streak.len < 0) {
      streak.x = width + Math.random() * width * 0.4;
      streak.y = ceiling + 20 + Math.random() * Math.max(20, floor - ceiling - 40);
      streak.len = 24 + Math.random() * 72;
      streak.v = 180 + Math.random() * 340;
    }
  }
}

function addFloat(text: string, x: number, y: number): void {
  floats.push({ x, y, text, life: 1.15, maxLife: 1.15 });
}

function updateFloats(dt: number): void {
  for (let i = floats.length - 1; i >= 0; i--) {
    const item = floats[i];
    if (!item) continue;
    item.life -= dt;
    item.y -= 24 * dt;
    if (item.life <= 0) floats.splice(i, 1);
  }
}

function updateReadouts(force = false): void {
  const meters = Math.floor(distance);
  if (force || meters !== lastHudMeters) {
    distanceEl.textContent = String(meters).padStart(4, "0");
    lastHudMeters = meters;
  }
  const kilometersPerHour = Math.round(speed * 0.36);
  if (force || kilometersPerHour !== lastHudSpeed) {
    speedEl.textContent = String(kilometersPerHour).padStart(3, "0");
    lastHudSpeed = kilometersPerHour;
  }
  if (force || runCoins !== lastRunCoins) {
    runCoinsEl.textContent = String(runCoins);
    lastRunCoins = runCoins;
  }
  if (force || wallet !== lastBank) {
    bankCoinsEl.textContent = String(wallet);
    walletReadyEl.textContent = String(wallet);
    lastBank = wallet;
  }
  const pct = Math.round(clamp(region.progress, 0, 1) * 100);
  if (pct !== lastRegionPct) {
    lastRegionPct = pct;
    regionFillEl.style.width = `${pct}%`;
  }
}

function updatePowers(force = false): void {
  const parts: string[] = [];
  if (effects.shields > 0) parts.push(`${t("power.shield.short")} ×${effects.shields}`);
  for (const kind of ["magnet", "turbo", "slow"] as const) {
    const remaining = effects[kind];
    if (remaining > 0) parts.push(`${t(powerUpById(kind).shortKey)} ${Math.ceil(remaining)}s`);
  }
  const signature = parts.join("|");
  if (!force && signature === lastPowersSig) return;
  lastPowersSig = signature;
  powersEl.hidden = parts.length === 0;
  powersEl.replaceChildren(
    ...parts.map((text) => {
      const chip = document.createElement("span");
      chip.className = "powerchip";
      chip.textContent = text;
      return chip;
    }),
  );
}

function buildShop(): void {
  const fragment = document.createDocumentFragment();
  for (const def of UPGRADES) {
    const root = document.createElement("div");
    root.className = "shop-row";
    root.setAttribute("role", "group");

    const info = document.createElement("div");
    info.className = "shop-info";
    const heading = document.createElement("p");
    heading.className = "shop-name";
    const name = document.createElement("span");
    name.className = "shop-upgrade-name";
    const pips = document.createElement("span");
    pips.className = "pips";
    pips.setAttribute("aria-hidden", "true");
    const pipEls: HTMLElement[] = [];
    for (let i = 0; i < def.max; i++) {
      const pip = document.createElement("i");
      pips.append(pip);
      pipEls.push(pip);
    }
    heading.append(name, pips);

    const desc = document.createElement("p");
    desc.className = "shop-desc";
    info.append(heading, desc);

    const button = document.createElement("button");
    button.type = "button";
    button.className = "buy";
    button.addEventListener("click", () => buyUpgrade(def.id));

    root.append(info, button);
    fragment.append(root);
    shopRows.set(def.id, { root, button, pips: pipEls, name, desc });
  }
  shopListEl.replaceChildren(fragment);
}

function updateShop(): void {
  for (const def of UPGRADES) {
    const row = shopRows.get(def.id);
    if (!row) continue;
    const level = upgradeLevels[def.id];
    const cost = upgradeCost(def.id, level);
    const name = t(def.nameKey);
    row.name.textContent = name;
    row.desc.textContent = t(def.descKey);
    for (const [index, pip] of row.pips.entries()) {
      pip.classList.toggle("on", index < level);
    }
    row.root.setAttribute("aria-label", t("shop.levelAria", { name, level, max: def.max }));
    if (cost === null) {
      row.button.disabled = true;
      row.button.textContent = t("shop.max");
      row.button.setAttribute("aria-label", t("shop.maxAria", { name }));
    } else {
      row.button.disabled = wallet < cost;
      row.button.textContent = String(cost);
      row.button.setAttribute("aria-label", t("shop.buyAria", { name, level: level + 1, cost }));
    }
  }
  walletReadyEl.textContent = String(wallet);
}

function buyUpgrade(id: UpgradeId): void {
  const def = upgradeById(id);
  if (!def) return;
  const result = purchase(upgradeLevels, id, wallet);
  if (!result) {
    announce(t("shop.poor"));
    sound.denied();
    return;
  }
  upgradeLevels = result.levels;
  wallet = result.wallet;
  stats = runStats(upgradeLevels);
  saveLevels();
  writeNumber(STORE.coins, wallet);
  sound.upgrade();
  updateShop();
  updateReadouts(true);
  announce(t("shop.bought", { name: t(def.nameKey), level: upgradeLevels[id] }));
}

function drawSky(stateNow: RegionState): void {
  const from = BIOMES[stateNow.previousBiomeIndex] ?? BIOMES[0]!;
  const to = BIOMES[stateNow.biomeIndex] ?? BIOMES[0]!;
  ctx2d.fillStyle = skyGradients[stateNow.previousBiomeIndex] ?? PAPER;
  ctx2d.fillRect(0, 0, width, height);
  if (stateNow.blend > 0) {
    ctx2d.save();
    ctx2d.globalAlpha = stateNow.blend;
    ctx2d.fillStyle = skyGradients[stateNow.biomeIndex] ?? PAPER;
    ctx2d.fillRect(0, 0, width, height);
    ctx2d.restore();
  }
  drawLight(from, 1 - stateNow.blend);
  drawLight(to, stateNow.blend);
  drawStars(from, 1 - stateNow.blend);
  drawStars(to, stateNow.blend);
}

function drawLight(biome: Biome, alpha: number): void {
  if (alpha <= 0.01) return;
  const x = width * 0.79;
  const y = height * 0.2;
  const radius = Math.min(width, height) * 0.05 + 12;
  ctx2d.save();
  ctx2d.globalAlpha = alpha;
  if (biome.id === "night") {
    ctx2d.fillStyle = biome.light;
    ctx2d.beginPath();
    ctx2d.arc(x, y, radius, 0, Math.PI * 2);
    ctx2d.fill();
    ctx2d.fillStyle = biome.skyTop;
    ctx2d.beginPath();
    ctx2d.arc(x + radius * 0.5, y - radius * 0.2, radius * 0.92, 0, Math.PI * 2);
    ctx2d.fill();
  } else {
    ctx2d.fillStyle = rgba(biome.light, biome.id === "desert" ? 0.55 : 0.4);
    ctx2d.beginPath();
    ctx2d.arc(x, y, radius * (biome.id === "desert" ? 1.3 : 1), 0, Math.PI * 2);
    ctx2d.fill();
    ctx2d.strokeStyle = rgba(biome.light, 0.35);
    ctx2d.lineWidth = 1;
    ctx2d.beginPath();
    ctx2d.arc(x, y, radius * 1.9, 0, Math.PI * 2);
    ctx2d.stroke();
  }
  ctx2d.restore();
}

function drawStars(biome: Biome, alpha: number): void {
  if (alpha <= 0.01 || biome.id !== "night") return;
  ctx2d.save();
  ctx2d.fillStyle = biome.light;
  for (let i = 0; i < 78; i++) {
    const rawX = hash(i * 3.7) * width;
    const x = ((rawX - cameraX * 0.03) % width + width) % width;
    const y = hash(i * 9.1) * height * 0.58;
    const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(elapsed * 0.9 + i * 1.7));
    ctx2d.globalAlpha = alpha * twinkle * 0.85;
    ctx2d.fillRect(x, y, 1.6, 1.6);
  }
  ctx2d.restore();
}

function drawParallax(stateNow: RegionState): void {
  const from = BIOMES[stateNow.previousBiomeIndex] ?? BIOMES[0]!;
  const to = BIOMES[stateNow.biomeIndex] ?? BIOMES[0]!;
  const blend = stateNow.blend;
  drawBiomeLayer(from, 0, 1 - blend);
  drawBiomeLayer(to, 0, blend);
  drawBiomeLayer(from, 1, 1 - blend);
  drawBiomeLayer(to, 1, blend);
}

function drawBiomeLayer(biome: Biome, layer: number, alpha: number): void {
  if (alpha <= 0.005) return;
  const factor = layer === 0 ? 0.1 : 0.26;
  const offset = cameraX * factor;
  const depth = layer === 0 ? 0.1 : 0.18;
  ctx2d.save();
  ctx2d.globalAlpha = alpha * depth;
  ctx2d.fillStyle = biome.silhouette;
  ctx2d.strokeStyle = biome.silhouette;
  ctx2d.lineWidth = 2;

  if (biome.id === "gantry") {
    drawSkyline(offset, layer === 0 ? 310 : 470, layer === 0 ? 2 : 9, height * (layer === 0 ? 0.22 : 0.32));
  } else if (biome.id === "meadow") {
    drawHills(offset, layer === 0 ? 420 : 320, floor - 4, height * (layer === 0 ? 0.1 : 0.17), layer === 0 ? 1.7 : 4.2);
    if (layer === 1) drawMeadowTrees(offset);
    if (layer === 1) drawBirds();
  } else if (biome.id === "glacier") {
    drawPeaks(offset, layer === 0 ? 360 : 280, floor - 4, height * (layer === 0 ? 0.2 : 0.3), layer + 3, biome);
  } else if (biome.id === "desert") {
    drawHills(offset, layer === 0 ? 520 : 340, floor - 4, height * (layer === 0 ? 0.05 : 0.08), layer === 0 ? 5.1 : 2.4);
    drawMesas(offset, layer === 0 ? 440 : 340, floor - 4, height * (layer === 0 ? 0.14 : 0.22), layer === 0 ? 8 : 13);
    if (layer === 1) drawCacti(offset);
  } else {
    drawNightTown(offset, layer === 0 ? 300 : 240, floor - 4, height * (layer === 0 ? 0.12 : 0.2), layer, biome);
  }
  ctx2d.restore();
}

function drawSkyline(offset: number, spacing: number, seed: number, maxHeight: number): void {
  const start = Math.floor((offset - 160) / spacing);
  const end = Math.ceil((offset + width + 160) / spacing);
  const base = floor - 2;
  ctx2d.lineWidth = 2;
  for (let i = start; i <= end; i++) {
    const x = i * spacing - offset + hash(i + seed) * spacing * 0.26;
    const structureWidth = 42 + hash(i * 3.3 + seed) * 72;
    const structureHeight = maxHeight * (0.24 + hash(i * 5.1 + seed) * 0.76);
    drawStructure(x, base, structureWidth, Math.max(18, structureHeight), hash(i * 1.7 + seed));
  }
}

function drawStructure(x: number, base: number, w: number, h: number, roll: number): void {
  if (roll < 0.3) {
    ctx2d.beginPath();
    ctx2d.moveTo(x, base);
    ctx2d.quadraticCurveTo(x + w * 0.18, base - h * 0.56, x + w * 0.3, base - h);
    ctx2d.lineTo(x + w * 0.7, base - h);
    ctx2d.quadraticCurveTo(x + w * 0.82, base - h * 0.56, x + w, base);
    ctx2d.closePath();
    ctx2d.fill();
    return;
  }
  if (roll < 0.58) {
    ctx2d.fillRect(x, base - h * 0.62, w * 0.44, h * 0.62);
    ctx2d.fillRect(x + w * 0.52, base - h, w * 0.17, h);
    ctx2d.fillRect(x + w * 0.5, base - h * 0.82, w * 0.48, 2.5);
    ctx2d.fillRect(x + w * 0.2, base - h * 0.64, w * 0.8, 2);
    ctx2d.fillRect(x + w * 0.76, base - h * 1.08, 4, h * 1.08);
    return;
  }
  if (roll < 0.8) {
    ctx2d.fillRect(x, base - h, 5, h);
    ctx2d.fillRect(x, base - h, w, 4);
    ctx2d.beginPath();
    ctx2d.moveTo(x + w * 0.88, base - h);
    ctx2d.lineTo(x + w * 0.88, base - h * 0.4);
    ctx2d.stroke();
    ctx2d.fillRect(x + w * 0.84, base - h * 0.4, w * 0.08, 3);
    return;
  }
  ctx2d.fillRect(x, base - h * 0.45, w, h * 0.45);
  for (let i = 0; i < 3; i++) {
    const toothX = x + (w / 3) * i;
    ctx2d.beginPath();
    ctx2d.moveTo(toothX, base - h * 0.45);
    ctx2d.lineTo(toothX + w / 6, base - h * 0.62);
    ctx2d.lineTo(toothX + w / 3, base - h * 0.45);
    ctx2d.closePath();
    ctx2d.fill();
  }
}

function drawHills(offset: number, spacing: number, base: number, amp: number, seed: number): void {
  ctx2d.beginPath();
  ctx2d.moveTo(-60, base + 240);
  for (let x = -60; x <= width + 60; x += 14) {
    const world = (x + offset) / spacing;
    const wave = 0.55 + 0.28 * Math.sin(world * 2.2 + seed) + 0.17 * Math.sin(world * 5.1 + seed * 2.3);
    ctx2d.lineTo(x, base - amp * wave);
  }
  ctx2d.lineTo(width + 60, base + 240);
  ctx2d.closePath();
  ctx2d.fill();
}

function drawMeadowTrees(offset: number): void {
  const spacing = 210;
  const start = Math.floor((offset - 80) / spacing);
  const end = Math.ceil((offset + width + 80) / spacing);
  for (let i = start; i <= end; i++) {
    const x = i * spacing - offset + hash(i * 2.3) * 60;
    const size = 22 + hash(i * 5.7) * 22;
    const base = floor - 6;
    ctx2d.fillRect(x - 2, base - size, 4, size);
    for (let tier = 0; tier < 3; tier++) {
      const tierY = base - size - tier * size * 0.35;
      const spread = size * (0.9 - tier * 0.22);
      ctx2d.beginPath();
      ctx2d.moveTo(x - spread, tierY);
      ctx2d.lineTo(x, tierY - size * 0.7);
      ctx2d.lineTo(x + spread, tierY);
      ctx2d.closePath();
      ctx2d.fill();
    }
  }
}

function drawBirds(): void {
  ctx2d.save();
  ctx2d.globalAlpha *= 0.5;
  ctx2d.strokeStyle = ctx2d.fillStyle;
  ctx2d.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    const span = width + 120;
    const x = (((i * 137 + elapsed * 18 - cameraX * 0.04) % span) + span) % span - 60;
    const y = height * 0.24 + Math.sin(elapsed * 0.8 + i * 2.1) * 12;
    ctx2d.beginPath();
    ctx2d.moveTo(x - 7, y);
    ctx2d.quadraticCurveTo(x - 3, y - 4, x, y);
    ctx2d.quadraticCurveTo(x + 3, y - 4, x + 7, y);
    ctx2d.stroke();
  }
  ctx2d.restore();
}

function drawPeaks(offset: number, spacing: number, base: number, amp: number, seed: number, biome: Biome): void {
  const start = Math.floor((offset - 200) / spacing);
  const end = Math.ceil((offset + width + 200) / spacing);
  for (let i = start; i <= end; i++) {
    const x = i * spacing - offset;
    const peak = amp * (0.55 + hash(i + seed) * 0.45);
    ctx2d.beginPath();
    ctx2d.moveTo(x, base);
    ctx2d.lineTo(x + spacing * 0.52, base - peak);
    ctx2d.lineTo(x + spacing, base);
    ctx2d.closePath();
    ctx2d.fill();
    ctx2d.save();
    ctx2d.fillStyle = biome.light;
    ctx2d.globalAlpha = ctx2d.globalAlpha * 0.75;
    ctx2d.beginPath();
    ctx2d.moveTo(x + spacing * 0.34, base - peak * 0.68);
    ctx2d.lineTo(x + spacing * 0.52, base - peak);
    ctx2d.lineTo(x + spacing * 0.7, base - peak * 0.68);
    ctx2d.closePath();
    ctx2d.fill();
    ctx2d.restore();
  }
}

function drawMesas(offset: number, spacing: number, base: number, amp: number, seed: number): void {
  const start = Math.floor((offset - 200) / spacing);
  const end = Math.ceil((offset + width + 200) / spacing);
  for (let i = start; i <= end; i++) {
    const x = i * spacing - offset + hash(i + seed) * 50;
    const w = spacing * (0.5 + hash(i * 3.1 + seed) * 0.26);
    const h = amp * (0.45 + hash(i * 6.3 + seed) * 0.55);
    const top = base - h;
    ctx2d.beginPath();
    ctx2d.moveTo(x, base);
    ctx2d.lineTo(x + w * 0.14, top);
    ctx2d.lineTo(x + w * 0.86, top);
    ctx2d.lineTo(x + w, base);
    ctx2d.closePath();
    ctx2d.fill();
  }
}

function drawCacti(offset: number): void {
  const spacing = 190;
  const start = Math.floor((offset - 80) / spacing);
  const end = Math.ceil((offset + width + 80) / spacing);
  for (let i = start; i <= end; i++) {
    const x = i * spacing - offset + hash(i * 4.9) * 70;
    const size = 26 + hash(i * 7.1) * 26;
    const base = floor - 6;
    ctx2d.lineWidth = 5;
    ctx2d.beginPath();
    ctx2d.moveTo(x, base);
    ctx2d.lineTo(x, base - size);
    ctx2d.moveTo(x, base - size * 0.55);
    ctx2d.lineTo(x - 9, base - size * 0.55);
    ctx2d.lineTo(x - 9, base - size * 0.78);
    ctx2d.moveTo(x, base - size * 0.4);
    ctx2d.lineTo(x + 9, base - size * 0.4);
    ctx2d.lineTo(x + 9, base - size * 0.62);
    ctx2d.stroke();
  }
}

function drawNightTown(offset: number, spacing: number, base: number, amp: number, layer: number, biome: Biome): void {
  const start = Math.floor((offset - 200) / spacing);
  const end = Math.ceil((offset + width + 200) / spacing);
  for (let i = start; i <= end; i++) {
    const x = i * spacing - offset + hash(i * 1.9 + layer) * 40;
    const w = spacing * (0.4 + hash(i * 3.7) * 0.3);
    const h = amp * (0.3 + hash(i * 8.3 + layer) * 0.7);
    ctx2d.fillRect(x, base - h, w, h);
    if (hash(i * 2.9) > 0.4) {
      ctx2d.fillRect(x + w * 0.5 - 1.5, base - h - 22, 3, 22);
    }
    if (layer === 1) {
      ctx2d.save();
      ctx2d.fillStyle = biome.accent;
      ctx2d.globalAlpha = Math.min(1, ctx2d.globalAlpha * 2.1);
      for (let wy = base - h + 12; wy < base - 14; wy += 18) {
        for (let wx = x + 8; wx < x + w - 8; wx += 16) {
          if (hash(wx * 0.13 + wy * 0.21) > 0.55) ctx2d.fillRect(wx, wy, 3, 4);
        }
      }
      ctx2d.restore();
    }
  }
}

function drawWeather(front: boolean): void {
  const biome = BIOMES[region.biomeIndex] ?? BIOMES[0]!;
  const kind = biome.weather;
  ctx2d.save();
  for (const particle of weather) {
    if (front !== particle.depth > 0.55) continue;
    const flicker = 0.55 + 0.45 * Math.sin(elapsed * 2.4 + particle.phase);
    if (kind === "snow") {
      ctx2d.fillStyle = rgba(biome.light, 0.55 + particle.depth * 0.35);
      ctx2d.beginPath();
      ctx2d.arc(particle.x, particle.y, particle.size * 0.8, 0, Math.PI * 2);
      ctx2d.fill();
    } else if (kind === "sand") {
      ctx2d.strokeStyle = rgba(biome.silhouette, 0.16 + particle.depth * 0.12);
      ctx2d.lineWidth = 1;
      ctx2d.beginPath();
      ctx2d.moveTo(particle.x, particle.y);
      ctx2d.lineTo(particle.x + 10 + particle.size * 4, particle.y + 1);
      ctx2d.stroke();
    } else if (kind === "pollen") {
      ctx2d.fillStyle = rgba(biome.light, (0.3 + particle.depth * 0.4) * flicker);
      ctx2d.beginPath();
      ctx2d.arc(particle.x, particle.y, particle.size * 0.7, 0, Math.PI * 2);
      ctx2d.fill();
    } else if (kind === "embers") {
      ctx2d.fillStyle = rgba(biome.accent, (0.25 + particle.depth * 0.45) * flicker);
      ctx2d.fillRect(particle.x, particle.y, particle.size, particle.size);
    } else {
      ctx2d.fillStyle = rgba(biome.silhouette, 0.1 + particle.depth * 0.14);
      ctx2d.beginPath();
      ctx2d.arc(particle.x, particle.y, particle.size * 0.6, 0, Math.PI * 2);
      ctx2d.fill();
    }
  }
  ctx2d.restore();
}

function drawWorld(stateNow: RegionState): void {
  const from = BIOMES[stateNow.previousBiomeIndex] ?? BIOMES[0]!;
  const to = BIOMES[stateNow.biomeIndex] ?? BIOMES[0]!;
  const blend = stateNow.blend;
  const biome = blend >= 0.5 ? to : from;
  const ink = mixColor(from.silhouette, to.silhouette, blend);
  const ground = mixColor(from.ground, to.ground, blend);
  const deep = mixColor(from.groundDeep, to.groundDeep, blend);
  drawCeiling(biome, ink);
  drawGround(biome, ground, deep, ink);
  drawDistancePosts(biome);
}

function drawCeiling(biome: Biome, ink: string): void {
  ctx2d.save();
  ctx2d.fillStyle = ink;
  const bandTop = ceiling - 9;
  if (biome.id === "gantry") {
    ctx2d.strokeStyle = rgba(ink, 0.4);
    ctx2d.lineWidth = 1;
    const truss = cameraX % 48;
    ctx2d.beginPath();
    for (let x = -truss; x < width + 48; x += 48) {
      ctx2d.moveTo(x, ceiling - 14);
      ctx2d.lineTo(x, ceiling - 9);
      ctx2d.moveTo(x, ceiling - 14);
      ctx2d.lineTo(x + 24, ceiling - 9);
    }
    ctx2d.stroke();
    ctx2d.fillRect(0, bandTop, width, 10);
    ctx2d.fillStyle = rgba(PAPER, 0.3);
    const bolts = cameraX % 36;
    for (let x = -bolts; x < width + 36; x += 36) {
      ctx2d.beginPath();
      ctx2d.arc(x, ceiling - 4, 1.2, 0, Math.PI * 2);
      ctx2d.fill();
    }
  } else if (biome.id === "meadow") {
    ctx2d.fillRect(0, 0, width, bandTop + 3);
    const leafOffset = cameraX % 34;
    ctx2d.beginPath();
    for (let x = -leafOffset; x < width + 34; x += 34) {
      ctx2d.moveTo(x, bandTop + 2);
      ctx2d.quadraticCurveTo(x + 17, ceiling + 7, x + 34, bandTop + 2);
    }
    ctx2d.fill();
  } else if (biome.id === "glacier") {
    ctx2d.fillRect(0, 0, width, bandTop + 2);
    const iceOffset = cameraX % 26;
    for (let x = -iceOffset; x < width + 26; x += 26) {
      const length = 8 + hash(x * 0.11 + 3) * 10;
      ctx2d.beginPath();
      ctx2d.moveTo(x, ceiling);
      ctx2d.lineTo(x + 6, ceiling);
      ctx2d.lineTo(x + 3, ceiling - length);
      ctx2d.closePath();
      ctx2d.fill();
    }
  } else if (biome.id === "desert") {
    ctx2d.fillRect(0, 0, width, bandTop + 2);
    ctx2d.fillStyle = rgba(biome.slabDeep, 0.55);
    const rockOffset = cameraX % 40;
    ctx2d.beginPath();
    for (let x = -rockOffset; x < width + 40; x += 40) {
      ctx2d.moveTo(x, bandTop + 1);
      ctx2d.lineTo(x + 12, ceiling - 14);
      ctx2d.lineTo(x + 26, bandTop + 1);
    }
    ctx2d.strokeStyle = rgba(biome.slabDeep, 0.55);
    ctx2d.lineWidth = 2;
    ctx2d.stroke();
  } else {
    ctx2d.fillRect(0, 0, width, bandTop + 4);
    ctx2d.strokeStyle = rgba(biome.accent, 0.5);
    ctx2d.lineWidth = 1;
    const cable = cameraX % 58;
    ctx2d.beginPath();
    for (let x = -cable; x < width + 58; x += 58) {
      ctx2d.moveTo(x, 12);
      ctx2d.quadraticCurveTo(x + 14, ceiling - 6, x + 29, 12);
    }
    ctx2d.stroke();
    ctx2d.fillStyle = rgba(biome.accent, 0.8);
    ctx2d.fillRect(0, ceiling - 2, width, 2);
  }
  ctx2d.restore();
}

function drawGround(biome: Biome, ground: string, deep: string, ink: string): void {
  ctx2d.save();
  ctx2d.fillStyle = ground;
  ctx2d.fillRect(0, floor, width, 18);
  ctx2d.fillStyle = deep;
  ctx2d.fillRect(0, floor + 18, width, Math.max(0, height - floor - 18));
  ctx2d.fillStyle = ink;
  ctx2d.fillRect(0, floor, width, 7);

  if (biome.id === "gantry") {
    ctx2d.fillStyle = SIGNAL;
    ctx2d.fillRect(0, floor + 8, width, 2);
    ctx2d.strokeStyle = rgba(ink, 0.16);
    ctx2d.lineWidth = 1;
    const hatch = cameraX % 24;
    ctx2d.beginPath();
    for (let x = -hatch; x < width + 30; x += 24) {
      ctx2d.moveTo(x, floor + 12);
      ctx2d.lineTo(x - 14, height);
    }
    ctx2d.stroke();
    ctx2d.fillStyle = rgba(PAPER, 0.3);
    const bolts = cameraX % 44;
    for (let x = -bolts; x < width + 44; x += 44) {
      ctx2d.beginPath();
      ctx2d.arc(x, floor + 4.5, 1.1, 0, Math.PI * 2);
      ctx2d.fill();
    }
  } else if (biome.id === "meadow") {
    ctx2d.fillStyle = rgba(PAPER, 0.25);
    ctx2d.strokeStyle = rgba(biome.light, 0.7);
    ctx2d.lineWidth = 1;
    const grass = cameraX % 18;
    ctx2d.beginPath();
    for (let x = -grass; x < width + 18; x += 18) {
      const h = 4 + hash(x * 0.07) * 6;
      ctx2d.moveTo(x, floor + 1);
      ctx2d.lineTo(x + 2, floor + 1 + h);
      ctx2d.moveTo(x + 5, floor + 1);
      ctx2d.lineTo(x + 6, floor + 1 + h * 0.7);
    }
    ctx2d.stroke();
  } else if (biome.id === "glacier") {
    ctx2d.strokeStyle = rgba(biome.light, 0.75);
    ctx2d.lineWidth = 1;
    const crack = cameraX % 46;
    ctx2d.beginPath();
    for (let x = -crack; x < width + 46; x += 46) {
      ctx2d.moveTo(x, floor + 2);
      ctx2d.lineTo(x + 8, floor + 12);
      ctx2d.lineTo(x + 4, floor + 20);
    }
    ctx2d.stroke();
  } else if (biome.id === "desert") {
    ctx2d.strokeStyle = rgba(biome.slabDeep, 0.5);
    ctx2d.lineWidth = 1;
    const ripple = cameraX % 30;
    ctx2d.beginPath();
    for (let x = -ripple; x < width + 30; x += 30) {
      ctx2d.moveTo(x, floor + 15);
      ctx2d.quadraticCurveTo(x + 8, floor + 11, x + 16, floor + 15);
    }
    ctx2d.stroke();
  } else {
    ctx2d.fillStyle = rgba(biome.accent, 0.7);
    ctx2d.fillRect(0, floor + 8, width, 2);
    ctx2d.fillStyle = rgba(biome.accent, 0.35);
    const lights = cameraX % 64;
    for (let x = -lights; x < width + 64; x += 64) {
      ctx2d.fillRect(x, floor + 14, 5, 2);
    }
  }
  ctx2d.restore();
}

function drawDistancePosts(biome: Biome): void {
  const step = 100 * PX_PER_M;
  const first = Math.floor(cameraX / step) - 1;
  const last = Math.ceil((cameraX + width) / step);
  ctx2d.save();
  ctx2d.strokeStyle = rgba(biome.hud, 0.22);
  ctx2d.fillStyle = rgba(biome.hud, 0.55);
  ctx2d.lineWidth = 1;
  ctx2d.font = `10px ${MONO_FONT}`;
  ctx2d.textAlign = "left";
  ctx2d.textBaseline = "alphabetic";
  for (let index = first; index <= last; index++) {
    if (index < 1) continue;
    const x = index * step - cameraX;
    ctx2d.beginPath();
    ctx2d.moveTo(x, floor - 26);
    ctx2d.lineTo(x, floor - 96);
    ctx2d.stroke();
    ctx2d.beginPath();
    ctx2d.moveTo(x, floor - 96);
    ctx2d.lineTo(x + 7, floor - 96);
    ctx2d.stroke();
    ctx2d.fillText(String(index * 100), x + 10, floor - 90);
  }
  ctx2d.restore();
}

function drawStreaks(): void {
  if (speed < 330) return;
  const biome = BIOMES[region.biomeIndex] ?? BIOMES[0]!;
  ctx2d.save();
  ctx2d.strokeStyle = rgba(biome.hud, 0.07);
  ctx2d.lineWidth = 1;
  ctx2d.beginPath();
  for (const streak of streaks) {
    ctx2d.moveTo(streak.x, streak.y);
    ctx2d.lineTo(streak.x + streak.len, streak.y);
  }
  ctx2d.stroke();
  ctx2d.restore();
}

function drawBeam(
  x: number,
  y: number,
  w: number,
  h: number,
  gapEdge: "top" | "bottom",
  seed: number,
): void {
  if (h < 4) return;
  ctx2d.save();
  ctx2d.fillStyle = INK;
  ctx2d.fillRect(x, y, w, h);

  ctx2d.strokeStyle = rgba(PAPER, 0.16);
  ctx2d.lineWidth = 1;
  ctx2d.beginPath();
  for (let yy = y + 13; yy < y + h - 8; yy += 28) {
    const y2 = Math.min(yy + 20, y + h - 6);
    ctx2d.moveTo(x + 4, yy);
    ctx2d.lineTo(x + w - 4, y2);
    ctx2d.moveTo(x + w - 4, yy);
    ctx2d.lineTo(x + 4, y2);
  }
  ctx2d.stroke();

  ctx2d.fillStyle = rgba(PAPER, 0.3);
  for (let yy = y + 11; yy < y + h - 6; yy += 34) {
    ctx2d.beginPath();
    ctx2d.arc(x + 5, yy, 1.2, 0, Math.PI * 2);
    ctx2d.fill();
    ctx2d.beginPath();
    ctx2d.arc(x + w - 5, yy, 1.2, 0, Math.PI * 2);
    ctx2d.fill();
  }

  const strip = 8;
  const stripY = gapEdge === "bottom" ? y + h - strip : y;
  ctx2d.save();
  ctx2d.beginPath();
  ctx2d.rect(x, stripY, w, strip);
  ctx2d.clip();
  ctx2d.fillStyle = SIGNAL_HOT;
  ctx2d.fillRect(x, stripY, w, strip);
  ctx2d.strokeStyle = INK;
  ctx2d.lineWidth = 4;
  for (let xx = x - strip; xx < x + w + strip; xx += 12) {
    ctx2d.beginPath();
    ctx2d.moveTo(xx, stripY + strip);
    ctx2d.lineTo(xx + strip, stripY);
    ctx2d.stroke();
  }
  ctx2d.restore();

  ctx2d.strokeStyle = rgba(PAPER, 0.55);
  ctx2d.lineWidth = 1;
  const edgeY = gapEdge === "bottom" ? y + h - 0.5 : y + 0.5;
  ctx2d.beginPath();
  ctx2d.moveTo(x, edgeY);
  ctx2d.lineTo(x + w, edgeY);
  ctx2d.stroke();

  if (h > 86) {
    const code = `${String.fromCharCode(65 + (Math.floor(seed) % 6))}-${String(
      10 + (Math.floor(seed * 7) % 90),
    )}`;
    ctx2d.fillStyle = rgba(PAPER, 0.55);
    ctx2d.font = `8px ${MONO_FONT}`;
    ctx2d.fillText(code, x + 8, y + 17);
  }
  ctx2d.restore();
}

function drawSlab(
  biome: Biome,
  x: number,
  y: number,
  w: number,
  h: number,
  edge: "top" | "bottom",
  seed: number,
): void {
  if (h < 4) return;
  if (biome.id === "gantry") {
    drawBeam(x, y, w, h, edge, seed);
    return;
  }
  ctx2d.save();
  const faceY = edge === "bottom" ? y + h : y;
  if (biome.id === "meadow") {
    ctx2d.fillStyle = biome.slab;
    ctx2d.fillRect(x, y, w, h);
    ctx2d.fillStyle = rgba(biome.slabDeep, 0.55);
    for (let yy = y + 18; yy < y + h; yy += 26) ctx2d.fillRect(x + 3, yy, w - 6, 2);
    ctx2d.strokeStyle = rgba(biome.slabDeep, 0.7);
    ctx2d.lineWidth = 1;
    ctx2d.beginPath();
    for (let bx = x + 9; bx < x + w - 5; bx += 11) {
      ctx2d.moveTo(bx, y + 4);
      ctx2d.quadraticCurveTo(bx + 2, y + h / 2, bx, y + h - 4);
    }
    ctx2d.stroke();
    ctx2d.fillStyle = rgba(biome.light, 0.16);
    for (let yy = y + 14; yy < y + h - 4; yy += 22) {
      ctx2d.beginPath();
      ctx2d.ellipse(x + 4, yy, 3, 5, 0, 0, Math.PI * 2);
      ctx2d.ellipse(x + w - 4, yy + 6, 3, 5, 0, 0, Math.PI * 2);
      ctx2d.fill();
    }
    ctx2d.strokeStyle = biome.light;
    ctx2d.lineWidth = 2;
    ctx2d.beginPath();
    ctx2d.moveTo(x, faceY);
    ctx2d.lineTo(x + w, faceY);
    ctx2d.stroke();
    ctx2d.fillStyle = biome.light;
    const dir = edge === "bottom" ? -1 : 1;
    for (let bx = x + 6; bx < x + w - 4; bx += 9) {
      ctx2d.beginPath();
      ctx2d.moveTo(bx, faceY);
      ctx2d.lineTo(bx + 3, faceY + dir * 7);
      ctx2d.lineTo(bx + 6, faceY);
      ctx2d.closePath();
      ctx2d.fill();
    }
  } else if (biome.id === "glacier") {
    ctx2d.fillStyle = biome.slab;
    ctx2d.fillRect(x, y, w, h);
    ctx2d.strokeStyle = rgba(INK, 0.5);
    ctx2d.lineWidth = 1.5;
    ctx2d.strokeRect(x + 0.75, y + 0.75, w - 1.5, h - 1.5);
    ctx2d.fillStyle = rgba(biome.slabDeep, 0.4);
    ctx2d.fillRect(x, edge === "bottom" ? faceY - 7 : faceY, w, 7);
    ctx2d.strokeStyle = rgba(biome.slabDeep, 0.7);
    ctx2d.lineWidth = 1;
    for (let yy = y + 14; yy < y + h; yy += 22) {
      ctx2d.beginPath();
      ctx2d.moveTo(x + 2, yy);
      ctx2d.lineTo(x + w * 0.4, yy + 8);
      ctx2d.lineTo(x + w - 2, yy + 2);
      ctx2d.stroke();
    }
    ctx2d.strokeStyle = PAPER_HI;
    ctx2d.lineWidth = 2;
    ctx2d.beginPath();
    ctx2d.moveTo(x, faceY);
    ctx2d.lineTo(x + w, faceY);
    ctx2d.stroke();
    ctx2d.fillStyle = rgba(biome.slabDeep, 0.6);
    const dir = edge === "bottom" ? -1 : 1;
    for (let bx = x + 2; bx < x + w - 2; bx += 11) {
      ctx2d.beginPath();
      ctx2d.moveTo(bx, faceY);
      ctx2d.lineTo(bx + 5, faceY + dir * (4 + hash(bx + seed) * 8));
      ctx2d.lineTo(bx + 10, faceY);
      ctx2d.closePath();
      ctx2d.fill();
    }
  } else if (biome.id === "desert") {
    ctx2d.fillStyle = biome.slab;
    ctx2d.fillRect(x, y, w, h);
    ctx2d.fillStyle = rgba(biome.slabDeep, 0.5);
    for (let yy = y + 10; yy < y + h; yy += 16) ctx2d.fillRect(x + 2, yy, w - 4, 3);
    ctx2d.strokeStyle = rgba(PAPER, 0.3);
    ctx2d.lineWidth = 1;
    ctx2d.beginPath();
    ctx2d.moveTo(x, faceY);
    ctx2d.lineTo(x + w, faceY);
    ctx2d.stroke();
  } else {
    ctx2d.fillStyle = biome.slab;
    ctx2d.fillRect(x, y, w, h);
    ctx2d.fillStyle = rgba(biome.accent, 0.75);
    ctx2d.fillRect(x, edge === "bottom" ? faceY - 3 : faceY, w, 3);
    ctx2d.fillStyle = rgba(biome.accent, 0.35);
    for (let wy = y + 14; wy < y + h - 10; wy += 20) {
      for (let wx = x + 8; wx < x + w - 8; wx += 16) {
        if (hash(wx * 0.19 + wy * 0.31 + seed) > 0.5) ctx2d.fillRect(wx, wy, 3, 4);
      }
    }
  }
  ctx2d.restore();
}

function drawFloater(obstacle: Obstacle, x: number, biome: Biome): void {
  const y = obstacle.y - obstacle.h / 2;
  const w = obstacle.w;
  const h = obstacle.h;
  ctx2d.save();
  if (biome.id === "gantry") {
    ctx2d.strokeStyle = rgba(INK, 0.5);
    ctx2d.lineWidth = 1.5;
    ctx2d.beginPath();
    ctx2d.moveTo(x + w * 0.25, y);
    ctx2d.lineTo(x + w * 0.25, y - 42);
    ctx2d.moveTo(x + w * 0.75, y);
    ctx2d.lineTo(x + w * 0.75, y - 42);
    ctx2d.stroke();
    ctx2d.fillStyle = INK;
    ctx2d.fillRect(x, y, w, h);
    ctx2d.save();
    ctx2d.beginPath();
    ctx2d.rect(x, y + h - 10, w, 8);
    ctx2d.clip();
    ctx2d.fillStyle = SIGNAL_HOT;
    ctx2d.fillRect(x, y + h - 10, w, 8);
    ctx2d.strokeStyle = INK;
    ctx2d.lineWidth = 4;
    for (let xx = x - 8; xx < x + w + 8; xx += 12) {
      ctx2d.beginPath();
      ctx2d.moveTo(xx, y + h - 2);
      ctx2d.lineTo(xx + 8, y + h - 10);
      ctx2d.stroke();
    }
    ctx2d.restore();
  } else if (biome.id === "meadow") {
    ctx2d.fillStyle = biome.slabDeep;
    ctx2d.beginPath();
    const cx = x + w / 2;
    const cy = y + h / 2;
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2 - Math.PI / 2;
      const px = cx + Math.cos(angle) * w * 0.5;
      const py = cy + Math.sin(angle) * h * 0.5;
      if (i === 0) ctx2d.moveTo(px, py);
      else ctx2d.lineTo(px, py);
    }
    ctx2d.closePath();
    ctx2d.fill();
    ctx2d.strokeStyle = rgba(biome.light, 0.6);
    ctx2d.lineWidth = 2;
    for (let i = -1; i <= 1; i++) {
      ctx2d.beginPath();
      ctx2d.moveTo(cx - w * 0.34, cy + i * h * 0.22);
      ctx2d.lineTo(cx + w * 0.34, cy + i * h * 0.22);
      ctx2d.stroke();
    }
  } else if (biome.id === "glacier") {
    const cx = x + w / 2;
    const cy = y + h / 2;
    ctx2d.beginPath();
    ctx2d.moveTo(cx, y);
    ctx2d.lineTo(x + w, cy);
    ctx2d.lineTo(cx, y + h);
    ctx2d.lineTo(x, cy);
    ctx2d.closePath();
    ctx2d.fillStyle = biome.slab;
    ctx2d.fill();
    ctx2d.strokeStyle = PAPER_HI;
    ctx2d.lineWidth = 2;
    ctx2d.stroke();
    ctx2d.strokeStyle = rgba(biome.slabDeep, 0.8);
    ctx2d.lineWidth = 1;
    ctx2d.beginPath();
    ctx2d.moveTo(cx, y + 8);
    ctx2d.lineTo(cx - w * 0.22, cy);
    ctx2d.lineTo(cx, y + h - 8);
    ctx2d.stroke();
  } else if (biome.id === "desert") {
    const cx = x + w / 2;
    const cy = y + h / 2;
    ctx2d.fillStyle = biome.slab;
    ctx2d.beginPath();
    for (let i = 0; i < 7; i++) {
      const angle = (i / 7) * Math.PI * 2;
      const radius = 0.4 + hash(i * 4.7 + obstacle.seed) * 0.1;
      const px = cx + Math.cos(angle) * w * radius * 1.2;
      const py = cy + Math.sin(angle) * h * radius * 1.1;
      if (i === 0) ctx2d.moveTo(px, py);
      else ctx2d.lineTo(px, py);
    }
    ctx2d.closePath();
    ctx2d.fill();
    ctx2d.strokeStyle = rgba(PAPER, 0.28);
    ctx2d.lineWidth = 1;
    ctx2d.beginPath();
    ctx2d.moveTo(x + 6, cy);
    ctx2d.lineTo(x + w - 6, cy - 8);
    ctx2d.stroke();
  } else {
    ctx2d.strokeStyle = rgba(biome.accent, 0.5);
    ctx2d.lineWidth = 1.5;
    const blink = 0.5 + 0.5 * Math.sin(elapsed * 9 + obstacle.seed);
    ctx2d.fillStyle = biome.slab;
    ctx2d.beginPath();
    ctx2d.roundRect(x, y + 6, w, h - 12, 6);
    ctx2d.fill();
    ctx2d.strokeStyle = rgba(biome.accent, 0.8);
    ctx2d.stroke();
    ctx2d.beginPath();
    ctx2d.moveTo(x + 8, y + 12);
    ctx2d.lineTo(x + 8, y - 2);
    ctx2d.moveTo(x + w - 8, y + 12);
    ctx2d.lineTo(x + w - 8, y - 2);
    ctx2d.stroke();
    ctx2d.fillStyle = rgba(biome.accent, blink);
    ctx2d.fillRect(x + w / 2 - 2, y + h / 2 - 2, 4, 4);
    ctx2d.fillStyle = rgba(biome.accent, 0.3);
    ctx2d.fillRect(x + 6, y + h / 2 - 1, w - 12, 2);
  }
  ctx2d.restore();
}

function drawObstacles(): void {
  if (state === "ready") return;
  for (const obstacle of obstacles) {
    const x = obstacle.x - cameraX;
    if (x + obstacle.w < -40 || x > width + 40) continue;
    const biome = BIOMES[obstacle.biome] ?? BIOMES[0]!;
    if (obstacle.kind === "floater") {
      drawFloater(obstacle, x, biome);
      continue;
    }
    if (obstacle.kind !== "bottom") {
      drawSlab(biome, x, ceiling, obstacle.w, obstacle.gapTop - ceiling, "bottom", obstacle.seed);
    }
    if (obstacle.kind !== "top") {
      drawSlab(biome, x, obstacle.gapBottom, obstacle.w, floor - obstacle.gapBottom, "top", obstacle.seed + 17);
    }
  }
}

function drawCoins(): void {
  if (state === "ready") return;
  for (const coin of coins) {
    const x = coin.x - cameraX;
    if (x < -20 || x > width + 20) continue;
    ctx2d.save();
    ctx2d.translate(x, coin.y);
    if (coin.value >= 5) {
      ctx2d.rotate(Math.PI / 4);
      ctx2d.fillStyle = GOLD;
      ctx2d.strokeStyle = INK;
      ctx2d.lineWidth = 1.6;
      const size = 7 + Math.sin(elapsed * 3 + coin.phase) * 0.8;
      ctx2d.beginPath();
      ctx2d.rect(-size, -size, size * 2, size * 2);
      ctx2d.fill();
      ctx2d.stroke();
      ctx2d.fillStyle = rgba(PAPER_HI, 0.9);
      ctx2d.fillRect(-size * 0.45, -size * 0.45, size * 0.5, size * 0.5);
    } else {
      const spin = 0.35 + 0.65 * Math.abs(Math.cos(elapsed * 2.4 + coin.phase));
      ctx2d.fillStyle = GOLD;
      ctx2d.strokeStyle = INK;
      ctx2d.lineWidth = 1.5;
      ctx2d.beginPath();
      ctx2d.ellipse(0, 0, TUNING.coinR * spin, TUNING.coinR, 0, 0, Math.PI * 2);
      ctx2d.fill();
      ctx2d.stroke();
      if (spin > 0.6) {
        ctx2d.strokeStyle = rgba(INK, 0.55);
        ctx2d.lineWidth = 1;
        ctx2d.beginPath();
        ctx2d.ellipse(0, 0, TUNING.coinR * spin * 0.5, TUNING.coinR * 0.5, 0, 0, Math.PI * 2);
        ctx2d.stroke();
      }
      ctx2d.fillStyle = rgba(PAPER_HI, 0.9);
      ctx2d.beginPath();
      ctx2d.arc(-2.2, -3.4, 1.6, 0, Math.PI * 2);
      ctx2d.fill();
    }
    ctx2d.restore();
  }
}

function drawPickups(): void {
  if (state === "ready") return;
  for (const pickup of pickups) {
    const x = pickup.x - cameraX;
    if (x < -26 || x > width + 26) continue;
    const bob = Math.sin(elapsed * 2.1 + pickup.phase) * 3;
    const pulse = 0.25 + 0.18 * Math.sin(elapsed * 3.2 + pickup.phase);
    ctx2d.save();
    ctx2d.translate(x, pickup.y + bob);
    ctx2d.strokeStyle = rgba(INK, pulse);
    ctx2d.lineWidth = 1;
    ctx2d.setLineDash([3, 4]);
    ctx2d.beginPath();
    ctx2d.arc(0, 0, 17, 0, Math.PI * 2);
    ctx2d.stroke();
    ctx2d.setLineDash([]);
    ctx2d.fillStyle = PAPER_HI;
    ctx2d.strokeStyle = INK;
    ctx2d.lineWidth = 1.6;
    ctx2d.beginPath();
    ctx2d.roundRect(-13, -13, 26, 26, 5);
    ctx2d.fill();
    ctx2d.stroke();
    ctx2d.fillStyle = GOLD;
    ctx2d.beginPath();
    ctx2d.moveTo(-13, -13);
    ctx2d.lineTo(-13, -6);
    ctx2d.lineTo(-6, -13);
    ctx2d.closePath();
    ctx2d.fill();
    ctx2d.strokeStyle = INK;
    ctx2d.fillStyle = INK;
    ctx2d.lineWidth = 1.8;
    drawPowerGlyph(pickup.kind);
    ctx2d.restore();
  }
}

function drawPowerGlyph(kind: PowerUpKind): void {
  if (kind === "shield") {
    ctx2d.beginPath();
    ctx2d.moveTo(0, -8);
    ctx2d.lineTo(7, -4);
    ctx2d.lineTo(6, 3);
    ctx2d.lineTo(0, 8);
    ctx2d.lineTo(-6, 3);
    ctx2d.lineTo(-7, -4);
    ctx2d.closePath();
    ctx2d.stroke();
    return;
  }
  if (kind === "magnet") {
    ctx2d.beginPath();
    ctx2d.moveTo(-6, -7);
    ctx2d.lineTo(-6, 0);
    ctx2d.arc(0, 0, 6, Math.PI, 0, true);
    ctx2d.lineTo(6, -7);
    ctx2d.stroke();
    ctx2d.fillRect(-7.5, -7, 3, 3);
    ctx2d.fillRect(4.5, -7, 3, 3);
    return;
  }
  if (kind === "turbo") {
    ctx2d.beginPath();
    ctx2d.moveTo(-7, -6);
    ctx2d.lineTo(-1, 0);
    ctx2d.lineTo(-7, 6);
    ctx2d.moveTo(1, -6);
    ctx2d.lineTo(7, 0);
    ctx2d.lineTo(1, 6);
    ctx2d.stroke();
    return;
  }
  if (kind === "slow") {
    ctx2d.beginPath();
    ctx2d.moveTo(-6, -7);
    ctx2d.lineTo(6, -7);
    ctx2d.lineTo(-6, 7);
    ctx2d.lineTo(6, 7);
    ctx2d.closePath();
    ctx2d.stroke();
    ctx2d.beginPath();
    ctx2d.moveTo(-3, -3);
    ctx2d.lineTo(3, -3);
    ctx2d.moveTo(-3, 3);
    ctx2d.lineTo(3, 3);
    ctx2d.stroke();
    return;
  }
  for (let i = -1; i <= 1; i++) {
    ctx2d.beginPath();
    ctx2d.ellipse(0, i * 4, 7, 2.6, 0, 0, Math.PI * 2);
    ctx2d.stroke();
  }
}

function drawFlame(time: number, boosted: boolean): void {
  const base = boosted ? 32 : 24;
  const length = base + Math.sin(time * 42) * 3 + Math.random() * 6;
  const jitter = (Math.random() * 2 - 1) * 2.5;
  ctx2d.fillStyle = boosted ? GOLD : SIGNAL_HOT;
  ctx2d.beginPath();
  ctx2d.moveTo(-19, 15);
  ctx2d.lineTo(-9, 15);
  ctx2d.lineTo(-14 + jitter, 15 + length);
  ctx2d.closePath();
  ctx2d.fill();

  ctx2d.fillStyle = "#f0b45c";
  ctx2d.beginPath();
  ctx2d.moveTo(-17, 15);
  ctx2d.lineTo(-11, 15);
  ctx2d.lineTo(-14 + jitter * 0.4, 15 + length * 0.56);
  ctx2d.closePath();
  ctx2d.fill();
}

function drawPlayer(time: number): void {
  const stagedMobile = state === "ready" && width <= 900;
  const stagedY = stagedMobile ? ceiling + (floor - ceiling) * 0.19 : player.y;
  const idleBob = (state === "ready" || waitingForInput) && !reduceMotion ? Math.sin(time * 1.6) * 4 : 0;
  const tilt = crashed ? 0.92 : clamp(player.vy * 0.00022, -0.24, 0.3);
  const y = stagedY + idleBob;
  const magnetOn = effects.magnet > 0;
  const shielded = effects.shields > 0;

  if (magnetOn) {
    ctx2d.save();
    ctx2d.strokeStyle = rgba(GOLD, 0.22);
    ctx2d.lineWidth = 1;
    ctx2d.setLineDash([4, 8]);
    ctx2d.beginPath();
    ctx2d.arc(player.x, y, stats.magnetRadius, 0, Math.PI * 2);
    ctx2d.stroke();
    ctx2d.restore();
  }
  if (shielded) {
    const flicker = performance.now() < invulnUntil ? 0.4 + 0.35 * Math.sin(elapsed * 28) : 1;
    ctx2d.save();
    ctx2d.strokeStyle = rgba(GOLD, 0.6 * flicker);
    ctx2d.lineWidth = 1.6;
    ctx2d.beginPath();
    ctx2d.arc(player.x, y, PLAYER_R + 12, 0, Math.PI * 2);
    ctx2d.stroke();
    ctx2d.fillStyle = rgba(GOLD, 0.7 * flicker);
    for (let i = 0; i < effects.shields; i++) {
      const angle = -Math.PI / 2 + (i / effects.shields) * Math.PI * 2;
      ctx2d.beginPath();
      ctx2d.arc(player.x + Math.cos(angle) * (PLAYER_R + 12), y + Math.sin(angle) * (PLAYER_R + 12), 2, 0, Math.PI * 2);
      ctx2d.fill();
    }
    ctx2d.restore();
  }

  ctx2d.save();
  ctx2d.translate(player.x, y);
  ctx2d.rotate(tilt);
  ctx2d.lineCap = "round";
  ctx2d.lineJoin = "round";

  if (state === "playing" && lastThrustSound && !crashed) {
    drawFlame(time, effects.turbo > 0);
  }

  ctx2d.fillStyle = INK;
  ctx2d.beginPath();
  ctx2d.roundRect(-19, -11, 11, 27, 3);
  ctx2d.fill();

  ctx2d.fillStyle = SIGNAL_HOT;
  ctx2d.fillRect(-18, -3, 9, 3);

  ctx2d.fillStyle = INK;
  ctx2d.beginPath();
  ctx2d.moveTo(-16, 15);
  ctx2d.lineTo(-10, 15);
  ctx2d.lineTo(-12, 20);
  ctx2d.lineTo(-15, 20);
  ctx2d.closePath();
  ctx2d.fill();

  ctx2d.beginPath();
  ctx2d.roundRect(-8, -11, 20, 26, 6);
  ctx2d.fill();

  ctx2d.beginPath();
  ctx2d.arc(10, -18, 7.5, 0, Math.PI * 2);
  ctx2d.fill();

  ctx2d.fillStyle = PAPER_HI;
  ctx2d.beginPath();
  ctx2d.roundRect(10, -21, 6, 5, 2);
  ctx2d.fill();

  ctx2d.strokeStyle = INK;
  ctx2d.lineWidth = 5;
  ctx2d.beginPath();
  ctx2d.moveTo(2, -3);
  ctx2d.lineTo(17, 5);
  ctx2d.stroke();
  ctx2d.beginPath();
  ctx2d.moveTo(0, 0);
  ctx2d.lineTo(-8, 8);
  ctx2d.stroke();

  ctx2d.lineWidth = 5;
  ctx2d.beginPath();
  ctx2d.moveTo(-4, 12);
  ctx2d.lineTo(-16, 25);
  ctx2d.stroke();
  ctx2d.beginPath();
  ctx2d.moveTo(0, 13);
  ctx2d.lineTo(-11, 27);
  ctx2d.stroke();

  ctx2d.lineWidth = 3;
  ctx2d.beginPath();
  ctx2d.moveTo(-16, 25);
  ctx2d.lineTo(-20, 25);
  ctx2d.moveTo(-11, 27);
  ctx2d.lineTo(-15, 27);
  ctx2d.stroke();

  ctx2d.strokeStyle = rgba(PAPER, 0.3);
  ctx2d.lineWidth = 1.5;
  ctx2d.beginPath();
  ctx2d.moveTo(-5, -6);
  ctx2d.lineTo(8, 5);
  ctx2d.stroke();

  ctx2d.restore();
}

function drawParticles(): void {
  ctx2d.save();
  for (const particle of particles) {
    const lifeRatio = clamp(particle.life / particle.maxLife, 0, 1);
    if (particle.kind === "spark") {
      ctx2d.fillStyle = rgba(SIGNAL_HOT, lifeRatio);
      ctx2d.fillRect(particle.x, particle.y, particle.size * 2.2, particle.size);
    } else {
      ctx2d.fillStyle = rgba(INK, lifeRatio * 0.1);
      ctx2d.beginPath();
      ctx2d.ellipse(particle.x, particle.y, particle.size * 1.55, particle.size * 0.8, 0, 0, Math.PI * 2);
      ctx2d.fill();
    }
  }
  ctx2d.restore();
}

function drawFloats(): void {
  if (floats.length === 0) return;
  ctx2d.save();
  ctx2d.font = `600 11px ${MONO_FONT}`;
  ctx2d.textAlign = "left";
  ctx2d.textBaseline = "alphabetic";
  for (const item of floats) {
    const alpha = clamp(item.life / item.maxLife, 0, 1);
    ctx2d.lineWidth = 3;
    ctx2d.strokeStyle = rgba(PAPER_HI, alpha * 0.92);
    ctx2d.strokeText(item.text, item.x, item.y);
    ctx2d.fillStyle = rgba(INK, alpha);
    ctx2d.fillText(item.text, item.x, item.y);
  }
  ctx2d.restore();
}

function drawBanner(): void {
  if (!banner) return;
  const fadeIn = clamp((banner.maxLife - banner.life) * 3, 0, 1);
  const fadeOut = clamp(banner.life * 1.4, 0, 1);
  const alpha = Math.min(fadeIn, fadeOut);
  if (alpha <= 0.01) return;
  const biome = BIOMES[region.biomeIndex] ?? BIOMES[0]!;
  const compact = width < 620;
  const x = width / 2;
  const y = ceiling + (compact ? 112 : 68);
  ctx2d.save();
  ctx2d.globalAlpha = alpha;
  ctx2d.textAlign = "center";
  ctx2d.textBaseline = "middle";
  ctx2d.fillStyle = biome.hud;
  ctx2d.font = `700 ${compact ? 20 : 28}px ${MONO_FONT}`;
  ctx2d.fillText(banner.title, x, y);
  ctx2d.font = `500 ${compact ? 9 : 11}px ${MONO_FONT}`;
  ctx2d.fillText(banner.sub, x, y + (compact ? 18 : 24));
  ctx2d.strokeStyle = rgba(biome.hud, 0.35);
  ctx2d.lineWidth = 1;
  const rule = Math.min(compact ? 150 : 250, width * 0.34);
  ctx2d.beginPath();
  ctx2d.moveTo(x - rule, y - (compact ? 18 : 24));
  ctx2d.lineTo(x + rule, y - (compact ? 18 : 24));
  ctx2d.moveTo(x - rule, y + (compact ? 30 : 40));
  ctx2d.lineTo(x + rule, y + (compact ? 30 : 40));
  ctx2d.stroke();
  ctx2d.restore();
}

function drawTape(): void {
  if (hud.hidden) return;
  const biome = BIOMES[region.biomeIndex] ?? BIOMES[0]!;
  const x = width - 18;
  const top = ceiling + 24;
  const bottom = floor - 24;
  if (bottom - top < 90) return;

  ctx2d.save();
  ctx2d.strokeStyle = rgba(biome.hud, 0.24);
  ctx2d.fillStyle = rgba(biome.hud, 0.35);
  ctx2d.lineWidth = 1;
  ctx2d.beginPath();
  ctx2d.moveTo(x, top);
  ctx2d.lineTo(x, bottom);
  ctx2d.stroke();

  for (let y = bottom; y >= top; y -= 12) {
    const major = Math.round((bottom - y) / 12) % 4 === 0;
    ctx2d.beginPath();
    ctx2d.moveTo(x, y);
    ctx2d.lineTo(x - (major ? 6 : 3), y);
    ctx2d.stroke();
  }

  const markerY = clamp(player.y, top, bottom);
  ctx2d.fillStyle = SIGNAL;
  ctx2d.beginPath();
  ctx2d.moveTo(x - 7, markerY);
  ctx2d.lineTo(x - 1, markerY - 4);
  ctx2d.lineTo(x - 1, markerY + 4);
  ctx2d.closePath();
  ctx2d.fill();

  const altitude = Math.max(0, Math.round((floor - player.y) / PX_PER_M));
  const label = `${altitude} m`;
  ctx2d.font = `9px ${MONO_FONT}`;
  ctx2d.textAlign = "right";
  ctx2d.textBaseline = "middle";
  ctx2d.lineWidth = 3;
  ctx2d.strokeStyle = rgba(PAPER_HI, 0.92);
  ctx2d.strokeText(label, x - 11, markerY);
  ctx2d.fillStyle = biome.hud;
  ctx2d.fillText(label, x - 11, markerY);
  ctx2d.restore();
}

function render(time: number): void {
  ctx2d.save();
  if (shake > 0.005 && !reduceMotion) {
    ctx2d.translate((Math.random() * 2 - 1) * shake * 9, (Math.random() * 2 - 1) * shake * 9);
  }

  drawSky(region);
  drawParallax(region);
  drawWeather(false);
  drawWorld(region);
  drawStreaks();
  drawObstacles();
  drawCoins();
  drawPickups();
  drawParticles();
  drawPlayer(time);
  drawWeather(true);
  drawFloats();
  drawBanner();
  drawTape();
  ctx2d.restore();

  if (edgeGradient) {
    ctx2d.fillStyle = edgeGradient;
    ctx2d.fillRect(0, 0, width, height);
  }
}

function frame(now: number): void {
  const dt = Math.min(0.05, Math.max(0, (now - lastFrame) / 1000));
  lastFrame = now;
  elapsed += dt;

  if (state === "playing") {
    updatePlaying(dt);
  } else if (state === "over") {
    updateParticles(dt);
    updateFloats(dt);
    shake = Math.max(0, shake - dt * 2.4);
  }

  if (state !== "paused") {
    updateWeather(dt);
    if (banner) {
      banner.life -= dt;
      if (banner.life <= 0) banner = null;
    }
  }

  render(elapsed);
  requestAnimationFrame(frame);
}

class FlightAudio {
  muted = !readSoundOn();

  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private engineGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private running = false;
  private lastCoinAt = 0;

  private ensure(): boolean {
    if (this.context) {
      if (this.context.state === "suspended") {
        void this.context.resume();
      }
      return true;
    }

    const AudioCtor = window.AudioContext;
    if (!AudioCtor) return false;

    const context = new AudioCtor();
    const master = context.createGain();
    master.gain.value = this.muted ? 0 : 0.6;
    master.connect(context.destination);

    const noise = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
    const data = noise.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.2;
    }

    const engine = context.createBufferSource();
    engine.buffer = noise;
    engine.loop = true;
    const low = context.createBiquadFilter();
    low.type = "lowpass";
    low.frequency.value = 320;
    low.Q.value = 0.7;
    const engineGain = context.createGain();
    engineGain.gain.value = 0;
    engine.connect(low);
    low.connect(engineGain);
    engineGain.connect(master);

    const wind = context.createBufferSource();
    wind.buffer = noise;
    wind.loop = true;
    const band = context.createBiquadFilter();
    band.type = "bandpass";
    band.frequency.value = 1100;
    band.Q.value = 0.6;
    const windGain = context.createGain();
    windGain.gain.value = 0;
    wind.connect(band);
    band.connect(windGain);
    windGain.connect(master);

    engine.start();
    wind.start();

    this.context = context;
    this.master = master;
    this.engineGain = engineGain;
    this.windGain = windGain;
    this.noise = noise;
    return true;
  }

  private blip(type: OscillatorType, from: number, to: number, length: number, volume: number, delay = 0): void {
    const context = this.context;
    const master = this.master;
    if (!context || !master || this.muted) return;
    const now = context.currentTime + delay;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, now);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, to), now + length);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + length);
    oscillator.connect(gain);
    gain.connect(master);
    oscillator.start(now);
    oscillator.stop(now + length + 0.02);
  }

  start(): void {
    if (!this.ensure()) return;
    const context = this.context;
    const engineGain = this.engineGain;
    if (!context || !engineGain) return;
    this.running = true;
    if (context.state === "suspended") {
      void context.resume();
    }
    const now = context.currentTime;
    engineGain.gain.setTargetAtTime(0.032, now, 0.12);
    this.windGain?.gain.setTargetAtTime(0.018, now, 0.2);
  }

  setThrust(thrusting: boolean): void {
    const context = this.context;
    const engineGain = this.engineGain;
    if (!context || !engineGain || !this.running) return;
    const now = context.currentTime;
    engineGain.gain.setTargetAtTime(thrusting ? 0.085 : 0.03, now, 0.045);
    this.windGain?.gain.setTargetAtTime(thrusting ? 0.03 : 0.017, now, 0.08);
  }

  stop(): void {
    this.running = false;
    const context = this.context;
    if (!context) return;
    const now = context.currentTime;
    this.engineGain?.gain.setTargetAtTime(0, now, 0.08);
    this.windGain?.gain.setTargetAtTime(0, now, 0.1);
  }

  toggleMuted(): void {
    this.muted = !this.muted;
    writeSoundOn(!this.muted);
    const context = this.context;
    const master = this.master;
    if (context && master) {
      master.gain.setTargetAtTime(this.muted ? 0 : 0.6, context.currentTime, 0.03);
    }
  }

  milestone(): void {
    this.blip("sine", 740, 920, 0.14, 0.06);
  }

  coin(): void {
    const now = performance.now();
    if (now - this.lastCoinAt < 55) return;
    this.lastCoinAt = now;
    this.blip("triangle", 980, 1420, 0.09, 0.035);
  }

  power(kind: PowerUpKind): void {
    if (kind === "cache") {
      this.blip("sine", 620, 880, 0.1, 0.05);
      this.blip("sine", 880, 1240, 0.12, 0.05, 0.07);
      return;
    }
    if (kind === "shield") {
      this.blip("sine", 420, 680, 0.2, 0.055);
      return;
    }
    this.blip("square", 520, 780, 0.12, 0.03);
    this.blip("square", 780, 1040, 0.16, 0.03, 0.06);
  }

  shieldBreak(): void {
    this.blip("sawtooth", 220, 70, 0.28, 0.09);
  }

  upgrade(): void {
    this.blip("sine", 520, 640, 0.1, 0.05);
    this.blip("sine", 660, 780, 0.1, 0.05, 0.09);
    this.blip("sine", 880, 1100, 0.16, 0.055, 0.18);
  }

  denied(): void {
    this.blip("square", 180, 120, 0.16, 0.04);
  }

  region(): void {
    this.blip("sine", 330, 440, 0.3, 0.03);
    this.blip("sine", 440, 660, 0.4, 0.025, 0.1);
  }

  crash(): void {
    const context = this.context;
    const master = this.master;
    const noise = this.noise;
    if (!context || !master || !noise || this.muted) return;

    const now = context.currentTime;

    const source = context.createBufferSource();
    source.buffer = noise;
    const filter = context.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(1500, now);
    filter.frequency.exponentialRampToValueAtTime(140, now + 0.42);
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.5, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.52);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(now);
    source.stop(now + 0.55);

    const thump = context.createOscillator();
    const thumpGain = context.createGain();
    thump.type = "sine";
    thump.frequency.setValueAtTime(92, now);
    thump.frequency.exponentialRampToValueAtTime(38, now + 0.3);
    thumpGain.gain.setValueAtTime(0.38, now);
    thumpGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);
    thump.connect(thumpGain);
    thumpGain.connect(master);
    thump.start(now);
    thump.stop(now + 0.4);
  }
}

const sound = new FlightAudio();

function updateSoundButton(): void {
  soundBtn.textContent = sound.muted ? t("hud.soundOff") : t("hud.soundOn");
  soundBtn.setAttribute("aria-pressed", String(!sound.muted));
  soundBtn.setAttribute("aria-label", t(sound.muted ? "hud.unmuteAria" : "hud.muteAria"));
}

function refreshDynamicText(): void {
  bestReadyEl.textContent = best > 0 ? `${best} m` : t("ready.none");
  updatePauseButton();
  updateSoundButton();
  updateShop();
  refreshRegionHud();
  updatePowers(true);
  updateReadouts(true);

  if (state === "over") {
    causeEl.textContent = t(lastCauseKey);
    bestNoteEl.textContent = t(lastBestIsRecord ? "over.record" : "over.best", { m: best });
    runCoinsEndEl.textContent = String(runCoins);
    bankEndEl.textContent = String(wallet);
  }
  if (state === "paused") {
    pauseZoneEl.textContent = t((BIOMES[region.biomeIndex] ?? BIOMES[0]!).nameKey);
  }
}

function isControlTarget(event: KeyboardEvent): boolean {
  const target = event.target;
  return (
    target instanceof HTMLElement &&
    (target.tagName === "BUTTON" || target.tagName === "A" || target.tagName === "INPUT")
  );
}

startBtn.addEventListener("click", () => {
  startRun();
});

restartBtn.addEventListener("click", () => {
  startRun();
});

hangarBtn.addEventListener("click", () => {
  toReady();
});

hangarPauseBtn.addEventListener("click", () => {
  toReady();
});

resumeBtn.addEventListener("click", () => {
  if (state === "paused") togglePause();
});

restartPauseBtn.addEventListener("click", () => {
  if (state === "paused") {
    pausedOverlay.hidden = true;
    startRun();
  }
});

pauseBtn.addEventListener("click", () => {
  if (state === "playing" || state === "paused") togglePause();
});

soundBtn.addEventListener("click", () => {
  sound.toggleMuted();
  updateSoundButton();
  announce(t(sound.muted ? "announce.soundOff" : "announce.soundOn"));
});

for (const button of document.querySelectorAll<HTMLButtonElement>("[data-lang]")) {
  button.addEventListener("click", () => {
    const next = button.dataset.lang;
    if (next !== "en" && next !== "zh") return;
    setLang(next);
    announce(t("announce.language"));
    blurActive();
  });
}

canvas.addEventListener("pointerdown", (event) => {
  if (state !== "playing") return;
  event.preventDefault();
  launchIfWaiting();
  pointerIds.add(event.pointerId);
});

window.addEventListener("pointerup", (event) => {
  pointerIds.delete(event.pointerId);
});

window.addEventListener("pointercancel", (event) => {
  pointerIds.delete(event.pointerId);
});

canvas.addEventListener("contextmenu", (event) => {
  event.preventDefault();
});

window.addEventListener("keydown", (event) => {
  const thrustKey = event.code === "Space" || event.code === "ArrowUp" || event.code === "KeyW";

  if (thrustKey) {
    if (event.code === "Space" && isControlTarget(event)) return;

    if (state === "playing") {
      event.preventDefault();
      keyHeld = true;
      launchIfWaiting();
    } else if (state === "ready") {
      event.preventDefault();
      keyHeld = true;
      startRun();
      launchIfWaiting();
    } else if (state === "over" && !event.repeat && !isControlTarget(event) && performance.now() - overAt > 700) {
      event.preventDefault();
      keyHeld = true;
      startRun();
      launchIfWaiting();
    }
    return;
  }

  if (
    (event.code === "KeyP" || event.code === "Escape") &&
    !event.repeat &&
    (state === "playing" || state === "paused")
  ) {
    event.preventDefault();
    togglePause();
  }
});

window.addEventListener("keyup", (event) => {
  if (event.code === "Space" || event.code === "ArrowUp" || event.code === "KeyW") {
    keyHeld = false;
  }
});

window.addEventListener("blur", () => {
  keyHeld = false;
  pointerIds.clear();
});

document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    keyHeld = false;
    pointerIds.clear();
    writeNumber(STORE.coins, wallet);
    if (state === "playing") togglePause();
  }
});

window.addEventListener("pagehide", () => {
  writeNumber(STORE.coins, wallet);
  saveLevels();
});

window.addEventListener("resize", resize);

onLanguageChange(refreshDynamicText);
buildShop();
initI18n();
resize();
resetRun();
state = "ready";
syncBodyState();
refreshDynamicText();
updateShop();
if (shotMode) {
  startRun();
}
lastFrame = performance.now();
requestAnimationFrame(frame);

