import "./style.css";
import { initI18n, onLanguageChange, setLang, t, type MessageKey } from "./i18n";

const INK = cssVar("--ink", "#1a1814");
const PAPER = cssVar("--paper", "#e9e0cc");
const PAPER_HI = cssVar("--paper-hi", "#f4ecd9");
const PAPER_DEEP = cssVar("--paper-deep", "#d6c9ae");
const SIGNAL = cssVar("--signal", "#b03a14");
const SIGNAL_HOT = cssVar("--signal-hot", "#d9572b");
const MONO_FONT = '"Nimbus Mono PS", "Liberation Mono", ui-monospace, SFMono-Regular, monospace';

const PX_PER_M = 10;
const GRAVITY = 1200;
const THRUST = 2400;
const MAX_FALL = 650;
const MAX_RISE = -600;
const PLAYER_R = 13;
const BASE_SPEED = 300;
const MAX_SPEED = 590;
const VICTORY_M = 1000;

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
const wonOverlay = byId<HTMLElement>("won");
const pausedOverlay = byId<HTMLElement>("paused");
const startBtn = byId<HTMLButtonElement>("start");
const restartBtn = byId<HTMLButtonElement>("restart");
const resumeBtn = byId<HTMLButtonElement>("resume");
const restartPauseBtn = byId<HTMLButtonElement>("restartPause");
const wonRestartBtn = byId<HTMLButtonElement>("wonRestart");
const causeEl = byId<HTMLElement>("cause");
const finalDistEl = byId<HTMLElement>("finalDist");
const bestNoteEl = byId<HTMLElement>("bestNote");
const newBestEl = byId<HTMLElement>("newBest");
const wonDistEl = byId<HTMLElement>("wonDist");
const wonBestNoteEl = byId<HTMLElement>("wonBestNote");
const wonNewBestEl = byId<HTMLElement>("wonNewBest");
const bestReadyEl = byId<HTMLElement>("bestReady");
const liveEl = byId<HTMLElement>("live");

type GameState = "ready" | "playing" | "paused" | "over" | "won";
type ObstacleKind = "gate" | "top" | "bottom";

interface Obstacle {
  x: number;
  w: number;
  kind: ObstacleKind;
  gapTop: number;
  gapBottom: number;
  seed: number;
  passed: boolean;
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

const player = { x: 0, y: 0, vy: 0 };
const obstacles: Obstacle[] = [];
const particles: Particle[] = [];
const floats: FloatText[] = [];
const streaks: Streak[] = [];
const pointerIds = new Set<number>();

let state: GameState = "ready";
let width = 1;
let height = 1;
let dpr = 1;
let ceiling = 70;
let floor = 700;
let cameraX = 0;
let distance = 0;
let speed = BASE_SPEED;
let nextMilestone = 100;
let nextSpawnX = 0;
let spawnCount = 0;
let prevCenter = 0;
let best = readNumber("jetman.best", 0);
let lastCauseKey: MessageKey = "over.cause.beam";
let lastBestIsRecord = false;
let overAt = 0;
let shake = 0;
let crashed = false;
let elapsed = 0;
let hintTimer = 0;
let keyHeld = false;
let lastHudMeters = -1;
let lastHudSpeed = -1;
let lastThrustSound = false;
let thrustAccumulator = 0;
let waitingForInput = true;
let initialized = false;
let skyGradient: CanvasGradient | null = null;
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
    }
    player.y = scaleY(player.y);
    prevCenter = scaleY(prevCenter);
  }

  player.x = playerX();
  player.y = clamp(player.y, ceiling + PLAYER_R, floor - PLAYER_R);

  skyGradient = ctx2d.createLinearGradient(0, 0, 0, height);
  skyGradient.addColorStop(0, "#f3ebd8");
  skyGradient.addColorStop(0.52, PAPER);
  skyGradient.addColorStop(1, "#d9ccb2");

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
  initialized = true;
}

function initializeStreaks(): void {
  streaks.length = 0;
  for (let i = 0; i < 18; i++) {
    streaks.push({
      x: Math.random() * width,
      y: ceiling + 20 + Math.random() * Math.max(20, floor - ceiling - 40),
      len: 24 + Math.random() * 72,
      v: 180 + Math.random() * 340,
    });
  }
}

