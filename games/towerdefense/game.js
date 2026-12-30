import { E, createKit, poly } from "../tinydungeon/art/kit.mjs";
import { PAINTERS, cellOf } from "../tinydungeon/art/sprites.mjs";
import { paintTerrain, boardSize } from "./art/terrain.mjs";
import { Sound } from "./audio.mjs";
import { DIFFICULTY, ENEMIES, SPELLS, TOWERS, TOWER_ORDER, statsOf } from "./data.mjs";
import * as Battle from "./engine.mjs";
import { COLS, REALMS, ROWS, buildRealm } from "./realms.mjs";
import * as Records from "./records.mjs";
import { createRenderer, towerPicture } from "./renderer.mjs";

const $ = (id) => document.getElementById(id),
  field = $("field"),
  overlay = $("overlay"),
  panel = $("panel");
const renderer = createRenderer(field);
let s = null, // The battle in progress.
  paused = false,
  speed = 1,
  level = Records.difficulty(),
  touch = Boolean(window.matchMedia?.("(pointer: coarse)").matches),
  last = 0,
  debt = 0;
const pick = { type: null, cell: null, tower: null, spell: null, spot: null, blocked: "" };

// ── Little pictures ───────────────────────────────────────────────────────
const faces = new Map();
function face(type, px = 132) {
  const { art } = ENEMIES[type];
  if (!faces.has(art)) {
    const cell = cellOf(art), canvas = document.createElement("canvas"), g = canvas.getContext("2d"), scale = px / (cell.height * 0.94);
    canvas.width = canvas.height = px;
    g.setTransform(scale, 0, 0, scale, px / 2, px - 22 * scale);
    PAINTERS[art](createKit(g, 0.1));
    faces.set(art, canvas);
  }
  const copy = document.createElement("canvas");
  copy.width = copy.height = px;
  copy.getContext("2d").drawImage(faces.get(art), 0, 0);
  copy.setAttribute("aria-hidden", "true");
  return copy;
}
function spellPicture(spell) {
  const canvas = document.createElement("canvas"), g = canvas.getContext("2d");
  canvas.width = canvas.height = 132;
  g.setTransform(1.32, 0, 0, 1.32, 66, 66);
  const k = createKit(g, 0.1);
  if (spell === "meteor")
    k.at(0, 0, 0.7, 1, () => k.flame(0, 28, 48, "#ff6a1f", "#ffe98a").part(E(0, 16, 19), "#7a4038").line("M-9 10L0 17L-4 28M0 17L12 11", "#ffb14a", 3));
  else {
    k.glow(0, 0, 46, "#7fdcff", 0.7);
    for (let i = 0; i < 6; i++) k.at(0, 0, (i / 6) * Math.PI * 2, 1, () => k.line("M0 0L0 -34M0 -18L-9 -27M0 -18L9 -27", "#2f6f9a", 10));
    for (let i = 0; i < 6; i++) k.at(0, 0, (i / 6) * Math.PI * 2, 1, () => k.line("M0 0L0 -34M0 -18L-9 -27M0 -18L9 -27", "#eafaff", 5));
    k.part(poly(0, -9, 8, -4, 8, 4, 0, 9, -8, 4, -8, -4), "#8fdcff");
  }
  // Let the glow fade out before the edge of the picture.
  const fade = g.createRadialGradient(0, 0, 34, 0, 0, 50);
  fade.addColorStop(0, "#000");
  fade.addColorStop(1, "#0000");
  g.globalCompositeOperation = "destination-in";
  g.fillStyle = fade;
  g.fillRect(-50, -50, 100, 100);
  return canvas;
}
/** Swap <i data-face="goblin"> placeholders for painted portraits. */
function hang(root) {
  for (const el of root.querySelectorAll("[data-face]")) el.replaceWith(face(el.dataset.face));
  for (const el of root.querySelectorAll("[data-tower]")) {
    const [type, path] = el.dataset.tower.split(":");
    el.replaceWith(towerPicture(type, 2, Number(path), 150));
  }
}

