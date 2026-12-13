export type Lang = "en" | "zh";

interface Message {
  en: string;
  zh: string;
}

const messages = {
  "meta.title": { en: "JETMAN · Jetpack Test Flight", zh: "JETMAN · 单兵喷气试飞" },
  "meta.description": {
    en: "A one-button jetpack glide arcade game with procedural gantries and synthesized audio.",
    zh: "一个单键喷气滑翔街机游戏，吊装区与音效全部程序化生成。",
  },
  "canvas.label": {
    en: "Jetpack flight scene: the craft flies forward automatically. Hold Space or press the screen to thrust, release to glide through the gaps between gantry beams.",
    zh: "喷气飞行游戏画面：飞行器自动前进，按住空格或画面喷气抬升，松开滑翔，穿过吊装闸架之间的缝隙。",
  },
  "ui.language": { en: "Language", zh: "语言" },

  "hud.distance": { en: "DISTANCE / DIST", zh: "距离 / DIST" },
  "hud.airspeed": { en: "AIRSPEED", zh: "空速" },
  "hud.pause": { en: "Pause", zh: "暂停" },
  "hud.resume": { en: "Resume", zh: "继续" },
  "hud.soundOn": { en: "Sound on", zh: "声 开" },
  "hud.soundOff": { en: "Sound off", zh: "声 关" },
  "hud.pauseAria": { en: "Pause test flight", zh: "暂停试飞" },
  "hud.resumeAria": { en: "Resume test flight", zh: "继续试飞" },
  "hud.muteAria": { en: "Mute sound", zh: "关闭声音" },
  "hud.unmuteAria": { en: "Unmute sound", zh: "打开声音" },

  "hint.keys": {
    en: "Hold <kbd>Space</kbd> / <kbd>↑</kbd> or the screen to thrust",
    zh: "按住 <kbd>空格</kbd> / <kbd>↑</kbd> 或画面喷气",
  },
  "hint.touch": { en: "Hold the screen to thrust", zh: "按住画面喷气" },

  "keys.space": { en: "Space", zh: "空格" },
  "keys.release": { en: "Release", zh: "松开" },
  "keys.holdScreen": { en: "Hold screen", zh: "按住画面" },

  "ready.log": { en: "TEST LOG 07", zh: "试飞记录 07" },
  "ready.zone": { en: "GANTRY ZONE / DAY", zh: "吊装区 / 日间" },
  "ready.subtitle": { en: "SINGLE-SEAT JETPACK", zh: "单兵喷气飞行器" },
  "ready.lede": {
    en: "The craft flies itself. Hold thrust to climb, release to glide under gravity. Thread the gaps between the gantry beams — don't hit the steel, the ceiling, or the ground. Clear 1,000 m to complete the route.",
    zh: "飞行器自动向前。按住喷气抬升，松开后随重力滑翔。穿过闸架之间的缝隙，别碰钢梁、天顶或地面。飞满 1,000 m 即完成航线。",
  },
  "ready.thrust": { en: "Thrust (W / ↑ works too)", zh: "喷气（W / ↑ 亦可）" },
  "ready.touchThrust": { en: "Thrust", zh: "喷气" },
  "ready.glide": { en: "Glide", zh: "滑翔" },
  "ready.pause": { en: "Pause", zh: "暂停" },
  "ready.start": { en: "Start flight", zh: "开始试飞" },
  "ready.best": { en: "Best", zh: "最远记录" },
  "ready.none": { en: "None yet", zh: "尚无" },
  "ready.schematicAria": {
    en: "Schematic: the craft threads the gap between two gantry beams.",
    zh: "示意图：飞行器从左侧穿过闸架中间的空隙。",
  },

  "pause.log": { en: "FLIGHT HOLD", zh: "试飞保持" },
  "pause.zone": { en: "GANTRY ZONE", zh: "吊装区" },
  "pause.title": { en: "Paused", zh: "已暂停" },
  "pause.lede": {
    en: "Altitude and distance are frozen. Resume from the same spot.",
    zh: "高度与距离已冻结。继续时从原位置接着滑翔。",
  },
  "pause.resume": { en: "Resume flight", zh: "继续试飞" },
  "pause.restart": { en: "Restart", zh: "重新开始" },
  "pause.hint": { en: "Press P to resume", zh: "按 P 继续" },

  "over.log": { en: "TEST LOG 07", zh: "试飞记录 07" },
  "over.signal": { en: "TERMINATED", zh: "终止" },
  "over.title": { en: "Flight terminated", zh: "试飞终止" },
  "over.cause.ceiling": { en: "Hit the ceiling", zh: "撞上天顶" },
  "over.cause.ground": { en: "Hit the ground", zh: "触地" },
  "over.cause.beam": { en: "Hit a gantry beam", zh: "撞上吊装梁" },
  "over.best": { en: "Best {m} m", zh: "历史最远 {m} m" },
  "over.record": { en: "New best {m} m", zh: "最远记录 {m} m" },
  "over.newBest": { en: "NEW BEST", zh: "新纪录" },
  "over.flyAgain": { en: "Fly again", zh: "重新试飞" },
  "over.spaceHint": { en: "Space works too", zh: "空格亦可" },

  "won.log": { en: "TEST LOG 07", zh: "试飞记录 07" },
  "won.signal": { en: "COMPLETE", zh: "完成" },
  "won.title": { en: "Flight complete", zh: "试飞完成" },
  "won.lede": { en: "You cleared the 1,000 m test route.", zh: "你飞完了 1,000 m 试飞航线。" },
  "won.flyAgain": { en: "Fly again", zh: "再飞一次" },
  "won.spaceHint": { en: "Space works too", zh: "空格亦可" },

  "announce.ready": {
    en: "Flight standing by. Hold thrust or the screen to launch.",
    zh: "试飞待命。按住喷气键或画面起飞。",
  },
  "announce.pause": {
    en: "Paused. Press P or the resume button to continue.",
    zh: "已暂停。按 P 或继续试飞按钮恢复。",
  },
  "announce.resume": { en: "Flight resumed.", zh: "继续试飞。" },
  "announce.over": {
    en: "Flight terminated at {m} meters, {cause}. Press fly again or space to retry.",
    zh: "试飞终止，飞行 {m} 米，{cause}。按重新试飞按钮或空格再试。",
  },
  "announce.overRecord": {
    en: "Flight terminated at {m} meters, a new record, {cause}. Press fly again or space to retry.",
    zh: "试飞终止，飞行 {m} 米，新纪录，{cause}。按重新试飞按钮或空格再试。",
  },
  "announce.won": {
    en: "Flight complete at {m} meters. Press fly again or space to fly again.",
    zh: "试飞完成，飞行 {m} 米。按再飞一次按钮或空格重新开始。",
  },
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
