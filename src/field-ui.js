function loadingView(done) {
  let tips = [
    "Для рубки возьмите топор или пилу. Без инструмента на дерево можно забраться.",
    "На рассвете и перед закатом рыба клюёт чаще.",
    "В дождь бочка наполняется только под открытым небом.",
    "Уголь горит дольше веток. Быстрее всего одежда сохнет у огня.",
  ];
  screenSet(
    "loading",
    '<div><b>КАПАНИ</b><div class="loadbar"></div><small>' + choose(tips) + "</small></div>",
    "loading",
  );
  requestAnimationFrame(() => requestAnimationFrame(done));
}
let recipeTab = "Все",
  recipeQuery = "",
  recipeIndex = 0;
function recipeMenu() {
  if (creative() && !world.story) return resourceMenu();
  let cats = ["Все", ...new Set(recipes.map((r) => r[4]))];
  panel(
    "craft",
    "Мастерская",
    '<input type="search" id="recipeQuery" placeholder="Поиск по названию или материалу" aria-label="Найти рецепт"><div class="craftSheet"><div class="scroll categories">' +
      cats.map((s) => btn(s, "recipeTab=this.textContent;recipeMenu()", s === recipeTab)).join("") +
      '</div><div class="scroll" id="recipeList"></div><aside class="scroll" id="recipeInfo"></aside></div>',
    false,
    "resume()",
  );
  let box = $("#recipeQuery");
  box.value = recipeQuery;
  box.oninput = () => {
    recipeQuery = box.value;
    filterRecipes();
  };
  filterRecipes();
}
function filterRecipes() {
  let list = recipes
    .map((r, i) => i)
    .filter((i) => {
      let [t, , c, , cat] = recipes[i];
      return (
        (recipeTab === "Все" || cat === recipeTab) &&
        [t, ...Object.keys(c)].some((k) =>
          items[k].name.toLowerCase().includes(recipeQuery.trim().toLowerCase()),
        )
      );
    });
  if (!list.includes(recipeIndex)) recipeIndex = list[0];
  $("#recipeList").innerHTML =
    list
      .map((i) => {
        let [t, n, c, d, , s] = recipes[i];
        return (
          '<button data-recipe="' +
          i +
          '" onclick="detailRecipe(' +
          i +
          ')">' +
          imageTag(t) +
          "<span>" +
          items[t].name +
          " × " +
          n +
          "<small>" +
          (s ? plans[s][0] : "Вручную") +
          " · " +
          d +
          " с</small></span>" +
          (canCraft(i) ? "" : "✓") +
          "</button>"
        );
      })
      .join("") || "<p>Нет совпадений</p>";
  detailRecipe(recipeIndex);
}
function detailRecipe(i) {
  recipeIndex = i;
  let el = $("#recipeInfo");
  if (i == null) {
    el.innerHTML = "";
    return;
  }
  for (let q of document.querySelectorAll("[data-recipe]"))
    q.classList.toggle("chosen", +q.dataset.recipe === i);
  let [t, n, c, d, cat, s, tool, req] = recipes[i],
    msg = canCraft(i);
  el.innerHTML =
    imageTag(t) +
    "<h3>" +
    items[t].name +
    "</h3><p>" +
    items[t].desc +
    "</p>" +
    metric(s ? plans[s][0] : "Вручную", d + " с") +
    (tool ? metric("Инструмент", tool === "saw" ? "Пила" : "Набор") : "") +
    (req ? metric(skillNames[req[0]], "Ступень " + req[1]) : "") +
    Object.entries(c)
      .map(([k, v]) =>
        metric(
          items[k].name,
          '<span class="' + (count(k) >= v ? "yes" : "need") + '">' + count(k) + " / " + v + "</span>",
        ),
      )
      .join("") +
    '<p class="need">' +
    msg +
    '</p><div class="actions">' +
    [1, 3, 5]
      .map((q) =>
        btn(
          (q === 1 ? "Создать " : "") + "×" + q,
          "craft(" + i + "," + q + ")",
          q === 1,
          msg ? "disabled" : "",
        ),
      )
      .join("") +
    btn(
      world.pin === i ? "Открепить" : "Закрепить",
      "world.pin=world.pin===" + i + "?-1:" + i + ";detailRecipe(" + i + ")",
    ) +
    "</div>";
}
function bookProgress() {
  let k = world.shop.order;
  return (
    "<h3>Полевой опыт</h3>" +
    Object.entries(skillNames)
      .map(([key, label]) => metric(label, rank(key) + " / 5 · " + (world.skills[key] || 0)))
      .join("") +
    "<h3>Заказ лавки</h3><p>" +
    (k ? safeText(contracts[k][1]) : "Лавка у остановки, на северной стороне дороги.") +
    "</p>" +
    "<h3>Коллекция образцов</h3><p>" +
    Object.keys(world.book.minerals)
      .map((t) => items[t].name)
      .join(" · ") +
    "</p>" +
    "<h3>Достижения</h3>" +
    Object.values(world.awards)
      .map((s) => "<p>◆ " + safeText(s) + "</p>")
      .join("") +
    "<h3>Записки лесника</h3><p>Валуны с кремнем лежат западнее остановки. В оврагах ищите уголь, медь и железо. Для штольни к северу от Скал возьмите фонарь, кирку третьей ступени и запас воды.</p>"
  );
}
pathsSvg.air = "M9 13V5a3 3 0 0 1 6 0v8a5 5 0 1 1-6 0M12 9v8m6-12h3m-3 4h2";
function vitalPanel() {
  let p = player,
    el = $("#vitals"),
    rows = [
      ["hp", "#ef6959"],
      ["food", "#f3a048"],
      ["water", "#63bcea"],
      ["st", "#90c875"],
    ];
  if (!el.childElementCount)
    el.innerHTML =
      '<div id="conditions"></div>' +
      rows
        .map(
          ([k, c]) =>
            '<div class="gauge" id="g-' +
            k +
            '" style="color:' +
            c +
            '">' +
            svg(k) +
            "<i><b></b></i><span></span></div>",
        )
        .join("") +
      '<div class="gauge thermal">' +
      svg("air") +
      '<span id="air"></span><i><b></b></i><span id="comfort"></span></div>';
  el.style.transform = "scale(" + settings.hudScale + ")";
  for (let [k] of rows) {
    let node = $("#g-" + k),
      v = p[k] * (k === "st" ? 100 / STAMINA : 1);
    node.querySelector("b").style.width = clamp(v, 0, 100) + "%";
    node.querySelector("span").textContent = (v < 20 ? "! " : "") + Math.ceil(p[k]);
    node.classList.toggle("low", v < 20);
  }
  $("#air").textContent = (p.air ?? 18).toFixed(1) + " °C";
  $("#comfort").textContent = p.comfort < -0.25 ? "Холод" : p.comfort > 0.25 ? "Жара" : "Норма";
  $(".thermal b").style.left = clamp(50 + 46 * p.comfort, 0, 96) + "%";
  $("#conditions").textContent = [
    p.wet > 15 && "Мокро " + Math.ceil(p.wet) + "%",
    p.tired > 70 && "Усталость",
    p.injury,
    coldFactor() > 0.24 && "Замерзание",
    heatFactor() > 0.24 && "Перегрев",
  ]
    .filter(Boolean)
    .join(" · ");
}
const vistaCamera = new T.PerspectiveCamera(54, 1, 0.035, 900);
function prepareVista() {
  world.season = saved?.season ?? 1;
  world.minutes = 525;
  initFurniture(world);
}
function vistaView() {
  let t = settings.liveForest ? now : 0;
  vistaCamera.position.set(
    906.51 + sin(t * 0.069) * 0.23,
    13.68 + sin(t * 0.09) * 0.043,
    225.24 + 0.18 * cos(t * 0.054),
  );
  vistaCamera.lookAt(912.1, 13.27, 225.04 + 0.116 * sin(t * 0.065));
  camera.position.copy(vistaCamera.position);
  camera.quaternion.copy(vistaCamera.quaternion);
  camera.fov = 53;
}
