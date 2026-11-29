import { MapPin, Mail, MessageCircle, Phone } from 'lucide-react'

// Les icônes de marque (GitHub, LinkedIn) ne sont plus fournies par lucide-react :
// elles sont dessinées ici en SVG et héritent de la couleur du texte.
function GithubIcon({ size }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
    </svg>
  )
}

function LinkedinIcon({ size }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path
        fillRule="evenodd"
        d="M4 3h16a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Zm2.4 6.5v8.1h2.5V9.5H6.4Zm1.25-3.6a1.45 1.45 0 1 0 0 2.9 1.45 1.45 0 0 0 0-2.9Zm3.2 3.6v8.1h2.5v-4.2c0-1.1.5-1.8 1.4-1.8.85 0 1.25.6 1.25 1.7v4.3h2.5v-4.8c0-2.2-1.2-3.5-3-3.5-1.1 0-1.8.5-2.15 1.1V9.5h-2.5Z"
      />
    </svg>
  )
}

const icons = {
  location: MapPin,
  email: Mail,
  phone: Phone,
  whatsapp: MessageCircle,
  github: GithubIcon,
  linkedin: LinkedinIcon,
}

function ChannelIcon({ id, size = 20 }) {
  const Icon = icons[id]
  return Icon ? <Icon size={size} aria-hidden="true" /> : null
}

export default ChannelIcon
