import { catalogue, lirePerso, type Perso } from './exercices'
import { lireProfil, type Profil } from './profil'
import { lireProgramme, type Programme } from './programme'

export const NOM_BASE = 'fit-app'

/** Tout ce que l'app garde. Une valeur absente du téléphone vaut null ou une liste vide. */
export type Donnees = { profil: Profil | null; programme: Programme | null; perso: Perso[] }
export const VIDE: Donnees = { profil: null, programme: null, perso: [] }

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

async function avec<T>(mode: IDBTransactionMode, faire: (s: IDBObjectStore) => Promise<T>): Promise<T> {
  const base = await ouvrir()
  try {
    const t = base.transaction('reglages', mode)
    const fini = new Promise<void>((ok, non) => {
      t.oncomplete = () => ok()
      t.onabort = t.onerror = () => non(t.error)
    })
    const [valeur] = await Promise.all([faire(t.objectStore('reglages')), fini])
    return valeur
  } finally {
    base.close()
  }
}

/** Vérifie un ensemble de données. Rend null si quelque chose est illisible : on ne jette jamais rien en silence. */
export function lireDonnees(x: { profil?: unknown; programme?: unknown; perso?: unknown }): Donnees | null {
  const profil = x.profil == null ? null : lireProfil(x.profil)
  if (x.profil != null && !profil) return null
  if (x.perso != null && !Array.isArray(x.perso)) return null
  const perso = ((x.perso ?? []) as unknown[]).map(lirePerso)
  if (perso.includes(null)) return null
  const programme = x.programme == null ? null : lireProgramme(x.programme, catalogue(perso as Perso[]))
  if (x.programme != null && !programme) return null
  return { profil, programme, perso: perso as Perso[] }
}

export async function charger(): Promise<Donnees> {
  const [profil, programme, perso] = await avec('readonly', (s) =>
    Promise.all([attendre(s.get('profil')), attendre(s.get('programme')), attendre(s.get('perso'))]))
  const d = lireDonnees({ profil, programme, perso })
  if (!d) throw new Error('Données enregistrées illisibles')
  return d
}

// les enregistrements se suivent dans l'ordre des gestes, même très rapides
let file: Promise<unknown> = Promise.resolve()

/** Enregistre tout ou rien : si une partie échoue, le téléphone garde l'état précédent. */
export function enregistrer(x: Partial<Donnees>): Promise<void> {
  const suite = file.then(() =>
    avec('readwrite', async (s) => {
      await Promise.all(Object.entries(x).map(([cle, valeur]) => attendre(s.put(valeur, cle))))
    }))
  file = suite.catch(() => {})
  return suite
}
