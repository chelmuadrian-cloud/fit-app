import { useEffect, useRef, useState } from 'react'
import type { Donnees, Ecriture } from '../donnees/base'
import { acheter, decor, ETOILES, etoiles, HABITS, OBJETS, POINTS, porter, possede, solde, totalGagne, type Article, type Boutique as Achats, type Habit } from '../donnees/boutique'
import { ouvrirScene } from '../scene3d'

const BASE = import.meta.env.BASE_URL
/** À changer quand la 3D de la salle change : les images gardées sont alors refaites. */
const VERSION_IMAGE = 2
const n = (x: number) => x.toLocaleString('fr-CH')
export const texteEtoiles = (k: number) => `${k} étoile${k > 1 ? 's' : ''} sur 5`

export function Etoiles({ total }: { total: number }) {
  const k = etoiles(total)
  return (
    <span className="etoiles" role="img" aria-label={texteEtoiles(k)}>
      {[1, 2, 3, 4, 5].map((i) => <svg key={i} viewBox="0 0 24 24" className={i <= k ? 'pleine' : ''}><path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.5 1.2 6.4L12 17.3l-5.7 3.1 1.2-6.4L2.8 9.500l6.400-.8z" /></svg>)}
    </span>
  )
}

/** L'image livrée avec l'app : sans profil la salle seule, sinon le personnage choisi, en tenue noire. */
export const imageDepart = (d: Donnees) => `${BASE}salle-${d.profil ? d.profil.personnage : 'vide'}.webp`

const TOURNE = 'fit-app-tourne'
const dejaTourne = () => { try { return localStorage.getItem(TOURNE) === '1' } catch { return false } }
const noterTourne = () => { try { localStorage.setItem(TOURNE, '1') } catch { /* sans importance */ } }
const cadrage = (i: HTMLImageElement | null): [number, number] => {
  const [x, y] = (i ? getComputedStyle(i).objectPosition : '45% 20%').split(' ').map((v) => parseFloat(v) / 100)
  return [x || 0, y || 0]
}

/** La salle en image. La 3D ne travaille qu'après un achat ; l'image est ensuite gardée sur le téléphone. */
export function VueSalle({ d, ecrire, titre }: { d: Donnees; ecrire: (x: Ecriture) => void; titre: string }) {
  const x = decor(d.boutique)
  const perso = d.profil?.personnage === 'femme' ? 'f' : 'h'
  const vide = d.boutique.achats.length === 0
  const cle = JSON.stringify([VERSION_IMAGE, perso, x])
  const [echec, setEchec] = useState('')
  const aJour = vide || d.photo?.cle === cle
  useEffect(() => {
    if (aJour || echec === cle) return
    let parti = false
    // plusieurs achats à la suite ne donnent qu'une image
    new Promise((ok) => setTimeout(ok, 700))
      .then(() => (parti ? null : ouvrirScene()))
      .then((s) => (parti || !s ? '' : s.photo({ perso, ...x }, 1100, 900)))
      .then((image) => { if (!parti && image) ecrire({ photo: { cle, image } }) })
      .catch((e) => {
        console.warn('fit-app : image de la salle impossible', e)
        if (!parti) setEchec(cle)
      })
    return () => { parti = true }
  }, [cle, aJour, echec])
  const image = vide || !d.photo ? imageDepart(d) : d.photo.image

  // l'image s'affiche tout de suite ; la 3D la remplace dès qu'elle est prête, au même cadrage
  const hote = useRef<HTMLDivElement>(null), img = useRef<HTMLImageElement>(null)
  const tenue = useRef({ perso, ...x } as const)
  tenue.current = { perso, ...x }
  const salle = useRef<{ rafraichir: () => void } | null>(null)
  const [vivante, setVivante] = useState(false)
  const [aide, setAide] = useState(() => !dejaTourne())
  const profil = !!d.profil
  useEffect(() => {
    if (!profil) return
    let parti = false, fermer = () => {}
    const t = setTimeout(() => {
      ouvrirScene().then(async (s) => {
        await s.textures()
        if (parti || !hote.current) return
        const cadre = Object.assign(hote.current, { cadrage: () => cadrage(img.current) })
        const v = s.tourner(cadre, () => tenue.current, () => { setAide(false); noterTourne() })
        fermer = v.arreter
        salle.current = v
        setVivante(true)
        // l'autre personnage charge ses propres images de peau et de cheveux
        await s.textures()
        if (!parti) v.rafraichir()
      }).catch((e) => console.warn('fit-app : la salle reste en image', e))
    }, 400)
    return () => {
      parti = true
      clearTimeout(t)
      fermer()
      salle.current = null
    }
  }, [profil])
  useEffect(() => { salle.current?.rafraichir() }, [cle])
  return (
    <div className="salle">
      <div ref={hote} className={`tourne ${vivante ? 'vivante' : ''}`} {...(vivante && { role: 'group', tabIndex: 0, 'aria-label': 'Ta salle en 3D. Flèches gauche et droite pour tourner.' })}>
      <img ref={img} draggable={false} src={image} alt={vide ? d.profil ? 'Ta salle, encore vide, avec ton personnage' : 'Une salle vide' : `Ta salle avec : ${[...OBJETS.filter((o) => possede(d.boutique, o.id)).map((o) => o.nom.toLowerCase()), 'ton personnage'].join(', ')}`} />
      </div>
      {vivante && aide && <p className="glisse" aria-hidden="true">Glisse pour tourner</p>}
      <h1>{titre}</h1>
      {!aJour && <p role="status">{echec === cle ? 'L’image n’a pas pu être refaite. Tes achats sont bien gardés.' : 'Installation…'}</p>}
    </div>
  )
}

/** Les points à dépenser et les étoiles, avec ce qui manque pour la suivante. */
export function Bourse({ d }: { d: Donnees }) {
  const total = totalGagne(d.historique), suivante = ETOILES[etoiles(total)]
  return (
    <section className="carte bourse">
      <p><b>{n(solde(d.historique, d.boutique))}</b> points</p>
      <Etoiles total={total} />
      <p className="note">{suivante ? `Prochaine étoile dans ${n(suivante - total)} points` : 'Toutes les étoiles sont à toi'}</p>
    </section>
  )
}

export function Boutique({ d, ecrire }: { d: Donnees; ecrire: (x: Ecriture, annulable?: { texte: string; refaire: Ecriture }) => void }) {
  const b = d.boutique, points = solde(d.historique, b)
  const changer = (suite: Achats, texte?: string) => suite !== b && ecrire({ boutique: suite }, texte ? { texte, refaire: { boutique: b } } : undefined)
  const bouton = (x: Article, nom: string) => {
    const manque = x.prix - points
    return manque > 0
      ? <span className="manque">Encore {n(manque)}</span>
      : <button aria-label={`Acheter ${nom} pour ${x.prix} points`} onClick={() => changer(acheter(b, x, d.historique, Date.now()), `${nom[0].toUpperCase()}${nom.slice(1)}\u00a0: acheté.`)}>Acheter</button>
  }
  const rayon = (ou: Habit['ou'], titre: string) => (
    <section className="bloc">
      <h2>{titre}</h2>
      <ul className="articles">
        {HABITS.filter((x) => x.ou === ou).map((x) => (
          <li key={x.id}>
            <Vetement x={x} />
            <span><b>{x.nom}</b>{!possede(b, x.id) && <span className="note">{x.prix}{'\u00a0'}points</span>}</span>
            {b[ou] === x.id ? <span className="acquis">Porté</span> : possede(b, x.id) ? <button className="doux" aria-label={`Porter ${x.nom.toLowerCase()}`} onClick={() => changer(porter(b, x))}>Porter</button> : bouton(x, `${ou} ${x.nom.toLowerCase()}`)}
          </li>
        ))}
      </ul>
    </section>
  )
  return (
    <>
      <VueSalle d={d} ecrire={ecrire} titre="Boutique" />
      <div className="contenu">
        <Bourse d={d} />
        <section className="bloc">
          <h2>Pour ta salle</h2>
          <ul className="articles">
            {OBJETS.map((x) => (
              <li key={x.id}>
                <img src={`${BASE}boutique/${x.id}.webp`} alt="" width="64" height="64" />
                <span><b>{x.nom}</b>{!possede(b, x.id) && <span className="note">{x.prix}{'\u00a0'}points</span>}</span>
                {possede(b, x.id) ? <span className="acquis">Installé</span> : bouton(x, x.nom.toLowerCase())}
              </li>
            ))}
          </ul>
        </section>
        {rayon('haut', 'Haut')}
        {rayon('bas', 'Bas')}
        <section className="carte">
          <h2>Gagner des points</h2>
          <dl>
            <div><dt>Séance finie</dt><dd>{POINTS.seance}</dd></div>
            <div><dt>Série faite</dt><dd>{POINTS.serie}</dd></div>
            <div><dt>Record battu</dt><dd>{POINTS.record}</dd></div>
            <div><dt>Cardio fait<small>au moins 10 minutes</small></dt><dd>{POINTS.cardio}</dd></div>
            <div><dt>Semaine tenue<small>tous tes jours de séance</small></dt><dd>{POINTS.semaine}</dd></div>
          </dl>
          <p className="note">Une séance compte si elle dure au moins 15 minutes, avec la moitié des séries prévues. Une séance et un cardio comptent par jour.</p>
        </section>
        <a className="secondaire" href="#/salle">Retour à ma salle</a>
      </div>
    </>
  )
}

function Vetement({ x }: { x: Habit }) {
  return (
    <svg className="vetement" viewBox="0 0 48 48" aria-hidden="true">
      <path fill={x.couleur} d={x.ou === 'haut' ? 'M15 7c0 8 5 11 9 11s9-3 9-11l5 2c-1 7 0 11 2 14l-2 1v17H10V24l-2-1c2-3 3-7 2-14z' : 'M12 8h24l3 31-12 1-3-17-3 17-12-1z'} />
      <path className="bord" d={x.ou === 'haut' ? 'M10 41h28' : 'M12 10h24'} />
    </svg>
  )
}
