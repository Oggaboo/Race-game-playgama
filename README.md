# Neon Wraith 3.0 · Takedown

A three-circuit WebGL racing game for mobile and desktop. Each race is three laps against five AI drivers. The Takedown Cup combines all three races.

## Playgama handoff

Claude can follow [UPLOAD.md](UPLOAD.md) using the Playgama MCP connection. The ready-to-upload build is [Neon-Wraith-Playgama.zip](Neon-Wraith-Playgama.zip). Verify it with `sha256sum -c SHA256SUMS` after cloning. The separate Claude ZIP is a portable backup containing the source, instructions and game archive.

## Play locally

Run `python3 -m http.server 3000` in this directory and open http://localhost:3000 in a WebGL 2 browser. The standalone build is index.html. Choose Race, then select a circuit or the Cup.

## Edit and rebuild

The source directory contains the game logic, shaders, interface, artwork and Playgama Bridge integration. With Node.js 22+, npm, Bash and zip installed, run

```sh
cd source
npm ci
mkdir -p ../output
bash build
bash packagepg
```

The rebuilt files appear in output. To update this release, replace the root builds and refresh the checksums, portable backup and upload notes together.
