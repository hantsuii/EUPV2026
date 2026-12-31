const PHOTON_URL = "https://photon.komoot.io/api/";
const NOMINATIM_URL = "https://nominatim.openstreetmap.org/search";

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers:{ "Content-Type":"application/json; charset=utf-8", "Cache-Control":"no-store", ...extraHeaders }
  });
}

export async function onRequestPost({ request }) {
  let body;
  try { body = await request.json(); } catch { return json({ error:"Invalid JSON" }, 400); }

  const query = body && typeof body.query === "string" ? body.query.trim() : "";
  if (!query || query.length > 1000) return json({ error:"Invalid address query" }, 400);

  const url = new URL(PHOTON_URL);
  url.searchParams.set("q", query);
  url.searchParams.set("limit", "1");
  url.searchParams.set("lang", "en");
  try {
    const upstream = await fetch(url, { headers:{ Accept:"application/geo+json, application/json" } });
    if (!upstream.ok) {
      if ([502, 503, 504, 521].includes(upstream.status)) return locateWithNominatim(query);
      const retryAfter = upstream.headers.get("Retry-After");
      return json({ error:"Photon HTTP " + upstream.status }, upstream.status, retryAfter ? { "Retry-After":retryAfter } : {});
    }

    const data = await upstream.json();
    const coordinates = data && data.features && data.features[0] && data.features[0].geometry && data.features[0].geometry.coordinates;
    return json({ coordinates:Array.isArray(coordinates) && coordinates.length >= 2 ? coordinates.slice(0, 2) : null, provider:"Photon" });
  } catch {
    return locateWithNominatim(query);
  }
}

async function locateWithNominatim(query) {
  const url = new URL(NOMINATIM_URL);
  url.searchParams.set("q", query);
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("limit", "1");
  try {
    const response = await fetch(url, {
      headers:{ Accept:"application/json", "User-Agent":"EUPV2026 Delivery Address Map/1.0 (+https://github.com/hantsuii/EUPV2026/issues)" }
    });
    if (!response.ok) return json({ error:"Photon and Nominatim unavailable (HTTP " + response.status + ")" }, 502);
    const data = await response.json();
    const first = Array.isArray(data) ? data[0] : null;
    const lat = first ? Number(first.lat) : NaN;
    const lon = first ? Number(first.lon) : NaN;
    const coordinates = Number.isFinite(lat) && Number.isFinite(lon) ? [lon, lat] : null;
    return json({ coordinates, provider:"Nominatim" });
  } catch {
    return json({ error:"Photon and Nominatim are unavailable" }, 502);
  }
}

export function onRequest() {
  return json({ error:"Method not allowed" }, 405);
}
