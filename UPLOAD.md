# Neon Wraith • Playgama draft

Use my connected Playgama MCP to upload Neon-Wraith-Playgama.zip as a private draft. Do not upload the outer handoff ZIP. Do not publish, submit for moderation or qualification, start a campaign, change distribution, or overwrite an existing live game.

1. Review get_game_checklist and list_applications. Reuse a matching unambiguous unpublished Neon Wraith draft or create_application if absent. Ask before changing any other record. Check get_game_categories for the driving category and use update_application_form with the details below.
2. Verify the inner ZIP contains index.html and playgama-bridge-config.json at its root. It is 3,598,166 bytes. SHA-256 is e154e04cf86ee549ff499fd262524e309cf1dac6a1cd4f6452cda4c753cdd046.
3. Call start_archive_upload for neon-wraith-3.0.0 with the actual ZIP byte length. PUT the inner ZIP bytes directly to the returned uploadUrl using exactly the supplied headers. Keep the signed URL private. Call confirm_archive_upload only after a successful PUT. Poll get_archive_status through unpacking and build checks.
4. Give me the draft ID, check result and the get_archive_qa_tool_link if available. Report any blockers. Never claim completion on a pending upload.

## Listing

**Title** Neon Wraith

**Engine** HTML5, Three.js / WebGL 2, custom JavaScript

**Description** Challenge five rivals across three circuits. Race the neon streets of Shinjuku Loop, weave through the moonlit pagodas of Jade Dynasty and hit top speed in Solar Vale. Chain ramp jumps, drift boosts and explosive takedowns to win the nine-lap Takedown Cup.

**How to play** Pick a three-lap circuit or race all three in the Cup. Boost into rivals for takedowns. Avoid barriers and stay clear of hits for five seconds to begin repairs. Use the touch arrows, A/D or a gamepad stick to steer. Auto-throttle is on. Hold W or RT for extra speed. Brake while steering in a bend with Brake, S or LT, then release to boost. Aim for gold ramps and steer through the rings. Tap nitro, Space or gamepad A when prompted before landing. Switch views with the camera icon, C or Y.

**Support** English, single player, desktop and mobile, landscape and portrait, touch, keyboard and standard gamepad input. Personal best through Bridge storage. Interstitial request at race end. No payments, multiplayer or online leaderboards.

## Notes for the developer

Playgama MCP endpoint is https://developer.playgama.com/api/mcp. In Claude use Settings → Connectors → Add custom connector → Connect if needed. Sign in on Playgama. Use a client with file and HTTP PUT access such as Claude Code. Official instructions are at https://wiki.playgama.com/playgama/mcp.

Local Chromium tests confirmed Bridge 2.5.3 initialization and race startup. The standalone version was tested with simulated mobile controls and a three-lap simulation. Test FPS on a physical iPhone 15 before release. Adaptive resolution targets 30 FPS.

The inner archive is built already. To rebuild after edits, use Node 22+, npm and zip. From source run `npm ci`, `mkdir -p ../output`, `bash build` and `bash packagepg`. Recalculate the archive size and checksum after rebuilding.
