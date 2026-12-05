/* ==========================================================================
   APP-SHELL SERVICE WORKER

   Keeps the menu, admin shell and static assets available offline. HTML and
   config.js are network-first so copy changes and plan dates update as soon
   as a device is online again.
   ========================================================================== */

"use strict";

const CACHE_NAME = "qr-menu-shell-20261206b";
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./menu.html",
  "./landing.html",
  "./config.js",
  "./manifest.json",
  "./css/style.css",
  "./css/home.css",
  "./css/landing.css",
  "./js/tenant.js",
  "./js/super-credentials.js",
  "./js/main.js",
  "./js/home.js",
  "./js/landing.js",
  "./js/pwa.js",
  "./assets/home-hero-bg.jpg",
  "./assets/home-chef-cta.jpg",
  "./assets/logo.jpg",
  "./assets/logo.svg",
  "./assets/favicon.ico",
  "./assets/favicon.png",
  "./assets/apple-touch-icon.png",
  "./assets/icon-192.png",
  "./assets/icon-512.png",
  "./admin/login.html",
  "./admin/index.html",
  "./admin/css/style.css",
  "./admin/js/app.js",
  "./admin/js/auth.js",
  "./admin/js/db.js",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        Promise.all(
          CORE_ASSETS.map((url) =>
            fetch(url, { cache: "reload" }).then((response) => {
              if (response.ok) return cache.put(url, response);
            })
          )
        )
      )
      .catch(() => {})
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

function isNetworkFirst(url, request) {
  return (
    request.mode === "navigate" ||
    /\.(html|js|css)(\?.*)?$/i.test(url.pathname)
  );
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (
    url.pathname.endsWith("/js/supabase.js") ||
    url.pathname.endsWith("/js/super-credentials.js")
  ) {
    event.respondWith(fetch(request));
    return;
  }

  if (isNetworkFirst(url, request)) {
    event.respondWith(
      fetch(request, { cache: "no-store" })
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          return response;
        })
        .catch(() =>
          caches.match(request, { ignoreSearch: true }).then((cached) => {
            if (cached) return cached;
            if (url.searchParams.has("r") || url.searchParams.has("table") || url.pathname.endsWith("/menu.html")) {
              return caches.match("./menu.html");
            }
            return caches.match("./index.html");
          })
        )
    );
    return;
  }

  event.respondWith(
    caches.match(request, { ignoreSearch: true }).then((cached) => {
      const network = fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => cached);

      return cached || network;
    })
  );
});
