// Deposits are generated in their owning terrain chunk. Depletion and scars survive LOD changes.
const nodes = [],
  excavations = [],
  chips = [],
  falling = [];
function fallenTree(pt) {
  if (world.windfall.length >= 6 || roadMargin(pt.x, pt.z) < 2.6 || clearSite(pt.x, pt.z)) return false;
  let { x, z } = pt,
    y = elevation(x, z);
  for (let a of [0, PI / 2, PI / 4, -PI / 4]) {
    let clear = true;
    for (let i = -2.25; i <= 2.25; i += 0.45) {
      let u = x + i * cos(a),
        v = z - i * sin(a);
      if (
        !inside(u, v) ||
        blocked(u, v, y) ||
        abs(elevation(u, v) - y) > 0.23 ||
        waterAt(u, v) ||
        inNiva(u, v, y, 0.5)
      ) {
        clear = false;
        break;
      }
    }
    if (!clear) continue;
    world.windfall.push({ x, y, z, a });
    rebuild();
    return true;
  }
  return false;
}
function windfallModels() {
  for (let b of world.windfall) {
    let g = new T.Group();
    camp.add(g);
    g.position.set(b.x, b.y, b.z);
    g.rotation.y = b.a;
    tube(g, "bark", 0, 0.32, 0, 0.31, 4.6).rotation.z = PI / 2;
    for (let s of [-1, 1]) tube(g, tan, s * 2.31, 0.32, 0, 0.27, 0.027).rotation.z = PI / 2;
    for (let j = 0; j < 5; j++) {
      let x = 0.14 + j * 0.37;
      beam(g, "bark", V(x, 0.34, 0), V(x + 0.36, 0.65 + (j % 2) * 0.2, ((j % 2) - 0.5) * 1.26), 0.072);
    }
    hitbox(b, 0, 0.32, 0, 4.6, 0.62, 0.57);
  }
}
function clearWindfall(b) {
  let d = heldTool(),
    tool = toolStack();
  if (!creative() && (!tool || !["axe", "saw"].includes(d?.kind))) return toast("Нужен топор или пила");
  beginTask(
    "Разобрать бурелом",
    8 / (d?.speed || 1),
    () => {
      if (!world.windfall.includes(b)) return;
      world.windfall.splice(world.windfall.indexOf(b), 1);
      rebuild();
      for (let s of [-1, 1]) dropAt(stack("log"), b.x + s * cos(b.a), b.z - s * sin(b.a));
      give(stack("bark", 3), true);
      wearTool(tool);
      learn("mining", 2);
      sound("wood");
    },
    {},
  );
  if (task) task.tool = activeItem;
}
const diggable = ["clay", "soil", "sand"],
  rareStone = ["silverOre", "goldOre", "crystal", "gem"];
