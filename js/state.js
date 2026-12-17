/* stats, time passing, mood and saving (localStorage). */
import { TIME_SPEED, DECAY_PER_HOUR, SLEEP, OFFLINE, START } from './config.js';

const SAVE_KEY = 'jake-virtual-pet-v1';
export const STAT_KEYS = ['hunger', 'fun', 'sleep', 'discipline', 'love'];

export const clamp = v => Math.max(0, Math.min(100, v));

function freshState() {
  return {
    name: '',
    stats: { ...START.stats },
    needs: { ...START.needs },
    sick: false,
    asleep: false,
    mischief: false,
    snacks: [],          // timestamps of recent snacks
    sound: true,
    savedAt: Date.now()
  };
}

export let state = freshState();
let erased = false;

/* Loads the save and applies the time spent away. */
export function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (saved && typeof saved.name === 'string') {
      const base = freshState();
      state = { ...base, ...saved, stats: { ...base.stats, ...saved.stats }, needs: { ...base.needs, ...saved.needs } };
      const hours = Math.min(OFFLINE.maxHours, Math.max(0, Date.now() - state.savedAt) / 3.6e6);
      tick(hours, OFFLINE.floor);
    }
  } catch { /* storage blocked or damaged save: start fresh */ }
}

export function save() {
  if (erased) return;
  state.savedAt = Date.now();
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch { /* private mode */ }
}

export function erase() {
  erased = true;
  try { localStorage.removeItem(SAVE_KEY); } catch { /* ignore */ }
}

/* Lets `hours` go by. `floor` protects stats while you are away. */
export function tick(hours, floor = 0) {
  const h = hours * TIME_SPEED;
  const slow = state.asleep ? SLEEP.decayFactor : 1;
  for (const group of [state.stats, state.needs]) {
    for (const key in group) {
      if (key === 'sleep' && state.asleep) { group.sleep = clamp(group.sleep + SLEEP.gainPerHour * h); continue; }
      const next = group[key] - DECAY_PER_HOUR[key] * h * slow;
      group[key] = clamp(Math.max(next, Math.min(group[key], floor)));
    }
  }
}

/* Adds points; returns the new value. */
export function change(key, amount) {
  const group = key in state.stats ? state.stats : state.needs;
  group[key] = clamp(group[key] + amount);
  return group[key];
}

/* The emptier the bar, the more an action helps. */
export function needBonus(value) {
  return Math.max(0.2, Math.min(1, (100 - value) / 60));
}

export function mood() {
  const { stats: s, needs: n } = state;
  if (state.asleep) return 'sleeping';
  if (state.sick) return 'sick';
  if (s.hunger < 30) return 'hungry';
  if (s.sleep < 30) return 'tired';
  if (n.hygiene < 25) return 'dirty';
  if (s.love < 30) return 'lonely';
  if (s.fun < 30) return 'bored';
  return (s.hunger + s.fun + s.sleep + s.love) / 4 > 68 ? 'happy' : 'neutral';
}
