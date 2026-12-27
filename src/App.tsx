import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ECRANS, lireEcran, type Ecran } from './ecrans'
import { useHorsLigne } from './hors-ligne/enregistrer'
import { ETAPES_INSTALLATION, quelTelephone } from './telephone'

const BASE = import.meta.env.BASE_URL
const TRAITS: Record<Ecran, string> = {
  salle: 'M2 12h2M20 12h2M7 6v12M17 6v12M4 9v6M20 9v6M7 12h10',
  programme: 'M8 6h12M8 12h12M8 18h12M3.5 6h.01M3.5 12h.01M3.5 18h.01',
  progres: 'M4 19V5M4 19h16M8 15l4-5 3 3 5-7',
  moi: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1-4.5 4-6.5 8-6.5s7 2 8 6.5',
}
const installee = () =>
  matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true

export function App() {
  const [ecran, setEcran] = useState<Ecran>(() => lireEcran(location.hash))
  const { pret, nouvelle } = useHorsLigne()
  const page = useRef<HTMLElement>(null)
  useEffect(() => {
    const suivre = () => setEcran(lireEcran(location.hash))
    addEventListener('hashchange', suivre)
    return () => removeEventListener('hashchange', suivre)
  }, [])
  useEffect(() => {
    // accolades nécessaires : scrollTo peut renvoyer une promesse, que React prendrait pour un nettoyage
    page.current?.scrollTo(0, 0)
  }, [ecran])

  return (
    <>
      {nouvelle && (
        <div className="nouvelle" role="status">
          <span>Une nouvelle version est prête.</span>
          <button onClick={() => nouvelle.postMessage('installer')}>Mettre à jour</button>
        </div>
      )}
      <main ref={page}>
        {ecran === 'salle' && <Salle />}
        {ecran === 'programme' && (
          <Bientot titre="Programme">
            Tu répondras à 5 questions et ton programme sera prêt. Ensuite, tu pourras changer les jours, les exercices, les séries et les repos.
          </Bientot>
        )}
        {ecran === 'progres' && (
          <Bientot titre="Progrès">Tes charges, tes répétitions et tes records apparaîtront ici après ta première séance.</Bientot>
        )}
        {ecran === 'moi' && <Moi pret={pret} />}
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

function Salle() {
  return (
    <>
      <div className="salle" style={{ backgroundImage: `url(${BASE}salle-vide.webp)` }}>
        <h1>Ma salle</h1>
      </div>
      <div className="contenu">
        <p className="intro">Ta salle est vide. Elle se remplira avec tes séances.</p>
        {!installee() && <Installer />}
      </div>
    </>
  )
}

function Bientot({ titre, children }: { titre: string; children: ReactNode }) {
  return (
    <div className="contenu">
      <h1>{titre}</h1>
      <p className="intro">{children}</p>
      <p className="note">Cette partie est en construction.</p>
    </div>
  )
}

function Installer() {
  const etapes = ETAPES_INSTALLATION[quelTelephone(navigator.userAgent, navigator.maxTouchPoints)]
  return (
    <section className="carte">
      <h2>Mets l’app sur ton écran d’accueil</h2>
      <ol>
        {etapes.map((e) => (
          <li key={e}>{e}</li>
        ))}
      </ol>
    </section>
  )
}

function Moi({ pret }: { pret: boolean }) {
  return (
    <div className="contenu">
      <h1>Moi</h1>
      <p className="intro">Tes données resteront sur ton téléphone, sans compte ni mot de passe.</p>
      <dl className="carte">
        <div>
          <dt>Sans internet</dt>
          <dd>{pret ? 'Prête' : 'Pas encore prête'}</dd>
        </div>
        <div>
          <dt>Installée</dt>
          <dd>{installee() ? 'Oui' : 'Non'}</dd>
        </div>
        <div>
          <dt>Version</dt>
          <dd>{__VERSION__}</dd>
        </div>
      </dl>
      {!installee() && <Installer />}
    </div>
  )
}