function nextSpacing(): number {
  const difficulty = clamp(distance / 900, 0, 1);
  return (500 - 160 * difficulty) * (0.94 + Math.random() * 0.14);
}

function spawnObstacle(atX: number): void {
  const tutorial = spawnCount === 0;
  const difficulty = clamp(distance / 800, 0, 1);
  const span = floor - ceiling;
  const gap = tutorial
    ? Math.max(240, Math.min(276, span - 140))
    : Math.max(120, Math.min(248 - 86 * difficulty, span - 140));
  const pad = Math.min(54, Math.max(20, (span - gap) / 2 - 4));
  const minCenter = ceiling + gap / 2 + pad;
  const maxCenter = floor - gap / 2 - pad;
  const center = tutorial
    ? clamp((ceiling + floor) / 2, minCenter, maxCenter)
    : clamp(prevCenter + (Math.random() * 2 - 1) * 190, minCenter, maxCenter);

  let kind: ObstacleKind = "gate";
  if (!tutorial && spawnCount >= 3 && distance > 120) {
    const roll = Math.random();
    if (roll > 0.84) kind = "top";
    else if (roll > 0.7) kind = "bottom";
  }

  let gapTop = center - gap / 2;
  let gapBottom = center + gap / 2;

  if (kind === "top") {
    gapTop = clamp(center - gap / 2, ceiling + 70, Math.max(ceiling + 70, floor - 200));
    gapBottom = floor;
    prevCenter = (gapTop + floor) / 2;
  } else if (kind === "bottom") {
    gapTop = ceiling;
    gapBottom = clamp(center + gap / 2, Math.min(floor - 70, ceiling + 200), floor - 70);
    prevCenter = (ceiling + gapBottom) / 2;
  } else {
    gapTop = clamp(gapTop, ceiling + pad, floor - gap - pad);
    gapBottom = gapTop + gap;
    prevCenter = (gapTop + gapBottom) / 2;
  }

  obstacles.push({
    x: atX,
    w: 46,
    kind,
    gapTop,
    gapBottom,
    seed: Math.random() * 997,
    passed: false,
  });
  spawnCount += 1;
}

function spawnNext(): void {
  spawnObstacle(nextSpawnX);
  nextSpawnX += nextSpacing();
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

  player.x = playerX();
  player.y = (ceiling + floor) / 2;
  player.vy = 0;

  obstacles.length = 0;
  particles.length = 0;
  floats.length = 0;
  pointerIds.clear();
  keyHeld = false;

  spawnCount = 0;
  prevCenter = (ceiling + floor) / 2;
  nextSpawnX = Math.max(width * 0.82, 780);
  while (nextSpawnX < cameraX + width + 180) {
    spawnNext();
  }

  lastHudMeters = -1;
  lastHudSpeed = -1;
  updateReadouts(true);
  initializeStreaks();
}