// ── Battle bar and shop ───────────────────────────────────────────────────
const shopButtons = {};
function buildShop() {
  const button = (key, label, inner, picture, onclick) => {
    const b = document.createElement("button");
    b.className = "buy";
    b.title = label;
    b.setAttribute("aria-label", label);
    b.innerHTML = `<span class="key">${key}</span>${inner}`;
    b.prepend(picture);
    b.onclick = onclick;
    $("shop").append(b);
    return b;
  };
  TOWER_ORDER.forEach((type, i) => {
    const def = TOWERS[type], cost = def.tiers[0].cost;
    shopButtons[type] = button(i + 1, `${def.name}, ${cost} gold. ${def.desc}`, `<span class="name">${def.short}</span><span class="cost">${cost}</span>`, towerPicture(type, 0, null, 150), () => chooseType(type));
  });
  $("shop").insertAdjacentHTML("beforeend", '<i class="gap"></i>');
  Object.keys(SPELLS).forEach((spell, i) => {
    const def = SPELLS[spell];
    shopButtons[spell] = button("QW"[i], `${def.name}. ${def.desc}`, `<span>${spell === "meteor" ? "Meteor" : "Freeze"}</span><span class="cool"></span><span class="left"></span>`, spellPicture(spell), () => chooseSpell(spell));
    shopButtons[spell].classList.add("spell");
  });
}
const shown = {};
function put(id, value) {
  if (shown[id] === value) return false;
  shown[id] = value;
  $(id).textContent = value;
  return true;
}
function bump(id) {
  const el = $(id);
  el.classList.remove("bump");
  void el.offsetWidth;
  el.classList.add("bump");
}
let waveKey = "";
function refresh() {
  if (!s) return;
  if (put("lives", s.lives)) bump("stat-lives");
  put("gold", Math.floor(s.gold));
  const total = s.realm.waves.length, ready = Battle.canCall(s), bonus = Battle.rushBonus(s);
  put("wave", `${Math.max(1, s.waves)}/${total}`);
  for (const type of TOWER_ORDER) {
    shopButtons[type].classList.toggle("poor", s.gold < TOWERS[type].tiers[0].cost);
    shopButtons[type].classList.toggle("on", pick.type === type);
    shopButtons[type].setAttribute("aria-pressed", String(pick.type === type));
  }
  for (const spell in SPELLS) {
    const left = s.spells[spell], b = shopButtons[spell];
    b.classList.toggle("on", pick.spell === spell);
    b.querySelector(".cool").style.transform = `scaleY(${left / SPELLS[spell].cooldown})`;
    const text = left > 0 ? String(Math.ceil(left)) : "";
    if (b.querySelector(".left").textContent !== text) b.querySelector(".left").textContent = text;
  }
  const next = Math.min(s.waves, total - 1), key = [s.waves, ready, bonus].join();
  if (key !== waveKey) {
    waveKey = key;
    const b = $("btn-wave");
    b.disabled = !ready;
    b.innerHTML = s.waves >= total ? "Last wave" : !ready ? "Wave on its way" : s.waves === 0 ? "Start wave" : bonus ? `Call early<small>+${bonus} gold</small>` : "Next wave";
    $("next-label").textContent = s.waves >= total ? "Last wave" : "Next wave";
    if (shown.list !== `${s.realm.index}:${next}`) {
      shown.list = `${s.realm.index}:${next}`;
      const list = $("next-list");
      list.innerHTML = tally(next).map(([type, n]) => `<span class="foe"><i data-face="${type}"></i>${n}</span>`).join("");
      hang(list);
      $("btn-scout").setAttribute("aria-label", `Scout wave ${next + 1}: ${tally(next).map(([t, n]) => `${n} ${ENEMIES[t].name}`).join(", ")}`);
    }
  }
  const boss = s.enemies.find((e) => e.def.boss);
  $("boss").hidden = !boss || !panel.hidden;
  if (boss) {
    put("boss-name", boss.def.name);
    $("boss-fill").style.width = `${Math.max(0, (boss.hp / boss.maxHp) * 100)}%`;
  }
  if (!panel.hidden) renderPanel();
}
function tally(wave) {
  const sum = new Map();
  for (const [type, n] of s.realm.waves[wave]) sum.set(type, (sum.get(type) || 0) + n);
  return [...sum];
}

