import { ETAPES_INSTALLATION, quelTelephone } from '../telephone'

export const installee = () =>
  matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true

export function Installer() {
  const telephone = quelTelephone(navigator.userAgent, navigator.maxTouchPoints)
  return (
    <section className="carte">
      <h2>Mets l’app sur ton écran d’accueil</h2>
      <ol>
        {ETAPES_INSTALLATION[telephone].map((e) => (
          <li key={e}>{e}</li>
        ))}
      </ol>
      {telephone === 'iphone' && (
        <p className="attention">Fais-le avant de répondre aux questions : sur iPhone, l’app installée ne reprend pas ce que tu as fait dans Safari.</p>
      )}
    </section>
  )
}
