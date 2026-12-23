// Route vertices are also the control points on the paper map.
const crossroads = new Map(),
  cast = [
    [
      "Виктор",
      "лесник",
      "Male_Adventurer",
      4,
      11,
      "Зрелый. Следит за настилом через овраг.",
      "Отец называл этот мост Дружбой. Если доски мокрые, держись ближе к середине.",
      [5, 9, 11],
    ],
    [
      "Степан",
      "рыбак",
      "Male_Farmer",
      6,
      6,
      "Пожилой. Чинит снасти у причала.",
      "Тише… Видишь, как круги расходятся? Тут окунь дежурит, чуть не по часам.",
      [6, 7],
    ],
    [
      "Лида",
      "грибница",
      "Female_Worker",
      10,
      2,
      "Зрелая. Знает старую лесную дорогу.",
      "Все за грибами, а мне бы просто снова пройти к родной улице. Забыла, на какой развилке свернуть.",
      [1, 12],
    ],
    [
      "Кира",
      "фотограф",
      "Female_Casual",
      11,
      0,
      "Молодая. Готовит выставку о лесных тропах.",
      "Я птиц снимаю, а снимки все с ветками. Умеют же спрятаться!",
      [0, 4, 3],
    ],
    [
      "Михаил",
      "отшельник",
      "Male_Casual_Hoodie",
      9,
      9,
      "Пожилой. Поднимается на вышку перед рассветом.",
      "Отсюда сразу видно, кто печку затопил. Когда-то дым шёл из каждого двора.",
      [8, 10],
    ],
    [
      "Надя",
      "местная жительница",
      "Female_Adventurer",
      10,
      3,
      "Зрелая. Ищет семейный альбом.",
      "В июле здесь вся улица пахла яблоками. Особенно наш двор, у колодца.",
      [2, 13],
    ],
    [
      "Костя",
      "лесной рабочий",
      "Male_Worker",
      4,
      8,
      "Молодой. Проверяет опоры моста.",
      "Третья с краю доска скрипит. Уже и смазал, и заменил. Видно, дело в сапогах.",
      [5, 11],
    ],
    [
      "Антон",
      "турист",
      "Male_Casual_Hoodie",
      11,
      6,
      "Молодой. Собирает рассказы в пути.",
      "Рюкзак весь путь звенел, а на поляне вдруг перестал. Где ж я котелок-то выронил?",
      [14, 0],
    ],
    [
      "Вера",
      "путешественница",
      "Female_Adventurer",
      6,
      1,
      "Взрослая. Записывает пение птиц.",
      "У меня в записной книжке есть маршрут от старых садов до самых скал.",
      [12, 4],
    ],
    [
      "Саша",
      "отдыхающий",
      "Male_Farmer",
      6,
      7,
      "Взрослый. Готовит обед для друзей.",
      "С палаткой я управился. Теперь объясни, куда спряталось озеро за этим камышом?",
      [6, 7],
    ],
  ];
