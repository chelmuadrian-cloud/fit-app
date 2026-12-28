import { useCallback, useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import type { Donnees, Ecriture } from '../donnees/base'
import { catalogue, MUSCLES, type Exercice } from '../donnees/exercices'
import { decor, gains, REFUS } from '../donnees/boutique'
import { nouveaux, type ButAtteint } from '../donnees/trophees'
import { conseiller } from '../donnees/coach'
import { equivalents, nouvelleLigne, texteQuantite } from '../donnees/programme'
import {
  ajouterSerie, automatique, changerRepos, corriger, derniereFois, derniereNotee, dureeSeance, estCardio, faireQuandMeme, faitesEnCours, finPrevue, horloge, interrompre, lancerChrono, lancerGuide, mettreEnPause, nombreSeries,
  pasFinie, passerExercice, passerRepos, poidsSuivant, PREPARATION, remplacer, repetitions, reposFini, reprendre, seriefinie, terminer, texteDuree, texteNombre, texteSeries, TEMPO, volume,
  type EnCours, type Preferences, type Ressenti, type SeanceFaite,
} from '../donnees/seance'
import { joursPrevus, nomCardio } from '../donnees/semaine'
import { aller } from '../navigation'
import { commenceParLEffort, mouvement, type Etat3D } from '../scene3d'
import { Salle3D } from './Salle3D'
import { Medaille } from './Trophees'
import { bipsChrono, bipsRepetitions, bipsRepos, programmer, reveillerSon, taire } from '../sons'

type Props = { e: EnCours; d: Donnees; enregistrer: (x: Ecriture) => Promise<void>; probleme: string }
export const UNITES = { rep: 'répétitions', s: 'secondes', m: 'mètres' }

/** Garde l'écran allumé tant que la séance est affichée. */
function useEcranAllume(actif: boolean) {
  useEffect(() => {
    if (!actif || !navigator.wakeLock) return
    let verrou: WakeLockSentinel | null = null
    let fini = false
    const demander = () => {
      if (document.visibilityState !== 'visible' || fini) return
      navigator.wakeLock.request('screen').then((v) => { if (fini) void v.release(); else verrou = v }, () => {})
    }
    demander()
    document.addEventListener('visibilitychange', demander)
    return () => {
      fini = true
      document.removeEventListener('visibilitychange', demander)
      void verrou?.release()
    }
  }, [actif])
}

/** Un nombre qu'on change avec − et +, ou qu'on écrit en le touchant. */
export function Nombre({ nom, unite, valeur, pas, max, vide, changer }: { nom: string; unite: string; valeur: number | null; pas: number; max: number; vide?: boolean; changer: (n: number | null) => void }) {
  const [texte, setTexte] = useState<string | null>(null)
  const poser = (x: number) => changer(Math.round(Math.max(vide ? 0 : 1, Math.min(max, x)) * 100) / 100)
  // de kilo en kilo, 22,5 passe à 23 puis 24 : on retombe sur des nombres ronds
  const bouger = (sens: 1 | -1) => {
    const v = valeur ?? 0
    poser(pas === 1 ? (sens > 0 ? Math.floor(v) + 1 : Math.ceil(v) - 1) : v + sens * pas)
  }
  const valider = () => {
    if (texte === null) return
    const n = Number(texte.trim().replace(',', '.'))
    if (texte.trim() === '' ? vide : false) changer(null)
    else if (texte.trim() !== '' && Number.isFinite(n) && n >= 0) poser(n)
    setTexte(null)
  }
  return (
    <div className="nombre" role="group" aria-label={nom}>
      <button aria-label={`${nom} : moins`} disabled={(valeur ?? 0) <= (vide ? 0 : 1)} onClick={() => bouger(-1)}>−</button>
      <label>
        <input inputMode="decimal" enterKeyHint="done" autoComplete="off" aria-label={nom} placeholder="—"
          value={texte ?? (valeur === null ? '' : texteNombre(valeur))}
          onFocus={(x) => { setTexte(valeur === null ? '' : texteNombre(valeur)); const c = x.currentTarget; requestAnimationFrame(() => c.select()) }}
          onChange={(x) => setTexte(x.target.value)} onBlur={valider} onKeyDown={(x) => x.key === 'Enter' && x.currentTarget.blur()} />
        <span>{unite}</span>
      </label>
      <button aria-label={`${nom} : plus`} disabled={(valeur ?? 0) >= max} onClick={() => bouger(1)}>+</button>
    </div>
  )
}

/** La durée en minutes et la distance en kilomètres, pour un cardio. */
export function MinutesEtKm({ secondes, metres, changer }: { secondes: number; metres?: number; changer: (x: { nombre: number } | { distance: number | undefined }) => void }) {
  return (
    <>
      <Nombre nom="Durée" unite="minutes" valeur={Math.round(secondes / 6) / 10} pas={1} max={300} changer={(n) => n !== null && changer({ nombre: Math.max(1, Math.round(n * 60)) })} />
      <Nombre nom="Distance" unite="km, si tu la connais" valeur={metres ? metres / 1000 : null} pas={0.5} max={500} vide changer={(n) => changer({ distance: n ? Math.max(1, Math.round(n * 1000)) : undefined })} />
    </>
  )
}

const choisirPoids = (x: EnCours) => x.lignes[x.i].charge && x.poids === null && x.lignes[x.i].faites.length === 0
export const pasNombre = (u: Exercice['unite'], n: number) => (u === 'rep' ? 1 : u === 's' ? 5 : n >= 200 ? 50 : 5)

export function SeanceEnCours({ e, d, enregistrer, probleme }: Props) {
  const cat = catalogue(d.perso)
  const cardio = estCardio(e)
  // tant que le poids de départ se choisit, rien ne part tout seul : il faut toucher « C'est parti »
  const attente = useRef<number | null>(null)
  if (e.phase === 'serie' && e.chrono === null && choisirPoids(e)) attente.current = e.i
  const [t, setT] = useState(Date.now())
  const [sonRelance, setSonRelance] = useState(0)
  const [choix, setChoix] = useState(false)
  const [sur, setSur] = useState(false)
  const enChoix = useRef(false)
  enChoix.current = choix
  const dernierTic = useRef(Date.now())
  const arrivee = useRef(Date.now())
  const sallePrete = useRef(false)
  const historique = useRef(d.historique)
  historique.current = d.historique
  const actuel = useRef(e)
  actuel.current = e
  const changeA = useRef(0)
  const ecrivait = useRef(false)

  const changer = useCallback((x: EnCours) => {
    if (x.phase !== actuel.current.phase || x.i !== actuel.current.i) changeA.current = Date.now()
    actuel.current = x
    setT(Date.now())
    enregistrer({ encours: x }).catch(() => {})
  }, [enregistrer])

  useEcranAllume(!e.pause)
  const ouverture = useRef(Date.now())

  // l'heure avance ; à la fin du repos, la série suivante s'affiche seule
  useEffect(() => {
    if (e.pause) return
    const tic = () => {
      const m = Date.now()
      const x = actuel.current
      setT(m)
      const trou = m - dernierTic.current
      dernierTic.current = m
      if (x.pause || enChoix.current) return
      if (x.phase === 'repos' && m >= x.finRepos) {
        navigator.vibrate?.(300)
        return changer(reposFini(x, m))
      }
      if (x.phase !== 'serie' || !automatique(x)) return
      const z = x.lignes[x.i]
      const fin = finPrevue(x)
      // l'app a été quittée pendant une série guidée : elle ne compte pas toute seule
      // pendant la préparation, on la reprend simplement au début
      // un cardio de 20 minutes continue quand le téléphone est en veille : c'est la machine qui commande
      if (x.chrono !== null && trou > 4000 && !estCardio(x)) return changer(m - trou < x.chrono ? lancerGuide(x, m) : interrompre(x, m))
      // tout s'enchaîne, sauf la toute première fois : il faut d'abord choisir un poids
      if (x.chrono === null) {
        const salleEnCours = mouvement(z.exercice) && !sallePrete.current && m - arrivee.current < 20_000
        return choisirPoids(x) || attente.current === x.i || salleEnCours ? undefined : changer(lancerGuide(x, m))
      }
      if (fin !== null && m >= fin) {
        navigator.vibrate?.([150, 100, 150])
        changer(seriefinie(x, historique.current, fin))
      }
    }
    tic()
    const h = setInterval(tic, 200)
    return () => clearInterval(h)
  }, [e.pause, changer])

  const l = e.lignes[e.i]
  const auto = automatique(e)
  const tempo = e.tempo ?? 3
  useEffect(() => {
    const m = Date.now()
    if (e.pause) taire()
    else if (e.phase === 'repos') programmer(bipsRepos((e.finRepos - m) / 1000))
    else if (e.phase === 'serie' && e.chrono !== null) programmer(auto && l.unite === 'rep' ? bipsRepetitions((e.chrono - m) / 1000, l.max, tempo, commenceParLEffort(l.exercice)) : bipsChrono((e.chrono - m) / 1000, l.min, l.max))
    else taire()
  }, [e.phase, e.finRepos, e.chrono, e.pause, l.min, l.max, l.unite, auto, tempo, sonRelance])
  useEffect(() => {
    // l'app a été fermée pendant une série guidée : à la réouverture, on ne la compte pas
    const x = actuel.current, m = Date.now()
    if (!x.pause && x.phase === 'serie' && automatique(x) && x.chrono !== null && !estCardio(x)) changer(m < x.chrono ? { ...x, chrono: null } : interrompre(x, m))
    return taire
  }, [changer])

  const finir = async () => {
    const prevus = d.profil && joursPrevus(d.programme, d.profil)
    // un cardio ne compte pour la semaine que si elle n'est faite que de cardio
    const f = terminer(actuel.current, Date.now(), prevus && (!cardio || prevus.cardioSeul) ? prevus.jours : undefined)
    try {
      await enregistrer(f ? { encours: null, seances: [f] } : { encours: null })
      aller(f ? `seance/fin/${f.id}` : 'programme')
    } catch { /* le message est affiché, la séance reste ouverte */ }
  }

  const toucher = (x: MouseEvent) => {
    // en cardio, un toucher par mégarde ne doit pas arrêter 20 minutes d'effort
    if (cardio || (x.target as Element).closest('button,input,label,a') || ecrivait.current) return
    agir()
  }
  const agir = () => {
    // un double toucher ne valide pas deux séries
    if (e.phase !== 'serie' || Date.now() - changeA.current < 800) return
    const m = Date.now()
    if (auto) {
      // guidé : toucher veut dire « je m'arrête ici »
      if (e.chrono === null || m < e.chrono) return
      return changer(seriefinie(e, d.historique, m))
    }
    if (l.unite === 's') {
      if (e.chrono === null) return changer(lancerChrono(e, m))
      if (m < e.chrono) return
    }
    changer(seriefinie(e, d.historique, m))
  }
  const cadre = (classe: string, contenu: ReactNode) => (
    <div className={`seance ${classe}`} onClick={classe.includes('effort') ? toucher : undefined}
      onPointerDown={() => {
        // fermer le clavier en touchant l'écran ne doit pas valider la série
        ecrivait.current = document.activeElement instanceof HTMLInputElement
        void reveillerSon().then((oui) => oui && setSonRelance((n) => n + 1))
      }}>
      {probleme && <p role="alert" className="erreur bandeau">{probleme}</p>}
      {contenu}
    </div>
  )

  if (e.pause) {
    const n = faitesEnCours(e)
    return cadre('calme', (
      <div className="centre">
        <h1>En pause</h1>
        <p className="intro">{e.nom}, {cardio ? 'le temps est arrêté' : n === 0 ? 'aucune série faite' : `${n} série${n > 1 ? 's' : ''} faite${n > 1 ? 's' : ''}`}</p>
        <button className="principal" onClick={() => { setSur(false); changer(reprendre(e, Date.now())) }}>Reprendre</button>
        {e.mode === 'guide' && e.phase !== 'bilan' && !cardio && (
          <div className="outils">
            <button onClick={() => { setChoix(true); changer({ ...reprendre(e, Date.now()), chrono: null }) }}>Remplacer</button>
            <button onClick={() => changer(passerExercice({ ...e, pause: null }, d.historique, Date.now()))}>Passer</button>
            <button onClick={() => changer(ajouterSerie(e, d.historique))}>+1 série</button>
          </div>
        )}
        {n > 0 && <button className="secondaire" onClick={finir}>Terminer la séance</button>}
        <button className="secondaire" onClick={() => aller('programme')}>Revenir plus tard</button>
        {!sur ? <button className="lien" onClick={() => setSur(true)}>Supprimer cette séance</button> : (
          <section className="carte">
            <p>{n > 0 ? `Les ${n} séries notées seront perdues.` : 'Rien n’est noté dans cette séance.'}</p>
            <div className="boutons">
              <button onClick={() => { enregistrer({ encours: null }).then(() => aller('programme'), () => {}) }}>Supprimer</button>
              <button onClick={() => setSur(false)}>Garder</button>
            </div>
          </section>
        )}
      </div>
    ))
  }

  if (choix) {
    const x = cat.get(l.exercice)
    const liste = x && d.profil ? equivalents(x, cat, d.profil).filter((y) => !e.lignes.some((z) => z.exercice === y.id && !z.passe)) : []
    return cadre('calme', (
      <div className="contenu page">
        <button className="retour" onClick={() => setChoix(false)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>Retour</button>
        <h1>Remplacer {l.nom}</h1>
        <p>Seulement pour aujourd’hui. Ton programme ne change pas.</p>
        <ul className="exercices">
          {liste.map((y) => (
            <li key={y.id}>
              <button onClick={() => {
                setChoix(false)
                changer(remplacer(e, nouvelleLigne(y, d.profil!), y, d.historique, conseiller(nouvelleLigne(y, d.profil!), y, d.historique, Date.now(), cat, d.profil)))
              }}><b>{y.nom}</b><span className="note">{y.muscles.map((m) => MUSCLES[m].toLowerCase()).join(', ') || 'cardio'}</span></button>
            </li>
          ))}
        </ul>
        {liste.length === 0 && <p>Aucun exercice équivalent possible avec ton matériel.</p>}
      </div>
    ))
  }

  const haut = (
    <header>
      <span>{cardio ? 'Cardio' : `Exercice ${e.i + 1} sur ${e.lignes.length}`}</span>
      <button onClick={() => changer(mettreEnPause(e, Date.now()))}>Pause</button>
    </header>
  )

  const note = derniereNotee(e)
  const correction = note && (() => {
    const z = e.lignes[note.i]
    if (cardio) return <section className="carte correction"><MinutesEtKm secondes={note.serie.nombre} metres={note.serie.distance} changer={(x) => changer(corriger(actuel.current, x))} /></section>
    return (
      <section className="carte correction">
        <p className="note">{z.nom}, série {note.k + 1}</p>
        {z.charge && <Nombre nom="Poids noté" unite="kg" valeur={note.serie.poids} pas={1} max={1000} vide changer={(poids) => changer(corriger(actuel.current, { poids }))} />}
        <Nombre nom="Nombre noté" unite={UNITES[z.unite]} valeur={note.serie.nombre} pas={pasNombre(z.unite, note.serie.nombre)} max={10_000} changer={(n) => n !== null && changer(corriger(actuel.current, { nombre: n }))} />
      </section>
    )
  })()

  if (e.mode === 'guide' && e.phase !== 'bilan' && (e.phase === 'repos' || auto || l.unite === 'm')) {
    // une distance : pas de bips ni de décompte, la personne dit quand elle arrive
    const distance = e.phase === 'serie' && l.unite === 'm'
    const prep = !distance && e.phase === 'serie' && (e.chrono === null || t < e.chrono)
    const attend = !distance && e.phase === 'serie' && e.chrono === null && attente.current === e.i
    const fait = note ? e.lignes[note.i] : l
    // pendant le repos, il finit l'exercice fait puis montre le suivant
    const montre = [e.phase === 'repos' ? mouvement(fait.exercice) : null, mouvement(l.exercice)]
    const lire = (): Etat3D => {
      const x = actuel.current, m = Date.now()
      const depuis = derniereNotee(x)?.serie.le ?? m
      const commun = { id: montre[0] ?? montre[1]!, perso: d.profil?.personnage === 'femme' ? 'f' as const : 'h' as const, tempo, ...decor(d.boutique) }
      if (x.phase === 'repos') return { ...commun, phase: 'repos', suivant: montre[1], t: montre[0] ? (m - depuis) / 1000 : 99, reste: (x.finRepos - m) / 1000 }
      if (distance) return { ...commun, phase: 'serie', t: (m - ouverture.current) / 1000, reste: 0 }
      const dans = x.chrono === null ? 99 : (x.chrono - m) / 1000
      return dans > 0 ? { ...commun, phase: 'prep', t: 0, reste: dans } : { ...commun, phase: 'serie', t: -dans, reste: 0 }
    }
    const reste = Math.max(0, Math.ceil(((e.phase === 'repos' ? e.finRepos : e.chrono ?? t + PREPARATION) - t) / 1000))
    const rep = Math.min(l.max, repetitions(e, t) + 1)
    const objectif = `${texteQuantite(l.min, l.max, l.unite)}${l.unite === 'rep' ? ' répétitions' : ''}`
    const chiffre = attend || distance ? (l.min === l.max ? String(l.min) : `${l.min} à ${l.max}`) : e.phase === 'repos' ? horloge(reste) : prep ? String(reste) : l.unite === 's' ? horloge(Math.floor((t - e.chrono!) / 1000)) : String(rep)
    const dessous = attend || distance ? UNITES[l.unite] : e.phase === 'repos' ? `puis ${l.nom}, série ${l.faites.length + 1} sur ${l.series}` : prep ? `${objectif}${e.poids !== null ? ` à ${texteNombre(e.poids)} kg` : ''}` : l.unite === 's' ? `objectif ${objectif}` : `sur ${l.max}`
    const poids = l.charge && <Nombre nom={e.phase === 'repos' ? 'Poids suivant' : 'Poids'} unite={e.phase === 'repos' ? 'kg, prochaine série' : 'kg'} valeur={e.poids} pas={1} max={1000} vide changer={(x) => changer(poidsSuivant(actuel.current, x))} />
    return cadre(`guide ${e.phase === 'repos' ? 'calme' : prep ? 'prepare' : 'effort'}`, (
      <>
        <div className="tableau">
          {haut}
          <h1>{e.phase === 'repos' ? 'Repos' : cardio ? nomCardio(l.nom) : l.nom}</h1>
          <p className="geant" role="timer">{chiffre}</p>
          <p className="serie">{dessous}</p>
        </div>
        {montre[0] ?? montre[1]
          ? <Salle3D lire={lire} nom={l.nom} pret={() => { sallePrete.current = true }} />
          : <div className="consigne"><p>{cat.get(l.exercice)?.consigne}</p></div>}
        {l.conseil && l.faites.length === 0 && (prep || e.phase === 'repos') && <p className="conseil">{l.conseil.texte}</p>}
        <div className="commandes">
          {attend && <>{poids}<button className="principal" onClick={() => { attente.current = null; changer(lancerGuide(actuel.current, Date.now())) }}>C’est parti</button></>}
          {distance && poids}
          {e.phase === 'serie' && !prep && <button className="invite" onClick={agir}>{cardio ? 'J’arrête ici' : distance ? 'Distance finie ? Touche l’écran' : 'Tu arrêtes ? Touche l’écran'}</button>}
          {e.phase === 'repos' && (
            <>
              {note && <Nombre nom="Nombre noté" unite={fait.unite === 'm' ? 'mètres faits' : `${UNITES[fait.unite]} faites`} valeur={note.serie.nombre} pas={pasNombre(fait.unite, note.serie.nombre)} max={10_000} changer={(n) => n !== null && changer(corriger(actuel.current, { nombre: n }))} />}
              {poids}
              <div className="outils">
                <button onClick={() => changer(changerRepos(e, -15, Date.now()))}>−15 s</button>
                <button onClick={() => changer(passerRepos(e, Date.now()))}>Passer</button>
                <button onClick={() => changer(changerRepos(e, 15, Date.now()))}>+15 s</button>
              </div>
            </>
          )}
        </div>
      </>
    ))
  }

  if (e.phase === 'repos') {
    const reste = Math.max(0, Math.ceil((e.finRepos - t) / 1000))
    return cadre('calme repos', (
      <>
        {haut}
        <div className="milieu">
          <h1>Repos</h1>
          <p className="geant" role="timer">{horloge(reste)}</p>
          <div className="boutons">
            <button onClick={() => changer(changerRepos(e, -15, Date.now()))}>−15 s</button>
            <button onClick={() => changer(changerRepos(e, 15, Date.now()))}>+15 s</button>
          </div>
        </div>
        {correction}
        <p className="apres"><span className="note">Ensuite</span><b>{l.nom}</b><span className="note">Série {l.faites.length + 1} sur {l.series}, {texteQuantite(l.min, l.max, l.unite)}{l.unite === 'rep' ? ' répétitions' : ''}</span></p>
        <div className="bas">
          <button className="principal" onClick={() => changer(passerRepos(e, Date.now()))}>Passer le repos</button>
          <button className="lien" onClick={() => changer(pasFinie(e))}>Refaire la dernière série</button>
        </div>
      </>
    ))
  }

  if (e.phase === 'bilan') {
    const passes = e.lignes.map((z, i) => ({ z, i })).filter(({ z }) => z.passe && z.faites.length < z.series)
    return cadre('calme', (
      <>
        <header><span>{e.nom}</span><button onClick={() => changer(mettreEnPause(e, Date.now()))}>Pause</button></header>
        <div className="contenu serre">
          <h1>{!note ? 'Rien n’est noté' : cardio ? 'Bien joué' : 'Tout est fait'}</h1>
          {correction}
          {passes.length > 0 && (
            <ul className="exercices" aria-label="Exercices passés">
              {passes.map(({ z, i }) => <li key={z.id}><button onClick={() => changer(faireQuandMeme(e, i, d.historique))}><b>{z.nom}</b><span className="note">Passé. Touche pour le faire</span></button></li>)}
            </ul>
          )}
          <button className="principal" onClick={finir}>{note ? cardio ? 'Enregistrer' : 'Terminer la séance' : 'Fermer sans enregistrer'}</button>
          {note && !cardio && <button className="secondaire" onClick={() => changer(ajouterSerie(e, d.historique))}>Ajouter une série</button>}
        </div>
      </>
    ))
  }

  const avant = derniereFois(l.exercice, d.historique)
  const chrono = l.unite === 's' && e.chrono !== null ? Math.floor((t - e.chrono) / 1000) : null
  const invite = l.unite !== 's' ? 'Série finie ? Touche l’écran' : e.chrono === null ? 'Touche l’écran pour démarrer' : chrono! < 0 ? 'Mets-toi en place' : 'Tu arrêtes ? Touche l’écran'
  return cadre('effort', (
    <>
      {haut}
      <div className="milieu">
        <h1>{l.nom}</h1>
        <p className="serie">Série {l.faites.length + 1} sur {l.series}</p>
        {chrono !== null
          ? <p className="geant" role="timer">{chrono < 0 ? -chrono : horloge(chrono)}</p>
          : <p className="geant">{l.min === l.max ? l.min : `${l.min} à ${l.max}`}</p>}
        <p className="serie">{chrono !== null && chrono >= 0 ? `objectif ${texteQuantite(l.min, l.max, 's')}` : UNITES[l.unite]}</p>
      </div>
      {l.charge && <Nombre nom="Poids" unite="kg" valeur={e.poids} pas={1} max={1000} vide changer={(poids) => changer({ ...actuel.current, poids })} />}
      {l.conseil && l.faites.length === 0 && <p className="conseil">{l.conseil.texte}</p>}
      <p className="avant">{l.faites.length > 0 ? <>Aujourd’hui : <b>{texteSeries(l.faites, l.unite)}</b></> : avant ? <>La dernière fois : <b>{texteSeries(avant.series, l.unite)}</b></> : l.charge && e.poids === null ? 'Première fois : choisis un poids que tu maîtrises.' : 'Première fois.'}</p>
      <button className="invite" onClick={agir}>{invite}</button>
      <div className="outils">
        <button onClick={() => setChoix(true)}>Remplacer</button>
        <button onClick={() => changer(passerExercice(e, d.historique, Date.now()))}>Passer</button>
        <button onClick={() => changer(ajouterSerie(e, d.historique))}>+1 série</button>
      </div>
    </>
  ))
}

/** Libre ou Guidé, avant de commencer. Le choix est retenu. */
export function ChoixMode({ p, changer }: { p: Preferences; changer: (p: Preferences) => void }) {
  const borne = (x: number) => Math.max(TEMPO.min, Math.min(TEMPO.max, x))
  return (
    <div className="choix-mode">
      <div className="puces deux-puces" role="group" aria-label="Mode de la séance">
        <button aria-pressed={p.mode === 'libre'} onClick={() => changer({ ...p, mode: 'libre' })}>Libre</button>
        <button aria-pressed={p.mode === 'guide'} onClick={() => changer({ ...p, mode: 'guide' })}>Guidé</button>
      </div>
      <p className="note">{p.mode === 'libre' ? 'Tu touches l’écran à la fin de chaque série.' : 'Pose le téléphone : les bips donnent le rythme et tout s’enchaîne.'}</p>
      {p.mode === 'guide' && (
        <div className="compteur" role="group" aria-label="Temps par répétition">
          <span>Une répétition</span>
          <button aria-label="Temps par répétition : moins" disabled={p.tempo <= TEMPO.min} onClick={() => changer({ ...p, tempo: borne(p.tempo - TEMPO.pas) })}>−</button>
          <output aria-live="polite">{texteNombre(p.tempo)}{'\u00a0'}s</output>
          <button aria-label="Temps par répétition : plus" disabled={p.tempo >= TEMPO.max} onClick={() => changer({ ...p, tempo: borne(p.tempo + TEMPO.pas) })}>+</button>
        </div>
      )}
    </div>
  )
}

const RESSENTIS: Record<Ressenti, string> = { facile: 'Facile', juste: 'Juste', dur: 'Dur' }

export function Ressentis({ f, changer }: { f: SeanceFaite; changer: (f: SeanceFaite) => void }) {
  return (
    <div className="puces" role="radiogroup" aria-labelledby="ressenti">
      {(Object.keys(RESSENTIS) as Ressenti[]).map((r) => (
        <button key={r} role="radio" aria-checked={f.ressenti === r} aria-pressed={f.ressenti === r} onClick={() => changer({ ...f, ressenti: r })}>{RESSENTIS[r]}</button>
      ))}
    </div>
  )
}

export function FinSeance({ f, historique, buts, enregistrer }: { f: SeanceFaite; historique: SeanceFaite[]; buts: ButAtteint[]; enregistrer: (x: Ecriture) => Promise<void> }) {
  const v = volume(f)
  const g = gains(historique).get(f.id)!
  const gagnes = nouveaux(f, historique, buts)
  return (
    <main>
      <div className="contenu">
        <h1>{estCardio(f) ? 'Cardio terminé' : 'Séance terminée'}</h1>
        <p className="intro">{f.nom}</p>
        <section className="bloc">
          <h2 id="ressenti">C’était comment ?</h2>
          <Ressentis f={f} changer={(x) => { enregistrer({ seances: [x] }).catch(() => {}) }} />
        </section>
        {gagnes.length > 0 && (
          <a className="carte trouve" href="#/salle/trophees">
            <h2>{gagnes.length > 1 ? `${gagnes.length} nouveaux trophées` : 'Nouveau trophée'}</h2>
            <ul className="mur">{gagnes.map((t) => <li key={t.id} className="gagne"><Medaille t={t} /><b>{t.nom}</b></li>)}</ul>
          </a>
        )}
        <section className="carte">
          <h2>{g.total ? `+${g.total} points` : 'Séance gardée'}</h2>
          {g.refus ? <p>{REFUS[g.refus]}</p> : (
            <dl>
              <div><dt>{estCardio(f) ? 'Cardio fait' : 'Séance finie'}</dt><dd>{g.seance}</dd></div>
              {!estCardio(f) && <div><dt>Séries</dt><dd>{g.series}</dd></div>}
              {g.records > 0 && <div><dt>Records</dt><dd>{g.records}</dd></div>}
              {g.semaine > 0 && <div><dt>Semaine tenue</dt><dd>{g.semaine}</dd></div>}
            </dl>
          )}
        </section>
        {!estCardio(f) && <section className="carte">
          <dl>
            <div><dt>Durée</dt><dd>{texteDuree(dureeSeance(f))}</dd></div>
            <div><dt>Séries</dt><dd>{nombreSeries(f)}</dd></div>
            {v > 0 && <div><dt>Volume</dt><dd>{Math.round(v).toLocaleString('fr-CH')} kg</dd></div>}
          </dl>
          {v > 0 && <p className="note">Volume = poids noté × répétitions, additionné sur toutes les séries.</p>}
        </section>}
        <ul className="exercices">
          {f.exercices.map((x, i) => <li key={i}><div className="fait"><b>{estCardio(f) ? nomCardio(x.nom) : x.nom}</b><span className="note">{texteSeries(x.series, x.unite)}</span></div></li>)}
        </ul>
        <a className="principal" href="#/salle">Fermer</a>
      </div>
    </main>
  )
}
