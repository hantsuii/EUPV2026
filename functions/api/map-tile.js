const TILE_BASE = "https://tile.openstreetmap.org";
const TILE_USER_AGENT = "EUPV2026 Delivery Address Map/1.0 (+https://github.com/hantsuii/EUPV2026/issues)";

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers:{ "Content-Type":"application/json; charset=utf-8", "Cache-Control":"no-store" } });
}

export async function onRequestGet({ request }) {
  const url = new URL(request.url);
  const z = Number(url.searchParams.get("z"));
  const x = Number(url.searchParams.get("x"));
  const y = Number(url.searchParams.get("y"));
  if (![z, x, y].every(Number.isInteger) || z < 0 || z > 19 || x < 0 || y < 0 || x >= 2 ** z || y >= 2 ** z) {
    return json({ error:"Invalid tile coordinates" }, 400);
  }
  const origin = url.origin;
  try {
    const upstream = await fetch(TILE_BASE + "/" + z + "/" + x + "/" + y + ".png", {
      headers:{
        "Accept":"image/png,image/*;q=0.8,*/*;q=0.5",
        "User-Agent":TILE_USER_AGENT,
        "Referer":origin + "/"
      },
      cf:{ cacheEverything:true }
    });
    if (!upstream.ok) return new Response("Map tile unavailable", { status:upstream.status, headers:{ "Cache-Control":"no-store", "Content-Type":"text/plain; charset=utf-8" } });
    const headers = new Headers(upstream.headers);
    headers.set("Content-Type", "image/png");
    if (!headers.has("Cache-Control")) headers.set("Cache-Control", "public, max-age=604800");
    headers.set("X-Content-Type-Options", "nosniff");
    return new Response(upstream.body, { status:200, headers });
  } catch {
    return new Response("Map tile service unavailable", { status:502, headers:{ "Cache-Control":"no-store", "Content-Type":"text/plain; charset=utf-8" } });
  }
}

export function onRequest() {
  return json({ error:"Method not allowed" }, 405);
}
