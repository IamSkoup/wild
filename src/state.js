const $ = (s) => document.querySelector(s),
  V = (...a) => new T.Vector3(...a);
const STAMINA = 300;
const creative = () => world?.level === 3;
const controls = {
  fly: ["Креатив · полёт", "KeyV"],
  catalog: ["Креатив · ресурсы", "KeyI"],
  up: ["Вперёд", "KeyW"],
  back: ["Назад", "KeyS"],
  left: ["Влево", "KeyA"],
  right: ["Вправо", "KeyD"],
  run: ["Бег", "ShiftLeft"],
  duck: ["Присесть", "ControlLeft"],
  jump: ["Прыжок", "Space"],
  use: ["Действие", "KeyE"],
  bag: ["Рюкзак", "Tab"],
  build: ["Постройки", "KeyB"],
  craft: ["Создание", "KeyC"],
  lamp: ["Фонарь", "KeyF"],
  rotate: ["Повернуть", "KeyR"],
  manage: ["Управление постройкой", "KeyX"],
  drop: ["Положить груз", "KeyG"],
  rest: ["Отдых", "KeyZ"],
  hud: ["Интерфейс", "KeyH"],
  photo: ["Снимок", "KeyP"],
  snap: ["Привязка", "KeyQ"],
};
for (let i = 1; i <= 8; i++) controls["slot" + i] = ["Ячейка " + i, "Digit" + i];
const defaults = Object.fromEntries(Object.entries(controls).map(([k, v]) => [k, v[1]]));
const presets = [
  { scale: 0.62, texture: 1, shadow: 0, range: 74, density: 0.55, water: 0, rays: 0, aa: 0 },
  { scale: 0.8, texture: 2, shadow: 1, range: 104, density: 0.78, water: 1, rays: 0.55, aa: 0 },
  { scale: 1, texture: 4, shadow: 2, range: 140, density: 1, water: 1, rays: 0.82, aa: 1 },
  { scale: 1.15, texture: 8, shadow: 3, range: 196, density: 1.35, water: 2, rays: 1, aa: 1 },
];
let settings = {
  ...presets[2],
  preset: 2,
  fps: 60,
  mouse: 1,
  fov: 73,
  bob: 0.55,
  fx: 0.8,
  volume: 0.64,
  nature: 0.82,
  actions: 0.78,
  fauna: 0.7,
  day: 90,
  keys: { ...defaults },
  ...JSON.parse(localStorage.getItem("wk-options") || "{}"),
};
for (const [action, code] of Object.entries(defaults))
  if (!settings.keys[action])
    settings.keys[action] = Object.values(settings.keys).includes(code)
      ? ["KeyJ", "KeyK", "KeyL", "KeyU", "KeyY", "KeyM"].find((c) => !Object.values(settings.keys).includes(c))
      : code;
const saveSettings = () => localStorage.setItem("wk-options", JSON.stringify(settings));
const difficulties = ["Исследователь", "Выживание", "Дикая природа", "Креатив"];
const weatherNames = [
  "Ясно",
  "Переменная облачность",
  "Пасмурно",
  "Морось",
  "Дождь",
  "Ливень",
  "Гроза",
  "Туман",
  "Сильный ветер",
];
const weatherList = [
  [0, 0, 0.16, 0],
  [0.29, 0, 0.34, 0.05],
  [0.76, 0, 0.4, 0.11],
  [0.78, 0.18, 0.28, 0.25],
  [0.88, 0.48, 0.6, 0.3],
  [0.97, 0.98, 0.85, 0.48],
  [1, 0.87, 1, 0.49],
  [0.51, 0, 0.14, 1],
  [0.53, 0, 1, 0.15],
];
let survivalSave, creativeSave;
let world,
  player,
  stats,
  saved,
  db,
  screenMode = "loading",
  previous = "home",
  selected = 0,
  storage = null,
  task = null,
  ghost = null,
  focusObj = null,
  activeItem = "",
  keys = {},
  safePoint = { ...start },
  trial = null,
  dead = false,
  bindKey = "",
  hiddenHUD = false,
  now = 0,
  frame = 0;
