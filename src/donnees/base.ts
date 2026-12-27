import { lireProfil, type Profil } from './profil'

export const NOM_BASE = 'fit-app'

/**
 * Une entrée par version de la base, dans l'ordre. On n'en modifie jamais une déjà publiée :
 * on en ajoute une nouvelle, avec son test, pour que les données existantes soient conservées.
 */
export const MIGRATIONS: ((base: IDBDatabase, t: IDBTransaction) => void)[] = [
  (base) => {
    base.createObjectStore('reglages')
  },
]

const attendre = <T>(r: IDBRequest<T>) =>
  new Promise<T>((ok, non) => {
    r.onsuccess = () => ok(r.result)
    r.onerror = () => non(r.error)
  })

export function ouvrir(migrations = MIGRATIONS): Promise<IDBDatabase> {
  const r = indexedDB.open(NOM_BASE, migrations.length)
  r.onupgradeneeded = (e) => {
    for (const m of migrations.slice(e.oldVersion)) m(r.result, r.transaction!)
  }
  return attendre(r).then((base) => {
    // laisse une version plus récente, ouverte ailleurs, faire évoluer la base
    base.onversionchange = () => base.close()
    return base
  })
}

async function avec<T>(mode: IDBTransactionMode, faire: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const base = await ouvrir()
  try {
    const t = base.transaction('reglages', mode)
    const fini = new Promise<void>((ok, non) => {
      t.oncomplete = () => ok()
      t.onabort = t.onerror = () => non(t.error)
    })
    const [valeur] = await Promise.all([attendre(faire(t.objectStore('reglages'))), fini])
    return valeur
  } finally {
    base.close()
  }
}

export async function chargerProfil(): Promise<Profil | null> {
  const x = await avec('readonly', (s) => s.get('profil'))
  if (x === undefined) return null
  const p = lireProfil(x)
  if (!p) throw new Error('Profil enregistré illisible')
  return p
}

export async function enregistrerProfil(p: Profil): Promise<void> {
  await avec('readwrite', (s) => s.put(p, 'profil'))
}
