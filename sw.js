/* Hoshi service worker v3
   - Opens the app straight from the copy saved on the phone (no download at launch).
   - Keeps permanent copies of cover art and fonts, so they appear instantly.
   - Only news.json goes to the network first. The page itself checks for new versions. */
const V='hoshi-v3',IMG='hoshi-img-v1',FONT='hoshi-font-v1',KEEP=[V,IMG,FONT];
const IDX=new URL('./index.html',self.registration.scope).href;
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(V).then(c=>Promise.all(['./index.html','./manifest.json','./icon-180.png','./icon-192.png'].map(u=>c.add(new Request(u,{cache:'no-cache'})).catch(()=>{})))))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>!KEEP.includes(x)).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
let puts=0;
async function trim(c,max){if(++puts%25)return;const k=await c.keys();for(let i=0;i<k.length-max;i++)await c.delete(k[i])}
async function img(q){const c=await caches.open(IMG),hit=await c.match(q.url);if(hit)return hit;let r=null;try{r=await fetch(q.url,{mode:'cors',credentials:'omit'})}catch(e){}if(!r||!r.ok){try{r=await fetch(q)}catch(e){return Response.error()}}if(r.ok||r.type==='opaque')c.put(q.url,r.clone()).then(()=>trim(c,800)).catch(()=>{});return r}
async function font(q){const c=await caches.open(FONT),hit=await c.match(q.url);if(hit)return hit;const r=await fetch(q);if(r.ok||r.type==='opaque')c.put(q.url,r.clone()).catch(()=>{});return r}
async function page(){const c=await caches.open(V),hit=await c.match(IDX);if(hit)return hit;const r=await fetch(IDX,{cache:'no-cache'});if(r.ok)c.put(IDX,r.clone()).catch(()=>{});return r}
async function stat(q){const c=await caches.open(V),hit=await c.match(q,{ignoreSearch:true});if(hit)return hit;const r=await fetch(q);if(r.ok&&r.type==='basic')c.put(q,r.clone()).catch(()=>{});return r}
self.addEventListener('fetch',e=>{const q=e.request;if(q.method!=='GET')return;const u=new URL(q.url);
 if(u.searchParams.has('fresh'))return;
 if(q.destination==='image'||/\.(png|jpe?g|webp|gif|avif)$/i.test(u.pathname))return e.respondWith(u.origin===location.origin&&/icon-/.test(u.pathname)?stat(q):img(q));
 if(/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname))return e.respondWith(font(q));
 if(u.origin!==location.origin)return;
 if(/news\.json$/.test(u.pathname))return e.respondWith(fetch(q).catch(()=>caches.match(q,{ignoreSearch:true})));
 if(q.mode==='navigate')return e.respondWith(page().catch(()=>caches.match(IDX)));
 e.respondWith(stat(q).catch(()=>fetch(q)));
});
