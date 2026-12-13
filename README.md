# Neon Wraith 3.4 · Takedown

A three-circuit WebGL racing game for mobile and desktop. Each race is three laps against five AI drivers. The Takedown Cup combines all three races.

## Changes in 3.4

[Starting grid](media/screenshots/shinjuku.jpg) · [Cockpit](media/screenshots/jade.jpg) · [Ramp](media/screenshots/jump.jpg) · [Near miss](media/screenshots/solar.jpg) · [Solar Vale](media/screenshots/valley.jpg)

The race opens with a circuit name, a rotating countdown and three starting lights. Use C, the camera button or gamepad Y to switch to the cockpit. The steering yoke, armored gloves and paddles move together. The cyan strip tracks speed and the pink strip shows remaining nitro.

Boost adds directional streaks and luminous exhaust. Wrecks send a shockwave across the road. The three circuits have sector gantries, with suspended cables and neon pylons in Shinjuku, lantern strings in Jade Dynasty and solar arrays in Solar Vale. The race rules and AI tuning are unchanged.

Local Chromium tests covered the countdown, all nine Cup laps, gameplay captures on all circuits and mobile viewport layouts. The first jump, ring and explosion created no additional GPU buffers or shader programs in the instrumented test. Physical iPhone performance still needs a device test.

## Changes in 3.3

Sport and Expert rivals line up for ramps, take rings, earn landing boosts, draft and pick passing lanes. Expert gives all five rivals competitive pace. Sport has a wider spread. Catch-up is bounded. Trailing rivals recharge faster and get a small speed allowance, while leaders ease off as the gap grows. No car skips forward.

* **Near miss** — Clear a rival closely without contact to trigger 1.65 seconds of overdrive and recover 20% nitro. The speed readout turns pink. A rival can earn the same reward by passing you. Each pairing has a five-second cooldown.
* **Shield** — Tap nitro in the landing window twice on consecutive jumps. The cyan shield blocks hull damage once. A collision can still cost speed.
* **Finish** — The game uses the time each car crossed the line within the last physics step. Results show your margin against the winner or runner-up.

## Changes in 3.2

The game prepares ramp, boost and crash effects before the countdown and batches wheel rendering. Takedowns now run at normal speed. The graphics settings and effect counts are unchanged. Short effects play from decoded MP3 samples. Shinjuku Loop uses Slacumen with quieter effects and a lower engine pitch. Jade Dynasty and Solar Vale retain Pyro.

A local Chromium comparison with 3.1 showed no new GPU buffers or shader programs on the first ring boost or explosion. Five fixed test frames matched pixel for pixel. Device frame rates still need checking in the Playgama player.

## Playgama handoff

Claude can follow [UPLOAD.md](UPLOAD.md) using the Playgama MCP connection. The ready-to-upload build is [Neon-Wraith-Playgama.zip](Neon-Wraith-Playgama.zip). Verify it with `sha256sum -c SHA256SUMS` after cloning. The [player story](STORY.txt), [covers](media/covers) and [gameplay screenshots](media/screenshots) accompany the build. The separate Claude ZIP is a portable backup containing the source, instructions and game archive.

## Play locally

Run `python3 -m http.server 3000` in this directory and open http://localhost:3000 in a WebGL 2 browser. The standalone build is index.html. Choose Race, then select a circuit or the Cup. Press **P** to pause or resume. Append `?fps=1` to the game URL for the frame counter on supported hosts.

The Playgama build reads `bridge.device.type` for touch controls. The standalone version uses browser input detection. [Music and sound credits](source/audio/CREDITS.txt) include license and source information.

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
