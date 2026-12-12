import dLearningCover from '../assets/images/covers/d-learning.webp'
import reservationSallesCover from '../assets/images/covers/reservation-salles.webp'
import rosePayCover from '../assets/images/covers/rose-pay.webp'
import yoonCovoiturageCover from '../assets/images/covers/yoon-covoiturage.webp'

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
    image: rosePayCover,
    demoUrl: null,
    repoUrl: null,
  },
  {
    id: 'cours-en-ligne',
    name: 'D-Learning',
    description:
      'Plateforme Full-stack de formation en ligne intégrant la gestion des cours, les inscriptions, le suivi de progression et les sessions de visioconférence en direct.',
    technologies: [
      'React',
      'TypeScript',
      'Node.js',
      'Express',
      'Sequelize',
      'MySQL',
      'LiveKit',
    ],
    status: null,
    image: dLearningCover,
    demoUrl: 'https://dlearning-frontend.vercel.app/',
    repoUrl: null,
  },
  {
    id: 'reservation-salles',
    name: 'Réservation de salles',
    description: 'Application de gestion et réservation de salles.',
    technologies: ['Laravel', 'MySQL', 'Docker'],
    status: null,
    image: reservationSallesCover,
    demoUrl: null,
    repoUrl: null,
  },
  {
    id: 'yoon-covoiturage',
    name: 'Yoon Covoiturage',
    description: 'Application de covoiturage.',
    technologies: ['PHP', 'JavaScript', 'Tailwind CSS'],
    status: null,
    image: yoonCovoiturageCover,
    demoUrl: null,
    repoUrl: null,
  },
]
