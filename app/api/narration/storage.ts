import { env } from "cloudflare:workers";
export const bucket = () => (env as Cloudflare.Env).BUCKET;
export const ownerKey = "dangerous-forest/author";
export const prefix = "dangerous-forest/narration/";
export function actor(request: Request) {
  return request.headers.get("oai-authenticated-user-id") || (process.env.NODE_ENV === "development" ? "local-preview-author" : null);
}
export function json(data: unknown, status = 200) {
  return Response.json(data, {status, headers: {"Cache-Control": "no-store"}});
}
