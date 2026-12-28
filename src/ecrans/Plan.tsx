import { useState } from 'react'
import type { Donnees } from '../donnees/base'
import { catalogue } from '../donnees/exercices'
import { minutes } from '../donnees/programme'
import { contenu, etatSemaine, JOURS_SEMAINE, nomCase, numeroJour } from '../donnees/semaine'
import { Fleche } from './Programme'
import { Bande, DIT } from './Semaine'

const DROITE = 'M9 5l7 7-7 7'

/** La semaine dans Ma salle : on regarde ici, on agit dans Programme. */
export function Plan({ d }: { d: Donnees }) {
  const t = Date.now(), ce = numeroJour(t)
  const [jour, setJour] = useState(ce)
  const p = d.programme
  if (d.encours) return <a className="jour-plan" href="#/seance"><span><small>Séance en cours</small><b>{d.encours.nom}</b></span><Fleche d={DROITE} /></a>
  if (!p || !p.plan.length) {
    return <a className="jour-plan" href={p ? `#/programme/${p.id}` : '#/programme'}><span><b>{p ? 'Choisis tes jours' : d.autres.length ? 'Choisis un programme' : 'Crée ton programme'}</b><small>Ta semaine s’affichera ici.</small></span><Fleche d={DROITE} /></a>
  }
  const cat = catalogue(d.perso), etats = etatSemaine(p, d.historique, d.sauts, t)
  const l = contenu(p, jour)
  return (
    <>
      <Bande prog={p} cat={cat} d={d} suivi choisi={jour} toucher={setJour} />
      <a className="jour-plan" href={jour === ce ? '#/programme' : `#/programme/${p.id}/jour/${jour}`} aria-live="polite">
        <span>
          <small>{jour === ce ? `Aujourd’hui, ${JOURS_SEMAINE[jour]}` : JOURS_SEMAINE[jour][0].toUpperCase() + JOURS_SEMAINE[jour].slice(1)}</small>
          {l.length === 0 && <b>Repos</b>}
          {l.map((c) => {
            const e = DIT[etats.find((x) => x.c.id === c.id)!.etat]
            const s = 'seance' in c && p.seances.find((x) => x.id === c.seance)
            return <span key={c.id}>{s ? <><b>{s.nom}</b>{!e && `, ${minutes(s, cat)}\u00a0min`}</> : nomCase(c, p, cat)}{e && <em className={e === 'fait' ? 'reussi' : ''}> {e}</em>}</span>
          })}
        </span>
        <Fleche d={DROITE} />
      </a>
    </>
  )
}
