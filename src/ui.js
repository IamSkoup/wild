const screenEl = $("#screen");
const pathsSvg = {
  play: "M6 4l13 8-13 8Z",
  new: "M12 3v18M3 12h18",
  settings:
    "M3 6h4m4 0h10M3 18h10m4 0h4M9 4a2 2 0 1 0 0 4 2 2 0 1 0 0-4M15 16a2 2 0 1 0 0 4 2 2 0 1 0 0-4M3 12h10m4 0h4M15 10a2 2 0 1 0 0 4 2 2 0 1 0 0-4",
  stats: "M4 20V11h3v9zm7 0V4h3v16zm7 0v-6h3v6Z",
  info: "M12 2a10 10 0 1 0 .01 0M12 11v6M12 7v.45",
  sound: "M3 9h4l5-4v14l-5-4H3ZM16 8q4 4 0 8m3-11q6 7 0 14",
  mute: "M3 9h4l5-4v14l-5-4H3ZM16 9l6 6m0-6-6 6",
  full: "M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5",
  close: "M5 5l14 14M5 19 19 5",
  hp: "M12 21C-6 9 7 0 12 7c5-7 18 2 0 14ZM6 12h4l1-2 2 5 1-3h4",
  food: "M12 20C6 24 1 11 5 8Q8 5 12 8Q16 5 19 8C23 12 18 24 12 20ZM12 8Q11 3 8 2M13 6Q18 6 18 2Q13 2 13 6Z",
  water: "M12 2C8 8 5 11 5 15a7 7 0 0 0 14 0c0-4-3-7-7-13ZM8 15q0 3 3 3",
  st: "M14 2 5 14h6l-1 8 9-13h-6Z",
};
const svg = (k) =>
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' +
  pathsSvg[k] +
  '"/></svg>';
const badge =
  '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="24" cy="24" r="20"/><path d="M24 0v8m0 32v8M0 24h8m32 0h8M24 9l-6 12 4-1-7 8 5-1-7 7h22l-7-7 5 1-7-8 4 1ZM24 19v20M8 35l3-3m26-16 4-4M8 12l4 4m26 16 3 3"/></svg>';
const btn = (label, fn, hot = false, attr = "") =>
  "<button " + attr + ' class="' + (hot ? "action" : "btn") + '" onclick="' + fn + '">' + label + "</button>";
