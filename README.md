# Jake, virtual pet

## Start
1. Unzip, then in VS Code: File > Open Folder > `jake-pet`.
2. Right-click `index.html` > **Open with Live Server**.

Double-clicking `index.html` does not work: the browser blocks the 3D model.

## Controls
- Click the menus, or click Jake to pet him.
- D-pad / arrow keys: move. A / Enter: choose. B / Esc: back to stats.
- X: talk. Y: pet. START: stats. SELECT: settings.

## Where to tweak
| I want to change...                  | File |
|--------------------------------------|------|
| Stat speed, reminders, room colors, camera, expression strength | `js/config.js` |
| What Jake says                       | `js/dialogue.js` |
| What each action does to the stats   | `js/actions.js` |
| Menu entries                         | `js/menu.js` |
| Animations and reactions             | `js/jake.js` |
| Colors, sizes, layout                | `css/style.css` |

Testing tip: set `TIME_SPEED = 60` in `js/config.js` (1 second = 1 minute), then put it back to 1.
To start again: Settings > Start over.

## Notes
- Progress is saved in the browser (localStorage), separately for each address.
- While the game is closed, stats drop for 12 hours at most and not below 18
  (a value that was already lower stays as it was).
- Three.js r170 is included in `vendor/` (MIT licence). Only the Nunito font is loaded from the web.
