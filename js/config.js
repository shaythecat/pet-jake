/* lots of tweaks happen here */

/* Time multiplier. 1 = real time. Set 60 to test (1 second = 1 minute). */
export const TIME_SPEED = 1;

/* Points (out of 100) lost per HOUR while Jake is awake. */
export const DECAY_PER_HOUR = {
  // the five stats (100 = great)
  hunger: 12,      // 100 = full tummy
  fun: 14,
  sleep: 7,        // 100 = well rested
  discipline: 3,
  love: 5,
  // hidden needs, shown as small chips under the stats
  hygiene: 6,      // bath
  teeth: 8,        // brush teeth
  bladder: 18,     // toilet (100 = comfortable)
  room: 8          // tidy room
};

export const SLEEP = {
  gainPerHour: 40,        // energy recovered while sleeping
  decayFactor: 0.35       // everything else drops more slowly at night
};

/* While the game is closed (forgiving on purpose). */
export const OFFLINE = {
  maxHours: 12,           // time away is never counted beyond this
  floor: 18               // being away never drops a stat below this
};

/* Starting values for a new game. */
export const START = {
  stats: { hunger: 65, fun: 60, sleep: 80, discipline: 50, love: 55 },
  needs: { hygiene: 75, teeth: 70, bladder: 70, room: 70 }
};

/* Reminders: based on real values, never spammed. */
export const REMINDERS = {
  threshold: 30,          // remind when a value is below this
  gapSeconds: 100,        // minimum time between two reminders
  repeatSeconds: 360      // minimum time before repeating the same one
};

/* Jake speaking on his own: random delay between min and max (seconds). */
export const IDLE_TALK = { min: 30, max: 65 };

/* Text speed (milliseconds per letter) and how long a bubble stays. */
export const TEXT = { letterMs: 28, stayMs: 4200 };

/* Soft bedroom colors, one is picked at random on every visit. */
export const ROOM_COLORS = [
  '#cfe8d5', // mint
  '#d6e4f7', // baby blue
  '#f8dbe2', // blush
  '#e6dcf5', // lavender
  '#fce8c3', // butter
  '#ffdcc7', // peach
  '#d4eeee'  // aqua
];

/* How Jake is framed (model units ≈ metres). */
export const CAMERA = {
  centerY: 1.69,          // bigger = camera looks higher
  height: 0.64,           // bigger = zoomed out (more body visible)
  armsDown: 0.55          // lowers the arms from the model's A-pose (radians)
};

/* Animation strength. Bigger = more expressive. */
export const ANIM = {
  blinkEvery: [2.2, 5.5], // seconds
  lookEvery: [3, 7],      // seconds between glances
  lookAmount: 0.24,       // head turn (radians)
  smileEvery: [7, 15],    // seconds
  smileLift: 0.007,       // mouth corners up (model units)
  smileWide: 0.0045,      // mouth corners out
  lidClose: 0.5           // eyelid rotation for fully closed eyes
};
