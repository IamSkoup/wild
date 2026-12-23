let dragIndex,
  reinforced = false;
function slot(o, i, place = "inv") {
  let data =
    place === "inv"
      ? ' draggable="' +
        !!o +
        '" ondragstart="dragIndex=' +
        i +
        '" ondragover="event.preventDefault()" ondrop="swapSlot(' +
        i +
        ')" onclick="selected=' +
        i +
        ';inventory()" ondblclick="bagUse()"'
      : place === "storage"
        ? 'onclick="takeStored(' + i + ')"'
        : 'onclick="bindSlot(' + i + ')"';
  return (
    '<button class="slot ' +
    (selected === i && place === "inv" ? "current" : "") +
    '" title="' +
    (o ? items[o.t].name : "Свободно") +
    '" ' +
    data +
    ">" +
    (place === "belt" ? "<small>" + (i + 1) + "</small>" : "") +
    (o
      ? imageTag(o.t) + (o.n > 1 ? "<b>" + o.n + "</b>" : "") + (player.gear[o.t] ? "<i>◆</i>" : "")
      : "") +
    "</button>"
  );
}
function swapSlot(i) {
  let inv = player.inv,
    j = dragIndex;
  if (!inv[j] || i === j) return;
  if (
    inv[i]?.t === inv[j].t &&
    !toolsById[inv[i].t] &&
    !["kit", "torch"].includes(inv[i].t) &&
    abs(inv[i].q - inv[j].q) < 12
  ) {
    inv[i].n += inv[j].n;
    inv[i].q = min(inv[i].q, inv[j].q);
    inv[j] = null;
  } else [inv[i], inv[j]] = [inv[j], inv[i]];
  selected = i;
  inventory();
}
function bindSlot(i) {
  let t = player.inv[selected]?.t;
  if (t) {
    player.belt[i] = player.belt[i] === t ? "" : t;
    inventory();
  }
}
function beltHTML(interactive = false) {
  return player.belt.map((t, i) => slot(t && count(t) ? stack(t, count(t)) : null, i, "belt")).join("");
}
function bagUse() {
  if (selected >= 0) useItem(selected);
  else if (player.load?.t === "tire") serviceItem(-1);
  if (screenMode === "bag" && !dead) inventory();
}
function toss() {
  if (!canRemove(selected)) return;
  let o = selected < 0 ? player.load : player.inv[selected];
  if (!o) return;
  dropAt({ ...o, n: 1 });
  consume(selected);
  sound("place_node");
  if (screenMode === "bag") inventory();
}
function recycle() {
  if (!canRemove(selected)) return;
  let o = selected < 0 ? player.load : player.inv[selected];
  if (!o) return;
  let gain = parts[o.t];
  consume(selected);
  for (let [t, n] of Object.entries(gain)) give(stack(t, n), true);
  sound("dig_choppy");
  inventory();
}
const capacity = (b) => (b === world.niva.trunk ? 24 : b.t === "cabinet" ? 30 : b.t === "chest" ? 18 : 6);
function stash() {
  let o = selected < 0 ? player.load : player.inv[selected];
  if (!o || !canRemove(selected)) return;
  if (storage !== world.niva.trunk && (storage.t === "rack") !== bulky.includes(o.t))
    return toast(storage.t === "rack" ? "Только крупные грузы" : "Для груза нужна дровница");
  if (!insert(storage.store, o, capacity(storage))) return toast("Хранилище заполнено");
  world.flags.stored = true;
  consume(selected, o.n);
  rebuild();
  inventory();
}
function takeStored(i) {
  let o = storage.store[i];
  if (o && give(o)) {
    storage.store[i] = null;
    world.flags.stored = true;
    rebuild();
    inventory();
  }
}
function inventory() {
  world.flags.bag = true;
  let p = player,
    o = selected < 0 ? p.load : p.inv[selected],
    t = o?.t;
  if (screenMode !== "bag") sound("dig_snappy", 0.65);
  let info = o
    ? '<div class="detail">' +
      imageTag(t) +
      "<div><h3>" +
      items[t].name +
      " × " +
      o.n +
      "</h3><small>" +
      (items[t].w * o.n).toFixed(2) +
      " кг · " +
      Math.ceil(o.q) +
      "%</small></div></div><p>" +
      items[t].desc +
      '</p><div class="actions">' +
      (toolsById[t] && o.q < 100 && atStation("table")
        ? btn("Починить · " + (toolsById[t].tier >= 2 ? "1 деталь" : "1 камень"), "mend(" + selected + ")")
        : "") +
      (selected >= 0 || t === "tire"
        ? btn(wearable.includes(t) ? (p.gear[t] ? "Снять" : "Надеть") : "Использовать", "bagUse()", true)
        : "") +
      btn("Выложить", "toss()") +
      (parts[t] ? btn("Разобрать", "recycle()") : "") +
      (storage ? btn("Переложить", "stash()", true) : "") +
      "</div>"
    : "<p>Выберите предмет, чтобы осмотреть его.</p>";
  let bag =
    '<div class="split">' +
    tag("Снаряжение") +
    "<span>" +
    weight().toFixed(1) +
    " / " +
    (creative() ? "∞" : limit()) +
    ' кг</span></div><div class="grid">' +
    Array.from({ length: slots() }, (_, i) => slot(p.inv[i], i)).join("") +
    "</div>";
  if (p.load)
    bag +=
      '<div class="row">' +
      tag("В руках") +
      btn(items[p.load.t].name, "selected=-1;inventory()", selected < 0) +
      "</div><br>";
  if (storage)
    bag +=
      tag(
        (storage === world.niva.trunk
          ? "Багажник Нивы"
          : storage === world.niva.box
            ? "Бардачок"
            : plans[storage.t][0]) + " · Нажмите, чтобы забрать",
      ) +
      '<div class="grid">' +
      Array.from({ length: capacity(storage) }, (_, i) => slot(storage.store[i], i, "storage")).join("") +
      "</div>";
  bag +=
    tag("Быстрый доступ") +
    '<div class="grid belt">' +
    beltHTML(true) +
    "</div><small>Перетащите вещи между ячейками. Выберите предмет и нажмите на слот быстрого доступа для привязки.</small>";
  panel(
    "bag",
    "Рюкзак",
    '<div class="scroll inv"><div>' +
      bag +
      "</div><aside>" +
      info +
      tag("Состояние") +
      [
        ["Здоровье", "hp"],
        ["Сытость", "food"],
        ["Вода", "water"],
        ["Выносливость", "st"],
        ["Усталость", "tired"],
        ["Влажность", "wet"],
      ]
        .map(([n, k]) => metric(n, k === "st" ? Math.ceil(p.st) + " / " + STAMINA : Math.round(p[k]) + "%"))
        .join("") +
      metric("Кварцит", world.wallet + " ◆") +
      metric("Воздух", (p.air ?? 18).toFixed(1) + " °C") +
      metric("Температура", p.temp.toFixed(1) + " °C") +
      metric("Травмы", p.injury || "Нет") +
      (count("torch") ? metric("Заряд", Math.ceil(p.charge / 7.2) + "%") : "") +
      "</aside></div>",
    false,
    "resume()",
  );
}
function ingredients(c) {
  if (creative()) return "<span class=yes>Без затрат</span>";
  return Object.entries(c)
    .map(
      ([t, n]) =>
        '<span class="' +
        (count(t) >= n ? "yes" : "need") +
        '">' +
        items[t].name +
        " " +
        count(t) +
        "/" +
        n +
        "</span>",
    )
    .join(" · ");
}
const planGroups = {
  get Все() {
    return Object.keys(plans);
  },
  Дом: ["base", "floor", "wall", "window", "door", "roof", "stairs", "divider", "porch"],
  Мебель: ["bed", "seat", "chair", "shelf", "cabinet", "chest", "light"],
  Лагерь: ["tent", "campfire", "fire", "canopy", "rack", "sign"],
  Хозяйство: [
    "table",
    "stove",
    "workshop",
    "radiator",
    "plot",
    "barrel",
    "fence",
    "gate",
    "lantern",
    "garage",
    "carport",
  ],
};
let planGroup = "Все";
function buildMenu() {
  panel(
    "build",
    "Строительство",
    '<div class="planTabs">' +
      Object.keys(planGroups)
        .map((k) => btn(k, "planGroup=this.textContent;buildMenu()", planGroup === k))
        .join("") +
      '</div><div class="split"><label><input type="checkbox" ' +
      (reinforced ? "checked" : "") +
      ' onchange="reinforced=this.checked;buildMenu()"> Усилить металлом · +80 прочности</label><small>Размер модуля 3 × 3 м</small></div><div class="scroll catalog">' +
      planGroups[planGroup]
        .map(
          (t) =>
            "<button onclick=\"design('" +
            t +
            "',reinforced)\">" +
            imageTag("plan-" + t) +
            "<div><b>" +
            plans[t][0] +
            "</b> · " +
            (creative() ? "сразу" : plans[t][2] + " с") +
            "<p>" +
            ingredients(costOf(t, reinforced)) +
            "</p></div></button>",
        )
        .join("") +
      "</div>",
    false,
    "resume()",
  );
}
function manage(b) {
  managing = b;
  panel(
    "manage",
    plans[b.t][0],
    metric("Прочность", Math.ceil(b.hp) + " / " + (b.reinforced ? 180 : 100)) +
      '<div class="actions">' +
      btn(creative() ? "Починить" : "Починить · 1 ветка", "repair(managing)") +
      (["wall", "window", "door"].includes(b.t) && !b.lined
        ? btn("Утеплить · 1 утеплитель", "insulate(managing)")
        : "") +
      btn("Переместить", "moveStructure()") +
      btn("Разобрать", "dismantle(managing)") +
      "</div>",
    true,
    "resume()",
  );
}
function restMenu() {
  if (swim || waterAt(player.x, player.z)) return toast("Нужна сухая поверхность");
  panel(
    "rest",
    "Отдых",
    "<p>" +
      (nearBuild("bed") ? "На кровати" : count("mat") ? "На подстилке" : "На земле") +
      " · " +
      (roofed ? "под крышей" : "под открытым небом") +
      " · " +
      (heated ? "у очага" : "без обогрева") +
      '</p><div class="actions">' +
      (world.story === 4 && nightReady() && roofed
        ? btn("До утра", "sleepFor(((1860-world.minutes%1440)%1440||1440)/60)", true)
        : "") +
      [1, 3, 6, 9].map((n) => btn("Спать " + n + " ч", "sleepFor(" + n + ")")).join("") +
      "</div>",
    true,
    "resume()",
  );
}
const hint = (k, s) => "<kbd>" + keyLabel(k) + "</kbd> " + s;
const progress = (f) =>
  '<div class="progress"><i style="display:block;width:' + clamp(f) * 100 + '%"></i></div>';
