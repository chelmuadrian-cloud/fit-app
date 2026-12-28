import { useRef, useState } from 'react'
import { reunir } from '../donnees/boutique'
import { reunirButs } from '../donnees/trophees'
import { donner } from '../partager'
import type { Donnees, Ecriture } from '../donnees/base'
import { LIEUX, NIVEAUX, OBJECTIFS, PERSONNAGES, texteBut, texteMateriel, type Profil } from '../donnees/profil'
import { creerSauvegarde, lireSauvegarde, nomFichier, type Sauvegarde } from '../donnees/sauvegarde'
import { reunirPesees } from '../donnees/objectifs'
import { installee, Installer } from './Installer'
import { MesObjectifs } from './Objectifs'

type Props = { d: Donnees; pret: boolean; ecrire: (x: Ecriture, a?: { texte: string; refaire: Ecriture }) => void; enregistrer: (x: Ecriture) => Promise<void> }

export function Moi({ d, pret, ecrire, enregistrer }: Props) {
  const { profil } = d
  return (
    <div className="contenu">
      <h1>Moi</h1>
      {profil ? (
        <>
          <Reponses p={profil} />
          <MesObjectifs d={d} ecrire={ecrire} />
        </>
      ) : (
        <>
          <p className="intro">Réponds à 5 questions pour créer ton profil.</p>
          <a className="principal" href="#/questions/1">Commencer</a>
        </>
      )}
      <MesDonnees d={d} enregistrer={enregistrer} />
      {!installee() && <Installer />}
      <section className="carte">
        <h2>L’app</h2>
        <dl>
          <div><dt>Sans internet</dt><dd>{pret ? 'Prête' : 'Pas encore prête'}</dd></div>
          <div><dt>Installée</dt><dd>{installee() ? 'Oui' : 'Non'}</dd></div>
          <div><dt>Version</dt><dd>{__VERSION__}</dd></div>
        </dl>
      </section>
      {(profil || d.historique.length > 0) && <a className="secondaire danger" href="#/moi/effacer">Remettre l’app à zéro</a>}
    </div>
  )
}

/** L'écran de confirmation : ce qui part, une sauvegarde proposée, et un seul bouton rouge. */
export function Effacer({ d, effacer }: { d: Donnees; effacer: () => Promise<void> }) {
  const [message, setMessage] = useState('')
  const [erreur, setErreur] = useState('')
  const n = d.historique.length, a = d.boutique.achats.length
  return (
    <div className="contenu page">
      <a className="retour" href="#/moi"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>Moi</a>
      <h1>Tout effacer{'\u00a0'}?</h1>
      <p>L’app repart comme à la première ouverture.</p>
      <section className="carte">
        <dl>
          <div><dt>Profil et programmes</dt><dd>effacés</dd></div>
          <div><dt>Séances et trophées</dt><dd>{n ? `${n} séance${n > 1 ? 's' : ''}` : 'aucune séance'}</dd></div>
          <div><dt>Points et achats</dt><dd>{a ? `${a} achat${a > 1 ? 's' : ''}` : 'aucun achat'}</dd></div>
        </dl>
      </section>
      <p className="attention">Impossible de revenir en arrière, sauf avec une sauvegarde.</p>
      {message && <p role="status" className="reussi">{message}</p>}
      {erreur && <p role="alert" className="erreur">{erreur}</p>}
      {d.profil && <button className="secondaire" onClick={async () => setMessage(await donnerFichier(d))}>Sauvegarder d’abord</button>}
      <button className="principal rouge" onClick={() => effacer().catch(() => setErreur('L’effacement n’a pas marché. Rien n’a été effacé, réessaie.'))}>Tout effacer</button>
      <a className="secondaire" href="#/moi">Annuler</a>
    </div>
  )
}

function Reponses({ p }: { p: Profil }) {
  const lignes: [string, string][] = [
    ['Objectif', OBJECTIFS[p.objectif].nom],
    ['Niveau', NIVEAUX[p.niveau].nom],
    ['Lieu', LIEUX[p.lieu].nom + (p.lieu === 'maison' ? ` : ${texteMateriel(p)}` : '')],
    ['Par semaine', `${p.jours} jours`],
    ['Par séance', `${p.duree} minutes`],
    ['Personnage', PERSONNAGES[p.personnage]],
  ]
  return (
    <section className="carte lignes" aria-label="Mes réponses">
      {lignes.map(([nom, valeur], i) => (
        <a key={nom} href={`#/modifier/${i + 1}`}>
          <span className="note">{nom}</span>
          <b>{valeur}</b>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
        </a>
      ))}
    </section>
  )
}

