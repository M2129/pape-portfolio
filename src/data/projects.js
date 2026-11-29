// Projets présentés. Pour en ajouter un, ajouter simplement une entrée à ce tableau.
//
// - `status`  : texte affiché en pastille (ex. « En cours »). `null` = rien n'est affiché.
//               À renseigner uniquement avec l'état réel du projet.
// - `image`   : URL ou import d'une vraie capture d'écran. `null` = aperçu temporaire.
// - `demoUrl` / `repoUrl` : liens réels. `null` = le bouton correspondant n'est pas affiché.
export const projects = [
  {
    id: 'rose-pay',
    name: 'Rose Pay',
    description:
      'Application de portefeuille numérique permettant les dépôts, retraits et transferts entre utilisateurs.',
    technologies: ['Laravel', 'Vue.js'],
    status: null,
    image: null,
    demoUrl: null,
    repoUrl: null,
  },
  {
    id: 'cours-en-ligne',
    name: 'Application de cours en ligne',
    description:
      "Backend d'une plateforme de formation en ligne avec authentification et gestion des utilisateurs.",
    technologies: ['Node.js', 'TypeScript', 'Express', 'MySQL'],
    status: null,
    image: null,
    demoUrl: null,
    repoUrl: null,
  },
  {
    id: 'reservation-salles',
    name: 'Réservation de salles',
    description: 'Application de gestion et réservation de salles.',
    technologies: ['Laravel', 'MySQL', 'Docker'],
    status: null,
    image: null,
    demoUrl: null,
    repoUrl: null,
  },
  {
    id: 'yoon-covoiturage',
    name: 'Yoon Covoiturage',
    description: 'Application de covoiturage.',
    technologies: ['PHP', 'JavaScript', 'Tailwind CSS'],
    status: null,
    image: null,
    demoUrl: null,
    repoUrl: null,
  },
]
