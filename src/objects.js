const models = {},
  icons = {},
  dropGroup = new T.Group(),
  hand = new T.Group();
scene.add(dropGroup);
camera.add(hand);
const ring = new T.TorusGeometry(0.34, 0.12, 10, 20),
  tan = std(0xb99055),
  blue = std(0x387190),
  berryRed = std(0x712033),
  orange = std(0xc8792f);
function labelMaterial(text, bg, fg, w = 512, h = 128) {
  let c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  let g = c.getContext("2d");
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  g.strokeStyle = fg;
  g.lineWidth = 5;
  g.strokeRect(9, 9, w - 18, h - 18);
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = "bold " + floor(h * 0.54) + "px Oswald, Arial";
  g.fillStyle = fg;
  g.fillText(text, w / 2, h * 0.46, w - 37);
  let t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  return std(0xffffff, { map: t });
}
function itemModels() {
  for (let t of Object.keys(items)) {
    let g = (models[t] = new T.Group());
    let B = (m, x, y, z, w, h, d) => box(g, m, x, y, z, w, h, d),
      O = (m, x, y, z, w, h, d) => oval(g, m, x, y, z, w, h, d),
      C = (m, x, y, z, r, h) => tube(g, m, x, y, z, r, h);
    if (fieldModel(g, t, B, O, C)) continue;
    switch (t) {
      case "apple":
        O("red", 0, 0.09, 0, 0.099, 0.094, 0.1);
        C("bark", 0, 0.19, 0, 0.007, 0.07);
        O("green", 0.039, 0.21, 0, 0.05, 0.01, 0.03);
        break;
      case "berry":
        for (let i = 0; i < 9; i++)
          O(berryRed, 0.065 * sin(i * 4), 0.038 + 0.05 * (i % 3), 0.063 * cos(i * 4), 0.039);
        O("green", 0, 0.17, 0, 0.082, 0.009, 0.04);
        break;
      case "mush":
        C("white", 0, 0.067, 0, 0.036, 0.14);
        O(tan, 0, 0.145, 0, 0.12, 0.065, 0.12);
        break;
      case "log":
        C("bark", 0, 0.18, 0, 0.18, 2.5).rotation.z = PI / 2;
        C(tan, 0, 0.18, 0, 0.151, 2.51).rotation.z = PI / 2;
        break;
      case "wood":
      case "board":
      case "slat":
        B("plank", 0, 0.054, 0, t === "board" ? 2.3 : 1, 0.1, 0.23);
        break;
      case "pallet":
        for (let i = -3; i <= 3; i++) B("plank", 0, 0.16, i * 0.15, 1.25, 0.05, 0.12);
        for (let a of [-0.47, 0, 0.47]) B("plank", a, 0.06, 0, 0.13, 0.13, 1.04);
        break;
      case "stone":
        O("rock", 0, 0.086, 0, 0.21, 0.132, 0.17);
        break;
      case "stick":
      case "twig":
        beam(g, "bark", V(-0.44, 0.043, 0), V(0.49, 0.065, 0.08), 0.034);
        beam(g, "pale", V(0.08, 0.05, 0.05), V(0.32, 0.09, -0.11), 0.019);
        if (t === "twig") beam(g, "bark", V(-0.14, 0.04, 0.25), V(0.18, 0.04, -0.28), 0.032);
        break;
      case "bark":
        B("bark", 0, 0.045, 0, 0.38, 0.086, 0.19);
        break;
      case "cone":
        O("bark", 0, 0.08, 0, 0.085, 0.14, 0.085).rotation.z = 1.4;
        break;
      case "fiber":
      case "leaf":
        for (let i = 0; i < 12; i++)
          O(
            i % 2 ? tan : "green",
            0.06 * cos(i),
            0.087,
            0.08 * sin(i),
            0.018,
            t === "fiber" ? 0.29 : 0.13,
            0.035,
          ).rotation.z = sin(i) * 1.3;
        break;
      case "tire":
        add(g, ring, "rubber", 0, 0.12, 0).rotation.x = PI / 2;
        break;
      case "rope":
        for (let i = 0; i < 4; i++) {
          let k = add(g, ring, tan, 0, 0.025 + i * 0.055, 0);
          k.rotation.x = PI / 2;
          k.scale.setScalar(0.38);
        }
        break;
      case "glass":
      case "bottle":
      case "water":
      case "dirty":
        let m = t === "glass" ? "green" : t === "dirty" ? tan : t === "water" ? blue : "white";
        C(m, 0, 0.137, 0, 0.073, 0.275);
        O(m, 0, 0.27, 0, 0.073, 0.046, 0.073);
        C(m, 0, 0.32, 0, 0.032, 0.105);
        C("red", 0, 0.382, 0, 0.035, 0.025);
        C(t === "water" ? "white" : blue, 0, 0.15, 0, 0.074, 0.08);
        if (t === "water")
          B(labelMaterial("КЛЮЧ", "#dedcca", "#1b4749"), 0, 0.15, 0.074, 0.111, 0.05, 0.007);
        break;
      case "tin":
      case "meal":
        C("steel", 0, 0.09, 0, 0.102, 0.18);
        C("red", 0, 0.09, 0, 0.103, 0.124);
        B(
          labelMaterial(t === "tin" ? "ТУШЁНКА" : "ОБЕД", "#f5deb2", "#732b20"),
          0,
          0.091,
          0.101,
          0.146,
          0.06,
          0.011,
        );
        C(bladeSteel, 0, 0.18, 0, 0.106, 0.012);
        break;
      case "compass":
      case "relic":
      case "watch":
      case "badge":
        C("black", 0, 0.022, 0, 0.088, 0.042);
        C(t === "badge" ? orange : "white", 0, 0.045, 0, 0.079, 0.008);
        B("red", 0, 0.052, -0.029, 0.013, 0.01, 0.086);
        B("black", 0, 0.052, 0.036, 0.013, 0.01, 0.055);
        if (t === "watch") B("darkwood", 0, 0.012, 0, 0.071, 0.024, 0.33);
        break;
      case "binocular":
        for (let a of [-0.059, 0.059]) {
          C("black", a, 0.05, 0, 0.049, 0.19).rotation.x = PI / 2;
          C("steel", a, 0.05, 0.1, 0.04, 0.023).rotation.x = PI / 2;
        }
        B("rubber", 0, 0.05, 0, 0.11, 0.06, 0.08);
        break;
      case "torch":
      case "battery":
      case "lamp":
        for (let a of t === "battery" ? [-0.025, 0.025] : [0]) {
          C("black", a, 0.107, 0, 0.023, 0.21);
          C(orange, a, 0.18, 0, 0.024, 0.068);
          if (t !== "battery") {
            C("steel", 0, 0.237, 0, 0.046, 0.081);
            C("white", 0, 0.28, 0, 0.04, 0.01);
          }
        }
        break;
      case "map":
      case "paper": {
        let tex = new T.CanvasTexture(paperMap());
        tex.colorSpace = T.SRGBColorSpace;
        let m = t === "map" ? std(0xffffff, { map: tex }) : labelMaterial("КАПАНИ", "#c1b897", "#45433a");
        B(m, 0, 0.013, 0, 0.46, 0.022, 0.279);
        break;
      }
      case "med":
      case "kit":
      case "canister":
        B(t === "med" ? "red" : t === "kit" ? "black" : "green", 0, 0.12, 0, 0.34, 0.24, 0.18);
        B("steel", 0, 0.26, 0, 0.21, 0.045, 0.045);
        if (t === "med") {
          B("white", 0, 0.12, 0.093, 0.144, 0.04, 0.008);
          B("white", 0, 0.12, 0.093, 0.042, 0.144, 0.008);
        } else B(orange, 0, 0.13, 0.094, 0.3, 0.047, 0.01);
        break;
      case "pack":
      case "pouch":
      case "coat":
      case "bag":
        O(t === "coat" ? orange : t === "bag" ? "white" : "green", 0, 0.25, 0, 0.21, 0.29, 0.14);
        B("darkwood", 0, 0.17, 0.126, 0.29, 0.17, 0.073);
        for (let a of [-0.11, 0.11]) B("black", a, 0.28, 0.12, 0.039, 0.38, 0.051);
        break;
      case "lining":
      case "mat":
        C("green", 0, 0.11, 0, 0.107, 0.68).rotation.z = PI / 2;
        for (let a of [-0.22, 0.22]) C("black", a, 0.11, 0, 0.113, 0.032).rotation.z = PI / 2;
        break;
      case "bandage":
      case "cloth":
        C("white", 0, 0.064, 0, 0.089, 0.13);
        C(t === "bandage" ? "red" : blue, 0, 0.064, 0, 0.091, 0.044);
        break;
      case "metal":
        B("steel", 0, 0.04, 0, 0.31, 0.08, 0.075);
        B("steel", -0.11, 0.095, 0, 0.08, 0.18, 0.075);
        break;
      case "pike":
      case "bream":
      case "fish":
        O(t === "pike" ? "green" : t === "bream" ? tan : "steel", 0, 0.09, 0, 0.24, 0.083, 0.054);
        O("black", 0.16, 0.119, 0.043, 0.013);
        O("green", -0.23, 0.09, 0, 0.059, 0.095, 0.024);
        break;
      case "meat":
        O(berryRed, 0, 0.07, 0, 0.24, 0.065, 0.135);
        break;
      case "bread":
        B(tan, 0, 0.062, 0, 0.25, 0.13, 0.155);
        B("red", 0, 0.065, 0, 0.11, 0.137, 0.16);
        B(labelMaterial("СУХАРИ", "#733921", "#f7e3b9"), 0, 0.063, 0.082, 0.183, 0.055, 0.009);
        for (let s of [-1, 1]) B(tan, s * 0.137, 0.064, 0, 0.028, 0.045, 0.164).rotation.z = s * 0.29;
        break;
    }
  }
  renderIcons(models);
}
// Thumbnails share geometry with the models in the world. No extra WebGL context.
function renderIcons(entries) {
  let sc = new T.Scene(),
    cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 20),
    l = new T.DirectionalLight(0xffedd4, 2.7);
  l.position.set(4, 6, 3);
  cam.position.set(2, 3, 5);
  cam.lookAt(0, 0, 0);
  sc.add(l, new T.HemisphereLight(0xf7fbff, 0xd5b089, 2));
  renderer.setSize(108, 108, false);
  renderer.setClearColor(0x000000, 0);
  for (let [t, obj] of Object.entries(entries)) {
    let o = obj.clone(),
      bb = new T.Box3().setFromObject(o),
      size = bb.getSize(V());
    o.position.sub(bb.getCenter(V()));
    sc.add(o);
    cam.zoom = 1.54 / max(size.x, size.y, size.z);
    cam.updateProjectionMatrix();
    renderer.render(sc, cam);
    icons[t] = canvas.toDataURL();
    sc.remove(o);
  }
  renderer.setClearColor(0, 1);
  resize();
}
const useful =
  "water tin kit battery torch cloth rope metal bottle bread pack glass med compass paper bag binocular map canister".split(
    " ",
  );
