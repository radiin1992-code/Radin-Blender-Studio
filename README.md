# Radin Town Movie Studio

A mobile-first scene builder for creating blocky Roblox-style town roleplay shots and short cinematic videos. The single-file app entry point is `index.html`, intended for HTML-to-APK Builder workflows.

## Creator tools

- Three.js viewport with touch orbit, pan, zoom, shadows and a ground grid
- Quick-build town kits: full street layout, houses, shops, school, hospital, police station, gas station, parks, trees, streetlights, cars, police cars and blocky roleplay characters with a ready-made walk cycle
- Editable scene props with selection, visibility, search, duplicate, rename, delete, transforms, material/color controls and GLB character/prop import
- Cinematic camera presets: wide, street, close-up and top-down; animated camera position, look-at target and field of view with camera keyframes
- Persistent title and subtitle overlays rendered into the video, with editable text and color
- Local soundtrack import, playback and audio-track capture during video export (reselect the audio file after reopening a project)
- Camera keyframes for position, look-at target and field of view, interpolated through the shot timeline
- Atmosphere presets for day, sunset, night and fog, plus manual world color, fog, exposure and lighting controls
- Per-object animation keyframes with position, rotation and scale interpolation
- Project JSON save/import, local draft recovery and bounded undo/redo history
- HD/Full HD output settings, landscape 16:9 / vertical 9:16 / square 1:1 / classic 4:3 framing, and 24/30/60 FPS timeline controls
- Cloudflare MCP bridge for AI-assisted scene construction, object edits, materials, camera and animation settings

## Cloudflare MCP

Worker source: `cloudflare/worker.js`. Deployment instructions: `cloudflare/README.md`. Bind Workers KV as `RADIN_STATE` and set the `MCP_TOKEN` secret. Never commit the token.

## Android packaging

Use `index.html` as the HTML entry file. Three.js and its controls currently load from jsDelivr, so an internet connection is required. The app has not been packaged into a signed APK in this repository.

## Video export limits

The export action uses MP4 when the browser exposes an MP4 codec and falls back to WebM on Android WebViews that do not. A reliable MP4 export path on devices without an MP4 codec requires an FFmpeg-capable rendering service; the MCP `render_request` tool currently queues a request and does not encode video by itself.


## Automatic Roblox roleplay storyboarding

The Town panel includes four automatic camera-sequence presets: Town Intro, Meet & Talk, Chase Scene, and Drama Scene. Choose a 1–5 second cut length and generate an eight-shot camera track around visible town props and the selected character. The generator writes camera keyframes into the existing timeline and keeps transitions continuous (no intentional black-screen gaps). Vertical 9:16 is the default output format for short-form Roblox roleplay videos; landscape, square, and classic formats remain available. These are camera/storyboard presets, not a fully automated story-to-film or voice-generation system.

Town kits now auto-place beside existing builds instead of stacking at the origin. Character animation keyframes are translated with their character parts, so a walking character keeps its position after automatic placement.