for (let line of paths) {
  let prev;
  for (let [x, z] of line) {
    let k = x + "," + z;
    if (!crossroads.has(k)) crossroads.set(k, { x, z, k, links: [] });
    let a = crossroads.get(k);
    if (prev) {
      prev.links.push(a);
      a.links.push(prev);
    }
    prev = a;
  }
}
const nearestNode = (p) => [...crossroads.values()].reduce((a, b) => (dist(a, p) < dist(b, p) ? a : b));
function trail(from, to) {
  let a = nearestNode(from),
    b = nearestNode(to),
    queue = [a],
    via = new Map([[a, null]]),
    cost = new Map([[a, 0]]);
  while (queue.length) {
    queue.sort((x, y) => cost.get(y) - cost.get(x));
    let i = queue.pop();
    if (i === b) break;
    for (let j of i.links) {
      let c = cost.get(i) + dist(i, j);
      if (c < (cost.get(j) ?? Infinity)) {
        via.set(j, i);
        cost.set(j, c);
        queue.push(j);
      }
    }
  }
  let path = [];
  if (via.has(b)) for (let i = b; i; i = via.get(i)) path.unshift({ x: i.x, z: i.z });
  return path;
}
const people = new Map();
function initFolk(w) {
  const random = rng(w.seed);
  w.folk = cast.slice(0, w.peopleCount).map(([name, role, model, home, day], i) => {
    let pos = i === 0 && w.story ? { x: 1056, z: 204 } : xy(places[day]);
    if (i === 1) pos = { x: 870.85, z: 214 };
    if (i === 6) pos = { x: 1091, z: 290 };
    if (i === 0 && !w.story) pos = { x: 1097, z: 515 };
    if (i > 6) {
      name = choose(i === 8 ? ["Зоя", "Вера", "Маша"] : ["Семён", "Антон", "Пётр", "Саша"], random);
      pos = xy(places[choose([1, 2, 3, 5, 6, 10], random)]);
    }
    return {
      ...pos,
      i,
      name,
      role,
      model,
      home,
      day,
      a: -1.9,
      trust: 0,
      met: 0,
      history: [],
      path: [],
      pause: 10 + i * 4,
      goal: -1,
      shift: random() * 70,
      scale: 0.94 + random() * 0.08,
    };
  });
}
function clearFolk() {
  for (let g of people.values()) recycleRig(g);
  people.clear();
}
function moveFolk(dt) {
  let w = world;
  for (let n of w.folk) {
    let d = dist(n, player),
      far = d > 82,
      m = people.get(n.i),
      clock = w.minutes % 1440;
    if (far && m) {
      recycleRig(m);
      people.delete(n.i);
    }
    if (far && frame % 18 !== n.i % 18) continue;
    let t = far ? dt * 18 : dt;
    let staying = n.i === 0 && (w.story === 1 || w.story === 2 || w.story === 5);
    let off = w.rain > 0.42 || clock < 362 + n.shift || clock > 1150 - n.shift - (w.season === 3 ? 112 : 0);
    let dest = n.visitUntil > w.elapsed ? n.visit : off ? n.home : n.day;
    if (!n.i && w.story >= 3) dest = 4;
    if (n.goal !== dest && !staying) {
      let target =
        dest === 4
          ? { x: 1097, z: 513 + n.i * 0.5 }
          : dest === 6 && n.i === 1
            ? { x: 870.85, z: 214 }
            : xy(places[dest]);
      n.path = dist(n, target) < 7 ? [] : trail(n, target);
      if (n.path.length) n.path.push(target);
      n.goal = dest;
      n.pause = 0;
    }
    let walking = false;
    if (!staying && d > 2.8) {
      n.pause -= t;
      if (n.pause <= 0 && !n.path.length && !off && n.i !== 1) {
        let node = nearestNode(n),
          q = choose(node.links),
          f = min(1, 12 / dist(q, node));
        n.path = [
          { x: mix(node.x, q.x, f), z: mix(node.z, q.z, f) },
          { x: node.x, z: node.z },
        ];
        n.pause = 5 + Math.random() * 28;
      }
      if (n.path.length && n.pause <= 0) {
        let q = n.path[0],
          h = dist(n, q);
        if (h < 0.48) {
          n.path.shift();
          n.pause = n.path.length ? 0.3 : 22;
        } else {
          let a = Math.atan2(q.x - n.x, q.z - n.z),
            step = min(h, t * (off ? 1.61 : 1.22));
          for (let angle of [a, a + 0.66, a - 0.66, a + 1.45, a - 1.45]) {
            let x = n.x + sin(angle) * step,
              z = n.z + cos(angle) * step,
              y = floorAt(x, z, 99);
            if (!inside(x, z) || blocked(x, z, y) || (waterAt(x, z) && y < waterAt(x, z).y - 0.1)) continue;
            n.x = x;
            n.z = z;
            n.a = angle;
            walking = true;
            break;
          }
          if (!walking) {
            n.pause = 3;
            n.path.shift();
          }
        }
      }
    } else if (d < 8) n.a = Math.atan2(player.x - n.x, player.z - n.z);
    if (far) continue;
    if (d < 0.8 && d > 0.01) {
      let u = n.x + ((n.x - player.x) * (0.82 - d)) / d,
        v = n.z + ((n.z - player.z) * (0.82 - d)) / d;
      if (!blocked(u, v, floorAt(u, v, 99))) {
        n.x = u;
        n.z = v;
      }
    }

    if (!m) {
      m = rig(n.model, n.scale, n.i > 6 ? 0xb4d6b5 : 0xffffff);
      people.set(n.i, m);
    }
    m.position.set(n.x, floorAt(n.x, n.z, 99), n.z);
    n.recoil = max(0, (n.recoil || 0) - dt);
    m.rotation.x = n.recoil ? -0.23 * sin((n.recoil * PI) / 0.55) : 0;
    m.rotation.y += Math.atan2(sin(n.a - m.rotation.y), cos(n.a - m.rotation.y)) * min(1, 8 * t);
    let greet = d < 7 && w.elapsed > (n.hello ?? -50) + 55;
    if (greet) {
      n.hello = w.elapsed;
      if (n.met && n.trust > 0) toast(n.name + " · Здорово! Опять в поход?");
    }
    animateRig(
      m,
      walking
        ? "Walk"
        : w.elapsed - (n.hello ?? -99) < 2.5
          ? "Wave"
          : n.i === 1 || n.i === 2
            ? "Interact"
            : "Idle_Neutral",
      t,
    );
  }
}
function say(n, words, replies) {
  let buttons = replies
    .map(
      ([label], i) =>
        '<button class="reply" data-reply="' + i + '">' + (i + 1) + "　" + label + "</button>",
    )
    .join("");
  screenSet(
    "dialog",
    '<section class="conversation"><div class="mono">' +
      n.role +
      "</div><h2>" +
      n.name +
      "</h2><p>" +
      words +
      "</p>" +
      buttons +
      "</section>",
    "talk",
  );
  for (let b of screenEl.querySelectorAll("[data-reply]"))
    b.onclick = () => {
      sound("dig_snappy", 0.19);
      replies[+b.dataset.reply][1]();
    };
}
function talk(n) {
  let w = world,
    first = !n.met;
  n.met++;
  n.history.push("День " + (1 + floor(w.minutes / 1440)) + " · " + clockString());
  n.history = n.history.slice(-8);
  if (n.i === 0 && w.story === 1) {
    return say(n, "Проверь рюкзак, пока автобус близко. Дожди у нас всерьёз. Карту дать?", [
      [
        "Да, я уже готов.",
        () => {
          w.story = 2;
          talk(n);
        },
      ],
      ["Я пока осмотрюсь.", resume],
    ]);
  }
  if (n.i === 0 && w.story === 2) {
    function chooseRoad(long) {
      if (!count("map")) give(stack("map"), true);
      w.story = 3;
      w.changeAt = w.minutes + 440;
      w.flags.patrol = long;
      w.route = long
        ? patrolStops.map((q) => ({ ...q }))
        : [
            { x: 1090, z: 294, label: "Мост" },
            { x: 1050, z: 440, label: "Роща" },
            { x: 1099, z: 515, label: "Кордон" },
          ];
      mapPanel();
    }
    const accept = (kind) => {
      n.trust += kind;
      n.history.push(kind > 0 ? "Разговор у остановки" : "Короткая встреча");
      let choices = [["Взять карту и идти через мост", () => chooseRoad(false)]];
      if (kind > 0)
        choices.push([
          "А если пройтись с фотоаппаратом?",
          () =>
            say(
              n,
              "Отец снимал лес каждый август с одних и тех же мест. Я бы продолжил, да сменщик заболел. Если хочешь, пройдись по его маршруту. Начни с озера. Если погода испортится, сворачивай прямо к дому.",
              [
                ["Пройти большой круг и собрать четыре снимка", () => chooseRoad(true)],
                ["Лучше сразу к кордону.", () => chooseRoad(false)],
              ],
            ),
        ]);
      say(
        n,
        kind > 0
          ? "Тогда держи мою карту. Найдёшь мост — считай, дома. Вход с запада. Если дождь прижмёт, не жди меня, открывай сам."
          : "Карта всё же пригодится. По южной тропе через мост, в роще держись левее. Кордон будет по левую руку.",
        choices,
      );
    };
    return say(
      n,
      "С последнего? Я Виктор, за лесом здесь смотрю. В городе, поди, солнце ещё? А тут с запада уже гремит. До моего кордона дойдёшь?",
      [
        ["Я за тишиной приехал. Покажете дорогу?", () => accept(1)],
        ["Я с палаткой. Где переждать дождь?", () => accept(0)],
        ["Спасибо, я сам разберусь.", () => accept(-1)],
      ],
    );
  }
  if (!n.i && w.story === 5)
    return say(
      n,
      (w.flags.photoWalk
        ? "Сравнил снимки — на месте отцовской поляны теперь целый лес. Одну фотографию я повесил у окна. Спасибо тебе! "
        : "") +
        "Выспался? За ночь смыло следы под мостом. А у озера Степан уже с рассвета. Я пойду на вышку, там в ясное утро видно обе дороги. Ты сегодня куда?",
      ["К воде", "На гору", "Пройдусь без плана"].map((label, i) => [
        label,
        () => {
          w.story = 0;
          w.flags.finished = true;
          w.route = i === 2 ? [] : [{ ...xy(places[i === 0 ? 6 : 9]), label }];
          startQuest(11);
          if (i !== 2) startQuest(i === 0 ? 6 : 8);
          resume();
          save();
          toast("Пролог завершён · Дневник " + keyLabel("journal"));
        },
      ]),
    );
  if (n.i === 0 && w.quests[9] === 1) {
    finishQuest(9);
    n.trust++;
    return say(
      n,
      "От Нади? Почерк ещё с первого класса узнаю. Ты уж передай, за яблонями я присматриваю.",
      [["Хорошо, передам.", resume]],
    );
  }
  let q = cast[n.i][7].find((i) => !w.quests[i]);
  let options = [];
  if (q !== undefined)
    options.push([
      "О чём вы хотели попросить?",
      () =>
        say(n, stories[q][1], [
          [
            "Договорились.",
            () => {
              startQuest(q);
              n.trust++;
              n.history.push("Обещание · " + stories[q][0]);
              resume();
            },
          ],
          [
            "Сейчас не возьмусь.",
            () => {
              n.trust--;
              n.history.push("Отказ · " + stories[q][0]);
              resume();
            },
          ],
        ]),
    ]);
  if (n.trust > 1)
    options.push([
      "Как раньше жили в Капанях?",
      () =>
        say(n, localTales[n.i], [
          [
            "Запомню. Спасибо!",
            () => {
              w.notes.unshift({ time: n.name + " · " + clockString(), text: localTales[n.i] });
              resume();
            },
          ],
        ]),
    ]);
  if (n.trust > 0)
    options.push([
      "Обменять две ветки на воду",
      () => {
        if (!pay({ stick: 2 })) return toast("Понадобятся две сухие ветки");
        give(stack("water"), true);
        n.history.push("Обменяли воду на ветки");
        n.trust++;
        resume();
      },
    ]);
  if (n.i === 5 && w.quests[2] === 1 && w.book.secrets[7])
    options.unshift([
      "Показать тетрадь из сушилки",
      () => {
        finishQuest(2);
        n.trust += 2;
        resume();
      },
    ]);
  if (n.i === 2 && w.quests[1] === 1 && w.book.places[10])
    options.unshift([
      "Нарисовать дорогу в деревню",
      () => {
        finishQuest(1);
        n.home = 10;
        n.visit = 10;
        n.visitUntil = w.elapsed + 300;
        resume();
      },
    ]);
  if (n.i === 3 && w.book.secrets[11] && w.quests[0] === 1)
    options.unshift([
      "Вернуть камеру",
      () => {
        finishQuest(0);
        n.trust += 2;
        resume();
      },
    ]);
  if (n.trust < 1)
    options.push([
      "Предложить сухари",
      () => {
        if (!pay({ bread: 1 })) return toast("В рюкзаке нет сухарей");
        n.trust++;
        n.history.push("Поделились сухарями");
        resume();
      },
    ]);
  options.push(["До встречи!", resume]);
  let words = first
    ? cast[n.i][6]
    : n.trust < 0
      ? "А, опять вы. Ну, что на этот раз?"
      : n.trust > 1
        ? "Радость-то какая! Проходи, у меня и для тебя кое-что найдётся."
        : w.rain > 0.3
          ? "Как же льёт. Переждём под крышей?"
          : cast[n.i][6] + " Раз уж мы опять встретились…";
  say(n, words, options);
}

