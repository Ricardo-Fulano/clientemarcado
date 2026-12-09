// Scope restricted to /painel/commerce/. No offline caching, sync, push or media uploads.
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
// A network-only worker for the separately installed import app. No other scopes changed.
self.addEventListener('fetch',()=>{});
