/* starts the game and connects all the pieces */

import { ROOM_COLORS, REMINDERS, IDLE_TALK, TIME_SPEED } from './config.js';
import { state, load, save, erase, tick, change, mood } from './state.js';
import { line } from './dialogue.js';
import { speech, unlockAudio } from './speech.js';
import { createActions } from './actions.js';
import { createMenu } from './menu.js';
import { Jake } from './jake.js';

const $ = s => document.querySelector(s);
const room = $('#room');
const nameScreen = $('#name-screen');
const nameInput = $('#name-input');
const game = $('#game');
const toast = $('#toast');

let started = false;

/* ---------- room ---------- */
room.style.setProperty('--wall', ROOM_COLORS[Math.floor(Math.random() * ROOM_COLORS.length)]);
const hour = new Date().getHours();
room.classList.toggle('night', hour >= 19 || hour < 7);

/* ---------- Jake's 3D model ---------- */
load();
let jake = new Jake($('#jake-canvas'));
speech.onTalking = v => jake.setTalking(v);

async function loadJake() {
  const loading = $('#loading'), error = $('#load-error');
  loading.hidden = false;
  error.hidden = true;
  room.classList.remove('fallback');
  try {
    await jake.load(p => { loading.textContent = `Jake is getting ready… ${p}%`; });
    jake.setSleeping(state.asleep);
  } catch (err) {
    console.error('Could not load Jake:', err);
    room.classList.add('fallback');   // shows a simple drawn face instead
    error.hidden = false;
  }
  loading.hidden = true;
}
$('#retry').onclick = loadJake;
loadJake();

/* ---------- menu & actions ---------- */
let menu;
const actions = createActions(jake, () => refresh());

menu = createMenu(name => {
  if (name === 'rename') return askName(true);
  if (name === 'sound') { state.sound = !state.sound; save(); return menu.render(); }
  if (name === 'reset') {
    if (confirm('Start a brand new game? Your progress will be erased.')) { erase(); location.reload(); }
    return;
  }
  actions[name]?.();
});

/* Updates everything that depends on the state. */
let wasAsleep = state.asleep;
function refresh() {
  room.classList.toggle('asleep', state.asleep);
  room.classList.toggle('messy', state.needs.room < 40);
  room.classList.toggle('very-messy', state.needs.room < 20);
  room.classList.toggle('grubby', state.needs.hygiene < 25);
  jake.setMood(mood());
  if (wasAsleep !== state.asleep) { wasAsleep = state.asleep; menu.render(); } // Sleep <-> Wake up
  menu.update();
}

/* ---------- name screen ---------- */
function askName(renaming = false) {
  $('#name-title').textContent = "What's your name ?";
  $('#name-cancel').hidden = !renaming;
  nameInput.value = renaming ? state.name : '';
  nameScreen.hidden = false;
  game.inert = true;              // the game cannot be used until confirmed
  nameInput.focus();
}
function closeName() {
  nameScreen.hidden = true;
  game.inert = false;
}
$('#name-cancel').onclick = closeName;
$('#name-form').addEventListener('submit', e => {
  e.preventDefault();
  const name = nameInput.value.trim();
  if (!name) { nameInput.focus(); return; }
  const renaming = started;
  state.name = name;
  save();
  unlockAudio();
  closeName();
  if (renaming) { speech.say(line('renamed', state.name)); jake.play('happy'); }
  else start('welcome');
});

/* ---------- game loop ---------- */
let lastTick = Date.now();
let nextTalk = 0;
let lastReminder = 0;
const reminded = {};
const talkDelay = () => (IDLE_TALK.min + Math.random() * (IDLE_TALK.max - IDLE_TALK.min)) * 1000;

function start(greeting) {
  started = true;
  lastTick = Date.now();
  nextTalk = Date.now() + talkDelay();
  lastReminder = Date.now() - REMINDERS.gapSeconds * 1000 + 15000; // first reminder after 15 s at the earliest
  if (!state.asleep) { speech.say(line(greeting, state.name)); jake.play('happy'); }
  setInterval(step, 1000);
  refresh();
}

