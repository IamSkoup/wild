const saves = new Map(),
  saveKey = "wk2-slot-";
function openDB() {
  return new Promise((resolve) => {
    function ready() {
      for (let key of Object.keys(localStorage))
        if (key.startsWith(saveKey)) {
          try {
            let w = JSON.parse(localStorage.getItem(key));
            if (w) saves.set(w.slot, w);
          } catch {}
        }
      saved = [...saves.values()].sort((a, b) => b.date - a.date)[0];
      resolve();
    }
    try {
      let req = indexedDB.open("KapaniForest2", 1);
      req.onupgradeneeded = () => req.result.createObjectStore("worlds");
      req.onerror = ready;
      req.onsuccess = () => {
        db = req.result;
        db.onversionchange = () => {
          db.close();
          db = null;
        };
        let get = db.transaction("worlds").objectStore("worlds").getAll();
        get.onsuccess = () => {
          for (let w of get.result) saves.set(w.slot, w);
          ready();
        };
        get.onerror = ready;
      };
    } catch {
      ready();
    }
  });
}
function persist(w) {
  if (!w) return;
  w.date = Date.now();
  if (!w.thumb || !w.thumbAt || w.elapsed - w.thumbAt > 55) {
    w.thumb = picture(250, 0.58);
    w.thumbAt = w.elapsed;
  }
  let copy = structuredClone(w);
  saves.set(w.slot, copy);
  saved = copy;
  function fallback() {
    try {
      localStorage.setItem(saveKey + copy.slot, JSON.stringify(copy));
    } catch {
      toast("Недостаточно места. Экспортируйте мир в файл.");
      $("#save").classList.remove("lit");
    }
  }
  if (!db) return fallback();
  let tx = db.transaction("worlds", "readwrite");
  tx.objectStore("worlds").put(copy, copy.slot);
  tx.oncomplete = () => localStorage.removeItem(saveKey + copy.slot);
  tx.onabort = fallback;
}
function downloadSave(w, name) {
  let a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(w)], { type: "application/json" }));
  a.download = name + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
