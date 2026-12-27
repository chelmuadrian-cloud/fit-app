import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { appliquer, charger, enregistrer as garder, toutEffacer, VIDE, type Donnees, type Ecriture } from './donnees/base'
import { bilanDu, conseiller } from './donnees/coach'
import { catalogue } from './donnees/exercices'
import { lireProfil, type Brouillon } from './donnees/profil'
import { butGagne, reunirButs } from './donnees/trophees'
import { creerProgramme, minutes, nouvelId, type Ligne, type Programme as Prog, type Seance } from './donnees/programme'
import { commencer, prochaine } from './donnees/seance'
import { Bourse, Boutique, VueSalle } from './ecrans/Boutique'
import { installee, Installer } from './ecrans/Installer'
import { Effacer, Moi } from './ecrans/Moi'
import { Programme } from './ecrans/Programme'
import { Progres } from './ecrans/Progres'
import { Trophees } from './ecrans/Trophees'
import { complete, Question } from './ecrans/Questions'
import { ChoixMode, FinSeance, SeanceEnCours } from './ecrans/Seance'
import { useHorsLigne } from './hors-ligne/enregistrer'
import { reveillerSon } from './sons'
import { aller, ECRANS, lireAdresse, NOMBRE_QUESTIONS, type Ecran } from './navigation'

const TRAITS: Record<Ecran, string> = {
  salle: 'M2 12h2M20 12h2M7 6v12M17 6v12M4 9v6M20 9v6M7 12h10',
  programme: 'M8 6h12M8 12h12M8 18h12M3.5 6h.01M3.5 12h.01M3.5 18h.01',
  progres: 'M4 19V5M4 19h16M8 15l4-5 3 3 5-7',
  moi: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1-4.5 4-6.5 8-6.5s7 2 8 6.5',
}

export function App() {
  const [lieu, setLieu] = useState(() => lireAdresse(location.hash))
  const [d, setD] = useState<Donnees | undefined>(undefined)
  const [annulable, setAnnulable] = useState<{ texte: string; refaire: Ecriture } | null>(null)
  const [probleme, setProbleme] = useState('')
  const brouillon = useRef<Brouillon>({})
  const { pret, nouvelle } = useHorsLigne()
  const page = useRef<HTMLElement>(null)

  useEffect(() => {
    const suivre = () => setLieu(lireAdresse(location.hash))
    addEventListener('hashchange', suivre)
    charger().then(setD, () => setProbleme('Impossible de lire tes données sur ce téléphone. Ferme l’app et rouvre-la. Rien n’a été effacé.'))
    return () => removeEventListener('hashchange', suivre)
  }, [])
  useEffect(() => {
    // accolades nécessaires : scrollTo peut renvoyer une promesse, que React prendrait pour un nettoyage
    page.current?.scrollTo(0, 0)
  }, [lieu])

  const actuelles = useRef(d)
  actuelles.current = d
  const enregistrer = useCallback(async (demande: Ecriture) => {
    let x = demande
    const a = actuelles.current
    // une séance finie ou corrigée peut atteindre le but précis (pas une restauration, qui amène ses propres trophées)
    if (a && x.seances && !x.buts) {
      const b = butGagne(a.profil?.but ?? null, a.historique, appliquer(a, x).historique, a.buts)
      if (b) x = { ...x, buts: reunirButs(a.buts, [b]) }
    }
    // l'écran change tout de suite ; si l'écriture échoue, on le dit et on relit ce qui est vraiment gardé
    setD((a) => a && appliquer(a, x))
    try {
      await garder(x)
      setProbleme('')
      // demande au téléphone de ne pas effacer les données quand il manque de place
      void navigator.storage?.persist?.()
    } catch (e) {
      setProbleme('L’enregistrement n’a pas marché. Vérifie qu’il reste de la place sur ton téléphone, puis réessaie.')
      await charger().then(setD, () => {})
      throw e
    }
  }, [])
  useEffect(() => {
    if (!annulable) return
    // un achat laisse plus de temps : l'image de la salle se refait en même temps
    const t = setTimeout(() => setAnnulable(null), annulable.refaire.boutique ? 15_000 : 8000)
    return () => clearTimeout(t)
  }, [annulable])

  if (probleme && !d) return <main className="contenu"><h1>fit-app</h1><p role="alert" className="erreur">{probleme}</p></main>
  if (!d) return null
  const profil = d.profil
  const changerProgramme = (programme: Prog, texte?: string) => {
    setAnnulable(texte && d.programme ? { texte, refaire: { programme: d.programme } } : null)
    enregistrer({ programme }).catch(() => {})
  }

  const demarrer = (s: Seance) => {
    void reveillerSon()
    if (!d.encours) {
      const cat = catalogue(d.perso), t = Date.now()
      const conseil = (l: Ligne) => conseiller(l, cat.get(l.exercice)!, d.historique, t, cat, profil)
      enregistrer({ encours: commencer(s, cat, d.historique, nouvelId(), t, d.preferences, conseil) }).catch(() => {})
    }
    aller('seance')
  }

  if ('seance' in lieu && d.encours && profil) return <SeanceEnCours e={d.encours} d={d} enregistrer={enregistrer} probleme={probleme} />
  if ('fin' in lieu) {
    const f = d.historique.find((x) => x.id === lieu.fin)
    if (f) return <FinSeance f={f} historique={d.historique} buts={d.buts} enregistrer={enregistrer} />
  }
  if ('questions' in lieu && !profil) {
    // après un rechargement, on reprend à la première question sans réponse
    let n = lieu.questions
    for (let i = 1; i < n; i++) if (!complete(i, brouillon.current)) n = i
    return (
      <>
        {probleme && <p role="alert" className="erreur bandeau">{probleme}</p>}
        <Question
          key={n}
          n={n}
          depart={brouillon.current}
          surRetour={() => (n > 1 ? history.back() : aller('salle'))}
          surSuite={async (b) => {
            brouillon.current = b
            if (n < NOMBRE_QUESTIONS) return aller(`questions/${n + 1}`)
            const p = lireProfil({ but: null, ...b })
            if (p) await enregistrer({ profil: p, programme: d.programme ?? creerProgramme(p, catalogue(d.perso)) }).then(() => aller('programme'), () => {})
          }}
        />
      </>
    )
  }
  if ('modifier' in lieu && profil) {
    return (
      <>
        {probleme && <p role="alert" className="erreur bandeau">{probleme}</p>}
        <Question
          key={lieu.modifier}
          n={lieu.modifier}
          depart={profil}
          modifier
          surRetour={() => aller('moi')}
          surSuite={async (b) => {
            const p = lireProfil(b)
            if (p) await enregistrer({ profil: p }).then(() => aller('moi'), () => {})
          }}
        />
      </>
    )
  }
  const effacer = async () => {
    await toutEffacer()
    brouillon.current = {}
    setAnnulable(null)
    setD(VIDE)
    aller('salle')
  }
  const ecrire = (x: Ecriture, a?: { texte: string; refaire: Ecriture }) => {
    // l'image de la salle se garde toute seule : elle n'efface pas un « Annuler » en cours
    if (!x.photo) setAnnulable(a ?? null)
    enregistrer(x).catch(() => {})
  }
  const ecran: Ecran = 'ecran' in lieu ? lieu.ecran : 'modifier' in lieu || 'questions' in lieu ? 'moi' : 'programme'
  const mode = <ChoixMode p={d.preferences} changer={(preferences) => { enregistrer({ preferences }).catch(() => {}) }} />
  const depart = <Depart d={d} demarrer={demarrer} mode={mode} />

  return (
    <>
      {nouvelle && (
        <div className="nouvelle" role="status">
          <span>Une nouvelle version est prête.</span>
          <button onClick={() => nouvelle.postMessage('installer')}>Mettre à jour</button>
        </div>
      )}
      <main ref={page}>
        {probleme && <p role="alert" className="erreur bandeau">{probleme}</p>}
        {ecran === 'salle' && ('page' in lieu && lieu.page?.[0] === 'trophees' ? <Trophees d={d} /> : 'page' in lieu && lieu.page && profil ? <Boutique d={d} ecrire={ecrire} /> : <Salle d={d} depart={depart} ecrire={ecrire} />)}
        {ecran === 'programme' && (
          <Programme d={d} page={('page' in lieu && lieu.page) || []} changer={changerProgramme} changerPerso={(perso) => enregistrer({ perso })} depart={depart} demarrer={demarrer} mode={mode} />
        )}
        {ecran === 'progres' && (
          <Progres d={d} page={('page' in lieu && lieu.page) || []} ecrire={ecrire} />
        )}
        {ecran === 'moi' && 'page' in lieu && lieu.page && <Effacer d={d} effacer={effacer} />}
        {ecran === 'moi' && !('page' in lieu && lieu.page) && <Moi d={d} pret={pret} enregistrer={(x) => { setAnnulable(null); return enregistrer(x) }} />}
      </main>
      {annulable && (
        <div className="annuler" role="status">
          <span>{annulable.texte}</span>
          <button onClick={() => { enregistrer(annulable.refaire).catch(() => {}); setAnnulable(null) }}>Annuler</button>
        </div>
      )}
      <nav aria-label="Menu">
        {ECRANS.map((e) => (
          <a key={e.id} href={`#/${e.id}`} aria-current={e.id === ecran ? 'page' : undefined}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d={TRAITS[e.id]} />
            </svg>
            {e.nom}
          </a>
        ))}
      </nav>
    </>
  )
}

