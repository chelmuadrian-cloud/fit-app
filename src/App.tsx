import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { chargerProfil, enregistrerProfil } from './donnees/base'
import { lireProfil, type Brouillon, type Profil } from './donnees/profil'
import { installee, Installer } from './ecrans/Installer'
import { Moi } from './ecrans/Moi'
import { complete, Question } from './ecrans/Questions'
import { useHorsLigne } from './hors-ligne/enregistrer'
import { ECRANS, lireAdresse, NOMBRE_QUESTIONS, type Ecran } from './navigation'

const BASE = import.meta.env.BASE_URL
const TRAITS: Record<Ecran, string> = {
  salle: 'M2 12h2M20 12h2M7 6v12M17 6v12M4 9v6M20 9v6M7 12h10',
  programme: 'M8 6h12M8 12h12M8 18h12M3.5 6h.01M3.5 12h.01M3.5 18h.01',
  progres: 'M4 19V5M4 19h16M8 15l4-5 3 3 5-7',
  moi: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1-4.5 4-6.5 8-6.5s7 2 8 6.5',
}

export function App() {
  const [lieu, setLieu] = useState(() => lireAdresse(location.hash))
  const [profil, setProfil] = useState<Profil | null | undefined>(undefined)
  const [probleme, setProbleme] = useState('')
  const brouillon = useRef<Brouillon>({})
  const { pret, nouvelle } = useHorsLigne()
  const page = useRef<HTMLElement>(null)

  useEffect(() => {
    const suivre = () => setLieu(lireAdresse(location.hash))
    addEventListener('hashchange', suivre)
    chargerProfil().then(setProfil, () => setProbleme('Impossible de lire tes données sur ce téléphone. Ferme l’app et rouvre-la. Rien n’a été effacé.'))
    return () => removeEventListener('hashchange', suivre)
  }, [])
  useEffect(() => {
    // accolades nécessaires : scrollTo peut renvoyer une promesse, que React prendrait pour un nettoyage
    page.current?.scrollTo(0, 0)
  }, [lieu])

  const enregistrer = useCallback(async (p: Profil) => {
    try {
      await enregistrerProfil(p)
      setProfil(p)
      setProbleme('')
      // demande au téléphone de ne pas effacer les données quand il manque de place
      void navigator.storage?.persist?.()
    } catch (e) {
      setProbleme('L’enregistrement n’a pas marché. Vérifie qu’il reste de la place sur ton téléphone, puis réessaie.')
      throw e
    }
  }, [])

  if (probleme && profil === undefined) return <main className="contenu"><h1>fit-app</h1><p role="alert" className="erreur">{probleme}</p></main>
  if (profil === undefined) return null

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
            if (p) await enregistrer(p).then(() => aller('programme'), () => {})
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
            if (p) await enregistrer(p).then(() => aller('moi'), () => {})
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
        {ecran === 'programme' &&
          (profil ? (
            <Bientot titre="Programme">Ton profil est enregistré. La prochaine version de l’app créera ton programme avec tes réponses.</Bientot>
          ) : (
            <div className="contenu">
              <h1>Programme</h1>
              <p className="intro">Réponds à 5 questions. Tu pourras tout changer ensuite.</p>
              <a className="principal" href="#/questions/1">Commencer</a>
            </div>
          ))}
        {ecran === 'progres' && (
          <Bientot titre="Progrès">Tes charges, tes répétitions et tes records apparaîtront ici après ta première séance.</Bientot>
        )}
        {ecran === 'moi' && <Moi profil={profil} pret={pret} enregistrer={enregistrer} />}
      </main>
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

const aller = (ou: string) => {
  location.hash = `#/${ou}`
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
        {!profil && <a className="principal" href="#/questions/1">Commencer</a>}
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
