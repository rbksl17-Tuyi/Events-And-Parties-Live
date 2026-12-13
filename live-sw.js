/* Live Future PWA: cache exclusivo de la interfaz. Nunca modifica localStorage. */
'use strict';
const PREFIX='ep-live-future-shell-';
const CACHE=PREFIX+'v14-pwa-arranque-constelaciones-8';
const ROOT=new URL(self.registration.scope);
const HOME=new URL('index.html',ROOT).href;
const ASSETS=['manifest.json','live-icon-192.png','live-icon-512.png','live-icon-192.png?v=2','live-icon-512.png?v=2'].map(x=>new URL(x,ROOT).href);
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{const cache=await caches.open(CACHE);await cache.addAll([HOME,...ASSETS].map(url=>new Request(url,{cache:'reload'})));await self.skipWaiting();})());
});
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{for(const key of await caches.keys())if(key.startsWith(PREFIX)&&key!==CACHE)await caches.delete(key);await self.clients.claim();})());
});
self.addEventListener('fetch',event=>{
 const req=event.request;if(req.method!=='GET')return;
 const url=new URL(req.url);if(url.origin!==ROOT.origin)return;
 const home=req.mode==='navigate'&&(url.pathname===ROOT.pathname||url.pathname===new URL(HOME).pathname);
 const asset=ASSETS.includes(url.href);if(!home&&!asset)return;
 // Normal icon launch: show the installed shell immediately if cached.
 // Refresh in the background; explicit query-string test links stay network-first.
 if(home&&!url.search){
  const cached=caches.open(CACHE).then(cache=>cache.match(HOME));
  const fresh=(async()=>{const cache=await caches.open(CACHE);const response=await fetch(req,{cache:'no-cache'});if(response.ok&&response.type==='basic'){try{await cache.put(HOME,response.clone());}catch(e){}}return response;})();
  event.waitUntil(fresh.then(()=>{},()=>{}));
  event.respondWith(cached.catch(()=>undefined).then(saved=>saved||fresh));
  return;
 }

 event.respondWith((async()=>{
  const cache=await caches.open(CACHE);const key=home?HOME:url.href;
  try{const response=await fetch(req,{cache:'no-cache'});if(response.ok&&response.type==='basic'){try{await cache.put(key,response.clone());}catch(e){/* storage may be full */}return response;}if(response.status<500)return response;const fallback=await cache.match(key);return fallback||response;}
  catch(e){const saved=await cache.match(key);if(saved)return saved;throw e;}
 })());
});