// ── Choosing, building and upgrading ──────────────────────────────────────
function clearPick() {
  Object.assign(pick, { type: null, cell: null, tower: null, spell: null, spot: null, blocked: "" });
  showPanel();
}
const busy = () => !s || paused || s.result;
function chooseType(type) {
  if (busy()) return;
  const cell = pick.tower || pick.spell ? null : pick.cell;
  // Pressing the same tower twice builds it on the marked tile.
  if (pick.type === type) return cell && touch ? tryBuild() : clearPick();
  Object.assign(pick, { type, cell, tower: null, spell: null });
  Sound.play("select");
  showPanel();
}
function chooseSpell(spell) {
  if (busy()) return;
  if (s.spells[spell] > 0) return deny(`${SPELLS[spell].name} is ready in ${Math.ceil(s.spells[spell])} seconds.`);
  if (spell === "frost") {
    const error = Battle.cast(s, "frost");
    if (error) deny(error);
    return;
  }
  const on = pick.spell !== spell;
  clearPick();
  if (on) {
    pick.spell = spell;
    toast(`${touch ? "Tap" : "Click"} where the meteor should fall.`);
  }
}
function pointAt(cell) {
  pick.cell = cell;
  pick.blocked = cell ? Battle.placementError(s, pick.type, cell.col, cell.row) : "";
}
function tryBuild() {
  const { type, cell } = pick;
  const error = Battle.build(s, type, cell.col, cell.row);
  if (error) return deny(error);
  // With a mouse, stay ready for another of the same kind while there is gold.
  Object.assign(pick, { cell: null, type: !touch && s.gold >= TOWERS[type].tiers[0].cost ? type : null });
  showPanel();
}
function tap(px, py, byKey = false) {
  if (busy()) return;
  if (pick.spell) {
    Battle.cast(s, pick.spell, ...Object.values(renderer.toWorld(px, py)));
    clearPick();
    return;
  }
  const cell = renderer.toCell(px, py);
  act(cell, byKey);
}
function act(cell, sure) {
  if (!cell) return clearPick();
  const tower = s.towers.find((t) => t.col === cell.col && t.row === cell.row);
  if (tower) {
    const again = pick.tower === tower;
    clearPick();
    if (!again) {
      Object.assign(pick, { tower, cell });
      Sound.play("select");
    }
    return showPanel();
  }
  const same = pick.cell && !pick.tower && pick.cell.col === cell.col && pick.cell.row === cell.row;
  pick.tower = null;
  if (pick.type && (sure || !touch || same)) {
    pointAt(cell);
    return tryBuild();
  }
  if (!pick.type && same) return clearPick();
  pointAt(cell);
  // Only open ground is worth marking when nothing is chosen yet.
  if (!pick.type && s.realm.tiles[cell.row][cell.col] !== null) return clearPick();
  Sound.play("select");
  showPanel();
}
let panelHTML = "";
function showPanel() {
  panel.hidden = !(pick.tower || pick.type || pick.cell);
  if (!panel.hidden) {
    $("intro").classList.remove("on");
    // Keep the panel away from the tile it talks about.
    const at = pick.cell || pick.tower;
    const y = at ? renderer.toScreen(...Object.values(Battle.centre(at.col, at.row))).y : 0;
    panel.className = y > field.clientHeight * 0.5 ? "high" : "low";
    renderPanel();
  }
  refreshSoon();
}
const refreshSoon = () => s && refresh();
const dps = (st) => Math.round(st.damage * st.rate * (st.targets || 1));
function statList(st, next) {
  const line = (label, a, b) => `<li>${label} <b>${a}</b>${next && b !== a ? ` <i>→ ${b}</i>` : ""}</li>`;
  return `<ul class="stats">${line("Damage", st.damage, next?.damage)}${line("Per second", dps(st), next && dps(next))}${line("Range", st.range, next?.range)}</ul>`;
}
function renderPanel() {
  let html;
  const x = '<button class="x" data-do="close" aria-label="Close">×</button>';
  if (pick.tower) {
    const t = pick.tower, def = TOWERS[t.type], st = statsOf(t), next = Battle.upgradesFor(t);
    const title = t.path == null ? `${def.name}<small>Level ${t.tier + 1}</small>` : `${st.name}<small>${def.name}</small>`;
    const foot = `<button class="btn" data-do="aim">Target: ${t.priority}</button><button class="btn slim" data-do="sell">Sell +${Battle.sellValue(t)}</button>`;
    html = `<div class="p-head"><h2>${title}</h2>${x}</div>`;
    if (next.length === 1) {
      const poor = s.gold < next[0].cost;
      html += `${statList(st, next[0])}<div class="row"><button class="btn gold ${poor ? "dim" : ""}" data-do="up:0">Upgrade ${next[0].cost}</button>${foot}</div>`;
    } else if (next.length === 2)
      html += `<div class="paths">${next.map((n, i) => `<button class="path ${s.gold < n.cost ? "dim" : ""}" data-do="up:${i}"><i data-tower="${t.type}:${i}"></i><b>${n.name}</b><span>${n.desc}</span><em>${n.cost} gold</em></button>`).join("")}</div><div class="row">${foot}</div>`;
    else html += `<p class="p-text">${st.desc}</p>${statList(st)}<div class="row">${foot}</div>`;
  } else if (pick.type) {
    const def = TOWERS[pick.type], st = def.tiers[0];
    if (pick.cell) pointAt(pick.cell);
    html = `<div class="p-head"><h2>${def.name}</h2>${x}</div><p class="p-text">${def.desc}</p>${statList(st)}`;
    if (pick.blocked && pick.cell) html += `<p class="p-text bad">${pick.blocked}</p>`;
    else if (touch) html += pick.cell ? `<button class="btn gold" data-do="build" style="width:100%">Build here for ${st.cost}</button>` : '<p class="p-text">Tap an open tile.</p>';
    else html += '<p class="p-text">Click an open tile to build.</p>';
  } else html = `<div class="p-head"><h2>Build here</h2>${x}</div><p class="p-text">Choose a tower below.</p>`;
  if (html === panelHTML) return;
  panelHTML = html;
  const focused = panel.contains(document.activeElement) && document.activeElement.dataset.do;
  panel.innerHTML = html;
  hang(panel);
  if (focused) panel.querySelector(`[data-do="${focused}"]`)?.focus();
}
panel.addEventListener("click", (e) => {
  const what = e.target.closest("[data-do]")?.dataset.do;
  if (!what || busy()) return;
  const t = pick.tower;
  if (what === "close") clearPick();
  else if (what === "build") tryBuild();
  else if (what === "sell") {
    Battle.sell(s, t);
    clearPick();
  } else if (what === "aim") {
    const modes = ["first", "strongest", "fastest"];
    t.priority = modes[(modes.indexOf(t.priority) + 1) % 3];
    Sound.play("select");
  } else if (what.startsWith("up:")) {
    const error = Battle.upgrade(s, t, Number(what.slice(3)));
    if (error) deny(error);
  }
  if (!panel.hidden) renderPanel();
});

