const seasons = ["Весна", "Лето", "Осень", "Зима"];
function setSeason(value) {
  world.season = value;
  world.nextSeason = world.minutes + 5760;
  world.weather = value === 3 ? 9 : 1;
  clearChunks();
  stream(true);
  toast("Сезон · " + seasons[value]);
}
function tuneWorld() {
  if (!creative()) return;
  const select = (key, list, current) =>
    '<select id="' +
    key +
    '">' +
    list
      .map(
        (q, i) => '<option value="' + i + '" ' + (current === i ? "selected" : "") + ">" + q + "</option>",
      )
      .join("") +
    "</select>";
  panel(
    "climate",
    "Время и погода",
    '<div class="field">Сезон' +
      select("clSeason", seasons, world.season) +
      '</div><div class="field">Небо' +
      select("clWeather", weatherNames, world.weather) +
      '</div><div class="field">Час' +
      select(
        "clHour",
        Array.from({ length: 24 }, (_, i) => i + ":00"),
        floor(world.minutes / 60) % 24,
      ) +
      "</div>" +
      btn("Применить", "applyClimate()", true),
    true,
    "resume()",
  );
}
function applyClimate() {
  let s = +$("#clSeason").value;
  if (s !== world.season) setSeason(s);
  world.minutes = floor(world.minutes / 1440) * 1440 + 60 * +$("#clHour").value;
  world.weather = +$("#clWeather").value;
  world.changeAt = world.minutes + 220;
  resume();
}
function hiddenPoint(range = 19) {
  for (let i = 0; i < 12; i++) {
    let a = player.yaw + PI + (Math.random() - 0.5) * 2.2,
      d = range + Math.random() * 8,
      x = player.x + d * sin(a),
      z = player.z - d * cos(a);
    if (inside(x, z) && !waterAt(x, z) && !blocked(x, z, elevation(x, z)) && slope(x, z) < 0.38)
      return { x, z };
  }
}
function directEvent() {
  let w = world,
    p = player,
    near = closestPlace(),
    i = places.indexOf(near),
    day = daylight() > 0.45,
    rain = w.rain > 0.31,
    cold = w.season === 3;
  w.nextEvent = w.elapsed + ((36 + Math.random() * 52) * (running ? 0.78 : 1.15)) / w.frequency;
  if (!w.frequency || sleeping || w.story === 1 || roofed || photoMode) return;
  let pt = hiddenPoint();
  if (!pt) return;
  let available = [];
  const offer = (name, cond, fn) => {
    if (cond && !w.events.slice(-7).some((e) => e.name === name)) available.push({ name, fn });
  };
  function call(k, v = 0.51) {
    sound(k, v, pt, "fauna");
  }
  function leave(t, n = 1) {
    dropAt(stack(t, n), pt.x, pt.z);
  }
  function weather(s) {
    w.weather = s;
    w.changeAt = w.minutes + 55;
  }
  function gather(t, n = 1) {
    let a = w.animals.filter((o) => o.t === t && dist(o, p) > 90).slice(0, n);
    a.forEach((o, j) =>
      Object.assign(o, {
        x: pt.x + j * 1.27,
        z: pt.z,
        homeX: pt.x,
        homeZ: pt.z,
        state: "walk",
        next: 13,
        a: Math.atan2(p.x - pt.x, p.z - pt.z) + 0.21,
      }),
    );
  }
  function visit(index) {
    let n = w.folk[index];
    n.visit = i;
    n.visitUntil = w.elapsed + 460;
    n.goal = -1;
  }
  const wild = [2, 3, 4, 5, 8, 9].includes(i),
    wet = [6, 7, 8].includes(i),
    clear = !rain && day,
    free = !w.story;
  offer("Голоса у брода", wet && !cold, () => {
    call("wooden_frog", 0.87);
    call("water");
  });
  offer("Всплеск у причала", i === 6 && !cold, () => call("big_splash", 0.98));
  offer("Сова на вырубке", !day && wild, () => call("hornedowl", 0.88));
  offer("Перекличка ворон", day, () => {
    gather("crow", 3);
    call("craw", 0.91);
  });
  offer("Стайка на тропе", day && !rain, () => {
    gather("bird", 5);
    call("bird1");
  });
  offer("Зарянка в роще", i === 2 && day && !cold, () => call("robin", 0.84));
  offer("Сверчки на закате", !day && !cold, () => call("cricket", 0.69));
  offer("Следы косули", wild || cold, () => {
    for (let j = 0; j < 10; j++) track(pt.x + j * 0.51, pt.z + 0.32 * sin(j), 1.6, true);
  });
  offer("Ночная стая", !day && wild, () => {
    gather("wolf", 2);
    call("wolves", 0.72);
  });
  offer("Лиса выходит на тропу", !rain, () => {
    gather("fox");
    call("grass");
  });
  offer("Косули на выпасе", clear && [1, 2, 4, 5].includes(i), () => gather("deer", 3));
  offer("Косуля у воды", wet && !cold, () => gather("deer"));
  offer("Птица над обрывом", i === 0 || i === 9, () => gather("eagle"));
  offer("Грибы после дождя", w.wet > 0.25 && !cold, () => {
    leave("mush", 3);
    call("dig_snappy");
  });
  offer("Упавшая ветка", w.wind > 0.4, () => {
    leave("stick", 3);
    call("wood", 0.83);
  });
  offer("Бурелом", wild && w.wind > 0.5 && w.windfall.length < 6, () => {
    if (!fallenTree(pt)) leave("log");
    call("dig_choppy", 0.87);
  });
  offer("Падалица", i === 3 && !cold, () => leave("apple", 3));
  offer("Старый поддон", i === 10 || i === 3, () => leave("pallet"));
  offer("Забытый дождевик", rain, () => leave("coat"));
  offer("Привал у дороги", stats.distance > 110, () => {
    leave("tin");
    dropAt(stack("water"), pt.x + 0.42, pt.z);
  });
  offer("Ничейный бинокль", i === 0 || i === 9, () => leave("binocular"));
  offer("Новый выпуск газеты", i === 11, () => leave("paper"));
  offer("Низовой туман", free && wet && day, () => weather(7));
  offer("Первый иней", free && cold && day, () => weather(11));
  offer("Снежный заряд", free && cold, () => weather(10));
  offer("Слепой дождь", free && !cold && clear, () => weather(3));
  offer("Просвет в облаках", free && w.cloud > 0.52, () => weather(0));
  offer("Ветер с поля", free && !rain, () => weather(8));
  offer("Гроза за перевалом", free && w.season === 1 && w.cloud > 0.3, () => weather(6));
  offer("Оттепель у ручья", free && w.season === 0, () => {
    weather(1);
    call("water");
  });
  for (let [j, zones, name] of [
    [1, [7, 8], "Степан пошёл к ручью"],
    [2, [2, 3, 5], "Лида ищет грибы"],
    [3, [0, 6, 9], "Фотограф на смотровой"],
    [4, [0, 8], "Михаил спускается с горы"],
    [5, [3, 10], "Надя приехала в сады"],
    [6, [5, 8, 10], "Осмотр просеки"],
    [7, [1, 3, 6], "Турист у развилки"],
    [8, [1, 2, 6], "Прогулка Веры"],
  ]) {
    let n = w.folk[j];
    offer(name, n && dist(p, n) > 40 && zones.includes(i) && clear, () => visit(j));
  }
  if (!available.length) return;
  let event = choose(available);
  event.fn();
  w.events.push({ name: event.name, when: clockString(), where: near[0] });
  if (w.events.length > 24) w.events.shift();
}
