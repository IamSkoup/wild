const items = {};
for (let line of `stick|Сухая ветка|0.28|Древесина для лагеря.
twig|Хворост|0.18|Можно разобрать на короткие ветки.
log|Бревно|12|Тяжёлый груз. Используется в строительстве и на верстаке.
stone|Камень|0.47|Для основания очага и фундамента.
bark|Кора|0.08|Сырьё для утепления.
leaf|Сухая листва|0.03|Для мягкой подстилки.
fiber|Пучок травы|0.09|Волокно для плетения.
apple|Яблоко|0.19|Свежее, сочное. Восстанавливает сытость и немного утоляет жажду.
berry|Ягоды|0.1|Горсть лесных ягод.
mush|Грибы|0.16|Ингредиент для блюда у очага.
cone|Шишка|0.08|Можно разобрать на кору.
bottle|Пустая бутылка|0.05|У воды можно наполнить.
glass|Стеклянная бутылка|0.34|Ёмкость для воды.
canister|Канистра для воды|0.65|Запас для трёх порций воды.
tire|Покрышка|7|Тяжёлый груз. Разбирается на детали.
pallet|Поддон|9|Можно разобрать на доски через рюкзак.
board|Доска|3|Длинномер. Можно разобрать на рейки.
slat|Рейка|0.53|Заготовка для стен и мебели.
metal|Металлическая деталь|0.25|Для дверей и снаряжения.
rope|Верёвка|0.19|Связывает деревянные детали.
cloth|Ткань|0.12|Для ремонта снаряжения и повязок.
bag|Плотный пакет|0.04|Можно разобрать на материал.
tin|Консервы|0.4|Длительное хранение. Хорошо насыщают.
bread|Сухари|0.16|Походная еда. Усиливает жажду.
water|Питьевая вода|0.57|Качество 100% · После питья останется бутылка.
dirty|Сырая вода|0.57|Качество 30% · Можно обработать у очага.
pack|Туристический рюкзак|1.1|Добавляет 12 ячеек и 13 кг к пределу переноски.
pouch|Сумка|0.4|Добавляет 4 ячейки и 4 кг к пределу переноски.
coat|Куртка|0.9|Защита от ветра, дождя и холода.
battery|Батарейки|0.09|Одного комплекта хватает на 12 минут света.
torch|Фонарик|0.31|Запас света в темноте. Питание от батареек.
watch|Часы|0.06|Показывают время суток.
compass|Компас|0.09|Красная стрелка указывает на север.
kit|Набор инструментов|1.3|Нужен для обработки древесины и металла.
med|Аптечка|0.45|Лечит травмы и возвращает 55 здоровья.
bandage|Повязка|0.08|Возвращает 18 здоровья, сокращает срок травмы.
paper|Старая газета|0.02|«Капани. Осенний сбор переносится на пятницу». На полях нарисована скамейка.
map|Карта леса|0.04|Сложенный лист с дорогами и контурами садов.
binocular|Бинокль|0.67|Старинная оптика с четырёхкратным увеличением.
fish|Окунь|0.4|Озёрная рыба для ухи у очага.
meat|Сырое мясо|0.42|Ингредиент для приготовления у очага.
meal|Горячая похлёбка|0.46|Согревает и надолго насыщает.
mat|Подстилка|0.35|Улучшает сон на земле.
lamp|Походная лампа|0.46|Основа для освещения лагеря.
badge|Значок «Капани»|0.03|Эмаль с веткой яблони. На обороте выгравировано «Лето 1986».
`
  .trim()
  .split("\n")) {
  let [t, name, w, desc] = line.split("|");
  items[t] = { name, w: +w, desc };
}
const bulky = ["log", "board", "pallet", "tire"],
  wearable = ["pack", "pouch", "coat"],
  perish = { fish: 920, apple: 3800, berry: 1450, mush: 1830, meat: 790, meal: 1270, bread: 5900 };
