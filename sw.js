// Strážca áut – service worker: push upozornenia a červené číslo na ikone
const ODZNAK = "./__odznak";

async function citajOdznak() {
  try {
    const r = await (await caches.open("strazca")).match(ODZNAK);
    return r ? (parseInt(await r.text(), 10) || 0) : 0;
  } catch { return 0; }
}
async function ulozOdznak(n) {
  try { await (await caches.open("strazca")).put(ODZNAK, new Response(String(n))); } catch {}
  try { n ? await self.navigator.setAppBadge(n) : await self.navigator.clearAppBadge(); } catch {}
}

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { body: e.data && e.data.text() }; }
  e.waitUntil((async () => {
    const n = (await citajOdznak()) + (Number(d.pocet) || 0);
    await ulozOdznak(n);
    // Safari vyžaduje, aby každý push zobrazil notifikáciu
    await self.registration.showNotification(d.title || "Strážca áut", {
      body: d.body || "",
      tag: d.tag || "strazca",
      icon: "ikona-192.png",
      badge: "ikona-192.png",
      data: { url: d.url || "./#nove" },
    });
  })());
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || "./", self.registration.scope).href;
  e.waitUntil((async () => {
    const okna = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const o of okna) {
      if (o.url.startsWith(self.registration.scope)) {
        try { o.postMessage({ typ: "otvor", url }); } catch {}
        return o.focus();
      }
    }
    return self.clients.openWindow(url);
  })());
});

self.addEventListener("message", (e) => {
  if (e.data && e.data.typ === "vynuluj") e.waitUntil(ulozOdznak(0));
});
