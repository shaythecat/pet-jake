/* what every menu option does to Jake's stats and face */

import { state, change, needBonus, save } from './state.js';
import { line } from './dialogue.js';
import { speech } from './speech.js';
import { burst, offer, toothbrush, curtain } from './effects.js';

export function createActions(jake, refresh) {
  const say = (pool, options) => speech.say(line(pool, state.name), options);
  const react = (pool, gesture) => { say(pool); jake.play(gesture); };
  let busyUntil = 0;

  /* Wraps an action: blocks spam clicks and sleeping Jake. */
  const act = (run, { whileAsleep = false, ms = 1600 } = {}) => () => {
    if (Date.now() < busyUntil) return;
    if (state.asleep && !whileAsleep) return say('shh');
    busyUntil = Date.now() + ms;
    run();
    save();
    refresh();
  };

  const actions = {
    /* ---------- FEEDING ---------- */
    food: act(() => {
      const s = state.stats;
      if (s.hunger > 85) return react('foodFull', 'yuck');
      offer('🍙');
      const bonus = needBonus(s.hunger);
      change('hunger', 35 * bonus);
      change('love', 3 * bonus);
      change('bladder', -12);
      change('teeth', -6);
      react('food', 'eat');
    }, { ms: 2400 }),

    snack: act(() => {
      const now = Date.now();
      state.snacks = state.snacks.filter(t => now - t < 10 * 60000).concat(now);
      offer('🍪');
      change('teeth', -12);
      if (state.snacks.length > 3) {           // too many snacks in 10 minutes
        state.sick = true;
        change('discipline', -6);
        return react('snackTooMany', 'yuck');
      }
      change('hunger', 10 * needBonus(state.stats.hunger));
      change('fun', 8);
      react('snack', 'excited');
      burst('✨', 6);
    }, { ms: 2400 }),

    meds: act(() => {
      if (!state.sick) { change('love', -2); return react('medsNotSick', 'yuck'); }
      offer('💊');
      state.sick = false;
      change('love', 2);
      react('meds', 'yuck');
    }, { ms: 2400 }),

    /* ---------- CLEANING ---------- */
    bathe: act(() => {
      if (state.needs.hygiene > 90) return react('batheClean', 'surprised');
      burst('🫧', 22);
      change('hygiene', 100);
      change('fun', 4);
      react('bathe', 'wash');
    }, { ms: 3200 }),

    toilet: act(() => {
      if (state.needs.bladder > 80) return react('toiletNo', 'nod');
      curtain();
      change('bladder', 100);
      change('hygiene', -3);
      jake.play('relief');
      setTimeout(() => say('toilet'), 1500);
    }, { ms: 3000 }),

    brush: act(() => {
      if (state.needs.teeth > 90) return react('brushClean', 'happy');
      toothbrush();
      change('teeth', 100);
      change('discipline', 3);
      react('brush', 'brush');
      setTimeout(() => burst('✨', 7), 2200);
    }, { ms: 3000 }),

    room: act(() => {
      if (state.needs.room > 90) return react('roomClean', 'nod');
      change('room', 100);
      change('love', 3);
      burst('✨', 14);
      react('room', 'happy');
    }),

    /* ---------- CARE ---------- */
    discipline: act(() => {
      if (state.mischief) {                    // deserved: he learns
        state.mischief = false;
        change('discipline', 18);
        return react('disciplineGood', 'sad');
      }
      change('love', -7);                      // unfair: he is hurt
      change('discipline', 2);
      react('disciplineBad', 'sad');
    }),

    sleep: act(() => {
      if (state.stats.sleep > 85) return react('notTired', 'surprised');
      say('sleep');
      state.asleep = true;
      state.mischief = false;
      jake.setSleeping(true);
    }),

    wake: act(() => {
      state.asleep = false;
      jake.setSleeping(false);
      if (state.stats.sleep < 50) { change('love', -3); return react('wakeEarly', 'sad'); }
      react('wake', 'happy');
    }, { whileAsleep: true }),

    pet: act(() => {
      change('love', 10 * needBonus(state.stats.love));
      change('fun', 2);
      burst('💖', 9);
      react(state.stats.sleep < 30 ? 'petTired' : 'pet', 'love');
    }),

    talk: act(() => {
      change('love', 4 * needBonus(state.stats.love));
      change('fun', 4 * needBonus(state.stats.fun));
      // if he needs something, he sometimes tells you instead
      const { hunger, sleep } = state.stats;
      const pool = state.sick ? 'sick' : hunger < 30 ? 'hungry' : sleep < 30 ? 'tired' : 'talk';
      react(pool, pool === 'talk' ? 'nod' : 'sad');
    }),

    /* mini-game: guess which way Jake looks */
    play: act(() => {
      if (state.stats.sleep < 20 || state.sick) return react(state.sick ? 'sick' : 'playTired', 'sad');
      const guess = side => () => {
        const answer = Math.random() < 0.5 ? 'left' : 'right';
        jake.play(answer === 'left' ? 'lookLeft' : 'lookRight');
        setTimeout(() => {
          const won = side === answer;
          change('fun', won ? 22 : 14);
          change('sleep', -4);
          change('love', 3);
          react(won ? 'playWin' : 'playLose', won ? 'excited' : 'cheeky');
          if (won) burst('🎉', 10);
          save();
          refresh();
        }, 1300);
      };
      speech.say(line('playStart', state.name), {
        choices: [
        { label: '<img class="pix" src="assets/left.gif" alt=""> Left', run: guess('left') }, { label: 'Right <img class="pix" src="assets/right.gif" alt="">', run: guess('right') }
        ]
      });
    })
  };

  return actions;
}
