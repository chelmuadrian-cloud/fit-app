import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { charger, enregistrer as garder, type Donnees } from './donnees/base'
import { catalogue } from './donnees/exercices'
import { lireProfil, type Brouillon, type Profil } from './donnees/profil'
import { creerProgramme, type Programme as Prog } from './donnees/programme'
import { installee, Installer } from './ecrans/Installer'
import { Moi } from './ecrans/Moi'
import { Programme } from './ecrans/Programme'
import { complete, Question } from './ecrans/Questions'
import { useHorsLigne } from './hors-ligne/enregistrer'
import { aller, ECRANS, lireAdresse, NOMBRE_QUESTIONS, type Ecran } from './navigation'

const BASE = import.meta.env.BASE_URL
const TRAITS: Record<Ecran, string> = {
  salle: 'M2 12h2M20 12h2M7 6v12M17 6v12M4 9v6M20 9v6M7 12h10',
  programme: 'M8 6h12M8 12h12M8 18h12M3.5 6h.01M3.5 12h.01M3.5 18h.01',
  progres: 'M4 19V5M4 19h16M8 15l4-5 3 3 5-7',
  moi: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1-4.5 4-6.5 8-6.5s7 2 8 6.5',
}

export function App() {
  const [lieu, setLieu] = useState(() => lireAdresse(location.hash))
  const [d, setD] = useState<Donnees | undefined>(undefined)
  const [annulable, setAnnulable] = useState<{ texte: string; avant: Prog } | null>(null)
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

  const enregistrer = useCallback(async (x: Partial<Donnees>) => {
    // l'écran change tout de suite ; si l'écriture échoue, on le dit et on relit ce qui est vraiment gardé
    setD((a) => a && { ...a, ...x })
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
    const t = setTimeout(() => setAnnulable(null), 8000)
    return () => clearTimeout(t)
  }, [annulable])

  if (probleme && !d) return <main className="contenu"><h1>fit-app</h1><p role="alert" className="erreur">{probleme}</p></main>
  if (!d) return null
  const profil = d.profil
  const changerProgramme = (programme: Prog, texte?: string) => {
    setAnnulable(texte && d.programme ? { texte, avant: d.programme } : null)
    enregistrer({ programme }).catch(() => {})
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
  const ecran: Ecran = 'ecran' in lieu ? lieu.ecran : 'moi'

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
        {ecran === 'salle' && <Salle profil={profil} />}
        {ecran === 'programme' && (
          <Programme d={d} page={('page' in lieu && lieu.page) || []} changer={changerProgramme} changerPerso={(perso) => enregistrer({ perso })} />
        )}
        {ecran === 'progres' && (
          <Bientot titre="Progrès">Tes charges, tes répétitions et tes records apparaîtront ici après ta première séance.</Bientot>
        )}
        {ecran === 'moi' && <Moi d={d} pret={pret} enregistrer={(x) => { setAnnulable(null); return enregistrer(x) }} />}
      </main>
      {annulable && (
        <div className="annuler" role="status">
          <span>{annulable.texte}</span>
          <button onClick={() => { enregistrer({ programme: annulable.avant }).catch(() => {}); setAnnulable(null) }}>Annuler</button>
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

function Salle({ profil }: { profil: Profil | null }) {
  return (
    <>
      <div className="salle" style={{ backgroundImage: `url(${BASE}salle-vide.webp)` }}>
        <h1>Ma salle</h1>
      </div>
      <div className="contenu">
        <p className="intro">Ta salle est vide. Elle se remplira avec tes séances.</p>
        {!installee() && <Installer />}
        {profil ? <a className="principal" href="#/programme">Voir mon programme</a> : <a className="principal" href="#/questions/1">Commencer</a>}
      </div>
    </>
  )
}

function Bientot({ titre, children }: { titre: string; children: ReactNode }) {
  return (
    <div className="contenu">
      <h1>{titre}</h1>
      <p className="intro">{children}</p>
    </div>
  )
}
