import {
  CLASSES,
  ITEMS,
  PERKS,
  BIOMES,
  DIFFICULTIES,
  EVENTS,
  LAYOUTS,
  POWER_LEVEL,
  priceOf,
  saleOf,
} from "./data.mjs";
import {
  createRun,
  act,
  stats,
  capacity,
  perkOptions,
  message,
  choose,
  leave,
  sell,
  affordable,
  snapshot,
  restore,
  distance,
} from "./engine.mjs";
import { createRenderer } from "./renderer.mjs";
import { createSound } from "./audio.mjs";
import { calm, easyStep, keyName, stepToward, toDirection } from "./input.mjs";
import { paintItem, paintPortrait } from "./art/items.mjs";
import { paintSplash } from "./art/splash.mjs";
import {
  getHighScores,
  isHighScore,
  saveHighScore,
} from "../../assets/highscore.js";
const $ = (id) => document.getElementById(id),
  renderer = createRenderer($("gameCanvas"), $("minimap")),
  sound = createSound();
// Hints match the way this device is played.
const mouse = matchMedia("(hover: hover) and (pointer: fine)");
const SAVE = "tinydungeon_run_v1",
  PROGRESS = "tinydungeon_progress_v1",
  DIFFICULTY = "tinydungeon_difficulty";
let run = null,
  aim = null,
  ended = false,
  saved = null,
  progress = { depth: 1, guardians: 0, wins: 0 },
  difficulty = "normal",
  lastFocus = null;
function store(key, value) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}
function remove(key) {
  try {
    localStorage.removeItem(key);
  } catch {}
}
try {
  saved = restore(localStorage.getItem(SAVE));
  const chosen = localStorage.getItem(DIFFICULTY);
  if (Object.hasOwn(DIFFICULTIES, chosen)) difficulty = chosen;
  const p = JSON.parse(localStorage.getItem(PROGRESS));
  if (p && [p.depth, p.guardians, p.wins].every(Number.isFinite)) progress = p;
} catch {}
function unlockLevel() {
  return progress.guardians > 0 ? 5 : progress.depth >= 4 ? 4 : 0;
}
function button(text, fn) {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = text;
  b.addEventListener("click", fn);
  return b;
}
const pictures = new Map();
/** Painted item as an inline image, for buttons and lists. */
function picture(name) {
  if (!pictures.has(name))
    pictures.set(name, paintItem(name, 144, 0.1).toDataURL());
  const img = new Image();
  img.src = pictures.get(name);
  img.alt = "";
  img.className = "item-art";
  return img;
}
/** Rebuilds an action button only when its picture or label changes. */
function face(id, art, label, badge = "") {
  const b = $(id),
    signature = `${art}|${label}|${badge}`;
  if (b.dataset.face === signature) return;
  b.dataset.face = signature;
  const text = document.createElement("span"),
    key = document.createElement("kbd");
  text.textContent = label;
  key.textContent = b.dataset.key;
  b.replaceChildren(picture(art), text, key);
  if (badge !== "") {
    const count = document.createElement("i");
    count.textContent = badge;
    b.append(count);
  }
}
function safeScores() {
  try {
    return getHighScores("tinydungeon").filter(
      (s) => s && typeof s.name === "string" && Number.isFinite(s.score),
    );
  } catch {
    return [];
  }
}
function qualifies() {
  try {
    return isHighScore("tinydungeon", run.totalXp);
  } catch {
    return false;
  }
}
function records(id) {
  const el = $(id);
  el.replaceChildren();
  const scores = safeScores();
  if (!scores.length) {
    el.textContent = "The ledger awaits your first adventurer.";
    return;
  }
  for (const [i, score] of scores.entries()) {
    const row = document.createElement("p");
    row.style.cssText =
      "display:flex;justify-content:space-between;gap:12px;font-size:12px";
    const name = document.createElement("span"),
      value = document.createElement("strong");
    name.textContent = `${i + 1}. ${score.name}`;
    value.textContent = `${score.score} XP`;
    row.append(name, value);
    el.append(row);
  }
}
function syncSound() {
  $("sound-toggle").textContent = sound.enabled ? "Sound on" : "Sound off";
  $("sound-toggle").setAttribute("aria-pressed", String(sound.enabled));
}
function save() {
  if (!run || run.status !== "playing") return;
  const ok = store(SAVE, snapshot(run));
  saved = ok ? restore(snapshot(run)) : null;
  $("save-status").textContent = ok
    ? "Progress saved on this device."
    : "Saving unavailable in this browser.";
}
function perkSummary(perks) {
  const counts = new Map();
  for (const id of perks) counts.set(id, (counts.get(id) || 0) + 1);
  return [...counts]
    .map(([id, count]) => PERKS[id].name + (count > 1 ? " ×" + count : ""))
    .join(", ");
}
function updateProgress() {
  const before = unlockLevel();
  progress.depth = Math.max(progress.depth, run.floor);
  progress.guardians = Math.max(progress.guardians, run.guardians);
  if (run.status === "won") progress.wins++;
  store(PROGRESS, JSON.stringify(progress));
  return before < unlockLevel();
}
function chooseDifficulty(id) {
  difficulty = id;
  store(DIFFICULTY, id);
  for (const b of $("difficulty").children)
    b.setAttribute("aria-pressed", String(b.dataset.level === id));
  $("difficulty-note").textContent = DIFFICULTIES[id].text;
}
for (const [id, level] of Object.entries(DIFFICULTIES)) {
  const b = button(level.name, () => chooseDifficulty(id));
  b.dataset.level = id;
  $("difficulty").append(b);
}
chooseDifficulty(difficulty);
function refreshMenu() {
  records("start-leaderboard");
  $("resume-run").hidden = !saved;
  $("resume-run").textContent = saved
    ? `Continue ${saved.player.class} · floor ${saved.floor} · ${DIFFICULTIES[saved.difficulty].name}`
    : "Continue run";
  $("unlock-status").textContent =
    unlockLevel() >= 5
      ? "Unlocked: Second wind & Finisher. Available in future perk choices."
      : unlockLevel() >= 4
        ? "Second wind unlocked. Defeat a guardian to unlock Finisher."
        : "Reach floor 4 to unlock Second wind. Defeat a guardian to unlock Finisher.";
}
function closeDialogs() {
  stopWalk();
  for (const id of ["inventory-screen", "choice-screen"])
    if ($(id).open) $(id).close();
}
function begin(s) {
  closeDialogs();
  run = s;
  aim = null;
  ended = false;
  renderer.reset();
  $("start-screen").style.display = "none";
  $("adventure").hidden = false;
  sound.unlock().then(() => sound.play("start"));
  update();
  $("gameCanvas").focus({ preventScroll: true });
}
window.startGame = (className) =>
  begin(
    createRun(
      className,
      $("run-seed").value.trim() || String(Date.now()),
      unlockLevel(),
      difficulty,
    ),
  );
