// render.js — paints the room, HUD and inventory from state.
// It never decides anything; main.js owns the rules and calls renderAll.

import { ITEMS, OBJECTIVES, currentStage, elapsedSeconds, formatClock, formatTimeOfDay } from "./state.js";

export const els = {};
const IDS = [
  "stage", "objective-text", "timer", "moves", "hint-count", "message",
  "inventory", "cabinet", "desk", "grandfather", "door", "water",
  "lock1-state", "lock2-state", "lock3-state", "gf-hour", "gf-minute",
  "gf-time", "panel-backdrop", "panel", "panel-kicker", "panel-title",
  "panel-body", "panel-message", "ending", "ending-stats",
];

export function collectElements() {
  for (const id of IDS) els[id] = document.getElementById(id);
  return els;
}

export function say(text) {
  els.message.textContent = text;
}

function setLockBadge(el, open, openText = "OPEN") {
  el.textContent = open ? openText : "LOCKED";
  el.classList.toggle("open", open);
}

export function renderRoom(state) {
  els.cabinet.classList.toggle("open", state.cabinetOpen);
  els.desk.classList.toggle("searched", state.deskSearched);
  els.grandfather.classList.toggle("open", state.clockOpen);
  els.grandfather.classList.toggle("cranked", state.crankInserted);
  els.door.classList.toggle("unbolted", state.deadboltTurned);
  els.door.classList.toggle("open", state.doorOpen);
  setLockBadge(els["lock1-state"], state.cabinetOpen);
  setLockBadge(els["lock2-state"], state.clockOpen);
  setLockBadge(els["lock3-state"], state.doorOpen, "ESCAPED");

  // Grandfather hands follow the time the player has set.
  const minutes = state.clockMinutes;
  els["gf-minute"].style.transform = `rotate(${(minutes % 60) * 6}deg)`;
  els["gf-hour"].style.transform = `rotate(${((minutes / 60) % 12) * 30}deg)`;
  els["gf-time"].textContent = formatTimeOfDay(minutes);

  // The flood rises a little with every lock opened — pressure, not a timer.
  const locksOpen = [state.cabinetOpen, state.clockOpen, state.doorOpen]
    .filter(Boolean).length;
  els.water.style.height = `${86 + locksOpen * 13}px`;
}

export function renderHud(state) {
  els["objective-text"].textContent = OBJECTIVES[currentStage(state)];
  els.timer.textContent = formatClock(elapsedSeconds(state));
  els.moves.textContent = String(state.moves);
  els["hint-count"].textContent = state.hintsUsed ? `(${state.hintsUsed})` : "";
}

const SLOT_COUNT = 5;

export function renderInventory(state, onSlotClick) {
  const bar = els.inventory;
  bar.replaceChildren();
  for (let i = 0; i < SLOT_COUNT; i++) {
    const itemId = state.inventory[i];
    const slot = document.createElement("button");
    slot.type = "button";
    slot.className = "slot";
    if (!itemId) {
      slot.setAttribute("aria-label", "Empty inventory slot");
      slot.disabled = true;
      bar.append(slot);
      continue;
    }
    const item = ITEMS[itemId];
    slot.classList.add("filled");
    slot.classList.toggle("selected", state.selected === itemId);
    slot.dataset.item = itemId;
    slot.setAttribute("aria-label", `${item.name}${state.selected === itemId ? ", in hand" : ""}`);
    slot.innerHTML = `<svg aria-hidden="true"><use href="#${item.icon}"/></svg><small>${item.name}</small>`;
    if (itemId === "crank") {
      const badge = document.createElement("span");
      badge.className = "slot-state" + (state.crankOiled ? " good" : "");
      badge.textContent = state.crankOiled ? "OILED" : "RUSTY";
      slot.append(badge);
    }
    slot.addEventListener("click", () => onSlotClick(itemId));
    bar.append(slot);
  }
}

export function renderAll(state, onSlotClick) {
  renderRoom(state);
  renderHud(state);
  renderInventory(state, onSlotClick);
}

// ---- inspect panels -------------------------------------------------------

export function openPanel({ kicker, title, bodyHtml, message = "" }) {
  els["panel-kicker"].textContent = kicker;
  els["panel-title"].textContent = title;
  els["panel-body"].innerHTML = bodyHtml;
  els["panel-message"].textContent = message;
  els["panel-backdrop"].hidden = false;
  const first = els["panel-body"].querySelector("button");
  if (first) first.focus();
}

export function closePanel() {
  els["panel-backdrop"].hidden = true;
  els["panel-body"].replaceChildren();
}

export function panelSay(text) {
  els["panel-message"].textContent = text;
}

export function shakePanel() {
  els.panel.classList.remove("shake");
  void els.panel.offsetWidth; // restart the animation
  els.panel.classList.add("shake");
}

export function showEnding(state) {
  const stats = [
    ["TIME", formatClock(elapsedSeconds(state))],
    ["MOVES", String(state.moves)],
    ["HINTS", String(state.hintsUsed)],
    ["LOCKS", "3 / 3"],
  ];
  els["ending-stats"].innerHTML = stats
    .map(([label, value]) => `<div><span>${label}</span><strong>${value}</strong></div>`)
    .join("");
  els.ending.hidden = false;
}

// Scale the fixed 1280x720 stage to whatever window it is given.
export function fitStage() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  els.stage.style.transform = `translate(-50%, -50%) scale(${scale})`;
}
