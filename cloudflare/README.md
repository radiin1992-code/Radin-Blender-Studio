# Cloudflare MCP deployment

This Worker uses Cloudflare's stateless MCP handler from the Agents SDK and MCP SDK v2.

## Install and deploy
From the cloudflare folder, run:

    npm install
    npm run check

Create a Workers KV namespace in Cloudflare. Replace REPLACE_WITH_KV_NAMESPACE_ID in wrangler.toml with its namespace ID. Keep the binding name RADIN_STATE.

Set the private Worker secret:

    npx wrangler secret put MCP_TOKEN

Paste a long random token when prompted. Never commit it to GitHub.

Deploy:

    npm run deploy

## Connect
Health check: https://YOUR-WORKER.workers.dev/health
MCP endpoint: https://YOUR-WORKER.workers.dev/mcp
Transport: Streamable HTTP / automatic
Header: Authorization: Bearer YOUR_TOKEN

In the editor, open the MCP tab, enter the Worker base URL and token, then select Connect MCP.

## Tools
scene_get, object_list, `town_kit_create` (street, house, shop, tree, streetlight, car, police car, blocky character with a generated walk cycle, school, hospital, police station, gas station and park kits), object_create, object_visibility, object_rename, object_duplicate, object_delete, scene_clear, material_set, animation_keyframe, scene_settings, `video_overlay_set`, render_settings, and render_request. `object_geometry_set` replaces a mesh with custom local-space triangle vertices and optional indices/UVs (bounded to protect Worker memory). `scene_settings` can also set camera position, orbit target and cinematic camera keyframes. Repeated `animation_keyframe` calls at the same frame update that key instead of creating duplicates. Material editing supports metallic, roughness, opacity, clearcoat, transmission and emissive glow.

The Worker persists scene state in KV. The open editor polls the authenticated bridge and applies changes to the viewport. Keep the editor open for live visual updates.

## Video rendering status
render_request queues a request for the editor; it is not an FFmpeg encoder. The browser export path can create MP4 only when Android WebView exposes a supported MP4 MediaRecorder codec. The editor also exposes world color, fog, exposure, ambient/key lighting, camera FOV and animated camera keys. `render_settings` accepts landscape 16:9, vertical 9:16, square 1:1 and classic 4:3 aspect ratios. Guaranteed MP4 requires a separate FFmpeg-capable render worker or container.
