import 'fake-indexeddb/auto'
import { IDBFactory } from 'fake-indexeddb'
import { beforeEach, describe, expect, it } from 'vitest'
import { chargerProfil, enregistrerProfil, MIGRATIONS, ouvrir } from './base'
import { lireBut, lireProfil, texteBut, type Profil } from './profil'
import { creerSauvegarde, lireSauvegarde, nomFichier } from './sauvegarde'

const exemple: Profil = {
  objectif: 'muscle', niveau: 'debutant', lieu: 'maison', materiel: ['halteres', 'banc'], jours: 3, duree: 45,
  personnage: 'femme', but: { quoi: 'tractions', valeur: 10 },
}
beforeEach(() => {
  globalThis.indexedDB = new IDBFactory()
})

describe('profil', () => {
  it('accepte un profil complet et refuse une réponse inconnue ou manquante', () => {
    expect(lireProfil(exemple)).toEqual(exemple)
    expect(lireProfil({ ...exemple, but: null })?.but).toBeNull()
    for (const faux of [null, 'x', {}, { ...exemple, objectif: 'toString' }, { ...exemple, jours: 7 }, { ...exemple, materiel: ['velo'] }, { ...exemple, but: { quoi: 'squat', valeur: -1 } }]) {
      expect(lireProfil(faux)).toBeNull()
    }
  })
  it('vérifie le but précis', () => {
    expect(lireBut('squat', 82.5)).toEqual({ quoi: 'squat', valeur: 82.5 })
    expect(lireBut('squat', 9999)).toBeNull()
    expect(lireBut('squat', NaN)).toBeNull()
    expect(texteBut({ quoi: 'squat', valeur: 82.5 })).toBe('Squat : 82,5 kg')
  })
})

describe('stockage', () => {
  it('garde le profil et le retrouve', async () => {
    expect(await chargerProfil()).toBeNull()
    await enregistrerProfil(exemple)
    await enregistrerProfil({ ...exemple, jours: 4 })
    expect(await chargerProfil()).toEqual({ ...exemple, jours: 4 })
  })
  it('conserve les données quand une version suivante fait évoluer la base', async () => {
    await enregistrerProfil(exemple)
    const base = await ouvrir([...MIGRATIONS, (b) => void b.createObjectStore('essai')])
    expect([...base.objectStoreNames].sort()).toEqual(['essai', 'reglages'])
    const lu = await new Promise((ok) => {
      const r = base.transaction('reglages').objectStore('reglages').get('profil')
      r.onsuccess = () => ok(r.result)
    })
    base.close()
    expect(lu).toEqual(exemple)
  })
  it('signale un profil illisible au lieu de l’effacer', async () => {
    await enregistrerProfil({ ...exemple, jours: 9 } as unknown as Profil)
    await expect(chargerProfil()).rejects.toThrow()
  })
})

describe('sauvegarde', () => {
  it('se relit à l’identique', () => {
    const s = creerSauvegarde(exemple, new Date('2026-12-27T18:00:00Z'))
    expect(lireSauvegarde(JSON.stringify(s))).toEqual({ sauvegarde: s })
    expect(nomFichier(new Date(2026, 0, 5))).toBe('fit-app-sauvegarde-2026-01-05.json')
  })
  it('refuse les autres fichiers avec un message clair', () => {
    const s = creerSauvegarde(exemple)
    const erreur = (x: unknown) => (lireSauvegarde(typeof x === 'string' ? x : JSON.stringify(x)) as { erreur: string }).erreur
    expect(erreur('pas du json')).toMatch(/pas une sauvegarde/)
    expect(erreur({ app: 'autre' })).toMatch(/pas une sauvegarde/)
    expect(erreur('null')).toMatch(/pas une sauvegarde/)
    expect(erreur({ ...s, format: 99 })).toMatch(/plus récente/)
    expect(erreur({ ...s, profil: { ...exemple, niveau: 'x' } })).toMatch(/abîmée/)
  })
})
