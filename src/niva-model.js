function nivaGroup(parent, x = 0, y = 0, z = 0) {
  let g = new T.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}
function nivaCanvas(w, h) {
  let canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  let map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return { ctx: canvas.getContext("2d"), map };
}
// Bake rigid parts by material within each independent mechanism.
function bakeParts(group) {
  for (let g of group.children.slice()) if (g.isGroup) bakeParts(g);
  let byMat = new Map();
  for (let o of group.children)
    if (o.isMesh && !o.userData.mobile && !o.material.transparent) {
      if (!byMat.has(o.material)) byMat.set(o.material, []);
      byMat.get(o.material).push(o);
    }
  for (let [mat, parts] of byMat) {
    if (parts.length < 2) continue;
    let pos = [],
      norm = [],
      uv = [];
    for (let o of parts) {
      o.updateMatrix();
      let geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      geo.applyMatrix4(o.matrix);
      for (let [key, out] of [
        ["position", pos],
        ["normal", norm],
        ["uv", uv],
      ])
        for (let v of geo.attributes[key].array) out.push(v);
      group.remove(o);
    }
    let geo = new T.BufferGeometry();
    for (let [key, data, size] of [
      ["position", pos, 3],
      ["normal", norm, 3],
      ["uv", uv, 2],
    ])
      geo.setAttribute(key, new T.Float32BufferAttribute(data, size));
    add(group, geo, mat);
  }
}
function nivaModel() {
  const root = nivaGroup(scene),
    body = nivaGroup(root),
    detail = nivaGroup(body),
    targets = [],
    moves = [],
    wheels = [],
    mirrors = [];
  const paint = std(0xb8c59a, { metalness: 0.24, roughness: 0.31 }),
    trim = std(0x24262a),
    black = std(0x111416),
    cloth = std(0x655348),
    vinyl = std(0x3c3431),
    metal = std(0xb7b6ac, { metalness: 0.44, roughness: 0.31 }),
    red = std(0x9e3726),
    cream = std(0xe4d9bb),
    gold = std(0xc79446);
  const grime = { value: 0 };
  paint.onBeforeCompile = (s) => {
    s.uniforms.muck = grime;
    s.vertexShader =
      "varying vec3 panelP;\n" +
      s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\npanelP=position;");
    s.fragmentShader =
      "varying vec3 panelP;uniform float muck;\n" +
      s.fragmentShader.replace(
        "#include <map_fragment>",
        `
      vec3 p=floor(panelP*128.);
      vec3 q=floor(panelP*24.);
      float blobs=fract(sin(dot(q,vec3(23.,11.,49.)))*1753.);
      float sp=fract(sin(dot(p,vec3(12.7,58.9,29.3)))*4245.);
      float mask=smoothstep(.01,.26,muck*1.14-.45*abs(panelP.y)-.44*sp-.43*blobs);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.102,.058,.029)*(.56+sp),mask);`,
      );
  };
  const part = box;
  function rod(g, m, a, b, r = 0.014) {
    return beam(g, m, V(...a), V(...b), r);
  }
  function disk(g, m, x, y, z, r, d, side = false) {
    let o = add(g, new T.CylinderGeometry(r, r, d, 32), m, x, y, z);
    if (side) o.rotation.z = PI / 2;
    else o.rotation.x = PI / 2;
    return o;
  }
  function ring(g, m, x, y, z, r, width, side = false) {
    let o = add(g, new T.TorusGeometry(r, width, 8, 40), m, x, y, z);
    if (side) o.rotation.y = PI / 2;
    return o;
  }
  function panel(g, m, x, poly, d = 0.044) {
    let shape = new T.Shape(poly.map(([z, y]) => new T.Vector2(z, y)));
    let geo = new T.ExtrudeGeometry(shape, {
      depth: d,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 2,
    });
    let o = add(g, geo, m, x + d / 2, 0, 0);
    o.rotation.y = -PI / 2;
    return o;
  }
  function hit(id, g, x, y, z, r, out = false, when = () => true) {
    targets.push({ id, g, p: V(x, y, z), r, out, when });
  }
  function animate(o, component, prop, fn, rate = 14) {
    o.userData.mobile = true;
    moves.push((c, dt) => {
      o[component][prop] = mix(o[component][prop], fn(c), 1 - exp(-rate * dt));
    });
    return o;
  }
  function hinge(o, k, fn, rate) {
    return animate(o, "rotation", k, fn, rate);
  }
  function label(g, str, x, y, z, w, h, bg = "#141516", fg = "#ddd6b9", front = false) {
    let { ctx, map } = nivaCanvas(384, 90);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 384, 90);
    ctx.fillStyle = fg;
    ctx.textAlign = "center";
    ctx.font = "bold 63px Arial";
    ctx.fillText(str, 192, 67, 369);
    let o = add(g, new T.PlaneGeometry(w, h), std(0xffffff, { map }), x, y, z);
    if (front) o.rotation.y = PI;
    return o;
  }
  const pane = nivaCanvas(768, 320),
    sidePane = nivaCanvas(360, 220),
    backPane = nivaCanvas(360, 220);
  function glass({ map }) {
    return std(0xe7f0f3, {
      map,
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      roughness: 0.21,
    });
  }
  let sideGlass = glass(sidePane),
    wind = glass(pane),
    rearGlass = glass(backPane);
  function windowPane(g, m, x, y, z, w, h, angle = 0) {
    let o = add(g, new T.PlaneGeometry(w, h), m, x, y, z);
    o.rotation.x = angle;
    o.castShadow = false;
    return o;
  }
  // Contact shadow also works on the no-shadow graphics preset.
  let shade = nivaCanvas(128, 256);
  let pen = shade.ctx;
  pen.fillStyle = "#000";
  pen.filter = "blur(11px)";
  pen.fillRect(18, 24, 92, 208);
  let shadow = add(
    body,
    new T.PlaneGeometry(2.54, 4.86),
    new T.MeshBasicMaterial({ map: shade.map, transparent: true, opacity: 0.55, depthWrite: false }),
    0,
    0.066,
    0,
  );
  shadow.rotation.x = -PI / 2;
  shadow.castShadow = false;
  part(body, black, 0, 0.448, 0.445, 1.56, 0.09, 2.594);
  part(body, black, 0, 0.434, -1.19, 1.12, 0.08, 1.09);
  for (let s of [-1, 1]) {
    part(body, trim, 0.44 * s, 0.34, 0, 0.09, 0.146, 3.41);
    part(body, paint, 0.77 * s, 0.442, 0, 0.11, 0.09, 1.34);
    part(body, trim, s * 0.82, 0.483, 0, 0.034, 0.042, 1.42);
    part(body, black, s * 0.57, 0.624, 1.155, 0.3, 0.365, 0.76);
    part(body, vinyl, s * 0.7, 0.835, 1.068, 0.105, 0.388, 1.148);
    part(body, paint, s * 0.68, 0.88, -1.31, 0.204, 0.185, 0.89);
    part(body, trim, s * 0.59, 0.686, -1.09, 0.105, 0.335, 0.78);
  }
  for (let z of [-1.1, 1.1]) {
    rod(body, trim, [-0.57, 0.34, z], [0.57, 0.34, z], 0.048);
    oval(body, black, 0, 0.35, z, 0.16, 0.138, 0.164);
  }
  rod(body, metal, [0, 0.339, -1.1], [0, 0.339, 1.1], 0.037);
  part(body, trim, 0, 0.35, -0.25, 0.33, 0.235, 0.5);
  rod(body, metal, [0.36, 0.249, -0.86], [0.36, 0.249, 1.88], 0.028);
  disk(body, metal, 0.36, 0.25, 1.26, 0.079, 0.59);
  const tireMats = [];
  function tyre(g, s, m) {
    disk(g, m, 0, 0, 0, 0.322, 0.164, true);
    ring(g, m, 0, 0, 0, 0.282, 0.065, true);
    for (let i = 0; i < 34; i++) {
      let a = (i * tau) / 34;
      let tread = part(g, m, 0, 0.337 * cos(a), 0.337 * sin(a), 0.191, 0.022, 0.039);
      tread.rotation.set(a, i % 2 ? 0.13 : -0.13, 0);
    }
    disk(g, metal, s * 0.085, 0, 0, 0.207, 0.031, true);
    ring(g, cream, s * 0.104, 0, 0, 0.191, 0.009, true);
    disk(g, trim, s * 0.106, 0, 0, 0.084, 0.034, true);
    disk(g, metal, s * 0.128, 0, 0, 0.054, 0.027, true);
    for (let j = 0; j < 10; j++) {
      let a = (j * tau) / 10;
      disk(g, black, s * 0.102, 0.149 * cos(a), 0.149 * sin(a), 0.023, 0.006, true);
      if (!(j % 2)) disk(g, metal, s * 0.127, 0.069 * cos(a), 0.069 * sin(a), 0.009, 0.013, true);
    }
  }
  for (let [i, [u, z]] of axlePoints.entries()) {
    let g = nivaGroup(body, u, wheelRadius, z),
      rim = nivaGroup(g),
      m = std(0x212120);
    tireMats.push(m);
    tyre(rim, Math.sign(u), m);
    let spring = nivaGroup(body, u * 0.73, 0.33, z);
    for (let j = 0; j < 8; j++) ring(spring, metal, 0, j * 0.039, 0, 0.062, 0.009).rotation.x = PI / 2;
    tube(spring, trim, 0, 0.135, 0, 0.031, 0.34);
    wheels.push({ g, rim, spring });
    hit("wheel" + i, g, 0.09 * Math.sign(u), 0, 0, 0.34, true);
  }
  let lights = [0, 1].map(() => std(0xb4a88b)),
    tails = std(0x961b12),
    turns = [0, 1].map(() => std(0xc96119));
  let beams = [];
  for (let [i, s] of [-1, 1].entries()) {
    let x = s * 0.797;
    for (let f of [-1, 1]) {
      let z = f * 1.1,
        arc = [];
      for (let j = 0; j <= 18; j++) {
        let a = (PI * j) / 18;
        arc.push([z - 0.407 * cos(a), 0.394 + 0.407 * sin(a)]);
        if (j)
          rod(
            body,
            paint,
            [s * 0.826, arc[j - 1][1], arc[j - 1][0]],
            [s * 0.826, arc[j][1], arc[j][0]],
            0.026,
          );
      }
      panel(
        body,
        paint,
        x,
        f < 0
          ? [[-1.78, 0.475], ...arc, [-0.644, 0.414], [-0.644, 1.061], [-1.687, 1.009], [-1.782, 0.893]]
          : [[0.556, 0.418], ...arc, [1.742, 0.405], [1.772, 1.04], [0.556, 1.056]],
      );
      part(body, trim, s * 0.829, 0.836, z + f * 0.12, 0.018, 0.033, 1.013);
      part(body, metal, s * 0.83, 1.006, z + f * 0.12, 0.02, 0.012, 1.023);
      part(body, black, s * 0.697, 0.31, z + 0.405, 0.217, 0.302, 0.035).rotation.x = -0.08;
    }
    panel(
      body,
      paint,
      x,
      [
        [0.56, 1.039],
        [0.58, 1.588],
        [1.482, 1.588],
        [1.77, 1.044],
        [1.6, 1.038],
        [1.39, 1.522],
        [0.662, 1.522],
        [0.66, 1.04],
      ],
      0.054,
    );
    let rear = windowPane(body, sideGlass, x, 1.287, 1.068, 0.87, 0.464);
    rear.rotation.y = PI / 2;
    rod(body, trim, [x, 1.047, 0.625], [x, 1.047, 1.657], 0.022);
    rod(body, paint, [x, 1.047, -0.829], [s * 0.749, 1.584, -0.409], 0.049);
    rod(body, black, [x * 0.94, 1.053, -0.82], [s * 0.707, 1.575, -0.39], 0.023);
    rod(body, metal, [s * 0.796, 1.599, -0.44], [s * 0.796, 1.599, 1.49], 0.014);
    let door = hinge(nivaGroup(body, x, 0, -0.633), "y", (c) => s * (i ? c.right : c.left) * 1.08, 6);
    panel(
      door,
      paint,
      0,
      [
        [0, 0.486],
        [0, 1.055],
        [1.174, 1.055],
        [1.174, 0.486],
      ],
      0.049,
    );
    part(door, trim, s * 0.032, 0.836, 0.58, 0.016, 0.033, 1.15);
    part(door, metal, s * 0.032, 1.006, 0.581, 0.02, 0.013, 1.153);
    part(door, black, s * 0.032, 0.943, 1.021, 0.02, 0.058, 0.164);
    part(door, metal, s * 0.049, 0.952, 1.025, 0.017, 0.025, 0.149);
    part(door, vinyl, -s * 0.047, 0.761, 0.586, 0.039, 0.501, 1.142);
    for (let j = 0; j < 5; j++) part(door, cloth, -s * 0.07, 0.56 + j * 0.04, 0.586, 0.009, 0.01, 1.06);
    part(door, trim, -s * 0.092, 0.792, 0.72, 0.086, 0.054, 0.399);
    let id = i ? "right" : "left";
    let handle = part(door, metal, -s * 0.091, 0.92, 0.592, 0.05, 0.028, 0.157);
    hinge(handle, "x", (c) => (c[id] ? 0.5 : 0));
    hit(id, door, -s * 0.108, 0.92, 0.592, 0.11);
    hit(id, door, s * 0.052, 0.92, 0.963, 0.29, true);
    hit(id, door, s * 0.052, 0.795, 0.34, 0.33, true, (c) => !c[id]);
    hit(i ? "seatRight" : "seat", body, s * 0.595, 0.905, 0.244, 0.491, true, (c) => c[id]);
    let crank = nivaGroup(door, -s * 0.088, 0.778, 0.32);
    part(crank, metal, 0, 0.043, 0, 0.028, 0.102, 0.021);
    disk(crank, black, -s * 0.025, 0.091, 0, 0.025, 0.061, true);
    hinge(crank, "x", (c) => c.windows[i] * tau * 2, 5);
    hit("window" + i, door, -s * 0.108, 0.792, 0.32, 0.123);
    let pane = windowPane(door, sideGlass, 0, 1.294, 0.684, 0.91, 0.47);
    pane.rotation.y = PI / 2;
    animate(pane, "position", "y", (c) => 1.294 - c.windows[i] * 0.458, 5);
    rod(door, trim, [0, 1.043, 0.218], [0, 1.534, 0.218], 0.017);
    rod(door, trim, [0, 1.049, 1.15], [0, 1.549, 1.15], 0.022);
    rod(door, trim, [0, 1.547, 0.218], [0, 1.547, 1.15], 0.019);
    rod(door, metal, [0, 1.038, 0.107], [s * 0.155, 1.125, 0.117], 0.018);
    mirrorPanel(door, s * 0.161, 1.146, 0.105, 0.191, 0.128, i);
    let X = s * 0.577;
    disk(body, black, X, 0.783, -1.799, 0.146, 0.07);
    disk(body, metal, X, 0.783, -1.844, 0.123, 0.039);
    disk(body, lights[i], X, 0.783, -1.868, 0.111, 0.018);
    for (let j = -4; j <= 4; j++)
      part(body, lights[i], X + j * 0.019, 0.783, -1.879, 0.006, 0.19 - 0.005 * j * j, 0.004);
    part(body, black, X, 0.966, -1.79, 0.28, 0.075, 0.029);
    part(body, turns[i], s * 0.645, 0.966, -1.806, 0.115, 0.058, 0.019);
    part(body, lights[i], s * 0.524, 0.966, -1.806, 0.12, 0.058, 0.019);
    part(body, turns[i], s * 0.832, 0.914, -1.446, 0.019, 0.039, 0.085);
    part(body, black, s * 0.612, 0.768, 1.783, 0.35, 0.147, 0.04);
    part(body, tails, s * 0.552, 0.769, 1.81, 0.213, 0.112, 0.022);
    part(body, turns[i], s * 0.711, 0.769, 1.812, 0.09, 0.112, 0.022);
    let light = new T.SpotLight(0xffe6b4, 0, 44, 0.43, 0.57, 1.57);
    body.add(light, light.target);
    light.position.set(X, 0.783, -1.905);
    light.target.position.set(X, -0.56, -16);
    beams.push(light);
  }
  part(body, paint, 0, 1.608, 0.52, 1.574, 0.059, 1.932);
  part(body, cream, 0, 1.57, 0.52, 1.494, 0.027, 1.82);
  for (let i = -3; i <= 3; i++) part(body, paint, 0.188 * i, 1.64, 0.542, 0.081, 0.013, 1.635);
  part(body, paint, 0, 0.69, -1.749, 1.579, 0.51, 0.092);
  part(body, black, 0, 0.772, -1.802, 1.521, 0.285, 0.043);
  for (let i = -4; i <= 4; i++) part(body, trim, 0, 0.77 + i * 0.028, -1.832, 0.887, 0.011, 0.025);
  for (let i = -5; i <= 5; i++) part(body, black, i * 0.078, 0.76, -1.84, 0.009, 0.27, 0.012);
  part(body, metal, 0, 0.776, -1.858, 0.097, 0.119, 0.019);
  label(body, "ВАЗ", 0, 0.775, -1.87, 0.089, 0.07, "#842b22", "#eee8d8", true);
  part(body, paint, 0, 0.634, 1.738, 1.598, 0.413, 0.074);
  for (let s of [-1, 1]) {
    part(body, metal, 0, 0.504, s * 1.843, 1.733, 0.113, 0.122);
    part(body, black, 0, 0.506, s * 1.904, 1.736, 0.034, 0.012);
    for (let j of [-1, 1]) part(body, trim, 0.823 * j, 0.505, s * 1.76, 0.104, 0.123, 0.31);
    label(
      body,
      "К 212 А Н  47",
      0,
      s < 0 ? 0.537 : 0.759,
      s < 0 ? -1.916 : 1.816,
      0.485,
      0.114,
      "#e8e6d8",
      "#171b19",
      s < 0,
    );
  }
  let hatch = hinge(nivaGroup(body, 0, 1.581, 1.465), "x", (c) => (c.hatch ? -1.66 : 0), 5);
  part(hatch, paint, 0, -0.631, 0.308, 1.51, 0.211, 0.067);
  part(hatch, trim, 0, -0.648, 0.354, 0.314, 0.045, 0.043);
  label(hatch, "НИВА  4×4", -0.47, -0.628, 0.348, 0.296, 0.058);
  windowPane(hatch, rearGlass, 0, -0.279, 0.146, 1.411, 0.572, -0.46);
  for (let i = 0; i < 8; i++)
    part(hatch, metal, 0, -0.067 - i * 0.061, 0.04 + i * 0.03, 1.39, 0.002, 0.002);
  for (let s of [-1, 1]) rod(hatch, paint, [s * 0.73, 0, 0], [s * 0.73, -0.565, 0.28], 0.045);
  hit("hatch", hatch, 0, -0.64, 0.33, 0.436, true);
  hit("trunk", body, 0, 0.684, 1.364, 0.476, true, (c) => c.hatch);
  hit("fuel", body, 0.834, 0.924, 1.372, 0.152, true);
  disk(body, metal, 0.829, 0.921, 1.372, 0.073, 0.021, true);
  hit("wash", body, -0.836, 0.91, 1.4, 0.18, true);
  part(body, metal, -0.83, 0.912, 1.4, 0.024, 0.063, 0.149);
  let crate = nivaGroup(detail, 0, 0.51, 1.319);
  part(crate, trim, 0, 0.118, 0, 0.77, 0.249, 0.432);
  part(crate, vinyl, 0, 0.25, 0, 0.79, 0.043, 0.456);
  for (let s of [-1, 1]) part(crate, metal, s * 0.258, 0.206, 0.232, 0.074, 0.089, 0.014);
  let hood = hinge(nivaGroup(body, 0, 0.973, -1.767), "x", (c) => (c.hood ? -1.19 : 0), 5);
  part(hood, paint, 0, 0.045, 0.474, 1.419, 0.061, 0.958).rotation.x = -0.089;
  for (let s of [-1, 1]) {
    part(hood, paint, s * 0.445, 0.081, 0.461, 0.064, 0.021, 0.809).rotation.x = -0.089;
    part(hood, trim, s * 0.441, 0.129, 0.871, 0.353, 0.013, 0.085);
    for (let j = 0; j < 12; j++)
      part(hood, paint, s * (0.29 + 0.027 * j), 0.138, 0.871, 0.009, 0.006, 0.081);
  }
  hit("hood", hood, 0, 0.092, 0.388, 0.51, true);
  hit("hood", body, 0, 0.812, -1.838, 0.233, true);
  let engine = nivaGroup(detail);
  let fanWheel = nivaGroup(engine, 0.092, 0.72, -1.598);
  for (let j = 0; j < 3; j++) part(fanWheel, black, 0, 0, 0, 0.295, 0.048, 0.026).rotation.z = (j * PI) / 3;
  disk(fanWheel, metal, 0, 0, 0, 0.038, 0.052);
  part(engine, trim, 0, 0.71, -1.674, 1.154, 0.427, 0.066);
  for (let i = 0; i < 24; i++) part(engine, metal, -0.538 + i * 0.047, 0.73, -1.634, 0.007, 0.353, 0.009);
  part(engine, metal, 0.149, 0.641, -1.222, 0.421, 0.332, 0.624);
  part(engine, vinyl, 0.141, 0.829, -1.235, 0.284, 0.09, 0.56);
  tube(engine, black, 0.192, 0.913, -1.128, 0.194, 0.081);
  tube(engine, metal, 0.192, 0.958, -1.128, 0.059, 0.012);
  let spare = nivaGroup(engine, -0.356, 0.818, -1.221);
  spare.rotation.z = PI / 2;
  tyre(spare, 1, std(0x282928));
  part(engine, black, 0.525, 0.733, -1.418, 0.24, 0.252, 0.33);
  for (let s of [-1, 1]) tube(engine, s > 0 ? red : metal, 0.534, 0.871, -1.42 + s * 0.105, 0.029, 0.035);
  tube(engine, cream, 0.544, 0.794, -1.009, 0.096, 0.226);
  tube(engine, red, 0.544, 0.921, -1.009, 0.053, 0.03);
  ring(engine, gold, -0.045, 0.916, -1.462, 0.045, 0.009);
  for (let i = 0; i < 4; i++)
    rod(engine, red, [0.09, 0.838, -1.4 + i * 0.095], [0.38, 0.719, -1.311 + i * 0.048], 0.008);
  rod(engine, trim, [0.26, 0.808, -1.367], [0.352, 0.841, -1.654], 0.034);
  hit("oil", engine, -0.045, 0.923, -1.462, 0.135, true, (c) => c.hood);
  hit("battery", engine, 0.53, 0.853, -1.434, 0.16, true, (c) => c.hood);
  hit("coolant", engine, 0.541, 0.912, -1.01, 0.131, true, (c) => c.hood);
  hit("repair", engine, 0.203, 0.951, -1.162, 0.154, true, (c) => c.hood);
  hit("spare", spare, 0.14, 0, 0, 0.298, true, (c) => c.hood);
  windowPane(body, wind, 0, 1.314, -0.619, 1.493, 0.68, 0.66);
  let wipers = [];
  for (let x of [-0.193, 0.492]) {
    let g = nivaGroup(body, x, 1.064, -0.844);
    g.rotation.x = 0.66;
    let arm = nivaGroup(g);
    wipers.push(arm);
    rod(arm, trim, [0, 0, 0], [-0.36, 0.043, 0], 0.009);
    rod(arm, black, [-0.544, 0.052, 0], [-0.133, 0.052, 0], 0.012);
  }
  // Dashboard and cabin
  function mirrorPanel(parent, x, y, z, w, h, i) {
    let g = nivaGroup(parent, x, y, z);
    let rt = new T.WebGLRenderTarget(192, 96);
    part(g, trim, 0, 0, 0, w + 0.022, h + 0.019, 0.037);
    let o = add(g, new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: rt.texture }), 0, 0, 0.02);
    o.scale.x = -1;
    o.material.side = T.DoubleSide;
    o.castShadow = false;
    mirrors.push({ g, rt, cam: new T.PerspectiveCamera(52, w / h, 0.05, 900), i });
    hit("mirror" + i, g, 0, 0, 0.025, w * 0.57);
  }
  mirrorPanel(detail, 0, 1.481, -0.414, 0.231, 0.078, 2);
  let lamp = new T.PointLight(0xffda9e, 0, 2.55, 1.6);
  detail.add(lamp);
  lamp.position.set(0, 1.456, 0.248);
  let bulb = std(0xefdfbf);
  part(detail, bulb, 0, 1.538, 0.247, 0.202, 0.031, 0.1);
  hit("lamp", detail, 0, 1.508, 0.245, 0.13);
  for (let [i, s] of [-1, 1].entries()) {
    let x = s * 0.37;
    for (let z of [0.26, 1.001]) {
      let w = z < 1 ? 0.53 : 0.68;
      part(detail, vinyl, x, 0.61, z, w, 0.187, 0.486);
      let back = part(detail, cloth, x, 0.909, z + 0.237, w, 0.592, 0.139);
      back.rotation.x = 0.163;
      for (let j = -3; j <= 3; j++) {
        part(detail, vinyl, x + 0.062 * j, 0.916, z + 0.162, 0.009, 0.476, 0.014).rotation.x = 0.163;
        part(detail, cloth, x + 0.062 * j, 0.704, z, 0.057, 0.021, 0.463);
      }
      if (z < 1) {
        for (let s of [-1, 1]) tube(detail, metal, x + s * 0.08, 1.2, z + 0.288, 0.012, 0.16);
        part(detail, vinyl, x, 1.31, z + 0.29, 0.32, 0.16, 0.117);
        rod(detail, black, [s * 0.661, 1.342, 0.492], [s * 0.62, 0.592, 0.29], 0.024);
      }
    }
    let id = i ? "visorR" : "visorL",
      visor = hinge(nivaGroup(detail, x, 1.532, -0.336), "x", (c) => (c[id] ? 0 : -PI / 2));
    part(visor, cream, 0, -0.071, 0, 0.448, 0.144, 0.021);
    hit(id, visor, 0, -0.061, 0, 0.112);
  }
  part(detail, trim, 0, 0.717, -0.757, 1.56, 0.494, 0.104);
  part(detail, vinyl, 0, 0.911, -0.656, 1.423, 0.232, 0.304);
  part(detail, trim, 0, 1.028, -0.645, 1.461, 0.066, 0.373);
  part(detail, trim, -0.362, 1.032, -0.517, 0.557, 0.206, 0.177);
  part(detail, black, 0, 0.567, -0.083, 0.251, 0.177, 0.914);
  part(detail, trim, 0.025, 0.725, -0.591, 0.269, 0.273, 0.201);
  for (let x of [-0.68, 0.035, 0.63]) {
    part(detail, black, x, 1.002, -0.45, 0.11, 0.062, 0.041);
    for (let i = -2; i <= 2; i++) part(detail, metal, x, 1.002 + i * 0.011, -0.425, 0.092, 0.002, 0.008);
  }
  let glove = hinge(nivaGroup(detail, 0.414, 0.802, -0.492), "x", (c) => (c.glove ? 1.23 : 0));
  part(glove, trim, 0, 0.077, 0, 0.424, 0.153, 0.032);
  part(glove, metal, 0, 0.128, 0.024, 0.093, 0.021, 0.017);
  hit("glove", glove, 0, 0.11, 0.021, 0.118);
  hit("box", detail, 0.412, 0.91, -0.471, 0.12, false, (c) => c.glove);
  const dial = nivaCanvas(960, 336);
  let face = std(0xffffff, { map: dial.map, emissiveMap: dial.map, emissive: 0xffffff });
  add(detail, new T.PlaneGeometry(0.536, 0.188), face, -0.362, 1.029, -0.425);
  let column = nivaGroup(detail, -0.36, 0.857, -0.231);
  column.rotation.x = -0.47;
  disk(column, trim, 0, 0, -0.095, 0.071, 0.201);
  let wheel = hinge(nivaGroup(column), "z", (c) => -c.steer * 7);
  ring(wheel, black, 0, 0, 0, 0.173, 0.014);
  for (let a of [0.16, PI - 0.16, PI * 1.5])
    rod(wheel, trim, [0, 0, 0], [0.18 * cos(a), 0.18 * sin(a), 0], 0.024);
  part(wheel, vinyl, 0, 0, 0.026, 0.169, 0.068, 0.042);
  label(wheel, "LADA", 0, 0, 0.048, 0.094, 0.026);
  hit("horn", column, 0, 0, 0.05, 0.066);
  for (let j = 0; j < 12; j++)
    hit("steer", column, 0.174 * cos((j * PI) / 6), 0.174 * sin((j * PI) / 6), 0.006, 0.055);
  for (let [i, s] of [-1, 1].entries()) {
    let stalk = hinge(nivaGroup(column, s * 0.064, 0.037, -0.099), "z", (c) =>
      i ? -0.11 * c.wipe : -0.26 * c.turn,
    );
    part(stalk, trim, s * 0.092, 0, 0, 0.181, 0.014, 0.019);
    part(stalk, black, s * 0.174, 0, 0, 0.079, 0.029, 0.034);
    hit(i ? "wipe" : "turn", stalk, s * 0.179, 0, 0, 0.048);
  }
  disk(detail, metal, -0.224, 0.861, -0.423, 0.032, 0.039);
  let key = hinge(nivaGroup(detail, -0.224, 0.861, -0.404), "z", (c) => (c.start ? 0.96 : c.key ? 0.5 : 0));
  part(key, black, 0, 0, 0.033, 0.057, 0.024, 0.076);
  ring(key, metal, 0, -0.033, 0.069, 0.029, 0.004);
  hit("key", key, 0, 0, 0.064, 0.048);
  for (let [i, id] of ["clutch", "brake", "gas"].entries()) {
    let ped = hinge(nivaGroup(detail, -0.539 + i * 0.17, 0.755, -0.625), "x", (c) => 0.49 * c[id]);
    rod(ped, metal, [0, 0, 0], [0, -0.18, 0.114], 0.012);
    part(ped, black, 0, -0.19, 0.113, 0.084, 0.082, 0.024);
    hit(id, ped, 0, -0.19, 0.126, 0.067);
  }
  for (let [i, id] of ["gear", "low", "lock", "park"].entries()) {
    let g = nivaGroup(detail, [-0.045, 0.07, 0.07, -0.092][i], 0.648, [-0.194, -0.148, 0.012, 0.326][i]);
    let h = [0.266, 0.148, 0.149, 0.238][i];
    hinge(g, "x", (c) =>
      i === 0
        ? c.gear === 0
          ? 0
          : c.gear > 0 && c.gear % 2
            ? -0.3
            : 0.29
        : i === 3
          ? c.park
            ? -0.74
            : -1.43
          : c[id]
            ? 0.33
            : -0.23,
    );
    if (!i)
      hinge(g, "z", (c) =>
        c.gear === 0 ? 0 : c.gear === -1 || c.gear === 5 ? -0.224 : c.gear <= 2 ? 0.224 : 0,
      );
    rod(g, i === 3 ? black : metal, [0, 0, 0], [0, h, 0], i === 3 ? 0.021 : 0.011);
    oval(g, trim, 0, h, 0, 0.036, 0.041, 0.036);
    hit(id, g, 0, h, 0, 0.055);
    if (i < 3)
      for (let j = 0; j < 4; j++)
        tube(detail, black, g.position.x, 0.66 + j * 0.014, g.position.z, 0.05 - 0.007 * j, 0.012);
  }
  let switches = [];
  for (let [i, [id, str]] of [
    ["lights", "СВЕТ"],
    ["hazard", "△"],
    ["washGlass", "ОМЫВ"],
    ["dash", "ШКАЛЫ"],
    ["defrost", "СТЕКЛО"],
    ["heat", "ТЕПЛО"],
    ["fan", "ПЕЧЬ"],
    ["radio", "FM"],
  ].entries()) {
    let x = -0.073 + (i % 4) * 0.077,
      y = 0.914 - floor(i / 4) * 0.124;
    let g = hinge(nivaGroup(detail, x, y, -0.464), "x", (c) =>
      ["lights", "heat", "fan"].includes(id)
        ? 0.27 - c[id] * 0.18
        : (id === "washGlass" ? c.washer : c[id])
          ? -0.27
          : 0.22,
    );
    let m = std(i === 1 ? 0x91251a : 0x252826);
    switches.push({ id, m });
    part(g, m, 0, 0, 0, 0.061, 0.059, 0.042);
    label(g, str, 0, 0, 0.022, 0.056, 0.022);
    hit(id, g, 0, 0, 0.024, 0.037);
  }
  part(detail, black, 0.024, 0.703, -0.476, 0.264, 0.069, 0.042);
  label(detail, "88   ·   92   ·   96   ·   102", 0.022, 0.704, -0.453, 0.191, 0.032, "#3c382a");
  for (let s of [-1, 1]) disk(detail, metal, 0.023 + s * 0.114, 0.703, -0.441, 0.016, 0.042);
  hit("radio", detail, 0.024, 0.7, -0.431, 0.083);
  bakeParts(body);
  let far = nivaGroup(root);
  part(far, paint, 0, 0.733, 0, 1.61, 0.61, 3.55);
  part(far, trim, 0, 1.29, 0.44, 1.46, 0.54, 2.27);
  part(far, paint, 0, 1.59, 0.48, 1.55, 0.084, 2.05);
  for (let [x, z] of axlePoints) disk(far, black, x, 0.35, z, 0.34, 0.2, true);
  bakeParts(far);
  let glassFX = weatherGlass(pane, sidePane, backPane);
  return {
    root,
    body,
    targets,
    mirrors,
    update(c, dt) {
      vehicleFootprint.value.set(c.x, c.z, sin(c.a), cos(c.a));
      let d = dist(player, c);
      root.visible = d < settings.range + 25;
      root.position.set(c.x, c.y, c.z);
      root.rotation.set(c.pitch, -c.a, c.roll, "YXZ");
      body.visible = d < (settings.preset < 2 ? 25 : 48);
      far.visible = !body.visible;
      detail.visible = d < 12;
      let on = power(c),
        blink = now % 1 < 0.5;
      for (let i = 0; i < 2; i++) {
        let b = beams[i],
          level = on && body.visible && root.visible ? c.lights : 0;
        b.intensity = [0, 0, 57, 124][level];
        b.distance = level === 3 ? 78 : 39;
        b.angle = level === 3 ? 0.32 : 0.48;
        b.target.position.y = level === 3 ? 0.19 : -0.72;
        lights[i].emissive.setHex(level > 1 ? 0xffe6ac : level ? 0x55472b : 0);
        turns[i].emissive.setHex(on && blink && (c.hazard || c.turn === i * 2 - 1) ? 0xff7305 : 0);
      }
      if (!root.visible || !body.visible) return;
      tails.emissive.setHex(on ? (c.brake > 0.1 ? 0xff1305 : c.lights ? 0x760903 : 0) : 0);
      lamp.intensity = on && c.lamp ? 0.75 : 0;
      bulb.emissive.setHex(lamp.intensity ? 0xffcc83 : 0);
      grime.value = c.dirt;
      fanWheel.rotation.z -= (c.rpm * dt * PI) / 30;
      engine.position.y = c.run ? 0.002 * sin(now * c.rpm * 0.1) : 0;
      shadow.position.y = 0.054 - clamp(c.vy * 0.021, -0.028, 0.028);
      for (let [i, { g, rim, spring }] of wheels.entries()) {
        let w = c.wheels[i];
        g.position.y = wheelRadius + w.travel;
        g.rotation.y = i < 2 ? -c.steer : 0;
        rim.rotation.x = -w.angle;
        rim.scale.y = rim.scale.z = 1 - (1 - w.health) ** 3 * 0.28;
        spring.scale.y = 1 - w.travel * 2.4;
        spring.position.y = 0.33 + w.travel;
        tireMats[i].color.setHex(0x202020).lerp(new T.Color(0x64432b), w.dirt);
      }
      for (let move of moves) move(c, dt);
      for (let { id, m } of switches)
        m.emissive.setHex(on && (id === "washGlass" ? c.washer : c[id]) ? 0x995522 : 0);
      if (d < 10) {
        let angle = glassFX(c, dt);
        for (let arm of wipers) arm.rotation.z = -angle;
        face.emissiveIntensity = c.dash && on ? 0.97 : 0.14;
        if (frame % 2 === 0) drawInstruments(c, dial);
      }
      root.updateMatrixWorld(true);
    },
  };
}
