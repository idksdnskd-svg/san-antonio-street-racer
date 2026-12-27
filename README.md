# San Antonio street racer

A 3D open-world driving game that runs in the browser. Plain HTML and JavaScript, with no build step.

- `index.html` and `img/`: the home page
- `play/`: the game. Start with `play/index.html`, which loads the other files in order
- `play/net.js`: multiplayer. `play/p2p.js` connects players directly to each other through [PeerJS](https://peerjs.com) and its free public matchmaking server

To run it on your own computer, start any web server in this folder, for example `python3 -m http.server`, and open the address it prints.