function oldBackup() {
  let out = {};
  for (let key of ["wk-options", "wk-records", "wk-backup", "wk-creative-backup", "wk-recent"])
    if (localStorage.getItem(key)) out[key] = localStorage.getItem(key);
  function done() {
    if (Object.keys(out).length) downloadSave(out, "Капани-V1");
    else toast("В этом профиле и по этому адресу нет сохранений V1");
  }
  let r = indexedDB.open("KapaniForest1");
  r.onupgradeneeded = () => r.transaction.abort();
  r.onerror = done;
  r.onsuccess = () => {
    let db = r.result;
    if (!db.objectStoreNames.contains("forest")) {
      db.close();
      return done();
    }
    let tx = db.transaction("forest");
    for (let k of ["run", "creative"]) {
      let req = tx.objectStore("forest").get(k);
      req.onsuccess = () => {
        if (req.result) out[k] = req.result;
      };
    }
    tx.oncomplete = () => {
      db.close();
      done();
    };
  };
}
function newSlot() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}
function savePanel() {
  let list = [...saves.values()].sort((a, b) => b.date - a.date);
  panel(
    "archive",
    playing ? "Сохранения" : "Загрузить игру",
    '<div class="scroll">' +
      (playing && !task && !trial && !sleeping
        ? '<div class="actions"><input id="saveName" maxlength="38" placeholder="Название копии">' +
          btn("Сохранить в новый слот", "copySave()", true) +
          btn("Сохранить", "save();savePanel()") +
          "</div>"
        : "") +
      (list
        .map(
          (w, i) =>
            '<article class="saved"><img width="150" src="' +
            w.thumb +
            '"><div><h3>' +
            safeText(w.title) +
            "</h3><p>" +
            seasons[w.season] +
            " · " +
            closestPlace(w.player)[0] +
            " · " +
            formatTime(w.elapsed) +
            "</p><small>" +
            new Date(w.date).toLocaleString("ru") +
            "</small></div>" +
            btn("Играть", "openSlot(" + i + ")", true) +
            btn("Экспорт", "exportSlot(" + i + ")") +
            "</article>",
        )
        .join("") || "<p>Сохранённых походов ещё нет.</p>") +
      '</div><div class="actions">' +
      btn("Импорт V2", "document.getElementById(&quot;importFile&quot;).click()") +
      '<input id="importFile" hidden type="file" accept=".json">' +
      btn("Резервная копия V1", "oldBackup()") +
      "</div>",
  );
  savePanel.list = list;
  $("#importFile").onchange = (e) => importSave(e.target.files[0]);
}
function openSlot(i) {
  if (playing && (task || trial)) return toast("Завершите текущее действие");
  if (playing) save();
  saved = savePanel.list[i];
  loadingView(continueGame);
}
function exportSlot(i) {
  let w = savePanel.list[i];
  downloadSave(w, "Капани-" + w.slot);
}
function copySave() {
  let name = $("#saveName").value.trim() || world.title + " · копия";
  world.slot = newSlot();
  world.title = name;
  world.thumb = null;
  save();
  savePanel();
}
function validSave(w) {
  const jpeg = (s) => /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(s);
  const item = (a) =>
    !a || (Object.hasOwn(items, a.t) && Number.isSafeInteger(a.n) && a.n > 0 && Number.isFinite(a.q));
  let p = w.player;
  return (
    w.version === 2 &&
    (w.niva ? validNiva(w, item) : !w.ruts && !w.rutQueue) &&
    [0, 1, 2, 3].includes(w.level) &&
    [0, 1, 2, 3].includes(w.season) &&
    Number.isInteger(w.story) &&
    w.story >= 0 &&
    w.story <= 5 &&
    [p.x, p.y, p.z, p.pitch, p.yaw, w.minutes, w.elapsed, w.day, w.population, w.frequency].every(
      Number.isFinite,
    ) &&
    inside(p.x, p.z) &&
    w.day >= 15 &&
    w.day <= 180 &&
    Number.isInteger(w.weather) &&
    weatherList[w.weather] &&
    w.photos.every((a) => jpeg(a.img)) &&
    jpeg(w.thumb) &&
    w.folk.length > 0 &&
    w.folk.length <= 10 &&
    w.folk.every(
      (n, i) =>
        n.i === i &&
        Array.isArray(n.path) &&
        Array.isArray(n.history) &&
        cast[n.i] &&
        cast[n.i][2] === n.model &&
        /^[А-Яа-яЁё ]+$/.test(n.name) &&
        cast[n.i][1] === n.role,
    ) &&
    w.animals.every((a) => Object.hasOwn(wildRig, a.t)) &&
    w.route.every((a) => Number.isFinite(a.x) && Number.isFinite(a.z)) &&
    [...p.inv, p.load, ...w.drops].every(item) &&
    [...w.furniture, ...w.builds].every((b) => Object.hasOwn(plans, b.t) && b.store.every(item)) &&
    validField(w) &&
    w.flags &&
    w.book &&
    w.quests &&
    Array.isArray(w.notes) &&
    Array.isArray(w.events) &&
    Array.isArray(w.tracks) &&
    p.belt.length === 8 &&
    p.gear &&
    w.stats.hunt &&
    w.gone &&
    w.visited &&
    Object.keys(w.book.plants).every((k) => Object.hasOwn(items, k)) &&
    Object.keys(w.book.animals).every((k) => Object.hasOwn(species, k)) &&
    Object.keys(w.book.places).every((k) => Object.hasOwn(places, k)) &&
    Object.keys(w.book.secrets).every((k) => Object.hasOwn(secrets, k)) &&
    [p.hp, p.food, p.water, p.st, p.tired, p.temp, p.wet].every(Number.isFinite)
  );
}
async function importSave(file) {
  if (!file) return;
  try {
    let w = JSON.parse(await file.text(), (k, v) => {
      if (
        ["__proto__", "prototype", "constructor"].includes(k) ||
        (typeof v === "string" && /[<>]/.test(v) && k !== "text" && k !== "label" && k !== "title")
      )
        throw Error();
      return v;
    });
    if (!validSave(w)) throw Error();
    w.slot = newSlot();
    w.thumbAt = w.elapsed;
    persist(w);
    savePanel();
    toast("Импортировано в отдельный слот");
  } catch {
    toast("Не удалось прочесть сохранение V2");
  }
}
