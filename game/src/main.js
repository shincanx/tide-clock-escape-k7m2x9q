// main.js — wiring: clicks, panels, keyboard, timer, screenshot poses.
// The rules of each lock live in puzzles.js; this file runs the room.

import {
  freshState, currentStage, hasItem, giveItem, formatTimeOfDay,
} from "./state.js";
import {
  READINGS, checkCabinetDials, checkClockTime, checkKeypad, cabinetClicks,
} from "./puzzles.js";
import { nextHint } from "./hints.js";
import { sounds, setSoundOn, startAmbience } from "./audio.js";
import {
  els, collectElements, say, renderAll, renderHud, renderRoom,
  openPanel, closePanel, panelSay, shakePanel, showEnding, fitStage,
} from "./render.js";

let state = freshState();
collectElements();

function refresh() {
  renderAll(state, onInventoryClick);
}

function touch(countMove = true) {
  // First real interaction starts the clock and the rain. Turning a dial
  // wheel or tapping a keypad digit is part of one move, not a move itself.
  if (!state.startedAt) {
    state.startedAt = Date.now();
    startAmbience();
  }
  if (countMove) state.moves += 1;
  renderHud(state);
}

function readPanel(reading) {
  openPanel({
    kicker: reading.kicker,
    title: reading.title,
    bodyHtml: `
      <p class="panel-note">${reading.body}</p>
      <p class="panel-big-clue">${reading.clue}</p>
      <p class="panel-note">${reading.foot}</p>
      <button class="panel-action secondary" data-close type="button">Back to the room</button>`,
  });
  wirePanelClose();
}

function wirePanelClose() {
  els["panel-body"].querySelectorAll("[data-close]").forEach((button) =>
    button.addEventListener("click", () => { sounds.click(); closePanel(); }));
}

// ---- inventory ------------------------------------------------------------

function onInventoryClick(itemId) {
  touch();
  // Oil can in hand + crank clicked = the combine that links lock 1 to lock 2.
  if (state.selected === "oilCan" && itemId === "crank" && !state.crankOiled) {
    state.crankOiled = true;
    state.selected = null;
    sounds.oilSqueak();
    say("Oil, patience, a slow creak — the crank turns freely now. The grandfather clock is waiting.");
    refresh();
    return;
  }
  if (itemId === "tideCard") { sounds.click(); readPanel(READINGS.tideCard); return; }
  if (itemId === "keeperNote") { sounds.click(); readPanel(READINGS.keeperNote); return; }
  state.selected = state.selected === itemId ? null : itemId;
  sounds.click();
  const names = {
    oilCan: "Oil can in hand. What here is rusted stiff?",
    crank: state.crankOiled
      ? "Crank in hand, turning sweetly. The grandfather clock has a socket its size."
      : "The crank barely budges — rust has it. It needs oil before it needs a clock.",
    brassKey: "Brass key in hand. One door in this room is still locked.",
  };
  say(names[itemId] ?? "In hand.");
  refresh();
}

// ---- room hotspots --------------------------------------------------------

function onPoster() {
  touch();
  sounds.click();
  readPanel(READINGS.poster);
}

function onBigClock() {
  touch();
  sounds.click();
  readPanel(READINGS.bigClock);
}

function onDesk() {
  touch();
  if (!hasItem(state, "tideCard")) {
    giveItem(state, "tideCard");
    sounds.pickup();
    say("A tide card, damp and circled in red: HIGH TIDE 7:42. “Cabinet first, always.”");
    refresh();
    return;
  }
  if (!state.deskSearched) {
    state.deskSearched = true;
    giveItem(state, "oilCan");
    sounds.pickup();
    say("The drawer sticks, then gives: an oil can, still half full. Something rusty is about to lose.");
    refresh();
    return;
  }
  sounds.click();
  say("Pencils, gear teeth, a drowned notebook. Nothing else the water has spared.");
}

function onCabinet() {
  touch();
  if (state.cabinetOpen) {
    sounds.click();
    say(hasItem(state, "crank")
      ? "Empty shelves and the smell of machine oil. The cabinet has given what it had."
      : "Inside: a crank handle, rusted at the joint. You take it.");
    if (!hasItem(state, "crank")) { giveItem(state, "crank"); sounds.pickup(); }
    refresh();
    return;
  }
  openCabinetPanel();
}

