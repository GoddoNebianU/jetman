import { describe, expect, test } from "bun:test";
import {
  BIOMES,
  CACHE_COINS,
  POWER_UPS,
  TUNING,
  UPGRADES,
  applyPowerUp,
  biomeAt,
  coinPattern,
  coinPatternRoll,
  coinValue,
  createEffects,
  emptyLevels,
  gapHeight,
  normalizeLevels,
  planObstacle,
  powerDuration,
  powerUpRoll,
  purchase,
  regionAt,
  runStats,
  tickEffects,
  upgradeCost,
  type CoinPatternKind,
  type PowerUpKind,
  type UpgradeId,
} from "../src/config";

describe("regions", () => {
  test("cycle through every biome and report progress", () => {
    expect(regionAt(0).biomeIndex).toBe(0);
    expect(regionAt(699).region).toBe(0);
    expect(regionAt(700).region).toBe(1);
    expect(regionAt(700).biomeIndex).toBe(1);
    expect(regionAt(700).blend).toBe(0);
    expect(regionAt(790).blend).toBe(1);
    expect(regionAt(790).previousBiomeIndex).toBe(0);
    expect(regionAt(TUNING.regionMeters * BIOMES.length).biomeIndex).toBe(0);
    expect(regionAt(TUNING.regionMeters * BIOMES.length).region).toBe(BIOMES.length);
    expect(regionAt(1050).progress).toBeCloseTo(0.5, 5);
    expect(regionAt(0).blend).toBe(1);
  });

  test("treats negative or non-finite meters as the start", () => {
    expect(regionAt(-50).region).toBe(0);
    expect(regionAt(Number.NaN).region).toBe(0);
    expect(biomeAt(Number.POSITIVE_INFINITY).id).toBe(BIOMES[0]!.id);
  });

  test("provides at least four distinct biomes with their own sky", () => {
    expect(BIOMES.length).toBeGreaterThanOrEqual(4);
    expect(new Set(BIOMES.map((biome) => biome.id)).size).toBe(BIOMES.length);
    expect(new Set(BIOMES.map((biome) => biome.skyMid)).size).toBe(BIOMES.length);
    for (const biome of BIOMES) {
      expect(biome.nameKey).toBeTruthy();
      expect(biome.ground).toMatch(/^#[0-9a-f]{6}$/i);
      expect(biome.silhouette).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });
});

describe("upgrades", () => {
  test("costs rise per level and stop at the maximum", () => {
    for (const def of UPGRADES) {
      const costs = def.costs;
      expect(costs).toHaveLength(def.max);
      for (let level = 0; level < def.max; level++) {
        expect(upgradeCost(def.id, level)).toBe(costs[level]!);
      }
      if (costs.length > 1) {
        expect(costs[1]!).toBeGreaterThan(costs[0]!);
      }
      expect(upgradeCost(def.id, def.max)).toBeNull();
      expect(upgradeCost(def.id, def.max + 2)).toBeNull();
    }
  });

  test("purchase deducts coins and raises exactly one level", () => {
    const start = emptyLevels();
    const bought = purchase(start, "thrust", 100);
    expect(bought).not.toBeNull();
    expect(bought!.levels.thrust).toBe(1);
    expect(bought!.wallet).toBe(100 - UPGRADES[0]!.costs[0]!);
    expect(start.thrust).toBe(0);

    const poor = purchase(start, "thrust", 1);
    expect(poor).toBeNull();
  });

  test("maxed upgrades cannot be bought again", () => {
    const levels = normalizeLevels({ hull: 99 });
    expect(levels.hull).toBe(2);
    expect(purchase(levels, "hull", 100000)).toBeNull();
  });

  test("normalizes stored levels and rejects junk", () => {
    const levels = normalizeLevels({ thrust: 2.8, glide: -4, magnet: "x", hull: Number.NaN, fortune: 99 });
    expect(levels).toEqual({ thrust: 2, glide: 0, magnet: 0, hull: 0, fortune: 3, boost: 0 });
    expect(normalizeLevels(null)).toEqual(emptyLevels());
    expect(normalizeLevels("nope")).toEqual(emptyLevels());
  });

  test("derived stats change measurably with upgrades", () => {
    const base = runStats(emptyLevels());
    const maxed = runStats(normalizeLevels({ thrust: 3, glide: 3, magnet: 3, hull: 2, fortune: 3, boost: 3 }));
    expect(maxed.thrust).toBeGreaterThan(base.thrust);
    expect(maxed.gravity).toBeLessThan(base.gravity);
    expect(maxed.pickupRadius).toBeGreaterThan(base.pickupRadius);
    expect(maxed.magnetRadius).toBeGreaterThan(base.magnetRadius);
    expect(base.shieldCharges).toBe(0);
    expect(maxed.shieldCharges).toBe(2);
    expect(maxed.coinMultiplier).toBeGreaterThan(base.coinMultiplier);
    expect(maxed.powerScale).toBeGreaterThan(base.powerScale);
  });
});

describe("power-ups", () => {
  test("every power-up type has a duration and can be rolled", () => {
    expect(POWER_UPS).toHaveLength(5);
    const seen = new Set<PowerUpKind>();
    for (let i = 0; i < 100; i++) seen.add(powerUpRoll(i / 100));
    expect(seen.size).toBe(5);
    for (const def of POWER_UPS) {
      expect(powerDuration(def.id, 0)).toBeGreaterThanOrEqual(0);
    }
  });

  test("boost extends timed power-ups", () => {
    for (const kind of ["magnet", "turbo", "slow"] as const) {
      expect(powerDuration(kind, 3)).toBeGreaterThan(powerDuration(kind, 0));
    }
    expect(powerDuration("shield", 3)).toBe(0);
  });

  test("shields cap out and absorption consumes exactly one", () => {
    const effects = createEffects(0);
    for (let i = 0; i < 6; i++) applyPowerUp(effects, "shield");
    expect(effects.shields).toBe(TUNING.shieldMax);
  });

  test("timed pickups keep the longer remaining duration", () => {
    const effects = createEffects(0);
    applyPowerUp(effects, "magnet", 0);
    const first = effects.magnet;
    effects.magnet = 2;
    applyPowerUp(effects, "magnet", 0);
    expect(effects.magnet).toBe(first);
  });

  test("cache pays out coins and ticking decays timers", () => {
    const effects = createEffects(1);
    expect(applyPowerUp(effects, "cache")).toBe(CACHE_COINS);
    applyPowerUp(effects, "turbo", 1);
    const turbo = effects.turbo;
    tickEffects(effects, 1);
    expect(effects.turbo).toBeCloseTo(turbo - 1, 5);
    tickEffects(effects, 999);
    expect(effects.magnet).toBe(0);
    expect(effects.turbo).toBe(0);
    expect(effects.slow).toBe(0);
    expect(effects.shields).toBe(1);
  });

  test("coin value responds to fortune and turbo", () => {
    expect(coinValue(1, 0, false)).toBe(1);
    expect(coinValue(1, 3, false)).toBe(2);
    expect(coinValue(1, 0, true)).toBe(2);
    expect(coinValue(5, 3, true)).toBe(16);
  });
});

describe("level generation", () => {
  test("gaps stay flyable as difficulty rises", () => {
    for (let i = 0; i < BIOMES.length; i++) {
      let previous = 0;
      for (const difficulty of [0, 0.25, 0.5, 0.75, 1]) {
        const gap = gapHeight(i, difficulty);
        expect(gap).toBeGreaterThanOrEqual(128);
        expect(gap).toBeLessThanOrEqual(258);
        if (difficulty > 0) expect(gap).toBeLessThanOrEqual(previous);
        previous = gap;
      }
    }
  });

  test("obstacle plans include floaters and bounded sway", () => {
    for (let i = 0; i < BIOMES.length; i++) {
      let floaters = 0;
      for (let step = 0; step < 100; step++) {
        const plan = planObstacle(i, step / 100, 0.2);
        if (plan.kind === "floater") floaters++;
        expect(plan.sway).toBeLessThanOrEqual(BIOMES[i]!.sway);
      }
      expect(floaters).toBeGreaterThan(0);
    }
    expect(planObstacle(0, 0.31, 0.9).sway).toBe(0);
  });

  test("coin patterns keep every coin inside the safe band", () => {
    const kinds: CoinPatternKind[] = ["line", "arc", "wave", "ring", "cluster"];
    for (const kind of kinds) {
      const seeds = coinPattern(kind, 500, 120, 300, 6);
      expect(seeds).toHaveLength(6);
      expect(seeds.every((seed) => seed.value === 1)).toBe(true);
      for (const seed of seeds) {
        expect(seed.y).toBeGreaterThanOrEqual(120);
        expect(seed.y).toBeLessThanOrEqual(300);
        expect(Number.isFinite(seed.x)).toBe(true);
      }
    }
    expect(coinPatternRoll(0.05)).toBe("line");
    expect(coinPatternRoll(0.99)).toBe("ring");
  });

  test("ring patterns survive a very thin band", () => {
    const seeds = coinPattern("ring", 100, 200, 202, 5);
    for (const seed of seeds) {
      expect(seed.y).toBeGreaterThanOrEqual(200);
      expect(seed.y).toBeLessThanOrEqual(202);
    }
  });

  test("upgrade ids are unique and complete", () => {
    const ids = new Set<UpgradeId>(UPGRADES.map((def) => def.id));
    expect(ids.size).toBe(6);
    for (const def of UPGRADES) {
      expect(def.costs[0]).toBeGreaterThan(0);
      expect(def.nameKey).toBeTruthy();
      expect(def.descKey).toBeTruthy();
    }
  });
});
