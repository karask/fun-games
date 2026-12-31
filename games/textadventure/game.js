import {
  createJourney, act, availableItems, roomNPCs, objects, exits, describe, nameOf,
  dialogueTopics, travel, restore, snapshot, endingLines, epilogue, openConnections, puzzleHere,
} from "./engine.mjs";
import {
  rooms, items, SHARDS, MEMORIES, EVIDENCE, QUESTIONS, ENDINGS, REGIONS, DEDUCTIONS, ALDRIC_DEDUCTIONS,
} from "./story.mjs";
import { picture, pictureData, patches, hotspots, spread, face } from "./art.mjs";
import { parse } from "./parser.mjs";
import { SCENES, ACHIEVEMENTS, endingOf, note, openBook } from "./secrets.mjs";
import { createSaves, SLOTS } from "./saves.mjs";
import { createWeather } from "./weather.mjs";
import { createAudio } from "./audio.mjs";
import { cuesFor, memo, musicFor, PLACE_SOUND, ENDING_MUSIC } from "./sounds.mjs";

const $ = (id) => document.getElementById(id);
const audio = createAudio();
let storage = null;
try {
  storage = window.localStorage;
} catch {
  // Blocked storage: the game still plays, for this visit only.
}
const saves = createSaves(storage);
const GEMS = ["#ffcf73", "#8df0a4", "#b9cdff", "#ff9257", "#6fe0ff"];
const ARROWS = {
  north: "M12 20V5M6 11l6-6 6 6", south: "M12 4v15M6 13l6 6 6-6",
  west: "M20 12H5M11 6l-6 6 6 6", east: "M4 12h15M13 6l6 6-6 6",
  up: "M6 18L18 6M9 6h9v9", down: "M6 6l12 12M18 9v9H9",
};
const REGION_LIGHT = ["#e2a06f", "#a9c98d", "#a9c4e4", "#86cdbf", "#c0a2ea"];
const icon = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;

let settings = {
  sound: true, effects: 0.8, music: 0.5, fontSize: 18, textSpeed: "instant", motion: "system", typing: false,
  ...saves.json("settings_v1", {}),
};
let chronicle = saves.json("chronicle_v1", []);
if (!Array.isArray(chronicle)) chronicle = [];
chronicle = chronicle.filter((r) => r && Object.hasOwn(ENDINGS, r.ending)).slice(-12);
const book = openBook(saves.json("book_v1", null), chronicle);

let s = null, page = null, timer = null, reveal = null, shownRoom = "", spotFor = null;
const asked = new Set();
const weather = createWeather($("weather")), coverWeather = createWeather($("cover-weather"));

function element(tag, text, cls) {
  const e = document.createElement(tag);
  if (text !== undefined) e.textContent = text;
  if (cls) e.className = cls;
  return e;
}
function button(text, fn, id, cls) {
  const b = element("button", text, cls);
  if (id) b.id = id;
  b.addEventListener("click", fn);
  return b;
}
function image(name, cls, alt = "") {
  const i = element("img", undefined, cls);
  i.src = picture(name);
  i.alt = alt;
  i.draggable = false;
  return i;
}
function clear(id) {
  const e = $(id);
  e.replaceChildren();
  return e;
}
const still = () =>
  settings.motion === "off" || matchMedia("(prefers-reduced-motion: reduce)").matches;

function stopText() {
  clearInterval(timer);
  timer = null;
  if (reveal) reveal();
  reveal = null;
  $("reveal-text").hidden = true;
}
function moveWeather() {
  const on = !document.hidden && !still();
  weather.run(on && !$("game-screen").hidden);
  coverWeather.run(on && !$("menu-screen").hidden);
}
function applySettings() {
  settings.fontSize = [16, 18, 20, 22].includes(Number(settings.fontSize)) ? Number(settings.fontSize) : 18;
  document.documentElement.style.setProperty("--narrative-size", settings.fontSize + "px");
  document.body.dataset.motion = settings.motion === "off" ? "off" : "system";
  $("command").hidden = !settings.typing;
  audio.configure(settings);
  moveWeather();
}
function changeSettings() {
  applySettings();
  saves.setJson("settings_v1", settings);
}
function save() {
  if (s && !s.ending) saves.saveRun(s);
  $("autosave-label").textContent = saves.ok
    ? "Journey saved automatically."
    : "Storage unavailable: this journey lasts for this visit.";
}

/* Dialogs */
function closeDialog() {
  if ($("dialog").open) $("dialog").close();
  if (s?.conversation) {
    s.conversation = null;
    save();
  }
}
function modal(title, mode = "") {
  stopText();
  closeSpot();
  $("dialog-title").textContent = title;
  $("dialog").dataset.mode = mode;
  const body = clear("dialog-body");
  if (!$("dialog").open) $("dialog").showModal();
  body.scrollTop = 0;
  return body;
}
function screen(id) {
  stopText();
  for (const name of ["menu-screen", "game-screen", "ending-screen"]) $(name).hidden = name !== id;
  moveWeather();
}

/* Menu and saved journeys */
const progress = (run) =>
  `${run.shards.length} of 5 fragments, ${run.visited.length} of 18 places`;