const metric = (s, v) => '<div class="metric"><span>' + s + "</span><b>" + v + "</b></div>";
const tag = (t) => '<div class="mono">' + t + "</div>";
const imageTag = (t) => '<img draggable="false" src="' + icons[t] + '" alt="">';
function screenSet(mode, html, cls = "modal") {
  screenMode = mode;
  keys = {};
  bindKey = "";
  if (mode !== "game") {
    if (document.pointerLockElement) document.exitPointerLock();
    $("#hud").hidden = true;
  }
  screenEl.className = cls;
  screenEl.innerHTML = html;
  document.body.classList.remove("optics");
}
function panel(mode, title, content, small = false, exit = "backMenu()") {
  screenSet(
    mode,
    '<section class="panel ' +
      (small ? "small" : "") +
      '"><div class="head"><h2>' +
      title +
      '</h2><button class="close" aria-label="Закрыть" onclick="' +
      exit +
      '">' +
      svg("close") +
      "</button></div>" +
      content +
      "</section>",
  );
}
function home() {
  if (playing || dead) {
    if (playing) {
      refund();
      cancelGhost();
      if (!trial) save();
    }
    playing = false;
    activate(makeWorld(1, true));
    resetScene();
  }
  world.minutes = 428;
  world.mist = 0;
  dead = false;
  previous = "home";
  document.body.className = "";
  let list = [
    ["play", "Продолжить", "continueGame()"],
    ["new", "Новая игра", "newGame()"],
    ["settings", "Настройки", "options()"],
    ["stats", "Статистика", "historyPanel()"],
    ["info", "Об игре", "about()"],
  ];
  screenSet(
    "home",
    '<div class="front"><div class="eyebrow">' +
      badge +
      ' Капанёвский лес <i></i> Россия, 2026</div><h1>WILD KAPANI<br>FOREST <em>1</em></h1><nav class="nav">' +
      list
        .map(
          ([i, t, f], n) =>
            "<button " +
            (!saved && !n ? "disabled" : "") +
            ' class="' +
            (n === (saved ? 0 : 1) ? "active" : "") +
            '" onclick="' +
            f +
            '">' +
            svg(i) +
            t +
            "</button>",
        )
        .join("") +
      '</nav></div><div class="foot"><span class="line"></span>Конец лета<button id="mute" title="Звук" onclick="toggleMute()">' +
      svg(settings.volume ? "sound" : "mute") +
      '</button><button title="На весь экран" onclick="full()">' +
      svg("full") +
      "</button></div>",
    "home",
  );
}
function full() {
  (document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen()
  )?.catch(() => toast("Полный экран недоступен"));
}
function toggleMute() {
  settings.volume = settings.volume ? 0 : 0.64;
  saveSettings();
  $("#mute").innerHTML = svg(settings.volume ? "sound" : "mute");
}
function newGame() {
  let text = [
    "Спокойные прогулки, больше припасов, мягкая погода.",
    "Умеренный расход сил и переменчивая погода.",
    "Меньше находок, чаще непогода, опаснее травмы.",
  ];
  panel(
    "new",
    "Новая игра",
    '<div class="scroll stack">' +
      difficulties
        .map(
          (s, i) =>
            '<button class="choice" onclick="confirmNew(' +
            i +
            ')"><h3>' +
            s +
            "</h3><small>" +
            text[i] +
            "</small></button>",
        )
        .join("") +
      "</div>",
    true,
  );
}
function confirmNew(i) {
  if (!saved) return startGame(i);
  panel(
    "confirm",
    "Начать заново?",
    '<p>Текущее прохождение, постройки и припасы будут потеряны. Рекорды сохранятся.</p><div class="actions">' +
      btn("Отмена", "newGame()") +
      btn("Начать заново", "startGame(" + i + ")", true) +
      "</div>",
    true,
    "newGame()",
  );
}
function backMenu() {
  if (playing) pause();
  else home();
}
function pause() {
  if (dead || !playing) return;
  previous = "pause";
  if (!task && !trial) save();
  panel(
    "pause",
    "Пауза",
    '<div class="scroll stack">' +
      tag(difficulties[world.level] + "  /  День " + (1 + floor(world.minutes / 1440))) +
      btn("Продолжить", "resume()", true) +
      btn("Настройки", "options()") +
      btn("Статистика", "historyPanel()") +
      btn("Управление", "options(1)") +
      btn("В главное меню", "home()") +
      "</div>",
    true,
    "resume()",
  );
}
function about() {
  panel(
    "about",
    "О лесe",
    '<div class="scroll"><p>Последние тёплые дни августа. На ветках ещё висят яблоки, а в старой постройке у сада остались чьи-то вещи. За дорогой начинается овраг.</p><p>В лесу нет меток и заданий. Запоминайте развилки, стройте укрытия, наблюдайте за зверями. После смерти продолжить этот поход нельзя.</p><p>Мир построен по размеченному снимку Капаней. Высоты и масштаб приблизительны. Игровая карта не предназначена для навигации на местности.</p><p>Ресурсы и авторы указаны в папке licenses. Сохранение хранится в этом браузере.</p></div>' +
      btn("Управление", "options(1)"),
    true,
  );
}
const formatTime = (n) => floor(n / 3600) + " ч " + (floor(n / 60) % 60) + " мин " + floor(n % 60) + " с";
function statLines(s) {
  return (
    metric("Время в игре", formatTime(s.time)) +
    metric("Прожито суток", s.days) +
    metric("Пройдено", (s.distance / 1000).toFixed(2) + " км") +
    metric("Исследовано · участки 20 × 20 м", (s.area * 0.04).toFixed(2) + " га") +
    metric("Найдено предметов", s.picked) +
    metric("Собрано ресурсов", s.harvest) +
    metric("Построено", s.built) +
    metric("Съедено порций", s.eaten) +
    metric(
      "Добыча",
      Object.entries(s.hunt)
        .map(([t, n]) => species[t][0] + " × " + n)
        .join(", ") || "Нет",
    ) +
    metric("Проведено ночей", s.nights) +
    metric("Удаление от старта", floor(s.max) + " м")
  );
}
function historyPanel() {
  let w = playing ? world : saved;
  let s = w
    ? {
        ...w.stats,
        time: w.elapsed,
        days: floor((w.minutes - 456) / 1440),
        area: Object.keys(w.visited).length,
      }
    : null;
  panel(
    "stats",
    "Статистика",
    '<div class="scroll">' +
      (s ? tag("Текущий поход") + statLines(s) + "<br>" : "") +
      tag("Лучшие походы") +
      (records.length
        ? records
            .map(
              (r, i) =>
                '<details><summary class="field">' +
                (i + 1) +
                " · " +
                difficulties[r.level] +
                " — " +
                formatTime(r.time) +
                "</summary>" +
                statLines(r) +
                "</details>",
            )
            .join("")
        : "<p>Завершённых походов пока нет.</p>") +
      "</div>",
    true,
  );
}
function deathPanel(s) {
  screenEl.innerHTML =
    "<section><h2>МЁРТВ</h2><p>" +
    s.reason +
    "</p>" +
    statLines(s) +
    '<div class="actions">' +
    btn("Начать заново", "startGame(" + s.level + ")", true) +
    btn("Главное меню", "home()") +
    "</div></section>";
}
function options(tab = 0) {
  let fields = [
    [
      ["preset", "Качество", "Низкое|Среднее|Высокое|Ультра|Своё"],
      ["scale", "Разрешение рендеринга", 0.5, 1.4, 0.05],
      ["texture", "Качество текстур · фильтрация", 1, 12, 1],
      ["shadow", "Тени", "Выкл.|1024|2048|4096"],
      ["range", "Дальность, м", 68, 220, 4],
      ["density", "Густота травы и кустов", 0.35, 1.5, 0.05],
      ["water", "Отражения", "Выкл.|Средние|Высокие"],
      ["rays", "Солнечные лучи", 0, 1.5, 0.05],
      ["aa", "Сглаживание", "Выкл.|MSAA 4×"],
      ["fps", "Предел кадров в секунду", 30, 144, 6],
    ],
    [
      ["mouse", "Чувствительность мыши", 0.2, 3, 0.05],
      ["fov", "Угол обзора", 55, 108, 1],
      ["bob", "Покачивание", 0, 1, 0.05],
      ["fx", "Интенсивность эффектов", 0, 1, 0.05],
    ],
    [
      ["volume", "Общая громкость", 0, 1, 0.05],
      ["nature", "Окружение", 0, 1, 0.05],
      ["actions", "Действия", 0, 1, 0.05],
      ["fauna", "Животные", 0, 1, 0.05],
    ],
    [["day", "Длительность суток, минут", 15, 180, 5]],
  ][tab];
  let html = fields
    .map(
      ([k, label, a, b, s]) =>
        '<label class="field">' +
        label +
        (b
          ? '<div class="row"><input type="range" min="' +
            a +
            '" max="' +
            b +
            '" step="' +
            s +
            '" value="' +
            settings[k] +
            '" oninput="this.nextElementSibling.value=this.value;changeSetting(\'' +
            k +
            "',+this.value,false)\" onchange=\"changeSetting('" +
            k +
            "',+this.value,true)\"><output>" +
            settings[k] +
            "</output></div>"
          : "<select onchange=\"changeSetting('" +
            k +
            "',+this.value,true)\">" +
            a
              .split("|")
              .map(
                (v, i) =>
                  "<option " +
                  (i === settings[k] ? "selected " : "") +
                  'value="' +
                  i +
                  '" ' +
                  (k === "preset" && i === 4 ? "disabled" : "") +
                  ">" +
                  v +
                  "</option>",
              )
              .join("") +
            "</select>") +
        "</label>",
    )
    .join("");
  if (tab === 0) html += '<div class="field">Полноэкранный режим' + btn("Переключить", "full()") + "</div>";
  if (tab === 1)
    html +=
      Object.keys(controls)
        .map(
          (k) =>
            '<div class="field">' +
            controls[k][0] +
            "<button onclick=\"bindKey='" +
            k +
            "';this.textContent='Нажмите клавишу'\">" +
            keyLabel(k) +
            "</button></div>",
        )
        .join("") +
      '<div class="field">Пауза <b>Esc</b></div>' +
      btn("Восстановить клавиши", "settings.keys={...defaults};saveSettings();options(1)");
  if (tab === 3)
    html +=
      '<div class="field">Сохранение <b>' +
      (db ? "IndexedDB" : "Резервное") +
      "</b></div><p>Мир сохраняется автоматически в этом профиле браузера.</p>";
  panel(
    "options",
    "Настройки",
    '<div class="tabs">' +
      ["Графика", "Управление", "Звук", "Время и мир"]
        .map(
          (s, i) =>
            '<button class="' + (tab === i ? "on" : "") + '" onclick="options(' + i + ')">' + s + "</button>",
        )
        .join("") +
      '</div><div class="scroll">' +
      html +
      "</div>" +
      btn("Готово", "backMenu()", true),
  );
}
function changeSetting(k, v, commit) {
  settings[k] = v;
  if (k === "preset") {
    Object.assign(settings, presets[v]);
    options(0);
  } else if (k in presets[0]) settings.preset = 4;
  if (commit && k in { ...presets[0], preset: 1 }) {
    quality();
    if (["density", "range", "preset"].includes(k)) {
      clearChunks();
      stream(true);
    }
    let s = $(".field select");
    if (s) s.value = settings.preset;
  }
  saveSettings();
}
