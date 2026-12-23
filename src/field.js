// All persistent data belongs to the world or to an item stack. No scene objects in saves.
const skillNames = {
  mining: "Добыча",
  building: "Строительство",
  fishing: "Рыбалка",
  cooking: "Кулинария",
  craft: "Ремесло",
  mechanics: "Механика",
  gather: "Собирательство",
  explore: "Исследование",
};
const rank = (k) => min(5, floor(sqrt((world.skills[k] || 0) / 5)));
function learn(k, n = 1) {
  if (creative()) return;
  let old = rank(k);
  world.skills[k] = (world.skills[k] || 0) + n;
  if (rank(k) > old) toast(skillNames[k] + " · ступень " + rank(k));
}
function award(key, title, reward = 2) {
  if (world.awards[key] || creative()) return;
  world.awards[key] = title;
  world.wallet += reward;
  toast(title + " · +" + reward + " ◆");
}
function validField(w) {
  const natural = (n) => Number.isSafeInteger(n) && n >= 0;
  return (
    natural(w.wallet ?? 0) &&
    Object.values(w.skills || {}).every(natural) &&
    (w.niva?.winterKit == null || typeof w.niva.winterKit === "boolean") &&
    (w.niva?.canMax == null || [10, 20].includes(w.niva.canMax)) &&
    Object.keys(w.book.minerals || {}).every((t) => Object.hasOwn(items, t)) &&
    Object.values(w.damageMap || {}).every((q) => natural(q) && q < 4) &&
    (!w.windfall ||
      (w.windfall.length <= 6 &&
        w.windfall.every((b) => [b.x, b.z, b.y, b.a].every(Number.isFinite) && inside(b.x, b.z)))) &&
    Object.values(w.shop?.stock || {}).every(natural) &&
    (!w.shop?.order || Object.hasOwn(contracts, w.shop.order)) &&
    (w.pin == null || (Number.isInteger(w.pin) && w.pin >= -1 && w.pin < recipes.length)) &&
    [
      w.player.comfort,
      w.player.air,
      w.outside,
      ...w.builds.flatMap((b) => [b.water, b.growth, b.fuel]),
    ].every((v) => v == null || Number.isFinite(v))
  );
}
const toolsById = {},
  toolKinds = {
    axe: ["Топор", "Валка деревьев", 1.3, 5],
    pick: ["Кирка", "Камень и рудные жилы", 1.75, 5.5],
    spade: ["Лопата", "Песок, глина и почва", 1.1, 3],
    hammer: ["Молоток", "Ускоряет строительство в руках", 0.84, 1.4],
    saw: ["Пила", "Валка и распиловка брёвен", 0.9, 4.2],
    rod: ["Удочка", "Ловля с берега и с причала", 0.42, 6],
    wrench: ["Гаечный ключ", "Обслуживание Нивы", 0.54, 3],
  };