const seamSites = [
  [990, 182, "stone"],
  [985, 182, "stone"],
  [980, 182, "stone"],
  [986, 193, "coal"],
  [993, 195, "soil"],
  [991, 194, "clay"],
  [801, 681, "coal"],
  [803, 678, "ironOre"],
  [801, 676, "quartz"],
  [803, 674, "silverOre"],
  [801, 672, "crystal"],
  [803, 671, "goldOre"],
  [801, 668, "gem"],
  [803, 667, "crystal"],
  [800.7, 666, "crystal"],
  [803, 665, "goldOre"],
];
function depositPlan(o, g) {
  o.nodes = [];
  const r = rng(world.seed + o.cx * 8219 + o.cz * 27103);
  function place(x, z, t, key, exact = false) {
    let y = elevation(x, z),
      soft = diggable.includes(t);
    if (
      world.gone[key] ||
      !inside(x, z) ||
      (!exact &&
        (clearSite(x, z) ||
          roadMargin(x, z) < 1 ||
          waterAt(x, z) ||
          slope(x, z) > 0.7 ||
          dist(house, { x, z }) < 10))
    )
      return;
    if (
      !exact &&
      (o.trunks.some((a) => dist(a, { x, z }) < 1.4) || o.nodes.some((a) => dist(a, { x, z }) < 1.9))
    )
      return;
    let m = new T.Group();
    m.position.set(x, y, z);
    g.add(m);
    let node = {
      key,
      t,
      x,
      y,
      z,
      m,
      soft,
      r: soft ? 0 : 0.58,
      tier: ores[t.replace("Ore", "")]?.[3] ?? (t === "gem" || t === "crystal" ? 2 : 0),
    };
    o.nodes.push(node);
    faceted(m, soft ? mineralPaint[t] : "rock", 0, 0.14, 0, 0.69, soft ? 0.19 : 0.6, 0.59);
    if (t !== "stone")
      for (let i = 0; i < (settings.preset < 2 ? 4 : 7); i++) {
        let a = i * 2.4;
        faceted(
          m,
          mineralPaint[t],
          0.43 * sin(a),
          soft ? 0.24 : 0.51,
          0.38 * cos(a),
          0.128,
          soft ? 0.105 : 0.24 + i * 0.021,
          0.135,
          !soft && t !== "coal",
        ).rotation.z = 0.68 * cos(a);
      }
    if (world.damageMap[key]) scar(node, world.damageMap[key]);
  }
  for (let [i, [x, z, t]] of seamSites.entries())
    if (floor(x / C) === o.cx && floor(z / C) === o.cz) place(x, z, t, "vein:" + i, true);
  for (let i = 0; i < [9, 7, 5, 9][world.level]; i++) {
    let x = (o.cx + r()) * C,
      z = (o.cz + r()) * C,
      k = region(x, z);
    let choices =
      k === 7 || k === 8
        ? ["sand", "clay"]
        : k === 9
          ? ["clay", "ironOre", "copperOre", "coal", "quartz", "stone"]
          : k === 1 || k === 10
            ? ["ironOre", "quartz", "coal", "copperOre", "stone", "coal", "ironOre"]
            : ["stone", "soil", "stone", "soil", "stone"];
    let t = choose(choices, r);
    if ([1, 9, 10].includes(k) && dist({ x, z }, start) > 160 && r() < 0.09)
      t = choose(["silverOre", "goldOre", "crystal"], r);
    place(x, z, t, "dig:" + o.key + ":" + i);
  }
}
function scar(o, stage) {
  if (o.type != null) {
    let g = (o.cut ??= new T.Group());
    if (!g.parent) chunks.get(o.chunk).near.add(g);
    g.position.set(o.x, o.y, o.z);
    g.clear();
    tube(g, tan, 0, 0.67, 0, o.r * 1.2, 0.055 * stage);
    tube(g, "darkwood", 0, 0.68, 0, o.r * 1.23, 0.023 * stage);
  } else {
    o.m.scale.set(1 - 0.1 * stage, 1 - 0.19 * stage, 1 - 0.09 * stage);
    for (let i = 1; i < o.m.children.length; i++)
      o.m.children[i].visible = i + stage <= o.m.children.length;
  }
}
function strike(o, stage) {
  let wood = o.type != null;
  scar(o, stage);
  sound(wood ? "dig_choppy" : o.soft ? "dirt" : "dug_metal", 0.65, o);
  if (inMine(player)) setTimeout(() => sound("dug_metal", 0.21, o), 190);
  for (let i = 0; i < 9; i++) {
    let m = faceted(
      scene,
      wood ? tan : mineralPaint[o.t] || "rock",
      o.x,
      o.y + 0.6,
      o.z,
      0.045,
      0.023,
      0.067,
    );
    chips.push({ m, v: V(Math.random() * 4 - 2, Math.random() * 2 + 1, Math.random() * 4 - 2), age: 0 });
  }
}
function extract(o) {
  if (task || world.gone[o.key]) return;
  let tree = o.type != null,
    def = heldTool(),
    tool = toolStack(),
    kind = tree ? "axe" : o.soft ? "spade" : "pick";
  if (
    !creative() &&
    (!tool || !def || !(def.kind === kind || (tree && def.kind === "saw")) || def.tier < (o.tier || 0))
  )
    return toast(needFor(o));
  if (!creative() && inMine(player) && !player.light) return toast("Здесь нужен включённый фонарь");
  if (!creative() && player.st < 12) return toast("Передохните");
  let stage = world.damageMap[o.key] || 0;
  beginTask(
    tree ? "Рубка" : "Добыча · " + items[o.t].name,
    ((def?.time || 4) * (1 - stage / 4) * (1 + (o.tier || 0) * 0.29)) /
      ((def?.speed || 1) * (1 + 0.045 * rank("mining"))),
    () => {
      delete world.damageMap[o.key];
      world.gone[o.key] = 1;
      wearTool(tool);
      if (!creative()) player.st = max(0, player.st - 10);
      learn("mining");
      stats.harvest++;
      if (tree) {
        let patch = chunks.get(o.chunk),
          list = patch.trees[o.type],
          idx = list.findIndex((a) => a[0] === o.x);
        falling.push({ o, idx, age: 0, patch, yaw: player.yaw });
        o.cut?.removeFromParent();
        sound("wood", 1, o);
        for (let [t, n, x, z] of [
          ["log", 1, 0.9, 0.6],
          ["log", 1, -0.8, 1],
          ["stick", 4, 0.6, -0.8],
          ["bark", 3, -0.5, -0.6],
        ])
          dropAt(stack(t, n), o.x + x, o.z + z);
      } else {
        o.m.removeFromParent();
        let qty = rareStone.includes(o.t) ? (o.t === "crystal" ? 4 : 2) : o.t === "stone" ? 3 : 4;
        if (world.level === 0) qty++;
        if (world.level === 2 && qty > 2) qty--;
        give(stack(o.t, qty), true);
        if (o.t === "stone") give(stack("flint", 2), true);
        world.book.minerals[o.t] = true;
        toast(items[o.t].name + " × " + qty);
        if (rareStone.includes(o.t)) award("geologist", "Первая редкая жила", 3);
      }
    },
    {},
  );
  if (task) Object.assign(task, { node: o, tool: activeItem, stage });
}
function needFor(o) {
  if (o.type != null) return "Дерево · топор или пила";
  return items[o.t].name + " · " + (o.soft ? "лопата" : items["pick" + o.tier].name + " или лучше");
}
function mineTargets(consider) {
  for (let b of world.windfall)
    if (dist(b, player) < 5) {
      let u = clamp(localXZ(b, player.x, player.z)[0], -2.1, 2.1);
      consider(
        b.x + u * cos(b.a),
        b.y + 0.45,
        b.z - u * sin(b.a),
        3.7,
        "Разобрать бурелом · топор или пила",
        () => clearWindfall(b),
      );
    }
  for (let o of nodes)
    if (!world.gone[o.key] && dist(o, player) < 3.6 && !occluded(o.x, o.y + 0.46, o.z)) {
      let d = heldTool(),
        ok = creative() || (d?.kind === (o.soft ? "spade" : "pick") && d.tier >= o.tier);
      consider(
        o.x,
        o.y + (o.soft ? 0.22 : 0.5),
        o.z,
        3.8,
        ok ? "Добыть · " + items[o.t].name + " · " + (items[activeItem]?.name || "Креатив") : needFor(o),
        () => extract(o),
        null,
        0.82,
      );
    }
}
function impactTick(dt) {
  if (task?.node) {
    let stage = floor(task.stage + (4 - task.stage) * (1 - task.left / task.time));
    if (stage > (world.damageMap[task.node.key] || 0) && stage < 4) {
      world.damageMap[task.node.key] = stage;
      strike(task.node, stage);
    }
  }
  for (let i = chips.length - 1; i >= 0; i--) {
    let a = chips[i];
    a.v.y -= 8 * dt;
    a.m.position.addScaledVector(a.v, dt);
    a.m.rotation.x += dt * 9;
    if ((a.age += dt) > 0.61) {
      a.m.removeFromParent();
      chips.splice(i, 1);
    }
  }
  for (let i = falling.length - 1; i >= 0; i--) {
    let f = falling[i],
      { o, idx, patch, yaw } = f;
    let angle = clamp((f.age += dt) / 1.32) ** 2 * 1.54;
    if (patch.woods)
      for (let m of patch.woods.children.filter(
        (a) => a.geometry === templates[o.type][0][0] || a.geometry === templates[o.type][0][2],
      )) {
        dummy.position.set(o.x, o.y, o.z);
        dummy.rotation.set(0, o.a, 0);
        dummy.scale.set(o.s, o.height, o.s);
        dummy.rotateOnWorldAxis(V(-cos(yaw), 0, -sin(yaw)), angle);
        dummy.updateMatrix();
        m.setMatrixAt(idx, dummy.matrix);
        m.instanceMatrix.needsUpdate = true;
      }
    if (f.age >= 1.32) {
      falling.splice(i, 1);
      if (chunks.get(o.chunk) === patch) {
        removeGroup(patch.g);
        patch.geo.dispose();
        chunks.delete(o.chunk);
        stream(true);
      }
    }
  }
}
function blockedNode(x, z, y, r) {
  return (
    nodes.some(
      (o) =>
        o.r &&
        !world.gone[o.key] &&
        abs(x - o.x) < 2 &&
        abs(z - o.z) < 2 &&
        y < o.y + 0.72 &&
        y + 1.6 > o.y &&
        hypot(x - o.x, z - o.z) < o.r + r,
    ) ||
    excavations.some(
      (o) => abs(x - o.x) < 2 && abs(z - o.z) < 2 && y < o.y + 0.26 && hypot(x - o.x, z - o.z) < o.r + r,
    )
  );
}