const foodValue = {
  apple: [15, 9],
  berry: [9, 5],
  tin: [42, 0],
  bread: [26, -4],
  meal: [55, 16],
  water: [0, 48],
  dirty: [0, 22],
};
const parts = {
  board: { slat: 5 },
  pallet: { slat: 9, metal: 2 },
  tire: { metal: 3, cloth: 2 },
  log: { stick: 8, bark: 3 },
  twig: { stick: 2 },
  cone: { bark: 1 },
  bag: { cloth: 1 },
  pack: { rope: 2, cloth: 4 },
  pouch: { cloth: 2 },
  torch: { metal: 2 },
  lamp: { metal: 2 },
  kit: { metal: 4 },
  coat: { cloth: 4 },
  mat: { fiber: 3 },
  rope: { fiber: 2 },
  slat: { stick: 2 },
};
const recipes = [
  ["rope", 1, { fiber: 3 }, 4, "Материалы"],
  ["slat", 2, { stick: 3 }, 5, "Материалы"],
  ["slat", 10, { log: 1 }, 14, "Материалы", "table", true],
  ["bandage", 1, { cloth: 1 }, 3, "Здоровье"],
  ["mat", 1, { leaf: 3, fiber: 2, bark: 1 }, 6, "Лагерь"],
  ["pouch", 1, { cloth: 2, rope: 1 }, 7, "Хранение"],
  ["coat", 1, { cloth: 4, rope: 2, bag: 1 }, 14, "Снаряжение", "table"],
  ["pack", 1, { cloth: 5, rope: 3, metal: 1 }, 16, "Хранение", "table", true],
  ["kit", 1, { metal: 3, stick: 2, rope: 1 }, 12, "Инструменты", "table"],
  ["lamp", 1, { glass: 1, metal: 1, battery: 1 }, 8, "Освещение", "table", true],
  ["water", 1, { dirty: 1 }, 5, "Быт", "fire"],
  ["meal", 1, { mush: 2, water: 1 }, 8, "Еда", "fire"],
  ["meal", 1, { fish: 1, water: 1 }, 6, "Еда", "fire"],
  ["meal", 1, { meat: 1 }, 9, "Еда", "fire"],
  ["meal", 1, { apple: 2, berry: 2 }, 7, "Еда", "fire"],
];
function count(t) {
  return player.inv.reduce((n, o) => n + (o?.t === t ? o.n : 0), player.load?.t === t ? 1 : 0);
}
function limit() {
  if (creative()) return Infinity;
  return player.gear.pack ? 31 : player.gear.pouch ? 22 : 18;
}
function slots() {
  if (creative()) return max(48, 6 * Math.ceil((player.inv.length + 1) / 6));
  return player.gear.pack ? 30 : player.gear.pouch ? 22 : 18;
}
function weight() {
  return player.inv.reduce((a, o) => (o ? a + items[o.t].w * o.n : a), 0);
}
function stack(t, n = 1, q = 100) {
  return { t, n, q };
}
function insert(inv, o, cap) {
  let p = inv.find(
    (a) =>
      a &&
      a.t === o.t &&
      abs(a.q - o.q) < 12 &&
      !bulky.includes(a.t) &&
      !toolsById[a.t] &&
      !["kit", "torch"].includes(a.t),
  );
  if (p) {
    p.q = (p.q * p.n + o.q * o.n) / (p.n + o.n);
    p.n += o.n;
    return true;
  }
  for (let i = 0; i < cap; i++)
    if (!inv[i]) {
      inv[i] = { ...o };
      return true;
    }
  return false;
}
function give(o, spill = false) {
  if (!bulky.includes(o.t) && weight() + items[o.t].w * o.n <= limit() && insert(player.inv, o, slots()))
    return true;
  if (bulky.includes(o.t) && !player.load) {
    player.load = { ...o };
    return true;
  }
  if (spill) {
    dropAt(o);
    toast("Нет места · Предмет оставлен на земле");
    return true;
  }
  toast(bulky.includes(o.t) ? "Сначала освободите руки" : "Недостаточно места в рюкзаке");
  return false;
}
function consume(i, n = 1) {
  let o = i < 0 ? player.load : player.inv[i];
  if (!o) return;
  o.n -= n;
  if (o.n > 0) return;
  if (i < 0) player.load = null;
  else player.inv[i] = null;
  if (!count(o.t)) {
    delete player.gear[o.t];
    if (activeItem === o.t) activeItem = "";
    if (o.t === "torch") player.light = false;
  }
}
function pay(cost) {
  if (!Object.entries(cost).every(([t, n]) => count(t) >= n)) return false;
  for (let [t, n] of Object.entries(cost))
    while (n-- > 0) consume(player.load?.t === t ? -1 : player.inv.findIndex((o) => o?.t === t));
  return true;
}
function dropAt(o, x = player.x + sin(player.yaw) * 1.45, z = player.z - cos(player.yaw) * 1.45) {
  if (blocked(x, z, player.y) || !inside(x / S, z / S)) {
    x = player.x;
    z = player.z;
  }
  world.drops.push({ ...o, x, z, y: floorAt(x, z, player.y), id: id() });
  refreshDrops();
}
function canRemove(i) {
  let t = player.inv[i]?.t;
  if (player.gear[t] && count(t) === 1) {
    toast("Сначала снимите снаряжение");
    return false;
  }
  return true;
}
function useItem(i) {
  let o = player.inv[i];
  if (!o) return;
  let t = o.t,
    p = player;
  if (t === "map") return mapPanel();
  if (toolsById[t]) {
    if (o.q <= 0) return toast("Нужен ремонт на верстаке");
    equippedTool = activeItem === t && o === equippedTool ? null : o;
    activeItem = equippedTool ? t : "";
    resume();
    return;
  }
  if (t === "crystal") {
    playerCoins(o.n);
    consume(i, o.n);
    return;
  }
  if (Object.hasOwn(serviceKeys, t)) return serviceItem(i);
  if (foodValue[t]) {
    if (o.q <= 0) {
      toast("Продукт испортился");
      return;
    }
    let [food, water] = foodValue[t];
    p.food = clamp(p.food + food, 0, 100);
    p.water = clamp(p.water + water, 0, 100);
    if (t === "water") p.temp = max(min(p.temp, 36.7), p.temp - 0.45);
    if (t === "dirty") hurt(9, "Некачественная вода");
    world.flags[food ? "ate" : "drank"] = true;
    reach = 1;
    if (food) {
      stats.eaten++;
      if (t === "meal") p.temp = min(37, p.temp + 0.48);
    }
    consume(i);
    if (!food) give(stack("bottle"), true);
    sound(food ? "eat" : "sip", 0.65);
    toast(items[t].name + "  ·  " + (food ? "Сытость +" + food : "Вода +" + water));
  } else if (wearable.includes(t)) {
    if (p.gear[t]) {
      delete p.gear[t];
      if (weight() > limit() || p.inv.some((a, i) => a && i >= slots())) {
        p.gear[t] = 1;
        toast("Освободите лишние ячейки и уменьшите вес");
        return;
      }
    } else {
      if (t === "coat") delete p.gear.parka;
      if (t === "parka") delete p.gear.coat;
      p.gear[t] = 1;
    }
    sound("dig_snappy");
  } else if (t === "med" || t === "bandage") {
    p.hp = min(100, p.hp + (t === "med" ? 55 : 18));
    p.injuryTime = t === "med" ? 0 : p.injuryTime * 0.38;
    if (!p.injuryTime) p.injury = "";
    consume(i);
    sound("dig_snappy");
  } else if (t === "battery") {
    if (!count("torch") || p.charge > 1) {
      toast("Нужен разряженный фонарь");
      return;
    }
    p.charge = 720;
    consume(i);
  } else if (t === "torch") lightSwitch();
  else if (t === "bottle" || t === "canister" || t === "glass") fillWater(t);
  else {
    activeItem = activeItem === t ? "" : t;
    if (screenMode !== "game") resume();
    toast(activeItem ? items[t].name : "Руки свободны");
  }
}
function lightSwitch() {
  if (!count("torch")) return toast("Нужен фонарик");
  if (creative()) player.charge = 720;
  if (player.charge <= 0) {
    if (!pay({ battery: 1 })) return toast("Нужны батарейки");
    player.charge = 720;
  }
  player.light = !player.light;
  world.flags.light = true;
  sound("dig_choppy", 0.18);
}
function fillWater(t) {
  if (!ponds.some((p) => pondR(p, player.x, player.z) < 1.26)) return toast("Подойдите к воде");
  t = t || ["bottle", "glass", "canister"].find((k) => count(k));
  if (!t) return toast("Нет свободной ёмкости");
  pay({ [t]: 1 });
  give(stack("dirty", t === "canister" ? 3 : 1), true);
  sound("water");
  toast("Сырая вода · Качество 30%");
}
function spoil(dt) {
  for (let array of [
    player.inv,
    world.drops,
    world.niva.trunk.store,
    world.niva.box.store,
    ...[...world.builds, ...world.furniture].map((b) => b.store),
  ])
    for (let o of array) if (o && perish[o.t]) o.q = max(0, o.q - (100 * dt) / perish[o.t]);
}
function craft(i, repeats = 1) {
  if (task || !recipes[i]) return;
  let msg = canCraft(i);
  if (msg) return toast(msg);
  let [t, n, cost, time, category, station, tool] = recipes[i];
  let kit = player.inv.find((o) => o?.t === "kit"),
    saw = player.inv.find((o) => toolsById[o?.t]?.kind === "saw" && o.q > 0);
  let skill = category === "Еда" ? "cooking" : "craft";
  if (!creative() && !pay(cost)) return;
  if (screenMode !== "game") resume();
  let speed = tool === "saw" ? toolsById[saw?.t]?.speed || 1 : 1;
  beginTask(
    "Создание · " + items[t].name + " × " + repeats,
    time / (speed * (1 + 0.04 * rank(skill))),
    () => {
      if (!creative() && !atStation(station)) {
        for (let [k, num] of Object.entries(cost)) give(stack(k, num), true);
        return toast("Работа прервана · проверьте станцию");
      }
      if (!creative() && tool === true && (kit.q -= 4) <= 0) consume(player.inv.indexOf(kit));
      if (tool === "saw") wearTool(saw);
      give(stack(t, n, toolsById[t] ? 100 + rank("craft") * 3 : 100), true);
      world.flags.crafted = true;
      learn(skill);
      toast(items[t].name + " × " + n);
      if (repeats > 1) craft(i, repeats - 1);
    },
    cost,
  );
  if (task && tool === "saw") task.tool = saw.t;
}