// ── Messages ──────────────────────────────────────────────────────────────
let toastTimer, introTimer;
function toast(text, ms = 2200) {
  clearTimeout(toastTimer);
  $("toast").textContent = text;
  $("toast").classList.add("on");
  toastTimer = setTimeout(() => $("toast").classList.remove("on"), ms);
}
function deny(text) {
  toast(text);
  Sound.play("deny");
}
function introduce(types) {
  const known = Records.seen(), [fresh] = types.filter((t) => !known.has(t)).sort((a, b) => ENEMIES[b].hp - ENEMIES[a].hp);
  if (!fresh) return;
  Records.markSeen(types);
  const def = ENEMIES[fresh], box = $("intro");
  box.innerHTML = `<div class="card"><i data-face="${fresh}"></i><div><b>${def.name}</b><p>${def.trait} ${def.tip}</p></div></div>`;
  hang(box);
  clearTimeout(introTimer);
  setTimeout(() => box.classList.add("on"), 30);
  introTimer = setTimeout(() => box.classList.remove("on"), 5500);
}

// ── Dialogs ───────────────────────────────────────────────────────────────
function present(html, label, { menu = false } = {}) {
  overlay.innerHTML = html;
  overlay.className = menu ? "menu" : "";
  overlay.hidden = false;
  overlay.scrollTop = 0;
  overlay.setAttribute("aria-label", label);
  $("game").inert = true;
  hang(overlay);
  (menu ? overlay : overlay.querySelector(".gold, button")).focus({ preventScroll: true });
}
function dismiss() {
  overlay.hidden = true;
  $("game").inert = false;
  field.focus({ preventScroll: true });
}
const starRow = (n, cls) => `<div class="${cls}" role="img" aria-label="${n} of 3 stars">${"<b>★</b>".repeat(n)}${"★".repeat(3 - n)}</div>`;
let menuRun = 0;
function showMenu() {
  s = null;
  paused = false;
  Sound.sync(false);
  const total = Records.campaignScore(), list = Records.scores();
  present(
    `<div class="menu-page"><div class="hero"><h1>Kingdom Defense</h1><p>Six roads lead to the last crystal. Hold them all.</p></div>
    <div class="seg" role="group" aria-label="Difficulty">${Object.entries(DIFFICULTY).map(([id, d]) => `<button data-level="${id}" class="${id === level ? "on" : ""}" aria-pressed="${id === level}">${d.name}</button>`).join("")}</div>
    <div class="realms">${REALMS.map((r, i) => {
      const p = Records.progressFor(i);
      return `<button class="realm" data-realm="${i}"><canvas width="164" height="224"></canvas><div><h2>${r.name}</h2><p>${r.desc}</p>${starRow(p.stars, "mini")}<span class="foot">${r.waves.length} waves${p.score ? ` · best ${p.score.toLocaleString()}` : ""}</span></div></button>`;
    }).join("")}</div>
    <div class="records">${total ? `Campaign score <b>${total.toLocaleString()}</b>` : ""}${list.length ? `<br>Records: ${list.map((r) => `<b>${r.name}</b> ${r.score.toLocaleString()}`).join(" · ")}` : ""}</div></div>`,
    "Choose a realm",
    { menu: true },
  );
  // Paint the little maps one at a time so the menu opens at once.
  const run = ++menuRun, frames = [...overlay.querySelectorAll(".realm canvas")];
  const paint = (i) => {
    if (run !== menuRun || !frames[i] || s) return;
    const g = frames[i].getContext("2d"), b = boardSize(false), k = Math.max(164 / b.w, 224 / b.h);
    g.setTransform(k, 0, 0, k, (164 - b.w * k) / 2, (224 - b.h * k) / 2);
    paintTerrain(g, buildRealm(i), false, { x0: -20, y0: -20, x1: b.w + 20, y1: b.h + 20 }, { trees: false });
    setTimeout(paint, 16, i + 1);
  };
  setTimeout(paint, 60, 0);
}
function startRealm(index) {
  s = Battle.createBattle(index, level);
  hovered = null;
  paused = false;
  debt = 0;
  speed = Math.min(speed, 2);
  waveKey = "";
  shown.list = "";
  $("btn-speed").textContent = `${speed}×`;
  $("intro").classList.remove("on");
  dismiss();
  renderer.reset();
  renderer.resize();
  clearPick();
  Sound.sync(true);
  toast(index === 0 && !Records.progressFor(0).stars ? `${touch ? "Tap" : "Click"} an open tile beside the road, then choose a tower.` : REALMS[index].name, 4200);
}
function setPaused(on) {
  if (!s || s.result || on === paused) return;
  paused = on;
  Sound.sync(!on);
  if (!on) return dismiss();
  present(
    `<div class="box"><h1>Paused</h1><p>${s.realm.name} · ${DIFFICULTY[s.difficulty].name} · wave ${Math.max(1, s.waves)} of ${s.realm.waves.length}</p>
    <button class="btn gold" data-go="resume">Resume</button><button class="btn" data-go="sound">${Sound.enabled ? "Sound: on" : "Sound: off"}</button><button class="btn" data-go="again">Start this realm again</button><button class="btn" data-go="menu">Leave for the map</button>
    <ul class="keys"><li><kbd>1</kbd>–<kbd>5</kbd> choose a tower</li><li><kbd>Q</kbd> <kbd>W</kbd> cast a spell</li><li><kbd>Space</kbd> next wave</li><li><kbd>U</kbd> upgrade the chosen tower</li><li><kbd>F</kbd> change speed</li><li><kbd>Esc</kbd> or right-click to cancel</li></ul></div>`,
    "Paused",
  );
}
function scout() {
  if (busy()) return;
  const wave = Math.min(s.waves, s.realm.waves.length - 1);
  paused = true;
  Sound.sync(false);
  present(
    `<div class="box"><h1>Wave ${wave + 1}</h1>${tally(wave).map(([type, n]) => {
      const d = ENEMIES[type];
      return `<div class="foe-row"><i data-face="${type}"></i><div><b>${n > 1 ? `${n} × ` : ""}${d.name}</b><small>${Battle.enemyHp(s, type, wave).toLocaleString()} health</small>${d.trait} ${d.tip}${d.boss ? " If it reaches the crystal, the realm falls." : ""}</div></div>`;
    }).join("")}<button class="btn gold" data-go="resume">Back to the battle</button></div>`,
    `Scout report, wave ${wave + 1}`,
  );
}
function finish() {
  clearPick();
  Sound.sync(false, 1);
  const r = s.realm, i = r.index;
  if (s.result === "lost") {
    const by = ENEMIES[s.fallenTo];
    present(`<div class="box"><h1>The crystal has fallen</h1><p>${by.boss ? `The ${by.name} broke through` : "Too many enemies got through"} on wave ${s.waves} of ${r.waves.length}.</p><p>${by.tip}</p><button class="btn gold" data-go="again">Try again</button>${s.difficulty === "easy" ? "" : '<button class="btn" data-go="easier">Try on a gentler difficulty</button>'}<button class="btn" data-go="menu">Back to the map</button></div>`, "Defeat");
    return;
  }
  const stars = Battle.starsFor(s), score = Battle.scoreFor(s), before = Records.campaignScore(), saved = Records.bank(i, stars, score), total = Records.campaignScore(), final = i === REALMS.length - 1;
  const record = final && total > before && Records.isTop(total);
  present(
    `<div class="box"><h1>${final ? "The kingdom is safe" : "Realm defended"}</h1>${starRow(stars, "stars")}<p>${s.lives} of ${Battle.LIVES} lives left · ${score.toLocaleString()} points${stars < 3 ? "<br>Lose no lives for three stars." : ""}${saved ? "" : "<br>This device would not save the result."}</p>
    ${record ? `<p>Your campaign score of ${total.toLocaleString()} is a new record.</p><div class="initials"><input id="initials" maxlength="3" aria-label="Your initials" placeholder="AAA"><button class="btn gold" data-go="record" data-score="${total}">Save record</button></div>` : ""}
    ${final ? "" : '<button class="btn gold" data-go="next">Next realm</button>'}<button class="btn" data-go="again">Play it again</button><button class="btn" data-go="menu">Back to the map</button></div>`,
    "Victory",
  );
}
overlay.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  const { go, realm, level: next } = b.dataset;
  if (realm) startRealm(Number(realm));
  else if (next) {
    level = Records.difficulty(next);
    for (const o of overlay.querySelectorAll("[data-level]")) {
      o.classList.toggle("on", o === b);
      o.setAttribute("aria-pressed", String(o === b));
    }
  } else if (go === "resume") setPaused(false);
  else if (go === "sound") {
    Sound.toggle();
    b.textContent = Sound.enabled ? "Sound: on" : "Sound: off";
  } else if (go === "again") startRealm(s.realm.index);
  else if (go === "easier") {
    level = Records.difficulty(s.difficulty === "hard" ? "normal" : "easy");
    startRealm(s.realm.index);
  } else if (go === "next") startRealm(s.realm.index + 1);
  else if (go === "menu") showMenu();
  else if (go === "record") {
    b.textContent = Records.saveScore($("initials").value, Number(b.dataset.score)) ? "Saved" : "Not saved";
    b.disabled = true;
  }
});

