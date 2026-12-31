// Radin Blender Studio — Cloudflare MCP bridge
// Bind a KV namespace as RADIN_STATE and set secret MCP_TOKEN.
const cors = { "Access-Control-Allow-Origin":"*", "Access-Control-Allow-Methods":"GET,POST,OPTIONS", "Access-Control-Allow-Headers":"Content-Type,Authorization,Mcp-Session-Id", "Access-Control-Expose-Headers":"Mcp-Session-Id" };
const json = (body,status=200,extra={}) => new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json",...cors,...extra}});
const text = (body,status=200) => new Response(body,{status,headers:{"Content-Type":"text/plain; charset=utf-8",...cors}});
const tools = [
{name:"scene_get",description:"Read the current Blender Studio scene and all objects.",inputSchema:{type:"object",properties:{},additionalProperties:false}},
{name:"object_create",description:"Create a mesh primitive in the open editor. Supported: Box, Sphere, Cylinder, Cone, Torus, Plane.",inputSchema:{type:"object",properties:{kind:{type:"string",enum:["Box","Sphere","Cylinder","Cone","Torus","Plane"]},name:{type:"string"},position:{type:"array",items:{type:"number"},minItems:3,maxItems:3}},required:["kind"],additionalProperties:false}},
{name:"object_transform",description:"Set an object's position, Euler rotation in degrees, and/or scale by its exact name.",inputSchema:{type:"object",properties:{name:{type:"string"},position:{type:"array",items:{type:"number"},minItems:3,maxItems:3},rotation:{type:"array",items:{type:"number"},minItems:3,maxItems:3},scale:{type:"array",items:{type:"number"},minItems:3,maxItems:3}},required:["name"],additionalProperties:false}},
{name:"material_set",description:"Set an object's material color, metallic, roughness, and opacity.",inputSchema:{type:"object",properties:{name:{type:"string"},color:{type:"string"},metallic:{type:"number",minimum:0,maximum:1},roughness:{type:"number",minimum:0,maximum:1},opacity:{type:"number",minimum:0.05,maximum:1}},required:["name"],additionalProperties:false}},
{name:"object_delete",description:"Delete an object by name.",inputSchema:{type:"object",properties:{name:{type:"string"}},required:["name"],additionalProperties:false}},
{name:"animation_keyframe",description:"Insert a transform keyframe for an object at a frame number.",inputSchema:{type:"object",properties:{name:{type:"string"},frame:{type:"integer",minimum:1,maximum:900}},required:["name","frame"],additionalProperties:false}},
{name:"render_settings",description:"Set animation output frame range and frames per second.",inputSchema:{type:"object",properties:{frameEnd:{type:"integer",minimum:2,maximum:900},fps:{type:"integer",enum:[24,30,60]}},additionalProperties:false}},
{name:"render_request",description:"Queue a render request in the editor. The connected app must be open; this does not claim MP4 encoding is available.",inputSchema:{type:"object",properties:{format:{type:"string",enum:["preview","mp4"]}},required:["format"],additionalProperties:false}}
];
async function readState(env){return await env.RADIN_STATE.get("scene","json")||{scene:{objects:[],keys:{},frameEnd:120,fps:30},commands:[]};}
async function writeState(env,s){await env.RADIN_STATE.put("scene",JSON.stringify(s));}
function auth(req,env){const h=req.headers.get("Authorization")||"";return !!env.MCP_TOKEN && h==="Bearer "+env.MCP_TOKEN;}
function toolResult(value){return {content:[{type:"text",text:JSON.stringify(value)}],structuredContent:value};}
async function callTool(name,args,env){
 const s=await readState(env);const objs=s.scene.objects;
 const find=n=>objs.find(o=>o.name===n);
 let result;
 if(name==="scene_get") result=s.scene;
 else if(name==="object_create"){
  const n=args.name||args.kind+"_"+(objs.length+1);const o={name:n,kind:args.kind,position:args.position||[0,1,0],rotation:[0,0,0],scale:[1,1,1],color:"#a5ef45",metalness:.1,roughness:.55,opacity:1};
  if(find(n))throw Error("An object with that name already exists.");objs.push(o);result=o;
 } else if(name==="object_transform"){
  const o=find(args.name);if(!o)throw Error("Object not found: "+args.name);if(args.position)o.position=args.position;if(args.rotation)o.rotation=args.rotation.map(v=>v*Math.PI/180);if(args.scale)o.scale=args.scale;result=o;
 } else if(name==="material_set"){
  const o=find(args.name);if(!o)throw Error("Object not found: "+args.name);for(const [a,b] of [["color","color"],["metallic","metalness"],["roughness","roughness"],["opacity","opacity"]])if(args[a]!==undefined)o[b]=args[a];result=o;
 } else if(name==="object_delete"){
  const i=objs.findIndex(o=>o.name===args.name);if(i<0)throw Error("Object not found: "+args.name);objs.splice(i,1);result={deleted:args.name};
 } else if(name==="animation_keyframe"){
  const o=find(args.name);if(!o)throw Error("Object not found: "+args.name);(s.scene.keys[o.name]??=[]).push({frame:args.frame,position:o.position,rotation:o.rotation,scale:o.scale});result={name:o.name,frame:args.frame};
 } else if(name==="render_settings"){
  if(args.frameEnd)s.scene.frameEnd=args.frameEnd;if(args.fps)s.scene.fps=args.fps;result={frameEnd:s.scene.frameEnd,fps:s.scene.fps};
 } else if(name==="render_request"){
  const cmd={id:crypto.randomUUID(),type:"render_request",format:args.format||"preview",createdAt:Date.now()};s.commands.push(cmd);result={queued:true,commandId:cmd.id,format:cmd.format};
 } else throw Error("Unknown tool: "+name);
 await writeState(env,s);return result;
}
export default {
 async fetch(req,env){
  if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
  const url=new URL(req.url);
  if(!auth(req,env))return json({error:"Unauthorized. Configure the MCP bearer token."},401);
  if(url.pathname==="/health")return json({ok:true,service:"Radin Blender Studio MCP",protocol:"2025-11-25"});
  if(url.pathname==="/bridge/sync"&&req.method==="POST"){
   const body=await req.json();
   if(!body||!Array.isArray(body.objects))return json({error:"Expected scene objects"},400);
   const s=await readState(env);
   s.scene={...s.scene,...body};
   await writeState(env,s);
   return json({ok:true,objectCount:s.scene.objects.length});
  }
  if(url.pathname==="/bridge/poll"&&req.method==="GET"){
   const s=await readState(env);return json({scene:s.scene,commands:s.commands});
  }
  if(url.pathname==="/bridge/ack"&&req.method==="POST"){
   const body=await req.json();const s=await readState(env);s.commands=s.commands.filter(c=>c.id!==body.id);await writeState(env,s);return json({ok:true});
  }
  if(url.pathname!=="/mcp"||req.method!=="POST")return json({error:"Not found"},404);
  let msg;try{msg=await req.json()}catch{return json({error:"Invalid JSON"},400)}
  const base={jsonrpc:"2.0",id:msg.id??null};
  if(msg.method==="notifications/initialized")return new Response(null,{status:202,headers:cors});
  if(msg.method==="initialize")return json({...base,result:{protocolVersion:msg.params?.protocolVersion||"2025-11-25",capabilities:{tools:{listChanged:false}},serverInfo:{name:"radin-blender-studio",version:"0.1.0"}}});
  if(msg.method==="ping")return json({...base,result:{}});
  if(msg.method==="tools/list")return json({...base,result:{tools}});
  if(msg.method==="tools/call"){
   try{const value=await callTool(msg.params?.name,msg.params?.arguments||{},env);return json({...base,result:toolResult(value)})}
   catch(e){return json({...base,result:{content:[{type:"text",text:String(e.message||e)}],isError:true}})}
  }
  return json({jsonrpc:"2.0",id:msg.id??null,error:{code:-32601,message:"Method not found"}},200);
 }
};