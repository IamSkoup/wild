// Shared geometry for thumbnails, first-person props, shelves and surface veins.
const shardGeo = new T.OctahedronGeometry(1),
  lumpGeo = new T.DodecahedronGeometry(1),
  mineralPaint = {},
  surfaces = {
    sand: 0xdcbc80,
    soil: 0x554130,
    clay: 0xa65b39,
    coal: 0x252329,
    quartz: 0xe1d8cc,
    crystal: 0x68c7ce,
    gem: 0x43b87f,
    flint: 0x4f5761,
  };
for (let [t, [, , color]] of Object.entries(ores)) surfaces[t] = surfaces[t + "Ore"] = color;
// Shared green-channel roughness maps for coarse crushed rock and brushed steel.
function surfaceGrain(brushed) {
  const side = 128,
    data = new Uint8Array(side * side * 4),
    r = rng(820);
  for (let y = 0; y < side; y++) {
    let row = r();
    for (let x = 0; x < side; x++) {
      let i = (y * side + x) * 4;
      data[i + 1] = brushed ? 135 + 76 * row + 43 * r() : 174 + 80 * r();
      data[i + 3] = 255;
    }
  }
  let rough = new T.DataTexture(data, side, side);
  rough.wrapS = rough.wrapT = T.RepeatWrapping;
  rough.magFilter = T.LinearFilter;
  rough.minFilter = T.LinearMipmapLinearFilter;
  rough.generateMipmaps = rough.needsUpdate = true;
  return rough;
}
const ironGrain = surfaceGrain(true),
  rockGrain = surfaceGrain(false);
for (let [t, color] of Object.entries(surfaces))
  mineralPaint[t] = std(
    color,
    t in ores
      ? { roughness: 0.49, metalness: 0.57, roughnessMap: ironGrain }
      : {
          roughness: ["gem", "crystal", "quartz"].includes(t) ? 0.29 : 0.87,
          metalness: 0.13,
          roughnessMap: rockGrain,
          normalMap: tex.rock_face_03_n,
          normalScale: new T.Vector2(0.27, 0.27),
        },
  );
const bladeSteel = std(0xbcc3bc, { metalness: 0.58, roughness: 0.44, roughnessMap: ironGrain }),
  enamel = std(0x29554c),
  brass = std(0xcb9341, { metalness: 0.38 });
