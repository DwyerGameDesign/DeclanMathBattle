# Declan's Boss Battles

Double-click `index.html` to play. No install or internet needed.

- **Bosses never run out.** Each boss number always makes the same boss. `js/bosses.js` builds them; Skarrowmaw is boss 1.
- **Eleven body types.** `js/giants.js` holds the one-headed giants: cyclops, mega dragon, spider, cobra, robot and yeti. Each has one big health bar and switches to a new power twice on the way down. `FIRST` in `js/bosses.js` sets the order for bosses 2 to 12.
- **Difficulty adjusts itself** by one small step after a fight. To change the ranges, edit `LEVELS` at the top of `js/math.js`.
- **The boss fights back.** Solving a problem in time raises the shield, jumps, ducks, or finds the safe spot to dodge to. A miss costs a heart, and that problem comes back later with counting help. Fast answers counterattack.
- **Hearts and food:** tap food to refill hearts, any time except mid-dodge. Out of hearts, a fairy helps once; after that he retries the same part of the boss.
- **Answer time adjusts itself** between 6 and 20 seconds (`pace` in `js/math.js`). The starting time is `limit`.
- **Weapons:** each win adds a stronger one. They are saved in this browser; clearing its site data resets them.
- **Longer or shorter fight:** change `const hp` near the end of `js/bosses.js`, and `HP` at the top of `js/giants.js` for the giants.
- `js/art.js` paints the hero, sky and weapons. `js/sound.js` makes the music and effects.
- `vendor/` holds PixiJS (MIT) and the Lilita One font (OFL).
