/* bottom screen, the five categories, their options and the stat bars. */

import { state, STAT_KEYS } from './state.js';

/* emoji -> assets, png/gif bc there's no way i'm redoing everything with favicons now */
const IMAGES = {
  '📊': 'stats.gif',
  '🍙': 'eat.gif',
  '🫧': 'bubbles.gif',
  '💗': 'heart.gif',
  '⚙️': 'settings.gif',
  '🍚': 'rice.gif',
  '🍪': 'snack.gif',
  '💊': 'pill.gif',
  '🛁': 'bath.gif',
  '🚽': 'toilet.gif',
  '🪥': 'toothbrush.gif',
  '🧹': 'clean.gif',
  '☝️': 'discipline.gif',
  '☀️': 'sun.gif',
  '🌙': 'sleep.gif',
  '🤚': 'hand.gif',
  '💬': 'talk.gif',
  '🎲': 'dog_play.gif',
  '✏️': 'pen.gif',
  '🔊': 'dog_soundon.gif',
  '🔇': 'dog_nosound.gif',
  '🗑️': 'trash.gif',
  '🎈': 'dog_fun.gif',
  '⭐': 'dog_discipline.gif',
  '❗': 'alert.gif',
  '🤒': 'dog_sick.gif',
  '💚': 'healthy.gif'
};

/* Add or rename menu entries here. `action` = a key in actions.js */
const CATEGORIES = [
  { id: 'stats', icon: '📊', label: 'STATS' },
  { id: 'feeding', icon: '🍙', label: 'FEED', options: () => [
    ['🍚', 'Food', 'food'], ['🍪', 'Snacks', 'snack'], ['💊', 'Meds', 'meds']] },
  { id: 'cleaning', icon: '🫧', label: 'CLEAN', options: () => [
    ['🛁', 'Bathe', 'bathe'], ['🚽', 'Use toilet', 'toilet'], ['🪥', 'Brush teeth', 'brush'], ['🧹', 'Clean room', 'room']] },
  { id: 'care', icon: '💗', label: 'CARE', options: () => [
    ['☝️', 'Discipline', 'discipline'],
    state.asleep ? ['☀️', 'Wake up', 'wake'] : ['🌙', 'Sleep', 'sleep'],
    ['🤚', 'Pet', 'pet'], ['💬', 'Talk to', 'talk'], ['🎲', 'Play', 'play']] },
  { id: 'settings', icon: '⚙️', label: 'MORE', options: () => [
    ['✏️', "Change my name", 'rename'],
    [state.sound ? '🔊' : '🔇', `Sound : ${state.sound ? 'on' : 'off'}`, 'sound'],
    ['🗑️', 'Start over', 'reset']] }
];

const STAT_INFO = {
  hunger: ['🍙', 'Hunger'], fun: ['🎈', 'Fun'], sleep: ['🌙', 'Sleep'],
  discipline: ['⭐', 'Discipline'], love: ['💗', 'Love']
};
const NEED_INFO = {
  hygiene: ['🛁', 'Body'], teeth: ['🪥', 'Teeth'], bladder: ['🚽', 'Toilet'], room: ['🧹', 'Room']
};

const tabs = document.querySelector('#tabs');
const panel = document.querySelector('#panel');
const el = (tag, props = {}) => Object.assign(document.createElement(tag), props);

/* Builds one picture, or falls back to the emoji if the file is missing. */
function pic(emoji) {
  const file = IMAGES[emoji];
  if (!file) return document.createTextNode(emoji);
  const img = el('img', { className: 'pix', src: `assets/${file}`, alt: '' });
  img.onerror = () => img.replaceWith(emoji);
  return img;
}

/* a <span> holding one picture */
function picBox(emoji, className) {
  const box = el('span', { className });
  box.append(pic(emoji));
  return box;
}

