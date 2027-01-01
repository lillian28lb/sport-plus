// Sport+ : toujours la dernière version quand il y a du réseau, la copie en cache sinon.
const C='sportplus-v1';
self.addEventListener('install',e=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
 // pose/ (analyse des reps) et voix/*.mp3 (coach des finishers) ne changent pas. Téléchargés une seule fois.
 if(/\/pose\/|\/voix\/.+\.mp3$/.test(new URL(r.url).pathname)){e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>{if(res.ok){const c=res.clone();e.waitUntil(caches.open(C).then(x=>x.put(r,c)).catch(()=>{}))}return res})));return}
 e.respondWith(fetch(r.url,{cache:'no-store',credentials:'same-origin'}).then(res=>{if(res.ok){const c=res.clone();caches.open(C).then(x=>x.put(r,c))}return res}).catch(()=>caches.match(r,{ignoreSearch:true})))});
