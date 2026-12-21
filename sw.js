/* Hoshi service worker v2: open instantly from the saved copy, refresh it quietly in the background */
const V='hoshi-v2';
let pend=false;
self.addEventListener('message',e=>{if(e.data==='hoshi-check'&&pend&&e.source){pend=false;e.source.postMessage('hoshi-updated')}});
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(V).then(c=>c.addAll(['./','./index.html','./manifest.json'])).catch(()=>{}))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const q=e.request;if(q.method!=='GET')return;const u=new URL(q.url);if(u.origin!==location.origin)return;if(u.searchParams.has('fresh'))return;
 if(/news\.json$/.test(u.pathname)){e.respondWith(fetch(q).catch(()=>caches.match(q,{ignoreSearch:true})));return}
 const nav=q.mode==='navigate',key=nav?new Request(new URL('./index.html',self.registration.scope)):q;
 const work=caches.open(V).then(async c=>{const hit=await c.match(key,{ignoreSearch:true});
  const net=(nav?fetch(q.url,{cache:'no-cache',credentials:'same-origin'}):fetch(q)).then(async r=>{if(r&&r.ok&&r.type==='basic'){if(nav&&hit){const a=await hit.clone().text(),b=await r.clone().text();if(a!==b){await c.put(key,r.clone());pend=true;(await self.clients.matchAll({type:'window',includeUncontrolled:true})).forEach(x=>x.postMessage('hoshi-updated'))}}else await c.put(key,r.clone())}return r});
  return{hit,net}});
 e.respondWith(work.then(({hit,net})=>hit||net));
 e.waitUntil(work.then(({net})=>net.catch(()=>{})));
});
