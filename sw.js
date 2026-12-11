const C='albidaya-gestion-v3';
const F=['./','index.html','style.css','app.js','recu.js','manifest.json','logo.png','icon-192.png','icon-512.png'];
// cache:'reload' = toujours télécharger une version fraîche à l'installation (pas la copie gardée par le navigateur)
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('albidaya-gestion-')&&n!==C).map(n=>caches.delete(n)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;e.respondWith(caches.open(C).then(c=>c.match(e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)))});
