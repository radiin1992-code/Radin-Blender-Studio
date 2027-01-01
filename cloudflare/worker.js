import { McpServer } from "@modelcontextprotocol/server";
import { createMcpHandler } from "agents/mcp/server";
import { z } from "zod";
import { env as workerEnv } from "cloudflare:workers";

const cors = {"Access-Control-Allow-Origin":"*","Access-Control-Allow-Methods":"GET,POST,OPTIONS","Access-Control-Allow-Headers":"Content-Type,Authorization"};
const json = (body,status=200) => new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json",...cors}});
async function readState(e){return await e.RADIN_STATE.get("scene","json")||{scene:{objects:[],keys:{},frameEnd:120,fps:30},commands:[]}}
async function writeState(e,s){await e.RADIN_STATE.put("scene",JSON.stringify(s))}
function findObject(scene,name){const o=scene.objects.find(x=>x.name===name);if(!o)throw Error("Object not found: "+name);return o}
const output=value=>({content:[{type:"text",text:JSON.stringify(value)}]});

function createServer(){
 const server=new McpServer({name:"radin-blender-studio",version:"0.2.0"});
 server.registerTool("scene_get",{description:"Read the current editor scene and all mesh objects."},async()=>output((await readState(workerEnv)).scene));
 server.registerTool("town_kit_create",{description:"Create a blocky Roblox roleplay set in one call: street, house, shop, tree, streetlight, car, police_car, character, school, hospital, police_station, gas_station or park.",inputSchema:{kind:z.enum(["street","house","shop","tree","streetlight","car","police_car","character","school","hospital","police_station","gas_station","park"]),name:z.string().optional(),position:z.array(z.number().finite()).length(3).optional()}},async({kind,name,position})=>{
  const s=await readState(workerEnv),origin=position||[0,0,0],prefix=(name||kind).replace(/[^a-z0-9_-]/gi,"_"),made=[];
  const add=(shape,label,offset,size,color,rotation=[0,0,0])=>{const base=prefix+"_"+label;let candidate=base,n=2;while(s.scene.objects.some(o=>o.name===candidate))candidate=base+"_"+n++;const scale=shape==="Cylinder"?[size[0]/1.4,size[1]/1.7,size[2]/1.4]:shape==="Sphere"?[size[0]/1.7,size[1]/1.7,size[2]/1.7]:[size[0]/1.5,size[1]/1.5,size[2]/1.5];s.scene.objects.push({name:candidate,kind:shape,position:offset.map((v,i)=>v+origin[i]),rotation,scale,color,metalness:.02,roughness:.82,opacity:1});made.push(candidate)};
  const box=(n,p,d,c,r)=>add("Box",n,p,d,c,r),cyl=(n,p,d,c,r)=>add("Cylinder",n,p,d,c,r),sphere=(n,p,d,c)=>add("Sphere",n,p,d,c);
  if(kind==="tree"){cyl("Trunk",[0,1.6,0],[.65,3.2,.65],"#76502f");sphere("Canopy",[0,4.2,0],[3.3,3.1,3.3],"#38894d");sphere("Top",[0,5.4,0],[2.2,2.1,2.2],"#55a95a")}
  if(kind==="streetlight"){cyl("Pole",[0,3.2,0],[.22,6.4,.22],"#343a42");box("Arm",[.45,6.2,0],[1.2,.16,.18],"#343a42");box("Light",[.95,6.05,0],[.7,.22,.48],"#ffe7a0")}
  if(kind==="house"||kind==="shop"){const shop=kind==="shop",wall=shop?"#d7c6a5":"#e5d7bd",trim=shop?"#5c687b":"#8c5741";box("Building",[0,2.5,0],[8,5,7],wall);box("RoofLeft",[-2,5.25,0],[4.5,.45,8],trim,[0,0,-.35]);box("RoofRight",[2,5.25,0],[4.5,.45,8],trim,[0,0,.35]);box("Door",[0,1.25,3.56],[1.35,2.5,.14],"#60402e");box("WindowLeft",[-2.25,3,3.58],[1.5,1.35,.16],"#8ed5e8");box("WindowRight",[2.25,3,3.58],[1.5,1.35,.16],"#8ed5e8");box("Sign",[0,4.25,3.7],[3.6,.65,.18],shop?"#e7b64c":"#f3eee1");if(shop)box("Awning",[0,3.5,4.1],[5,.25,1.2],"#c94e45")}
  if(kind==="park"){box("Grass",[0,.02,0],[24,.16,20],"#4c9850");box("Path",[0,.12,0],[3,.08,20],"#bdb9a8");for(const x of [-7,7]){cyl("TreeTrunk"+x,[x,1.6,x>0?5:-5],[.65,3.2,.65],"#76502f");sphere("TreeCanopy"+x,[x,4.2,x>0?5:-5],[3.3,3.1,3.3],"#38894d")}box("BenchSeat",[0,1,4],[3,.25,.8],"#805638");box("BenchBack",[0,1.8,4.35],[3,1.4,.2],"#805638")}
  if(["school","hospital","police_station","gas_station"].includes(kind)){const school=kind==="school",hospital=kind==="hospital",police=kind==="police_station",gas=kind==="gas_station",wall=school?"#e7d28c":hospital?"#e9edf0":police?"#8998aa":"#d7c6a5",trim=school?"#b66a3c":hospital?"#6da9c5":police?"#354e6b":"#c94e45";box("Building",[0,3.5,0],[12,7,9],wall);box("Roof",[0,7.15,0],[12.6,.35,9.6],trim);box("Door",[0,1.35,4.58],[1.6,2.7,.16],"#60402e");for(const x of [-4,4])box("Window"+x,[x,3.8,4.6],[2,1.8,.16],"#8ed5e8");box("Sign",[0,6.1,4.65],[5,.75,.2],trim);if(hospital){box("CrossVertical",[0,6.1,4.8],[.45,1.5,.12],"#e53e45");box("CrossHorizontal",[0,6.1,4.8],[1.5,.45,.12],"#e53e45")}if(police)box("GarageDoor",[3,1.8,4.62],[4.2,3.5,.18],"#3d4c61");if(school){cyl("FlagPole",[-5,5,0],[.12,5,.12],"#d6d9df");box("Flag",[-4.5,7,0],[1,.65,.08],"#e54b4b")}if(gas){box("Canopy",[0,5.5,7],[15,.45,5],"#e8e8e8");for(const x of [-6,6])box("CanopySupport"+x,[x,2.8,7],[.3,5.4,.3],"#aab2bd");for(const x of [-4,0,4]){box("Pump"+x,[x,1.15,7],[1.1,2.3,.8],"#e7e9ed");box("PumpDisplay"+x,[x,1.9,7.43],[.65,.55,.08],"#242d3b")}}}
  if(kind==="character"){box("Torso",[0,2.45,0],[1.05,1.35,.55],"#347bc5");box("Head",[0,3.55,0],[.78,.78,.72],"#e7b98d");box("LeftArm",[-.72,2.45,0],[.38,1.25,.42],"#e7b98d");box("RightArm",[.72,2.45,0],[.38,1.25,.42],"#e7b98d");box("LeftLeg",[-.28,1.2,0],[.42,1.15,.48],"#30394b");box("RightLeg",[.28,1.2,0],[.42,1.15,.48],"#30394b");box("Hair",[0,3.98,0],[.82,.22,.76],"#49352d")}
  if(kind==="car"||kind==="police_car"){box("Body",[0,.95,0],[4.8,1.25,2.35],kind==="police_car"?"#222d42":"#d94c43");box("Cabin",[0,1.9,-.15],[2.55,1.25,1.95],"#4b91b6");box("Windshield",[0,1.95,.86],[1.8,.85,.08],"#b8e4ed");for(const x of [-1.55,1.55])for(const z of [-1,1])cyl("Wheel"+x+"_"+z,[x,.55,z],[.85,.85,.34],"#25282d",[Math.PI/2,0,Math.PI/2]);if(kind==="police_car"){box("DoorStripe",[0,.95,1.2],[2.5,.38,.08],"#f4f4f4");box("Lightbar",[0,2.65,-.1],[1.35,.22,.5],"#e9e9e9");box("RedLight",[-.42,2.82,-.1],[.48,.18,.42],"#e53935");box("BlueLight",[.42,2.82,-.1],[.48,.18,.42],"#2878ff")}}
  if(kind==="street"){box("Road",[0,.02,0],[12,.18,72],"#343941");box("SidewalkLeft",[-7,.12,0],[2,.38,72],"#aeb2b5");box("SidewalkRight",[7,.12,0],[2,.38,72],"#aeb2b5");for(let z=-32;z<=32;z+=8)box("RoadMarking"+z,[0,.13,z],[.22,.025,3.4],"#f4e7a6");for(let z=-24;z<=24;z+=16)for(const x of [-10,10]){cyl("TreeTrunk"+x+"_"+z,[x,1.6,z],[.65,3.2,.65],"#76502f");sphere("TreeCanopy"+x+"_"+z,[x,4.2,z],[3.3,3.1,3.3],"#38894d")}}
  if(!made.length)throw Error("Town kit generated no parts");if(s.scene.objects.length>500)throw Error("Scene object limit would be exceeded");await writeState(workerEnv,s);return output({kind,created:made.length,names:made})
 });
 server.registerTool("object_create",{description:"Create a Box, Sphere, Cylinder, Cone, Torus or Plane mesh.",inputSchema:{kind:z.enum(["Box","Sphere","Cylinder","Cone","Torus","Plane","Icosphere","Capsule","Knot","Ring","Circle","Wedge"]),name:z.string().optional(),position:z.array(z.number()).length(3).optional()}},async({kind,name,position})=>{
  const s=await readState(workerEnv),n=name||kind+"_"+(s.scene.objects.length+1);
  if(s.scene.objects.some(o=>o.name===n))throw Error("An object with that name already exists.");
  const o={name:n,kind,position:position||[0,1,0],rotation:[0,0,0],scale:[1,1,1],color:"#a5ef45",metalness:.1,roughness:.55,opacity:1};
  s.scene.objects.push(o);await writeState(workerEnv,s);return output(o)
 });
 server.registerTool("object_transform",{description:"Set an object's position, Euler rotation in degrees, and/or scale.",inputSchema:{name:z.string(),position:z.array(z.number()).length(3).optional(),rotation:z.array(z.number()).length(3).optional(),scale:z.array(z.number()).length(3).optional()}},async({name,position,rotation,scale})=>{
  const s=await readState(workerEnv),o=findObject(s.scene,name);if(position)o.position=position;if(rotation)o.rotation=rotation.map(v=>v*Math.PI/180);if(scale)o.scale=scale;await writeState(workerEnv,s);return output(o)
 });
 server.registerTool("material_set",{description:"Set an object's base color, metallic, roughness and opacity.",inputSchema:{name:z.string(),color:z.string().optional(),metallic:z.number().min(0).max(1).optional(),roughness:z.number().min(0).max(1).optional(),opacity:z.number().min(.05).max(1).optional(),clearcoat:z.number().min(0).max(1).optional(),emissive:z.string().optional(),emissiveIntensity:z.number().min(0).max(5).optional(),transmission:z.number().min(0).max(1).optional()}},async({name,color,metallic,roughness,opacity,clearcoat,emissive,emissiveIntensity,transmission})=>{
  const s=await readState(workerEnv),o=findObject(s.scene,name);if(color!==undefined)o.color=color;if(metallic!==undefined)o.metalness=metallic;if(roughness!==undefined)o.roughness=roughness;if(opacity!==undefined)o.opacity=opacity;if(clearcoat!==undefined)o.clearcoat=clearcoat;if(emissive!==undefined)o.emissive=emissive;if(emissiveIntensity!==undefined)o.emissiveIntensity=emissiveIntensity;if(transmission!==undefined)o.transmission=transmission;await writeState(workerEnv,s);return output(o)
 });
 server.registerTool("object_geometry_set",{description:"Replace a mesh with custom triangle geometry using local-space vertices, optional triangle indices and optional UV coordinates.",inputSchema:{name:z.string(),vertices:z.array(z.number().finite()).min(9).max(900000),indices:z.array(z.number().int().min(0)).max(1800000).optional(),uvs:z.array(z.number().finite()).max(600000).optional()}},async({name,vertices,indices,uvs})=>{
  if(vertices.length%3!==0)throw Error("Vertices must contain complete XYZ coordinates.");
  const vertexCount=vertices.length/3;
  if(indices&&(indices.length===0||indices.length%3!==0||indices.some(i=>i>=vertexCount)))throw Error("Indices must reference valid vertices in complete triangles.");if(!indices&&vertexCount%3!==0)throw Error("Non-indexed geometry must contain complete triangles.");
  if(uvs&&uvs.length!==vertexCount*2)throw Error("UV coordinates must contain two numbers per vertex.");
  const s=await readState(workerEnv),o=findObject(s.scene,name);
  o.geometry={attributes:{position:{itemSize:3,array:vertices}},index:indices||null};
  if(uvs)o.geometry.attributes.uv={itemSize:2,array:uvs};
  await writeState(workerEnv,s);return output({updated:name,vertexCount,indexCount:indices?.length||0})
 });
 server.registerTool("object_list",{description:"List all mesh objects in the current scene with transforms and materials."},async()=>output((await readState(workerEnv)).scene.objects));
 server.registerTool("object_visibility",{description:"Show or hide a mesh object in the editor.",inputSchema:{name:z.string(),visible:z.boolean()}},async({name,visible})=>{
  const s=await readState(workerEnv),o=findObject(s.scene,name);o.visible=visible;await writeState(workerEnv,s);return output({name,visible})
 });
 server.registerTool("object_rename",{description:"Rename a mesh object and preserve its animation track.",inputSchema:{name:z.string(),newName:z.string().min(1).max(80)}},async({name,newName})=>{
  const s=await readState(workerEnv),o=findObject(s.scene,name);if(s.scene.objects.some(x=>x!==o&&x.name===newName))throw Error("An object with that name already exists.");o.name=newName;s.scene.keys||={};if(s.scene.keys[name]){s.scene.keys[newName]=s.scene.keys[name];delete s.scene.keys[name]}await writeState(workerEnv,s);return output({renamed:name,newName})
 });
 server.registerTool("object_duplicate",{description:"Duplicate a mesh object, including its material and transform, with an optional position offset.",inputSchema:{name:z.string(),newName:z.string().optional(),offset:z.array(z.number()).length(3).optional()}},async({name,newName,offset})=>{
  const s=await readState(workerEnv),src=findObject(s.scene,name),n=newName||name+"_copy";if(s.scene.objects.some(x=>x.name===n))throw Error("An object with that name already exists.");const d=JSON.parse(JSON.stringify(src));d.name=n;const delta=offset||[1,0,0];d.position=d.position.map((v,i)=>v+delta[i]);s.scene.objects.push(d);if(s.scene.keys&&s.scene.keys[name])s.scene.keys[n]=JSON.parse(JSON.stringify(s.scene.keys[name]));await writeState(workerEnv,s);return output(d)
 });
 server.registerTool("scene_clear",{description:"Remove all mesh objects and their animation keyframes from the current scene.",inputSchema:{confirm:z.literal(true)}},async()=>{
  const s=await readState(workerEnv);const removed=s.scene.objects.length;s.scene.objects=[];s.scene.keys={};await writeState(workerEnv,s);return output({cleared:true,removed})
 });
 server.registerTool("object_delete",{description:"Delete a mesh object by exact name.",inputSchema:{name:z.string()}},async({name})=>{
  const s=await readState(workerEnv),i=s.scene.objects.findIndex(o=>o.name===name);if(i<0)throw Error("Object not found: "+name);s.scene.objects.splice(i,1);s.scene.keys||={};delete s.scene.keys[name];await writeState(workerEnv,s);return output({deleted:name})
 });
 server.registerTool("animation_keyframe",{description:"Insert a transform keyframe for an object at a frame number.",inputSchema:{name:z.string(),frame:z.number().int().min(1).max(900)}},async({name,frame})=>{
  const s=await readState(workerEnv),o=findObject(s.scene,name);s.scene.keys||={};const track=s.scene.keys[name]||(s.scene.keys[name]=[]),key={frame,position:o.position,rotation:o.rotation,scale:o.scale},existing=track.findIndex(k=>k.frame===frame);if(existing>=0)track[existing]=key;else track.push(key);track.sort((a,b)=>a.frame-b.frame);await writeState(workerEnv,s);return output({name,frame})
 });
 server.registerTool("scene_settings",{description:"Set world background color, fog distances and render exposure.",inputSchema:{background:z.string().optional(),fogNear:z.number().min(0).max(500).optional(),fogFar:z.number().min(1).max(1000).optional(),exposure:z.number().min(.1).max(4).optional(),ambient:z.number().min(0).max(4).optional(),keyIntensity:z.number().min(0).max(8).optional(),keyColor:z.string().optional(),cameraFov:z.number().min(20).max(100).optional(),cameraPosition:z.array(z.number().finite()).length(3).optional(),cameraTarget:z.array(z.number().finite()).length(3).optional(),cameraKeys:z.array(z.object({frame:z.number().int().min(1).max(900),position:z.array(z.number().finite()).length(3),target:z.array(z.number().finite()).length(3),fov:z.number().min(20).max(100)})).max(900).optional()}},async({background,fogNear,fogFar,exposure,ambient,keyIntensity,keyColor,cameraFov,cameraPosition,cameraTarget,cameraKeys})=>{
  const s=await readState(workerEnv);s.scene.settings={...(s.scene.settings||{})};for(const [key,value] of Object.entries({background,fogNear,fogFar,exposure,ambient,keyIntensity,keyColor,cameraFov,cameraPosition,cameraTarget,cameraKeys}))if(value!==undefined)s.scene.settings[key]=value;await writeState(workerEnv,s);return output(s.scene.settings)
 });
 server.registerTool("video_overlay_set",{description:"Set the on-screen title and subtitle rendered into the Roblox roleplay video.",inputSchema:{title:z.string().max(60).optional(),subtitle:z.string().max(90).optional(),color:z.string().regex(/^#[0-9a-fA-F]{6}$/).optional()}},async({title,subtitle,color})=>{
  const s=await readState(workerEnv);s.scene.overlay={...(s.scene.overlay||{}),...(title!==undefined?{title}:{}),...(subtitle!==undefined?{subtitle}:{}),...(color!==undefined?{color}:{})};await writeState(workerEnv,s);return output(s.scene.overlay)
 });
 server.registerTool("render_settings",{description:"Set animation frame range, frame rate and output resolution.",inputSchema:{frameEnd:z.number().int().min(2).max(900).optional(),fps:z.number().int().refine(v=>[24,30,60].includes(v)).optional(),quality:z.number().int().refine(v=>[720,1080].includes(v)).optional(),aspect:z.enum(["16:9","9:16","1:1","4:3"]).optional()}},async({frameEnd,fps,quality,aspect})=>{
  const s=await readState(workerEnv);if(frameEnd!==undefined)s.scene.frameEnd=frameEnd;if(fps!==undefined)s.scene.fps=fps;if(quality!==undefined)s.scene.quality=quality;if(aspect!==undefined)s.scene.aspect=aspect;await writeState(workerEnv,s);return output({frameEnd:s.scene.frameEnd,fps:s.scene.fps,quality:s.scene.quality||1080,aspect:s.scene.aspect||"16:9"})
 });
 server.registerTool("render_request",{description:"Queue a render request for the connected editor. MP4 encoding needs a supported browser codec or a separate FFmpeg service.",inputSchema:{format:z.enum(["preview","mp4"])}},async({format})=>{
  const s=await readState(workerEnv),cmd={id:crypto.randomUUID(),type:"render_request",format,createdAt:Date.now()};s.commands.push(cmd);await writeState(workerEnv,s);return output({queued:true,commandId:cmd.id,format})
 });
 return server
}
const mcpHandler=createMcpHandler(createServer);
export default {async fetch(request,env,ctx){
 if(request.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
 const url=new URL(request.url),auth=request.headers.get("Authorization")||"";
 if(!env.MCP_TOKEN||auth!=="Bearer "+env.MCP_TOKEN)return json({error:"Unauthorized. Configure the MCP bearer token."},401);
 if(url.pathname==="/health")return json({ok:true,service:"Radin Blender Studio MCP",version:"0.2.0"});
 if(url.pathname==="/bridge/sync"&&request.method==="POST"){const raw=await request.text();if(new TextEncoder().encode(raw).length>20*1024*1024)return json({error:"Scene payload exceeds 20 MiB"},413);let body;try{body=JSON.parse(raw)}catch{return json({error:"Invalid JSON payload"},400)}if(!body||!Array.isArray(body.objects))return json({error:"Expected scene objects"},400);if(body.objects.length>500)return json({error:"Scene exceeds the 500 object limit"},413);const names=new Set();for(const o of body.objects){if(!o||typeof o.name!=="string"||!o.name.trim()||o.name.length>80)return json({error:"Every object needs a name of 1–80 characters"},400);if(names.has(o.name))return json({error:"Duplicate object name: "+o.name},400);names.add(o.name);for(const field of ["position","rotation","scale"]){if(o[field]!==undefined&&(!Array.isArray(o[field])||o[field].length!==3||!o[field].every(Number.isFinite)))return json({error:"Invalid "+field+" for "+o.name},400)}if(o.color!==undefined&&(typeof o.color!=="string"||!/^#[0-9a-f]{6}$/i.test(o.color)))return json({error:"Invalid material color for "+o.name},400)}if(body.frameEnd!==undefined&&(!Number.isInteger(body.frameEnd)||body.frameEnd<2||body.frameEnd>900))return json({error:"frameEnd must be between 2 and 900"},400);if(body.fps!==undefined&&![24,30,60].includes(body.fps))return json({error:"fps must be 24, 30 or 60"},400);const s=await readState(env);s.scene={...s.scene,...body};await writeState(env,s);return json({ok:true,objectCount:s.scene.objects.length})}
 if(url.pathname==="/bridge/poll"&&request.method==="GET"){const s=await readState(env);return json({scene:s.scene,commands:s.commands})}
 if(url.pathname==="/bridge/ack"&&request.method==="POST"){const body=await request.json(),s=await readState(env);s.commands=s.commands.filter(c=>c.id!==body.id);await writeState(env,s);return json({ok:true})}
 if(url.pathname==="/mcp")return mcpHandler(request,env,ctx);
 return json({error:"Not found"},404)
}};
