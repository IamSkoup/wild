let chosenMode = 1;
function mainTitle() {
  pathsSvg.folder = "M2 6h8l2 2h10v12H2zM3 6V4h7l2 2h8v2";
  let entries = [
    ["play", "Продолжить", "loadingView(continueGame)"],
    ["new", "Новая игра", "newGame()"],
    ["folder", "Загрузить игру", "savePanel()"],
    ["settings", "Настройки", "options()"],
    ["stats", "Статистика", "historyPanel()"],
    ["info", "Об игре", "about()"],
  ];
  let buttons = entries
    .map(
      ([i, title, fn], j) =>
        "<button " +
        (j === 0 && !saved ? "disabled" : "") +
        ' class="' +
        (j === (saved ? 0 : 1) ? "active" : "") +
        '" onclick="' +
        fn +
        '">' +
        svg(i) +
        title +
        "</button>",
    )
    .join("");
  screenSet(
    "home",
    '<div class="front"><div class="eyebrow">' +
      badge +
      ' КАПАНИ　 /　 ЛЕСНИЧЕСТВО № 5</div><h1>WILD KAPANI<br><span>FOREST <em>2</em></span></h1><nav class="nav">' +
      buttons +
      '</nav></div><div class="vista">КВАРТАЛ　18　 /　 08<br><span>Дорога к озеру</span></div><div class="foot"><span>ВЕРСИЯ　2.4　 /　 ПРОМЫСЕЛ</span><i></i><button id="mute" title="Звук" onclick="toggleMute()">' +
      svg(settings.volume ? "sound" : "mute") +
      '</button><button title="На весь экран" onclick="full()">' +
      svg("full") +
      "</button></div>",
    "home",
  );
}
function newGame() {
  let field = (k, label, opts, defaultValue) =>
    '<label class="field">' +
    label +
    '<select id="cfg_' +
    k +
    '">' +
    opts
      .map(
        ([v, s]) =>
          '<option value="' + v + '" ' + (v === defaultValue ? "selected" : "") + ">" + s + "</option>",
      )
      .join("") +
    "</select></label>";
  let bool = [
      [1, "Да"],
      [0, "Нет"],
    ],
    rates = [
      [0.55, "Мало"],
      [1, "Обычно"],
      [1.6, "Много"],
    ];
  panel(
    "new",
    "Новый поход",
    '<div class="scroll setup"><div><div class="mono">Режим игры</div>' +
      difficulties
        .map(
          (s, i) =>
            '<button class="mode" onclick="pickMode(' +
            i +
            ')"><h3>' +
            s +
            "</h3><small>" +
            [
              "Спокойные прогулки и мягкая погода",
              "Поиск припасов и забота о ночлеге",
              "Холод, редкие находки, травмы",
              "Полёт, каталог вещей, время и погода",
            ][i] +
            "</small></button>",
        )
        .join("") +
      '</div><div><input id="worldTitle" maxlength="38" placeholder="Название похода">' +
      field("story", "Сюжетный пролог", bool, 1) +
      field(
        "season",
        "Первый сезон",
        seasons.map((s, i) => [i, s]),
        1,
      ) +
      field("autoSeason", "Смена каждые 4 дня", bool, 1) +
      field(
        "day",
        "Сутки, мин",
        [...new Set([30, 60, 90, 120, settings.day])].map((v) => [v, v]),
        settings.day,
      ) +
      field("population", "Животные", rates, 1) +
      field("frequency", "События", [[0, "Отключить"], ...rates], 1) +
      field(
        "peopleCount",
        "Жители",
        [
          [7, "7"],
          [9, "9"],
          [10, "10"],
        ],
        10,
      ) +
      field(
        "pressure",
        "Расход сил",
        [
          [0.65, "Щадящий"],
          [1, "Обычный"],
          [1.4, "Высокий"],
        ],
        1,
      ) +
      field("exact", "Положение на карте", bool, 1) +
      '</div></div><div class="split"><small>Новый мир займёт отдельный слот.</small>' +
      btn("Отправиться в Капани", "depart()", true) +
      "</div>",
  );
  pickMode(chosenMode);
}
function pickMode(i) {
  chosenMode = i;
  document.querySelectorAll(".mode").forEach((b, j) => b.classList.toggle("picked", i === j));
  $("#cfg_exact").value = i === 2 ? "0" : "1";
  $("#cfg_story").value = i === 3 ? "0" : "1";
}
function depart() {
  let opts = {};
  for (let s of document.querySelectorAll(".setup select")) opts[s.id.slice(4)] = +s.value;
  opts.title = $("#worldTitle").value.trim() || "Поход " + (saves.size + 1) + " · " + seasons[opts.season];
  loadingView(() => startGame(chosenMode, opts));
}
let fpsStamp = 0,
  fpsFrames = 0,
  rangeFactor = 1;
function effectiveRange() {
  return playing && settings.autoRange ? max(68, Math.round(settings.range * rangeFactor)) : settings.range;
}
function diagnostics(timestamp) {
  fpsFrames++;
  if (timestamp - fpsStamp < 700) return;
  let fps = Math.round((1000 * fpsFrames) / (timestamp - fpsStamp));
  fpsFrames = 0;
  fpsStamp = timestamp;
  if (screenMode === "game" && settings.autoRange && document.visibilityState === "visible") {
    let before = rangeFactor;
    rangeFactor = clamp(
      before +
        (fps < min(37, settings.fps * 0.77) ? -0.06 : fps > min(52, settings.fps * 0.94) ? 0.025 : 0),
      0.63,
      1,
    );
    if (before !== rangeFactor) lastStream = null;
  }
  $("#diagnostics").textContent = settings.debug
    ? fps +
      " FPS   /   " +
      chunks.size +
      " участков   /   " +
      effectiveRange() +
      " м   /   " +
      fauna.size +
      " животных   /   " +
      people.size +
      " жителей"
    : "";
}