window.backToMenu = () => {
  closeDialogs();
  if (run?.status === "playing") save();
  renderer.pause();
  run = null;
  aim = null;
  $("adventure").hidden = true;
  $("start-screen").style.display = "flex";
  $("class-select").style.display = "block";
  for (const id of [
    "death-msg",
    "end-score-display",
    "end-leaderboard",
    "end-hs-input",
    "end-button-container",
  ])
    $(id).style.display = "none";
  $("run-recap").hidden = true;
  refreshMenu();
  $("resume-run").hidden
    ? document
        .querySelector(".class-btn.Fighter")
        .focus({ preventScroll: true })
    : $("resume-run").focus({ preventScroll: true });
};
$("resume-run").addEventListener("click", () => {
  if (saved) begin(restore(snapshot(saved)));
});
$("daily-seed").addEventListener("click", () => {
  $("run-seed").value = `daily-${new Date().toISOString().slice(0, 10)}`;
  $("save-status").textContent =
    "Daily seed uses the UTC date. Choose a class to begin.";
});
$("suspend-run").addEventListener("click", window.backToMenu);
$("sound-toggle").addEventListener("click", () =>
  sound.toggle().then(syncSound),
);
function finish() {
  if (ended) return;
  ended = true;
  closeDialogs();
  remove(SAVE);
  saved = null;
  const unlocked = updateProgress();
  $("adventure").hidden = true;
  $("start-screen").style.display = "flex";
  $("class-select").style.display = "none";
  renderer.pause();
  $("death-msg").style.display = "block";
  $("death-msg").style.color = run.status === "won" ? "#d7cc91" : "#e6ac96";
  $("death-msg").textContent =
    run.status === "won" ? "The darkness is broken." : "Your story ends here.";
  $("end-score-display").style.display = "block";
  $("final-score-val").textContent = run.totalXp;
  const p = run.player;
  $("run-recap").hidden = false;
  $("run-recap").textContent =
    `${p.class} · ${DIFFICULTIES[run.difficulty].name} · Floor ${run.floor}/10 · Level ${p.level} · ${run.turn} turns · ${run.kills} foes\n${run.cause}\nBuild: ${Object.values(
      p.equipment,
    )
      .filter(Boolean)
      .map((id) => ITEMS[id].name)
      .join(
        ", ",
      )}${p.perks.length ? " · " + perkSummary(p.perks) : ""}\nSeed: ${run.seed}${unlocked ? "\nNew perk unlocked for your next adventure." : ""}`;
  $("end-button-container").style.display = "block";
  $("end-leaderboard").style.display = "block";
  records("end-leaderboard");
  const input = $("end-hs-input");
  input.style.display = qualifies() ? "flex" : "none";
  $("end-hs-initials").value = "";
  // Main menu is always available: entering initials is optional.
  $("end-button-container").querySelector("button").textContent =
    "Skip / Main menu";
  if (input.style.display === "flex")
    $("end-hs-initials").focus({ preventScroll: true });
  else
    $("end-button-container")
      .querySelector("button")
      .focus({ preventScroll: true });
}
function submitScore() {
  if (!run || !ended || $("end-hs-input").style.display === "none") return;
  const name =
    $("end-hs-initials")
      .value.toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .slice(0, 3) || "YOU";
  try {
    saveHighScore("tinydungeon", name, run.totalXp);
  } catch {
    $("run-recap").textContent +=
      "\nScore storage is unavailable in this browser.";
  }
  $("end-hs-input").style.display = "none";
  records("end-leaderboard");
  $("end-button-container").querySelector("button").textContent = "Main menu";
}
$("end-hs-submit").addEventListener("click", submitScore);
$("end-hs-initials").addEventListener("keydown", (e) => {
  if (e.key === "Enter") submitScore();
});
function showChoice() {
  if (run.pendingPerks && !run.choice) perkOptions(run);
  if (!run.choice) return;
  const { type, options, event } = run.choice,
    place = EVENTS[event],
    { gold, inventory: pack } = run.player,
    [eyebrow, title, note] = {
      perk: [
        "A NEW CHAPTER",
        "Shape your adventurer.",
        "Choose one upgrade. The dungeon waits while you decide.",
      ],
      loot: [
        "CHOOSE ONE RELIC",
        "What will you carry?",
        "One item goes into your pack. Equipping it later costs one turn.",
      ],
      shop: [
        "THE WANDERING MERCHANT",
        options.length ? "“Mind the prices, not the dark.”" : "“Sold out!”",
        `You have ${gold} gold. Spare gear sells for ${saleOf("spear")} gold, rare relics for ${saleOf("phoenix")}.`,
      ],
      event: ["A STRANGE ENCOUNTER", place?.name, place?.text],
    }[type];
  $("choice-eyebrow").textContent = eyebrow;
  $("choice-title").textContent = title;
  $("choice-note").textContent = note;
  const list = $("choice-options"),
    done = () => {
      sound.play(type === "shop" ? "coin" : "loot");
      $("choice-screen").close();
      update();
      if (!$("choice-screen").open)
        $("gameCanvas").focus({ preventScroll: true });
    };
  list.replaceChildren();
  const add = (label, text, art, enabled, fn) => {
    const b = button(label, () => fn() && done()),
      desc = document.createElement("small");
    desc.textContent = text;
    b.append(desc);
    if (art) b.prepend(picture(art));
    if (ITEMS[art]?.rare) b.className = "rare";
    b.disabled = !enabled;
    list.append(b);
  };
  if (type === "event") {
    const img = picture(event);
    img.className = "event-art";
    list.append(img);
  }
  options.forEach((id, i) => {
    const pickIt = () => choose(run, i),
      n = `${i + 1}. `;
    if (type === "perk")
      add(n + PERKS[id].name, PERKS[id].description, "", true, pickIt);
    if (type === "loot")
      add(n + ITEMS[id].name, ITEMS[id].description, id, true, pickIt);
    if (type === "shop")
      add(
        `${n}${ITEMS[id].name} · ${priceOf(id)} gold`,
        ITEMS[id].description,
        id,
        gold >= priceOf(id) && pack.length < 20,
        pickIt,
      );
    if (type === "event") {
      const option = place.options[i];
      add(
        n + option.name,
        option.description,
        "",
        affordable(run, option),
        pickIt,
      );
    }
  });
  if (type === "shop")
    pack.forEach((id, i) => {
      if (!ITEMS[id].heal)
        add(
          `Sell ${ITEMS[id].name} · +${saleOf(id)} gold`,
          ITEMS[id].description,
          id,
          true,
          () => sell(run, i),
        );
    });
  $("choice-leave").hidden = !["shop", "event"].includes(type);
  if (!$("choice-screen").open) $("choice-screen").showModal();
}
function walkAway() {
  if (!run || !leave(run)) return;
  $("choice-screen").close();
  update();
  $("gameCanvas").focus({ preventScroll: true });
}
$("choice-leave").addEventListener("click", walkAway);
$("choice-screen").addEventListener("cancel", (e) => {
  e.preventDefault();
  walkAway();
});
function update() {
  if (!run) return;
  for (const e of run.events) sound.play(e.type);
  renderer.ingest(run);
  if (run.status !== "playing") {
    finish();
    return;
  }
  if (run.floor > progress.depth || run.guardians > progress.guardians) {
    if (updateProgress()) {
      message(run, "A new perk is unlocked for future adventurers.", "good");
    }
  }
  const p = run.player,
    st = stats(run);
  $("biome-name").textContent =
    BIOMES[Math.min(3, Math.floor((run.floor - 1) / 3))].name;
  $("floor-name").title = LAYOUTS[run.layout].name;
  if ($("purse").dataset.gold !== String(p.gold)) {
    $("purse").dataset.gold = p.gold;
    $("purse").replaceChildren(picture("coin"), String(p.gold));
  }
  $("floor-name").textContent =
    `Floor ${String(run.floor).padStart(2, "0")} / 10`;
  $("hero-name").textContent = `${p.class} · Lv ${p.level}`;
  $("hero-numbers").textContent = `ATK ${st.attack} · DEF ${st.defense}`;
  $("health-bar").max = st.maxHp;
  $("health-bar").value = p.hp;
  $("health-bar").classList.toggle("low", p.hp <= st.maxHp * 0.3);
  $("health-text").textContent = `${p.hp} / ${st.maxHp}`;
  $("xp-bar").max = p.nextXp;
  $("xp-bar").value = p.xp;
  $("xp-bar").title = `${p.xp} / ${p.nextXp} XP`;
  if ($("hero-portrait").dataset.hero !== p.class) {
    $("hero-portrait").dataset.hero = p.class;
    show($("hero-portrait"), paintPortrait(p.class, 168));
  }
  $("turn-count").textContent = `Turn ${run.turn}`;
  face(
    "ability-btn",
    p.class,
    { Fighter: "Guard", Mage: "Bolt", Priest: "Ward", Rogue: "Step" }[p.class],
    ["Mage", "Priest"].includes(p.class)
      ? `${p.charges}/${capacity(run)}`
      : p.cooldown || "",
  );
  $("ability-btn").classList.toggle(
    "spent",
    !!p.cooldown || (capacity(run) > 0 && !p.charges),
  );
  $("ability-btn").setAttribute("aria-pressed", String(aim === "ability"));
  $("reach-btn").setAttribute("aria-pressed", String(aim === "reach"));
  $("ability-btn").title = CLASSES[p.class].help;
  const potions = p.inventory.filter((id) => ITEMS[id].heal);
  face("potion-btn", potions[0] || "potion", "Potion", potions.length);
  $("potion-btn").classList.toggle("spent", !potions.length);
  face("inventory-btn", "pack", "Pack", p.inventory.length || "");
  face("reach-btn", p.equipment.weapon || "sword", "Aim");
  face("wait-btn", "wait", "Wait");
  const { power } = CLASSES[p.class],
    learned = p.level >= POWER_LEVEL;
  face(
    "power-btn",
    power.art,
    learned ? power.label : `Level ${POWER_LEVEL}`,
    p.cooldown2 || "",
  );
  $("power-btn").classList.toggle("spent", !learned || !!p.cooldown2);
  $("power-btn").setAttribute("aria-pressed", String(aim === "power"));
  $("power-btn").title = `${power.name}: ${power.help}`;
  const near = run.features.find((f) => !f.used && distance(f, p) <= 1),
    stairs = distance(run.stairs, p) === 0;
  const use = {
    camp: "Rest",
    shrine: "Pray",
    treasure: "Open",
    armory: "Open",
    hoard: "Open",
    merchant: "Trade",
    fountain: "Look",
    altar: "Look",
    captive: "Talk",
    tome: "Look",
  };
  face(
    "interact-btn",
    stairs ? "stairs" : near ? near.type : "hand",
    stairs ? "Descend" : near ? use[near.type] : "Use",
  );
  $("interact-btn").classList.toggle("ready", stairs || !!near);
  const cracked =
    run.secret && !run.secret.found && distance(run.secret, p) === 1;
  const threats = run.enemies.filter(
    (e) => e.intent?.tiles.length && run.visible[e.y * 30 + e.x],
  );
  $("action-hint").textContent = aim
    ? `${{ ability: CLASSES[p.class].ability, power: power.name }[aim] || "Weapon attack"}: ${mouse.matches ? "press a direction key or click one. Escape cancels." : "tap a direction, or the button again to cancel."}`
    : threats.length
      ? "Marked tiles are struck next turn. Move to safety."
      : stairs
        ? run.enemies.some((e) => e.boss)
          ? "The guardian seals these stairs. Defeat it first."
          : "Descend when you are ready."
        : p.web
          ? "Webbed: your next move tears you free. You can still attack."
          : near
            ? `${near.type === "treasure" ? "Blood chest: opening it costs 6 HP." : `${use[near.type]}: ${EVENTS[near.type]?.name || near.type}.`}`
            : cracked
              ? "Cracked wall: walk into it to break through."
              : p.empowered
                ? "Your next attack is empowered."
                : mouse.matches
                  ? "Click a tile to walk there, or use WASD or the arrow keys."
                  : "Tap a tile to walk there, or swipe to step.";
  const ailments = [
    p.poison && ["poison", `Poison ${p.poison}`],
    p.web && ["web", "Webbed"],
    p.weak && ["weak", `Weak ${p.weak}`],
    p.hidden && ["hidden", `Hidden ${p.hidden}`],
  ].filter(Boolean);
  $("ailments").replaceChildren(
    ...ailments.map(([kind, text]) => {
      const chip = document.createElement("span");
      chip.className = kind;
      chip.textContent = text;
      return chip;
    }),
  );
  const log = $("msg-log");
  log.replaceChildren();
  for (const m of run.messages) {
    const row = document.createElement("p");
    row.className = `msg-${m.tone}`;
    row.textContent = m.text;
    log.append(row);
  }
  const boss = run.enemies.find((e) => e.boss && run.visible[e.y * 30 + e.x]);
  $("boss-bar").hidden = !boss;
  if (boss) {
    $("boss-bar").replaceChildren(
      document.createTextNode(
        `${boss.name} · Phase ${boss.phase} · ${boss.hp}/${boss.maxHp}`,
      ),
    );
    const hp = document.createElement("progress");
    hp.max = boss.maxHp;
    hp.value = boss.hp;
    hp.setAttribute("aria-label", `${boss.name} health`);
    $("boss-bar").append(hp);
  }
  showChoice();
  save();
}
function show(target, painted) {
  target.width = painted.width;
  target.height = painted.height;
  target.getContext("2d").drawImage(painted, 0, 0);
}
let walk = 0;
function stopWalk() {
  clearTimeout(walk);
  walk = 0;
  renderer.mark(null);
}
/** Walks to a tapped tile one real turn at a time, stopping at any surprise. */
function walkTo(tile) {
  stopWalk();
  const step = () => {
    if (!run || $("inventory-screen").open || $("choice-screen").open)
      return stopWalk();
    const next = stepToward(run, tile),
      hp = run.player.hp;
    if (!next) return stopWalk();
    const wasCalm = calm(run);
    renderer.mark(tile);
    action({ type: "move", dx: next[0], dy: next[1] });
    // With a foe in sight every tap is a single, deliberate step.
    if (!run || ended || !wasCalm || !calm(run) || run.player.hp < hp)
      return stopWalk();
    walk = setTimeout(step, 130);
  };
  step();
}
function tap(tile) {
  const p = run.player,
    dx = tile.x - p.x,
    dy = tile.y - p.y,
    near = Math.abs(dx) + Math.abs(dy);
  if (aim) {
    const toward = toDirection(dx, dy);
    if (toward) direction(...toward);
    return;
  }
  const feature = run.features.some(
    (f) => !f.used && f.x === tile.x && f.y === tile.y,
  );
  if ((!near && distance(run.stairs, p) === 0) || (feature && near <= 1))
    action({ type: "interact", x: tile.x, y: tile.y });
  else if (near === 1) direction(dx, dy);
  else if (near) walkTo(tile);
}
let touch = null;
$("gameCanvas").addEventListener("pointerdown", (e) => {
  if (!run || !e.isPrimary || e.button) return;
  touch = { x: e.clientX, y: e.clientY, id: e.pointerId };
  // Press and hold names a monster and its ability instead of moving.
  if (e.pointerType !== "mouse")
    touch.hold = setTimeout(() => {
      stopWalk();
      renderer.inspect(e);
      touch = null;
    }, 420);
});
$("gameCanvas").addEventListener("pointermove", (e) => {
  if (touch && Math.hypot(e.clientX - touch.x, e.clientY - touch.y) > 14)
    clearTimeout(touch.hold);
});
$("gameCanvas").addEventListener("contextmenu", (e) => e.preventDefault());
$("gameCanvas").addEventListener("pointercancel", () => {
  clearTimeout(touch?.hold);
  touch = null;
});
$("gameCanvas").addEventListener("pointerup", (e) => {
  if (!run || !touch || touch.id !== e.pointerId) return;
  const dx = e.clientX - touch.x,
    dy = e.clientY - touch.y,
    walking = walk;
  clearTimeout(touch.hold);
  touch = null;
  stopWalk();
  if (Math.hypot(dx, dy) > 24) direction(...toDirection(dx, dy));
  else if (!walking) tap(renderer.tileAt(e));
});
function action(value) {
  if (!run || $("inventory-screen").open || $("choice-screen").open) return;
  sound.unlock();
  act(run, value);
  update();
}
function direction(dx, dy) {
  stopWalk();
  const type = aim || "move";
  aim = null;
  action({ type, dx, dy });
}
function ability() {
  if (!run) return;
  stopWalk();
  if (["Mage", "Rogue"].includes(run.player.class)) {
    aim = aim === "ability" ? null : "ability";
    update();
  } else action({ type: "ability" });
}
function power() {
  if (!run) return;
  stopWalk();
  const p = run.player;
  // Aiming only starts once the ability is ready; otherwise the log says why.
  if (CLASSES[p.class].power.aim && p.level >= POWER_LEVEL && !p.cooldown2) {
    aim = aim === "power" ? null : "power";
    update();
  } else action({ type: "power" });
}
function inventory() {
  if (!run || run.status !== "playing" || $("choice-screen").open) return;
  if ($("inventory-screen").open) {
    $("inventory-screen").close();
    (lastFocus || $("gameCanvas")).focus({ preventScroll: true });
    return;
  }
  aim = null;
  lastFocus = document.activeElement;
  const p = run.player,
    st = stats(run);
  $("equipment-list").replaceChildren();
  for (const [slot, id] of Object.entries(p.equipment)) {
    const el = document.createElement("div"),
      label = document.createElement("small");
    label.textContent = slot;
    el.append(label, document.createTextNode(id ? ITEMS[id].name : "None"));
    if (id) el.prepend(picture(id));
    if (ITEMS[id]?.rare) el.className = "rare";
    $("equipment-list").append(el);
  }
  $("inv-stats-panel").textContent =
    `ATK ${st.attack} · DEF ${st.defense} · HP ${p.hp}/${st.maxHp} · Reach ${st.reach}\n${p.perks.length ? "Perks: " + perkSummary(p.perks) : "Choose perks at even levels."}`;
  const list = $("backpack-list");
  list.replaceChildren();
  if (!p.inventory.length) list.textContent = "Your pack is empty.";
  p.inventory.forEach((id, index) => {
    const item = ITEMS[id],
      row = document.createElement("div");
    row.className = "item-row";
    const useButton = button(
        `${item.heal ? "Drink" : "Equip"} ${item.name}`,
        () => inventoryAction({ type: "use", index }),
      ),
      desc = document.createElement("small");
    const old = ITEMS[p.equipment[item.type]] || {},
      comparison = item.heal
        ? ""
        : ["attack", "defense", "maxHp"]
            .map((k) => {
              const delta = (item[k] || 0) - (old[k] || 0);
              return delta
                ? `${delta > 0 ? "+" : ""}${delta} ${k === "maxHp" ? "max HP" : k}`
                : "";
            })
            .filter(Boolean)
            .join(" · ");
    desc.textContent = `${item.description}${item.heal && p.class === "Priest" ? " Priest blessing: +4 HP." : ""}${comparison ? " Compared with equipped: " + comparison : ""}`;
    useButton.append(desc);
    useButton.prepend(picture(id));
    if (item.rare) useButton.className = "rare";
    row.append(
      useButton,
      button("Drop", () => inventoryAction({ type: "drop", index })),
    );
    list.append(row);
  });
  $("inventory-screen").showModal();
}
function inventoryAction(value) {
  $("inventory-screen").close();
  action(value);
  if (!ended && !$("choice-screen").open)
    $("gameCanvas").focus({ preventScroll: true });
}
window.toggleInventory = inventory;
$("inventory-btn").addEventListener("click", inventory);
$("close-inventory").addEventListener("click", inventory);
$("ability-btn").addEventListener("click", ability);
$("power-btn").addEventListener("click", power);
$("reach-btn").addEventListener("click", () => {
  aim = aim === "reach" ? null : "reach";
  update();
});
$("interact-btn").addEventListener("click", () => action({ type: "interact" }));
$("potion-btn").addEventListener("click", () => action({ type: "potion" }));
$("wait-btn").addEventListener("click", () => action({ type: "wait" }));
for (const b of document.querySelectorAll("[data-dir]"))
  b.addEventListener("click", () =>
    direction(...b.dataset.dir.split(",").map(Number)),
  );
