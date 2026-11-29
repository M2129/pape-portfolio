// Envoi du formulaire de contact vers un service tiers (Formspree, Getform, etc.).
//
// Configuration : définir `VITE_CONTACT_ENDPOINT` (voir `.env.example`) avec l'URL
// fournie par le service. Tant qu'elle est absente, aucun envoi n'est tenté.
export const contactEndpoint = import.meta.env.VITE_CONTACT_ENDPOINT || null

export const isContactConfigured = Boolean(contactEndpoint)

const TIMEOUT_MS = 15000

// Résout uniquement si le service a réellement accepté le message ; lève une erreur sinon.
export async function sendContactMessage(payload) {
  if (!contactEndpoint) throw new Error('not-configured')

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
  try {
    const response = await fetch(contactEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    })
    if (!response.ok) throw new Error(`http-${response.status}`)
  } finally {
    clearTimeout(timer)
  }
}
