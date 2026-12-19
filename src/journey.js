const chapters = [
  "Свободное путешествие",
  "Последний автобус",
  "Незнакомец",
  "Надвигается непогода",
  "Первая ночь",
  "Свободный человек",
];
const stories = [
  [
    "Ремешок на ветке",
    "Мой аппарат остался у скворечника севернее Сосновой горы. На плёнке последний снимок нашего дома. Найдите его и верните Кире.",
    "Кира придержала крышку ладонью. «Сначала проявлю, потом уж посмотрим».",
    () => false,
  ],
  [
    "Дорога Лиды",
    "Доберитесь до деревни восточнее кордона, затем укажите Лиде дорогу.",
    "Лида узнала колодец на рисунке и заторопилась домой.",
    () => false,
  ],
  [
    "Сушёные яблоки",
    "Отыщите тетрадь в сушилке к северо-западу от садового сарая и покажите Наде.",
    "Последний лист оказался рецептом её бабушки.",
    () => false,
  ],
  [
    "Усы в траве",
    "Нужен снимок лисы. В роще её видно по утрам. В фоторежиме поместите лису в центр кадра.",
    "На снимке виден даже репей, зацепившийся за хвост.",
    () => shot("fox"),
  ],
  [
    "На крыле",
    "Снимите три разные птицы. Одну ищите в поле, другую у домов, третью у скал.",
    "На развороте альбома теперь три разных силуэта.",
    () => ["bird", "crow", "eagle"].every(shot),
  ],
  [
    "Последняя доска",
    "На скалах шатается спинка лавки. Принесите две рейки и закрепите доску у скамьи.",
    "Шататься перестала. На обратной стороне нашлись инициалы Л. С.",
    () => world.flags.repair,
  ],
  [
    "Клёв на зорьке",
    "Поймайте окуня с причала на озере. Подойдите к краю и следите за поплавком.",
    "Степан отдал свой старый садок. Похоже, теперь у вас есть общее дело.",
    () => world.flags.fish,
  ],
  [
    "Берестяная коробка",
    "У болотной лодки, на юго-востоке, Степан оставил коробку. Загляните в тайник у затона.",
    "Внутри моток лески и вложенная в крышку фотография мальчика с рыбой.",
    () => world.book.secrets[6],
  ],
  [
    "Выше сосен",
    "Поднимитесь на вышку и посмотрите, в какую сторону уходит старая дорога.",
    "Из-под крыши просматривается просека на восток. Михаил был прав.",
    () => world.flags.tower,
  ],
  [
    "Весточка",
    "Надя оставила у кордона письмо для Виктора. Передайте ему при следующей встрече.",
    "Ответ короткий. За яблонями присмотрят.",
    () => false,
  ],
  [
    "Три страницы",
    "Соберите страницы журнала у пасеки южнее садов, на броде западнее моста и над Паженью южнее равнинной дороги.",
    "Три даты складываются в один маршрут весеннего обхода.",
    () => [4, 5, 8].every((i) => world.book.secrets[i]),
  ],
  [
    "Одиннадцать троп",
    "Пройдите по одиннадцати главным местам Капаней. Дневник отмечает каждое новое место.",
    "На карте не осталось незнакомых названий. А тропинки всё ещё уводят в сторону.",
    () => places.slice(0, 11).every((_, i) => world.book.places[i]),
  ],
  [
    "Где кончается тропа",
    "Обнаружьте пять укрытий вне дорог. Ищите деревянные ящики и листы бумаги на крышках.",
    "Старые стоянки соединяются в незаметную вторую сеть троп.",
    () => Object.keys(world.book.secrets).length >= 5,
  ],
  [
    "Окна на восток",
    "Найдите следы фотолаборатории за юго-западным домом деревни и осмотрите зелёный колодец к северу от кордона.",
    "На полях карты Лида подписала имена всех, кто жил на улице.",
    () => world.book.secrets[3] && world.book.secrets[10],
  ],
  [
    "Тёплый привал",
    "Постройте навес или палатку, поставьте рядом очаг и зажгите его.",
    "На первой стоянке теперь можно переждать непогоду.",
    () =>
      world.builds.some(
        (b) =>
          ["tent", "canopy"].includes(b.t) &&
          world.builds.some((a) => a.t === "fire" && a.on && dist(a, b) < 6),
      ),
  ],
];
function shot(t) {
  return !!world.flags["photo_" + t];
}
function discover(k, i, name) {
  if (!playing || world.book[k][i]) return;
  world.book[k][i] = clockString();
  toast("Дневник · " + name);
}
function startQuest(i) {
  if (!world.quests[i]) {
    world.quests[i] = 1;
    toast("Новое задание · " + stories[i][0]);
  }
}
function finishQuest(i) {
  world.quests[i] = 2;
  give(stack(i % 2 ? "rope" : "cloth"), true);
  toast("Выполнено · " + stories[i][0]);
  sound("dig_snappy");
}
function inFrame(p, h = 0.7, f = 0.43) {
  const v = V(p.x, (p.y ?? elevation(p.x, p.z)) + h, p.z).project(camera);
  return (
    v.z > 0 &&
    v.z < 1 &&
    abs(v.x) < f &&
    abs(v.y) < f &&
    !occluded(p.x, (p.y ?? elevation(p.x, p.z)) + h, p.z)
  );
}
function readCache(i) {
  let q = secrets[i];
  discover("secrets", i, q[0]);
  give(stack(["rope", "cloth", "water", "tin"][i % 4]), true);
  sound("chest_open");
  if ([4, 5, 8].includes(i)) startQuest(10);
  if (i === 7) startQuest(2);
  if (i === 11) startQuest(0);
  if (i === 1) startQuest(12);
  if (i === 3) startQuest(13);
  panel("letter", q[0], "<p>" + q[3] + "</p>" + btn("Убрать в дневник", "resume()", true), true, "resume()");
}
function storyHint() {
  let f = world.flags,
    story = world.story;
  if (story === 1) {
    if (world.arrival < 18) return "Осмотритесь в салоне  ·  " + keyLabel("use") + "  Пропустить поездку";
    if (!f.look) return "Осмотритесь мышью";
    if (!f.walk)
      return "Пройдите несколько шагов · " + ["up", "left", "back", "right"].map(keyLabel).join(" ");
    if (!f.run) return "Попробуйте пробежаться · " + keyLabel("run");
    if (!f.sign) return "Прочтите расписание у остановки · " + keyLabel("use");
    if (!f.bag) return "Проверьте рюкзак · " + keyLabel("bag");
  }
  if (story === 2) return "Поговорите с Виктором на развилке · " + keyLabel("use");
  if (story === 3 && f.patrol && !f.photoWalk)
    return (
      "Обход Виктора · " +
      (f.negatives || 0) +
      " / 4 · " +
      patrolStops[f.negatives || 0].label +
      " · " +
      keyLabel("photo") +
      " и Enter"
    );
  if (story === 3)
    return (
      (!f.collected ? "Подберите находку по пути · " + keyLabel("use") + "   /   " : "") +
      "Через мост к кордону · вход с запада"
    );
  if (story === 4) {
    if (!f.stored) return "Осмотрите ящик у южной стены · " + keyLabel("use") + " и переложите вещь";
    if (!f.ate || !f.drank)
      return "Перекусите и выпейте воды · рюкзак " + keyLabel("bag") + " или слоты 2 и 1";
    if (!f.light) return "Проверьте фонарик · " + keyLabel("lamp");
    if (!f.crafted) return "Сплетите верёвку из трёх пучков травы · " + keyLabel("craft");
    if (!f.built)
      return "Поставьте лавку во дворе в 9 м от дома · " + keyLabel("build") + " затем " + keyLabel("use");
    return "Вернитесь под крышу · " + keyLabel("rest") + " и выберите «До утра». Сон сохранит игру";
  }
  if (story === 5) return "Виктор ждёт у входа. Поговорите с ним · " + keyLabel("use");
  return "";
}
function goalPoint() {
  let w = world;
  if (w.story === 1) return w.arrival >= 18 && !w.flags.sign ? { x: 1015, z: 191.55 } : null;
  if (w.story === 2 || w.story === 5) return w.folk[0];
  if (w.story === 3 && w.flags.patrol) return patrolStops[w.flags.negatives || 0];
  if (w.story === 3) return w.route[0] || house;
  if (w.story === 4) return null;
  return w.route[0];
}
function morning() {
  if (
    world.story !== 4 ||
    !nightReady() ||
    !roofed ||
    world.minutes % 1440 < 300 ||
    world.minutes % 1440 > 680
  )
    return;
  world.story = 5;
  world.weather = 1;
  world.changeAt = world.minutes + 135;
  Object.assign(world.folk[0], { x: 1097, z: 515, a: 1.5, path: [], goal: 4 });
}
const nightReady = () => ["stored", "ate", "drank", "light", "crafted", "built"].every((k) => world.flags[k]);
function journey(dt) {
  let w = world,
    p = player,
    f = w.flags;
  moveFolk(dt);
  bikeTick(dt);
  fishTick(dt);
  if (w.story === 1) {
    if (abs(p.yaw - start.yaw) > 0.12 || abs(p.pitch - start.pitch) > 0.12) f.look = true;
    if (stats.distance > 2) f.walk = true;
    if (running) f.run = true;
    if (f.walk && f.run && f.sign && f.bag && f.look) w.story = 2;
  }
  if (w.story === 3) {
    if (!f.bridge && dist(p, xy(places[8])) < 8) {
      f.bridge = true;
      w.line = "С обеих сторон настил разный. Даже гвозди. Вот почему Виктор назвал мост Дружбой.";
      w.lineTo = w.elapsed + 7;
    }
    if (!f.grove && dist(p, xy(places[2])) < 20) {
      f.grove = true;
      w.line = "На берёзах синие полоски. Ещё немного — и за деревьями покажется крыша.";
      w.lineTo = w.elapsed + 7;
    }
  }
  if (w.story === 3 && !w.niva.inside && roofed && dist(p, house) < 7) {
    w.story = 4;
    if (f.photoWalk) hangPhoto();
    w.minutes = max(w.minutes, floor(w.minutes / 1440) * 1440 + 1190);
    w.route = [];
    w.weather = 4;
    toast("Кордон · Осмотритесь. В ящике есть запас еды и материалов.");
    save();
  }
  if (w.route.length && dist(w.route[0], p) < 8 && !(w.story === 3 && f.patrol && !f.photoWalk))
    w.route.shift();
  if (frame % 8 === 0) {
    for (let [i, q] of places.entries()) if (dist(p, xy(q)) < 24) discover("places", i, q[0]);
    for (let [i, q] of stories.entries()) if (w.quests[i] === 1 && q[3]()) finishQuest(i);
    if (w.elapsed >= w.nextEvent) directEvent();
  }
}
function interactJourney(consider) {
  let w = world,
    p = player;
  for (let n of w.folk)
    if (
      dist(p, n) < 4.5 &&
      people.get(n.i)?.userData.mixer &&
      !occluded(n.x, floorAt(n.x, n.z, 99) + 1.35, n.z)
    )
      consider(
        n.x,
        floorAt(n.x, n.z, 99) + 1.38,
        n.z,
        4.5,
        n.name + " · Поговорить",
        () => talk(n),
        null,
        0.54,
      );
  if (w.story === 1 && !w.flags.sign)
    consider(
      1015,
      elevation(1015, 191.55) + 1.51,
      191.55,
      5,
      "Расписание",
      () => {
        w.flags.sign = true;
        toast("Капани · Обратный рейс завтра в 07:15. Сегодня я никуда не спешу.");
      },
      null,
      0.36,
    );
  for (let [i, q] of secrets.entries())
    if (!w.book.secrets[i] && dist(p, xy(q)) < 4)
      consider(
        q[1] - 0.7,
        elevation(q[1], q[2]) + 0.69,
        q[2],
        4,
        q[0] + " · Осмотреть",
        () => readCache(i),
        null,
        0.48,
      );
  if (!w.flags.letter)
    consider(1107.41, 12.25, 511.67, 3.4, "Прочесть письмо", () => {
      w.flags.letter = true;
      startQuest(9);
      toast("«Витя, как там наши яблони? Надя»");
    });
  consider(1103.5, 12.9, 510.57, 3.5, w.shutter ? "Закрыть окно" : "Открыть окно", () => {
    w.shutter = !w.shutter;
    sound("doors_door_open");
    reach = 1;
  });
  let high = p.y > ladderTop - 1;
  if (dist(tower, p) < 9)
    consider(
      736.7,
      (high ? ladderTop : ladderTop - 11) + 1.3,
      406.43,
      4.8,
      high ? "Спуститься" : "Подняться на вышку",
      () => {
        Object.assign(p, {
          x: 736.7,
          y: high ? elevation(736.7, 407.5) : ladderTop,
          z: high ? 407.5 : 405,
          yaw: high ? 0 : 1.8,
          pitch: -0.18,
        });
        if (!high) w.flags.tower = true;
        velocity.setScalar(0);
        vy = 0;
        sound("wood");
      },
      null,
      0.07,
    );
  if (w.quests[5] === 1 && !w.flags.repair)
    consider(785, benchY() + 1.1, 710, 3.5, "Закрепить спинку · 2 рейки", () => {
      if (!pay({ slat: 2 })) return toast("Нужны две рейки");
      w.flags.repair = true;
      sound("dig_choppy");
    });
  if (dist(w.bike, p) < 3.5)
    consider(
      w.bike.x,
      floorAt(w.bike.x, w.bike.z, 99) + 0.85,
      w.bike.z,
      3.5,
      "Сесть на велосипед",
      toggleBike,
      null,
      0.65,
    );
}
function benchY() {
  return elevation(bench.x, bench.z);
}
function expeditionHUD() {
  let w = world,
    p = player,
    goal = goalPoint(),
    s = storyHint(),
    info = "";
  if (goal) {
    let angle = Math.atan2(goal.x - p.x, p.z - goal.z);
    let diff = Math.atan2(sin(angle - p.yaw), cos(angle - p.yaw));
    info =
      (diff < -0.23 ? "‹  " : diff > 0.23 ? "  ›  " : "•  ") +
      Math.round(dist(p, goal)) +
      " м  " +
      safeText(goal.label || "");
  }
  let compass = ["С", "СВ", "В", "ЮВ", "Ю", "ЮЗ", "З", "СЗ"][((Math.round((p.yaw * 4) / PI) % 8) + 8) % 8];
  $("#objective").innerHTML =
    (w.story ? tag(chapters[w.story]) + "<div>" + s + "</div>" : "") +
    (info ? "<small>" + info + "</small>" : "");
  $("#heading").textContent = compass + "   ·   " + clockString() + "   ·   " + seasons[w.season];
  $("#subtitles").textContent =
    w.story === 1 && w.arrival < 18
      ? busLine()
      : w.ride
        ? keyLabel("use") + "  Слезть   ·   " + keyLabel("back") + "  Тормоз"
        : fishing
          ? fishLine()
          : w.elapsed < w.lineTo
            ? w.line
            : "";
  if (photoMode) photoHud();
}