function populate(o, g) {
  let r = rng(o.cx * 3327 + o.cz * 39343 + world.seed),
    idx = 0;
  function place(t, x, z, y, fruit = false, q = 100) {
    let key = o.key + ":" + idx++;
    if (roadMargin(x, z) < (t === "board" || t === "log" ? 1.35 : 0.23) && !fruit && t !== "badge") return;
    if (world.gone[key] || (!playing && dist({ x, z }, player) < 15)) return;
    if (y == null) y = elevation(x, z) + 0.036;
    let m = models[t].clone();
    m.position.set(x, y, z);
    m.rotation.y = rng(idx * 772)() * tau;
    if (t === "bottle" && !fruit) {
      m.rotation.z = 1.5;
      m.position.y += 0.055;
    }
    g.add(m);
    o.items.push({ key, x, y, z, m, fruit, ...stack(t, 1, q) });
  }
  for (let t of o.trunks)
    if (t.type >= 5 && world.season !== 3 && world.season !== 0) {
      let n = region(t.x, t.z) === 6 ? 7 : 3;
      for (let j = 0; j < n; j++) {
        let a = t.a + j * 2.4,
          x = t.x + sin(a) * t.s * 1.36,
          z = t.z + cos(a) * t.s * 1.36;
        if (r() < 0.79) {
          let yy = j < 2 ? undefined : t.y + 1.38 + r() * 0.97;
          if (world.gone[t.key]) idx++;
          else place("apple", x, z, yy, j >= 2);
        }
      }
    }
  let bounty = (0.5 + r() * 1.14) * (world.level === 2 ? 0.67 : 1);
  for (let i = 0; i < 33 * bounty; i++) {
    let x = (o.cx + r()) * C,
      z = (o.cz + r()) * C,
      k = region(x, z),
      d = road(x, z);
    if (k === 5 || waterAt(x, z) || d < 1.38) continue;
    let t = choose(
      d < 3.6
        ? ["stick", "bottle", "stone", "paper", "scrap", "tin", "glass", "bag", "metal", "cloth"]
        : k === 2
          ? ["fiber", "fiber", "stone", "berry", "stick"]
          : [
              "twig",
              "stick",
              "stone",
              "stick",
              "bark",
              "cone",
              "fiber",
              "leaf",
              "log",
              "berry",
              "mush",
              "stick",
              "leaf",
              "stone",
              "log",
            ],
      r,
    );
    if (world.season === 3 && ["mush", "berry", "leaf"].includes(t)) continue;
    place(t, x, z);
  }
  for (let l of paths)
    for (let i = 0; i < l.length; i += 9) {
      let x = l[i][0] * S + 2.7,
        z = l[i][1] * S + 1.1;
      if (floor(x / C) !== o.cx || floor(z / C) !== o.cz || road(x, z) < 1.74) continue;
      place(choose(["board", "pallet", "tire", "board", "bottle"], r), x, z);
      place(choose(useful, r), x + 0.9, z + 0.39);
    }
  if (o.cx === floor(start.x / C) && o.cz === floor(start.z / C)) {
    for (let [t, x, z] of [
      ["stick", 2.63, 1.61],
      ["stone", 3.29, 1.87],
      ["fiber", 4.3, 2.41],
      ["twig", 4.99, 2.49],
      ["log", 6, 3.54],
      ["bark", 7.4, 2.9],
      ["leaf", 7.9, 3.4],
    ])
      place(t, start.x + x, start.z + z);
  }
  if (o.cx === floor(house.x / C) && o.cz === floor(house.z / C)) {
    let loot = [
      "torch",
      "battery",
      "water",
      "kit",
      "pack",
      "rope",
      "cloth",
      "metal",
      "tin",
      "med",
      "bottle",
      "board",
      "pallet",
      "compass",
      "paper",
      "binocular",
      "map",
    ];
    for (let i = 0; i < 17; i++) {
      let x = house.x - 4 + (i % 5) * 2,
        z = house.z - 2.9 + floor(i / 5) * 1.7;
      if (i !== 0 && i !== 5 && i !== 10 && r() < (i >= 15 ? 0.41 : world.level === 2 ? 0.53 : 0.93))
        place(i < 5 ? loot[i] : r() < 0.5 ? loot[i] : choose(useful, r), x, z, 11.16);
    }
  }
  if (o.cx === floor(bench.x / C) && o.cz === floor(bench.z / C))
    place("badge", bench.x + 1, bench.z + 0.67);
}
let drops = [];
function refreshDrops() {
  dropGroup.clear();
  drops = world.drops.map((o) => {
    let m = models[o.t].clone();
    m.position.set(o.x, o.y + 0.036, o.z);
    dropGroup.add(m);
    return { ...o, m };
  });
}
function pickup(o) {
  if (!give(stack(o.t, o.n, o.key ? o.q : (world.drops.find((a) => a.id === o.id)?.q ?? o.q)))) return;
  if (o.key) {
    world.gone[o.key] = 1;
    world.flags.collected = true;
    if (["apple", "berry", "mush", "leaf", "cone", "fiber", "bark"].includes(o.t))
      discover("plants", o.t, items[o.t].name);
    o.m.removeFromParent();
    stats.harvest += [
      "twig",
      "stick",
      "stone",
      "log",
      "apple",
      "bark",
      "cone",
      "fiber",
      "mush",
      "berry",
      "leaf",
    ].includes(o.t)
      ? 1
      : 0;
    stats.picked++;
    learn("gather");
    if (
      rank("gather") &&
      ["fiber", "berry", "stick"].includes(o.t) &&
      stats.picked % max(4, 10 - rank("gather")) === 0
    )
      give(stack(o.t), true);
  } else {
    world.drops = world.drops.filter((a) => a.id !== o.id);
    refreshDrops();
  }
  sound(o.t === "metal" ? "dug_metal" : "dig_snappy", 0.65);
  toast("+ " + items[o.t].name + "  × " + o.n);
  reach = 1;
}
let lastHeld = "-",
  reach = 0;
