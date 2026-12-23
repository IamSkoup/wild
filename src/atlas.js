const safeText = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
function mapPanel() {
  if (world.story < 3 && world.story && !count("map"))
    return toast("Карты пока нет. Поговорите с Виктором.");
  let c = paperMap(),
    ctx = c.getContext("2d");
  ctx.translate(-120, -60);
  const labels = [];
  function label(x, z, text, color = "#322c1a", size = 23) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, z, 5, 0, tau);
    ctx.fill();
    ctx.font = "600 " + size + "px Golos";
    let w = ctx.measureText(text).width,
      left = clamp(x + 12, 130, 1525 - w),
      top = z - 10;
    for (let i = 0; i < 18; i++) {
      let y = z - 10 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (size + 10);
      if (
        y > size + 76 &&
        y < 905 &&
        !labels.some((b) => left < b.right && left + w > b.left && y > b.top && y - size < b.bottom)
      ) {
        top = y;
        break;
      }
    }
    labels.push({ left: left - 5, right: left + w + 5, top: top - size - 5, bottom: top + 6 });
    if (abs(z - top) > 16) {
      ctx.beginPath();
      ctx.moveTo(x, z);
      ctx.lineTo(left - 5, top - size * 0.38);
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    ctx.strokeStyle = "#ecddbd";
    ctx.lineWidth = 5;
    ctx.strokeText(text, left, top);
    ctx.fillText(text, left, top);
  }
  for (let [i, [name, x, z]] of places.entries())
    if (world.book.places[i] || [4, 6, 8, 9, 11].includes(i)) label(x, z, name);
  for (let [i, [name, x, z]] of secrets.entries())
    if (world.book.secrets[i]) label(x, z, name, "#8a5520", 16);
  for (let { x, z } of abandoned) ctx.fillRect(x - 4, z - 4, 9, 8);
  label(world.niva.x, world.niva.z - 6, "Нива", "#913717", 19);
  label(trader.x, trader.z, "◆ Лавка", "#784721", 21);
  label(mine.x, mine.z, "Штольня", "#683d29", 21);
  for (let q of depots) label(q.x, q.z, q.title, "#685637", 18);
  ctx.strokeStyle = "#b34725";
  ctx.lineWidth = 3;
  ctx.setLineDash([6, 5]);
  ctx.beginPath();
  if (world.exact) ctx.moveTo(player.x, player.z);
  for (let q of world.route) ctx.lineTo(q.x, q.z);
  ctx.stroke();
  ctx.setLineDash([]);
  world.route.forEach((q, i) => label(q.x, q.z, i + 1 + ". " + q.label, "#8b3926"));
  if (world.exact) {
    ctx.save();
    ctx.translate(player.x, player.z);
    ctx.rotate(player.yaw);
    ctx.fillStyle = "#a0371b";
    ctx.strokeStyle = "#fff4de";
    ctx.beginPath();
    ctx.moveTo(0, -17);
    ctx.lineTo(10, 12);
    ctx.lineTo(0, 8);
    ctx.lineTo(-10, 12);
    ctx.closePath();
    ctx.stroke();
    ctx.fill();
    ctx.restore();
  }
  panel(
    "map",
    "Капани · путевая карта",
    '<div class="sheet"></div><div class="actions"><input id="pin" maxlength="28" placeholder="Подпись метки">' +
      btn("Убрать последнюю", "world.route.pop();mapPanel()", false, world.route.length ? "" : "disabled") +
      btn("В путь", "resume()", true) +
      "</div><small>Колесо мыши меняет масштаб. Щелчок ставит метку. Пунктир соединяет метки по порядку.</small>",
    false,
    "resume()",
  );
  const wrap = $(".sheet");
  wrap.append(c);
  let zoom = 1;
  c.onwheel = (e) => {
    e.preventDefault();
    let r = c.getBoundingClientRect(),
      u = (e.clientX - r.left) / r.width,
      v = (e.clientY - r.top) / r.height;
    let prev = zoom;
    zoom = clamp(zoom * (e.deltaY < 0 ? 1.3 : 1 / 1.3), 1, 4);
    if (zoom === prev) return;
    wrap.style.width = wrap.clientWidth + "px";
    wrap.style.height = wrap.clientHeight + "px";
    wrap.style.display = "block";
    wrap.style.overflow = "auto";
    c.style.maxWidth = "none";
    c.style.maxHeight = "none";
    c.style.width = (r.width * zoom) / prev + "px";
    c.style.height = (r.height * zoom) / prev + "px";
    wrap.scrollLeft += u * (c.clientWidth - r.width);
    wrap.scrollTop += v * (c.clientHeight - r.height);
  };
  c.onclick = (e) => {
    let b = c.getBoundingClientRect(),
      x = ((e.clientX - b.left) * 1420) / b.width + 120,
      z = ((e.clientY - b.top) * 860) / b.height + 60;
    if (!inside(x, z)) return toast("За границей леса");
    world.route.push({ x, z, label: $("#pin").value || "Метка" });
    mapPanel();
  };
}
function journal(tab = 0) {
  let w = world,
    b = w.book,
    titles = [
      "Путь",
      "Задания",
      "Люди",
      "Звери",
      "Растения",
      "Места",
      "Записки",
      "Снимки",
      "Заметки",
      "Итоги",
      "Навыки",
    ];
  let card = (title, text) =>
      "<article><h3>" + safeText(title) + "</h3><p>" + safeText(text) + "</p></article>",
    content = "";
  if (!tab)
    content =
      card(
        chapters[w.story],
        storyHint() || "Можно вернуться к озеру, подняться на вышку или остаться на кордоне.",
      ) +
      chapters
        .slice(1, w.flags.finished ? 6 : w.story || 1)
        .map((s, j) =>
          card(
            s,
            [
              "Я вышел из автобуса с одним рюкзаком. Впервые за год мне некуда спешить.",
              "На развилке встретил Виктора. Теперь у меня есть карта.",
              "Мост гудел под ногами. Дождь догнал у самой рощи.",
              "В ящике нашёл сухари, на кровати — чистое одеяло. Весь вечер по крыше стучал дождь.",
              "Виктор ушёл обходить лес. У меня впереди целый день.",
            ][j],
          ),
        )
        .join("");
  if (tab === 1)
    for (let [i, q] of stories.entries())
      if (w.quests[i])
        content += card((w.quests[i] === 2 ? "✓  " : "◇  ") + q[0], w.quests[i] === 2 ? q[2] : q[1]);
  if (tab === 2)
    for (let n of w.folk)
      if (n.met)
        content += card(
          n.name + " · " + n.role,
          cast[n.i][5] + " База — " + places[n.home][0] + ". " + n.history.join(" / "),
        );
  if (tab === 3)
    for (let k in b.animals)
      content += card(
        species[k][0],
        {
          squirrel: "Уходит от человека вверх по ближайшему стволу.",
          frog: "Встречается в траве у кромки озера. Лучше слышна в сумерках.",
          hare: "Предпочитает траву на краю полей. При опасности быстро уходит в заросли.",
          boar: "Встречается в подлеске и садах. Лучше наблюдать издалека.",
          duck: "Кряквы держатся вместе на воде. Зимой озеро пустеет.",
          deer: "Встречается в полях небольшими группами. Настораживается при беге.",
          wolf: "Чаще держится в глубине леса. Присутствие волка тревожит косуль.",
          fox: "Любит выходить к краю просеки. Для снимка лучше присесть.",
          eagle: "Кружит в потоках тёплого воздуха над обрывами.",
          bird: "Вспархивает из травы, когда подходишь близко.",
          crow: "Часто у остановки и в деревне.",
        }[k],
      );
  if (tab === 4) for (let k in b.plants) content += card(items[k].name, items[k].desc);
  if (tab === 5)
    for (let k in b.places)
      content +=
        card(places[k][0], places[k][3]) + btn("Добавить в маршрут", "markPlace(" + Number(k) + ")");
  if (tab === 6) {
    for (let k in b.secrets) content += card(secrets[k][0], secrets[k][3]);
    if (w.flags.letter) content += card("Листок на столе", "Витя, как там наши яблони? Надя.");
  }
  if (tab === 7)
    for (let [i, q] of w.photos.entries())
      content +=
        '<figure><img width="100%" src="' +
        q.img +
        '"><figcaption>' +
        safeText(q.caption) +
        "　" +
        btn("Скачать", "exportPhoto(" + i + ")") +
        btn("Повесить на кордоне", "pinPhoto(" + i + ")") +
        "</figcaption></figure>";
  if (tab === 8)
    content =
      '<textarea id="note" maxlength="1000" placeholder="Что запомнилось сегодня?"></textarea>' +
      btn("Сделать запись", "noteDown()", true) +
      w.notes.map((a) => card(a.time, a.text)).join("");
  if (tab === 10) content = bookProgress();
  if (tab === 9)
    content =
      statLines({
        ...stats,
        time: w.elapsed,
        days: floor(w.minutes / 1440),
        area: Object.keys(w.visited).length,
      }) +
      metric("Места", Object.keys(b.places).length + " / " + places.length) +
      metric("Тайники", Object.keys(b.secrets).length + " / " + secrets.length) +
      metric("Истории завершены", Object.values(w.quests).filter((x) => x === 2).length + " / 15");
  panel(
    "journal",
    "Полевой дневник",
    '<div class="book"><div class="sections">' +
      titles.map((s, i) => btn(s, "journal(" + i + ")", tab === i)).join("") +
      '</div><div class="scroll pages">' +
      (content || "<p>Здесь пока чистая страница.</p>") +
      "</div></div>",
    false,
    "resume()",
  );
}
function markPlace(i) {
  world.route.push({ ...xy(places[i]), label: places[i][0] });
  mapPanel();
}
function noteDown() {
  if (!$("#note").value.trim()) return;
  world.notes.unshift({ time: clockString() + " · " + closestPlace()[0], text: $("#note").value.trim() });
  journal(8);
  save();
}
function pinPhoto(i) {
  world.wallImage = world.photos.length - i;
  hangPhoto();
  save();
  toast("Снимок висит на кордоне");
}
function exportPhoto(i) {
  let a = document.createElement("a");
  a.download = "Капани-" + (world.photos.length - i) + ".jpg";
  a.href = world.photos[i].img;
  a.click();
}
