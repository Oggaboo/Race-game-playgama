# Neon Wraith 3.4 · Playgama draft update

Use the connected Playgama MCP to update the existing unpublished Neon Wraith draft. Leave final moderation submission to the developer in the Playgama console. Keep the current distribution settings. Do not create a duplicate, overwrite a live game, publish for qualification, or start a campaign.

1. Use `list_applications` and `get_application` to find the existing draft and read its archive, story and media. If there is no unique matching draft, ask the developer which application to use.
2. Review `get_game_checklist`. Use the game archive **Neon-Wraith-Playgama.zip** in this directory. The larger Claude ZIP is a portable backup. Verify file sizes and SHA-256 against the values below. Skip an already confirmed identical build.
3. Call `start_archive_upload` with the application ID, name `neon-wraith-3.4.0` and the exact archive size. PUT the ZIP bytes to the returned URL with the supplied headers, then call `confirm_archive_upload`. Keep signed URLs private. Poll `get_archive_status` until unpacking and checks finish.
4. If the story is blank, set `story` through `update_application_form` to the trimmed contents of [STORY.txt](STORY.txt). Preserve existing listing fields. The story is plain English, ready to paste.
5. For each empty cover slot use `start_cover_upload` with its matching filename stem, format `jpeg` and exact byte size. PUT each JPEG with the returned headers and call `confirm_cover_upload`. The files in [media/covers](media/covers) are square (800 × 800), portrait (1080 × 1920), and landscape (1920 × 1080).
6. If the screenshot gallery is empty, add the JPEGs from [media/screenshots](media/screenshots) as screenshots. Use `start_media_upload` with kind `screenshot`, format `jpeg` and exact byte size, then PUT and `confirm_media_upload` for each file. Skip duplicates. These are gameplay captures, separate from the illustrated covers.
7. Re-read the draft, check archive status, story, all three cover slots and screenshots. Return the draft ID, check results and `get_archive_qa_tool_link`. Report any outstanding problems. Stop before moderation.

## Build verification

Archive size is 8361813 bytes. SHA-256 is ea44ef621f6620f59589450cbf3f3dcbf7c3537523b648a3c03e39dfa3046bd6.

## Listing

**Title** Neon Wraith

**Engine** HTML5, Three.js / WebGL 2, custom JavaScript

**Description** Challenge five rivals across three circuits. Race the neon streets of Shinjuku Loop, weave through the moonlit pagodas of Jade Dynasty and hit top speed in Solar Vale. Chain ramp jumps, drift boosts and explosive takedowns to win the nine-lap Takedown Cup.

**How to play** Pick a three-lap circuit or race all three in the Cup. Boost into rivals for takedowns. Avoid barriers and stay clear of hits for five seconds to begin repairs. Use the touch arrows, A/D or a gamepad stick to steer. Auto-throttle is on. Hold W or RT for extra speed. Brake while steering in a bend with Brake, S or LT, then release to boost. Aim for gold ramps and steer through the rings. Tap nitro, Space or gamepad A when prompted before landing. Pass close without touching for overdrive and 20% nitro. Chain two perfect landings for a one-hit hull shield. Switch views with the camera icon, C or Y. Press P to pause or resume on desktop.

**Support** English, single player, desktop and mobile, landscape and portrait, touch, keyboard and standard gamepad input. Personal best through Bridge storage. Interstitial request at race end. No payments, multiplayer or online leaderboards.

## Test notes

Verify the 3–2–1–GO display and start sounds. Check visibility through the cockpit in both phone orientations, including a jump. Inspect the sector signs on all circuits. The five screenshots in this release were captured from the 3.4 Playgama build. Keep existing console media unless the developer requests replacement.

Compare Sport and Expert on the same circuit. Check that a clean close pass turns the speed pink and adds nitro. Two consecutive perfect landings should arm a cyan shield. Confirm that one impact consumes it without hull damage, and check the winning margin at the finish.

Compare the first ramp, ring boost and takedown with later repeats on the same device. Check Shinjuku music, engine volume, pause and resume, then confirm the music changes when entering Jade Dynasty in the Cup.

The build uses MP3 music and effects, including menu clicks. Press P to pause or resume. Escape belongs to the browser. Bridge device type controls whether the steering, brake and nitro buttons appear. Use desktop, tablet and mobile profiles in QA. Check the physical iPhone 15 separately.

See [README.md](README.md) for rebuilding and [Playgama MCP documentation](https://wiki.playgama.com/playgama/mcp) for connecting a client that supports file uploads.
