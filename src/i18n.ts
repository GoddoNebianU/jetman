export type Lang = "en" | "zh";

interface Message {
  en: string;
  zh: string;
}

const messages = {
  "meta.title": { en: "JETMAN · Endless Jetpack Run", zh: "JETMAN · 无尽喷气飞行" },
  "meta.description": {
    en: "One-button jetpack glide across five hand-drawn biomes: collect coins, grab power-ups, and upgrade the craft in the hangar.",
    zh: "单键喷气滑翔街机：穿越五种手绘地貌，收集金币、拾取道具，在机库升级飞行器。",
  },
  "canvas.label": {
    en: "Jetpack flight scene: the craft flies forward automatically through gantry, meadow, glacier, desert, and night regions. Hold Space or press the screen to thrust, release to glide. Collect coins and power-ups, avoid the obstacles, and spend coins on hangar upgrades.",
    zh: "喷气飞行游戏画面：飞行器自动穿越吊装区、草甸、冰川、赤色台地和夜间空域。按住空格或画面喷气，松开滑翔。收集金币与道具，避开障碍，在机库用金币升级。",
  },
  "ui.language": { en: "Language", zh: "语言" },

  "hud.distance": { en: "DISTANCE / DIST", zh: "距离 / DIST" },
  "hud.airspeed": { en: "AIRSPEED", zh: "空速" },
  "hud.pause": { en: "Pause", zh: "暂停" },
  "hud.resume": { en: "Resume", zh: "继续" },
  "hud.soundOn": { en: "Sound on", zh: "声 开" },
  "hud.soundOff": { en: "Sound off", zh: "声 关" },
  "hud.pauseAria": { en: "Pause flight", zh: "暂停飞行" },
  "hud.resumeAria": { en: "Resume flight", zh: "继续飞行" },
  "hud.muteAria": { en: "Mute sound", zh: "关闭声音" },
  "hud.unmuteAria": { en: "Unmute sound", zh: "打开声音" },
  "hud.bank": { en: "BANK", zh: "库存" },
  "hud.coinsAria": { en: "Coins collected this flight", zh: "本局收集的金币" },

  "hint.keys": {
    en: "Hold <kbd>Space</kbd> / <kbd>↑</kbd> to thrust · fly through coins",
    zh: "按住 <kbd>空格</kbd> / <kbd>↑</kbd> 喷气 · 穿过金币",
  },
  "hint.touch": { en: "Hold the screen to thrust · fly through coins", zh: "按住画面喷气 · 穿过金币" },

  "keys.space": { en: "Space", zh: "空格" },
  "keys.release": { en: "Release", zh: "松开" },
  "keys.holdScreen": { en: "Hold screen", zh: "按住画面" },

  "ready.log": { en: "TEST LOG 08", zh: "试飞记录 08" },
  "ready.zone": { en: "ENDLESS / 5 BIOMES", zh: "无尽 / 5 种地貌" },
  "ready.subtitle": { en: "SINGLE-SEAT JETPACK", zh: "单兵喷气飞行器" },
  "ready.lede": {
    en: "The craft flies itself. Hold thrust to climb, release to glide. Fly the endless route through gantry, meadow, glacier, desert, and night, gathering coins and power-ups on the way. Spend the coins in the hangar; every upgrade stays with the craft.",
    zh: "飞行器自动向前。按住喷气抬升，松开后随重力滑翔。无尽航线依次穿过吊装区、草甸、冰川、赤色台地与夜间空域，沿途收集金币和道具。回到机库花掉金币，升级永久保留。",
  },
  "ready.thrust": { en: "Thrust (W / ↑ works too)", zh: "喷气（W / ↑ 亦可）" },
  "ready.touchThrust": { en: "Thrust", zh: "喷气" },
  "ready.glide": { en: "Glide", zh: "滑翔" },
  "ready.pause": { en: "Pause", zh: "暂停" },
  "ready.start": { en: "Start flight", zh: "开始飞行" },
  "ready.best": { en: "Best", zh: "最远记录" },
  "ready.none": { en: "None yet", zh: "尚无" },

  "shop.title": { en: "Hangar", zh: "机库" },
  "shop.lede": {
    en: "Collected coins buy permanent upgrades. Every level changes how the craft flies.",
    zh: "用收集的金币购买永久升级，每一级都会改变飞行手感。",
  },
  "shop.max": { en: "MAX", zh: "已满" },
  "shop.buyAria": {
    en: "Upgrade {name} to level {level} for {cost} coins",
    zh: "升级{name}到 {level} 级，花费 {cost} 金币",
  },
  "shop.maxAria": { en: "{name} is fully upgraded", zh: "{name}已升满级" },
  "shop.levelAria": { en: "{name} level {level} of {max}", zh: "{name} {level} 级，共 {max} 级" },
  "shop.poor": { en: "Not enough coins for that upgrade.", zh: "金币不足，无法升级。" },
  "shop.bought": {
    en: "{name} upgraded to level {level}.",
    zh: "{name}升级至 {level} 级。",
  },

  "upgrade.thrust.name": { en: "Jet nozzle", zh: "喷口" },
  "upgrade.thrust.desc": { en: "+10% thrust per level", zh: "每级推力 +10%" },
  "upgrade.glide.name": { en: "Glide vanes", zh: "滑翔翼" },
  "upgrade.glide.desc": { en: "Gravity -7% per level", zh: "每级重力 -7%" },
  "upgrade.magnet.name": { en: "Salvage magnet", zh: "回收磁铁" },
  "upgrade.magnet.desc": { en: "+10 px pickup and +26 px magnet field", zh: "拾取 +10 px，磁吸 +26 px" },
  "upgrade.hull.name": { en: "Hull plating", zh: "机身装甲" },
  "upgrade.hull.desc": { en: "Start each flight with a shield; two at max", zh: "起飞自带护盾，满级两个" },
  "upgrade.fortune.name": { en: "Coin assay", zh: "金币鉴定" },
  "upgrade.fortune.desc": { en: "+20% coin value per level", zh: "每级金币价值 +20%" },
  "upgrade.boost.name": { en: "Power coupler", zh: "能量耦合" },
  "upgrade.boost.desc": { en: "+25% power-up duration per level", zh: "每级道具时长 +25%" },

  "power.shield.name": { en: "Shield", zh: "护盾" },
  "power.shield.short": { en: "SHIELD", zh: "护盾" },
  "power.magnet.name": { en: "Magnet", zh: "磁铁" },
  "power.magnet.short": { en: "MAGNET", zh: "磁铁" },
  "power.turbo.name": { en: "Turbo", zh: "涡轮加速" },
  "power.turbo.short": { en: "TURBO", zh: "加速" },
  "power.slow.name": { en: "Slow time", zh: "缓时" },
  "power.slow.short": { en: "SLOW", zh: "缓时" },
  "power.cache.name": { en: "Coin cache", zh: "金币箱" },
  "power.cache.short": { en: "CACHE", zh: "金币" },

  "region.gantry": { en: "GANTRY ZONE", zh: "吊装区" },
  "region.meadow": { en: "MEADOW RIDGE", zh: "草甸山脊" },
  "region.glacier": { en: "GLACIER PASS", zh: "冰川隘口" },
  "region.desert": { en: "RED MESA", zh: "赤色台地" },
  "region.night": { en: "NIGHT DRIFT", zh: "夜航" },
  "region.label": { en: "REGION {n}", zh: "区域 {n}" },

  "pause.log": { en: "FLIGHT HOLD", zh: "飞行保持" },
  "pause.zone": { en: "IN FLIGHT", zh: "飞行中" },
  "pause.title": { en: "Paused", zh: "已暂停" },
  "pause.lede": {
    en: "Altitude and distance are frozen. Resume from the same spot.",
    zh: "高度与距离已冻结。继续时从原位置接着滑翔。",
  },
  "pause.resume": { en: "Resume flight", zh: "继续飞行" },
  "pause.restart": { en: "Restart", zh: "重新开始" },
  "pause.hangar": { en: "Abandon to hangar", zh: "放弃并返回机库" },
  "pause.hint": { en: "Press P to resume", zh: "按 P 继续" },

  "over.log": { en: "TEST LOG 08", zh: "试飞记录 08" },
  "over.signal": { en: "TERMINATED", zh: "终止" },
  "over.title": { en: "Flight terminated", zh: "飞行终止" },
  "over.cause.ceiling": { en: "Hit the ceiling", zh: "撞上天顶" },
  "over.cause.ground": { en: "Hit the ground", zh: "触地" },
  "over.cause.beam": { en: "Struck an obstacle", zh: "撞上障碍" },
  "over.best": { en: "Best {m} m", zh: "历史最远 {m} m" },
  "over.record": { en: "New best {m} m", zh: "最远记录 {m} m" },
  "over.newBest": { en: "NEW BEST", zh: "新纪录" },
  "over.flyAgain": { en: "Fly again", zh: "再飞一次" },
  "over.spaceHint": { en: "Space works too", zh: "空格亦可" },
  "over.coins": { en: "Coins this flight", zh: "本局金币" },
  "over.bank": { en: "Bank", zh: "库存" },
  "over.hangar": { en: "Hangar", zh: "机库" },

  "announce.ready": {
    en: "Flight standing by. Hold thrust or the screen to launch.",
    zh: "飞行待命。按住喷气键或画面起飞。",
  },
  "announce.pause": {
    en: "Paused. Press P or the resume button to continue.",
    zh: "已暂停。按 P 或继续飞行按钮恢复。",
  },
  "announce.resume": { en: "Flight resumed.", zh: "继续飞行。" },
  "announce.over": {
    en: "Flight terminated at {m} meters, {cause}. Press fly again or space to retry.",
    zh: "飞行终止，飞行 {m} 米，{cause}。按再飞一次按钮或空格重试。",
  },
  "announce.overRecord": {
    en: "Flight terminated at {m} meters, a new record, {cause}. Press fly again or space to retry.",
    zh: "飞行终止，飞行 {m} 米，新纪录，{cause}。按再飞一次按钮或空格重试。",
  },
  "announce.region": { en: "Entering {name}, region {n}.", zh: "进入第 {n} 区，{name}。" },
  "announce.power": { en: "Picked up {name}.", zh: "拾取{name}。" },
  "announce.shieldBreak": { en: "Shield absorbed the impact.", zh: "护盾抵挡了撞击。" },
  "announce.soundOff": { en: "Sound off.", zh: "声音已关闭。" },
  "announce.soundOn": { en: "Sound on.", zh: "声音已打开。" },
  "announce.language": { en: "Language: English.", zh: "语言：中文。" },
} satisfies Record<string, Message>;