function makeWorld(level = 1, preview = false) {
  let w = {
    level,
    seed: preview ? 879 : floor(Math.random() * 9e6),
    minutes: 456,
    elapsed: 0,
    weather: 0,
    changeAt: 550,
    cloud: 0.04,
    rain: 0,
    wind: 0.24,
    mist: 0.05,
    wet: 0.05,
    door: false,
    gone: {},
    builds: [],
    drops: [],
    animals: [],
    visited: {},
    tracks: [],
    uid: 0,
    player: {
      ...start,
      y: elevation(start.x, start.z),
      hp: 100,
      food: 87,
      water: 82,
      st: STAMINA,
      staminaCap: STAMINA,
      flying: false,
      perch: null,
      tired: 6,
      temp: 36.6,
      wet: 0,
      injury: "",
      injuryTime: 0,
      inv: [],
      belt: ["water", "bread", "bandage", "apple", "watch", "", "", ""],
      gear: {},
      load: null,
      light: false,
      charge: 0,
    },
    stats: { distance: 0, max: 0, picked: 0, harvest: 0, built: 0, eaten: 0, hunt: {}, nights: 0 },
  };
  w.player.inv = ["water", "bread", "bandage", "watch", "stick", "stone", "fiber", "cloth"].map((t, i) => ({
    t,
    n: [1, 1, 1, 1, 4, 3, 3, 2][i],
    q: 100,
  }));
  if (level === 3) Object.assign(w.player, { food: 100, water: 100, tired: 0, charge: 720 });
  if (level === 0)
    w.player.inv.push({ t: "pack", n: 1, q: 100 }, { t: "rope", n: 3, q: 100 }, { t: "kit", n: 1, q: 100 });
  return w;
}
function activate(w) {
  world = w;
  player = w.player;
  if (player.staminaCap !== STAMINA) {
    player.st = clamp(player.st / (player.staminaCap || 100)) * STAMINA;
    player.staminaCap = STAMINA;
  }
  stats = w.stats;
  safePoint = { ...player };
  task = trial = storage = null;
  keys = {};
  activeItem = "";
  dead = false;
  selected = 0;
}
activate(makeWorld(1, true));
function openDB() {
  return new Promise((resolve) => {
    let req = indexedDB.open("KapaniForest1", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("forest");
    req.onerror = () => resolve(null);
    req.onsuccess = () => {
      db = req.result;
      let tx = db.transaction("forest"),
        os = tx.objectStore("forest");
      let run = os.get("run"),
        free = os.get("creative");
      tx.oncomplete = () => {
        survivalSave = run.result;
        creativeSave = free.result;
        resolve();
      };
      tx.onabort = () => resolve();
    };
  });
}
function persist(w) {
  let free = (w || world).level === 3,
    key = free ? "creative" : "run",
    backup = free ? "wk-creative-backup" : "wk-backup";
  saved = w ? structuredClone(w) : null;
  if (free) creativeSave = saved;
  else survivalSave = saved;
  if (!saved) saved = creativeSave || survivalSave;
  localStorage.setItem("wk-recent", saved?.level === 3 ? "creative" : "run");
  if (!db) {
    localStorage.setItem(backup, JSON.stringify(w));
    return;
  }
  let tx = db.transaction("forest", "readwrite"),
    os = tx.objectStore("forest");
  if (w) os.put(w, key);
  else os.delete(key);
  tx.onabort = () => {
    localStorage.setItem(backup, JSON.stringify(w));
    toast("Создана резервная копия в браузере");
  };
  tx.oncomplete = () => localStorage.removeItem(backup);
}
function save() {
  if (!dead && playing) {
    persist(world);
    $("#save").classList.add("lit");
    setTimeout(() => $("#save").classList.remove("lit"), 1100);
  }
}
let playing = false,
  records = JSON.parse(localStorage.getItem("wk-records") || "[]");
const clockString = () =>
  [floor(world.minutes / 60) % 24, floor(world.minutes) % 60].map((n) => ("0" + n).slice(-2)).join(":");
const id = () => ++world.uid;
const daylight = () => smooth(-0.18, 0.27, sin((world.minutes / 720 - 0.25) * PI));
const keyLabel = (k) =>
  settings.keys[k]
    ?.replace("ArrowLeft", "←")
    .replace("ArrowRight", "→")
    .replace("ArrowDown", "↓")
    .replace("ArrowUp", "↑")
    .replace("Key", "")
    .replace("Digit", "")
    .replace("Left", "")
    .replace("Control", "Ctrl")
    .replace("Space", "Пробел")
    .toUpperCase();
function toast(s) {
  const n = $("#toast");
  n.textContent = s;
  n.style.opacity = 1;
  clearTimeout(toast.delay);
  toast.delay = setTimeout(() => (n.style.opacity = 0), 2800);
}
