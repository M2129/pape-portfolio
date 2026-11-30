// Contenu éditorial de la section À propos — sans répétition du Hero ni du parcours détaillé.
export const aboutParagraphs = [
  "Basé à Dakar, je conçois et développe des applications web et mobiles pensées pour répondre à des usages concrets, avec une attention particulière portée à la clarté des interfaces et à la fiabilité technique.",
  "J'aborde chaque projet en partant du besoin réel des utilisateurs afin de bâtir des produits numériques sobres, rapides et maintenables, tout en continuant d'approfondir mes compétences sur des architectures modernes.",
]

// Conservé pour compatibilité avec src/services/adminProfile.js (non affiché sur la page publique).
export const aboutStats = [
  { value: 'L2', label: 'Licence BCGS, UCAD' },
  { value: '10 mois', label: 'Formation, Orange Digital Center / Sonatel Academy' },
  { value: '3 mois', label: 'Maintenance informatique, ISEP de Diamniadio' },
  { value: '4', label: 'Projets présentés dans ce portfolio' },
]

// `icon` correspond à un nom d'icône Lucide, résolu dans About.jsx et Method.jsx.
export const aboutInterests = [
  {
    icon: 'Globe',
    title: 'Développement Web',
    text: "Concevoir des interfaces claires et des backends solides pour des applications utiles au quotidien.",
  },
  {
    icon: 'Smartphone',
    title: 'Développement Mobile',
    text: "Apporter mes projets sur mobile, avec des usages simples et accessibles.",
  },
  {
    icon: 'Lightbulb',
    title: 'Solutions numériques',
    text: "Partir d'un besoin réel et le transformer en une solution concrète, moderne et durable.",
  },
]
