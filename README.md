# Impostor at Hadley Jr High
A browser stealth game. Open `index.html` by double-clicking it; nothing to install.

You are a fake student. Survive the day, pull off secret missions, and leave at the last bell.
The floor plan, staff and students are made up and are not the real school's.

- `world.js` building, collision, sight lines, pathfinding
- `people.js` characters and sound
- `game.js` rules. Speeds, star and camera settings are at the top under "tuning"
- Tests: `node tests/drive.mjs <output folder> tests/play.mjs` (also `chase`, `keys`, `look`, `escape`)
