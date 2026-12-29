# Declan's Boss Battles

Double-click `index.html` to play. No install or internet needed.

- **Bosses never run out.** Each boss number always makes the same boss. `js/bosses.js` builds them; Skarrowmaw is boss 1.
- **Difficulty adjusts itself** by one small step after a fight. To change the ranges, edit `LEVELS` at the top of `js/math.js`.
- **Weapons:** each win adds a stronger one. They are saved in this browser; clearing its site data resets them.
- **Longer or shorter fight:** change `const hp` near the end of `js/bosses.js`.
- `js/art.js` paints the hero, sky and weapons. `js/sound.js` makes the music and effects.
- `vendor/` holds PixiJS (MIT) and the Lilita One font (OFL).
