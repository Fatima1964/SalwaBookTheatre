import { isStoryPage } from "../app/book.ts";

const cookieName = "__Host-forest-author";
const sessionTime = 12 * 60 * 60;
const maxBytes = 15 * 1024 * 1024;
const audioTypes = new Set(["audio/webm","audio/ogg","audio/mp4","audio/mpeg","audio/wav","audio/x-wav","video/mp4"]);
const encode = value => new TextEncoder().encode(value);
const reply = (body, status = 200, headers = {}) => Response.json(body, {
  status, headers: {"Cache-Control":"no-store", ...headers}
});

async function authorKey(code) {
  return crypto.subtle.importKey("raw", encode(code), {name:"HMAC",hash:"SHA-256"}, false, ["sign","verify"]);
}
function signatureHex(buffer) {
  return Array.from(new Uint8Array(buffer), byte => byte.toString(16).padStart(2,"0")).join("");
}
async function signedIn(request, key) {
  const cookie = (request.headers.get("Cookie") || "").split(/;\s*/).find(c => c.startsWith(cookieName+"="));
  const match = cookie?.slice(cookieName.length+1).match(/^(\d{10})\.([a-f0-9]{64})$/);
  if (!key || !match || Number(match[1]) <= Date.now()/1000) return false;
  const signature = Uint8Array.from(match[2].match(/../g), value => parseInt(value,16));
  return crypto.subtle.verify("HMAC", key, signature, encode("author:"+match[1]));
}
async function signIn(request, key, code) {
  if (!key) return reply({error:"Author access is unavailable."},503);
  if (!request.headers.get("Content-Type")?.startsWith("application/json")) return reply({error:"Expected JSON."},415);
  const body = await request.json().catch(() => null);
  if (typeof body?.code !== "string" || body.code.length > 256) return reply({error:"Invalid code."},401);
  const expected = await crypto.subtle.sign("HMAC", key, encode(code));
  if (!await crypto.subtle.verify("HMAC", key, expected, encode(body.code))) return reply({error:"Invalid code."},401);
  const expires = Math.floor(Date.now()/1000) + sessionTime;
  const signature = signatureHex(await crypto.subtle.sign("HMAC", key, encode("author:"+expires)));
  return reply({editable:true},200,{
    "Set-Cookie":cookieName+"="+expires+"."+signature+"; Path=/; Max-Age="+sessionTime+"; HttpOnly; Secure; SameSite=Strict"
  });
}

function readAudio(request, item) {
  const blob = item.data;
  const headers = new Headers({"Content-Type":item.metadata.type,"Accept-Ranges":"bytes",
    "Cache-Control":"private, no-cache","X-Content-Type-Options":"nosniff"});
  if (item.etag) headers.set("ETag",item.etag);
  const range = request.headers.get("Range");
  let start = 0, end = blob.size-1;
  if (range) {
    const parts = /^bytes=(\d*)-(\d*)$/.exec(range);
    if (parts && (parts[1] || parts[2])) {
      start = parts[1] ? Number(parts[1]) : Math.max(0,blob.size-Number(parts[2]));
      end = parts[1] && parts[2] ? Math.min(end,Number(parts[2])) : end;
      if (start > end || !Number.isSafeInteger(start) || !Number.isSafeInteger(end))
        return new Response(null,{status:416,headers:{"Content-Range":"bytes */"+blob.size}});
      headers.set("Content-Range","bytes "+start+"-"+end+"/"+blob.size);
    }
  }
  headers.set("Content-Length",String(end-start+1));
  return new Response(request.method==="HEAD" ? null : blob.slice(start,end+1), {
    status:headers.has("Content-Range") ? 206 : 200,headers
  });
}

export async function handleNarration(request, store, authorCode) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/$/,"");
  const method = request.method;
  const origin = request.headers.get("Origin");
  if ((method==="PUT" || method==="POST") && origin && origin!==url.origin)
    return reply({error:"Open the author studio on this site."},403);
  const key = authorCode ? await authorKey(authorCode) : null;
  if (path==="/api/narration/session" && method==="POST") return signIn(request,key,authorCode);
  if (path==="/api/narration" && method==="GET") {
    const {blobs} = await store.list({prefix:"page/"});
    const tracks = Object.fromEntries(blobs.map(b => [b.key.slice(5),b.etag]).filter(([id])=>isStoryPage(id)));
    return reply({tracks,editable:await signedIn(request,key),authorAccess:"code"});
  }
  const page = /^\/api\/narration\/(\d+)$/.exec(path)?.[1];
  if (!page || !isStoryPage(page)) return reply({error:"Unknown page."},404);
  const objectKey = "page/"+page;
  if (method==="GET" || method==="HEAD") {
    const item = await store.getWithMetadata(objectKey,{type:"blob"});
    return item ? readAudio(request,item) : reply({error:"No narration yet."},404);
  }
  if (method!=="PUT") return reply({error:"Method not supported."},405,{Allow:"GET, HEAD, PUT"});
  if (!await signedIn(request,key)) return reply({error:"Sign in to the author studio to save narration."},401);
  const type = (request.headers.get("Content-Type")||"").split(";")[0].trim().toLowerCase();
  if (!audioTypes.has(type)) return reply({error:"Choose a supported audio file."},415);
  if (Number(request.headers.get("Content-Length"))>maxBytes) return reply({error:"Choose an audio file smaller than 15 MB."},413);
  const data = await request.arrayBuffer();
  if (!data.byteLength || data.byteLength>maxBytes) return reply({error:"The recording is empty or exceeds 15 MB."},400);
  const revision = request.headers.get("X-Recording-Revision");
  const result = await store.set(objectKey,data,{metadata:{type},
    ...(revision ? {onlyIfMatch:revision} : {onlyIfNew:true})});
  if (!result.modified) return reply({error:"A newer take exists. Review it before saving again."},409);
  return reply({revision:result.etag});
}
