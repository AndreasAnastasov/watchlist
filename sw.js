// Watchlist: opens at once and without internet. The page comes from the store, a newer one is fetched behind it.
const PAGE='watchlist-page-1',IMG='watchlist-img-1',MAX=400;
addEventListener('install',e=>{skipWaiting();e.waitUntil(caches.open(PAGE).then(c=>c.addAll(['./','manifest.webmanifest','icon-180.png','icon-192.png'].map(u=>new Request(u,{cache:'reload'})))))});
addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k!==PAGE&&k!==IMG)await caches.delete(k);await clients.claim()})()));
let news=null; // did the last start bring a newer page?
addEventListener('message',e=>{if(e.data==='new?'&&news)e.waitUntil(news.then(n=>n&&e.source.postMessage('new')))});
async function page(e){
  const c=await caches.open(PAGE),old=await c.match('./'),was=old?old.clone().text():null;let fresh=false;
  const net=(async()=>{const r=await fetch('./',{cache:'no-cache'});if(r.ok){const t=await r.clone().text();await c.put('./',r.clone());fresh=!!old&&await was!==t}return r})();
  news=net.then(()=>fresh,()=>false);
  if(!old)return net;e.waitUntil(net.catch(()=>{}));return old;
}
// fonts and posters hardly change: keep them
async function keep(name,req){
  const c=await caches.open(name),hit=await c.match(req.url);if(hit)return hit;
  let r;try{r=await fetch(req.url,{mode:'cors',credentials:'omit',referrerPolicy:'no-referrer'})}catch{return fetch(req)}
  if(r.ok){await c.put(req.url,r.clone());if(name===IMG){const k=await c.keys();for(const x of k.slice(0,Math.max(0,k.length-MAX)))await c.delete(x)}}
  return r;
}
addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);if(r.method!=='GET')return;
  if(r.mode==='navigate')return e.respondWith(page(e));
  if(u.origin===location.origin)return e.respondWith(caches.match(r,{ignoreSearch:true}).then(h=>h||fetch(r)));
  if(/^fonts\.(googleapis|gstatic)\.com$/.test(u.host))return e.respondWith(keep(PAGE,r));
  if(r.destination==='image')return e.respondWith(keep(IMG,r));
});