function hands(dt, bob) {
  let t = trial?.tree ? "" : task?.tool || player.load?.t || activeItem || (player.light ? "torch" : ""),
    large = !!player.load && !task?.tool,
    map = t === "map" || t === "paper";
  if (t === "watch" && hands.minute !== clockString()) {
    lastHeld = "";
    hands.minute = clockString();
  }
  if (t !== lastHeld) {
    let old = hand.getObjectByName("time");
    if (old) {
      old.material.map.dispose();
      old.material.dispose();
    }
    hand.clear();
    lastHeld = t;
    if (t) {
      let m = models[t].clone();
      hand.add(m);
      if (t === "watch") {
        let face = labelMaterial(clockString(), "#c9c4a5", "#292f23", 256, 108);
        let dial = box(m, face, 0, 0.059, 0, 0.15, 0.009, 0.083);
        dial.name = "time";
      }
      if (t === "compass") {
        let white = std(0xf6f0d6);
        for (let k = 0; k < 16; k++)
          box(m, white, 0.083 * sin((k * PI) / 8), 0.044, 0.083 * cos((k * PI) / 8), 0.004, 0.008, 0.004);
      }
      m.scale.setScalar(large ? 0.51 : map ? 1.56 : t === "watch" || t === "compass" ? 1.1 : 0.72);
      if (toolsById[t]) {
        m.position.y = -0.11;
        m.rotation.y = 0.71;
        m.rotation.x = -0.45;
        m.scale.setScalar(0.66);
      }
      if (map) {
        m.rotation.x = 1.18;
        m.position.y = 0.09;
      } else if (t === "compass" || t === "watch") m.rotation.x = 0.78;
      else if (t === "torch") m.rotation.x = -1.27;
      else if (large) m.rotation.y = 0.23;
    }
    for (let s of large || map ? [-1, 1] : [1]) {
      let x = large || map ? s * 0.296 : 0.011,
        y = large ? -0.02 : map ? 0.0 : -0.035;
      beam(hand, "green", V(x + 0.09 * s, y - 0.19, 0.34), V(x, y, 0.07), 0.073);
      oval(hand, "darkwood", x, y, 0.047, 0.061, 0.059, 0.081);
      for (let i = 0; i < 4; i++)
        oval(hand, "rubber", x + s * 0.024, y + i * 0.021 - 0.022, -0.01, 0.044, 0.014, 0.027);
    }
  }
  reach = max(0, reach - dt * 2.7);
  hand.visible = screenMode === "game" && (!!t || reach > 0) && t !== "binocular" && !ghost;
  hand.position.set(
    large || map ? 0 : 0.255,
    (map ? -0.136 : large ? -0.315 : -0.24) + bob * 0.34 + sin(reach * PI) * 0.139,
    -(large ? 0.69 : map ? 0.62 : 0.472) - sin(reach * PI) * 0.184,
  );
  hand.rotation.x = 0;
  hand.rotation.z = sin(now * 1.48) * 0.01;
  swingHand(t);
  if (t === "compass" && !large) hand.children[0].rotation.y = player.yaw;
}
