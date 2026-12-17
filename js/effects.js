/* effects on top of the ds screen*/

const layer = document.querySelector('#effects');

/* emoji -> assets png or gif bc i'm too tired to redo the whole thing with favicons now */
const IMAGES = {
  '🫧': 'bubbles.gif',
  '💖': 'heart.gif',
  '✨': 'sparkle.gif',
  '🎉': 'party.gif',
  '🍙': 'rice.gif',
  '🍪': 'snack.gif',
  '💊': 'pill.gif',
  '🪥': 'toothbrush.gif',
  '🚽': 'toilet.gif',
  '🎵': 'music.gif'
};

/* auilds one picture, or falls back to the emoji if the file is missing. */
function picture(emoji) {
  const file = IMAGES[emoji];
  if (!file) return document.createTextNode(emoji);

  const img = document.createElement('img');
  img.className = 'pix';
  img.src = `assets/${file}`;
  img.alt = '';
  img.onerror = () => img.replaceWith(emoji);
  return img;
}

/* adds an effect to the screen and removes it after lifeMs milliseconds. */
function add(className, emojis, style, lifeMs) {
  const el = document.createElement('span');
  el.className = className;

  const group = document.createElement('div'); // keeps several pictures side by side
  group.style.display = 'flex';
  group.style.gap = '12px';
  group.append(...emojis.map(picture));
  el.append(group);

  Object.assign(el.style, style);
  layer.append(el);
  setTimeout(() => el.remove(), lifeMs);
  return el;
}

/* a shower of floating pictures */
export function burst(emoji, count = 8) {
  for (let i = 0; i < count; i++) {
    add('float', [emoji], {
      left: `${8 + Math.random() * 82}%`,
      top: `${30 + Math.random() * 45}%`,
      animationDelay: `${Math.random() * 0.8}s`,
      fontSize: `${1.1 + Math.random()}rem`       // picture size (random)
    }, 2800);
  }
}

/* food or medicine travelling to his mouth */
export function offer(emoji) { add('offer', [emoji], {}, 1300); }

export function toothbrush() { add('brush', ['🪥'], {}, 2800); }

export function curtain() { add('curtain', ['🚽', '🎵'], {}, 2400); }