const grades = ["Походный", "Каменный", "Стальной", "Улучшенный"];
function register(t, name, w, desc) {
  items[t] = { name, w, desc };
}
for (let [t, name, w, desc] of [
  ["flint", "Кремень", 0.17, "Сколы на валунах. Для каменных инструментов."],
  ["wood", "Брус", 1.2, "Распиленное бревно. Для каркасов и мебели."],
  ["sand", "Песок", 0.35, "На пляжах и у ручья. Для стекла."],
  ["clay", "Глина", 0.4, "У воды и в оврагах. Для кладки печи."],
  ["soil", "Плодородная земля", 0.6, "Основа грядки."],
  ["coal", "Каменный уголь", 0.27, "Топливо для плавки и отопления."],
  ["quartz", "Кварц", 0.23, "Белые жилы в камне. Для мастерской."],
  ["crystal", "Кристалл кварцита", 0.05, "Отнесите в лавку. Можно зачислить на счёт прямо из рюкзака."],
  ["gem", "Уральский самоцвет", 0.1, "Редкая находка из глубины штольни."],
  ["scrap", "Металлолом", 0.31, "В старых постройках и на обочинах."],
  ["rubber", "Резина", 0.25, "Из старых покрышек. Для рукоятей и запчастей."],
  ["pane", "Лист стекла", 0.44, "Остекление и фонари."],
  ["lining", "Утеплитель", 0.45, "Выберите стену и нажмите клавишу осмотра."],
  ["parka", "Тёплая куртка", 1.25, "Вощёная ткань с подкладкой. Сильнее греет в мороз."],
  ["seed", "Семена овощей", 0.02, "Посев на влажной грядке."],
  ["veg", "Корнеплоды", 0.19, "Можно съесть или сварить похлёбку."],
  ["pike", "Щука", 1.1, "У камыша, на рассвете. Ценится в лавке."],
  ["bream", "Лещ", 0.67, "Чаще клюёт вечером и с берега."],
  ["fuel", "Бензин · 5 л", 4, "Используйте у припаркованной Нивы."],
  [
    "jerry",
    "Канистра для бензина · 10 л",
    1.8,
    "Установите на Ниву. Увеличивает запас топлива в багажнике с 10 до 20 л. Купленный бензин сверх объёма бака уйдёт в канистру.",
  ],
  [
    "winterKit",
    "Комплект цепей",
    3.4,
    "Установите у Нивы. Повышает сцепление на снегу и льду. Летом хранится в багажнике.",
  ],
  ["lube", "Моторное масло", 0.91, "Пополняет запас масла в двигателе Нивы."],
  ["repairKit", "Ремкомплект", 1.4, "Устраняет повреждения Нивы на стоянке."],
  ["carPart", "Запчасти Нивы", 1.2, "Снижают износ двигателя."],
  ["accu", "Аккумулятор", 6, "Восстанавливает питание автомобиля."],
  ["relic", "Часы обходчика", 0.18, "Остановились в половине шестого. На крышке номер лесного квартала."],
  ["token", "Памятный пистолет", 0.3, "Коллекционная миниатюра из лесничества. Предмет для витрины."],
  ["rounds", "Макеты патронов", 0.09, "Коллекционная коробка для витрины."],
  ["parcel", "Почтовый тюк", 4.8, "Доставьте из лавки на склад на Ниве."],
  ["boots", "Бахилы лесника", 0.72, "Снижают потери сил на мокрой земле. Только в лавке."],
])
  register(t, name, w, desc);