// Viktor's optional photo walk follows the west shore and the ridge back to the lodge.
const patrolStops = [
  {
    x: 870,
    z: 215,
    label: "Озеро",
    line: "На старом снимке вместо причала был только один столб. Он всё ещё здесь, самый тёмный.",
  },
  {
    x: 578,
    z: 372,
    label: "Сады",
    line: "Старые яблони почти сомкнулись над дорогой. К скалам ведёт тропа через равнину.",
  },
  { x: 785, z: 710, label: "Скалы", line: "Скамья на месте. А за ней видно, как лес отвоевал край поля." },
  {
    x: 1090,
    z: 294,
    label: "Мост",
    line: "Последний кадр. Теперь пора на кордон, пока дождь не залил объектив.",
  },
  { x: 1099, z: 515, label: "Кордон" },
];
function patrolShot() {
  const w = world,
    q = patrolStops[w.flags.negatives || 0];
  if (!w.flags.patrol || w.story !== 3 || !q?.line || dist(player, q) > 24) return;
  w.flags.negatives = (w.flags.negatives || 0) + 1;
  w.line = q.line;
  w.lineTo = w.elapsed + 9;
  if (w.route[0]?.label === q.label) w.route.shift();
  if (w.flags.negatives === 4) {
    w.flags.photoWalk = true;
    w.folk[0].trust += 2;
    w.wallImage = w.photos.length;
  }
}
