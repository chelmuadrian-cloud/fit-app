/** Tous les caches de l'app commencent ainsi : on ne touche jamais à ceux d'une autre app du même domaine. */
export const PREFIXE = 'fit-app-'

export const cachesPerimes = (noms: string[], actuels: string[]): string[] =>
  noms.filter((n) => n.startsWith(PREFIXE) && !actuels.includes(n))

const adresses = (base: string, fichiers: string[]) => fichiers.filter((f) => f !== 'index.html').map((f) => base + f)

/**
 * Le programme qui garde l'app sur le téléphone. Il n'agit que sous /fit-app/.
 * La 3D (lourde) a son propre cache : une mise à jour de l'app ne la retélécharge que si elle a changé.
 */
export function ecrireServiceWorker(base: string, version: string, fichiers: string[], trois: { version: string; fichiers: string[] }): string {
  return `const BASE=${JSON.stringify(base)},CACHE=${JSON.stringify(PREFIXE + version)},CACHE3D=${JSON.stringify(`${PREFIXE}3d-${trois.version}`)};
const FICHIERS=${JSON.stringify([base, ...adresses(base, fichiers)])},TROISD=${JSON.stringify(adresses(base, trois.fichiers))};
const cachesPerimes=${cachesPerimes.toString()};
const garder=async(nom,liste)=>{const c=await caches.open(nom),manque=[];for(const u of liste)if(!await c.match(u))manque.push(new Request(u,{cache:'reload'}));if(manque.length)await c.addAll(manque)};
self.addEventListener('install',e=>e.waitUntil(garder(CACHE,FICHIERS).then(()=>garder(CACHE3D,TROISD))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(n=>Promise.all(cachesPerimes(n,[CACHE,CACHE3D]).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('message',e=>{if(e.data==='installer')self.skipWaiting()});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin||!u.pathname.startsWith(BASE))return;
  const cle=e.request.mode==='navigate'?BASE:u.pathname;
  e.respondWith(caches.open(CACHE).then(c=>c.match(cle)).then(r=>r||caches.open(CACHE3D).then(c=>c.match(cle))).then(r=>r||fetch(e.request)));
});
`
}
