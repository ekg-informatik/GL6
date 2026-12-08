/* GL 6: Offline-Kopie der Seite. Netz zuerst (immer beim Server nachfragen, Seiten höchstens 8, Rest 3 Sekunden), sonst gespeicherte Kopie.
   Alle Apps teilen sich talib47.github.io: hier werden nur Caches mit dem Präfix „gl6-“ gelöscht. */
const CACHE="gl6-v1";
const CORE=["./","index.html","lehrer/","manifest-lehrer.webmanifest","manifest.webmanifest","icon.svg","favicon.ico","fonts/ahl-latin.woff2","fonts/ahm-latin.woff2","fonts/lilita-latin.woff2","fonts/fredoka-latin-500.woff2","fonts/fredoka-latin-600.woff2","fonts/fredoka-latin-700.woff2","vendor/supabase.js"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(CACHE).then(c=>Promise.all(CORE.map(u=>c.add(u).catch(()=>{})))));self.skipWaiting()});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith("gl6-")&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{
  const r=e.request,u=new URL(r.url);
  const lib=u.hostname==="cdn.jsdelivr.net",same=u.origin===location.origin&&u.pathname.startsWith(new URL(self.registration.scope).pathname);
  if(r.method!=="GET"||(!same&&!lib)||(same&&u.pathname.endsWith("version.txt")))return;
  e.respondWith((async()=>{
    const c=await caches.open(CACHE),seite=/\/lehrer\.html$/.test(u.pathname)?null:/\/lehrer\/(index\.html)?$/.test(u.pathname)?"lehrer/":"index.html";
    const net=(r.mode==="navigate"?fetch(r.url,{cache:"no-cache",credentials:"same-origin"}):fetch(r,{cache:"no-cache"})).then(res=>{if(res&&res.ok)(r.mode!=="navigate"||seite)&&c.put(r.mode==="navigate"?seite:r,res.clone());return res});
    const t=new Promise(res=>setTimeout(()=>res(null),r.mode==="navigate"?8000:3000));
    try{const res=await Promise.race([net,t]);if(res)return res}catch(err){}
    return (r.mode==="navigate"&&!seite?null:await c.match(r.mode==="navigate"?seite:r,{ignoreSearch:true}))||net;
  })());
});
