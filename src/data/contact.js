// Canaux de contact construits à partir de `site.js`.
// Seules les valeurs renseignées sont retournées : rien de fictif n'est jamais affiché.
// `kind: 'social'` indique un réseau (réutilisé dans le footer).
export function getContactChannels(site) {
  const channels = []

  if (site.location) {
    channels.push({ id: 'location', label: 'Localisation', value: site.location, href: null, kind: 'info' })
  }
  if (site.email) {
    channels.push({ id: 'email', label: 'Email', value: site.email, href: `mailto:${site.email}`, kind: 'direct' })
  }
  if (site.phone) {
    channels.push({
      id: 'phone',
      label: 'Téléphone',
      value: site.phone,
      href: `tel:${site.phone.replace(/[^\d+]/g, '')}`,
      kind: 'direct',
    })
  }
  if (site.whatsapp) {
    channels.push({
      id: 'whatsapp',
      label: 'WhatsApp',
      value: 'Écrire sur WhatsApp',
      href: `https://wa.me/${site.whatsapp.replace(/\D/g, '')}`,
      kind: 'direct',
    })
  }
  if (site.linkedin) {
    channels.push({
      id: 'linkedin',
      label: 'LinkedIn',
      value: site.linkedin.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''),
      href: site.linkedin,
      kind: 'social',
    })
  }
  if (site.github) {
    channels.push({
      id: 'github',
      label: 'GitHub',
      value: site.github.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''),
      href: site.github,
      kind: 'social',
    })
  }

  return channels
}
