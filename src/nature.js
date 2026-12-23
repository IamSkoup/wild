// Local reflected scene for water and puddles.
const mirror = new T.WebGLRenderTarget(448, 256, { type: T.HalfFloatType }),
  refCam = new T.PerspectiveCamera(),
  waterObjects = [],
  poolDisc = new T.CircleGeometry(1, 28);
function waterMesh(x, y, z, w, h, swamp = false, puddle = false) {
  let m = new T.ShaderMaterial({
    side: T.DoubleSide,
    transparent: true,
    uniforms: {
      img: { value: mirror.texture },
      time: animTime,
      projection: { value: new T.Matrix4() },
      base: { value: new T.Color(swamp ? 0x353921 : 0x2e5149) },
      light: { value: 1 },
      reflect: { value: 0 },
      move: { value: swamp ? 0.09 : 1 },
    },
    vertexShader: `uniform mat4 projection;varying vec4 ref;varying vec3 wp;void main(){vec4 p=modelMatrix*vec4(position,1.);ref=projection*p;wp=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader: `uniform float time,light,move,reflect;uniform sampler2D img;uniform vec3 base;varying vec4 ref;varying vec3 wp;
 void main(){vec2 p=wp.xz;float u=sin(p.x*7.+p.y*13.+time*move*2.),v=sin(p.y*26.-p.x*3.+time*move*1.56);
 vec3 n=normalize(vec3(.065*u,1.,.052*v));vec3 dir=normalize(cameraPosition-wp);float f=pow(1.-abs(dot(n,dir)),2.);
 vec2 uv=ref.xy/ref.w*.5+.5+n.xz*.114;
 vec3 c=mix(vec3(.42,.53,.57)*light,texture2D(img,clamp(uv,.004,.996)).rgb,reflect);
 gl_FragColor=vec4(mix(base*light,c,.33+.57*f)+.009*(u+v)*light,.87);}`,
  });
  let o = add(fixed, puddle ? poolDisc : new T.CircleGeometry(1, 64), m, x, y, z);
  o.rotation.x = -PI / 2;
  o.scale.set(w, h, 1);
  o.castShadow = false;
  let info = { o, x, z, y, puddle, w, h };
  waterObjects.push(info);
  if (puddle)
    for (let i = floor((x - w) / 8); i <= floor((x + w) / 8); i++)
      for (let j = floor((z - h) / 8); j <= floor((z + h) / 8); j++) {
        let k = i + j * 256;
        if (!roadPools.has(k)) roadPools.set(k, []);
        roadPools.get(k).push(info);
      }
  return o;
}
const rockTops = [];
function natureInit() {
  signArrow = labelMaterial("→", "#674529", "#fff4d2");
  houseSign = labelMaterial("КАПАНИ • 5", "#324642", "#e4dfc7");
  let r = rng(7245);
  let signs = [
    ["ЛЕСНИЧЕСТВО", 1033, 193, 4.14],
    ["САД № 4", 577, 370, 3.18],
    ["НЕ СОРИТЬ", 357, 719, 4.88],
    ["КОРДОН →", 891, 526, 1.62],
  ];
  for (let [title, x, z] of signs) roadSign(title, x, z);
  for (let [u, v] of [
    [380, 722],
    [677, 688],
    [1100, 510],
    [987, 188],
    [813, 568],
  ]) {
    let x = u * S + 2,
      z = v * S + 1.58;
    for (let j = 0; j < 11; j++) {
      let X = x + sin(j * 6.1) * (2 + j * 0.22),
        Z = z + cos(j * 1.61) * 2;
      if (roadMargin(X, Z) < 0.42) continue;
      sceneryWalls.push({
        x: X,
        z: Z,
        y: elevation(X, Z) - 0.07,
        w: 0.24,
        h: 0.12 + (j % 3) * 0.055,
        d: 0.15,
        a: j * 2.74,
        b: fixed,
      });
      let piece = box(
        fixed,
        j % 3 ? "wall" : "rock",
        X,
        elevation(X, Z) - 0.07,
        Z,
        0.48,
        0.24 + (j % 3) * 0.11,
        0.3,
      );
      piece.rotation.y = j * 2.74;
    }
  }

  for (let p of ponds) waterMesh(p.x, p.y, p.z, p.a * 1.11, p.b * 1.11, p === ponds[1]).rotation.z = p.rot;
  for (let i = 0; i < 94; i++) {
    let x = (749 + r() * 88) * S,
      z = (719 + r() * 15) * S;
    let geo = new T.DodecahedronGeometry(1, 2),
      pos = geo.attributes.position,
      uv = geo.attributes.uv;
    for (let j = 0; j < pos.count; j++) {
      let a = pos.getX(j),
        b = pos.getY(j),
        c = pos.getZ(j),
        f = 0.91 + 0.094 * sin(a * 5 + b * 9) * cos(c * 6 - a * 2) + 0.046 * sin(c * 15 + b * 23);
      pos.setXYZ(j, a * f, b * f, c * f);
      uv.setXY(j, a * 2 + c, b * 2 + c * 0.54);
    }
    geo.computeVertexNormals();
    let o = add(fixed, geo, "rock", x, elevation(x, z) - 1.53, z);
    o.scale.set(1.5 + r() * 3, 1.72 + r() * 1.02, 1 + r() * 2);
    o.rotation.y = r() * 3;
    if (roadMargin(x, z) < max(o.scale.x, o.scale.z)) {
      o.removeFromParent();
      geo.dispose();
      continue;
    }
    rockTops.push({ x, z, y: o.position.y, a: o.rotation.y, w: o.scale.x, h: o.scale.y, d: o.scale.z });
  }
  for (let l of paths)
    for (let i = 1; i < l.length; i++) {
      let [a, b] = l[i - 1],
        [u, v] = l[i],
        length = hypot(u - a, v - b);
      for (let j = 5 + r() * 8; j < length; j += 12 + r() * 24) {
        let x = mix(a, u, j / length) + r() - 0.5,
          z = mix(b, v, j / length) + r() - 0.5,
          y = elevation(x, z);
        if (slope(x, z) > 0.29 || (abs(x - 1090) < 2 && abs(z - 294) < 20) || waterAt(x, z)) continue;
        let o = waterMesh(x, y + 0.027, z, 0.44 + r() * 0.54, 0.24 + r() * 0.3, false, true);
        o.rotation.set(-PI / 2, 0, 0);
        o.quaternion.setFromUnitVectors(
          V(0, 0, 1),
          V(
            elevation(x - 0.5, z) - elevation(x + 0.5, z),
            1,
            elevation(x, z - 0.5) - elevation(x, z + 0.5),
          ).normalize(),
        );
      }
    }
}
function reflections() {
  let closest = null,
    near = 100;
  for (let a of waterObjects) {
    if (abs(a.x - player.x) > (a.puddle ? 28 : 124) || abs(a.z - player.z) > (a.puddle ? 28 : 124)) {
      a.o.visible = false;
      continue;
    }
    let d = dist(a, player);
    a.o.visible = d < (a.puddle ? 26 : 123) && (!a.puddle || (world.wet > 0.3 && world.season !== 3));
    if (!a.o.visible) continue;
    if (d < near) {
      near = d;
      closest = a;
    }
    let u = a.o.material.uniforms;
    if (a.puddle) {
      let f = sqrt(clamp((world.wet - 0.3) / 0.7));
      a.o.scale.set(a.w * f, a.h * f, 1);
    }
    u.move.value = world.season === 3 ? 0 : a.y === 6 ? 0.09 : 1;
    u.base.value.set(world.season === 3 ? 0xa0b8c4 : a.y === 6 ? 0x353921 : 0x2e5149);
    u.light.value = daylight() * 0.91 + 0.08;
    if (a.puddle) u.light.value += beamStrength(a.x, a.z) * 0.68;
    u.reflect.value = world.season !== 3 && settings.water && d < 78 && !underwater ? 1 : 0;
  }
  if (!closest || !settings.water || underwater || frame % (settings.water === 2 ? 2 : 4) !== 0) return;
  let h = closest.y;
  refCam.copy(camera, false);
  refCam.position.y = 2 * h - camera.position.y;
  refCam.rotation.set(-camera.rotation.x, camera.rotation.y, 0, "YXZ");
  refCam.updateMatrixWorld();
  let visible = waterObjects.filter((a) => a.o.visible);
  for (let { o } of visible) {
    o.visible = false;
    o.material.uniforms.projection.value.multiplyMatrices(
      refCam.projectionMatrix,
      refCam.matrixWorldInverse,
    );
  }
  sky.position.copy(refCam.position);
  let save = hand.visible;
  hand.visible = false;
  renderer.shadowMap.autoUpdate = false;
  renderer.setRenderTarget(mirror);
  renderer.render(scene, refCam);
  renderer.setRenderTarget(null);
  renderer.shadowMap.autoUpdate = true;
  sky.position.copy(camera.position);
  hand.visible = save;
  for (let { o } of visible) o.visible = true;
}
const rainGeo = new T.BufferGeometry(),
  rainTint = new Float32Array(980 * 6),
  rainData = new Float32Array(980 * 6),
  rainObj = new T.LineSegments(
    rainGeo,
    new T.LineBasicMaterial({ color: 0xffffff, vertexColors: true, transparent: true, opacity: 0.39 }),
  );
function beamStrength(x, z) {
  let c = world.niva;
  if (c.lights < 2 || !power(c)) return 0;
  let [u, v] = carLocal(c, x, z);
  return v < -1.7 ? clamp(1 - abs(u) / (0.9 - v * 0.44)) * clamp(1 + v / (c.lights === 3 ? 55 : 29)) : 0;
}
rainGeo.setAttribute("color", new T.BufferAttribute(rainTint, 3));
rainGeo.setAttribute("position", new T.BufferAttribute(rainData, 3));
rainObj.frustumCulled = false;
scene.add(rainObj);
const dustGeo = new T.BufferGeometry(),
  dustData = new Float32Array(222 * 3),
  dust = new T.Points(
    dustGeo,
    new T.PointsMaterial({ color: 0xffef9b, size: 0.034, transparent: true, opacity: 0.72 }),
  );
dustGeo.setAttribute("position", new T.BufferAttribute(dustData, 3));
dust.frustumCulled = false;
scene.add(dust);
const litterGroup = new T.Group();
scene.add(litterGroup);
let leaves = [],
  winged = [],
  prints = [];
function littleThings() {
  let c = document.createElement("canvas");
  c.width = c.height = 64;
  let g = c.getContext("2d"),
    grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.23, "rgba(255,255,255,.93)");
  grad.addColorStop(0.43, "rgba(255,255,255,.35)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  dust.material.map = new T.CanvasTexture(c);
  dust.material.depthWrite = false;
  dust.material.blending = T.AdditiveBlending;
  for (let i = 0; i < 29; i++) {
    let b = oval(litterGroup, i % 3 ? tan : "green", 0, 0, 0, 0.063, 0.008, 0.027);
    leaves.push(b);
  }
  for (let i = 0; i < 16; i++) {
    let b = new T.Group();
    litterGroup.add(b);
    for (let s of [-1, 1]) oval(b, i % 2 ? orange : "white", s * 0.027, 0, 0, 0.026, 0.005, 0.043);
    winged.push(b);
  }
  for (let i = 0; i < 64; i++) prints.push(oval(litterGroup, "darkwood", 0, 0, 0, 0.049, 0.009, 0.11));
}
function particles(dt) {
  let p = player,
    w = world,
    count = floor(w.rain * 980);
  snowCover.value = w.season === 3 ? 1 : w.weather === 11 ? 0.48 : 0;
  dust.visible = w.season !== 3 && !roofed;
  rainGeo.setDrawRange(0, count * 2);
  rainObj.visible = count > 0;
  for (let i = 0; i < count; i++) {
    let j = i * 6,
      x = p.x + ((i * 45.23 + now * w.wind * 3) % 24) - 12,
      z = p.z + ((i * 7.825) % 24) - 12,
      y = p.y + 12 - ((now * (w.season === 3 ? 2.5 : 13) + i * 1.27) % 15);
    if (y < p.y + 4 && (sheltered(x, z, y) || inNiva(x, z, y, 0.09))) y -= 17;
    let glow = beamStrength(x, z) * clamp(1 - abs(y - w.niva.y - 0.8) * 0.41);
    for (let k = 0; k < 2; k++)
      rainTint.set([0.67 + glow * 1.6, 0.74 + glow * 1.37, 0.79 + glow], j + k * 3);
    rainData.set([x, y, z, x - 0.087 * w.wind, y + (w.season === 3 ? 0.065 : 0.446), z], j);
  }
  rainGeo.attributes.color.needsUpdate = true;
  rainGeo.attributes.position.needsUpdate = true;
  dust.material.size = daylight() < 0.4 ? 0.098 : 0.049;
  dust.material.opacity = (1 - world.rain) * 0.78;
  for (let i = 0; i < 222; i++) {
    let j = i * 3;
    dustData[j] = floor(p.x / 5) * 5 + sin(i * 891) * 12 + cos(now * 0.43 + i);
    dustData[j + 1] = p.y + 1.3 + sin(i * 917 + now * 0.51) * 1.55;
    dustData[j + 2] = floor(p.z / 5) * 5 + cos(i * 82) * 12 + sin(now * 0.36 + i);
  }
  dustGeo.attributes.position.needsUpdate = true;
  for (let [i, m] of leaves.entries()) {
    m.visible = w.season === 2 || (w.wind > 0.8 && w.season !== 3);
    if (m.position.y < p.y - 2 || dist(m.position, p) > 16) {
      m.position.set(
        p.x + Math.random() * 20 - 10,
        p.y + Math.random() * 12,
        p.z + Math.random() * 20 - 10,
      );
    }
    m.position.x += dt * (sin(now + i) + w.wind);
    m.position.y -= dt * (0.48 + w.wind);
    m.rotation.set(now * 2 + i, i, now * 1.18);
  }
  for (let [i, b] of winged.entries()) {
    b.visible = !roofed && w.season !== 3 && daylight() > 0.4 && w.rain < 0.3;
    b.position.set(
      floor(p.x / 15) * 15 + cos(i * 187) * 17 + sin(now * 0.6 + i) * 3,
      p.y + 1.3 + sin(i + now * 2) * 0.4,
      floor(p.z / 15) * 15 + sin(i * 178) * 19 + sin(now * 0.77 + i),
    );
    b.rotation.z = 0.6 * cos(now + i);
    for (let [j, l] of b.children.entries()) l.rotation.z = (j ? 1 : -1) * sin(now * 23);
  }
  for (let [i, o] of prints.entries()) {
    let q = w.tracks[i];
    o.visible = !!q;
    if (q) {
      o.position.set(q.x, q.y + 0.017, q.z);
      o.rotation.y = q.a;
      o.scale.z = q.animal ? 0.058 : 0.12;
    }
  }
  if (frame % 3 === 0)
    for (let o of harvest)
      if (o.t === "bottle" && !w.gone[o.key]) {
        o.m.position.x = o.x + sin(now + o.z) * w.wind * 0.35;
        o.m.rotation.y = cos(now + o.z) * w.wind;
      }
}
