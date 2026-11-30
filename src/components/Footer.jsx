import { ArrowUp } from 'lucide-react'
import ChannelIcon from './ChannelIcon'
import { getContactChannels } from '../data/contact'
import { navigation } from '../data/navigation'
import { site } from '../data/site'
import '../styles/footer.css'

const socials = getContactChannels(site).filter((channel) => channel.kind === 'social')

function Footer({ onOpenStory, onReturnEntry }) {
  return (
    <footer className="footer section--dark">
      <div className="container">
        <div className="footer__top">
          <div className="footer__brand">
            <p className="footer__name">{site.name}</p>
            <p className="footer__role">{site.role} · {site.location}</p>
          </div>

          <nav className="footer__nav" aria-label="Navigation du pied de page">
            <ul>
              {navigation.map((item) => (
                <li key={item.id}>
                  <a href={`#${item.id}`}>{item.label}</a>
                </li>
              ))}
              {onOpenStory && (
                <li>
                  <button type="button" className="footer__mode-link" onClick={onOpenStory}>
                    The Story
                  </button>
                </li>
              )}
              {onReturnEntry && (
                <li>
                  <button type="button" className="footer__mode-link" onClick={onReturnEntry}>
                    Entrée
                  </button>
                </li>
              )}
            </ul>
          </nav>

          {socials.length > 0 && (
            <ul className="footer__socials" aria-label="Réseaux">
              {socials.map(({ id, label, href }) => (
                <li key={id}>
                  <a href={href} target="_blank" rel="noopener noreferrer" aria-label={`${label} (nouvel onglet)`}>
                    <ChannelIcon id={id} />
                    <span>{label}</span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="footer__bottom">
          <p>© {new Date().getFullYear()} {site.name}. Tous droits réservés.</p>
          <a className="footer__to-top" href="#accueil">
            Retour en haut
            <ArrowUp size={16} aria-hidden="true" />
          </a>
        </div>
      </div>
    </footer>
  )
}

export default Footer