function hud() {
  let p = player;
  document.body.classList.toggle("sleep", sleeping > 0);
  document.body.classList.toggle("optics", activeItem === "binocular" && !p.load && !swing);
  $("#hud").hidden = hiddenHUD && !trial && !sleeping;
  vitalPanel();
  $("#readout").innerHTML =
    (creative()
      ? "Креатив · " +
        keyLabel("catalog") +
        " вещи · " +
        keyLabel("fly") +
        (p.flying ? " приземлиться" : " полёт") +
        "<br>" +
        (p.flying
          ? keyLabel("jump") +
            " ↑  " +
            keyLabel("manage") +
            " ↓  · " +
            Math.round(p.y - elevation(p.x, p.z)) +
            " м<br>"
          : "")
      : "") +
    (recipes[world.pin]
      ? items[recipes[world.pin][0]].name + "<br>" + ingredients(recipes[world.pin][2]) + "<br>"
      : "") +
    (toolsById[activeItem]
      ? items[activeItem].name + " · " + Math.ceil(toolStack()?.q || 0) + "%<br>"
      : "") +
    (settings.hints && world.elapsed < 90 && !world.story && !creative()
      ? keyLabel("craft") +
        " · Крафт　" +
        keyLabel("build") +
        " · Строить　" +
        keyLabel("journal") +
        " · Дневник<br>"
      : "") +
    (activeItem === "watch" ? clockString() + " · " + weatherNames[world.weather] : "") +
    (p.load ? items[p.load.t].name + " · " + keyLabel("drop") : "");
  $("#aim").hidden = !swing && ["map", "paper", "binocular"].includes(activeItem);
  let msg = "";
  if (sleeping)
    msg = "Сон · " + clockString() + " · Esc для пробуждения" + progress(1 - sleeping / napTotal);
  else if (trial?.tree) msg = treeHUD();
  else if (trial)
    msg =
      hint(
        "jump",
        trial.type === "swamp"
          ? "Выбраться из трясины · нажимайте быстро " + trial.count + "/" + trial.need
          : "Удержать равновесие",
      ) + progress(trial.left / (trial.need === 1 ? 1.85 : 6));
  else if (task) msg = task.name + progress(1 - task.left / task.time);
  else if (ghost)
    msg =
      (ghost.reason || plans[ghost.b.t][0]) +
      "<br><br>" +
      hint("use", "Поставить") +
      " " +
      hint("rotate", "Поворот") +
      " " +
      hint("snap", autoSnap ? "Привязка вкл." : "Свободно") +
      "  ·  Esc";
  else if (p.perch) msg = hint("use", "Спуститься · " + (p.y - p.perch.base.y).toFixed(1) + " м");
  else if (focusObj)
    msg = hint("use", focusObj.text) + (focusObj.manage ? "  " + hint("manage", "Осмотреть") : "");
  else if (!document.pointerLockElement && !dragging && !activeItem && !swing)
    msg = "Щёлкните для обзора мышью";
  if (world.story === 1 && world.arrival < 18) msg = "";
  if ($("#prompt").innerHTML !== msg) $("#prompt").innerHTML = msg;
  expeditionHUD();
  driveHud(world.niva);
}
