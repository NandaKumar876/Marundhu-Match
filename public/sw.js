const CACHE = "marundhu-v4";
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) =>
  e.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith("marundhu-") && key !== CACHE)
          await caches.delete(key);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("message", (e) => {
  if (e.data?.type !== "PREPARE") return;
  e.waitUntil(
    (async () => {
      try {
        const cache = await caches.open(CACHE);
        const html = await fetch("/patient", { cache: "reload" });
        if (!html.ok) throw Error();
        const content = await html.clone().text();
        await cache.put("/patient", html);
        const urls = [
          ...new Set([
            ...e.data.assets,
            ...Array.from(
              content.matchAll(
                /(?:src|href)="([^" ]*\/_next\/static\/[^" ]+)"/g,
              ),
              (m) => m[1],
            ),
            "/icon.svg",
            "/manifest.json",
          ]),
        ];
        for (const url of urls) {
          const asset = new URL(url, location.origin);
          if (
            asset.origin !== location.origin ||
            (!asset.pathname.startsWith("/_next/static/") &&
              !["/icon.svg", "/manifest.json"].includes(asset.pathname))
          )
            continue;
          const r = await fetch(url);
          if (!r.ok) throw Error();
          await cache.put(url, r);
        }
        e.ports[0].postMessage({ ok: true });
      } catch {
        e.ports[0].postMessage({ ok: false });
      }
    })(),
  );
});
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  if (u.pathname.startsWith("/_next/static/")) {
    e.respondWith(
      caches.match(e.request).then((hit) => hit || fetch(e.request)),
    );
    return;
  }
  if (
    e.request.mode === "navigate" &&
    ["/patient", "/rehearsal"].includes(u.pathname)
  )
    e.respondWith(
      fetch(e.request).catch(() =>
        caches.match("/patient").then((r) => r || Response.error()),
      ),
    );
});
