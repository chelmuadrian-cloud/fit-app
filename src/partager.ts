/** Donne un fichier : par le menu Partager du téléphone si possible, sinon par téléchargement. Rend '' si la personne annule. */
export async function donner(fichier: File): Promise<'partage' | 'telecharge' | ''> {
  // sur iPhone, une app installée passe par le menu Partager pour enregistrer un fichier
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [fichier] })) {
    try {
      await navigator.share({ files: [fichier] })
      return 'partage'
    } catch (e) {
      if ((e as Error).name === 'AbortError') return ''
    }
  }
  const lien = document.createElement('a')
  lien.href = URL.createObjectURL(fichier)
  lien.download = fichier.name
  lien.click()
  setTimeout(() => URL.revokeObjectURL(lien.href), 10_000)
  return 'telecharge'
}
