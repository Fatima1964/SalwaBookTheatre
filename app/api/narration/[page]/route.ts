import { isStoryPage } from "../../../book";
import { actor, bucket, json, ownerKey, prefix } from "../storage";
export const dynamic = "force-dynamic";
type RouteContext = {params: Promise<{page: string}>};
const maxBytes = 15 * 1024 * 1024;
export async function GET(request: Request, ctx: RouteContext) {
  const {page} = await ctx.params;
  if (!isStoryPage(page)) return json({error:"Unknown page."},404);
  const store = bucket();
  if (!store) return json({error:"Storage unavailable."},503);
  const item = await store.get(prefix + page, {range: request.headers});
  if (!item) return json({error:"No narration yet."},404);
  const headers = new Headers({"Cache-Control":"private, no-cache","Accept-Ranges":"bytes","ETag":item.httpEtag,"X-Content-Type-Options":"nosniff"});
  item.writeHttpMetadata(headers);
  const range = item.range;
  if (range && "offset" in range && "length" in range && range.offset !== undefined && range.length !== undefined && range.length > 0) {
    headers.set("Content-Range", "bytes "+range.offset+"-"+(range.offset+range.length-1)+"/"+item.size);
    headers.set("Content-Length",String(range.length));
    return new Response(item.body,{status:206,headers});
  }
  headers.set("Content-Length",String(item.size));
  return new Response(item.body,{headers});
}
export async function PUT(request: Request, ctx: RouteContext) {
  const {page} = await ctx.params;
  if (!isStoryPage(page)) return json({error:"Unknown page."},404);
  const user = actor(request);
  if (!user) return json({error:"Sign in to the website to save your narration."},401);
  const mime = (request.headers.get("content-type") || "").split(";")[0].toLowerCase();
  if (!["audio/webm","audio/ogg","audio/mp4","audio/mpeg","audio/wav","audio/x-wav","video/mp4"].includes(mime)) return json({error:"This recording format is unsupported."},415);
  if (Number(request.headers.get("Content-Length")) > maxBytes) return json({error:"This recording exceeds 15 MB."},413);
  const store = bucket();
  if (!store) return json({error:"Recording storage is unavailable."},503);
  const bytes = await request.arrayBuffer();
  if (!bytes.byteLength || bytes.byteLength > maxBytes) return json({error:"The recording is empty or exceeds 15 MB."},400);
  let owner = await store.get(ownerKey);
  if (!owner) {
    const claim = await store.put(ownerKey,user,{onlyIf:{etagDoesNotMatch:"*"}});
    if (!claim) owner = await store.get(ownerKey);
  }
  if (owner && (await owner.text()) !== user) return json({error:"Only the author edits this narration."},403);
  const revision = request.headers.get("X-Recording-Revision");
  const saved = await store.put(prefix+page, bytes, {
    httpMetadata:{contentType:mime}, onlyIf: revision ? {etagMatches:revision} : {etagDoesNotMatch:"*"}
  });
  if (!saved) return json({error:"Another take was saved for this page. Review it before replacing it."},409);
  return json({revision:saved.etag});
}