function openCabinetPanel() {
  const dialsHtml = state.dials.map((digit, i) => `
    <div class="dial">
      <button type="button" data-dial="${i}" data-step="1" aria-label="Dial ${i + 1} up">▲</button>
      <div class="dial-value" id="dial-${i}">${digit}</div>
      <button type="button" data-dial="${i}" data-step="-1" aria-label="Dial ${i + 1} down">▼</button>
    </div>`).join("");
  openPanel({
    kicker: "LOCK 1 · THREE DIALS",
    title: "Tool cabinet",
    bodyHtml: `
      <p class="panel-note">A brass padlock with three number wheels. The keeper
      would not write the combination down — but the harbour board outside
      this door writes its numbers for everyone.</p>
      <div class="dial-row">${dialsHtml}</div>
      <button class="panel-action" id="try-cabinet" type="button">Pull the padlock</button>
      <button class="panel-action secondary" data-close type="button">Step back</button>`,
  });
  wirePanelClose();
  els["panel-body"].querySelectorAll("[data-dial]").forEach((button) =>
    button.addEventListener("click", () => {
      touch(false);
      const i = Number(button.dataset.dial);
      const step = Number(button.dataset.step);
      state.dials[i] = (state.dials[i] + step + 10) % 10;
      document.getElementById(`dial-${i}`).textContent = String(state.dials[i]);
      sounds.dialTick();
    }));
  document.getElementById("try-cabinet").addEventListener("click", tryCabinet);
}

function tryCabinet() {
  touch();
  if (checkCabinetDials(state.dials)) {
    state.cabinetOpen = true;
    giveItem(state, "crank");
    sounds.padlockOpen();
    closePanel();
    say("7-4-2. The padlock drops into the floodwater with a splash. Inside: a crank handle, rusted stiff at the joint.");
    refresh();
    return;
  }
  sounds.denied();
  shakePanel();
  const clicks = cabinetClicks(state.dials);
  panelSay(clicks === 0
    ? "Not a wheel stirs. The combination is written somewhere in this room."
    : `The padlock clicks ${clicks} time${clicks > 1 ? "s" : ""} — ${clicks} wheel${clicks > 1 ? "s are" : " is"} already right.`);
}

function onGrandfather() {
  touch();
  if (state.clockOpen) {
    sounds.click();
    say("The pendulum swings steady now, keeping the flood's time. The case stands open and empty.");
    return;
  }
  if (!state.crankInserted) {
    if (hasItem(state, "crank") && state.crankOiled) {
      state.crankInserted = true;
      state.selected = null;
      sounds.crankTurn();
      say("The oiled crank seats into the socket with a satisfying clunk. Now set the hands true, and wind.");
      refresh();
      openClockPanel();
      return;
    }
    if (hasItem(state, "crank")) {
      sounds.denied();
      say("You force the rusty crank at the socket; it screeches and refuses. Oil first.");
      return;
    }
    sounds.click();
    say("A grandfather clock, silent, with an empty crank socket at its base. Its hands wait to be told the time.");
    return;
  }
  openClockPanel();
}

function openClockPanel() {
  openPanel({
    kicker: "LOCK 2 · SET THE CLOCK",
    title: "Grandfather clock",
    bodyHtml: `
      <p class="panel-note">The crank is seated. Set the hands to the time this
      room stopped — the hour every witness agrees on — then wind.</p>
      <div class="clock-setter">
        <div class="stepper">
          <button type="button" data-step="60">+1h</button><span>HOUR</span>
          <button type="button" data-step="-60">−1h</button>
        </div>
        <div class="clock-display" id="clock-display">${formatTimeOfDay(state.clockMinutes)}</div>
        <div class="stepper">
          <button type="button" data-step="1">+1m</button><span>MINUTE</span>
          <button type="button" data-step="-1">−1m</button>
        </div>
      </div>
      <button class="panel-action" id="wind-clock" type="button">Wind the clock</button>
      <button class="panel-action secondary" data-close type="button">Step back</button>`,
  });
  wirePanelClose();
  els["panel-body"].querySelectorAll("[data-step]").forEach((button) =>
    button.addEventListener("click", () => {
      touch(false);
      state.clockMinutes += Number(button.dataset.step);
      document.getElementById("clock-display").textContent =
        formatTimeOfDay(state.clockMinutes);
      renderRoom(state);
      sounds.dialTick();
    }));
  document.getElementById("wind-clock").addEventListener("click", windClock);
}

