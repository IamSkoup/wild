const ground = mapped("grass_ground");
ground.roughness = 1;
ground.onBeforeCompile = (s) => {
  Object.assign(s.uniforms, {
    dirt: { value: tex.brown_mud_dry },
    litter: { value: tex.forest_leaves_02 },
    cliff: { value: tex.rock_face_03 },
    wet: moisture,
  });
  s.vertexShader =
    "attribute vec3 land;varying vec3 landV;varying vec3 worldV;\n" +
    s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nlandV=land;worldV=position;");
  s.fragmentShader =
    "varying vec3 landV;varying vec3 worldV;uniform sampler2D dirt,litter,cliff;uniform float wet;\n" +
    s.fragmentShader
      .replace(
        "#include <map_fragment>",
        `
 vec3 gr=texture2D(map,vMapUv).rgb;
 vec3 leaves=texture2D(litter,vMapUv*1.39).rgb;
 vec3 mud=texture2D(dirt,vMapUv*.95).rgb;
 float rd=landV.x+(gr.r-.23)*.53+.10*sin(worldV.x*1.8+worldV.z*.6);
 float path=1.-smoothstep(1.51,2.46,rd);
 float wheel=1.-smoothstep(.14,.39,abs(rd-.85));
 vec3 base=mix(gr*vec3(.78,.78,.57),leaves,clamp(landV.y+(mud.g-.25)*1.95,0.,1.));
 float farGrass=smoothstep(13.,28.,distance(cameraPosition.xz,worldV.xz));
 base=mix(base,gr*vec3(1.46,1.57,.82)+vec3(.044,.058,.009),farGrass*clamp(1.12-landV.y*1.35,0.,.91));
 vec3 track=mix(base,mud*vec3(.87,.77,.65),.66+.34*wheel);
 base=mix(base,track*mix(1.09,.72,wheel),path);
 base=mix(base,texture2D(cliff,vMapUv+vec2(0.,worldV.y*.18)).rgb,smoothstep(.24,.61,1.-normal.y*.0-abs(normalize(cross(dFdx(worldV),dFdy(worldV))).y)));
 diffuseColor.rgb=base*landV.z*(1.-wet*.44);`.replace("normal.y*.0", "0."),
      )
      .replace(
        "#include <roughnessmap_fragment>",
        "#include <roughnessmap_fragment>\nroughnessFactor-=wet*.66;",
      );
};
const C = 32,
  chunks = new Map(),
  colliders = [],
  harvest = [],
  bushes = [];
