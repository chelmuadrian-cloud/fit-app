import { useCallback, useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import type { Donnees, Ecriture } from '../donnees/base'
import { catalogue, MUSCLES, type Exercice } from '../donnees/exercices'
import { equivalents, nouvelleLigne, texteQuantite } from '../donnees/programme'
import {
  ajouterSerie, changerRepos, corriger, derniereFois, derniereNotee, dureeSeance, faireQuandMeme, faitesEnCours, horloge, lancerChrono, mettreEnPause, nombreSeries,
  pasFinie, passerExercice, passerRepos, remplacer, reposFini, reprendre, seriefinie, terminer, texteDuree, texteNombre, texteSeries, volume,
  type EnCours, type Ressenti, type SeanceFaite,
} from '../donnees/seance'
import { aller } from '../navigation'
import { bipsChrono, bipsRepos, programmer, reveillerSon, taire } from '../sons'

type Props = { e: EnCours; d: Donnees; enregistrer: (x: Ecriture) => Promise<void>; probleme: string }
const UNITES = { rep: 'répétitions', s: 'secondes', m: 'mètres' }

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
function Nombre({ nom, unite, valeur, pas, max, vide, changer }: { nom: string; unite: string; valeur: number | null; pas: number; max: number; vide?: boolean; changer: (n: number | null) => void }) {
  const [texte, setTexte] = useState<string | null>(null)
  const poser = (x: number) => changer(Math.round(Math.max(vide ? 0 : 1, Math.min(max, x)) * 100) / 100)
  const valider = () => {
    if (texte === null) return
    const n = Number(texte.trim().replace(',', '.'))
    if (texte.trim() === '' ? vide : false) changer(null)
    else if (texte.trim() !== '' && Number.isFinite(n) && n >= 0) poser(n)
    setTexte(null)
  }
  return (
    <div className="nombre" role="group" aria-label={nom}>
      <button aria-label={`${nom} : moins`} disabled={(valeur ?? 0) <= (vide ? 0 : 1)} onClick={() => poser((valeur ?? 0) - pas)}>−</button>
      <label>
        <input inputMode="decimal" enterKeyHint="done" autoComplete="off" aria-label={nom} placeholder="—"
          value={texte ?? (valeur === null ? '' : texteNombre(valeur))}
          onFocus={(x) => { setTexte(valeur === null ? '' : texteNombre(valeur)); const c = x.currentTarget; requestAnimationFrame(() => c.select()) }}
          onChange={(x) => setTexte(x.target.value)} onBlur={valider} onKeyDown={(x) => x.key === 'Enter' && x.currentTarget.blur()} />
        <span>{unite}</span>
      </label>
      <button aria-label={`${nom} : plus`} disabled={(valeur ?? 0) >= max} onClick={() => poser((valeur ?? 0) + pas)}>+</button>
    </div>
  )
}

const pasPoids = (x?: Exercice) => {
  const m = x?.maison?.[0]?.[0]
  return m === 'halteres' ? 1 : m === 'kettlebell' ? 2 : 2.5
}
const pasNombre = (u: Exercice['unite'], n: number) => (u === 'rep' ? 1 : u === 's' ? 5 : n >= 200 ? 50 : 5)

export function SeanceEnCours({ e, d, enregistrer, probleme }: Props) {
  const cat = catalogue(d.perso)
  const [t, setT] = useState(Date.now())
  const [sonRelance, setSonRelance] = useState(0)
  const [choix, setChoix] = useState(false)
  const [sur, setSur] = useState(false)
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

  // l'heure avance ; à la fin du repos, la série suivante s'affiche seule
  useEffect(() => {
    if (e.pause) return
    const tic = () => {
      const m = Date.now()
      const x = actuel.current
      setT(m)
      if (x.phase === 'repos' && !x.pause && m >= x.finRepos) {
        navigator.vibrate?.(300)
        changer(reposFini(x, m))
      }
    }
    tic()
    const h = setInterval(tic, 200)
    return () => clearInterval(h)
  }, [e.pause, changer])

  const l = e.lignes[e.i]
  useEffect(() => {
    const m = Date.now()
    if (e.pause) taire()
    else if (e.phase === 'repos') programmer(bipsRepos((e.finRepos - m) / 1000))
    else if (e.phase === 'serie' && e.chrono !== null) programmer(bipsChrono((e.chrono - m) / 1000, l.min, l.max))
    else taire()
  }, [e.phase, e.finRepos, e.chrono, e.pause, l.min, l.max, sonRelance])
  useEffect(() => taire, [])

  const finir = async () => {
    const f = terminer(actuel.current, Date.now())
    try {
      await enregistrer(f ? { encours: null, seances: [f] } : { encours: null })
      aller(f ? `seance/fin/${f.id}` : 'programme')
    } catch { /* le message est affiché, la séance reste ouverte */ }
  }

  const toucher = (x: MouseEvent) => {
    if ((x.target as Element).closest('button,input,label,a') || ecrivait.current) return
    agir()
  }
  const agir = () => {
    // un double toucher ne valide pas deux séries
    if (e.phase !== 'serie' || Date.now() - changeA.current < 800) return
    const m = Date.now()
    if (l.unite === 's') {
      if (e.chrono === null) return changer(lancerChrono(e, m))
      if (m < e.chrono) return
    }
    changer(seriefinie(e, d.historique, m))
  }
  const cadre = (classe: string, contenu: ReactNode) => (
    <div className={`seance ${classe}`} onClick={classe === 'effort' ? toucher : undefined}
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
        <p className="intro">{e.nom}, {n === 0 ? 'aucune série faite' : `${n} série${n > 1 ? 's' : ''} faite${n > 1 ? 's' : ''}`}</p>
        <button className="principal" onClick={() => { setSur(false); changer(reprendre(e, Date.now())) }}>Reprendre</button>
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
                changer(remplacer(e, nouvelleLigne(y, d.profil!), y, d.historique))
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
      <span>Exercice {e.i + 1} sur {e.lignes.length}</span>
      <button onClick={() => changer(mettreEnPause(e, Date.now()))}>Pause</button>
    </header>
  )

  const note = derniereNotee(e)
  const correction = note && (() => {
    const z = e.lignes[note.i]
    return (
      <section className="carte correction">
        <p className="note">{z.nom}, série {note.k + 1}</p>
        {z.charge && <Nombre nom="Poids noté" unite="kg" valeur={note.serie.poids} pas={pasPoids(cat.get(z.exercice))} max={1000} vide changer={(poids) => changer(corriger(actuel.current, { poids }))} />}
        <Nombre nom="Nombre noté" unite={UNITES[z.unite]} valeur={note.serie.nombre} pas={pasNombre(z.unite, note.serie.nombre)} max={10_000} changer={(n) => n !== null && changer(corriger(actuel.current, { nombre: n }))} />
      </section>
    )
  })()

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
          <button className="principal" onClick={() => changer(passerRepos(e))}>Passer le repos</button>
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
          <h1>{note ? 'Tout est fait' : 'Rien n’est noté'}</h1>
          {correction}
          {passes.length > 0 && (
            <ul className="exercices" aria-label="Exercices passés">
              {passes.map(({ z, i }) => <li key={z.id}><button onClick={() => changer(faireQuandMeme(e, i, d.historique))}><b>{z.nom}</b><span className="note">Passé. Touche pour le faire</span></button></li>)}
            </ul>
          )}
          <button className="principal" onClick={finir}>{note ? 'Terminer la séance' : 'Fermer sans enregistrer'}</button>
          {note && <button className="secondaire" onClick={() => changer(ajouterSerie(e, d.historique))}>Ajouter une série</button>}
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
      {l.charge && <Nombre nom="Poids" unite="kg" valeur={e.poids} pas={pasPoids(cat.get(l.exercice))} max={1000} vide changer={(poids) => changer({ ...actuel.current, poids })} />}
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

const RESSENTIS: Record<Ressenti, string> = { facile: 'Facile', juste: 'Juste', dur: 'Dur' }

export function FinSeance({ f, enregistrer }: { f: SeanceFaite; enregistrer: (x: Ecriture) => Promise<void> }) {
  const v = volume(f)
  return (
    <main>
      <div className="contenu">
        <h1>Séance terminée</h1>
        <p className="intro">{f.nom}</p>
        <section className="bloc">
          <h2 id="ressenti">C’était comment ?</h2>
          <div className="puces" role="radiogroup" aria-labelledby="ressenti">
            {(Object.keys(RESSENTIS) as Ressenti[]).map((r) => (
              <button key={r} role="radio" aria-checked={f.ressenti === r} aria-pressed={f.ressenti === r} onClick={() => { enregistrer({ seances: [{ ...f, ressenti: r }] }).catch(() => {}) }}>{RESSENTIS[r]}</button>
            ))}
          </div>
        </section>
        <section className="carte">
          <dl>
            <div><dt>Durée</dt><dd>{texteDuree(dureeSeance(f))}</dd></div>
            <div><dt>Séries</dt><dd>{nombreSeries(f)}</dd></div>
            {v > 0 && <div><dt>Volume</dt><dd>{Math.round(v).toLocaleString('fr-CH')} kg</dd></div>}
          </dl>
          {v > 0 && <p className="note">Volume = poids noté × répétitions, additionné sur toutes les séries.</p>}
        </section>
        <ul className="exercices">
          {f.exercices.map((x, i) => <li key={i}><div className="fait"><b>{x.nom}</b><span className="note">{texteSeries(x.series, x.unite)}</span></div></li>)}
        </ul>
        <a className="principal" href="#/salle">Fermer</a>
      </div>
    </main>
  )
}