function windClock() {
  touch();
  sounds.crankTurn();
  if (!checkClockTime(state.clockMinutes)) {
    setTimeout(() => sounds.denied(), 420);
    shakePanel();
    panelSay(`The mechanism turns, considers ${formatTimeOfDay(state.clockMinutes)}, and declines. That is not the hour this room stopped.`);
    return;
  }
  state.clockOpen = true;
  giveItem(state, "brassKey");
  giveItem(state, "keeperNote");
  sounds.chime();
  closePanel();
  say("11:47 — the clock chimes three times and the case swings open: a brass key, and a note folded around it. “The door believes the reflection.”");
  refresh();
}

function onDoor() {
  touch();
  if (state.doorOpen) return;
  if (!state.deadboltTurned) {
    if (hasItem(state, "brassKey")) {
      state.deadboltTurned = true;
      state.selected = null;
      sounds.deadbolt();
      say("The brass key turns the deadbolt with a deep clunk. The keypad beside the knob wakes, green and patient.");
      refresh();
      openKeypadPanel();
      return;
    }
    sounds.denied();
    say("Bolted, and keypad-locked besides. The deadbolt wants a brass key; the keypad wants a number the room is hiding in plain sight.");
    return;
  }
  openKeypadPanel();
}

function openKeypadPanel() {
  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "C", "0", "⌫"];
  openPanel({
    kicker: "LOCK 3 · DOOR KEYPAD",
    title: "The door believes…",
    bodyHtml: `
      <p class="panel-note">Four digits. The keeper's note again: <em>the door
      believes the reflection.</em> The big clock says 11:47 — and the
      floodwater at your feet has been showing you its answer all along.</p>
      <div class="keypad-display" id="keypad-display">${state.keypadEntry.padEnd(4, "·")}</div>
      <div class="keypad-grid">
        ${keys.map((k) => `<button type="button" data-key="${k}">${k}</button>`).join("")}
      </div>
      <button class="panel-action" id="try-keypad" type="button">Enter</button>
      <button class="panel-action secondary" data-close type="button">Step back</button>`,
  });
  wirePanelClose();
  els["panel-body"].querySelectorAll("[data-key]").forEach((button) =>
    button.addEventListener("click", () => pressKeypad(button.dataset.key)));
  document.getElementById("try-keypad").addEventListener("click", tryKeypad);
}

function pressKeypad(key) {
  touch(false);
  sounds.keypadBeep();
  if (key === "C") state.keypadEntry = "";
  else if (key === "⌫") state.keypadEntry = state.keypadEntry.slice(0, -1);
  else if (state.keypadEntry.length < 4) state.keypadEntry += key;
  const display = document.getElementById("keypad-display");
  if (display) display.textContent = state.keypadEntry.padEnd(4, "·");
  if (state.keypadEntry.length === 4) tryKeypad();
}

function tryKeypad() {
  if (state.keypadEntry.length < 4) {
    panelSay("Four digits. The reflection is patient; the tide is not.");
    return;
  }
  if (checkKeypad(state.keypadEntry)) {
    state.doorOpen = true;
    state.finishedAt = Date.now();
    sounds.doorOpen();
    closePanel();
    say("7-4-1-1. The keypad sighs green, the door swings wide, and dawn comes in over the water.");
    refresh();
    setTimeout(() => showEnding(state), 900);
    return;
  }
  sounds.denied();
  shakePanel();
  panelSay(`${state.keypadEntry} — refused. Read the clock the way the water reads it: backwards, upside down.`);
  state.keypadEntry = "";
  const display = document.getElementById("keypad-display");
  if (display) display.textContent = "····";
}

// ---- chrome: hint, sound, keyboard, restart -------------------------------

function onHint() {
  touch();
  sounds.click();
  say(`Hint: ${nextHint(state, currentStage(state))}`);
  renderHud(state);
}

