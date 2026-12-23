// Map coordinates correspond to the 1878 x 911 reference. +Z points south.
const S = 1,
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
// The bus road, the abandoned west road and the paths between them share nodes with the walking graph.
const paths = [
  "952,184 978,188 1013,189 1056,204 1102,207 1150,219 1186,235 1194,302 1180,348 1218,423 1262,466 1308,544 1320,657 1340,714",
  "215,692 280,684 372,720 452,701 540,739 650,711 721,675 785,710 858,698 946,718 1036,674 1110,692 1220,714 1340,714",
  "1056,204 1071,225 1100,244 1090,268 1090,294 1090,320 1061,348 1030,395 1050,440 1083,474 1085,515 1100,515",
  "1100,244 1150,219 1196,191 1245,180 1280,221 1274,302 1180,348 1090,320",
  "1013,189 975,214 939,229 870,225 814,219 797,190 810,156 855,136 916,143 939,165 952,184",
  "870,225 827,248 769,265 724,339 733,404 710,478 687,541 658,619 650,711",
  "939,229 946,260 926,311 900,394 891,526 876,599 858,698",
  "710,478 780,495 835,520 891,526 978,503 1027,520 1085,515 1110,547 1190,551 1308,544",
  "1030,395 954,418 900,394 820,390 733,404 648,388 578,372 526,403 458,463 398,540 372,620 372,720",
  "785,710 762,693 790,663 761,645 803,599 835,520",
  "1110,547 1082,594 1110,692 1131,762 1050,801 930,790 858,698",
  "769,265 679,285 580,291 504,338 458,463 354,491 315,598 280,684",
  "526,403 551,472 538,554 584,609 658,619",
  "538,554 464,610 372,620 320,749 416,797 540,739",
  "797,190 770,211 769,265",
  "1180,348 1145,391 1155,446 1083,474",
  "1262,466 1190,551 1234,612 1220,714",
  "891,526 943,627 1036,674",
  "658,619 761,645 876,599 943,627 1082,594",
  "580,291 578,372 604,454 710,478",
  "650,711 694,778 748,812 805,791 858,698",
  "1308,544 1358,581 1409,653 1340,714",
  "1102,207 1100,244",
  "926,311 976,324 1030,395",
  "1036,674 995,751 930,790",
  "1056,204 1032,231 1010,282 976,324",
].map(line);
const gullies = [
  line("288,701 381,690 471,687 546,711 618,709 676,732 742,754"),
  line("901,246 952,267 996,257 1034,282 1060,294 1120,294 1157,310 1200,303 1235,265"),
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
const W = 1600,
  H = 1000;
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
  highwayGrid = field(paths.slice(0, 2), 14),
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
  bench = { x: 785 * S, z: 705 * S },
  start = { x: 1013 * S, z: 188.6 * S, yaw: 1.9, pitch: -0.043 };
const ponds = [
  { x: 870, z: 181, a: 54, b: 36, rot: 0.05, y: 11 },
  { x: 1238, z: 244, a: 29, b: 42, rot: -0.17, y: 6 },
];
function pondR(p, x, z) {
  let dx = x - p.x,
    dz = z - p.z,
    u = dx * cos(p.rot) - dz * sin(p.rot),
    v = dx * sin(p.rot) + dz * cos(p.rot);
  return hypot(u / p.a, v / p.b) * (1 + 0.055 * sin(0.43 * v + u * 0.16) + 0.045 * cos(0.6 * u - v * 0.2));
}
function waterAt(x, z) {
  for (let p of ponds) if (abs(x - p.x) < 70 && abs(z - p.z) < 62 && pondR(p, x, z) < 1.06) return p;
}
const orchard = line("513,309 630,302 658,362 606,422 524,402 495,355");
const thicket = line(
  "701,326 800,267 971,314 1063,350 1157,322 1276,371 1253,542 1090,601 974,547 859,480 738,512",
);
const places = [
  ["Скалы", 785, 710, "На южной кромке ветер гнёт траву к реке. На спуске удерживайте равновесие."],
  ["Равнины", 372, 720, "Когда трава по пояс, над ней видно только уши косуль."],
  ["Берёзовая роща", 1050, 440, "На белых стволах синяя краска. Так Виктор метит дорогу домой."],
  [
    "Старые сады",
    578,
    372,
    "От четвёртой бригады остался один квартал яблонь. На ящиках ещё читаются фамилии.",
  ],
  [
    "Лесной кордон",
    1107,
    515,
    "Под западным окном сушат травы. В ящике у стены всегда есть запас для путников.",
  ],
  ["Лесной склон", 900, 394, "Северная тропа спускается к броду. На крутом подъёме лучше сбавить шаг."],
  ["Озеро", 870, 225, "У южного берега есть причал. Лучше всего клюёт без ветра."],
  ["Болото", 1194, 245, "Старые мостки держатся на дубовых сваях. За ними начинается топь."],
  [
    "Овраг Дружбы",
    1090,
    294,
    "Бригады из двух сёл начинали мост с разных берегов. Сошлись ровно посередине.",
  ],
  [
    "Сосновая гора",
    733,
    404,
    "За последним поворотом видны опоры вышки. Отсюда когда-то следили за лесом.",
  ],
  [
    "Заброшенная деревня",
    1190,
    551,
    "Последний дом опустел в мае. Хозяйка всё ещё приезжает за смородиной.",
  ],
  ["Остановка", 1013, 189, "Последний рейс уходит на восток. Дальше только пешком."],
];
const secrets = [
  ["Каменные ворота", 802, 688, "Внизу на камне процарапано «Лида и Саша, 1971»."],
  ["Стоянка изыскателей", 949, 407, "В жестяной банке сухая записка. «Просеку отвели в обход гнезда»."],
  ["Северный схрон", 929, 150, "Вместо компаса здесь лежала записка. «Отнесу на вышку до вторника»."],
  [
    "Фотолаборатория",
    1168,
    570,
    "Плёнка на бельевой верёвке. На всех кадрах одна и та же улица в разные годы.",
  ],
  [
    "Медовая поляна",
    606,
    440,
    "Строчка из журнала пасечника. «Первый раз вылетели шестого апреля». Страница I.",
  ],
  ["Кладка у брода", 1010, 275, "Посередине камни стёрты сапогами. Под верхним сухая страница II."],
  ["Тихий затон", 1269, 280, "Здесь вязали лодки. Одна до сих пор на мели."],
  ["Старая сушилка", 555, 348, "На каждом крючке своё имя. Под навесом уцелела тетрадь садовода."],
  [
    "Балкон над Паженью",
    930,
    763,
    "Внизу лениво плывут облака, отражённые в воде. В расщелине страница III.",
  ],
  ["Дальний привал", 400, 647, "Двое шли на запад и оставили следующему путнику сухие спички."],
  ["Зелёный колодец", 1132, 406, "Под жестяной крышкой чайная кружка и половинка старой карты."],
  ["Синичий дом", 764, 302, "К скворечнику приколот ремешок от фотоаппарата. Сам аппарат в ящике."],
];
const xy = ([, x, z]) => ({ x, z }),
  tower = xy(places[9]),
  pier = { x: 870, z: 211 };
const closestPlace = (p = player) => places.reduce((a, b) => (dist(p, xy(a)) < dist(p, xy(b)) ? a : b));
function region(x, z) {
  if (z < 240 && x > 790 && x < 950 && pondR(ponds[0], x, z) < 1.14) return 7;
  if (z < 306 && x > 1188 && pondR(ponds[1], x, z) < 1.16) return 8;
  if (abs(x - house.x) < 20 && abs(z - house.z) < 16) return 5;
  if (ditch(x, z) < 16) return 9;
  if (z > 637 && z < 775 && x > 696 && x < 874) return 1;
  if (x < 665 && z < 430 && inside(x, z, orchard)) return 4;
  if ((x - 1050) ** 2 + (z - 440) ** 2 < 86 ** 2) return 6;
  if ((x - 733) ** 2 + (z - 404) ** 2 < 124 ** 2) return 10;
  if (z < 227 && x > 954 && x < 1140) return 2;
  if ((x < 640 && z > 590 && z < 769) || (x > 893 && x < 1110 && z > 590 && z < 710)) return 2;
  if (
    inside(x, z, thicket) ||
    z < 265 ||
    z > 750 ||
    x > 1150 ||
    x < 408 ||
    sin(x * 0.028 + z * 0.019) + cos(z * 0.045) > 0.31
  )
    return 3;
  return 2;
}
// Clearance is measured against both the paved road and the smaller tracks.
function roadMargin(x, z) {
  return min(road(x, z) - 2.05, sample(highwayGrid, x, z) - 3.15);
}
const trader = { x: 1000, z: 180 },
  mine = { x: 802, z: 675 };
const depots = [
  { x: 1160, z: 580, title: "Склад" },
  { x: 1174, z: 564, title: "Старый гараж" },
  { x: 577, z: 372, title: "Сарай" },
];
function clearSite(x, z) {
  if (
    (abs(x - 1000) < 6 && abs(z - 180) < 5) ||
    (abs(x - 802) < 7 && abs(z - 675) < 15) ||
    (abs(x - 1160) < 6 && abs(z - 580) < 5)
  )
    return true;
  return (
    (abs(x - 1190) < 32 && abs(z - 551) < 23) ||
    (abs(x - tower.x) < 5 && abs(z - tower.z) < 6) ||
    (abs(x - 870) < 9 && z < 235 && z > 206) ||
    (abs(x - 578) < 11 && abs(z - 372) < 9) ||
    (abs(x - 1090) < 4 && abs(z - 294) < 24) ||
    secrets.some(([, a, b]) => abs(x - a) < 4 && abs(z - b) < 4)
  );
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
  y +=
    43 * exp(-(((x - 733) / 88) ** 2 + ((z - 404) / 105) ** 2)) +
    14 * exp(-(((x - 890) / 78) ** 2 + ((z - 360) / 85) ** 2));
  if (z < 355 && x > 840) {
    y = mix(13 + (x - 1090) * 0.006, y, smooth(19, 51, g));
    y -= (11 + 1.05 * (1 - smooth(0, 2, g))) * (1 - smooth(1, 18, g));
  } else y -= 5 * (1 - smooth(1, 31, g));
  y = mix(12.9, y, smooth(6, 53, abs(z - 189) * 0.57 + (x < 952 ? 952 - x : 0) + max(0, x - 1020) * 0.64));
  y = mix(12, y, smooth(28, 52, max(abs(x - 1190), abs(z - 551) * 1.25)));
  y = mix(12, y, smooth(10, 25, max(abs(x - 578), abs(z - 372))));
  y +=
    exp(-(((u - 785) / 74) ** 2)) *
    smooth(570, 696, v) *
    (14 - 19 * smooth(715 + 3 * sin(0.27 * u), 732 + 3 * sin(0.27 * u), v));
  y += 0.13 * sin(x * 0.315 + sin(z * 0.52)) * 0.9 * cos(z * 0.47) * smooth(1, 5, d);
  // Shallow washboard, twin channels and a smoother approach to the bridge.
  if (d < 2.7 && (z > 490 || sample(highwayGrid, x, z) > 2.6)) {
    let shoulders = 1 - smooth(1.1, 2.7, d);
    y +=
      shoulders * (0.038 * sin(0.89 * x + 0.59 * z) * cos(1.14 * z) - 0.043 * exp(-((d - 0.73) ** 2) * 6));
  }
  y -= 0.09 * (1 - smooth(0.8, 2.7, d));
  for (let p of ponds)
    if (abs(x - p.x) < 90 && abs(z - p.z) < 118) {
      let r = pondR(p, x, z),
        d = hypot((x - p.x) * 0.87, (z - p.z) * 0.65);
      let edge = p.y + min(1.86, (r - 1) * (r > 1 ? 4 : 5));
      y = mix(edge, y, smooth(1.08, 1.64, r));
    }
  if (abs(x - 1090) < 4 && abs(z - 294) < 24)
    y = mix(
      y,
      13.1,
      (1 - smooth(1.64, 3.9, abs(x - 1090))) *
        smooth(16, 17.5, abs(z - 294)) *
        (1 - smooth(18, 24, abs(z - 294))),
    );
  if (abs(x - 802) < 6 && abs(z - 675) < 15)
    y -= 5.6 * (1 - smooth(2.7, 5.9, abs(x - 802))) * smooth(660, 665, z) * (1 - smooth(678, 688, z));
  if (abs(x - 1160) < 8 && abs(z - 580) < 7) y = mix(10, y, smooth(4, 7, max(abs(x - 1160), abs(z - 580))));
  return mix(11, y, smooth(12, 31, max(abs(x - house.x), abs(z - house.z))));
}
function slope(x, z) {
  return 0.5 * hypot(elevation(x + 1, z) - elevation(x - 1, z), elevation(x, z + 1) - elevation(x, z - 1));
}
function paperMap() {
  let c = document.createElement("canvas");
  c.width = 1420;
  c.height = 860;
  let pen = c.getContext("2d");
  pen.fillStyle = "#d3bc8f";
  pen.fillRect(0, 0, c.width, c.height);
  pen.translate(-120, -60);
  pen.strokeStyle = "#765b3226";
  pen.lineWidth = 1;
  for (let x = 200; x < 1540; x += 100) {
    pen.beginPath();
    pen.moveTo(x, 60);
    pen.lineTo(x, 920);
    pen.stroke();
  }
  for (let z = 100; z < 920; z += 100) {
    pen.beginPath();
    pen.moveTo(120, z);
    pen.lineTo(1540, z);
    pen.stroke();
  }
  pen.strokeStyle = "#675436";
  pen.lineWidth = 2;
  pen.strokeRect(135, 75, 1390, 830);
  pen.fillStyle = "#503d2d";
  pen.font = "18px Plex";
  pen.fillText("0       100 м", 260, 231);
  pen.fillRect(260, 202, 100, 5);
  pen.fillRect(260, 197, 2, 14);
  pen.fillRect(358, 197, 2, 14);
  pen.fillText("◆ лавка     ● места", 1153, 882);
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
    if (inside(x, z) && [3, 4, 6, 10].includes(region(x * S, z * S))) {
      pen.fillStyle = "#153d263f";
      pen.fillRect(x, z, 4, 6);
    }
  }
  for (let l of gullies) stroke(l, "#73573359", 18);
  for (let [i, l] of paths.entries()) stroke(l, "#614f32", i < 2 ? 5 : 2);
  stroke(gullies[1], "#527678", 3);
  for (let [x, z] of [
    [733, 404],
    [785, 710],
    [900, 394],
  ])
    for (let j = 1; j < 7; j++) {
      pen.beginPath();
      pen.ellipse(x, z, j * 13, j * 9, 0.42, 0, tau);
      pen.strokeStyle = "#945e343b";
      pen.lineWidth = 1.5;
      pen.stroke();
    }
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

  return c;
}