function startRun(): void {
  readyOverlay.hidden = true;
  overOverlay.hidden = true;
  wonOverlay.hidden = true;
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

function launchIfWaiting(): void {
  if (!waitingForInput) return;
  waitingForInput = false;
  speed = BASE_SPEED;
  player.vy = Math.min(player.vy, -240);
  hideHint();
}

function recordRun(finalMeters: number): boolean {
  const isRecord = finalMeters > best;
  if (isRecord) {
    best = finalMeters;
    writeNumber("jetman.best", best);
  }
  lastBestIsRecord = isRecord;
  bestReadyEl.textContent = best > 0 ? `${best} m` : t("ready.none");
  return isRecord;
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

  const finalMeters = Math.floor(distance);
  const isRecord = recordRun(finalMeters);
  lastCauseKey = causeKey;

  causeEl.textContent = t(causeKey);
  finalDistEl.textContent = String(finalMeters).padStart(3, "0");
  distanceEl.textContent = String(finalMeters).padStart(4, "0");
  lastHudMeters = finalMeters;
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

function win(): void {
  if (state !== "playing") return;

  state = "won";
  syncBodyState();
  crashed = false;
  waitingForInput = false;
  overAt = performance.now();
  shake = 0;
  hideHint();
  lastThrustSound = false;
  sound.stop();
  sound.victory();
  pauseBtn.hidden = true;

  const finalMeters = Math.floor(distance);
  const isRecord = recordRun(finalMeters);
  wonDistEl.textContent = String(finalMeters).padStart(4, "0");
  distanceEl.textContent = String(finalMeters).padStart(4, "0");
  lastHudMeters = finalMeters;
  wonBestNoteEl.textContent = t(isRecord ? "over.record" : "over.best", { m: best });
  wonNewBestEl.hidden = !isRecord;
  announce(t("announce.won", { m: finalMeters }));

  window.setTimeout(() => {
    if (state !== "won") return;
    wonOverlay.hidden = false;
  }, 480);
}

function updatePlaying(dt: number): void {
  const thrusting = isPressing();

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
    speed = BASE_SPEED;
  }

  if (thrusting) {
    player.vy -= THRUST * dt;
    if (hintTimer > 0) hideHint();
  } else {
    player.vy += GRAVITY * dt;
  }
  player.vy = clamp(player.vy, MAX_RISE, MAX_FALL);
  player.y += player.vy * dt;

  cameraX += speed * dt;
  distance = cameraX / PX_PER_M;
  speed = Math.min(MAX_SPEED, BASE_SPEED + distance * 0.33);

  while (nextSpawnX < cameraX + width + 180) {
    spawnNext();
  }

  if (player.y - PLAYER_R <= ceiling) {
    player.y = ceiling + PLAYER_R;
    crash("over.cause.ceiling");
    return;
  }
  if (player.y + PLAYER_R >= floor) {
    player.y = floor - PLAYER_R;
    crash("over.cause.ground");
    return;
  }

  const worldX = cameraX + player.x;
  for (const obstacle of obstacles) {
    if (obstacle.x + obstacle.w < worldX - PLAYER_R || obstacle.x > worldX + PLAYER_R) continue;
    if (collides(obstacle, worldX, player.y)) {
      crash("over.cause.beam");
      return;
    }
  }

  if (distance >= VICTORY_M) {
    win();
    return;
  }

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
    if (obstacle && obstacle.x + obstacle.w < cameraX - 140) {
      obstacles.splice(i, 1);
    }
  }

  while (distance >= nextMilestone) {
    addFloat(`${nextMilestone} m`, player.x + 36, player.y - 36);
    sound.milestone();
    nextMilestone += 100;
  }

  if (thrusting) emitThrust(dt);
  if (hintTimer > 0) {
    hintTimer -= dt;
    if (hintTimer <= 0) hint.hidden = true;
  }

  updateParticles(dt);
  updateStreaks(dt);
  updateFloats(dt);
  updateReadouts();
}

function collides(obstacle: Obstacle, worldX: number, y: number): boolean {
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
}

function drawSky(): void {
  ctx2d.fillStyle = skyGradient ?? PAPER;
  ctx2d.fillRect(0, 0, width, height);
}

function drawSkyline(offset: number, spacing: number, alpha: number, seed: number, maxHeight: number): void {
  const start = Math.floor((offset - 160) / spacing);
  const end = Math.ceil((offset + width + 160) / spacing);
  const base = floor - 2;

  ctx2d.save();
  ctx2d.globalAlpha = alpha;
  ctx2d.fillStyle = INK;
  ctx2d.strokeStyle = INK;
  ctx2d.lineWidth = 2;
  ctx2d.lineCap = "butt";

  for (let i = start; i <= end; i++) {
    const x = i * spacing - offset + hash(i + seed) * spacing * 0.26;
    const structureWidth = 42 + hash(i * 3.3 + seed) * 72;
    const structureHeight = maxHeight * (0.24 + hash(i * 5.1 + seed) * 0.76);
    const roll = hash(i * 1.7 + seed);
    drawStructure(x, base, structureWidth, Math.max(18, structureHeight), roll);
  }

  ctx2d.restore();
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
  const teeth = 3;
  for (let i = 0; i < teeth; i++) {
    const toothX = x + (w / teeth) * i;
    ctx2d.beginPath();
    ctx2d.moveTo(toothX, base - h * 0.45);
    ctx2d.lineTo(toothX + w / teeth / 2, base - h * 0.62);
    ctx2d.lineTo(toothX + w / teeth, base - h * 0.45);
    ctx2d.closePath();
    ctx2d.fill();
  }
}

