// Map coordinates correspond to the 1878 x 911 reference. +Z points south.
const S = 1.5,
  PI = Math.PI,
  tau = 2 * PI,
  { sin, cos, sqrt, hypot, abs, floor, min, max, exp } = Math;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x)),
  mix = (a, b, t) => a + (b - a) * t;
function smooth(a, b, x) {
  let u = clamp((x - a) / (b - a));
  return u * u * (3 - 2 * u);
}
function rng(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
const dist = (a, b) => hypot(a.x - b.x, a.z - b.z),
  choose = (a, r = Math.random) => a[floor(r() * a.length)];
const line = (s) => s.split(" ").map((q) => q.split(",").map(Number));
const border = line(
  "199,692 203,677 229,665 239,649 256,608 270,529 303,458 320,440 363,448 381,416 398,398 420,391 433,328 440,315 464,309 479,231 497,222 607,230 729,258 751,258 760,245 771,195 789,151 813,137 864,117 923,112 944,116 963,154 980,163 1040,167 1105,185 1154,204 1175,197 1179,167 1193,144 1216,142 1255,160 1301,192 1315,228 1315,322 1322,356 1355,417 1397,467 1439,541 1460,601 1473,697 1467,739 1456,762 1428,769 1383,794 1348,801 1298,822 1249,820 1190,809 1160,821 1105,822 1088,835 1048,844 960,847 912,854 857,849 829,856 804,876 795,893 776,899 660,876 530,869 339,833 271,790 211,758 199,742",
);
const paths = [
  "207,686 267,682 287,700 320,702 346,711 370,723 405,721 430,712 457,715 501,733 539,746 590,746 633,737 665,733",
  "274,690 280,681 312,662 361,665 397,659 454,657 483,661 500,695 526,704 554,710 590,707 639,714 654,709 670,684 682,655 696,651 703,623 714,554 726,505 732,473 744,410 755,342 762,285 768,232 788,235 789,225 801,218 833,223 846,221 861,212 865,205 885,202 926,202 943,200 948,194 943,180 948,176 956,188 990,186 1016,189 1040,190 1071,201 1108,203 1132,213 1159,218 1165,229 1167,250 1182,288 1175,310 1185,329 1176,342 1206,355 1228,381 1240,390 1260,415 1265,451 1286,492 1293,517 1278,549 1298,579 1305,615 1305,655 1315,681 1315,710 1325,709 1340,714 1352,734",
  "1340,714 1362,701 1389,688 1384,664",
  "1016,189 1015,182 1022,167",
  "860,211 864,232 877,235 913,231 939,234 976,247 1011,243 1025,273 1041,292 1060,303 1100,325 1107,335 1154,352 1176,342",
  "939,234 936,275 927,321 921,360 912,415 901,463 891,526 891,543 883,564 882,597 872,604 877,627 870,682 863,697 833,700 807,698 795,706",
  "727,490 745,502 812,516 891,526 925,530 997,524 1006,531 1078,531 1084,539 1107,548 1101,573 1107,602 1114,643 1110,692",
  "819,569 855,576 882,577",
  "864,697 884,694 892,706 890,721 924,725 970,741 982,737 991,713 1008,711 1018,720 1027,714 1035,688 1064,677 1096,679 1110,692 1134,703 1152,723 1162,734 1170,719 1192,714 1219,714 1221,678 1235,665 1253,666 1268,685 1284,689 1305,718 1315,716 1315,710",
  "654,709 658,735 674,750 683,770 695,778 701,798 734,829",
].map(line);
const gullies = [
  line("275,699 375,707 450,705 546,731 640,728 714,707 742,754"),
  line("896,211 948,220 1002,222 1065,254 1107,295 1160,318 1204,306 1231,233"),
  line("1252,352 1279,406 1321,475 1322,549 1340,601 1332,660 1357,718"),
];
function inside(x, z, poly = border) {
  let yes = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    let a = poly[i],
      b = poly[j];
    if (a[1] > z != b[1] > z && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) yes = !yes;
  }
  return yes;
}
const W = 2560,
  H = 1580;
