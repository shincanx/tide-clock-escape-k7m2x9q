// state.js — the whole game state in one object, plus the item catalogue.
// Puzzle answers live in puzzles.js; this file only remembers what happened.

export const ITEMS = {
  tideCard: { name: "Tide card", icon: "icon-card" },
  oilCan: { name: "Oil can", icon: "icon-oil" },
  crank: { name: "Crank handle", icon: "icon-crank" },
  brassKey: { name: "Brass key", icon: "icon-key" },
  keeperNote: { name: "Keeper's note", icon: "icon-note" },
};

export function freshState() {
  return {
    inventory: [],          // item ids, in the order they were found
    selected: null,         // inventory item currently in hand
    deskSearched: false,    // drawer opened, oil can revealed
    cabinetOpen: false,     // lock 1 solved
    crankOiled: false,      // rusty crank made usable
    crankInserted: false,   // crank seated in the grandfather clock
    clockOpen: false,       // lock 2 solved, brass key + note revealed
    deadboltTurned: false,  // brass key used on the door
    doorOpen: false,        // lock 3 solved — escaped
    dials: [0, 0, 0],       // cabinet dial wheels
    clockMinutes: 12 * 60,  // grandfather clock starts at 12:00
    keypadEntry: "",        // digits typed on the door keypad
    moves: 0,
    hintsUsed: 0,
    hintTier: {},           // stage id -> how many hints shown for it
    startedAt: null,        // first interaction starts the clock
    finishedAt: null,
    soundOn: true,
  };
}

// Which puzzle the player is currently working on; drives objective + hints.
export function currentStage(state) {
  if (state.doorOpen) return "escaped";
  if (!state.cabinetOpen) return "cabinet";
  if (!state.crankOiled && !state.crankInserted) return "oilCrank";
  if (!state.clockOpen) return "clock";
  if (!state.deadboltTurned) return "deadbolt";
  return "keypad";
}

export const OBJECTIVES = {
  cabinet: "Find a way into the tool cabinet.",
  oilCrank: "The crank is rusted stiff. Free it up.",
  clock: "Wind the grandfather clock and set it true.",
  deadbolt: "Use what the clock gave you on the door.",
  keypad: "One last code. The room has been showing it all along.",
  escaped: "Out, before the tide takes the workshop.",
};

export function hasItem(state, itemId) {
  return state.inventory.includes(itemId);
}

export function giveItem(state, itemId) {
  if (!hasItem(state, itemId)) state.inventory.push(itemId);
}

export function elapsedSeconds(state, now = Date.now()) {
  if (!state.startedAt) return 0;
  const end = state.finishedAt ?? now;
  return Math.max(0, Math.floor((end - state.startedAt) / 1000));
}

export function formatClock(totalSeconds) {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function formatTimeOfDay(totalMinutes) {
  const wrapped = ((totalMinutes % (24 * 60)) + 24 * 60) % (24 * 60);
  const h24 = Math.floor(wrapped / 60);
  const m = wrapped % 60;
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, "0")}`;
}
