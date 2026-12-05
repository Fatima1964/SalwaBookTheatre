import { getStore } from "@netlify/blobs";
import { handleNarration } from "../narration-api.mjs";

export default async function narration(request, context) {
  const production = context.deploy.context === "production";
  const name = production ? "forest-narration" : "forest-narration-preview-" + context.deploy.id;
  try {
    const store = getStore({ name, consistency: "strong" });
    return await handleNarration(request, store, Netlify.env.get("STORYBOOK_AUTHOR_CODE"));
  } catch (error) {
    console.error("Narration request failed", error.name, error.message);
    return Response.json({error:"Narration is temporarily unavailable."}, {status:503,headers:{"Cache-Control":"no-store"}});
  }
}

export const config = { path: ["/api/narration", "/api/narration/*"] };