// ── What the battle reports ───────────────────────────────────────────────
function hear(e) {
  renderer.react(e);
  const sound = { build: "build", upgrade: "upgrade", sell: "sell", kill: "coin", leak: "leak", stomp: "stomp", bones: "bones", summon: "bones", breath: "dragon", roar: "boss", won: "victory", lost: "defeat" }[e.type];
  if (sound) Sound.play(sound);
  if (e.type === "shot") Sound.play(e.path === 0 && e.tower === "magic" ? "storm" : e.tower);
  else if (e.type === "boom") Sound.play(e.kind === "meteor" ? "meteor" : e.kind === "cannon" ? "boom" : "hit");
  else if (e.type === "cast" && e.spell === "frost") Sound.play("frost");
  else if (e.type === "wave") {
    Sound.play("wave");
    if (e.bonus) toast(`Called early: +${e.bonus} gold`);
    introduce([...new Set(s.realm.waves[e.wave].map(([type]) => type))]);
  } else if (e.type === "cleared") toast(`Wave cleared: +${e.gold} gold`);
  else if (e.type === "spawn" && e.boss) Sound.play("boss");
  if (e.type === "won" || e.type === "lost") setTimeout((battle) => s === battle && finish(), 900, s);
}
function callWave() {
  if (busy()) return;
  const error = Battle.callWave(s);
  if (error) deny(error);
}

