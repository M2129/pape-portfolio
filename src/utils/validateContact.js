// Règles de validation du formulaire de contact. Retourne un objet d'erreurs
// (clé = nom du champ, valeur = message). Un objet vide signifie « valide ».
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export const MESSAGE_MAX_LENGTH = 2000

export function validateField(name, rawValue) {
  const value = rawValue.trim()

  switch (name) {
    case 'name':
      if (!value) return 'Veuillez saisir votre nom.'
      if (value.length < 2) return 'Votre nom doit contenir au moins 2 caractères.'
      return ''
    case 'email':
      if (!value) return 'Veuillez saisir votre adresse email.'
      if (!EMAIL_PATTERN.test(value)) return "Cette adresse email n'est pas valide (exemple : nom@domaine.com)."
      return ''
    case 'subject':
      if (!value) return 'Veuillez indiquer le sujet de votre message.'
      if (value.length < 3) return 'Le sujet doit contenir au moins 3 caractères.'
      return ''
    case 'message':
      if (!value) return 'Veuillez écrire votre message.'
      if (value.length < 10) return 'Votre message doit contenir au moins 10 caractères.'
      if (value.length > MESSAGE_MAX_LENGTH) return `Votre message ne doit pas dépasser ${MESSAGE_MAX_LENGTH} caractères.`
      return ''
    default:
      return ''
  }
}

export function validateContact(values) {
  const errors = {}
  Object.keys(values).forEach((name) => {
    const message = validateField(name, values[name])
    if (message) errors[name] = message
  })
  return errors
}
