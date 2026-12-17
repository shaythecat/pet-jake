/* cringe stuff. {name} is replaced by the player's name. */

export const LINES = {
  welcome: ["Nice to meet you, {name}! I'm Jake.", "Hi {name}! Take good care of me, okay?"],
  welcomeBack: ["{name}! You're back!", "Hey, {name}! Did you miss me? I missed you.", "I was waiting for you, {name}."],
  renamed: ["{name}... I like it. I'll remember!", "Okay! From now on, you're {name}."],

  /* ---- random chatter, chosen according to his mood ---- */
  happy: [
    "Hey, {name}!", "I love spending time with you.", "Stay with me a little longer!",
    "Today feels like a good day, don't you think?", "{name}, guess what? ... I forgot. Hehe.",
    "These puppy ears suit me, right?", "I've been humming the same song all day.",
    "Nauuuuuuur.", "You're my favorite person, {name}. Don't tell anyone."
  ],
  neutral: [
    "Did you miss me?", "What are you up to, {name}?", "Can we play together?",
    "Hmm... the room is nice and quiet.", "Have you had some water today, {name}?",
    "Tell me something fun!", "Layla would love this room.",
    "Just checking: you're still there, right?"
  ],
  hungry: ["I'm hungry...", "{name}... was that my tummy? Yes. Yes it was.", "Is it snack time? It feels like snack time."],
  tired: ["I'm sleepy...", "My eyelids weigh a hundred kilos.", "Five more minutes... of being awake. Then bed."],
  bored: ["I'm a little bored...", "Can we play together, {name}?", "I counted the dots on the wall. Twice."],
  lonely: ["Stay with me a little longer!", "{name}, I could use some attention.", "A head pat would be nice. Just saying."],
  dirty: ["I think I need a bath.", "I smell... adventurous."],
  sick: ["I don't feel so good...", "My tummy feels funny, {name}.", "Do we have any medicine?"],
  sleeping: ["Zzz...", "Zzz... {name}... one more cookie...", "Mmh... five minutes..."],

  /* ---- mischief (answer : Care > Discipline) ---- */
  mischief: [
    "Hehe... I hid your left sock.", "Should I draw on the walls?",
    "I'm NOT tidying. You can't make me~", "I ate the last cookie. I regret nothing."
  ],

  /* ---- reactions to actions ---- */
  food: ["Yum! Thank you, {name}!", "Mmm, this is so good!", "You cook for me? I'm touched."],
  foodFull: ["I'm so full, {name}... maybe later.", "No more, or I'll roll away."],
  snack: ["SNACKS! You're the best!", "Ooh, for me? Really?!", "Crunch crunch crunch!"],
  snackTooMany: ["My tummy... too many snacks...", "Okay, that was one snack too many."],
  meds: ["Bleh! That's so bitter...", "Do I have to...? Okay. For you.", "Ugh. But I feel better already."],
  medsNotSick: ["I'm not sick, {name}! Don't make me.", "Medicine? But I feel great!"],
  bathe: ["Splish splash! Bubbles!", "Ahh, warm water... so nice.", "Look, {name}, a bubble beard!"],
  batheClean: ["I'm already squeaky clean!", "Another bath? I'll turn into a raisin."],
  toilet: ["Don't look, {name}!", "Ahh... much better.", "Phew. That was close."],
  toiletNo: ["I don't need to go right now.", "False alarm!"],
  brush: ["Sparkly smile! Ting!", "Minty fresh!", "Look, {name}! So white!"],
  brushClean: ["My teeth are already shining!", "Any cleaner and you'll need sunglasses."],
  room: ["Wow, so tidy! Thank you, {name}!", "I can see the floor again!"],
  roomClean: ["It's already spotless!", "Nothing to clean. I'm proud of us."],
  disciplineGood: ["Okay, okay... I'm sorry, {name}.", "I'll behave. Promise.", "You're right. No more mischief."],
  disciplineBad: ["Huh? But I didn't do anything...", "That's unfair, {name}...", "Why are you scolding me?"],
  pet: ["Hehe, that tickles.", "More, please!", "I like it when you do that, {name}.", "My ears are the best spot."],
  petTired: ["Mm... that makes me sleepy..."],
  talk: [
    "I like hearing your voice, {name}.", "What was the best part of your day?",
    "I'm proud of you, you know that?", "If we lived on an island, I'd do the fishing. Badly.",
    "Football or a nap? Trick question. Both.", "You work hard. Take a little break with me.",
    "I practiced a wink. ... Did you see it? No? Again later.", "Whatever happens, I'm on your team."
  ],
  sleep: ["Good night, {name}...", "Tuck me in? ... Zzz."],
  notTired: ["I'm not sleepy at all!", "Sleep? Now? But I'm full of energy!"],
  wake: ["Good morning, {name}!", "*yawn* I'm up, I'm up.", "I dreamed about you!"],
  wakeEarly: ["Already...? I was having such a nice dream.", "Nnngh... five more minutes..."],
  shh: ["Zzz... (He's asleep. Wake him up first.)"],
  accident: ["Uh... {name}... I didn't make it..."],
  playStart: ["Let's play! Which way will I look?", "Guess where I'll look, {name}!"],
  playWin: ["You got it! How did you know?!", "Wow, you can read my mind!"],
  playLose: ["Hehe, nope! I win!", "Wrong way! Try again?"],
  playTired: ["I'm too tired to play...", "Can we nap first?"],

  /* ---- reminders, tied to real stat values ---- */
  remind_hunger: ["{name}, I'm hungry..."],
  remind_sleep: ["I'm so tired... can I sleep?"],
  remind_fun: ["Can we play together? I'm bored."],
  remind_love: ["{name}... pay attention to me?"],
  remind_hygiene: ["I could really use a bath."],
  remind_teeth: ["My teeth feel fuzzy. Brush time?"],
  remind_bladder: ["{name}, I need the toilet!"],
  remind_room: ["My room is getting messy..."],
  remind_sick: ["{name}, I feel sick. Medicine, please..."]
};

/* Picks a random line and avoids the ones used recently. */
const history = {};
export function line(pool, playerName) {
  const all = LINES[pool] || ['...'];
  const used = history[pool] || (history[pool] = []);
  const fresh = all.filter(l => !used.includes(l));
  const options = fresh.length ? fresh : all;
  const choice = options[Math.floor(Math.random() * options.length)];
  used.push(choice);
  if (used.length > Math.floor(all.length * 0.6)) used.shift();
  return choice.replaceAll('{name}', () => playerName);
}
