// Static compositions use the same coordinates as collision, discovery and the trail map.
const sites = [],
  sceneryWalls = [],
  walkways = [],
  signs = [],
  lenses = [];
let shutter,
  bridgeDeck,
  ladderTop,
  repairBoard,
  entrance,
  doorAngle = 0;
function groupAt(x, z, y = elevation(x, z)) {
  let g = new T.Group();
  g.position.set(x, y, z);
  fixed.add(g);
  sites.push(g);
  return g;
}
function solid(g, x, y, z, w, h, d, m = "plank") {
  const p = g.position;
  sceneryWalls.push({ x: p.x + x, y: p.y + y, z: p.z + z, w: w / 2, h: h / 2, d: d / 2, a: 0, b: g });
  return box(g, m, x, y, z, w, h, d);
}
function platform(x, z, w, d, y, handles = false) {
  let g = groupAt(x, z, y);
  walkways.push({ x, z, w, d, y });
  const n = Math.ceil(d / 0.37);
  for (let i = 0; i < n; i++)
    box(g, "plank", 0, -0.087, ((i + 0.5) * d) / n - d / 2, w, 0.17, d / n - 0.008);
  for (let s of [-1, 1]) {
    let X = (w / 2 - 0.12) * s;
    box(g, "darkwood", X, -0.27, 0, 0.21, 0.24, d);
    if (handles) solid(g, X, 1, 0, 0.11, 0.125, d);
    for (let k = -d / 2 + 0.3; k < d / 2; k += 2.3) {
      let h = max(1, y - elevation(x + X, z + k) + 0.6);
      tube(g, "bark", X, (1.14 - h) / 2, k, 0.088, 1.14 + h);
      if (handles) box(g, "darkwood", X, 0.48, k, 0.13, 0.92, 0.13);
    }
  }
  return g;
}
function locationFloor(x, z, h, y) {
  for (const s of walkways)
    if (abs(x - s.x) < s.w / 2 && abs(z - s.z) < s.d / 2 && s.y < y + 0.65) h = max(h, s.y);
  if (world.season === 3) {
    let w = waterAt(x, z);
    if (w) h = max(h, w.y);
  }
  return h;
}
function hut(x, z, broken = false) {
  let q = verge(x, z, 3.8, 3.14, 0, false);
  x = q.x;
  z = q.z;
  abandoned.push({ x: x - 2, z: z - 1 });
  if (abs(x - 580) < 18) Object.assign(depots[2], { x, z });
  if (abs(x - 1174) < 6 && abs(z - 564) < 8) Object.assign(depots[1], { x, z });
  let g = groupAt(x, z);
  solid(g, 0, 1.32, -2.7, 7.4, 2.87, 0.2);
  solid(g, -3.6, 1.32, 0, 0.2, 2.87, 5.5);
  solid(g, 3.6, 1.32, 0, 0.2, 2.87, 5.5);
  if (abs(x - depots[1].x) < 1 && abs(z - depots[1].z) < 1) {
    // Former maintenance bay. The centre lane remains wide enough for the Niva.
    for (let s of [-1, 1]) {
      solid(g, 2.88 * s, 1.3, 2.69, 1.45, 2.8, 0.15, "steel");
      for (let h of [0.5, 1.6, 2.35]) box(g, "darkwood", 2.87 * s, h, 2.79, 1.4, 0.067, 0.067);
    }
    box(g, "steel", 0, 2.87, 0, 7.62, 0.2, 5.91);
    box(g, labelMaterial("МАШИННЫЙ ДВОР    № 2", "#6f4027", "#ede5ce"), 0, 2.67, 2.86, 4.4, 0.46, 0.09);
    solid(g, -2, 0.43, -1, 1.32, 0.97, 0.87, "darkwood");
    for (let j = 0; j < 3; j++) {
      let tire = models.tire.clone();
      tire.position.set(2 + j * 0.45, 0.03, -1.63);
      g.add(tire);
    }
    return;
  }
  for (let s of [-1, 1]) {
    solid(g, s * 2.24, 1.37, 2.7, 2.76, 2.76, 0.21);
    for (let t of [-1, 1]) tube(g, "bark", s * 3.58, 1.33, t * 2.63, 0.19, 3.21);
    for (let i = 0; i < 9; i++)
      if (!broken || i % 4 !== 1) {
        let b = box(g, i % 3 ? "darkwood" : "plank", s * 1.95, 3.46, i * 0.69 - 2.76, 4.32, 0.17, 0.682);
        b.rotation.z = -s * 0.38 + (broken ? 0.09 * sin(i) : 0);
      }
    box(g, "darkwood", s * 2.23, 1.55, 2.86, 1.18, 1.35, 0.07);
    for (let j of [-1, 0, 1]) box(g, "pale", s * 2.23 + j * 0.53, 1.55, 2.92, 0.066, 1.38, 0.09);
    box(g, "pale", s * 2.23, 1.49, 2.92, 1.21, 0.063, 0.09);
  }
  box(g, "plank", 0, 2.68, 2.74, 7.45, 0.37, 0.25);
  for (let i = 0; i < 6; i++) box(g, "plank", 0, 2.94 + i * 0.23, 2.73, 6.9 - i * 1.12, 0.23, 0.12);
  if (!broken) box(g, "wall", 2.22, 4.07, -1.7, 0.55, 2.11, 0.63);
  solid(g, -2, 0.42, -1, 1.2, 0.87, 1, "darkwood");
  box(g, "plank", -2, 0.9, -1, 1.36, 0.12, 1.09);
}
function well(g) {
  for (let j = 0; j < 13; j++) {
    let a = (tau * j) / 13;
    solid(g, 0.83 * sin(a), 0.43, 0.83 * cos(a), 0.43, 0.95, 0.32, "rock").rotation.y = a;
  }
  for (let s of [-1, 1]) {
    box(g, "darkwood", s * 0.84, 1.33, 0, 0.13, 2.7, 0.15);
    box(g, "plank", s * 0.62, 2.51, 0, 1.41, 0.12, 2.16).rotation.z = -s * 0.34;
  }
  tube(g, "bark", 0, 1.64, 0, 0.18, 2.1).rotation.z = PI / 2;
  tube(g, "darkwood", 0.08, 0.97, 0, 0.018, 1.36);
}
function outposts() {
  // The stream follows the centre of the incision, dropping gently towards the west.
  let g = groupAt(1090, 294, 0),
    positions = [],
    indices = [];
  for (let [i, [x, z]] of gullies[1].entries()) {
    let [a, b] = gullies[1][max(i - 1, 0)],
      [c, d] = gullies[1][min(i + 1, gullies[1].length - 1)];
    let angle = Math.atan2(c - a, d - b);
    for (let s of [-1, 1])
      positions.push(
        x - 1090 + s * cos(angle) * 1.9,
        1.65 + (x - 1090) * 0.006,
        z - 294 - s * sin(angle) * 1.9,
      );
    if (i) indices.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i);
  }
  let geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  add(g, geo, std(0x588886, { side: T.DoubleSide, transparent: true, opacity: 0.83, roughness: 0.19 }));
  for (let j = 0; j < 32; j++) {
    let x = 1031 + 3.45 * j,
      z = 294 + sin(j * 1.93) * 6;
    if (roadMargin(x, z) <= 1.2) continue;
    sceneryWalls.push({ x, z, y: elevation(x, z), a: 0, w: 0.83, h: 0.6, d: 0.64, b: g });
    oval(g, "rock", x - 1090, elevation(x, z), z - 294, 1.1, 0.62, 0.77);
  }
  for (let x of [-19, 14, 23]) beam(g, "bark", V(x, 2, -5), V(x + 2, 2, 6), 0.28);
  bridgeDeck = platform(1090, 294, 3.3, 35, 13.1, true);
  platform(870, 216.5, 3, 14, 11.52);
  platform(1211, 244, 2.1, 37, 6.55, true);
  platform(1220, 258, 16, 2.1, 6.55);
  let lake = groupAt(870, 181, 11.02),
    r = rng(1986);
  for (let i = 0; i < 68; i++) {
    let a = 1.02 + r() * 1.57;
    let o = tube(lake, "green", cos(a) * 48, 0.01, sin(a) * 30, 0.12 + r() * 0.22, 0.019);
    if (!(i % 5)) oval(lake, "white", o.position.x, 0.06, o.position.z, 0.095, 0.057, 0.095);
  }
  let boat = groupAt(1266, 276);
  for (let s of [-1, 1]) {
    box(boat, "plank", 0.49 * s, 0.27, 0, 0.12, 0.58, 3.8).rotation.z = -s * 0.32;
    sceneryWalls.push({
      x: 1266 + s * 0.49 * cos(0.55),
      z: 276 - s * 0.49 * sin(0.55),
      a: 0.55,
      y: boat.position.y + 0.27,
      w: 0.08,
      h: 0.29,
      d: 1.9,
      b: boat,
    });
  }
  for (let i = -1; i < 2; i++) box(boat, "darkwood", 0, 0.31, i * 1.12, 0.97, 0.13, 0.44);
  box(boat, "plank", 0, 0.05, 0, 0.95, 0.1, 3.76);
  boat.rotation.y = 0.55;
  Object.assign(tower, verge(tower.x + 3.7, tower.z, 2.6, 2.9, 0, false));
  let tg = groupAt(tower.x, tower.z),
    y = tg.position.y;
  ladderTop = y + 11;
  for (let s of [-1, 1])
    for (let t of [-1, 1]) {
      solid(tg, s * 1.8, 5.32, t * 1.8, 0.27, 11.6, 0.27, "bark");
      for (let j = 0; j < 3; j++)
        beam(tg, "darkwood", V(s * 1.8, j * 3.6, t * 1.8), V(-s * 1.8, j * 3.6 + 3.6, t * 1.8), 0.081);
    }
  platform(tg.position.x, tower.z, 4.8, 4.8, ladderTop, true);
  for (let s of [-1, 1]) {
    solid(tg, s * 0.44, 5.5, 2.5, 0.11, 11.4, 0.11);
    solid(tg, 0, 12, s * 2.3, 4.8, 0.13, 0.13);
    box(tg, "darkwood", s * 1.32, 14, 0, 2.78, 0.17, 5.3).rotation.z = -s * 0.27;
    for (let a of [-1, 1]) box(tg, "bark", s * 1.88, 12.12, a * 1.88, 0.14, 3.44, 0.14);
  }
  for (let j = 0; j < 34; j++) box(tg, "plank", 0, 0.32 * j + 0.25, 2.5, 0.93, 0.075, 0.12);
  hut(1177, 542);
  hut(1204, 540, true);
  hut(1206, 562);
  hut(1174, 564, true);
  well(groupAt(1198, 556));
  hut(580, 366, true);
  for (let [x, z] of [
    [573, 377],
    [1186, 561],
    [1194, 542],
  ]) {
    let g = groupAt(x, z);
    for (let j = 0; j < 10; j++)
      if (j !== 4 && roadMargin(x + j, z) > 0.25)
        solid(g, j, 0.55, 0, 0.1, 1.36, 0.12, "bark").rotation.z = 0.14 * sin(j * 9);
    for (let j = 0; j < 4; j++)
      if (roadMargin(x + j * 2.7, z) > 1.4)
        solid(g, j * 2.7, 0.76, 0, 2.57, 0.14, 0.08).rotation.z = 0.16 * cos(j);
  }
  for (let [i, q] of secrets.entries()) {
    let { x, z } = xy(q),
      g = groupAt(x, z);
    if (i === 0) {
      for (let s of [-1, 1])
        sceneryWalls.push({ x: x + s * 2, z, y: g.position.y + 1.3, a: 0, w: 1, h: 2.5, d: 1, b: g });
      for (let s of [-1, 1]) oval(g, "rock", s * 2, 1.32, 0, 1.16, 2.77, 1.18);
      oval(g, "rock", 0, 3.72, 0, 3, 0.83, 1.54);
    }
    if ([1, 4, 9].includes(i))
      for (let a of [-1, 1])
        box(g, "green", 1.6 + a * 0.55, 0.89, -1.6, 0.1, 2.46, 2.78).rotation.z = a * 0.52;
    if (i === 10) well(g);
    if (i === 11) {
      tube(g, "bark", 1, 1, 0, 0.08, 2.55);
      box(g, "plank", 1, 2.18, 0, 0.46, 0.6, 0.36);
      oval(g, "black", 1, 2.21, 0.19, 0.09, 0.09, 0.02);
    }
    solid(g, -0.7, 0.29, 0.1, 0.94, 0.62, 0.69, "darkwood");
    box(g, "plank", -0.7, 0.63, 0.1, 1, 0.09, 0.72);
    box(g, "white", -0.76, 0.694, 0.1, 0.26, 0.02, 0.21).rotation.y = 0.24;
  }
  roadSign("КАПАНИ   •   18:10", 1015, 196, true);
  for (let [name, x, z] of [
    ["КОРДОН   ↗", 1054, 206],
    ["МОСТ   ↑", 1093, 267],
    ["←   ОЗЕРО", 941, 232],
    ["ВЫШКА   ↑", 731, 408],
    ["СКАЛЫ   →", 762, 690],
    ["КОРДОН   →", 1084, 511],
  ]) {
    roadSign(name, x, z);
  }
  fieldSites();
  repairBoard = box(groupAt(bench.x, bench.z), "plank", 0, 0.8, -0.32, 2, 0.31, 0.09);
}
function siteTick() {
  for (let g of sites)
    g.visible = dist(g.position, player) < (g.position.x === 1090 ? 236 : settings.range + 28);
  repairBoard.visible = !!world.flags?.repair;
  if (entrance) {
    doorAngle = mix(doorAngle, world.door ? PI / 2 : 0, 0.17);
    entrance.rotation.y = doorAngle;
  }
  if (shutter) shutter.rotation.y = mix(shutter.rotation.y, world.shutter ? -1.5 : 0, 0.13);
}
function lodge(g) {
  for (let a of [-1, 1]) box(g, "darkwood", 0, 4.32, a * 2.51, 13.56, 0.22, 5.6).rotation.x = a * 0.31;
  for (let s of [-1, 1])
    for (let j = 0; j < 6; j++) box(g, "plank", s * 6, 3.73 + j * 0.23, 0, 0.22, 0.23, 9.4 - j * 1.42);
  box(g, "wall", 3.92, 4.56, -2, 0.89, 2.6, 0.72);
  shutter = new T.Group();
  g.add(shutter);
  shutter.position.set(-4.46, 1.17, -4.45);
  for (let i of [0, 0.95, 1.89]) box(shutter, "darkwood", i, 0.79, 0, 0.06, 1.57, 0.09);
  for (let i of [0, 0.79, 1.55]) box(shutter, "darkwood", 0.96, i, 0, 1.93, 0.066, 0.09);
  box(g, "white", -0.1, 0.178, 0.2, 2.72, 0.029, 2.1);
  for (let i = 0; i < 6; i++) box(g, "green", -0.1, 0.196, i * 0.32 - 0.62, 2.71, 0.013, 0.115);
  entrance = new T.Group();
  entrance.position.set(-6, 0, -0.84);
  g.add(entrance);
  box(entrance, "plank", 0, 1.35, 0.84, 0.13, 2.38, 1.68);
  for (let x of [-0.11, 0.11]) box(entrance, "steel", x, 1.32, 1.38, 0.09, 0.09, 0.12);
  box(g, "darkwood", 5.74, 1.88, -1.54, 0.08, 1.15, 1.88);
  box(g, albumFrame, 5.68, 1.88, -1.54, 1.72, 0.97, 0.072).rotation.y = -PI / 2;
  box(g, "white", 0.41, 1.135, -3.33, 0.32, 0.009, 0.21).rotation.y = 0.15;

  for (let b of world.furniture) {
    let m = modelBuild(b);
    camp.add(m);
    structures.push({ b, m, permanent: true });
  }
}
function initFurniture(w) {
  w.furniture = [
    ["bed", 4.45, -3.21],
    ["table", 0.41, -3.33],
    ["chest", -3.48, 3.55],
    ["light", -1.42, -2.68],
    ["shelf", 4.45, 3.44],
    ["seat", 0.41, -2.04],
    ["light", 4, -1],
  ].map(([t, x, z]) => ({
    t,
    x: x + house.x,
    z: z + house.z,
    y: 11.16,
    a: 0,
    on: true,
    store: t === "chest" ? [stack("tin", 2), stack("water", 2), stack("stick", 6), stack("fiber", 3)] : [],
  }));
}

const albumFrame = std(0xffffff);
function hangPhoto() {
  let q = world.photos[world.photos.length - world.wallImage];
  if (albumFrame.map && albumFrame.map !== signArrow.map) albumFrame.map.dispose();
  albumFrame.map = q ? new T.TextureLoader().load(q.img) : signArrow.map;
  albumFrame.map.colorSpace = T.SRGBColorSpace;
  albumFrame.needsUpdate = true;
}