function wireChrome() {
  document.getElementById("poster").addEventListener("click", onPoster);
  document.getElementById("big-clock").addEventListener("click", onBigClock);
  document.getElementById("desk").addEventListener("click", onDesk);
  document.getElementById("cabinet").addEventListener("click", onCabinet);
  document.getElementById("grandfather").addEventListener("click", onGrandfather);
  document.getElementById("door").addEventListener("click", onDoor);
  document.getElementById("hint-button").addEventListener("click", onHint);
  const soundButton = document.getElementById("sound-button");
  soundButton.addEventListener("click", () => {
    state.soundOn = !state.soundOn;
    setSoundOn(state.soundOn);
    soundButton.textContent = state.soundOn ? "Sound on" : "Sound off";
    soundButton.setAttribute("aria-pressed", String(state.soundOn));
  });
  document.getElementById("panel-close").addEventListener("click", closePanel);
  els["panel-backdrop"].addEventListener("click", (event) => {
    if (event.target === els["panel-backdrop"]) closePanel();
  });
  document.getElementById("play-again").addEventListener("click", () => {
    state = freshState();
    els.ending.hidden = true;
    say("Rain on the roof. Water over your shoes. The tide is coming in — get out.");
    refresh();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") { closePanel(); return; }
    const panelOpen = !els["panel-backdrop"].hidden;
    if (panelOpen && document.getElementById("keypad-display")) {
      if (/^[0-9]$/.test(event.key)) pressKeypad(event.key);
      else if (event.key === "Backspace") pressKeypad("⌫");
      else if (event.key === "Enter") tryKeypad();
      return;
    }
    if (!panelOpen && (event.key === "h" || event.key === "H")) onHint();
  });
  window.addEventListener("resize", fitStage);
  setInterval(() => { if (state.startedAt && !state.finishedAt) renderHud(state); }, 500);
}

// ---- screenshot poses (?shot=cover|clock|keypad|end) -----------------------
// Deterministic mid-game states so the maker's screenshots show the room,
// its locks, the clue and the inventory exactly as a player meets them.

function applyShotPose(shot) {
  const now = Date.now();
  state.startedAt = now - 3 * 60 * 1000 - 24 * 1000;
  if (shot === "cover") {
    state.deskSearched = true;
    state.cabinetOpen = true;
    state.crankOiled = true;
    state.dials = [7, 4, 2];
    state.inventory = ["tideCard", "oilCan", "crank"];
    state.moves = 9;
    say("Lock 1 is open and the crank turns freely now. The grandfather clock is waiting for its hour.");
  } else if (shot === "clock") {
    state.deskSearched = true;
    state.cabinetOpen = true;
    state.crankOiled = true;
    state.crankInserted = true;
    state.clockMinutes = 11 * 60 + 47;
    state.inventory = ["tideCard", "oilCan", "crank"];
    state.moves = 14;
    say("The crank is seated. Set the hands to the hour this room stopped, and wind.");
    refresh();
    openClockPanel();
    return;
  } else if (shot === "keypad") {
    state.deskSearched = true;
    state.cabinetOpen = true;
    state.crankOiled = true;
    state.crankInserted = true;
    state.clockOpen = true;
    state.clockMinutes = 11 * 60 + 47;
    state.deadboltTurned = true;
    state.inventory = ["tideCard", "oilCan", "crank", "brassKey", "keeperNote"];
    state.keypadEntry = "74";
    state.moves = 21;
    say("Deadbolt turned. One code left — and the floodwater has been showing it all along.");
    refresh();
    openKeypadPanel();
    return;
  } else if (shot === "end") {
    state.deskSearched = true;
    state.cabinetOpen = true;
    state.crankOiled = true;
    state.crankInserted = true;
    state.clockOpen = true;
    state.clockMinutes = 11 * 60 + 47;
    state.deadboltTurned = true;
    state.doorOpen = true;
    state.inventory = ["tideCard", "oilCan", "crank", "brassKey", "keeperNote"];
    state.moves = 24;
    state.hintsUsed = 1;
    state.finishedAt = now;
    say("7-4-1-1. The door swings wide, and dawn comes in over the water.");
    refresh();
    showEnding(state);
    return;
  }
  refresh();
}

wireChrome();
fitStage();
const shot = new URLSearchParams(location.search).get("shot");
if (shot) applyShotPose(shot);
else refresh();
