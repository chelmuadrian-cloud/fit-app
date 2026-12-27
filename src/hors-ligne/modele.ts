/** Tous les caches de l'app commencent ainsi : on ne touche jamais à ceux d'une autre app du même domaine. */
export const PREFIXE = 'fit-app-'

export const cachesPerimes = (noms: string[], actuel: string): string[] =>
  noms.filter((n) => n.startsWith(PREFIXE) && n !== actuel)

/** Le programme qui garde l'app sur le téléphone. Il n'agit que sous /fit-app/. */
export function ecrireServiceWorker(base: string, version: string, fichiers: string[]): string {
  return `const BASE=${JSON.stringify(base)},PREFIXE=${JSON.stringify(PREFIXE)},CACHE=PREFIXE+${JSON.stringify(version)};
const FICHIERS=${JSON.stringify([base, ...fichiers.filter((f) => f !== 'index.html').map((f) => base + f)])};
const cachesPerimes=${cachesPerimes.toString()};
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FICHIERS.map(u=>new Request(u,{cache:'reload'}))))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(n=>Promise.all(cachesPerimes(n,CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('message',e=>{if(e.data==='installer')self.skipWaiting()});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin||!u.pathname.startsWith(BASE))return;
  const cle=e.request.mode==='navigate'?BASE:u.pathname;
  e.respondWith(caches.open(CACHE).then(c=>c.match(cle)).then(r=>r||fetch(e.request)));
});
`
}
