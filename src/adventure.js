// Creative mode has its own world slot. Flight is part of the saved character.
function toggleFlight() {
  if (!creative()) return;
  let p = player;
  if (p.flying && blocked(p.x, p.z, floorAt(p.x, p.z)))
    return toast("Сместитесь в сторону, под вами препятствие");
  p.perch = null;
  p.flying = !p.flying;
  velocity.setScalar(0);
  vy = 0;
  landed = swim = sitting = crouch = running = false;
  if (p.flying) p.y = max(p.y + 1.1, elevation(p.x, p.z) + 1.1);
  toast(
    p.flying
      ? "Полёт · " +
          keyLabel("jump") +
          " вверх · " +
          keyLabel("manage") +
          " вниз · " +
          keyLabel("run") +
          " быстрее"
      : "Полёт выключен",
  );
}
function flyMove(dt) {
  let p = player,
    x = p.x,
    z = p.z;
  let f = Number(!!keys.up) - Number(!!keys.back),
    side = Number(!!keys.right) - Number(!!keys.left),
    lift = Number(!!keys.jump) - Number(!!(keys.duck || keys.manage));
  const dir = V(sin(p.yaw) * f + cos(p.yaw) * side, lift, -cos(p.yaw) * f + sin(p.yaw) * side).normalize();
  velocity.lerp(dir.multiplyScalar(keys.run ? 32 : 10), 1 - exp(-dt * 10));
  let nx = x + velocity.x * dt,
    nz = z + velocity.z * dt;
  if (inside(nx / S, z / S)) p.x = nx;
  if (inside(p.x / S, nz / S)) p.z = nz;
  let ground = elevation(p.x, p.z);
  p.y = clamp(p.y + velocity.y * dt, ground, 150);
  stats.distance += hypot(x - p.x, z - p.z);
  stats.max = max(stats.max, dist(p, start));
  world.visited[floor(p.x / 20) + "_" + floor(p.z / 20)] = 1;
  return false;
}
let grantAmount = 1;
function resourceMenu() {
  if (!creative() || trial) return;
  panel(
    "catalog",
    "Креатив",
    '<div class="split supply"><input id="filterItem" type="search" placeholder="Поиск по названию" aria-label="Найти предмет"><div class="row"><span>Взять</span>' +
      [1, 10, 50]
        .map(
          (n) =>
            '<button class="' +
            (n === grantAmount ? "action" : "btn") +
            '" data-qty="' +
            n +
            '">×' +
            n +
            "</button>",
        )
        .join("") +
      "</div></div>" +
      '<div class="scroll supplyGrid"></div><div class="split"><small id="receipt">Выберите предмет. Крупный груз берётся по одному.</small>' +
      btn("В игру", "resume()", true) +
      "</div>",
    false,
    "resume()",
  );
  let grid = $(".supplyGrid");
  grid.innerHTML = Object.entries(items)
    .map(
      ([t, o]) =>
        '<button class="supplyTile" data-item="' +
        t +
        '" title="' +
        o.desc +
        '">' +
        imageTag(t) +
        "<span>" +
        o.name +
        "</span><small>" +
        (bulky.includes(t) ? "В руки" : "Есть " + count(t)) +
        "</small></button>",
    )
    .join("");
  $("#filterItem").oninput = (e) => {
    let search = e.target.value.trim().toLowerCase().replaceAll("ё", "е");
    for (let b of grid.children)
      b.hidden = !items[b.dataset.item].name.toLowerCase().replaceAll("ё", "е").includes(search);
    grid.scrollTop = 0;
    $("#receipt").textContent = grid.querySelector("button:not([hidden])")
      ? "Нажмите на предмет, чтобы взять его."
      : "Предметы не найдены";
  };
  for (let b of document.querySelectorAll("[data-qty]"))
    b.onclick = () => {
      grantAmount = Number(b.dataset.qty);
      for (let x of b.parentElement.querySelectorAll("button")) x.className = x === b ? "action" : "btn";
    };
  grid.onclick = (e) => {
    let b = e.target.closest("[data-item]");
    if (!b) return;
    let t = b.dataset.item,
      heavy = bulky.includes(t),
      n = heavy || toolsById[t] ? 1 : grantAmount;
    if (heavy && player.perch) return ($("#receipt").textContent = "Сначала спуститесь с дерева.");
    if (heavy && player.load) {
      dropAt(player.load);
      player.load = null;
    }
    if (!give(stack(t, n))) return;
    $("#receipt").textContent = "Взято · " + items[t].name + " × " + n;
    if (!heavy) b.querySelector("small").textContent = "Есть " + count(t);
    sound("dig_snappy", 0.4);
  };
}
// Transform each candidate fork of the actual generated tree into world coordinates.
function startClimb(tree) {
  if (player.load) return toast("Освободите руки · " + keyLabel("drop"));
  if (!landed || swim || player.flying || dist(tree, player) > 2.9) return;
  if (player.st < 26) return toast("Восстановите выносливость");
  const p = player,
    base = { x: p.x, y: p.y, z: p.z };
  const transform = (v) => ({
    x: tree.x + tree.s * (v.x * cos(tree.a) + v.z * sin(tree.a)),
    y: tree.y + v.y * tree.height,
    z: tree.z + tree.s * (v.z * cos(tree.a) - v.x * sin(tree.a)),
  });
  const sites = climbSites[tree.type]
    .map((q) => ({ seat: transform(q.seat), fork: transform(q.trunk) }))
    .filter(
      (q) =>
        inside(q.seat.x / S, q.seat.z / S) &&
        q.seat.y > base.y + 1.15 &&
        !blocked(q.seat.x, q.seat.z, q.seat.y, tree),
    )
    .sort((a, b) => dist(a.seat, p) - dist(b.seat, p));
  if (!sites.length) return toast("На этой стороне нет доступной ветки");
  let { seat, fork } = sites[0],
    n = tree.type >= 5 ? 3 : 4;
  let first = choose(["left", "right"]),
    other = first === "left" ? "right" : "left";
  velocity.setScalar(0);
  vy = 0;
  sitting = false;
  landed = false;
  crouch = running = false;
  keys = {};
  activeItem = "";
  trial = {
    tree: true,
    type: "climb",
    base,
    seat,
    fork,
    seq: [first, "jump", other, "jump"].slice(0, n),
    count: 0,
    time: 3,
    left: 3,
    progress: 0,
  };
  sound("wood", 0.47);
}
function nextCheck() {
  return 24 + Math.random() * 28 - world.wind * 7;
}
function descendTree() {
  if (!player.perch) return;
  let { base, seat } = player.perch;
  trial = { tree: true, type: "down", base, seat, progress: 1 };
  player.perch = null;
  keys = {};
  sound("wood", 0.42);
}
function treeKey(a) {
  let q = trial;
  if (q.type === "down" || q.type === "fall" || q.count >= q.seq.length) return;
  if (q.seq[q.count] !== a) {
    if (["left", "right", "jump"].includes(a)) q.left = max(0, q.left - 0.44);
    return;
  }
  q.count++;
  q.left = q.time;
  reach = 1;
  sound("wood", 0.6);
  if (!creative()) player.st = max(0, player.st - 5);
  if (q.type === "balance" && q.count === q.seq.length) {
    player.perch.wait = nextCheck();
    trial = null;
    keys = {};
    toast("Равновесие восстановлено");
  }
}
function tickTree(dt) {
  let p = player,
    q = trial;
  if (p.perch && !q) {
    p.st = min(STAMINA, p.st + dt * 5);
    p.perch.wait -= dt;
    if (p.perch.wait <= 0) {
      let seq = [choose(["left", "right", "jump"])];
      trial = {
        tree: true,
        type: "balance",
        seq,
        count: 0,
        time: 3.1,
        left: 3.1,
        base: p.perch.base,
        seat: p.perch.seat,
        progress: 1,
      };
      sound("dig_snappy", 0.87);
    }
    return false;
  }
  if (!q) return false;
  if (q.type === "climb" || q.type === "balance") {
    if (q.count < q.seq.length) q.left -= dt;
    if (q.left <= 0) {
      p.perch = null;
      q.type = "fall";
      q.from = { x: p.x, y: p.y, z: p.z };
      q.elapsed = 0;
      q.duration = sqrt(max(0.01, (p.y - q.base.y) / 7));
      keys = {};
      sound("dig_snappy", 0.85);
    }
  }
  if (q.type === "balance") return false;
  if (q.type === "fall") {
    q.elapsed += dt;
    const f = clamp(q.elapsed / q.duration);
    p.x = mix(q.from.x, q.base.x, f);
    p.z = mix(q.from.z, q.base.z, f);
    p.y = mix(q.from.y, q.base.y, f * f);
    if (f >= 1) {
      let height = q.from.y - q.base.y;
      trial = null;
      landed = true;
      vy = 0;
      if (height > 1.2) {
        hurt(min(72, height * 6), "Падение с дерева", true);
        sound("hard", 0.82);
      }
      if (!dead) toast(height > 1.2 ? "Вы сорвались с ветки" : "Не удалось зацепиться");
    }
    return false;
  }
  q.progress =
    q.type === "down"
      ? max(0, q.progress - dt * 0.68)
      : min(q.count / q.seq.length, q.progress + dt * 0.89);
  let f = q.progress;
  p.x = mix(q.base.x, q.seat.x, f);
  p.z = mix(q.base.z, q.seat.z, f);
  p.y = mix(q.base.y, q.seat.y, f);
  if (f === 1 && q.type === "climb") {
    p.perch = { base: q.base, seat: q.seat, wait: nextCheck() };
    p.yaw = Math.atan2(q.seat.x - q.fork.x, q.fork.z - q.seat.z);
    p.pitch = -0.21;
    trial = null;
    keys = {};
    sound("wood", 0.38);
  } else if (f === 0 && q.type === "down") {
    trial = null;
    landed = true;
    vy = 0;
    keys = {};
    sound("grass");
  }
  return q.type === "climb";
}
function treeHUD() {
  let q = trial;
  if (q.type === "down") return "Спуск" + progress(1 - q.progress);
  if (q.type === "fall") return "Срыв";
  let title = q.type === "balance" ? "Удержитесь на ветке" : "Подъём · " + q.count + " / " + q.seq.length;
  let seq = q.seq
    .map(
      (a, i) =>
        '<kbd class="' +
        (i < q.count ? "done" : i === q.count ? "required" : "next") +
        '">' +
        keyLabel(a) +
        "</kbd>",
    )
    .join("");
  return (
    '<div class="treeTrial">' + title + "<div>" + seq + "</div>" + progress(q.left / q.time) + "</div>"
  );
}