function drawDistancePosts(): void {
  const step = 100 * PX_PER_M;
  const first = Math.floor(cameraX / step) - 1;
  const last = Math.ceil((cameraX + width) / step);
  ctx2d.save();
  ctx2d.strokeStyle = rgba(INK, 0.2);
  ctx2d.fillStyle = rgba(INK, 0.6);
  ctx2d.lineWidth = 1;
  ctx2d.font = `10px ${MONO_FONT}`;
  ctx2d.textAlign = "left";
  ctx2d.textBaseline = "alphabetic";

  for (let index = first; index <= last; index++) {
    if (index < 1) continue;
    const x = index * step - cameraX;
    ctx2d.beginPath();
    ctx2d.moveTo(x, floor - 26);
    ctx2d.lineTo(x, floor - 108);
    ctx2d.stroke();
    ctx2d.beginPath();
    ctx2d.moveTo(x, floor - 108);
    ctx2d.lineTo(x + 7, floor - 108);
    ctx2d.stroke();
    ctx2d.fillText(String(index * 100), x + 10, floor - 102);
  }
  ctx2d.restore();
}

function drawStreaks(): void {
  if (speed < 330) return;
  ctx2d.save();
  ctx2d.strokeStyle = rgba(INK, 0.07);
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

function drawObstacles(): void {
  if (state === "ready") return;
  for (const obstacle of obstacles) {
    const x = obstacle.x - cameraX;
    if (x + obstacle.w < -30 || x > width + 30) continue;

    if (obstacle.kind !== "bottom") {
      drawBeam(x, ceiling, obstacle.w, obstacle.gapTop - ceiling, "bottom", obstacle.seed);
    }
    if (obstacle.kind !== "top") {
      drawBeam(x, obstacle.gapBottom, obstacle.w, floor - obstacle.gapBottom, "top", obstacle.seed + 17);
    }
  }
}

function drawRails(): void {
  ctx2d.save();
  ctx2d.strokeStyle = rgba(INK, 0.24);
  ctx2d.lineWidth = 1;
  const trussOffset = cameraX % 48;
  ctx2d.beginPath();
  ctx2d.moveTo(0, ceiling - 14);
  ctx2d.lineTo(width, ceiling - 14);
  for (let x = -trussOffset; x < width + 48; x += 48) {
    ctx2d.moveTo(x, ceiling - 14);
    ctx2d.lineTo(x, ceiling - 9);
    ctx2d.moveTo(x, ceiling - 14);
    ctx2d.lineTo(x + 24, ceiling - 9);
  }
  ctx2d.stroke();

  ctx2d.fillStyle = INK;
  ctx2d.fillRect(0, ceiling - 9, width, 10);

  ctx2d.fillStyle = rgba(PAPER, 0.32);
  const boltOffset = cameraX % 36;
  for (let x = -boltOffset; x < width + 36; x += 36) {
    ctx2d.beginPath();
    ctx2d.arc(x, ceiling - 4, 1.2, 0, Math.PI * 2);
    ctx2d.fill();
  }

  ctx2d.fillStyle = PAPER_DEEP;
  ctx2d.fillRect(0, floor, width, Math.max(0, height - floor));
  ctx2d.fillStyle = INK;
  ctx2d.fillRect(0, floor, width, 9);
  ctx2d.fillStyle = SIGNAL;
  ctx2d.fillRect(0, floor + 9, width, 2);

  ctx2d.strokeStyle = rgba(INK, 0.15);
  ctx2d.lineWidth = 1;
  const hatchOffset = cameraX % 24;
  ctx2d.beginPath();
  for (let x = -hatchOffset; x < width + 30; x += 24) {
    ctx2d.moveTo(x, floor + 12);
    ctx2d.lineTo(x - 14, height);
  }
  ctx2d.stroke();

  ctx2d.fillStyle = rgba(PAPER, 0.3);
  const floorBoltOffset = cameraX % 44;
  for (let x = -floorBoltOffset; x < width + 44; x += 44) {
    ctx2d.beginPath();
    ctx2d.arc(x, floor + 4.5, 1.1, 0, Math.PI * 2);
    ctx2d.fill();
  }
  ctx2d.restore();
}

function drawFlame(time: number): void {
  const length = 24 + Math.sin(time * 42) * 3 + Math.random() * 6;
  const jitter = (Math.random() * 2 - 1) * 2.5;
  ctx2d.fillStyle = SIGNAL_HOT;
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

  ctx2d.save();
  ctx2d.translate(player.x, stagedY + idleBob);
  ctx2d.rotate(tilt);
  ctx2d.lineCap = "round";
  ctx2d.lineJoin = "round";

  if (state === "playing" && isPressing() && !crashed) {
    drawFlame(time);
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

function drawTape(): void {
  if (hud.hidden) return;
  const x = width - 18;
  const top = ceiling + 24;
  const bottom = floor - 24;
  if (bottom - top < 90) return;

  ctx2d.save();
  ctx2d.strokeStyle = rgba(INK, 0.24);
  ctx2d.fillStyle = rgba(INK, 0.35);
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
  ctx2d.fillStyle = INK;
  ctx2d.fillText(label, x - 11, markerY);
  ctx2d.restore();
}

function render(time: number): void {
  ctx2d.save();
  if (shake > 0.005 && !reduceMotion) {
    ctx2d.translate((Math.random() * 2 - 1) * shake * 9, (Math.random() * 2 - 1) * shake * 9);
  }

  drawSky();
  drawSkyline(cameraX * 0.1, 310, 0.08, 2, height * 0.22);
  drawSkyline(cameraX * 0.28, 470, 0.14, 9, height * 0.32);
  drawDistancePosts();
  drawStreaks();
  drawObstacles();
  drawRails();
  drawParticles();
  drawPlayer(time);
  drawFloats();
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
  } else if (state === "over" || state === "won") {
    updateParticles(dt);
    updateFloats(dt);
    shake = Math.max(0, shake - dt * 2.4);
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
    const context = this.context;
    const master = this.master;
    if (!context || !master || this.muted) return;
    const now = context.currentTime;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(740, now);
    oscillator.frequency.exponentialRampToValueAtTime(920, now + 0.07);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.06, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    oscillator.connect(gain);
    gain.connect(master);
    oscillator.start(now);
    oscillator.stop(now + 0.16);
  }

  victory(): void {
    const context = this.context;
    const master = this.master;
    if (!context || !master || this.muted) return;
    const now = context.currentTime;
    for (const [index, frequency] of [660, 880, 1100].entries()) {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      const start = now + index * 0.11;
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(frequency, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.07, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.24);
      oscillator.connect(gain);
      gain.connect(master);
      oscillator.start(start);
      oscillator.stop(start + 0.26);
    }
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

  if (state === "over") {
    causeEl.textContent = t(lastCauseKey);
    bestNoteEl.textContent = t(lastBestIsRecord ? "over.record" : "over.best", { m: best });
  } else if (state === "won") {
    wonBestNoteEl.textContent = t(lastBestIsRecord ? "over.record" : "over.best", { m: best });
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

wonRestartBtn.addEventListener("click", () => {
  startRun();
});

resumeBtn.addEventListener("click", () => {
  if (state === "paused") togglePause();
});

restartPauseBtn.addEventListener("click", () => {
  if (state === "paused") {
    state = "playing";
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
    } else if (
      (state === "over" || state === "won") &&
      !event.repeat &&
      !isControlTarget(event) &&
      performance.now() - overAt > 700
    ) {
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
    if (state === "playing") togglePause();
  }
});

window.addEventListener("resize", resize);

onLanguageChange(refreshDynamicText);
initI18n();
resize();
resetRun();
state = "ready";
syncBodyState();
refreshDynamicText();
lastFrame = performance.now();
requestAnimationFrame(frame);
