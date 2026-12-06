/* global BUILD_ID, APP_FILES */
importScripts("./app-assets.js");

const prefix = `drive-study:${self.registration.scope}:`;
const cacheName = prefix + BUILD_ID;
const entry = new URL("index.html", self.registration.scope).href;
const assets = new Set(APP_FILES.map(path => new URL(path, self.registration.scope).href));

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    const files = [...assets];
    try {
      for (let index = 0; index < files.length; index += 12) {
        const requests = files.slice(index, index + 12).map(url => new Request(url, { cache: "reload" }));
        await cache.addAll(requests);
      }
    } catch (error) {
      await caches.delete(cacheName);
      throw error;
    }
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(prefix) && key !== cacheName).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  const navigation = request.mode === "navigate" && url.href.startsWith(self.registration.scope);
  if (!navigation && !assets.has(url.href)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    return (await cache.match(navigation ? entry : request)) || fetch(request);
  })());
});