function menu() {
  closeDialog();
  closeSpot();
  save();
  screen("menu-screen");
  audio.setScene(null, "title");
  coverWeather.show("cover");
  const run = saves.run();
  $("continue-btn").hidden = !run;
  $("continue-place").textContent = run ? rooms[run.room].title : "";
  $("new-btn").className = run ? "" : "primary";
  $("journeys-btn").hidden = SLOTS.filter((n) => saves.run(n)).length < 2;
  $("menu-checkpoint").hidden = !saves.checkpoint();
  $("save-status").textContent = !saves.ok
    ? "This browser is not saving. You can still play for this visit."
    : run ? progress(run) : "";
}
function start(state) {
  closeDialog();
  s = restore(snapshot(state));
  asked.clear();
  page = { describe: true, from: s.visited.length > 1 || s.actions > 0 ? s.serial : 0 };
  shownRoom = "";
  screen("game-screen");
  audio.unlock();
  save();
  render();
}
function resume(slot) {
  const run = saves.run(slot);
  if (!run) return;
  saves.select(slot);
  start(run);
}
function begin(slot) {
  saves.select(slot);
  saves.saveCheckpoint(null);
  const fresh = createJourney({ again: book.finished > 0 });
  saves.saveRun(fresh);
  start(fresh);
}
function newJourney() {
  const free = saves.empty();
  if (free) begin(free);
  else journeys("Choose a journey to replace");
}
function journeys(title = "Saved journeys") {
  const replacing = title !== "Saved journeys";
  const body = modal(title, "journeys");
  if (replacing)
    body.append(element("p", "All three places are taken. A new journey needs one of them. Your endings are kept.", "muted"));
  for (const slot of SLOTS) {
    const run = saves.run(slot), row = element("div", undefined, "slot"), about = element("div"), act = element("div", undefined, "buttons");
    if (run) {
      row.append(image(run.room));
      about.append(element("strong", rooms[run.room].title), element("span", progress(run), "muted"));
      if (!replacing) act.append(button("Continue", () => resume(slot), "slot-continue-" + slot, "primary"));
      act.append(button(replacing ? "Replace" : "Start over", () => confirmReplace(slot, title), "slot-replace-" + slot));
    } else {
      row.append(element("div", undefined, "blank"));
      about.append(element("strong", "Empty"));
      act.append(button("Begin here", () => begin(slot), "slot-begin-" + slot));
    }
    row.append(about, act);
    body.append(row);
  }
}
function confirmReplace(slot, back) {
  const run = saves.run(slot), body = modal("Replace this journey?", "confirm");
  body.append(element("p", `Your journey at ${rooms[run.room].title} (${progress(run)}) will be lost. This cannot be undone.`));
  const row = element("div", undefined, "dialog-actions");
  row.append(
    button("Keep it", () => journeys(back), "replace-cancel", "primary"),
    button("Replace it", () => begin(slot), "replace-confirm", "danger"),
  );
  body.append(row);
  $("replace-cancel").focus();
}

/* Actions */
function perform(action) {
  const focusedId = document.activeElement?.id;
  stopText();
  closeSpot();
  audio.unlock();
  if (!s.flags.crown_assembled &&
    (["assemble", "unmake"].includes(action.type) || (action.type === "use" && action.target === "crown_shards")))
    saves.saveCheckpoint(s);
  const was = memo(s), before = s.room, serial = s.serial, clues = s.evidence.length;
  if (action.type === "reply") asked.add(action.npc + ":" + action.target);
  if (action.type === "travel") {
    if (!travel(s, action.target)) return;
  } else act(s, action);
  page = { describe: before !== s.room, from: serial };
  if (s.evidence.length > clues) $("new-evidence").hidden = false;
  if (before !== s.room && s.room === "throne_room" && !s.flags.crown_assembled) saves.saveCheckpoint(s);
  if (s.ending) {
    audio.play(...cuesFor(was, s, action));
    complete();
    return;
  }
  save();
  render();
  announce(discovered());
  audio.play(...cuesFor(was, s, action));
  if (s.conversation) conversation();
  else if ($("dialog").open) closeDialog();
  const target = $(focusedId) || (s.conversation ? $("dialog-close") : $("narrative"));
  if (target) {
    if (target.tagName !== "BUTTON") target.tabIndex = -1;
    target.focus({ preventScroll: true });
  }
}
// Writes new finds into the book, and says so without getting in the way.
function discovered() {
  const news = note(book, s);
  if (news.length || s.ending) saves.setJson("book_v1", book);
  return news;
}
let fading = null;
function announce(news) {
  if (!news.length) return;
  const box = clear("found");
  for (const { kind, title } of news) {
    const line = element("p");
    line.append(element("small", kind), element("strong", title));
    box.append(line);
  }
  // An open dialog covers everything outside it.
  ($("dialog").open ? $("dialog") : document.body).append(box);
  box.hidden = false;
  clearTimeout(fading);
  fading = setTimeout(() => (box.hidden = true), 5000);
}
function lookAround() {
  page = { describe: true, from: s.serial };
  stopText();
  renderStory();
}
/* Typed commands, for those who like them */
const typed = [];
let recall = 0;
function command(line) {
  if (!line.trim()) return;
  typed.push(line);
  recall = typed.length;
  const answer = parse(s, line), from = s.serial, room = s.room;
  if (answer.open === "look") lookAround();
  else if (answer.open) ({ map, pack, journal: () => journal() })[answer.open]();
  else if (answer.say) {
    page = { describe: false, from: s.serial, say: answer.say };
    stopText();
  }
  // Several signs can be named at once. Stop when the place has changed.
  for (const action of answer.actions || []) {
    if (s.ending || s.room !== room) break;
    perform(action);
  }
  if (s.ending || answer.open) return;
  page = { ...page, from, typed: line };
  renderStory();
}
const carried = () => s.inventory.filter((id) => !SHARDS.includes(id));
function useOn(target) {
  const body = modal(roomNPCs(s).includes(target) ? `Give or show ${nameOf(target)}…` : `Use on ${nameOf(target)}…`, "choose");
  const list = element("div", undefined, "topic-list");
  for (const id of carried())
    list.append(button(nameOf(id), () => { closeDialog(); perform({ type: "use", target: id, on: target }); }, "use-" + id));
  body.append(list);
}
function useFrom(id) {
  const body = modal(`Use ${nameOf(id)} on…`, "choose");
  const list = element("div", undefined, "topic-list");
  for (const on of [...objects(s), ...roomNPCs(s), ...carried().filter((x) => x !== id)])
    list.append(button(nameOf(on), () => { closeDialog(); perform({ type: "use", target: id, on }); }, "on-" + on));
  body.append(list);
}
function verbs(h) {
  const go = (type) => () => perform({ type, target: h.id });
  if (h.kind === "person")
    return [["Talk", go("talk")], ...(carried().length ? [["Give or show…", () => useOn(h.id)]] : [])];
  if (h.kind === "item")
    return [
      ["Look", go("examine")],
      ...(h.reachable ? [...(items[h.id].readText ? [["Read", go("read")]] : []), ["Take", go("take")]] : []),
    ];
  return [["Look", go("examine")], ["Search", go("search")], ...(carried().length ? [["Use…", () => useOn(h.id)]] : [])];
}

