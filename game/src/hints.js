// hints.js — three tiers per stage: a nudge, a pointer, then the answer.
// A hint is only ever offered, never pushed; the room stalls, the player asks.

export const HINTS = {
  cabinet: [
    "The cabinet wants three numbers. Somewhere in this room, three numbers are already written down together.",
    "Read the tide poster — and the card on the desk. One line is circled in red, twice over.",
    "High tide is 7:42. Set the cabinet dials to 7, 4, 2.",
  ],
  oilCrank: [
    "Rust is the only thing between that crank and the clock. What in this room defeats rust?",
    "Search the desk drawer. Then click the oil can, and click the crank with it in hand.",
    "Take the oil can from the desk, select it in your inventory, then click the crank handle.",
  ],
  clock: [
    "The grandfather clock needs winding first, then setting. Set it to a time this room already knows.",
    "Every stopped clock here is a witness, but only one time is written on a plaque. Seat the oiled crank, then match it.",
    "Click the grandfather clock to seat the crank, set the hands to 11:47, and wind.",
  ],
  deadbolt: [
    "The clock case gave you two things. One of them is made of brass and shaped like an answer.",
    "Select the brass key in your inventory, then click the door.",
    "Brass key in hand, click the door to turn the deadbolt. Then the keypad wakes.",
  ],
  keypad: [
    "The keeper's note says the door believes the reflection. You have been standing in the clue since you arrived.",
    "The big clock says 11:47. Look at what the floodwater at your feet does to those numbers.",
    "Read 11:47 in reflection — backwards and upside down, it is 7411. Type that.",
  ],
  escaped: [
    "You are already out. The tide can have the workshop.",
    "Truly out. Play again and beat your time.",
    "Still out. The clocks approve.",
  ],
};

export function nextHint(state, stage) {
  const tiers = HINTS[stage] ?? HINTS.cabinet;
  const shown = state.hintTier[stage] ?? 0;
  const index = Math.min(shown, tiers.length - 1);
  state.hintTier[stage] = shown + 1;
  state.hintsUsed += 1;
  return tiers[index];
}