function faceted(g, m, x, y, z, w, h, d, point = false) {
  let o = add(g, point ? shardGeo : lumpGeo, m, x, y, z);
  o.scale.set(w, h, d);
  return o;
}
function metalProfile(points, depth) {
  let shape = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)));
  return new T.ExtrudeGeometry(shape, {
    depth,
    bevelThickness: 0.003,
    bevelSize: 0.004,
    bevelSegments: 1,
  }).translate(0, 0, -depth / 2);
}
const heads = {
  axe: metalProfile(
    [
      [-0.2, 0.29],
      [-0.13, 0.45],
      [0.09, 0.44],
      [0.09, 0.365],
      [-0.06, 0.36],
    ],
    0.053,
  ),
  pick: metalProfile(
    [
      [-0.34, 0.26],
      [-0.19, 0.41],
      [-0.04, 0.46],
      [0.11, 0.45],
      [0.22, 0.4],
      [0.33, 0.29],
      [0.16, 0.36],
      [0, 0.38],
      [-0.18, 0.36],
    ],
    0.043,
  ),
  spade: metalProfile(
    [
      [-0.1, 0.35],
      [-0.13, 0.5],
      [0, 0.63],
      [0.13, 0.5],
      [0.1, 0.35],
    ],
    0.016,
  ),
  saw: metalProfile(
    [
      [-0.046, 0.12],
      [-0.024, 0.66],
      [0.068, 0.66],
      [0.13, 0.1],
    ],
    0.012,
  ),
  wrench: metalProfile(
    [
      [-0.024, 0.28],
      [-0.082, 0.34],
      [-0.059, 0.407],
      [-0.036, 0.35],
      [0.025, 0.346],
      [0.04, 0.398],
      [0.078, 0.358],
      [0.026, 0.28],
    ],
    0.034,
  ),
};
function fieldModel(g, t, B, O, C) {
  let def = toolsById[t];
  if (def) {
    let { kind, tier } = def,
      m = ["rock", "rock", bladeSteel, bladeSteel][tier],
      grip = ["bark", "plank", "darkwood", "rubber"][tier];
    C(kind === "wrench" ? m : grip, 0, 0.13, 0, 0.023, 0.54);
    for (let i = 0; i < 7; i++)
      C(i === 6 ? brass : tier === 3 ? enamel : "darkwood", 0, -0.117 + 0.023 * i, 0, 0.026, 0.017);
    if (heads[kind]) add(g, heads[kind], m);
    C(tier > 1 ? enamel : tan, 0, 0.325, 0, 0.032, 0.064);
    if (kind === "hammer") {
      B(m, 0, 0.39, 0, 0.248, 0.093, 0.084);
      B("black", -0.1, 0.39, 0, 0.022, 0.104, 0.09);
    }
    if (kind === "axe") B(bladeSteel, -0.17, 0.37, 0, 0.018, 0.165, 0.059).rotation.z = -0.43;
    if (kind === "saw") {
      for (let j = 0; j < 14; j++)
        B(bladeSteel, -0.043 + j * 0.0015, 0.14 + j * 0.037, 0, 0.022, 0.022, 0.013).rotation.z = 0.78;
      B(grip, 0.065, 0.05, 0, 0.042, 0.19, 0.056).rotation.z = -0.51;
    }
    if (kind === "spade") B(grip, 0, -0.145, 0, 0.18, 0.033, 0.043);
    if (kind === "rod") {
      beam(g, tier > 1 ? enamel : "bark", V(0, 0.23, 0), V(0.018, 1.34, 0), 0.011);
      C(bladeSteel, -0.05, 0.094, 0, 0.062, 0.04).rotation.x = PI / 2;
      beam(g, "white", V(-0.05, 0.13, 0), V(0.014, 1.34, 0), 0.002);
      for (let j = 0; j < 4; j++) C(brass, 0, 0.37 + j * 0.31, 0, 0.019, 0.018);
    }
    g.children.forEach((o) => (o.position.y += 0.15));
  } else if (t in ores) {
    B(mineralPaint[t], 0, 0.045, 0, 0.26, 0.09, 0.107);
    B("darkwood", 0, 0.092, 0, 0.054, 0.005, 0.038);
  } else if (mineralPaint[t]) {
    for (let i = 0; i < 4; i++)
      faceted(
        g,
        mineralPaint[t],
        0.092 * sin(4 * i),
        0.06,
        0.062 * cos(i * 4),
        0.083,
        0.074 + i * 0.026,
        0.079,
        ["gem", "quartz", "crystal"].includes(t),
      ).rotation.z = (i - 2) * 0.46;
  } else if (t === "parka" || t === "coat") {
    let m = t === "coat" ? orange : enamel;
    B(m, 0, 0.29, 0, 0.38, 0.55, 0.18);
    C("white", 0, 0.566, 0, 0.129, 0.07);
    for (let s of [-1, 1]) {
      B(m, 0.245 * s, 0.3, 0, 0.126, 0.47, 0.15).rotation.z = s * 0.23;
      B("darkwood", s * 0.101, 0.17, 0.096, 0.128, 0.123, 0.03);
    }
    B(brass, 0, 0.29, 0.097, 0.012, 0.55, 0.012);
  } else if (t === "rubber") add(g, ring, "rubber", 0, 0.05, 0).scale.setScalar(0.34);
  else if (t === "scrap") {
    for (let i = 0; i < 4; i++)
      B(i % 2 ? "steel" : mineralPaint.ironOre, i * 0.038, 0.05, 0.04 * i, 0.32, 0.039, 0.07).rotation.y =
        i;
  } else if (t === "boots") {
    for (let x of [-0.085, 0.085]) {
      B("rubber", x, 0.06, 0.05, 0.14, 0.12, 0.265);
      C(enamel, x, 0.2, 0, 0.079, 0.36);
    }
  } else if (t === "veg") {
    for (let i = 0; i < 4; i++) O(tan, 0.08 * sin(4 * i), 0.074, 0.07 * cos(i * 4), 0.088, 0.07, 0.079);
  } else if (t === "pane") B(blue, 0, 0.025, 0, 0.43, 0.03, 0.35);
  else if (t === "seed") {
    B(tan, 0, 0.109, 0, 0.155, 0.22, 0.04);
    O(orange, 0, 0.11, 0.027, 0.053, 0.055, 0.016);
  } else if (t === "carPart") {
    C("steel", 0, 0.042, 0, 0.147, 0.084);
    for (let i = 0; i < 10; i++)
      B(bladeSteel, 0.15 * cos(i * 0.628), 0.04, 0.15 * sin(i * 0.628), 0.05, 0.07, 0.062).rotation.y =
        -i * 0.628;
    C("black", 0, 0.09, 0, 0.067, 0.02);
  } else if (t === "accu") {
    B("black", 0, 0.12, 0, 0.39, 0.24, 0.22);
    for (let x of [-0.13, 0.13]) C(x > 0 ? "red" : "steel", x, 0.26, 0, 0.029, 0.05);
    B(tan, 0, 0.12, 0.112, 0.22, 0.11, 0.013);
  } else if (t === "token") {
    B("darkwood", 0.03, 0.076, 0, 0.059, 0.143, 0.04).rotation.z = -0.16;
    B(brass, -0.041, 0.147, 0, 0.22, 0.062, 0.04);
  } else if (t === "winterKit") {
    for (let i = 0; i < 14; i++) {
      let a = (i * tau) / 14;
      let link = add(g, ring, bladeSteel, 0.142 * cos(a), 0.045, 0.142 * sin(a));
      link.scale.set(0.087, 0.054, 0.078);
      link.rotation.set(i % 2 ? 0 : PI / 2, 0, a);
    }
    for (let i = -1; i <= 1; i++) B("steel", 0, 0.05, 0.073 * i, 0.24, 0.018, 0.021);
  } else if (["fuel", "repairKit", "rounds", "parcel", "jerry", "lube"].includes(t)) {
    B(
      t === "fuel" ? orange : t === "lube" ? "steel" : ["jerry", "repairKit"].includes(t) ? enamel : tan,
      0,
      0.135,
      0,
      0.34,
      0.27,
      0.16,
    );
    B(
      labelMaterial(
        {
          fuel: "АИ • 5 Л",
          jerry: "10 Л",
          lube: "МАСЛО",
          repairKit: "НИВА",
          rounds: "СУВЕНИР",
          parcel: "ПОЧТА",
        }[t],
        "#63472a",
        "#f1dfae",
      ),
      0,
      0.14,
      0.084,
      0.3,
      0.094,
      0.01,
    );
    if (["fuel", "jerry", "lube"].includes(t)) {
      C("black", 0.103, 0.29, 0, 0.039, 0.047);
      B("steel", -0.039, 0.3, 0, 0.15, 0.05, 0.047);
    }
  } else return false;
  return true;
}
function swingHand(t) {
  let d = toolsById[t],
    v = 0;
  if (d && task && (task.tool === t || task.node)) {
    let f = (task.time - task.left) * d.speed;
    v = sin((PI * (f % 0.79)) / 0.79) ** 3;
    if (d.kind === "saw") hand.position.z -= 0.19 * v;
    else if (d.kind === "wrench") hand.rotation.z += 0.88 * v;
    else {
      hand.rotation.x = -0.99 * v;
      hand.position.y += 0.055 * v;
      hand.position.x -= 0.115 * v;
    }
  }
  if (settings.shake) hand.position.x += coldFactor() * 0.008 * sin(56 * now) * settings.fx;
}
