import { useState } from 'react'
import type { Donnees, Ecriture } from '../donnees/base'
import { catalogue, pasPoids } from '../donnees/exercices'
import { BUTS } from '../donnees/profil'
import { bilan } from '../donnees/coach'
import {
  avancement, corrigerSerie, dateCourte, enleverSerie, FORMULES, mesures, nomMesure, parDate, points, records, resumeSeance, suivis, texteDate, texteMesure, type Mesure, type Suivi,
} from '../donnees/progres'
import { estCardio, texteNombre, texteSeries, type SeanceFaite } from '../donnees/seance'
import { joursPrevus } from '../donnees/semaine'
import { aller } from '../navigation'
import { Graphique } from './Graphique'
import { Fleche } from './Programme'
import { MinutesEtKm, Nombre, pasNombre, Ressentis, UNITES } from './Seance'

type Props = { d: Donnees; page: string[]; ecrire: (x: Ecriture, annulable?: { texte: string; refaire: Ecriture }) => void }
const DROITE = 'M9 5l7 7-7 7', RETOUR = 'M15 5l-7 7 7 7'

export function Progres(props: Props) {
  const { d, page } = props
  const [vue, setVue] = useState<'seances' | 'exercices'>('seances')
  if (page[0] === 'seance') {
    const f = d.historique.find((x) => x.id === page[1])
    if (f) return <UneSeanceFaite key={f.id} {...props} f={f} />
  }
  if (page[0] === 'bilan' && d.historique.length) return <Bilan {...props} />
  const liste = suivis(d.historique)
  if (page[0] === 'exercice') {
    const s = liste.find((x) => x.id === page[1])
    if (s) return <UnExercice key={s.id} s={s} />
  }
  const but = d.profil?.but
  const ou = but && avancement(but, d.historique)
  return (
    <div className="contenu">
      <h1>Progrès</h1>
      {but && ou && (
        <section className="carte">
          <h2>{ou.part >= 1 ? 'But atteint' : 'Mon but'} : {BUTS[but.quoi].nom.toLowerCase()}</h2>
          <div className="avance large" role="progressbar" aria-label="Avancement" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(ou.part * 100)}><i style={{ width: `${ou.part * 100}%` }} /></div>
          <p>{ou.texte}</p>
        </section>
      )}
      {d.historique.length === 0 ? (
        <p className="intro">Tes séances, tes courbes et tes records apparaîtront ici après ta première séance.</p>
      ) : (
        <>
          <div className="puces deux-puces" role="group" aria-label="Affichage">
            <button aria-pressed={vue === 'seances'} onClick={() => setVue('seances')}>Séances</button>
            <button aria-pressed={vue === 'exercices'} onClick={() => setVue('exercices')}>Exercices</button>
          </div>
          <ul className="exercices">
            {vue === 'seances'
              ? parDate(d.historique).map((f) => <li key={f.id}><a href={`#/progres/seance/${f.id}`}><b>{f.nom}</b><span className="note">{texteDate(f.debut)}</span><span className="note">{resumeSeance(f)}</span></a><Fleche d={DROITE} /></li>)
              : liste.map((s) => {
                const x = s.seances[s.seances.length - 1]
                return <li key={s.id}><a href={`#/progres/exercice/${s.id}`}><b>{s.nom}</b><span className="note">{dateCourte(x.le)} : {texteSeries(x.series, s.unite)}</span></a><Fleche d={DROITE} /></li>
              })}
          </ul>
        </>
      )}
    </div>
  )
}

function Retour() {
  return <a className="retour" href="#/progres"><Fleche d={RETOUR} />Progrès</a>
}

function Bilan({ d, ecrire }: Props) {
  // figé à l'ouverture : répondre ne change pas les chiffres sous les yeux
  const [b] = useState(() => bilan(d.historique, d.bilan, Date.now()))
  const prevu = d.profil && joursPrevus(d.programme, d.profil).jours
  const repondre = (ou: string) => {
    ecrire({ bilan: Date.now() })
    aller(ou)
  }
  return (
    <div className="contenu page">
      <Retour />
      <h1>Ton bilan</h1>
      <p className="note">Depuis le {texteDate(b.depuis)}</p>
      <dl className="carte">
        <div><dt>Séances faites</dt><dd>{b.seances}</dd></div>
        <div><dt>Par semaine{prevu && <small>prévu : {prevu}</small>}</dt><dd>{texteNombre(Math.round(b.parSemaine * 10) / 10)}</dd></div>
      </dl>
      <section className="bloc">
        <h2>Ce qui a progressé</h2>
        {b.avancees.length ? (
          <dl className="carte">
            {b.avancees.slice(0, 6).map((a) => <div key={a.suivi.id}><dt>{a.suivi.nom}</dt><dd>{texteMesure(a.de, a.mesure, a.suivi)} → {texteMesure(a.a, a.mesure, a.suivi)}</dd></div>)}
          </dl>
        ) : <p>Rien de mesurable pour l’instant. Un changement de programme peut relancer la progression.</p>}
        {b.stables > 0 && <p className="note">{b.stables} exercice{b.stables > 1 ? 's' : ''} sans progrès sur la période.</p>}
      </section>
      <section className="bloc">
        <h2>Et maintenant ?</h2>
        <button className="principal" onClick={() => repondre('programme')}>Je continue</button>
        <button className="secondaire" onClick={() => repondre('programme/reglages')}>J’ajuste mon programme</button>
        <button className="secondaire" onClick={() => repondre('modifier/1')}>Je change d’objectif</button>
      </section>
    </div>
  )
}