const resume = (s: Sauvegarde) => {
  const n = s.autres.length + (s.programme ? 1 : 0)
  return `${n ? `${n} programme${n > 1 ? 's' : ''}` : 'Pas de programme'}${s.perso.length ? `, ${s.perso.length} exercice${s.perso.length > 1 ? 's' : ''} à toi` : ''}${s.historique.length ? `, ${s.historique.length} séance${s.historique.length > 1 ? 's faites' : ' faite'}` : ''}${s.boutique.achats.length ? `, ${s.boutique.achats.length} achat${s.boutique.achats.length > 1 ? 's' : ''}` : ''}.`
}

async function donnerFichier(d: Donnees) {
  const maintenant = new Date()
  const texte = JSON.stringify(creerSauvegarde(d, maintenant), null, 2)
  const fichier = new File([texte], nomFichier(maintenant), { type: 'application/json' })
  const r = await donner(fichier)
  if (r !== 'telecharge') return r && 'Sauvegarde créée.'
  return `Fichier créé : ${fichier.name}`
}

function MesDonnees({ d, enregistrer }: Pick<Props, 'd' | 'enregistrer'>) {
  const { profil } = d
  const [message, setMessage] = useState('')
  const [erreur, setErreur] = useState('')
  const [lue, setLue] = useState<Sauvegarde | null>(null)
  const choix = useRef<HTMLInputElement>(null)
  const ouvrir = async (f?: File) => {
    if (!f) return
    setMessage('')
    const r = f.size > 20_000_000 ? { erreur: 'Ce fichier est trop gros pour être une sauvegarde.' } : lireSauvegarde(await f.text())
    setErreur('erreur' in r ? r.erreur : '')
    setLue('sauvegarde' in r ? r.sauvegarde : null)
  }
  return (
    <section className="carte">
      <h2>Mes données</h2>
      <p>Elles restent sur ce téléphone, sans compte. Garde une sauvegarde pour les retrouver si tu changes de téléphone.</p>
      {lue ? (
        <div className="verifier">
          <p><b>Sauvegarde du {new Date(lue.creeLe).toLocaleString('fr-CH', { dateStyle: 'long', timeStyle: 'short' })}</b></p>
          <p>
            {resume(lue)} {OBJECTIFS[lue.profil!.objectif].nom}, {NIVEAUX[lue.profil!.niveau].nom.toLowerCase()}, {LIEUX[lue.profil!.lieu].nom.toLowerCase()}, {lue.profil!.jours} jours de {lue.profil!.duree} minutes.
            {lue.profil!.cibles.length > 0 && ` Objectifs : ${lue.profil!.cibles.map(texteBut).join(', ')}.`}
          </p>
          {profil && <p className="attention">Ton profil et tes programmes actuels seront remplacés. Tes séances sont gardées, celles du fichier s’y ajoutent, comme tes achats et tes trophées.</p>}
          <div className="boutons">
            <button type="button" className="principal" onClick={async () => { await enregistrer({ profil: lue.profil, programme: lue.programme, autres: lue.autres, pesees: reunirPesees(d.pesees, lue.pesees), perso: lue.perso, seances: lue.historique, boutique: reunir(d.boutique, lue.boutique), buts: reunirButs(d.buts, lue.buts) }); setLue(null); setMessage('Sauvegarde restaurée.') }}>{profil ? 'Remplacer' : 'Restaurer'}</button>
            <button type="button" onClick={() => setLue(null)}>Annuler</button>
          </div>
        </div>
      ) : (
        <div className="boutons">
          {profil && <button type="button" onClick={async () => { setErreur(''); setMessage(await donnerFichier(d)) }}>Sauvegarder</button>}
          <button type="button" onClick={() => choix.current?.click()}>Restaurer</button>
        </div>
      )}
      <input ref={choix} type="file" accept=".json,application/json" hidden aria-label="Fichier de sauvegarde" onChange={(e) => { void ouvrir(e.target.files?.[0]); e.target.value = '' }} />
      {message && <p role="status" className="reussi">{message}</p>}
      {erreur && <p role="alert" className="erreur">{erreur}</p>}
    </section>
  )
}