/* The picture */
function drawPicture(box, state) {
  const base = box.querySelector(".base");
  if (!base || base.dataset.room !== state.room) {
    const next = image(state.room, "base", `${rooms[state.room].title}, illustrated`);
    next.dataset.room = state.room;
    box.replaceChildren(next);
  }
  const want = patches(state), ids = want.map((p) => p.id);
  for (const old of [...box.querySelectorAll(".patch")]) if (!ids.includes(old.dataset.id)) old.remove();
  for (const p of want) {
    let i = box.querySelector(`[data-id="${p.id}"]`);
    if (!i) {
      i = element("img", undefined, "patch" + (p.id.startsWith("shard") ? " shard" : ""));
      i.src = p.src; i.alt = ""; i.draggable = false; i.dataset.id = p.id;
      const [x, y, w, h] = p.box;
      Object.assign(i.style, { left: x * 100 + "%", top: y * 100 + "%", width: w * 100 + "%", height: h * 100 + "%", zIndex: p.layer });
      box.append(i);
    }
  }
}
function drawSpots() {
  const box = clear("spots"), w = $("stage").clientWidth, h = $("stage").clientHeight;
  if (!w) return;
  for (const p of spread(hotspots(s), w, h, 42)) {
    const b = button(undefined, (e) => {
      e.stopPropagation();
      if (p.kind === "exit") perform({ type: "move", target: p.direction });
      else openSpot(p, b);
    }, "spot-" + p.id, `spot ${p.kind}`);
    if (p.kind === "exit") {
      b.innerHTML = icon(ARROWS[p.direction]);
      if (!p.open) b.classList.add("blocked");
    }
    if (p.py > h * 0.72) b.classList.add("low");
    if (p.px < w * 0.14) b.classList.add("left");
    if (p.px > w * 0.86) b.classList.add("right");
    b.setAttribute("aria-label", p.kind === "exit" ? `Go ${p.direction} to ${p.label}${p.open ? "" : " (blocked)"}` : p.label);
    b.append(element("b", p.label));
    Object.assign(b.style, { left: p.px + "px", top: p.py + "px" });
    box.append(b);
  }
}
function openSpot(p, from) {
  const m = $("spot-menu");
  spotFor = from;
  from.classList.add("open");
  m.replaceChildren();
  const title = element("h2", p.label), list = element("div");
  title.id = "spot-title";
  for (const [label, fn] of verbs(p)) list.append(button(label, fn));
  m.append(title, list);
  m.hidden = false;
  const box = $("stage").getBoundingClientRect(), left = p.px + 28 + 236 > box.width ? p.px - 264 : p.px + 28;
  m.style.left = Math.max(8, left) + "px";
  m.style.top = Math.max(8, Math.min(p.py - 40, box.height - m.offsetHeight - 8)) + "px";
  list.firstChild.focus({ preventScroll: true });
}
function closeSpot(focus) {
  if ($("spot-menu").hidden) return;
  $("spot-menu").hidden = true;
  spotFor?.classList.remove("open");
  if (focus) spotFor?.focus({ preventScroll: true });
}