function patch(cx, cz) {
  let x0 = cx * C,
    z0 = cz * C,
    g = new T.Group(),
    r = rng(cx * 76321 + cz * 982247 + 859),
    trees = Array.from({ length: 8 }, () => []),
    trunks = [],
    brush = [];
  for (let i = 0; i < 65; i++) {
    let x = x0 + r() * C,
      z = z0 + r() * C,
      k = region(x, z),
      garden = k === 4 || k === 6;
    if (garden && r() < (k === 4 ? 0.53 : 0.94)) {
      x = x0 + (i % 5) * 6.4 + 0.9 + r() * 1.8;
      z = z0 + (floor(i / 5) % 5) * 6.4 + 1 + r() * 1.6;
    }
    let rate =
      k === 3 || k === 9 ? 0.8 : k === 4 ? 0.52 : k === 6 ? 0.16 : k === 1 ? 0.13 : k === 5 ? 0 : 0.015;
    if (
      r() > rate ||
      road(x, z) < 2.65 ||
      waterAt(x, z) ||
      dist({ x, z }, bench) < 3 ||
      dist({ x, z }, house) < 14 ||
      trunks.some((t) => abs(t.x - x) < 2.43 && abs(t.z - z) < 2.43)
    )
      continue;
    let y = elevation(x, z),
      type = garden ? 5 + floor(r() * 3) : floor(r() * 5),
      a = r() * tau,
      s = 0.68 + r() * 0.67;
    let color = new T.Color().setHSL(0.137 + r() * 0.11, 0.2 + r() * 0.36, 0.42 + r() * 0.35);
    trunks.push({ x, y, z, r: (garden ? 0.2 : 0.31) * s, type, a, s, idx: i });
    trees[type].push([x, y, z, a, s, color, s * (0.85 + r() * 0.28)]);
  }
  const elevs = [],
    uvs = [],
    indices = [],
    land = [];
  for (let j = 0; j <= C; j++)
    for (let i = 0; i <= C; i++) {
      let x = x0 + i,
        z = z0 + j,
        k = region(x, z),
        y = elevation(x, z),
        d = road(x, z),
        ao = 1;
      for (let t of trunks) {
        let a = (t.x - x) ** 2 + (t.z - z) ** 2;
        if (a < 19) ao *= 0.45 + 0.55 * smooth(0.04, 19, a);
      }
      let n = elevs.length / 3;
      elevs.push(x, y, z);
      uvs.push(x / 3.7, z / 3.7);
      land.push(d, [3, 9].includes(k) ? 0.68 : k === 4 ? 0.4 : 0.08, ao);
      if (i && j) indices.push(n - C - 2, n - 1, n, n - C - 2, n, n - C - 1);
    }
  let geo = new T.BufferGeometry();
  for (let [k, arr, l] of [
    ["position", elevs, 3],
    ["uv", uvs, 2],
    ["land", land, 3],
  ])
    geo.setAttribute(k, new T.Float32BufferAttribute(arr, l));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  let mesh = add(g, geo, ground);
  mesh.castShadow = false;
  let o = {
    g,
    cx,
    cz,
    trees,
    trunks,
    brush,
    geo,
    lod: -1,
    near: null,
    woods: null,
    items: [],
    key: cx + "_" + cz,
  };
  scene.add(g);
  return o;
}
function detail(o) {
  let g = (o.near = new T.Group());
  o.g.add(g);
  let x0 = o.cx * C,
    z0 = o.cz * C,
    r = rng(o.cx * 321893 + o.cz * 30463),
    lists = clumps.map(() => []);
  for (let i = 0; i < 2400 * settings.density; i++) {
    let x = x0 + C * r(),
      z = z0 + C * r(),
      y = elevation(x, z),
      d = road(x, z);
    if ((abs(x - house.x) < 6.8 && abs(z - house.z) < 5.6) || abs(d - 0.85) < 0.42 || (d < 1.73 && r() < 0.91))
      continue;
    let k = region(x, z),
      w = waterAt(x, z),
      grass = d < 2 ? 0.17 : k === 3 ? 0.65 : k === 2 ? 1.27 : 0.98;
    let cluster = 0.61 + 0.24 * sin(x * 0.65 + sin(0.31 * z) * 3) + 0.14 * cos(z * 1.4);
    if (r() > 0.56 + cluster * 0.81) continue;
    let idx = 3,
      s = (0.49 + 0.91 * r()) * grass * (cluster + 0.42);
    if (w) {
      if (w.y - y > 1.4 || r() > (w === ponds[1] ? 0.89 : 0.36)) continue;
      idx = 5;
      s = 1.16 + r() * 1.12;
    } else if (i < 150 && d > 2.45 && r() < (k === 3 || k === 9 ? 0.5 : k === 4 ? 0.32 : 0.062)) {
      idx = floor(r() * 3);
      s = (0.34 + r() * 1.21) * (k === 9 ? 1.4 : 1);
      o.brush.push({ x, z, r: s * 0.83 });
    } else if (r() < (k === 2 ? 0.055 : 0.014)) idx = 4;
    else if (r() < 0.07) idx = 6;
    let c = new T.Color().setScalar(0.66 + r() * 0.58);
    lists[idx].push([x, y - 0.024, z, r() * tau, idx >= 3 ? 0.94 + r() * 0.49 : s, c, s]);
  }
  lists.forEach((l, i) => instances(g, ...clumps[i], l, i < 3));
  let ferns = [],
    litter = [];
  for (let i = 0; i < 145; i++) {
    let x = x0 + r() * C,
      z = z0 + r() * C,
      y = elevation(x, z),
      k = region(x, z),
      d = road(x, z);
    if (waterAt(x, z) || k === 5 || k === 2) continue;
    if (i % 3 && d > 2.05 && (k === 3 || k === 9 || (k === 4 && r() > 0.54)))
      ferns.push([x, y, z, r() * tau, 0.39 + r() * 0.53]);
    if (i % 2 === 0 && slope(x, z) < 0.11) litter.push([x, y, z, r() * tau, 0.86]);
  }
  instances(g, fernGeo, grassMat, ferns);
  instances(g, fallenGeo, grassMat, litter);
  populate(o, g);
}
function removeGroup(g) {
  if (!g) return;
  g.traverse((o) => {
    if (o.isInstancedMesh) o.dispose();
  });
  g.removeFromParent();
}
function changeLOD(o, level) {
  if (level === o.lod) return;
  if (level === 0 && !o.near) detail(o);
  if (level !== 0 && o.near) {
    removeGroup(o.near);
    o.near = null;
    o.brush = [];
    o.items = [];
  }
  if ((level === 2) !== (o.lod === 2) || o.lod < 0 || level === 0 || o.lod === 0) {
    removeGroup(o.woods);
    let g = (o.woods = new T.Group());
    o.g.add(g);
    o.trees.forEach((list, i) => {
      if (!list.length) return;
      let [trunk, m, l, f] = templates[i][level === 2 ? 1 : 0];
      instances(
        g,
        trunk,
        m,
        list.map(([x, y, z, a, s, c, h]) => [x, y, z, a, s, null, h]),
        level !== 2,
      );
      instances(g, l, f, list, level !== 2);
    });
  }
  o.lod = level;
}
let lastStream = null;
function stream(force = false) {
  let { x, z } = player;
  if (!force && lastStream && dist(player, lastStream) < 4.2) return;
  let d = settings.range,
    R = Math.ceil(d / C) + 1,
    near = [],
    ax = floor(x / C),
    az = floor(z / C);
  for (let i = ax - R; i <= ax + R; i++)
    for (let j = az - R; j <= az + R; j++) {
      let a = hypot(i * C + 16 - x, j * C + 16 - z);
      if (a < d + 19) near.push([a, i, j]);
    }
  near.sort((a, b) => a[0] - b[0]);
  let changed = 0;
  for (let [a, i, j] of near) {
    let key = i + "_" + j,
      level = a < 49 ? 0 : a < 68 ? 1 : 2;
    let o = chunks.get(key);
    if (o && o.lod === level) continue;
    if (!force && changed >= 3) break;
    if (!o) {
      o = patch(i, j);
      chunks.set(key, o);
    }
    changeLOD(o, level);
    changed++;
  }
  for (let [key, o] of chunks)
    if (hypot(o.cx * C + 16 - x, o.cz * C + 16 - z) > d + 29) {
      removeGroup(o.g);
      o.geo.dispose();
      chunks.delete(key);
    }
  if (force || changed < 3) lastStream = { x, z };
  harvest.length = bushes.length = colliders.length = 0;
  for (let o of chunks.values())
    if (o.lod === 0) {
      harvest.push(...o.items);
      bushes.push(...o.brush);
      colliders.push(...o.trunks);
    }
}
function clearChunks() {
  for (let o of chunks.values()) {
    removeGroup(o.g);
    o.geo.dispose();
  }
  chunks.clear();
  lastStream = null;
}