// ── Input ─────────────────────────────────────────────────────────────────
let press = null,
  hovered = null; // The tower under the mouse shows its range.
const local = (e) => {
  const r = field.getBoundingClientRect();
  return [e.clientX - r.left, e.clientY - r.top];
};
field.addEventListener("pointerdown", (e) => {
  touch = e.pointerType === "touch";
  field.classList.remove("keys");
  if (e.button) return;
  press = { id: e.pointerId, x: e.clientX, y: e.clientY };
  if (pick.spell && s) pick.spot = renderer.toWorld(...local(e));
});
field.addEventListener("pointermove", (e) => {
  if (busy()) return;
  if (pick.spell) pick.spot = renderer.toWorld(...local(e));
  if (e.pointerType === "touch") return;
  touch = false;
  const cell = renderer.toCell(...local(e));
  hovered = (cell && s.towers.find((t) => t.col === cell.col && t.row === cell.row)) || null;
  field.style.cursor = pick.spell || pick.type ? "crosshair" : hovered || (cell && s.realm.tiles[cell.row][cell.col] === null) ? "pointer" : "";
  if (pick.type && !pick.spell) {
    if (cell?.col !== pick.cell?.col || cell?.row !== pick.cell?.row) {
      pointAt(cell);
      showPanel();
    }
  }
});
field.addEventListener("pointerup", (e) => {
  if (!press || press.id !== e.pointerId) return;
  const moved = Math.hypot(e.clientX - press.x, e.clientY - press.y);
  press = null;
  // A meteor may be dragged into place; anything else needs a steady tap.
  if (moved < 14 || pick.spell) tap(...local(e));
});
field.addEventListener("pointerleave", () => {
  hovered = null;
  // A ghost tower should not linger where the mouse left the map.
  if (s && !touch && pick.type) {
    pick.cell = null;
    showPanel();
  }
});
field.addEventListener("pointercancel", () => (press = null));
field.addEventListener("contextmenu", (e) => {
  e.preventDefault();
  if (s) clearPick();
});
document.addEventListener("pointerdown", () => Sound.unlock(), { passive: true });
document.addEventListener("keydown", (e) => {
  Sound.unlock();
  if (!overlay.hidden) {
    if (e.key === "Escape" && paused) setPaused(false);
    if (e.key === "Tab") {
      const all = [...overlay.querySelectorAll("button:not(:disabled), input")], edge = e.shiftKey ? all[0] : all.at(-1);
      if (document.activeElement === edge) {
        e.preventDefault();
        (e.shiftKey ? all.at(-1) : all[0])?.focus();
      }
    }
    return;
  }
  if (!s || e.ctrlKey || e.metaKey || e.altKey) return;
  const key = e.key.toLowerCase(), onButton = e.target.tagName === "BUTTON";
  if (/^[1-5]$/.test(key)) {
    touch = false;
    chooseType(TOWER_ORDER[key - 1]);
  } else if (key === "q") chooseSpell("meteor");
  else if (key === "w") chooseSpell("frost");
  else if (key === "p") setPaused(true);
  else if (key === "f") $("btn-speed").click();
  else if (key === "u" && pick.tower && !busy()) {
    if (Battle.upgradesFor(pick.tower).length === 1) {
      const error = Battle.upgrade(s, pick.tower);
      if (error) deny(error);
      showPanel();
    }
  }
  else if (key === "escape") pick.type || pick.cell || pick.tower || pick.spell ? clearPick() : setPaused(true);
  else if (key === " " && !onButton) callWave();
  else if (key.startsWith("arrow") && !busy()) {
    field.classList.add("keys");
    const [dx, dy] = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] }[key], step = renderer.wide ? { col: dy, row: dx } : { col: dx, row: dy };
    const from = pick.cell || { col: 4, row: 6 }, cell = { col: Math.max(0, Math.min(COLS - 1, from.col + step.col)), row: Math.max(0, Math.min(ROWS - 1, from.row + step.row)) };
    pick.tower = null;
    pointAt(cell);
    if (pick.spell) pick.spot = Battle.centre(cell.col, cell.row);
    else showPanel();
  } else if (key === "enter" && !onButton && pick.cell) {
    if (pick.spell) {
      Battle.cast(s, pick.spell, pick.spot.x, pick.spot.y);
      clearPick();
    } else act({ ...pick.cell }, true);
  } else return;
  e.preventDefault();
});
// After a mouse click, hand the keyboard back to the map so Space calls waves.
$("game").addEventListener("click", (e) => {
  if (e.detail > 0 && e.target.closest("button") && overlay.hidden) field.focus({ preventScroll: true });
});
$("btn-wave").onclick = callWave;
$("btn-wave").title = "Space";
$("btn-scout").onclick = scout;
$("btn-pause").onclick = () => setPaused(true);
$("btn-speed").onclick = () => {
  speed = (speed % 3) + 1;
  $("btn-speed").textContent = `${speed}×`;
  $("btn-speed").setAttribute("aria-label", `Game speed ${speed} times`);
};
document.addEventListener("visibilitychange", () => document.hidden && setPaused(true));
window.addEventListener("blur", () => setPaused(true));
new ResizeObserver(() => {
  renderer.resize();
  if (s && !panel.hidden) showPanel();
}).observe(field);

// ── Loop ──────────────────────────────────────────────────────────────────
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000 || 0);
  last = now;
  if (!s) return;
  if (!paused && !s.result) {
    // Fixed steps keep battles identical at every frame rate.
    for (debt += dt * speed; debt >= Battle.STEP; debt -= Battle.STEP) Battle.update(s, Battle.STEP);
  }
  for (const e of s.events.splice(0)) hear(e);
  if (paused) return;
  refresh();
  renderer.draw(s, { ...pick, hovered: pick.type || pick.spell || !s.towers.includes(hovered) ? null : hovered, blocked: Boolean(pick.blocked) }, dt);
}
buildShop();
showMenu();
requestAnimationFrame(frame);