/* The page */
function renderStory() {
  const log = clear("narrative");
  if (page.describe) {
    const place = element("div", undefined, "place");
    for (const line of describe(s).split(/\n+/)) if (line.trim()) place.append(element("p", line.trim()));
    log.append(place);
  }
  if (page.typed) log.prepend(element("p", page.typed, "typed"));
  if (page.say) log.append(element("p", page.say, "log-entry fresh notice"));
  for (const h of s.history.filter((h) => h.id > page.from && !/^You (arrive at|return to) /.test(h.text))) {
    const p = element("p", undefined, `log-entry fresh ${h.kind}`);
    if (h.speaker) p.append(element("span", h.speaker, "speaker"));
    p.append(document.createTextNode(h.text));
    log.append(p);
  }
  $("look-btn").hidden = page.describe;
  for (const e of document.querySelectorAll(".desk, .story")) e.scrollTop = 0;
  const last = log.lastChild?.lastChild, node = last?.nodeType === 1 ? last.lastChild : last;
  if (settings.textSpeed === "animated" && !still() && node) {
    const text = node.textContent;
    let n = 0;
    node.textContent = "";
    reveal = () => (node.textContent = text);
    $("reveal-text").hidden = false;
    timer = setInterval(() => {
      n += 6;
      node.textContent = text.slice(0, n);
      if (n >= text.length) stopText();
    }, 24);
  }
}
function render() {
  const room = rooms[s.room], region = REGIONS[room.region] || { index: 0 };
  audio.setScene(PLACE_SOUND[s.room], musicFor(s.room));
  document.documentElement.style.setProperty("--accent", REGION_LIGHT[region.index]);
  $("location-title").textContent = room.title;
  drawPicture($("room-art"), s);
  if (shownRoom !== s.room) {
    shownRoom = s.room;
    weather.show(s.room);
    $("room-art").classList.remove("arriving");
    void $("room-art").offsetWidth;
    $("room-art").classList.add("arriving");
    for (const e of exits(s)) if (e.open) new Image().src = picture(e.to);
  }
  drawSpots();
  renderStory();

  const tracker = clear("shard-tracker");
  SHARDS.forEach((id, i) => {
    const got = s.shards.includes(id);
    const b = button(undefined, () => memories(id), "memory-" + (i + 1), got ? "recovered" : "");
    b.innerHTML = `<svg viewBox="0 0 16 24" aria-hidden="true"><path d="M8 1l6 9-6 13L2 10z"/></svg>`;
    b.style.setProperty("--gem", GEMS[i]);
    b.title = got ? items[id].name + ": " + MEMORIES[id].title : "A missing fragment";
    b.setAttribute("aria-label", b.title);
    tracker.append(b);
  });

  const people = clear("nearby-people");
  for (const id of roomNPCs(s)) {
    const row = element("div", undefined, "row person"), b = button(undefined, () => perform({ type: "talk", target: id }), "talk-" + id);
    b.append(image(face(id, s.flags)), element("span", "Talk to " + nameOf(id)));
    row.append(b);
    if (carried().length) row.append(button("Give", () => useOn(id), "give-" + id));
    people.append(row);
  }
  const nearby = clear("nearby-items"), loose = availableItems(s);
  if (loose.length) nearby.append(element("p", "Within reach", "group-label"));
  for (const id of loose) {
    const row = element("div", undefined, "row");
    row.append(button(nameOf(id), () => perform({ type: "examine", target: id }), "examine-" + id));
    if (items[id].readText) row.append(button("Read", () => perform({ type: "read", target: id }), "read-" + id));
    row.append(button("Take", () => perform({ type: "take", target: id }), "take-" + id));
    nearby.append(row);
  }
  const scenery = clear("nearby-objects");
  if (objects(s).length) scenery.append(element("p", "Look closer", "group-label"));
  for (const id of objects(s)) {
    const row = element("div", undefined, "row");
    row.append(
      button(nameOf(id), () => perform({ type: "examine", target: id }), "examine-" + id),
      button("Search", () => perform({ type: "search", target: id }), "search-" + id),
    );
    if (carried().length) row.append(button("Use", () => useOn(id), "useon-" + id));
    scenery.append(row);
  }
  const paths = clear("exit-list");
  paths.append(element("p", "Paths", "group-label"));
  for (const e of exits(s)) {
    const b = button(undefined, () => perform({ type: "move", target: e.direction }), "move-" + e.direction, e.open ? "" : "blocked");
    b.innerHTML = icon(ARROWS[e.direction]);
    const words = element("span", rooms[e.to].title);
    words.append(element("small", e.open ? e.direction[0].toUpperCase() + e.direction.slice(1) : e.reason));
    b.append(words);
    paths.append(b);
  }
  renderSpecial();
  const suspects = ALDRIC_DEDUCTIONS.filter((id) => s.flags[id]).length;
  $("current-question").textContent = s.flags.opening
    ? "Who are you?"
    : openConnections(s).length ? "Two clues in your journal explain each other."
    : !s.flags.d_fire ? QUESTIONS.identity
    : suspects < 3 ? QUESTIONS.aldric
    : !s.evidence.includes("ritual") ? QUESTIONS.crown
    : !s.flags.d_name ? "What was your name?"
    : "You know what you were, and what he is. What will you do about it?";
}
const SIGNS = {
  moon: "M15.5 4a8.5 8.5 0 100 16A7 7 0 0115.5 4z", river: "M3 7c3-3 6 3 9 0s6 3 9 0M3 12c3-3 6 3 9 0s6 3 9 0M3 17c3-3 6 3 9 0s6 3 9 0",
  crown: "M4 18V7l4 5 4-7 4 7 4-5v11z", root: "M12 3v11M12 9l-6 10M12 9l6 10M12 14l-2 7M12 14l2 7", star: "M12 3l2.6 6 6.4.6-4.9 4.2 1.5 6.3L12 16.8l-5.6 3.3 1.5-6.3L3 9.6 9.4 9z",
  flame: "M12 3c1 4 6 6 6 11a6 6 0 01-12 0c0-3 2-4 2.5-6 1 .6 1.7 1.6 1.9 3C12 9 12.5 6 12 3z", wave: "M3 10c3-4 6 4 9 0s6 4 9 0M3 16c3-4 6 4 9 0s6 4 9 0", reed: "M8 21V9M12 21V5M16 21v-9M12 5a1.5 2.5 0 010 5M8 9a1.5 2.5 0 010 4",
  sun: "M12 8a4 4 0 100 8 4 4 0 000-8zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2",
  low: "M3 6h18M3 12h18M3 18h5M16 18h5M12 14.5a3.5 3.5 0 100 7 3.5 3.5 0 000-7z", middle: "M3 6h18M3 12h5M16 12h5M3 18h18M12 8.5a3.5 3.5 0 100 7 3.5 3.5 0 000-7z", high: "M3 6h5M16 6h5M3 12h18M3 18h18M12 2.5a3.5 3.5 0 100 7 3.5 3.5 0 000-7z", mill: "M12 12L6 4M12 12l8-6M12 12l6 8M12 12l-8 6M12 12v9", oak: "M12 21v-8M12 13a5 5 0 01-4-8 5 5 0 018 0 5 5 0 01-4 8z", hammer: "M7 4h9v5H7zM11.5 9v12",
};
function drawPuzzle() {
  const puzzle = puzzleHere(s), panel = clear("puzzle-panel");
  panel.hidden = !puzzle;
  if (!puzzle) return;
  const now = s.puzzles[s.room], signs = element("div", undefined, "symbols");
  const turn = (id) => () => perform({ type: "puzzle", target: id });
  panel.append(element("h2", puzzle.name));
  if (puzzle.levels) {
    signs.classList.add("wheels");
    puzzle.options.forEach((id, i) => {
      const at = puzzle.levels.indexOf(now[i]), b = button(undefined, turn(id), "symbol-" + id);
      b.innerHTML = icon(SIGNS[id]) + `<span class="gauge" aria-hidden="true">${[2, 1, 0].map((n) => `<i class="${n === at ? "on" : ""}"></i>`).join("")}</span>`;
      b.append(element("strong", nameOf(id)), element("small", now[i]));
      b.setAttribute("aria-label", `Turn the ${id} wheel. Its mark is at ${now[i]}.`);
      signs.append(b);
    });
    panel.append(element("p", "Turn a wheel to move its mark up a step. After high comes low."), signs);
  } else {
    const row = element("div", undefined, "chosen");
    puzzle.answer.forEach((_, i) => {
      const slot = element("span", undefined, now[i] ? "set" : "");
      if (now[i]) slot.innerHTML = icon(SIGNS[now[i]]);
      row.append(slot);
    });
    row.setAttribute("role", "img");
    row.setAttribute("aria-label", now.length ? "So far: " + now.join(", ") : "Nothing chosen yet");
    for (const id of puzzle.options) {
      const b = button(undefined, turn(id), "symbol-" + id);
      b.innerHTML = icon(SIGNS[id]);
      b.append(element("span", nameOf(id)));
      signs.append(b);
    }
    panel.append(row, signs);
  }
  if (now.join() !== (puzzle.start || []).join()) panel.append(button("Start again", turn("again"), "symbol-again", "quiet"));
}
function renderSpecial() {
  const special = clear("special-actions");
  if (s.room === "dragons_pass" && !s.flags.heat_survived && s.evidence.includes("shrine"))
    special.append(button("Speak “Hearth”", () => perform({ type: "hearth" }), "hearth", "primary"));
  if (s.room === "citadel_gate" && !s.flags.citadel_open && s.evidence.includes("wrist"))
    special.append(button("Acknowledge the mark", () => perform({ type: "ward" }), "ward", "primary"));

  drawPuzzle();
  const final = clear("finale-panel");
  final.hidden = s.room !== "throne_room";
  if (final.hidden) return;
  final.append(element("h2", "The fate of the Crown"));
  if (!s.flags.crown_assembled) {
    final.append(
      element("p", "The empty frame will hold the shards. Nobody wears the Crown until you choose."),
      button("Bind the five fragments", () => perform({ type: "assemble" }), "assemble", "primary"),
    );
    if (s.flags.unbinding_known)
      final.append(button("Let the shards go, with Yarrow’s words", () => perform({ type: "unmake" }), "unmake"));
    else final.append(element("p", "There may be a gentler way, if somebody trusted you enough to tell you.", "muted"));
    return;
  }
  final.append(element("p", "These choices end your journey. You can replay this chapter afterwards."));
  for (const [id, label] of [
    ["dark", "Let Aldric wear the Crown"],
    ["true", "Shatter the bound Crown"],
    ["domination", "Strike Aldric and claim the Crown"],
    ...(s.inventory.includes("chalk") && s.flags.aldric_broken ? [["chalk", "Take out the chalk, and draw a circle around Aldric"]] : []),
  ]) {
    const b = button(label, () => perform({ type: "finish", target: id }), "finish-" + id);
    b.disabled = !["dark", "chalk"].includes(id) && !s.inventory.includes("sword");
    final.append(b);
  }
  if (!s.inventory.includes("sword"))
    final.append(element("p", "Take the sword to choose either armed action."));
}

