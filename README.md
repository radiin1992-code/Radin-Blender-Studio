# Radin Blender Studio

A mobile-first browser 3D editor prototype intended to be packaged with **HTML to APK Builder**. The app entry point is `index.html`.

## Implemented foundation
- Three.js 3D viewport with touch orbit controls, grid, lighting and shadows
- Primitive mesh creation: box, UV sphere, cylinder, cone, torus, plane, icosphere, capsule, torus knot, ring, circle and wedge
- Searchable scene object list with live object count, selection, visibility toggles, duplicate, unique-name validation, rename and delete
- Transform editing: position, Euler rotation and scale, interactive viewport gizmos and optional transform snapping
- Physical PBR material controls: base color, metallic, roughness, opacity, clearcoat, glass transmission and emissive glow with Metal/Plastic/Glass/Neon presets
- Viewport mesh tools: face selection by tapping the mesh, selected-triangle extrusion, wireframe, smooth/flat shading, normal recalculation, triangle subdivision, selected-face extrusion/inset, destructive X/Y/Z geometry mirroring and front/side/top/orbit camera presets
- World and render controls: background, fog range, exposure, ambient/key light intensity and color, camera field of view; project files preserve camera position and orbit target
- Keyframe timeline with shortest-path Euler rotation interpolation, clickable key markers, in-place key updates, deletion and per-object animation clearing
- Project JSON save/export and import with editable mesh geometry, automatic local draft recovery, and bounded undo/redo history
- Keyboard shortcuts: Ctrl/Cmd+S save, Ctrl/Cmd+D duplicate, Delete remove, F focus, G grid, Space play/pause, Esc close mobile panel
- OBJ import with OBJLoader; OBJ export writes geometry positions, UV coordinates, transformed vertex normals, plus a companion MTL material library. Binary glTF (`.glb`) import/export preserves supported mesh transforms and materials
- Cloudflare MCP connection panel and live scene synchronization bridge, including direct AI-created triangle mesh geometry, UV coordinates, camera framing, and in-place animation keyframe updates

## Cloudflare MCP
Worker source: `cloudflare/worker.js`. Deployment guide: `cloudflare/README.md`. Bind Workers KV as `RADIN_STATE` and set secret `MCP_TOKEN`. Never commit the token.

## APK Builder notes
Use `index.html` as the app's HTML entry file. The current Three.js and OrbitControls libraries load from jsDelivr, so first launch requires internet. For a fully offline APK, vendor compatible Three.js scripts locally and bundle them with the HTML during a later packaging pass.

## Export limitations
- OBJ export creates two files (`radin-scene.obj` and `radin-scene.mtl`); keep them together when importing into another 3D tool. GLB import/export is available through Three.js GLTFLoader/GLTFExporter; FBX is not supported.
- The video export button uses the browser's native MediaRecorder only if it reports MP4 support. Many Android WebViews expose WebM instead. Reliable MP4 rendering needs an FFmpeg-capable service; the MCP `render_request` currently queues a request and does not encode video by itself.
- This is an evolving 3D editor foundation, not feature parity with desktop Blender.
