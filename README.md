# Impostor at Hadley Junior High
A browser stealth game. Open `index.html` by double-clicking it; nothing to install.

You are a fake student. Get off the bus, survive the day on both floors, pull off secret missions, and catch the bus home.
Fan-made, not made by the school. The front entrance, gym entrance and Wildcats colors follow public photos.
The floor plan, camera positions, staff and students are made up on purpose and should stay that way.

- `world.js` building, grounds, collision, sight lines, pathfinding. Upstairs is the same flat plan shifted by `OFF` in z; stair landings link the floors
- `gfx.js` sky, sun, bloom, quality levels. `people.js` characters and sound
- `game.js` rules. Speeds, star and camera settings are at the top under "tuning"
- `assets/` characters and cars baked by the pages in `tools/`
- Tests: `node tests/drive.mjs <output folder> tests/play.mjs` (also `chase`, `keys`, `look`, `escape`, `fps`). `GPU=1` uses the real graphics chip