/* Conversation, journal, pack, map, settings */
function conversation() {
  const id = s.conversation;
  if (!id) return;
  const body = modal(nameOf(id), "conversation"), layout = element("div", undefined, "talk"), words = element("div", undefined, "talk-words");
  words.append(
    element("h3", nameOf(id)),
    element("p", s.history.filter((h) => h.kind === "dialogue" && h.speaker === nameOf(id)).at(-1)?.text || "What will you ask?"),
  );
  for (const h of s.history.filter((h) => h.id > page.from && h.kind === "discovery")) words.append(element("p", h.text, "new-clue"));
  const topics = element("div", undefined, "topic-list");
  for (const t of dialogueTopics(s, id))
    topics.append(button(t.label, () => perform({ type: "reply", npc: id, target: t.id }), "topic-" + t.id, asked.has(id + ":" + t.id) ? "asked" : ""));
  topics.append(button("End conversation", closeDialog, "topic-leave", "quiet"));
  words.append(topics);
  layout.append(image(face(id, s.flags), "portrait"), words);
  body.append(layout);
}
function entry(title, source, text) {
  const e = element("article", undefined, "entry");
  if (title) e.append(element("h4", title));
  if (source) e.append(element("small", source));
  e.append(element("p", text));
  return e;
}
function memories(id) {
  const body = modal(id ? "A fragment of memory" : "Your journal", "journal");
  if (!id) body.append(tabs("memories"));
  for (const shard of SHARDS.filter((x) => !id || x === id))
    body.append(
      s.shards.includes(shard)
        ? entry(MEMORIES[shard].title, items[shard].name, MEMORIES[shard].text)
        : entry("A memory still missing", "", "Recover this fragment to hear its memory."),
    );
}
function tabs(current) {
  const row = element("div", undefined, "tabs");
  for (const t of ["evidence", "memories", "history"]) {
    const b = button(nameOf(t), () => (t === "memories" ? memories() : journal(t)), "tab-" + t);
    b.setAttribute("aria-pressed", String(t === current));
    row.append(b);
  }
  return row;
}
let chosen = null;
function journal(tab = "evidence", outcome) {
  if (!$("dialog").open) audio.play("page");
  $("new-evidence").hidden = true;
  const body = modal("Your journal", "journal");
  body.append(tabs(tab));
  if (tab === "history") {
    for (const h of [...s.history].reverse())
      body.append(entry("", rooms[h.room].title + (h.speaker ? ", " + h.speaker : ""), h.text));
    return;
  }
  if (outcome) {
    const p = element("p", outcome.text, "outcome " + outcome.kind);
    p.setAttribute("role", "status");
    body.append(p);
  } else if (s.evidence.length > 1)
    body.append(element("p", openConnections(s).length ? "Two of these clues explain each other. Choose them." : "Choose two clues to compare them. Nothing new connects yet.", "muted"));
  chosen = null;
  for (const [group, question] of Object.entries(QUESTIONS)) {
    body.append(element("h3", question));
    for (const [id, d] of Object.entries(DEDUCTIONS))
      if (d.group === group && s.flags[id]) {
        const e = entry(d.title, "", d.text);
        e.classList.add("conclusion");
        body.append(e);
      }
    const found = s.evidence.filter((id) => EVIDENCE[id].group === group);
    if (!found.length) body.append(element("p", "Nothing recorded yet.", "muted"));
    const clues = element("div", undefined, "clues");
    for (const id of found) {
      const b = button(undefined, () => compare(id), "clue-" + id, "clue");
      b.setAttribute("aria-pressed", "false");
      b.append(element("strong", EVIDENCE[id].title), element("small", EVIDENCE[id].source), element("span", EVIDENCE[id].text));
      clues.append(b);
    }
    body.append(clues);
  }
}
function compare(id) {
  const mark = (on) => $("clue-" + id).setAttribute("aria-pressed", String(on));
  if (!chosen || chosen === id) {
    mark(!chosen);
    chosen = chosen ? null : id;
    return;
  }
  const was = memo(s);
  act(s, { type: "connect", target: chosen, on: id });
  save();
  const outcome = s.history.at(-1);
  audio.play(...cuesFor(was, s));
  journal("evidence", outcome);
  render();
  $("dialog-body").scrollTop = 0;
}
function pack() {
  const body = modal("Your pack", "pack");
  if (!carried().length)
    body.append(element("p", "Your pack is empty. The Crown’s fragments are kept at the top of the screen.", "muted"));
  for (const id of carried()) {
    const row = element("div", undefined, "pack-row"), act = element("div");
    if (items[id].readText)
      act.append(button("Read", () => { closeDialog(); perform({ type: "read", target: id }); }, "pack-read-" + id));
    act.append(button("Use…", () => useFrom(id), "pack-use-" + id));
    row.append(element("strong", nameOf(id)), element("p", items[id].examineText || items[id].description), act);
    body.append(row);
  }
}
function map() {
  audio.play("page");
  const body = modal("The realm", "map"), data = pictureData.realm_map.spots;
  const realm = element("div", undefined, "realm"), foot = element("div", undefined, "destination");
  const edge = new Set(s.visited.flatMap((id) => exits(s, id).map((e) => e.to)).filter((id) => !s.visited.includes(id)));
  const holes = [...s.visited.map((id) => [id, 118]), ...[...edge].map((id) => [id, 52])]
    .map(([id, r]) => `<circle cx="${data[id][0] * 1000}" cy="${data[id][1] * 800}" r="${r}"/>`).join("");
  realm.append(image("realm_map"));
  realm.insertAdjacentHTML("beforeend",
    `<svg viewBox="0 0 1000 800" aria-hidden="true"><defs><filter id="fog-soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="26"/></filter><mask id="fog-mask"><rect width="1000" height="800" fill="#fff"/><g filter="url(#fog-soft)" fill="#000">${holes}</g></mask></defs><rect width="1000" height="800" fill="#0a1219" opacity=".9" mask="url(#fog-mask)"/></svg>`);
  const pins = {};
  function choose(id) {
    for (const [k, p] of Object.entries(pins)) p.classList.toggle("chosen", k === id && id !== s.room);
    foot.replaceChildren(image(id));
    const about = element("div");
    about.append(element("strong", rooms[id].title), element("span", id === s.room ? "You are here." : "Travel along open paths.", "muted"));
    foot.append(about);
    if (id !== s.room)
      foot.append(button("Travel", () => {
        const serial = s.serial;
        perform({ type: "travel", target: id });
        if (s.serial === serial) about.lastChild.textContent = "No open path leads there yet.";
      }, "travel-" + id, "primary"));
  }
  const pin = (id, known) => {
    const p = element(known ? "button" : "span", undefined, "pin" + (known ? "" : " unknown") + (id === s.room ? " here" : ""));
    p.style.left = data[id][0] * 100 + "%";
    p.style.top = data[id][1] * 100 + "%";
    if (!known) return p;
    p.id = "pin-" + id;
    p.setAttribute("aria-label", rooms[id].title);
    if (["crossroads_inn", "dragons_pass", "whispering_woods", "great_hall", "elders_hut", "crystal_cavern"].includes(id)) p.classList.add("up");
    p.append(element("b", rooms[id].title));
    p.onclick = () => choose(id);
    p.ondblclick = () => id !== s.room && perform({ type: "travel", target: id });
    pins[id] = p;
    return p;
  };
  for (const id of edge) realm.append(pin(id, false));
  for (const id of s.visited) realm.append(pin(id, true));
  body.append(realm, foot);
  choose(s.room);
}
function options() {
  const body = modal("Settings", "settings"), form = element("div", undefined, "settings-form");
  function row(label, input, key) {
    const l = element("label", label);
    input.id = "setting-" + key;
    l.append(input);
    form.append(l);
    return input;
  }
  function select(label, key, values) {
    const input = element("select");
    for (const [value, title] of values) input.append(new Option(title, value));
    input.value = String(settings[key]);
    input.onchange = () => {
      stopText();
      settings[key] = input.value;
      changeSettings();
    };
    row(label, input, key);
  }
  select("Text size", "fontSize", [[16, "Small"], [18, "Medium"], [20, "Large"], [22, "Largest"]]);
  select("New text", "textSpeed", [["instant", "Appears at once"], ["animated", "Appears gradually"]]);
  select("Moving pictures", "motion", [["system", "Follow my device"], ["off", "Off"]]);
  const typing = element("input");
  typing.type = "checkbox";
  typing.checked = !!settings.typing;
  typing.onchange = () => {
    settings.typing = typing.checked;
    changeSettings();
  };
  row("Type commands as well", typing, "typing");
  const sound = element("input");
  sound.type = "checkbox";
  sound.checked = !!settings.sound;
  sound.onchange = () => {
    settings.sound = sound.checked;
    changeSettings();
    audio.unlock().then(() => audio.play("clue"));
  };
  row("Sound", sound, "sound");
  for (const [label, key, cue] of [["Effects and surroundings", "effects", "clue"], ["Music", "music"]]) {
    const volume = element("input");
    Object.assign(volume, { type: "range", min: 0, max: 1, step: 0.05, value: settings[key] });
    volume.oninput = () => {
      settings[key] = Number(volume.value);
      changeSettings();
    };
    if (cue) volume.onchange = () => audio.unlock().then(() => audio.play(cue));
    row(label, volume, key);
  }
  body.append(form, element("p", "Music and sounds made with ElevenLabs.", "muted credit"));
}

