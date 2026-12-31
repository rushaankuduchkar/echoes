# Echoes. by rush

Hear how the world experiences you. Walk into a hard conversation, say what you'd really say, then sit in the other person's seat and hear it land.

Live: https://rushaankuduchkar.github.io/echoes/

Plain HTML, CSS and JavaScript, no build step. Serve the folder with any static server (Live Server works; opening the file directly does not).

- `js/scenes.js`: every line of dialogue, reply and echo. Edit or add rooms here.
- `js/world.js`: the 3D rooms, people and mirror figure (three.js)
- `js/audio.js`: all sound, and the optional microphone
- `js/app.js`: the flow between them

Visits and notes are kept in the browser's local storage. Voice recordings stay in memory and are gone when you leave.
