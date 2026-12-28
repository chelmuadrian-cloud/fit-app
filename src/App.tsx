import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { appliquer, charger, enregistrer as garder, toutEffacer, VIDE, type Donnees, type Ecriture } from './donnees/base'
import { bilanDu, conseiller } from './donnees/coach'
import { catalogue } from './donnees/exercices'
import { lireProfil, type Brouillon } from './donnees/profil'
import { butGagne, reunirButs } from './donnees/trophees'
import { debuter, dupliquer, minutes, nouvelId, type Ligne, type Programme as Prog, type Seance } from './donnees/programme'
import { CARDIO, commencer, prochaine } from './donnees/seance'
import { cleSaut, journee, JOURS_SEMAINE, lundi, nomCase, seanceCardio, type Case } from './donnees/semaine'
import { Bourse, Boutique, VueSalle } from './ecrans/Boutique'
import { installee, Installer } from './ecrans/Installer'
import { Effacer, Moi } from './ecrans/Moi'
import { UnObjectif } from './ecrans/Objectifs'
import { Plan } from './ecrans/Plan'
import { Programme } from './ecrans/Programme'
import { Progres } from './ecrans/Progres'
import { Trophees } from './ecrans/Trophees'
import { complete, Question } from './ecrans/Questions'
import { ChoixMode, FinSeance, SeanceEnCours } from './ecrans/Seance'
import { useHorsLigne } from './hors-ligne/enregistrer'
import { reveillerSon } from './sons'
import { aller, remplacerPar, ECRANS, lireAdresse, NOMBRE_QUESTIONS, type Ecran } from './navigation'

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
      const apres = appliquer(a, x).historique
      const l = (a.profil?.cibles ?? []).flatMap((c) => butGagne(c, a.historique, apres, a.buts) ?? [])
      if (l.length) x = { ...x, buts: reunirButs(a.buts, l) }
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
  // les programmes : celui qu'on suit et ceux de côté changent ensemble, et s'annulent ensemble
  const poser = (x: Pick<Ecriture, 'programme' | 'autres'>, texte?: string) => {
    setAnnulable(texte ? { texte, refaire: { programme: d.programme, autres: d.autres } } : null)
    enregistrer(x).catch(() => {})
  }
  const changerProgramme = (p: Prog, texte?: string) =>
    poser(d.programme?.id === p.id ? { programme: p } : { autres: d.autres.map((x) => (x.id === p.id ? p : x)) }, texte)
  const ajouterProgramme = (p: Prog, texte?: string) => {
    // le premier est utilisé tout de suite ; les suivants attendent qu'on le demande
    poser(d.programme || d.autres.length ? { autres: [...d.autres, p] } : { programme: p }, texte)
    remplacerPar(`programme/${p.id}`)
  }
  const utiliser = (id: string, oui: boolean) => {
    const p = [...(d.programme ? [d.programme] : []), ...d.autres].find((x) => x.id === id)
    if (!p) return
    const autres = [...(d.programme && d.programme.id !== id ? [d.programme] : []), ...d.autres.filter((x) => x.id !== id)]
    poser(oui ? { programme: debuter(p, Date.now()), autres } : { programme: null, autres: [p, ...autres] })
  }
  const supprimerProgramme = (p: Prog) => {
    poser(d.programme?.id === p.id ? { programme: null } : { autres: d.autres.filter((x) => x.id !== p.id) }, `« ${p.nom} » supprimé.`)
    aller('programme')
  }

  const demarrer = (s: Seance) => {
    void reveillerSon()
    if (!d.encours) {
      const cat = catalogue(d.perso), t = Date.now()
      const conseil = (l: Ligne) => conseiller(l, cat.get(l.exercice)!, d.historique, t, cat, profil)
      // un cardio se déroule toujours tout seul : la durée est connue
      const cardio = s.id === CARDIO
      enregistrer({ encours: commencer(s, cat, d.historique, nouvelId(), t, cardio ? { ...d.preferences, mode: 'guide' } : d.preferences, cardio ? undefined : conseil) }).catch(() => {})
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
            const p = lireProfil({ cibles: [], ...b })
            if (p) await enregistrer({ profil: p }).then(() => aller('programme'), () => {})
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
  const depart = <Depart d={d} demarrer={demarrer} mode={mode} ecrire={ecrire} />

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
        {ecran === 'salle' && ('page' in lieu && lieu.page?.[0] === 'trophees' ? <Trophees d={d} /> : 'page' in lieu && lieu.page && profil ? <Boutique d={d} ecrire={ecrire} /> : <Salle d={d} ecrire={ecrire} />)}
        {ecran === 'programme' && (
          <Programme d={d} page={('page' in lieu && lieu.page) || []} changer={changerProgramme} ajouter={ajouterProgramme} utiliser={utiliser} dupliquer={(p) => ajouterProgramme(dupliquer(p, `${p.nom.slice(0, 32)} (copie)`, Date.now()), 'Programme copié.')} supprimer={supprimerProgramme} enregistre={!probleme} depart={depart} changerPerso={(perso) => enregistrer({ perso })} demarrer={demarrer} mode={mode} />
        )}
        {ecran === 'progres' && (
          <Progres d={d} page={('page' in lieu && lieu.page) || []} ecrire={ecrire} />
        )}
        {ecran === 'moi' && 'page' in lieu && lieu.page?.[0] === 'effacer' && <Effacer d={d} effacer={effacer} />}
        {ecran === 'moi' && 'page' in lieu && lieu.page?.[0] === 'objectif' && profil && <UnObjectif key={lieu.page[1]} d={d} n={lieu.page[1] === undefined ? undefined : Number(lieu.page[1])} enregistrer={enregistrer} />}
        {ecran === 'moi' && !('page' in lieu && lieu.page) && <Moi d={d} pret={pret} ecrire={ecrire} enregistrer={(x) => { setAnnulable(null); return enregistrer(x) }} />}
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

/** Le bouton du quotidien : reprendre la séance ouverte, ou faire ce que la semaine prévoit aujourd'hui. */
function Depart({ d, demarrer, mode, ecrire }: { d: Donnees; demarrer: (s: Seance) => void; mode: ReactNode; ecrire: (x: Ecriture, annulable?: { texte: string; refaire: Ecriture }) => void }) {
  const [choisie, setChoisie] = useState('')
  if (d.encours) {
    return (
      <section className="depart">
        <p className="note">Séance ouverte : {d.encours.nom}</p>
        <button className="principal" onClick={() => { void reveillerSon(); aller('seance') }}>Reprendre la séance</button>
      </section>
    )
  }
  const p = d.programme
  if (!p) return <p className="note">Aucun programme utilisé. Ouvre celui que tu veux suivre.</p>
  if (!p.plan.length && !p.seances.some((s) => s.exercices.length)) {
    return <section className="depart"><p className="note">« {p.nom} » est encore vide.</p><a className="principal" href={`#/programme/${p.id}`}>Le compléter</a></section>
  }
  const cat = catalogue(d.perso), t = Date.now()
  const bilan = bilanDu(d.historique, d.bilan, t) && <a className="carte rappel" href="#/progres/bilan"><b>Deux mois ont passé</b><span>Regarde ton bilan et choisis la suite.</span></a>
  if (!p.plan.length) {
    // programme d'avant la semaine type : on garde la séance suivante, et on propose de choisir les jours
    const s = prochaine(p, d.historique)!
    return (
      <section className="depart">
        {bilan}
        <p className="note">Prochaine séance : {s.nom}, environ {minutes(s, cat)} min</p>
        {mode}
        <button className="principal" onClick={() => demarrer(s)}>Commencer</button>
        <a className="secondaire" href={`#/programme/${p.id}`}>Choisir mes jours</a>
      </section>
    )
  }
  const j = journee(p, d.historique, d.sauts, t)
  const enSeance = (c: Case) => ('seance' in c ? p.seances.find((s) => s.id === c.seance)! : seanceCardio(c.cardio, c.minutes, cat))
  const temps = (c: Case) => ('seance' in c ? `, environ ${minutes(enSeance(c), cat)}\u00a0min` : '')
  const c = j.aFaire.find((x) => x.id === choisie) ?? j.aFaire[0]
  const m = j.manquee
  return (
    <section className="depart">
      {bilan}
      {m && (
        <section className="carte manquee">
          <p><b>{nomCase(m, p, cat)}</b> : pas faite {JOURS_SEMAINE[m.jour]}</p>
          <div className="boutons">
            <button onClick={() => demarrer(enSeance(m))}>La faire</button>
            <button onClick={() => ecrire({ sauts: [...d.sauts.filter((x) => x.endsWith(`|${lundi(t)}`)), cleSaut(m, t)] }, { texte: 'Séance sautée.', refaire: { sauts: d.sauts } })}>La sauter</button>
          </div>
        </section>
      )}
      {c ? (
        <>
          <p className="note">Aujourd’hui : {j.aFaire.length > 1 ? 'choisis par quoi commencer' : `${nomCase(c, p, cat)}${temps(c)}`}</p>
          {j.aFaire.length > 1 && (
            <div className="puces deux-puces" role="group" aria-label="Aujourd’hui">
              {j.aFaire.map((x) => <button key={x.id} aria-pressed={x.id === c.id} onClick={() => setChoisie(x.id)}>{nomCase(x, p, cat)}</button>)}
            </div>
          )}
          {'seance' in c && mode}
          <button className="principal" onClick={() => demarrer(enSeance(c))}>Commencer</button>
        </>
      ) : (
          <p>{j.dejaFait ? 'C’est fait pour aujourd’hui.' : 'Jour de repos.'}{j.prochaine && ` Ensuite, ${JOURS_SEMAINE[j.prochaine.jour]} : ${nomCase(j.prochaine, p, cat)}.`}</p>
      )}
    </section>
  )
}

function Salle({ d, ecrire }: { d: Donnees; ecrire: (x: Ecriture) => void }) {
  // avec un profil, tout tient sur un écran : l'image prend la place qui reste
  return (
    <div className={d.profil ? 'une-page' : ''}>
      <VueSalle d={d} ecrire={ecrire} titre="Ma salle" />
      <div className="contenu">
        {!d.profil && <p className="intro">Ta salle est vide. Elle se remplira avec tes séances.</p>}
        {d.profil && <Plan d={d} />}
        {d.profil && <><Bourse d={d} /><div className="deux"><a className="secondaire" href="#/salle/boutique">Boutique</a><a className="secondaire" href="#/salle/trophees">Trophées</a></div></>}
        {!d.profil && !installee() && <Installer />}
        {!d.profil && <a className="principal" href="#/questions/1">Commencer</a>}
      </div>
    </div>
  )
}
