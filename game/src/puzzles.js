// puzzles.js — the three chained locks and the clues that open them.
//
// The chain, in order:
//   Lock 1, cabinet dials: the tide poster circles HIGH 7:42, so 7-4-2.
//     Inside is a rusty crank handle. The desk drawer holds an oil can;
//     oiling the crank is the small link between lock 1 and lock 2.
//   Lock 2, grandfather clock: seat the oiled crank, then set the hands to
//     11:47 — the time every stopped clock in the room agrees on, written
//     on the big wall clock's plaque. The case chimes open: brass key and
//     the keeper's note ("the door believes the reflection").
//   Lock 3, door: the brass key turns the deadbolt, then the keypad wants
//     the big clock's time as the floodwater shows it — read in reflection,
//     11:47 becomes 7411. The clue was in plain sight, under your shoes.

export const CABINET_CODE = [7, 4, 2];
export const CLOCK_TARGET_MINUTES = 11 * 60 + 47;
export const KEYPAD_CODE = "7411";

export function checkCabinetDials(dials) {
  return dials.every((digit, i) => digit === CABINET_CODE[i]);
}

export function checkClockTime(totalMinutes) {
  const wrapped = ((totalMinutes % (24 * 60)) + 24 * 60) % (24 * 60);
  return wrapped === CLOCK_TARGET_MINUTES;
}

export function checkKeypad(entry) {
  return entry === KEYPAD_CODE;
}

// How close a wrong cabinet attempt feels, for feedback that teaches:
// the padlock clicks once per wheel that is already right.
export function cabinetClicks(dials) {
  return dials.filter((digit, i) => digit === CABINET_CODE[i]).length;
}

export const READINGS = {
  tideCard: {
    kicker: "FOUND ON THE DESK",
    title: "Tide card",
    body: "A harbour tide card, soft with damp. Someone has circled one line in red pencil, hard enough to tear the paper:",
    clue: "HIGH TIDE — 7:42",
    foot: "Underneath, in the same hand: “cabinet first, always.”",
  },
  poster: {
    kicker: "CLUE IN PLAIN SIGHT",
    title: "Tide table",
    body: "The harbour board, nailed crooked. High tide 7:42, low tide 1:18 — and the high line is circled in red, again and again, until the chalk squeaks.",
    clue: "HIGH 7:42 · LOW 1:18",
    foot: "“Mind the water, mind the hour.”",
  },
  keeperNote: {
    kicker: "INSIDE THE CLOCK CASE",
    title: "The keeper's note",
    body: "Folded around the brass key, in a careful hand:",
    clue: "“The door believes the reflection.”",
    foot: "Nothing else. The keeper trusted you to look down.",
  },
  bigClock: {
    kicker: "STOPPED AT THE FLOOD",
    title: "The big wall clock",
    body: "Its hands stopped the moment the water came in, and someone chalked the time on the plaque beneath so nobody would have to guess:",
    clue: "11:47",
    foot: "Below it, the floodwater holds the same numbers, upside down and wavering.",
  },
};