const directions = {
  ArrowUp: [0, -1],
  w: [0, -1],
  ArrowDown: [0, 1],
  s: [0, 1],
  ArrowLeft: [-1, 0],
  a: [-1, 0],
  ArrowRight: [1, 0],
  d: [1, 0],
};
// After a mouse click the keyboard goes back to the dungeon, so Space waits
// instead of pressing the same button again.
$("adventure").addEventListener("click", (e) => {
  if (
    e.detail &&
    run?.status === "playing" &&
    e.target.closest("button") &&
    !document.querySelector("dialog[open]")
  )
    $("gameCanvas").focus({ preventScroll: true });
});
let heldAt = 0;
document.addEventListener("keydown", (e) => {
  if (
    !run ||
    run.status !== "playing" ||
    e.target.matches("input") ||
    e.ctrlKey ||
    e.altKey ||
    e.metaKey
  )
    return;
  if ($("choice-screen").open) {
    if (/^[1-9]$/.test(e.key)) {
      e.preventDefault();
      $("choice-options")
        .querySelectorAll("button")
        [Number(e.key) - 1]?.click();
    }
    return;
  }
  const k = keyName(e);
  if ($("inventory-screen").open) {
    if (k === "i") {
      e.preventDefault();
      inventory();
    }
    return;
  }
  if (e.repeat) {
    if (!directions[k] && k !== " ") return;
    e.preventDefault();
    // Holding a direction walks on while nothing is in the way or in sight.
    if (
      directions[k] &&
      !aim &&
      e.timeStamp - heldAt > 110 &&
      easyStep(run, ...directions[k])
    ) {
      heldAt = e.timeStamp;
      direction(...directions[k]);
    }
    return;
  }
  heldAt = e.timeStamp;
  if (k === "Escape") {
    aim = null;
    update();
    return;
  }
  if (directions[k]) {
    e.preventDefault();
    direction(...directions[k]);
    return;
  }
  const commands = {
    q: ability,
    r: power,
    f: () => {
      aim = aim === "reach" ? null : "reach";
      update();
    },
    e: () => action({ type: "interact" }),
    h: () => action({ type: "potion" }),
    i: inventory,
    " ": () => action({ type: "wait" }),
  };
  if (commands[k]) {
    if (k === " " && e.target.tagName === "BUTTON") return;
    e.preventDefault();
    commands[k]();
  }
});
document.addEventListener("visibilitychange", () => {
  sound.setActive(!document.hidden);
  if (document.hidden) save();
});
window.addEventListener("pagehide", save);
for (const c of document.querySelectorAll("canvas[data-hero]"))
  show(c, paintPortrait(c.dataset.hero, 168));
function splash() {
  const box = $("splash-art").getBoundingClientRect();
  if (box.width) paintSplash($("splash-art"), box.width, box.height);
}
new ResizeObserver(splash).observe($("splash-art").parentElement);
syncSound();
refreshMenu();