export type MessageKey = keyof typeof messages;

const STORAGE_KEY = "jetman.lang";
const listeners = new Set<(lang: Lang) => void>();
let current: Lang = readLang();

function readLang(): Lang {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "zh" ? "zh" : "en";
  } catch {
    return "en";
  }
}

function writeLang(lang: Lang): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // Language still applies for this session when storage is unavailable.
  }
}

function isMessageKey(value: string | undefined): value is MessageKey {
  return value !== undefined && value in messages;
}

export function getLang(): Lang {
  return current;
}

export function t(key: MessageKey, values?: Record<string, string | number>): string {
  let text: string = messages[key][current];
  if (!values) return text;
  for (const [name, value] of Object.entries(values)) {
    text = text.replaceAll(`{${name}}`, String(value));
  }
  return text;
}

function applyStaticText(): void {
  document.title = t("meta.title");
  document.documentElement.lang = current === "zh" ? "zh-CN" : "en";

  for (const element of document.querySelectorAll<HTMLElement>("[data-i18n]")) {
    const key = element.dataset.i18n;
    if (isMessageKey(key)) element.textContent = t(key);
  }

  for (const element of document.querySelectorAll<HTMLElement>("[data-i18n-html]")) {
    const key = element.dataset.i18nHtml;
    if (isMessageKey(key)) element.innerHTML = t(key);
  }

  for (const element of document.querySelectorAll<HTMLElement>("[data-i18n-aria-label]")) {
    const key = element.dataset.i18nAriaLabel;
    if (isMessageKey(key)) element.setAttribute("aria-label", t(key));
  }

  for (const element of document.querySelectorAll<HTMLMetaElement>("meta[data-i18n-content]")) {
    const key = element.dataset.i18nContent;
    if (isMessageKey(key)) element.setAttribute("content", t(key));
  }

  for (const button of document.querySelectorAll<HTMLButtonElement>("[data-lang]")) {
    button.setAttribute("aria-pressed", String(button.dataset.lang === current));
  }
}

export function setLang(next: Lang): void {
  if (next !== current) {
    current = next;
    writeLang(current);
  }
  applyStaticText();
  for (const listener of listeners) listener(current);
}

export function onLanguageChange(listener: (lang: Lang) => void): void {
  listeners.add(listener);
}

export function initI18n(): void {
  applyStaticText();
}
