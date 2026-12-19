// Small reusable vertex buffers for curved trunks, shoots and wind-bent foliage.
class Shape {
  p = [];
  n = [];
  uv = [];
  c = [];
  ix = [];
  pt(p, n, u, v, c) {
    this.p.push(...p);
    this.n.push(...n);
    this.uv.push(u, v);
    this.c.push(...c);
    return this.p.length / 3 - 1;
  }
  geo() {
    let g = new T.BufferGeometry();
    for (let [n, a, s] of [
      ["position", this.p, 3],
      ["normal", this.n, 3],
      ["color", this.c, 3],
      ["uv", this.uv, 2],
    ])
      g.setAttribute(n, new T.Float32BufferAttribute(a, s));
    g.setIndex(this.ix);
    return g;
  }
  limb(a, b, r, s, sides = 6) {
    let axis = b.clone().sub(a),
      len = axis.length(),
      l = axis
        .normalize()
        .clone()
        .cross(V(0.37, 0, 1))
        .normalize(),
      m = l.clone().cross(axis);
    a = a.clone().addScaledVector(axis, -r * 0.34);
    b = b.clone().addScaledVector(axis, s * 0.36);
    for (let i = 0; i <= sides; i++) {
      let q = (i * tau) / sides,
        n = l.clone().multiplyScalar(cos(q)).addScaledVector(m, sin(q)),
        u = i / sides;
      let k = this.pt(a.clone().addScaledVector(n, r), n, u, 0, [0.78, 0.75, 0.68]);
      this.pt(b.clone().addScaledVector(n, s), n, u, len / max(0.6, r * 7), [1, 1, 1]);
      if (i) this.ix.push(k - 2, k - 1, k, k, k - 1, k + 1);
    }
  }
  spray(a, ang, pitch, size, light, ratio = 1) {
    let left = V(cos(ang), 0, -sin(ang)),
      up = V(sin(ang) * cos(pitch), sin(pitch), cos(ang) * cos(pitch));
    let n = V(sin(ang) * 0.48, 0.8, cos(ang) * 0.48).normalize();
    for (let j = 0; j <= 2; j++)
      for (let i = 0; i < 2; i++) {
        let p = a
          .clone()
          .addScaledVector(left, (i - 0.5) * size * ratio)
          .addScaledVector(up, j * size * 0.5);
        p.y -= j === 2 ? 0.11 * size : 0;
        let c = light * (0.52 + j * 0.28),
          k = this.pt(p, n, i, j * 0.5, [c, c, c]);
        if (i && j) this.ix.push(k - 3, k - 2, k, k - 3, k, k - 1);
      }
  }
}
const vehicleFootprint={value:new T.Vector4(-10,-10,0,1)};
function sway(m, f, grass = false) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { wkTime: animTime, wkWind: strength });
    s.uniforms.carXZ=vehicleFootprint;
    s.uniforms.frost = snowCover;
    s.fragmentShader =
      "uniform float frost;\n" +
      s.fragmentShader.replace(
        "#include <color_fragment>",
        "#include <color_fragment>\n diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.68,.73,.76),frost*.71);",
      );
    if (grass)
      s.fragmentShader = s.fragmentShader.replace(
        "#include <normal_fragment_begin>",
        "#include <normal_fragment_begin>\nnormal *= faceDirection;",
      );
    s.vertexShader =
      "uniform vec4 carXZ;uniform float wkTime,wkWind;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
 vec3 wp=(instanceMatrix*vec4(position,1.)).xyz;
 ${grass ? "vec2 toCar=wp.xz-carXZ.xy; if(abs(dot(toCar,carXZ.wz))<1.03 && abs(dot(toCar,vec2(-carXZ.z,carXZ.w)))<1.97)transformed.y-=3.;transformed.y-=max(position.y+.10,0.)*smoothstep(17.,24.,distance(wp.xz,cameraPosition.xz));" : ""}
 float sway=(sin(wp.x*.63+wkTime*1.94+wp.z*.34)+.35*sin(wp.z*2.7+wkTime*3.32)) * wkWind;
 transformed.x+=sway*${f.toFixed(4)}*${grass ? "uv.y*uv.y" : "clamp(position.y*.29,0.,1.)"};
 transformed.z+=sway*${(f * 0.32).toFixed(4)}*uv.y;`,
      );
  };
  m.customProgramCacheKey = () => "" + f + grass;
  return m;
}
const climbSites = [];
let foliage = [],
  templates = [],
  clumps = [],
  grassMat,
  fernGeo,
  fallenGeo;
function treesInit() {
  for (let name of ["ash", "aspen", "oak"]) {
    let m = sway(
      new T.MeshLambertMaterial({
        map: tex[name],
        side: T.DoubleSide,
        alphaTest: 0.39,
        vertexColors: true,
        emissive: 0x0a0a02,
      }),
      0.062,
    );
    foliage.push(m);
  }
  for (let type = 0; type < 8; type++) {
    let r = rng(567 + type * 322),
      b = new Shape(),
      l = new Shape(),
      apple = type >= 5,
      ht = apple ? 4.7 : 11 + r() * 4,
      R = apple ? 0.155 : 0.21 + r() * 0.11;
    let trunk = [V(0, -0.35, 0)],
      angle = r() * 6;
    for (let i = 1; i <= 9; i++) {
      angle += r() * 2 - 1;
      let f = i / 9,
        p = trunk
          .at(-1)
          .clone()
          .add(V(cos(angle) * (0.1 + r() * 0.38), 0, sin(angle) * (0.1 + r() * 0.38)));
      p.y = ht * f;
      b.limb(trunk.at(-1), p, R * (i === 1 ? 1.43 : 1.14 - f), R * (1.03 - f), i < 5 ? 10 : 6);
      trunk.push(p);
    }
    for (let i = 0; i < 6; i++) {
      let a = i * 1.047 + r() * 0.5;
      b.limb(V(0, 0.52, 0), V(cos(a) * R * 4, -0.16, sin(a) * R * 4), R * 0.76, 0.04);
    }
    climbSites[type] = [];
    for (let i = 0; i < 19; i++) {
      let k = (apple ? 2 : 2) + floor((i * 7) / 19),
        a = i * 2.4 + r() * 0.6,
        base = trunk[k].clone().lerp(trunk[k + 1], r() * 0.85),
        rad = (apple ? 2.45 : 3.95) * (0.64 + 0.44 * r()) * (1 - (0.53 * (k - 3)) / 6);
      let end = base.clone().add(V(cos(a) * rad, rad * (0.19 + r() * 0.9), sin(a) * rad)),
        mid = base
          .clone()
          .lerp(end, 0.48)
          .add(V(0.18, r() * 1.03 - 0.63, 0.11));
      let width = R * (0.45 - 0.024 * k);
      if (k === 3 || k === 4)
        climbSites[type].push({ seat: base.clone().lerp(mid, 0.72), trunk: base.clone() });
      b.limb(base, mid, width, width * 0.67);
      b.limb(mid, end, width * 0.67, 0.018, 5);
      for (let j = -1; j <= 1; j++) {
        let tip = end
          .clone()
          .add(V(sin(a) * j * rad * 0.45, (r() - 0.71) * rad * 0.59, -cos(a) * j * rad * 0.45));
        let origin = j === 0 ? mid : mid.clone().lerp(end, 0.22);
        if (j) b.limb(origin, tip, 0.038, 0.009, 4);
        let size = apple ? 1.17 : 1.96;
        for (let h = 0; h < 5; h++) {
          let p = origin.clone().lerp(tip, h === 0 ? 0.13 : 0.52 + r() * 0.49);
          l.spray(
            p,
            PI / 2 - a + j * 0.69 + (r() - 0.5) * 3,
            0.13 + r() * 1.52,
            size * (0.68 + r() * 0.61),
            (0.64 + 0.47 * r()) * (0.5 + (0.67 * k) / 8),
          );
        }
      }
    }
    let low = new Shape();
    for (let i = 0; i < 34; i++)
      low.spray(
        V(0, ht * (apple ? 0.31 : 0.39) + r() * ht * 0.58, 0),
        i * 2.39,
        r() * 1.23,
        (apple ? 3.4 : 5.7) * (0.72 + r() * 0.46),
        0.81,
        1.32,
      );
    if (type === 2) {
      b = new Shape();
      l = new Shape();
      low = new Shape();
      b.limb(V(0, -0.55, 0), V(0.14, ht + 2, 0.04), 0.29, 0.024, 9);
      climbSites[type] = [];
      for (let j = 0; j < 56; j++) {
        let k = j / 56,
          angle = j * 2.399,
          rad = (1 - k) * 2.95 + 0.49;
        let p = V(0.1, 3.7 + (ht - 2) * k, 0),
          dir = V(sin(angle), -0.22, cos(angle)),
          tip = p.clone().addScaledVector(dir, rad);
        b.limb(p, tip, 0.071 * (1 - k) + 0.022, 0.011, 5);
        if (j < 7) climbSites[type].push({ seat: p.clone().lerp(tip, 0.28), trunk: p });
        for (let q = 0; q < 6; q++)
          l.spray(
            p.clone().lerp(tip, q / 7),
            angle + (q % 2 ? 1 : -1) * 0.61,
            0.19 + r() * 0.38,
            rad * 0.5 + 0.43,
            0.72,
            0.68,
          );
        low.spray(p, angle, 0.27, rad * 1.25, 0.65, 1.28);
      }
    }
    let trunkGeo = b.geo(),
      wood = type === 1 || type === 4 ? mat.pale : mat.bark;
    let thin = new Shape();
    thin.limb(trunk[0], trunk[7], R, 0.062, 5);
    templates.push([
      [trunkGeo, wood, l.geo(), foliage[type % 3]],
      [thin.geo(), wood, low.geo(), foliage[type % 3]],
    ]);
  }
  let r = rng(927);
  for (let i = 0; i < 3; i++) {
    let b = new Shape();
    for (let j = 0; j < 33; j++)
      b.spray(
        V((r() - 0.5) * 0.36, -0.1, (r() - 0.5) * 0.36),
        j * 2.4,
        r() * 1.36 + 0.19,
        0.54 + r() * 0.8,
        0.52 + r() * 0.62,
      );
    clumps.push([b.geo(), foliage[i]]);
  }
  let fern = new Shape(),
    fallen = new Shape();
  for (let i = 0; i < 9; i++) {
    let a = i * 2.399,
      u = V(sin(a), 0, cos(a)),
      side = V(cos(a), 0, -sin(a)),
      size = 0.56 + 0.48 * r();
    let stem = V(0, -0.08, 0);
    for (let j = 1; j <= 13; j++) {
      let q = j / 13,
        tip = u.clone().multiplyScalar(q * size);
      tip.y = (1.7 * q - 1.31 * q * q) * size;
      let green = new T.Color(0x66812e).multiplyScalar(0.56 + q * 0.66);
      let start = fern.c.length;
      fern.limb(stem, tip, 0.009, 0.007, 3);
      for (let k = start; k < fern.c.length; k += 3) {
        fern.c[k] = 0.12;
        fern.c[k + 1] = 0.21;
        fern.c[k + 2] = 0.038;
      }
      if (j > 2)
        for (let dir of [-1, 1]) {
          let end = tip
            .clone()
            .addScaledVector(side, (1.12 - q) * dir * 0.19)
            .addScaledVector(u, 0.088);
          end.y += 0.031;
          let k = fern.pt(tip, [0, 1, 0], 0, q, green);
          fern.pt(end, [0, 1, 0], 1, q, green);
          fern.pt(stem, [0, 1, 0], 1, q, green);
          fern.ix.push(k, k + 1, k + 2);
        }
      stem = tip;
    }
  }
  fernGeo = fern.geo();
  for (let i = 0; i < 12; i++) {
    let a = r() * tau,
      x = r() * 1.52,
      z = r() * 1.52,
      c = new T.Color(choose([0x81522a, 0xa16b2c, 0x986531, 0x6e5626], r));
    for (let j = 0; j < 5; j++) {
      let t = (j * tau) / 5,
        k = fallen.pt([x, 0.026, z], [0, 1, 0], 0, 0, c);
      for (let q of [t, t + tau / 5])
        fallen.pt(
          [
            x + 0.068 * sin(q) * cos(a) - 0.038 * cos(q) * sin(a),
            0.027 + r() * 0.017,
            z + 0.068 * sin(q) * sin(a) + 0.038 * cos(q) * cos(a),
          ],
          [0, 1, 0],
          0,
          0,
          c,
        );
      fallen.ix.push(k, k + 1, k + 2);
    }
  }
  fallenGeo = fallen.geo();
  grassMat = sway(
    new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, emissive: 0x0c0b03 }),
    0.088,
    true,
  );
  for (let j = 0; j < 4; j++) {
    let b = new Shape();
    for (let i = 0; i < (j === 1 ? 16 : 29); i++) {
      let a = r() * tau,
        x = r() - 0.5,
        z = r() - 0.5,
        h = 0.38 + r() * 0.54,
        w = 0.007 + r() * 0.011,
        d = r() * 0.36,
        f = r();
      let color = new T.Color(
        j === 2 ? 0x707330 : j === 3 ? 0x9a852f : f > 0.82 ? 0xb09647 : f > 0.34 ? 0x939a48 : 0x535f2e,
      );
      for (let q = 0; q <= 2; q++) {
        let v = q * 0.5,
          xx = x + sin(a) * d * v * v,
          zz = z + cos(a) * d * v * v,
          ww = w * (1 - v * 0.93),
          c = color.clone().multiplyScalar(0.37 + v * 1.12);
        for (let s of [-1, 1]) {
          let k = b.pt(
            [xx + s * ww * cos(a), h * v - 0.117, zz - s * ww * sin(a)],
            [0.3 * cos(a), 0.91, 0.3 * sin(a)],
            s,
            v,
            c,
          );
          if (q && s === 1) b.ix.push(k - 3, k - 2, k, k - 3, k, k - 1);
        }
      }
      if (j === 1 && i % 2 === 0) {
        let c = new T.Color(i % 4 ? 0xe1c060 : 0xf6edd2),
          X = x + sin(a) * d,
          Z = z + cos(a) * d;
        for (let v = 0; v < 5; v++) {
          let t = v * 1.257,
            k = b.pt([X, h - 0.07, Z], [0, 1, 0], 0, 1, c);
          for (let u of [t - 0.59, t + 0.59])
            b.pt([X + 0.035 * sin(u), h - 0.054, Z + 0.035 * cos(u)], [0, 1, 0], 0, 1, c);
          b.ix.push(k, k + 1, k + 2);
        }
      }
      if (j === 2 && i % 5 === 0) {
        let begin = b.c.length;
        b.limb(V(x, -0.15, z), V(x + 0.048, 0.92, z), 0.008, 0.008, 4);
        for (let k = begin; k < b.c.length; k += 3) {
          b.c[k] = 0.157;
          b.c[k + 1] = 0.134;
          b.c[k + 2] = 0.029;
        }
        begin = b.c.length;
        b.limb(V(x + 0.048, 0.84, z), V(x + 0.063, 1.03, z), 0.017, 0.014, 5);
        for (let k = begin; k < b.c.length; k += 3) {
          b.c[k] = 0.119;
          b.c[k + 1] = 0.051;
          b.c[k + 2] = 0.016;
        }
      }
    }
    clumps.push([b.geo(), grassMat]);
  }
}
const dummy = new T.Object3D();
function instances(g, geo, m, list, shadow = false) {
  if (!list.length) return;
  let o = new T.InstancedMesh(geo, m, list.length);
  o.castShadow = shadow;
  o.receiveShadow = true;
  for (let i = 0; i < list.length; i++) {
    let [x, y, z, a, s, color, v = s, w = s] = list[i];
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, a, 0);
    dummy.scale.set(s, v, w);
    dummy.updateMatrix();
    o.setMatrixAt(i, dummy.matrix);
    if (color) o.setColorAt(i, color);
  }
  o.computeBoundingSphere();
  g.add(o);
  return o;
}
