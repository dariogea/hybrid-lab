const V='hl-v51',FILES=["./", "index.html", "demo/demo.json", "worker.js", "manifest.webmanifest", "vendor/fflate.js", "vendor/three.min.js", "vendor/supabase.js", "fonts/ibm-plex-mono-latin-500-normal.woff2", "fonts/ibm-plex-mono-latin-600-normal.woff2", "fonts/inter-latin-400-normal.woff2", "fonts/inter-latin-500-normal.woff2", "fonts/inter-latin-600-normal.woff2", "fonts/space-grotesk-latin-500-normal.woff2", "fonts/space-grotesk-latin-600-normal.woff2", "fonts/space-grotesk-latin-700-normal.woff2", "icons/apple-touch-icon.png", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-1024.png", "icons/icon-maskable-512.png"];
const APP_ENTRY=new URL('index.html',self.registration.scope).href;
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(V).then(cache=>cache.addAll(FILES)));
});
self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(
    keys.filter(key=>key!==V&&/^hl-v\d+$/.test(key)).map(key=>caches.delete(key))
  )).then(()=>self.clients.claim()));
});
async function appNavigation(request){
  const cache=await caches.open(V);
  const cached=()=>cache.match(APP_ENTRY);
  let response;
  try{
    response=await fetch(request);
  }catch(error){
    const fallback=await cached();
    if(fallback)return fallback;
    throw error;
  }
  if(response.ok&&!response.redirected&&response.headers.get('content-type')?.includes('text/html')){
    try{await cache.put(APP_ENTRY,response.clone())}catch{}
  }else if(response.status>=500){
    return (await cached())||response;
  }
  return response;
}
self.addEventListener('fetch',event=>{
  const request=event.request,url=new URL(request.url);
  if(request.method!=='GET'||url.origin!==location.origin)return;
  if(request.mode==='navigate'){
    if(url.pathname===new URL(self.registration.scope).pathname||url.pathname===new URL(APP_ENTRY).pathname){
      event.respondWith(appNavigation(request));
    }
    return;
  }
  event.respondWith(caches.open(V).then(cache=>cache.match(request,{ignoreSearch:true})).then(cached=>cached||fetch(request)));
});
self.addEventListener('message',event=>{
  if(event.data?.type==='HL_ACTIVATE_UPDATE')event.waitUntil(self.skipWaiting());
});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{const c=cs.find(x=>'focus' in x);return c?c.focus():self.clients.openWindow('./#inicio')}))});
