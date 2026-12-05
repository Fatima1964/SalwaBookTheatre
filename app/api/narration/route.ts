import { actor, bucket, json, ownerKey, prefix } from "./storage";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  const store = bucket();
  if (!store) return json({error: "Narration storage is unavailable."},503);
  const [owner, list] = await Promise.all([store.get(ownerKey),store.list({prefix})]);
  const ownerId = await owner?.text();
  const user = actor(request);
  return json({editable: Boolean(user && (!ownerId || user === ownerId)),
    tracks: Object.fromEntries(list.objects.map(o => [o.key.slice(prefix.length), o.etag]))});
}
