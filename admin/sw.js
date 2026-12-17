/* ==========================================================================
   ADMIN PORTAL SERVICE WORKER (PWA)
   Caches admin app shell, assets and views for reliable desktop & mobile PWA.
   ========================================================================== */

"use strict";

const CACHE_NAME = "qr-admin-shell-v10";

const SHELL_ASSETS = [
  "./",
  "./index.html",
  "./login.html",
  "./manifest.json",
  "./css/style.css",
  "./css/print.css",
  "./assets/app-icon.png",
  "./assets/apple-touch-icon.png",
  "./assets/favicon.png",
  "./assets/icon-192.png",
  "./assets/icon-512.png",
  "./js/qrcode.min.js",
  "./js/firebase-config.js",
  "./js/db.js",
  "./js/auth.js",
  "./js/dashboard.js",
  "./js/orders.js",
  "./js/kitchen.js",
  "./js/menu.js",
  "./js/tables.js",
  "./js/deals.js",
  "./js/feedback.js",
  "./js/staff.js",
  "./js/reports.js",
  "./js/settings.js",
  "./js/super-admin.js",
  "./js/app.js"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(SHELL_ASSETS))
      .catch((err) => console.warn("Admin SW precache warning:", err))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  // For HTML navigations, JS, and CSS: Network first, fall back to cache
  const isCodeOrDoc =
    req.mode === "navigate" ||
    req.headers.get("accept")?.includes("text/html") ||
    /\.(html|js|css)(\?.*)?$/i.test(req.url);

  if (isCodeOrDoc) {
    event.respondWith(
      fetch(req, { cache: "no-store" })
        .then((res) => {
          if (res && res.ok && req.url.startsWith("http")) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
          }
          return res;
        })
        .catch(() => caches.match(req).then((cached) => cached || caches.match("./index.html")))
    );
    return;
  }

  // Static assets: Cache first, fallback to network
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((networkRes) => {
        if (networkRes && networkRes.ok && req.url.startsWith("http")) {
          const clone = networkRes.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
        }
        return networkRes;
      }).catch(() => null);
    })
  );
});
