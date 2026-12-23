const prices = {
  water: 1,
  tin: 2,
  battery: 3,
  fuel: 5,
  med: 8,
  parka: 12,
  repairKit: 15,
  pick3: 32,
  canister: 3,
  jerry: 7,
  lube: 4,
  carPart: 9,
  tire: 8,
  accu: 12,
  axe1: 7,
  rod1: 8,
  spade1: 6,
  wrench1: 7,
  saw1: 8,
  hammer1: 7,
  torch: 5,
  pack: 12,
  mat: 4,
  slat: 2,
  cloth: 2,
  metal: 3,
  seed: 2,
  rope: 2,
  boots: 14,
  token: 19,
  rounds: 4,
  coal: 2,
};
const proceeds = {
  crystal: 1,
  gem: 14,
  gold: 10,
  silver: 7,
  copper: 3,
  iron: 3,
  goldOre: 3,
  silverOre: 2,
  quartz: 1,
  log: 2,
  wood: 1,
  fish: 2,
  bream: 3,
  pike: 5,
  veg: 1,
  relic: 11,
  badge: 4,
  pallet: 2,
  scrap: 1,
  kit: 3,
  meal: 2,
  board: 1,
  lining: 1,
};
const contracts = {
  supplies: ["Починка мостков", "Принесите в лавку 8 реек", 8, { slat: 8 }],
  sample: ["Коллекция школы", "Найдите самоцвет в штольне и вернитесь", 20, { gem: 1 }],
  survey: ["Обход", "Доберитесь до вышки и вернитесь в лавку", 7, null, tower],
  freight: [
    "Рейс в деревню",
    "Заберите тюк со стойки. В багажнике Нивы доставьте его к складу, затем вернитесь",
    15,
    null,
    depots[0],
  ],
};
function playerCoins(n) {
  world.wallet += n;
  toast("Кошелёк · " + world.wallet + " ◆");
}
function offerPrice(t, sell = false) {
  let base = prices[t];
  if (!sell) return Math.ceil(base * [0.88, 1, 1.24, 1][world.level]);
  if (base) return min(offerPrice(t) - 1, floor(base * 0.42));
  return floor((proceeds[t] || 0) * [1.22, 1, 0.89, 1][world.level]) || +!!proceeds[t];
}
function renewStock() {
  let m = world.shop,
    day = floor(world.minutes / 1440);
  if (m.day === day) return;
  let r = rng(day * 149 + world.seed);
  m.stock = {};
  m.day = day;
  for (let t in prices)
    m.stock[t] = ["pick3", "token", "boots"].includes(t)
      ? +(r() > 0.35)
      : prices[t] >= 8
        ? 1 + floor(r() * 2)
        : 4 + floor(r() * 7);
  if (!creative() && !stats.nights) m.stock.pick3 = 0;
}
function trade(t, n, sell = false, i = 0) {
  if (
    screenMode !== "shop" ||
    dist(player, trader) > 6 ||
    !Number.isInteger(n) ||
    n < 1 ||
    !Object.hasOwn(items, t)
  )
    return;
  let total = offerPrice(t, sell) * n;
  if (sell) {
    let o = i < 0 ? player.load : player.inv[i];
    if (!o || o.t !== t || o.n < n || o.q <= 0 || !total || !canRemove(i)) return;
    consume(i, n);
    playerCoins(total);
  } else {
    if (!(world.shop.stock[t] >= n) || world.wallet < total || !total)
      return toast("Недостаточно кристаллов или товара");
    if ((bulky.includes(t) || toolsById[t]) && n !== 1) return;
    if (!give(stack(t, n))) return;
    world.shop.stock[t] -= n;
    world.wallet -= total;
  }
  sound("dug_metal");
  market(sell ? 1 : 0, true);
}
function orderAction(k) {
  let m = world.shop,
    [name, , reward, cost, point] = contracts[k];
  if (screenMode !== "shop" || m.completed[k]) return;
  if (!m.order) {
    if (k === "freight" && !give(stack("parcel"))) return;
    m.order = k;
    m.checked = false;
    if (point) world.route.push({ x: point.x, z: point.z, label: name });
  } else if (k === m.order) {
    if (point && !m.checked) return toast("Сначала доберитесь до отметки");
    if (cost && !pay(cost)) return toast("Не хватает груза");
    m.completed[k] = true;
    delete m.order;
    playerCoins(reward);
    learn("explore", 3);
  }
  market(2);
}
function fieldJourney() {
  let m = world.shop,
    k = m.order,
    p = contracts[k]?.[4];
  if (p && !m.checked && dist(p, player) < 12) {
    if (k === "freight") {
      let c = world.niva,
        i = c.trunk.store.findIndex((o) => o?.t === "parcel");
      if (i < 0 || dist(c, p) > 12) return;
      c.trunk.store[i] = null;
    }
    m.checked = true;
    toast("Отметка получена · вернитесь в лавку");
  }
  if (stats.distance >= 1000) award("walker", "Первый километр");
  if (world.photos.length >= 5) award("photos", "Пять кадров из Капаней");
  if (inMine(player)) award("cave", "Под каменными воротами");
}
function market(tab = 0, keep = false) {
  renewStock();
  let m = world.shop,
    scroll = keep ? $(".tradeList")?.scrollTop : 0;
  let html = "";
  if (tab === 2) {
    for (let [k, [name, goal, reward]] of Object.entries(contracts)) {
      html +=
        "<article><h3>" +
        name +
        " · " +
        reward +
        " ◆</h3><p>" +
        goal +
        "</p>" +
        (m.completed[k]
          ? "Выполнен"
          : m.order && m.order !== k
            ? "Сначала завершите текущий заказ"
            : btn(m.order ? "Сдать заказ" : "Взять заказ", "orderAction('" + k + "')", true)) +
        "</article>";
    }
  } else {
    let list = tab
      ? [...player.inv, player.load]
      : Object.keys(prices).map((t) => ({ t, n: m.stock[t], q: 100 }));
    list.forEach((o, i) => {
      if (!o || o.q <= 0) return;
      let { t, n } = o,
        p = offerPrice(t, !!tab);
      if (!p) return;
      let idx = i === player.inv.length ? -1 : i;
      let action = (q) =>
        btn(
          (tab ? "Продать" : "Купить") + " × " + q,
          "trade('" + t + "'," + q + "," + !!tab + "," + idx + ")",
          q === 1,
          !n || (!tab && world.wallet < p * q) ? "disabled" : "",
        );
      html +=
        '<div class="tradeRow">' +
        imageTag(t) +
        "<div><b>" +
        items[t].name +
        "</b><small>" +
        (n ? "В наличии · " + n : "Ожидается завоз") +
        "</small></div><strong>" +
        p +
        " ◆</strong><div>" +
        action(1) +
        (n > 1 && !toolsById[t] && !bulky.includes(t) ? action(min(n, 5)) : "") +
        "</div></div>";
    });
  }
  panel(
    "shop",
    "Лавка лесника",
    '<div class="counter">' +
      ["Купить", "Продать", "Заказы"].map((s, i) => btn(s, "market(" + i + ")", tab === i)).join("") +
      "<b>" +
      world.wallet +
      " ◆</b></div><div class='scroll tradeList'>" +
      (html || "Пока нечего предложить.") +
      "</div><small>Расчёт кварцитом · цены за штуку · новая поставка в полночь</small>",
    false,
    "resume()",
  );
  $(".tradeList").scrollTop = scroll || 0;
}
function fieldTargets(consider) {
  let q = trader;
  if (dist(q, player) < 6)
    consider(
      q.x,
      elevation(q.x, q.z) + 1.28,
      q.z + 1.73,
      4.1,
      "Лавка лесника · " + world.wallet + " ◆",
      () => market(),
      null,
      0.5,
    );
  for (let [i, b] of abandoned.entries())
    if (!world.caches[i] && dist(b, player) < 4)
      consider(b.x, elevation(b.x, b.z) + 0.86, b.z, 3.6, "Осмотреть запасы", () => {
        if (world.caches[i]) return;
        world.caches[i] = true;
        let r = rng(world.seed + 131 * i);
        for (let t of [
          "scrap",
          choose(["cloth", "metal", "rubber", "seed"], r),
          i === 1 ? "relic" : choose(["water", "tin", "battery", "relic"], r),
        ])
          give(stack(t), true);
        if (r() < 0.08 * rank("explore")) give(stack("crystal"), true);
        const pages = [
          "Кто идёт к штольне — запасайтесь батарейками. Вход с южной стороны, за каменными воротами.",
          "Лещ подходит к берегу к вечеру. Щуку жди с утра, у камыша.",
          "По дороге к вышке попадается жила меди. Здесь же бери уголь для печи.",
          "От старого гаража до склада рукой подать. За почтовый тюк платят в лавке у остановки.",
          "Сухую кору соедини с тканью и волокном. Утеплять стены удобнее изнутри.",
          "Зимой в гараже теплее. Цепи на колёса собирают в мастерской из железа, металла и резины.",
        ];
        world.notes.unshift({
          time: "Из тетради обходчика · лист " + (i + 1),
          text: pages[i % pages.length],
        });
        learn("explore", 2);
        sound("chest_open");
        toast("Запасы собраны · новая запись в дневнике");
      });
}
const serviceKeys = {
  fuel: "fuel",
  accu: "battery",
  tire: "spare",
  repairKit: "damage",
  carPart: "wear",
  jerry: "canMax",
  winterKit: "winterKit",
  lube: "oil",
};
function serviceItem(i) {
  let o = i < 0 ? player.load : player.inv[i],
    t = o?.t,
    c = world.niva;
  if (dist(c, player) > 4 || c.run || !c.park || abs(c.v) > 0.1)
    return toast("Подойдите к Ниве · ручник и выключенный двигатель");
  let key = serviceKeys[t];
  if (!key) return;
  let old = c[key],
    def = heldTool(),
    wrench = def?.kind === "wrench";
  let amount = 0.6 + 0.03 * rank("mechanics") + (wrench ? 0.07 * (def.tier + 1) : 0);
  let value =
    t === "fuel"
      ? min(42, old + 5)
      : t === "jerry"
        ? 20
        : t === "winterKit"
          ? true
          : ["accu", "tire", "lube"].includes(t)
            ? 1
            : max(0, old - amount);
  let reserve = t === "fuel" ? max(0, old + 5 - 42) : 0;
  if (reserve + c.can > c.canMax) return toast("Нужно освободить место в баке или канистре");
  if (old === value && !reserve) return toast("Обслуживание не требуется");
  if (!creative()) consume(i);
  resume();
  beginTask(
    items[t].name,
    wrench ? 3 / def.speed : 5,
    () => {
      c[key] = value;
      c.can += reserve;
      if (wrench) wearTool(toolStack());
      learn("mechanics", 2);
      sound("dug_metal");
      let report =
        t === "fuel"
          ? "Бак " + value.toFixed(1) + " л · запас " + c.can.toFixed(1) + " л"
          : t === "jerry"
            ? "Запас до 20 л"
            : t === "winterKit"
              ? "Установлен"
              : Math.round((["damage", "wear"].includes(key) ? 1 - value : value) * 100) + "%";
      toast("Нива · " + items[t].name + " · " + report);
    },
    creative() ? {} : { [t]: 1 },
  );
  if (task && wrench) task.tool = activeItem;
}
