# Cloudflare MCP deployment

This Worker exposes a stateless JSON-RPC MCP endpoint at `/mcp` and a small authenticated bridge used by the open editor tab.

## Required Cloudflare resources
- Workers & Pages Worker
- Workers KV namespace bound as `RADIN_STATE`
- Worker secret `MCP_TOKEN` (a long random secret; do not put it in GitHub)

## Deploy
1. Create a Worker named `radin-blender-studio-mcp`.
2. Paste/deploy `worker.js` as the Worker entry point.
3. Create a KV namespace and bind it with variable name `RADIN_STATE`.
4. In Worker Settings → Variables and Secrets, add secret `MCP_TOKEN`.
5. Deploy. Test `https://YOUR-WORKER.workers.dev/health` with an Authorization Bearer header.
6. Use `https://YOUR-WORKER.workers.dev/mcp` as the MCP endpoint, HTTP transport, with header `Authorization: Bearer YOUR_TOKEN`.
7. In the editor, open MCP, enter the Worker base URL and same token, then Connect MCP.

## Tools exposed
- `scene_get`
- `object_create`
- `object_transform`
- `material_set`
- `object_delete`
- `animation_keyframe`
- `render_settings`
- `render_request`

The app bridge synchronizes the scene state between the Worker and the active browser/WebView. Keep the editor open for live visual updates. The render request tool queues a request only; it does not perform server-side video encoding. Reliable MP4 output still requires a separate FFmpeg-capable render service or an MP4-capable browser encoder.