function UneSeanceFaite({ d, f, ecrire }: Props & { f: SeanceFaite }) {
  const [ouverte, setOuverte] = useState<string | null>(null)
  const cat = catalogue(d.perso)
  const supprimer = (texte: string) => {
    ecrire({ supprimer: [f.id] }, { texte, refaire: { seances: [f] } })
    aller('progres')
  }
  return (
    <div className="contenu page">
      <Retour />
      <h1>{f.nom}</h1>
      <p className="note">{texteDate(f.debut)}<br />{resumeSeance(f)}</p>
      <section className="bloc">
        <h2 id="ressenti">C’était comment ?</h2>
        <Ressentis f={f} changer={(x) => ecrire({ seances: [x] })} />
      </section>
      <p>{estCardio(f) ? 'Touche la durée pour la corriger.' : 'Touche une série pour la corriger.'}</p>
      {f.exercices.map((e, i) => (
        <section key={i} className="carte faites">
          <h2>{e.nom}</h2>
          {e.series.map((s, k) => {
            const cle = `${i}-${k}`
            return (
              <div key={k}>
                <button className="ligne-serie" aria-expanded={ouverte === cle} onClick={() => setOuverte(ouverte === cle ? null : cle)}>
                  <span className="note">{estCardio(f) ? 'Durée' : `Série ${k + 1}`}</span><b>{texteSeries([s], e.unite)}</b><Fleche d={ouverte === cle ? 'M5 15l7-7 7 7' : 'M5 9l7 7 7-7'} />
                </button>
                {ouverte === cle && (
                  <div className="corriger">
                    {estCardio(f) ? <MinutesEtKm secondes={s.nombre} metres={s.distance} changer={(x) => ecrire({ seances: [corrigerSerie(f, i, k, x)] })} /> : <>
                    {(s.poids !== null || (cat.get(e.exercice)?.charge ?? true)) && <Nombre nom="Poids" unite="kg" valeur={s.poids} pas={pasPoids(cat.get(e.exercice))} max={1000} vide changer={(poids) => ecrire({ seances: [corrigerSerie(f, i, k, { poids })] })} />}
                    <Nombre nom="Nombre" unite={UNITES[e.unite]} valeur={s.nombre} pas={pasNombre(e.unite, s.nombre)} max={10_000} changer={(nombre) => nombre !== null && ecrire({ seances: [corrigerSerie(f, i, k, { nombre })] })} />
                    </>}
                    <button className="secondaire" onClick={() => {
                      setOuverte(null)
                      const x = enleverSerie(f, i, k)
                      if (x) ecrire({ seances: [x] }, { texte: 'Série enlevée.', refaire: { seances: [f] } })
                      else supprimer('Séance supprimée.')
                    }}>{estCardio(f) ? 'Supprimer ce cardio' : 'Enlever cette série'}</button>
                  </div>
                )}
              </div>
            )
          })}
        </section>
      ))}
      <button className="secondaire" onClick={() => supprimer(`« ${f.nom} » supprimée.`)}>Supprimer la séance</button>
    </div>
  )
}

function UnExercice({ s }: { s: Suivi }) {
  const choix = mesures(s)
  const [m, setM] = useState<Mesure>(choix[0])
  const p = points(s, m)
  return (
    <div className="contenu page">
      <Retour />
      <h1>{s.nom}</h1>
      <div className={`puces ${choix.length === 2 ? 'deux-puces' : ''}`} role="group" aria-label="Mesure">
        {choix.map((x) => <button key={x} aria-pressed={x === m} onClick={() => setM(x)}>{nomMesure(x, s)}</button>)}
      </div>
      <section className="carte">
        {p.length > 0 ? <Graphique key={m} p={p} m={m} s={s} /> : <p>Rien à afficher : note un poids pendant ta prochaine séance.</p>}
        <p className="note">{FORMULES[m](s)}{p.length === 1 && ' La courbe commencera à la deuxième séance.'}</p>
      </section>
      <section className="bloc">
        <h2>Mes records</h2>
        <dl className="carte">
          {records(s).map((r) => <div key={r.nom}><dt>{r.nom}<small>{dateCourte(r.le)}</small></dt><dd>{r.valeur}</dd></div>)}
        </dl>
      </section>
      <section className="bloc">
        <h2>Séance par séance</h2>
        <ul className="exercices">
          {[...s.seances].reverse().map((x) => {
            const v = p.find((q) => q.seance === x.seance)
            return <li key={x.seance}><a href={`#/progres/seance/${x.seance}`}><b>{texteSeries(x.series, s.unite)}</b><span className="note">{dateCourte(x.le)}{v && m !== 'poids' && m !== 'nombre' ? ` : ${nomMesure(m, s).toLowerCase()} ${texteMesure(v.valeur, m, s)}` : ''}</span></a><Fleche d={DROITE} /></li>
          })}
        </ul>
      </section>
    </div>
  )
}
