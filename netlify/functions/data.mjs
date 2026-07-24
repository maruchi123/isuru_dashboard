// Storage endpoint for the Isuru sales dashboard.
// Holds one encrypted block of text per passphrase. It cannot read the contents:
// the dashboard encrypts everything in the browser before sending it here.
import { getStore } from "@netlify/blobs";

const ok = (body) =>
  new Response(JSON.stringify(body), {
    status: 200,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });

export default async (req) => {
  const id = new URL(req.url).searchParams.get("id") || "";

  // the id is a hash of the passphrase, so it is always plain hex
  if (!/^[a-f0-9]{8,64}$/.test(id)) {
    return new Response(JSON.stringify({ error: "bad id" }), { status: 400 });
  }

  const store = getStore({ name: "isuru-sync", consistency: "strong" });

  if (req.method === "GET") {
    const rec = await store.get(id, { type: "json" });
    return ok(rec || null);
  }

  if (req.method === "POST") {
    const body = await req.json();
    if (typeof body?.blob !== "string" || body.blob.length > 40_000_000) {
      return new Response(JSON.stringify({ error: "bad body" }), { status: 400 });
    }
    await store.setJSON(id, { blob: body.blob, updated_at: new Date().toISOString() });
    return ok({ saved: true });
  }

  return new Response(JSON.stringify({ error: "method not allowed" }), { status: 405 });
};

export const config = { path: "/api/data" };