function step() {
  const now = Date.now();
  const hours = (now - lastTick) / 3.6e6;
  lastTick = now;
  tick(hours);

  /* wakes up by himself when fully rested */
  if (state.asleep && state.stats.sleep >= 100) {
    state.asleep = false;
    jake.setSleeping(false);
    jake.play('happy');
    speech.say(line('wake', state.name));
  }

  /* toilet accident */
  if (!state.asleep && state.needs.bladder <= 0) {
    change('bladder', 100);
    change('hygiene', -35);
    change('room', -20);
    jake.play('sad');
    speech.say(line('accident', state.name));
  }

  /* neglected for too long: may catch a little cold (about once per 20 min) */
  const neglected = state.stats.hunger < 10 || state.needs.hygiene < 10;
  if (neglected && !state.sick && Math.random() < hours * TIME_SPEED * 3) state.sick = true;

  if (!remind(now)) chatter(now);
  refresh();
  if (Math.floor(now / 1000) % 5 === 0) save();
}

/* Reminders come from real values only. */
function remind(now) {
  if (state.asleep || speech.busy || document.hidden || !nameScreen.hidden) return false;
  if (now - lastReminder < REMINDERS.gapSeconds * 1000) return false;
  const values = { ...state.needs, ...state.stats };
  delete values.discipline;                    // nothing to ask for here
  const due = Object.entries(values)
    .filter(([, v]) => v < REMINDERS.threshold)
    .sort((a, b) => a[1] - b[1])
    .map(([k]) => k);
  if (state.sick) due.unshift('sick');
  const key = due.find(k => !reminded[k] || now - reminded[k] > REMINDERS.repeatSeconds * 1000);
  if (!key) return false;

  reminded[key] = lastReminder = now;
  const message = line(`remind_${key}`, state.name);
  speech.say(message, { stay: 6000 });
  toast.textContent = 'Jake needs you!';
  toast.hidden = false;
  setTimeout(() => { toast.hidden = true; }, 4000);
  return true;
}

/* Jake talks on his own. */
function chatter(now) {
  if (now < nextTalk || speech.busy || !nameScreen.hidden) return;
  nextTalk = now + talkDelay();

  // low discipline = more mischief
  if (!state.asleep && !state.mischief && Math.random() < (100 - state.stats.discipline) / 350) {
    state.mischief = true;
    jake.play('cheeky');
    speech.say(line('mischief', state.name), { stay: 7000 });
    return;
  }
  state.mischief = false;
  speech.say(line(mood(), state.name));
  if (!state.asleep && mood() === 'happy') jake.play('happy');
}

/* ---------- console buttons & keyboard ---------- */
const press = {
  up: () => menu.move(-1),
  down: () => menu.move(1),
  left: () => menu.switch(-1),
  right: () => menu.switch(1),
  a: () => menu.confirm(),
  b: () => { speech.hide(); menu.open('stats'); },
  x: () => actions.talk(),
  y: () => actions.pet(),
  start: () => menu.open('stats'),
  select: () => menu.open('settings')
};
document.querySelectorAll('[data-press]').forEach(btn => {
  btn.onclick = () => press[btn.dataset.press]();
});

const KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Escape: 'b' };
addEventListener('keydown', e => {
  if (!nameScreen.hidden) return;
  if (KEYS[e.key]) { e.preventDefault(); press[KEYS[e.key]](); }
});

/* petting by clicking on Jake */
$('#jake-canvas').addEventListener('click', () => actions.pet());

addEventListener('pointerdown', unlockAudio);
addEventListener('pagehide', () => { if (started) save(); });
document.addEventListener('visibilitychange', () => { if (started && document.hidden) save(); });

/* ---------- go ---------- */
refresh();
if (state.name) { closeName(); start('welcomeBack'); }
else askName();