const ores = {
  copper: ["Медная руда", "Медь", 0xd47a49, 1],
  iron: ["Железная руда", "Железо", 0x99472d, 1],
  silver: ["Серебряная руда", "Серебро", 0xe1f1ee, 2],
  gold: ["Золотая руда", "Золото", 0xffbf31, 2],
};
for (let [k, [name, bar]] of Object.entries(ores)) {
  register(k + "Ore", name, 0.55, "Переплавьте в печи с углём.");
  register(k, bar + " · слиток", 0.8, "Очищенный металл. Заготовка для мастерской и обмена.");
  recipes.push([k, 1, { [k + "Ore"]: 2, coal: 1 }, 12, "Плавка", "stove"]);
}
Object.assign(parts.tire, { rubber: 3 });
parts.wood = { slat: 4 };
parts.scrap = { metal: 1 };
wearable.push("parka", "boots");
Object.assign(perish, { pike: 810, bream: 900, veg: 3400 });
foodValue.veg = [14, 6];
recipes.push(
  ["wood", 3, { log: 1 }, 10, "Материалы", "table", "saw"],
  ["glass", 1, { sand: 2 }, 8, "Плавка", "stove"],
  ["pane", 2, { sand: 3, quartz: 1 }, 10, "Плавка", "stove"],
  ["lining", 2, { bark: 2, cloth: 1, fiber: 3 }, 7, "Дом", "table"],
  ["cloth", 1, { fiber: 5 }, 6, "Материалы"],
  ["metal", 3, { iron: 1 }, 6, "Материалы", "table"],
  ["parka", 1, { lining: 2, cloth: 3, rope: 1 }, 16, "Снаряжение", "workshop", null, ["craft", 1]],
  ["repairKit", 1, { metal: 3, rubber: 1, copper: 1 }, 13, "Автомобиль", "table"],
  ["carPart", 1, { iron: 1, copper: 1, rubber: 1 }, 12, "Автомобиль", "workshop", null, ["mechanics", 1]],
  ["winterKit", 1, { iron: 2, metal: 3, rubber: 1 }, 18, "Автомобиль", "workshop", null, ["mechanics", 1]],
  ["seed", 2, { veg: 1 }, 2, "Огород"],
  ["seed", 1, { fiber: 3, berry: 1 }, 4, "Огород"],
  ...["pike", "bream", "veg"].map((t) => [
    "meal",
    t === "pike" ? 3 : 2,
    { [t]: 1, water: 1 },
    7,
    "Еда",
    "fire",
  ]),
  ["meal", 4, { veg: 2, meat: 1, water: 1 }, 9, "Еда", "fire", null, ["cooking", 1]],
  ["slat", 6, { wood: 1 }, 4, "Материалы", "table", "saw", ["building", 1]],
);
for (let [kind, [name, use, mass, time]] of Object.entries(toolKinds)) {
  for (let tier = 0; tier < 4; tier++) {
    let t = kind + tier,
      suffix = name.endsWith("а") ? "ая" : "ый";
    let label = [
      suffix === "ая" ? "Примитивная" : "Примитивный",
      ...grades.slice(1).map((x) => x.slice(0, -2) + suffix),
    ][tier];
    register(
      t,
      label + " " + name.toLowerCase(),
      +(mass * [0.83, 1.15, 1, 0.88][tier]).toFixed(2),
      use + ". Ступень " + (tier + 1) + " из 4. Ремонт на верстаке.",
    );
    toolsById[t] = { kind, tier, speed: [1, 1.32, 1.78, 2.3][tier], time, life: [80, 130, 210, 360][tier] };
    let cost = [
      { stick: 2, stone: 1, fiber: 1 },
      { stick: 2, flint: 2, rope: 1 },
      { iron: 2, copper: 1, stick: 1 },
      { iron: 2, silver: 1, gold: 1, rubber: 1 },
    ][tier];
    recipes.push([
      t,
      1,
      cost,
      [4, 8, 14, 21][tier],
      "Инструменты",
      ["", "table", "table", "workshop"][tier],
      null,
      tier === 3 ? ["craft", 2] : null,
    ]);
  }
}
const heldTool = () => !player.load && toolsById[activeItem];
function toolStack(t = activeItem) {
  return (
    player.inv.find((o) => o?.t === t && o === equippedTool) ||
    player.inv.find((o) => o?.t === t && o.q > 0)
  );
}
let equippedTool = null;
function wearTool(o, amount = 1) {
  if (!o || creative()) return;
  o.q = max(0, o.q - (amount * 100 * [0.54, 1, 1.35][world.level]) / toolsById[o.t].life);
  if (o.q === 0) {
    activeItem = "";
    toast("Инструмент сломан · ремонт на верстаке");
  }
}
function mend(i) {
  let o = player.inv[i];
  if (!o || !toolsById[o.t] || o.q >= 100 || !atStation("table")) return;
  let cost = toolsById[o.t].tier >= 2 ? { metal: 1 } : { stone: 1 };
  if (!creative() && !pay(cost)) return toast("Не хватает материалов");
  o.q = 100;
  learn("craft");
  sound("dug_metal");
  inventory();
}
function atStation(t) {
  return (
    !t ||
    nearBuild(t) ||
    (t === "table" && nearBuild("workshop")) ||
    (t === "fire" && (nearBuild("campfire") || nearBuild("stove")))
  );
}
function canCraft(i) {
  const [t, n, c, d, cat, station, tool, req] = recipes[i];
  if (creative()) return "";
  if (req && rank(req[0]) < req[1]) return skillNames[req[0]] + " · ступень " + req[1];
  if (!atStation(station)) return "Нужен объект рядом · " + plans[station][0];
  if (tool === true && !count("kit")) return "Нужен набор инструментов";
  if (tool === "saw" && !player.inv.some((o) => toolsById[o?.t]?.kind === "saw" && o.q > 0))
    return "Нужна пила";
  if (Object.entries(c).some(([k, v]) => count(k) < v)) return "Не хватает материалов";
  return "";
}
