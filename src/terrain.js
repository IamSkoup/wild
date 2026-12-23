const ground = mapped("grass_ground");
ground.roughness = 1;
const snowCover = { value: 0 };
ground.onBeforeCompile = (s) => {
  Object.assign(s.uniforms, {
    dirt: { value: tex.brown_mud_dry },
    litter: { value: tex.forest_leaves_02 },
    cliff: { value: tex.rock_face_03 },
    wet: moisture,
    snow: snowCover,
  });
  s.vertexShader =
    "attribute vec3 land;attribute vec2 surface;varying vec2 soilV;varying vec3 landV;varying vec3 worldV;\n" +
    s.vertexShader.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\nlandV=land;soilV=surface;worldV=position;",
    );
  s.fragmentShader =
    "varying vec2 soilV;varying vec3 landV;varying vec3 worldV;uniform sampler2D dirt,litter,cliff;uniform float wet,snow;\n" +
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
 float viscous=clamp(.46+.25*sin(worldV.x*.31+worldV.z*.27)+.2*cos(worldV.z*.61-worldV.x*.18),0.,1.);
 float soak=smoothstep(.23,.96,wet)*viscous;
 base=mix(base,vec3(.11,.058,.026)*(.55+mud.r),soak*(.18+.82*path));
 base=mix(base,vec3(.47,.33,.167)*(.52+mud.g),soilV.y*(1.-path));
 float asphalt=soilV.x*(1.-smoothstep(1.68,2.11,rd));
 base=mix(base,vec3(.082,.084,.079)*(.75+.48*mud.g+.29*gr.r),asphalt);
 base=mix(base,texture2D(cliff,vMapUv+vec2(0.,worldV.y*.18)).rgb,smoothstep(.24,.61,1.-normal.y*.0-abs(normalize(cross(dFdx(worldV),dFdy(worldV))).y)));
 base=mix(base,vec3(.68,.76,.84)*(.85+gr.g),snow*(.97-.29*path));diffuseColor.rgb=base*landV.z*(1.-wet*.44);`.replace(
          "normal.y*.0",
          "0.",
        ),
      )
      .replace(
        "#include <roughnessmap_fragment>",
        "#include <roughnessmap_fragment>\nroughnessFactor=max(.12,roughnessFactor-wet*(.55+.22*asphalt+.33*soak));",
      );
};
const C = 32,
  chunks = new Map(),
  colliders = [],
  harvest = [],
  bushes = [];
// Beyond 170 m use fewer terrain samples and a pair of crossed tree silhouettes.
let farTree;
function distantTree() {
  if (farTree) return farTree;
  const s = new T.Scene(),
    cam = new T.OrthographicCamera(-9, 9, 19, -0.7, 0.01, 55);
  cam.position.z = 24;
  let [wood, m, leaves, f] = templates[0][0],
    sun = new T.DirectionalLight(0xfff7dc, 1.3);
  sun.position.set(4, 8, 5);
  s.add(sun, new T.HemisphereLight(0xffffff, 0x998777, 1.8));
  instances(s, wood, m, [[0, 0, 0, 0, 1]]);
  instances(s, leaves, f, [[0, 0, 0, 0, 1]]);
  const rt = new T.WebGLRenderTarget(256, 256, {
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  });
  renderer.setClearColor(0, 0);
  renderer.setRenderTarget(rt);
  renderer.render(s, cam);
  renderer.setRenderTarget(null);
  renderer.setClearColor(0, 1);
  removeGroup(s);
  let b = new Shape();
  for (let angle of [0, PI / 2]) {
    let i = b.p.length / 3;
    for (let y of [0, 1])
      for (let x of [0, 1])
        b.pt(
          [(x - 0.5) * 18 * cos(angle), y * 19.7 - 0.7, (x - 0.5) * 18 * sin(angle)],
          [0, 1, 0],
          x,
          y,
          [1, 1, 1],
        );
    b.ix.push(i, i + 1, i + 2, i + 2, i + 1, i + 3);
  }
  let material = new T.MeshLambertMaterial({ map: rt.texture, alphaTest: 0.22, side: T.DoubleSide });
  material.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      "#include <normal_fragment_begin>",
      "#include <normal_fragment_begin>\nnormal *= faceDirection;",
    );
  };
  farTree = [b.geo(), material];
  return farTree;
}
function patch(cx, cz, far = false) {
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
      garden = k === 4;
    if (garden && r() < (k === 4 ? 0.53 : 0.94)) {
      x = x0 + (i % 5) * 6.4 + 0.9 + r() * 1.8;
      z = z0 + (floor(i / 5) % 5) * 6.4 + 1 + r() * 1.6;
    }
    let rate =
      k === 10
        ? 0.59
        : k === 3 || k === 9
          ? 0.36 + 0.18 * sin(x * 0.093 + z * 0.077)
          : k === 4
            ? 0.36
            : k === 6
              ? 0.27
              : k === 1
                ? 0.13
                : k === 5
                  ? 0
                  : 0.015;
    if (
      r() > rate ||
      clearSite(x, z) ||
      seamSites.some(([a, b]) => abs(a - x) < 1.6 && abs(b - z) < 1.6) ||
      roadObjects.some((o) => abs(o.x - x) < o.r + 1 && abs(o.z - z) < o.r + 1) ||
      ditch(x, z) < 1.9 ||
      roadMargin(x, z) < 0.86 ||
      waterAt(x, z) ||
      dist({ x, z }, bench) < 3 ||
      dist({ x, z }, house) < 14 ||
      trunks.some((t) => abs(t.x - x) < 2.43 && abs(t.z - z) < 2.43)
    )
      continue;
    let y = elevation(x, z),
      type = garden ? 5 + floor(r() * 3) : k === 10 ? 2 : k === 6 ? (r() < 0.7 ? 1 : 4) : floor(r() * 5),
      a = r() * tau,
      s = 0.68 + r() * 0.67;
    let color = new T.Color().setHSL(0.137 + r() * 0.11, 0.2 + r() * 0.36, 0.42 + r() * 0.35);
    if (type === 2) color.set(0x829683);
    else if (world.season === 2) color.set([0xd8833e, 0xe6b457, 0xa4572f, 0xe29c43][i % 4]);
    else if (world.season === 0) color.set(i % 5 || !garden ? 0xb6d483 : 0xffdddd);
    if (world.season === 3) color.set(0xdfeaf1);
    let height = s * (0.85 + r() * 0.28);
    trunks.push({
      key: "tree:" + cx + "_" + cz + ":" + i,
      chunk: cx + "_" + cz,
      x,
      y,
      z,
      r: (garden ? 0.2 : 0.31) * s,
      type,
      a,
      s,
      height,
      idx: i,
    });
    if (!world.gone["tree:" + cx + "_" + cz + ":" + i]) trees[type].push([x, y, z, a, s, color, height]);
  }
  const elevs = [],
    uvs = [],
    indices = [],
    surface = [],
    land = [];
  const step = far ? 4 : 1,
    cols = C / step;
  for (let j = 0; j <= C; j += step)
    for (let i = 0; i <= C; i += step) {
      let x = x0 + i,
        z = z0 + j,
        k = region(x, z),
        y = elevation(x, z),
        d = road(x, z),
        ao = 1;
      for (let t of trunks) {
        if (world.gone[t.key]) continue;
        let a = (t.x - x) ** 2 + (t.z - z) ** 2;
        if (a < 19) ao *= 0.45 + 0.55 * smooth(0.04, 19, a);
      }
      let n = elevs.length / 3;
      elevs.push(x, y, z);
      uvs.push(x / 3.7, z / 3.7);
      let wide = sample(highwayGrid, x, z) < 4;
      surface.push(wide && z < 490 ? 1 : 0, k === 7 || ditch(x, z) < 2 ? 1 : 0);
      land.push(wide ? d * 0.76 : d * 1.22, [3, 9].includes(k) ? 0.68 : k === 4 ? 0.4 : 0.08, ao);
      if (i && j) indices.push(n - cols - 2, n - 1, n, n - cols - 2, n, n - cols - 1);
    }
  if (far) {
    // Skirts cover differences at transitions to the metre grid.
    let side = cols + 1;
    for (let j = 0; j < cols; j++)
      for (let [a, b] of [
        [j, j + 1],
        [(j + 1) * side - 1, (j + 2) * side - 1],
        [side * side - 1 - j, side * side - 2 - j],
        [(j + 1) * side, j * side],
      ]) {
        let n = elevs.length / 3;
        for (let k of [a, b]) {
          elevs.push(elevs[k * 3], elevs[k * 3 + 1] - 3, elevs[k * 3 + 2]);
          uvs.push(uvs[k * 2], uvs[k * 2 + 1]);
          surface.push(0, 0);
          land.push(10, 0.4, 0.75);
        }
        indices.push(a, b, n, b, n + 1, n);
      }
  }
  let geo = new T.BufferGeometry();
  for (let [k, arr, l] of [
    ["position", elevs, 3],
    ["uv", uvs, 2],
    ["land", land, 3],
    ["surface", surface, 2],
  ])
    geo.setAttribute(k, new T.Float32BufferAttribute(arr, l));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  // Use the continuous height field for normals at shared tile edges.
  let normals = geo.attributes.normal;
  for (let j = 0; j <= cols; j++)
    for (let i = 0; i <= cols; i++) {
      if (i && j && i !== cols && j !== cols) continue;
      let x = x0 + i * step,
        z = z0 + j * step;
      let dx = elevation(x - 1, z) - elevation(x + 1, z),
        dz = elevation(x, z - 1) - elevation(x, z + 1);
      let scale = 1 / sqrt(dx * dx + 4 + dz * dz);
      normals.setXYZ(j * (cols + 1) + i, dx * scale, 2 * scale, dz * scale);
    }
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
    far,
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
  for (let i = 0; i < (world.season === 3 ? 200 : 1100) * settings.density; i++) {
    let x = x0 + C * r(),
      z = z0 + C * r(),
      y = elevation(x, z),
      d = road(x, z);
    if (
      clearSite(x, z) ||
      (abs(x - house.x) < 6.8 && abs(z - house.z) < 5.6) ||
      (sample(highwayGrid, x, z) < 2.6 && z < 490) ||
      abs(d - 0.85) < 0.42 ||
      (d < 1.73 && r() < 0.91)
    )
      continue;
    let k = region(x, z),
      w = waterAt(x, z),
      grass = d < 2 ? 0.17 : k === 3 ? 0.65 : k === 2 ? 1.27 : 0.98;
    let cluster = 0.61 + 0.24 * sin(x * 0.65 + sin(0.31 * z) * 3) + 0.14 * cos(z * 1.4);
    if (r() > 0.56 + cluster * 0.81) continue;
    let idx = 3,
      s = (0.49 + 0.91 * r()) * grass * (cluster + 0.42);
    if (world.season === 3) s *= 0.26;
    if (w) {
      if (w.y - y > 1.4 || r() > (w === ponds[1] ? 0.89 : 0.36)) continue;
      idx = 5;
      s = 1.16 + r() * 1.12;
    } else if (
      i < 150 &&
      roadMargin(x, z) > 1.95 &&
      r() < (k === 3 || k === 9 ? 0.5 : k === 4 ? 0.32 : 0.062)
    ) {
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
  for (let i = 0; i < 73; i++) {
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
  depositPlan(o, g);
  for (let t of o.trunks) {
    if (world.gone[t.key]) {
      tube(g, "bark", t.x, t.y + 0.115, t.z, t.r, 0.27);
      tube(g, tan, t.x, t.y + 0.252, t.z, t.r * 0.92, 0.016);
    } else if (world.damageMap[t.key]) {
      t.cut = null;
      scar(t, world.damageMap[t.key]);
    }
  }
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
  if (level === 3) {
    let arr = o.trees.flatMap((list, i) =>
      list.map(([x, y, z, a, s, c, h]) => [
        x,
        y,
        z,
        a,
        s * (i >= 5 ? 0.56 : 1),
        c,
        h * (i >= 5 ? 0.36 : 1),
      ]),
    );
    if (arr.length) instances(o.g, ...distantTree(), arr);
    o.lod = level;
    return;
  }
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
function stream(force = false, center = player) {
  let { x, z } = center;
  if (!force && lastStream && dist(center, lastStream) < 4.2) return;
  let d = effectiveRange(),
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
      level = a < (settings.preset < 2 ? 37 : 47) ? 0 : a < 62 ? 1 : a < 170 ? 2 : 3;
    let o = chunks.get(key);
    if (o && o.lod === level) continue;
    if (!force && changed >= (level === 3 ? 20 : 4)) break;
    if (o && o.far !== (level === 3)) {
      removeGroup(o.g);
      o.geo.dispose();
      chunks.delete(key);
      o = null;
    }
    if (!o) {
      o = patch(i, j, level === 3);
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
  lastStream = force || changed < 4 ? { x, z } : null;
  nodes.length = excavations.length = 0;
  harvest.length = bushes.length = colliders.length = 0;
  for (let o of chunks.values())
    if (o.lod === 0) {
      harvest.push(...o.items);
      bushes.push(...o.brush);
      nodes.push(...o.nodes);
      for (let t of o.trunks) (world.gone[t.key] ? excavations : colliders).push(t);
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