const localTales = [
  "Как-то весной снесло мост. С двух берегов собрались соседи с досками. А мерили-то шагами! У нас настил на полметра выше вышел. До осени ходили по ступеньке.",
  "Сейчас камыш вон где. А раньше здесь спускали лодку прямо от этой берёзы. Отец на ней букву С ножом вывел.",
  "По пятницам автобус пах грибами. Пока доедем до города, весь салон уже знал, у кого сколько белых.",
  "В деревне снимки сушили на бельевой верёвке. Пол-улицы успевало посмотреть раньше, чем хозяин приходил за заказом.",
  "Зимой на вышку поднимались вдвоём. Один с термосом, другой с запасными рукавицами. Лестница-то с утра вся в инее.",
  "У колодца раньше часы висели. Все по ним сверялись, а заводить их забывали. Так однажды всей улицей на автобус опоздали.",
  "Первые указатели я ещё школьником красил. Синий цвет был один на весь район. Остатки краски отец на лодку пустил.",
  "На этой поляне у нас был первый поход. Продержались до девяти вечера. Потом нас бабушка позвала есть пироги.",
  "Через старый сад шла дорога к школе. Осенью в портфеле яблок было больше, чем тетрадей.",
  "Степан называет озеро морем. Говорит, маленьким оно ему казалось только с вышки.",
];