function field(lines, limit) {
  let f = new Float32Array(W * H).fill(limit);
  for (let l of lines)
    for (let i = 1; i < l.length; i++) {
      let [x, z] = l[i - 1].map((a) => a * S),
        [u, v] = l[i].map((a) => a * S),
        a = u - x,
        b = v - z,
        ii = 1 / (a * a + b * b);
      for (let j = floor(min(z, v) - limit); j < max(z, v) + limit; j++)
        for (let k = floor(min(x, u) - limit); k < max(x, u) + limit; k++) {
          let t = clamp(((k - x) * a + (j - z) * b) * ii),
            dx = k - x - a * t,
            dz = j - z - b * t,
            id = j * W + k;
          f[id] = min(f[id], sqrt(dx * dx + dz * dz));
        }
    }
  return f;
}
const roadGrid = field(paths, 14),
  ditchGrid = field(gullies, 56);
function sample(f, x, z) {
  let a = floor(x),
    b = floor(z),
    i = b * W + a;
  if (a < 0 || b < 0 || a >= W - 1 || b >= H - 1) return f[0];
  return mix(mix(f[i], f[i + 1], x - a), mix(f[i + W], f[i + W + 1], x - a), z - b);
}
const road = (x, z) => sample(roadGrid, x, z),
  ditch = (x, z) => sample(ditchGrid, x, z);
const house = { x: 1107 * S, z: 515 * S },
  bench = { x: 785 * S, z: 711 * S },
  start = { x: 1013 * S, z: 188.6 * S, yaw: 1.67, pitch: -0.043 };