/** Le bouton du quotidien : reprendre la séance ouverte, ou commencer la prochaine. */
function Depart({ d, demarrer, mode }: { d: Donnees; demarrer: (s: Seance) => void; mode: ReactNode }) {
  if (d.encours) {
    return (
      <section className="depart">
        <p className="note">Séance ouverte : {d.encours.nom}</p>
        <button className="principal" onClick={() => { void reveillerSon(); aller('seance') }}>Reprendre la séance</button>
      </section>
    )
  }
  const s = d.programme && prochaine(d.programme, d.historique)
  if (!s) return null
  return (
    <section className="depart">
      {bilanDu(d.historique, d.bilan, Date.now()) && <a className="carte rappel" href="#/progres/bilan"><b>Deux mois ont passé</b><span>Regarde ton bilan et choisis la suite.</span></a>}
      <p className="note">Prochaine séance : {s.nom}, environ {minutes(s, catalogue(d.perso))} min</p>
      {mode}
      <button className="principal" onClick={() => demarrer(s)}>Commencer</button>
    </section>
  )
}

function Salle({ d, depart, ecrire }: { d: Donnees; depart: ReactNode; ecrire: (x: Ecriture) => void }) {
  // avec un profil, tout tient sur un écran : l'image prend la place qui reste
  return (
    <div className={d.profil ? 'une-page' : ''}>
      <VueSalle d={d} ecrire={ecrire} titre="Ma salle" />
      <div className="contenu">
        {!d.profil && <p className="intro">Ta salle est vide. Elle se remplira avec tes séances.</p>}
        {d.profil && depart}
        {d.profil && <><Bourse d={d} /><div className="deux"><a className="secondaire" href="#/salle/boutique">Boutique</a><a className="secondaire" href="#/salle/trophees">Trophées</a></div></>}
        {!d.profil && !installee() && <Installer />}
        {!d.profil && <a className="principal" href="#/questions/1">Commencer</a>}
      </div>
    </div>
  )
}
