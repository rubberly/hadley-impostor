# Impostor at Hadley Junior High
A browser stealth game. Open `index.html` by double-clicking it; nothing to install.

You are a fake student. Get off the bus, survive the day on both floors, pull off secret missions, and catch the bus home.
Fan-made, not made by the school. The front entrance, gym entrance and Wildcats colors follow public photos.
The floor plan, camera positions, staff and students are made up on purpose and should stay that way.

## Friends
Start a room, share the code, and everyone lands in the same school with the same students. Rooms are private: there is no public lobby.
Name tags show through walls. `T` guides you to a friend, `G` calls them to you, `V` turns your microphone on or off (it starts off).
Rooms hold 8 players. Players find each other through PeerJS, with Trystero as a backup, and free relay servers help on strict networks.
Browsers connect to each other directly, so people in a room can see each other's network address. Only share codes with people you know.

## Arms
Camera arms use a webcam: pump to walk or run, turn your shoulders to turn, both hands up to jump, hands together to use things. The video stays on your computer.
VR headset mode moves like Gorilla Tag: push off floors, desks and walls with your hands. It has not been tested in a real headset yet.

## Files
- `net.js` rooms and syncing, `gorilla.js` headset and camera arms
- `world.js` building, grounds, collision, sight lines, pathfinding. Upstairs is the same flat plan shifted by `OFF` in z; stair landings link the floors
- `gfx.js` sky, sun, bloom, quality levels. `people.js` characters and sound
- `game.js` rules. Speeds, star and camera settings are at the top under "tuning"
- `assets/` characters and cars baked by the pages in `tools/`
- Tests: `node tests/drive.mjs <output folder> tests/play.mjs` (also `chase`, `keys`, `look`, `escape`, `fps`). `GPU=1` uses the real graphics chip