const ponds = [
  { x: 950 * S, z: 145 * S, a: 10, b: 39, rot: 0.35, y: 13 },
  { x: 1229 * S, z: 240 * S, a: 18, b: 33, rot: -0.21, y: 6 },
];
function pondR(p, x, z) {
  let dx = x - p.x,
    dz = z - p.z,
    u = dx * cos(p.rot) - dz * sin(p.rot),
    v = dx * sin(p.rot) + dz * cos(p.rot);
  return hypot(u / p.a, v / p.b) * (1 + 0.055 * sin(0.43 * v + u * 0.16) + 0.045 * cos(0.6 * u - v * 0.2));
}
function waterAt(x, z) {
  for (let p of ponds) if (abs(x - p.x) < 45 && abs(z - p.z) < 62 && pondR(p, x, z) < 1.06) return p;
}
const orchard = line(
  "248,684 335,414 435,308 482,215 748,250 765,228 946,246 895,536 808,564 744,554 651,710 391,648",
);
const thicket = line(
  "736,238 795,124 960,105 979,168 1149,192 1180,158 1254,156 1238,324 1177,362 1124,338 1031,303 1004,239 953,254",
);
function region(x, z) {
  let u = x / S,
    v = z / S;
  if (abs(x - ponds[0].x) < 36 && abs(z - ponds[0].z) < 45 && pondR(ponds[0], x, z) < 1) return 7;
  if (abs(x - ponds[1].x) < 36 && abs(z - ponds[1].z) < 45 && pondR(ponds[1], x, z) < 1) return 8;
  if (abs(x - house.x) < 20 && abs(z - house.z) < 16) return 5;
  if (u > 876 && u < 1115 && v > 526 && v < 712) return 6;
  if (v < 380 && u > 718) {
    if (ditch(x, z) < 19 && u < 1000) return 9;
    if (inside(u, v, thicket)) return 3;
  }
  if (u < 958 && v < 725 && inside(u, v, orchard)) return 4;
  if (v > 535 && u > 672 && u < 882 && v < 780) return 1;
  if (u < 691 && v > 628 && v < 775) return 2;
  if (v > 745 + 18 * sin(u * 0.026) || (u > 1250 && u < 1384) || u < 330 || v < 162) return 3;
  if ((v > 394 && u > 883 && u < 1298) || abs(u - 999) < 5) return 6;
  return 2;
}
function elevation(x, z) {
  let u = x / S,
    v = z / S;
  let y =
    11 +
    4 * sin(0.016 * x + 0.008 * z) +
    3.3 * cos(0.019 * z) +
    3.8 * sin(0.006 * x - 0.013 * z) +
    0.66 * sin(0.051 * x + 0.037 * z) +
    0.32 * cos(0.088 * z - 0.035 * x);
  let g = ditch(x, z),
    d = road(x, z);
  y -= (v > 620 ? 5 : 10) * (1 - smooth(1, 43, g));
  y +=
    exp(-(((u - 785) / 74) ** 2)) *
    smooth(570, 696, v) *
    (14 - 19 * smooth(715 + 3 * sin(0.27 * u), 732 + 3 * sin(0.27 * u), v));
  y += 0.13 * sin(x * 0.315 + sin(z * 0.52)) * 0.9 * cos(z * 0.47) * smooth(1, 5, d);
  y -= 0.09 * (1 - smooth(0.8, 2.7, d));
  for (let p of ponds)
    if (abs(x - p.x) < 90 && abs(z - p.z) < 118) {
      let r = pondR(p, x, z),
        d = hypot((x - p.x) * 0.87, (z - p.z) * 0.65);
      let edge = p.y + min(1.86, (r - 1) * (r > 1 ? 4 : 5));
      y = mix(edge, y, smooth(32, 66, d));
    }
  return mix(11, y, smooth(9, 26, max(abs(x - house.x), abs(z - house.z))));
}
function slope(x, z) {
  return 0.5 * hypot(elevation(x + 1, z) - elevation(x - 1, z), elevation(x, z + 1) - elevation(x, z - 1));
}
const landmarks = [
  [785, 710],
  [372, 720],
  [1110, 249],
  [594, 353],
  [1107, 515],
  [984, 600],
  [950, 145],
  [1229, 240],
  [944, 216],
];
function paperMap() {
  let c = document.createElement("canvas");
  c.width = 1420;
  c.height = 860;
  let pen = c.getContext("2d");
  pen.fillStyle = "#d3bc8f";
  pen.fillRect(0, 0, c.width, c.height);
  pen.translate(-120, -60);
  function stroke(l, col, width, fill = false) {
    pen.beginPath();
    for (let [x, z] of l) pen.lineTo(x, z);
    pen.strokeStyle = col;
    pen.lineWidth = width;
    pen.stroke();
    if (fill) {
      pen.fillStyle = col;
      pen.fill();
    }
  }
  stroke(orchard, "#78885c", 1, true);
  stroke(thicket, "#536e4b", 1, true);
  let r = rng(88);
  for (let i = 0; i < 15000; i++) {
    let x = 195 + r() * 1290,
      z = 113 + r() * 776;
    if (inside(x, z) && [3, 4, 6].includes(region(x * S, z * S))) {
      pen.fillStyle = "#153d263f";
      pen.fillRect(x, z, 4, 6);
    }
  }
  for (let l of gullies) stroke(l, "#73573359", 18);
  for (let l of paths) stroke(l, "#513f2c", 3);
  stroke([...border, border[0]], "#923a22", 3);
  for (let p of ponds) {
    pen.beginPath();
    pen.ellipse(p.x / S, p.z / S, p.a / S, p.b / S, -p.rot, 0, tau);
    pen.fillStyle = "#426a75";
    pen.fill();
  }
  pen.fillStyle = "#452e1f";
  pen.font = "bold 32px Georgia";
  pen.fillText("КАПАНИ   /   С ↑", 260, 180);
  pen.fillRect(1102, 511, 15, 12);
  pen.font = "italic 21px Georgia";
  pen.fillText("р. Пажень", 956, 792);
  pen.fillText("старые сады", 517, 439);
  pen.fillText("скалы", 759, 700);
  return c;
}