/* Endings */
function decisions({ flags: f }) {
  return [
    f.mira_saved ? "You lifted the beam off Mira." : f.mira_amends ? "You left Mira, and went back to say so." : f.mira_left ? "You left Mira under the beam." : null,
    f.knight_healed ? (f.knight_deceived ? "You healed the knight, and hid your mark." : "You healed the knight.") : "The knight received no aid.",
    f.yarrow_trust ? "You earned Yarrow’s trust." : f.yarrow_intimidated ? "You threatened Yarrow." : "Yarrow remained a stranger.",
    f.dragon_repaid ? "You returned the dragon’s seal."
      : f.dragon_truth ? "You shared your memories with Pyraxis."
      : f.dragon_intimidated ? "You demanded the dragon’s shard."
      : f.dragon_permission ? "You gave Pyraxis your promise." : "You never earned the dragon’s trust.",
    f.aldric_confronted ? "You exposed Aldric’s design." : "Aldric’s design remained unchallenged.",
  ].filter(Boolean);
}
function complete() {
  closeDialog();
  stopText();
  chronicle.push({
    ending: s.ending, unbound: !!s.flags.unbound, actions: s.actions, places: s.visited.length,
    clues: s.evidence.length, decisions: decisions(s), date: new Date().toISOString(),
  });
  chronicle = chronicle.slice(-12);
  saves.setJson("chronicle_v1", chronicle);
  saves.saveRun(null);
  const isNew = !book.endings.includes(endingOf(s));
  book.finished++;
  const news = discovered();
  $("found").hidden = true;
  screen("ending-screen");
  drawPicture($("ending-art"), s);
  const end = ENDINGS[endingOf(s)];
  $("ending-title").textContent = end.title;
  $("ending-subtitle").textContent = end.subtitle;
  const narrative = clear("ending-narrative");
  for (const line of endingLines(s).filter((l) => l.trim() && !/^[-═=*_\s]+$/.test(l) && !l.includes("GAME OVER")))
    narrative.append(element("p", line));
  const after = clear("epilogue");
  for (const line of epilogue(s)) after.append(element("p", line));
  $("journey-recap").textContent =
    `${s.visited.length} places explored, ${s.evidence.length} clues recorded, ${s.actions} actions.${s.flags.unbound ? " The Crown was never restored." : ""}`;
  for (const choice of decisions(s)) $("journey-recap").append(element("p", choice));
  const finds = clear("ending-finds");
  if (isNew) news.unshift({ kind: "New ending", title: end.title });
  for (const { kind, title } of news) {
    const line = element("p");
    line.append(element("small", kind), element("strong", title));
    finds.append(line);
  }
  finds.append(element("p", `${book.endings.length} of ${Object.keys(ENDINGS).length} endings, ${book.scenes.length} of ${Object.keys(SCENES).length} hidden scenes, ${book.awards.length} of ${Object.keys(ACHIEVEMENTS).length} achievements.`, "muted"));
  $("ending-replay").hidden = !saves.checkpoint();
  scrollTo(0, 0);
  audio.setScene(null, ENDING_MUSIC[s.ending]);
}
function discoveries() {
  const body = modal("Discoveries", "discoveries");
  const part = (title, table, found, draw) => {
    const ids = Object.keys(table);
    body.append(element("h3", `${title}: ${found.length} of ${ids.length}`));
    for (const id of ids) {
      const e = draw(id, table[id], found.includes(id));
      e.classList.add(found.includes(id) ? "found" : "unfound");
      body.append(e);
    }
  };
  part("Endings", ENDINGS, book.endings, (id, end, got) => {
    const last = chronicle.filter((r) => endingOf({ ending: r.ending, flags: r }) === id).at(-1);
    if (!got) return entry("An unwritten ending", "", end.hint);
    return entry(end.title, last ? `${last.places} places, ${last.clues} clues, ${last.actions} actions` : "",
      Array.isArray(last?.decisions) ? last.decisions.join(" ") : end.subtitle);
  });
  part("Hidden scenes", SCENES, book.scenes, (id, scene, got) => entry(got ? scene.title : "Not found yet", "", scene.hint));
  part("Achievements", ACHIEVEMENTS, book.awards, (id, award) => entry(award.title, "", award.text));
}