export function createMenu(run) {
  let category = 0;
  let cursor = 0;

  CATEGORIES.forEach((c, i) => {
    const b = el('button', { className: 'tab', type: 'button' });
    b.append(picBox(c.icon, 'tab-icon'), el('span', { textContent: c.label }));
    b.onclick = () => open(i);
    tabs.append(b);
  });

  function open(i) {
    category = (i + CATEGORIES.length) % CATEGORIES.length;
    cursor = 0;
    render();
  }

  function render() {
    [...tabs.children].forEach((t, i) => {
      t.classList.toggle('is-active', i === category);
      t.setAttribute('aria-pressed', i === category);
    });
    const current = CATEGORIES[category];
    panel.replaceChildren(current.id === 'stats' ? statsView() : optionsView(current.options()));
  }

  function optionsView(options) {
    const list = el('ul', { className: 'options' });
    options.forEach(([icon, label, action], i) => {
      const b = el('button', { type: 'button' });
      const name = el('span', { className: 'label' });
      // one <span> per letter gives the little wave on the selected line
      [...label].forEach((ch, n) => {
        const s = el('span', { textContent: ch === ' ' ? '\u00a0' : ch });
        s.style.transitionDelay = `${n * 0.015}s`;
        name.append(s);
      });
      b.append(picBox(icon, 'opt-icon'), name);
      b.setAttribute('aria-label', label);
      b.onpointerenter = () => select(i);
      b.onfocus = () => select(i);
      b.onclick = () => run(action);
      const li = el('li');
      li.append(b);
      list.append(li);
    });
    requestAnimationFrame(() => select(cursor));
    return list;
  }

  function select(i) {
    const buttons = panel.querySelectorAll('.options button');
    if (!buttons.length) return;
    cursor = (i + buttons.length) % buttons.length;
    buttons.forEach((b, n) => b.classList.toggle('active', n === cursor));
    buttons[cursor].scrollIntoView({ block: 'nearest' });
  }

  function statsView() {
    const wrap = el('div', { className: 'stats' });
    for (const key of STAT_KEYS) {
      const [icon, label] = STAT_INFO[key];
      const row = el('div', { className: 'stat' });
      row.dataset.key = key;
      const title = el('span');
      title.append(pic(icon), ` ${label}`);
      const bar = el('div', { className: 'bar' });
      bar.setAttribute('role', 'meter');
      bar.setAttribute('aria-label', label);
      bar.append(el('i'));
      row.append(title, bar, el('b'));
      wrap.append(row);
    }
    const chips = el('div', { className: 'chips' });
    for (const key in NEED_INFO) {
      const chip = el('span', { className: 'chip' });
      chip.dataset.need = key;
      chips.append(chip);
    }
    chips.append(el('span', { className: 'chip health' }));
    wrap.append(chips);
    fill(wrap);
    return wrap;
  }

  /* updates the bars without rebuilding them */
  function fill(root = panel) {
    root.querySelectorAll('.stat').forEach(row => {
      const v = Math.round(state.stats[row.dataset.key]);
      row.querySelector('i').style.width = `${v}%`;
      row.querySelector('.bar').setAttribute('aria-valuenow', v);
      row.querySelector('b').textContent = v;
      row.classList.toggle('low', v < 30);
    });

    root.querySelectorAll('[data-need]').forEach(chip => {
      const v = state.needs[chip.dataset.need];
      const mark = v < 30 ? '❗' : v < 60 ? '~' : '✓';
      chip.classList.toggle('low', v < 30);
      if (chip.dataset.mark === mark) return;   // redraw only on change, so GIFs don't restart
      chip.dataset.mark = mark;
      const [icon, label] = NEED_INFO[chip.dataset.need];
      chip.replaceChildren(pic(icon), ` ${label} `, pic(mark));
    });

    const health = root.querySelector('.health');
    if (health) {
      health.classList.toggle('low', state.sick);
      if (health.dataset.sick === String(state.sick)) return;
      health.dataset.sick = state.sick;
      if (state.sick) health.replaceChildren(pic('🤒'), ' Sick ', pic('❗'));
      else health.replaceChildren(pic('💚'), ' Healthy');
    }
  }

  render();

  return {
    render,
    update: () => fill(),
    open: id => open(CATEGORIES.findIndex(c => c.id === id)),
    /* used by the d-pad, A/B buttons and the keyboard */
    move: d => select(cursor + d),
    switch: d => open(category + d),
    confirm: () => panel.querySelectorAll('.options button')[cursor]?.click()
  };
}