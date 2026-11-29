// Aucune date n'est affichée tant qu'elle n'est pas confirmée.
// `duration` n'est renseignée que pour les durées confirmées.
export const journeyGroups = [
  {
    id: 'formation',
    title: 'Formation',
    icon: 'GraduationCap',
    items: [
      {
        title: 'Licence 2 BCGS',
        organization: 'Université Cheikh Anta Diop de Dakar',
        duration: null,
      },
      {
        title: 'Formation de 10 mois',
        organization: 'Orange Digital Center / Sonatel Academy',
        duration: '10 mois',
      },
    ],
  },
  {
    id: 'experience',
    title: 'Expérience',
    icon: 'Wrench',
    items: [
      {
        title: 'Maintenance informatique',
        organization: 'ISEP de Diamniadio',
        duration: '3 mois',
      },
    ],
  },
]