/* Wiring */
$("cover-art").src = picture("cover");
applySettings();
$("new-btn").onclick = newJourney;
$("continue-btn").onclick = () => resume(saves.slot);
$("journeys-btn").onclick = () => journeys();
for (const id of ["menu-checkpoint", "ending-replay"]) $(id).onclick = () => saves.checkpoint() && start(saves.checkpoint());
for (const id of ["menu-btn", "ending-menu"]) $(id).onclick = menu;
for (const id of ["menu-settings", "settings-btn"]) $(id).onclick = options;
for (const id of ["chronicle-btn", "ending-book"]) $(id).onclick = discoveries;
$("map-btn").onclick = map;
$("journal-btn").onclick = () => journal();
$("question").onclick = () => journal();
$("pack-btn").onclick = pack;
$("hint-btn").onclick = () => perform({ type: "hint" });
$("look-btn").onclick = lookAround;
$("reveal-text").onclick = stopText;
$("command").onsubmit = (e) => {
  e.preventDefault();
  const input = $("command-input"), line = input.value;
  input.value = "";
  command(line);
  if ($("dialog").open || s.ending) return;
  // On a phone the keyboard would cover the answer.
  if (matchMedia("(pointer: coarse)").matches) input.blur();
  else input.focus({ preventScroll: true });
};
$("command-input").onkeydown = (e) => {
  if (e.key === "Escape") e.target.blur();
  if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
  e.preventDefault();
  recall = Math.max(0, Math.min(typed.length, recall + (e.key === "ArrowUp" ? -1 : 1)));
  e.target.value = typed[recall] || "";
};
$("dialog-close").onclick = closeDialog;
$("dialog").addEventListener("cancel", (e) => {
  e.preventDefault();
  closeDialog();
});
$("dialog").addEventListener("click", (e) => e.target === $("dialog") && closeDialog());
document.addEventListener("click", (e) => !$("spot-menu").contains(e.target) && closeSpot());
$("stage").addEventListener("pointermove", (e) => {
  if (e.pointerType !== "mouse" || still()) return;
  const box = document.querySelector(".scene").getBoundingClientRect();
  const x = (e.clientX - box.left) / box.width - 0.5, y = (e.clientY - box.top) / box.height - 0.5;
  $("stage").style.transform = `scale(1.025) translate(${-x * 1.8}%, ${-y * 1.8}%)`;
});
$("stage").addEventListener("pointerleave", () => ($("stage").style.transform = ""));
new ResizeObserver(() => {
  if (!s || $("game-screen").hidden) return;
  closeSpot();
  drawSpots();
  weather.show(s.room);
}).observe($("stage"));
const SHORTCUTS = {
  m: map, j: () => journal(), i: pack, l: lookAround, "?": () => perform({ type: "hint" }), h: () => perform({ type: "hint" }),
};
const DIRECTIONS = {
  arrowup: "north", arrowdown: "south", arrowleft: "west", arrowright: "east",
  n: "north", s: "south", w: "west", e: "east", u: "up", d: "down",
};
addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if ($("dialog").open) {
      e.preventDefault();
      closeDialog();
    } else closeSpot(true);
    return;
  }
  if (e.ctrlKey || e.metaKey || e.altKey || !s || s.ending || $("game-screen").hidden) return;
  if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
  const key = e.key.toLowerCase();
  if ($("dialog").open) {
    // The key that opened a panel also closes it.
    if ({ m: "map", j: "journal", i: "pack" }[key] === $("dialog").dataset.mode && $("dialog").dataset.mode) closeDialog();
    return;
  }
  if (key === "/") {
    e.preventDefault();
    settings.typing = true;
    changeSettings();
    $("command-input").focus({ preventScroll: true });
  } else if (SHORTCUTS[key]) {
    e.preventDefault();
    SHORTCUTS[key]();
  } else if (DIRECTIONS[key]) {
    e.preventDefault();
    perform({ type: "move", target: DIRECTIONS[key] });
  }
});
document.addEventListener("visibilitychange", () => {
  audio.setActive(!document.hidden);
  moveWeather();
  if (document.hidden) save();
});
addEventListener("pagehide", save);
// Browsers allow sound only after the first tap or key.
for (const e of ["pointerup", "keydown"]) addEventListener(e, () => audio.unlock());
menu();
