import { useEffect, useState } from 'react'
import { Compass, Menu, Sparkles, X } from 'lucide-react'
import { navigation } from '../data/navigation'
import { site } from '../data/site'
import { useActiveSection } from '../hooks/useActiveSection'
import '../styles/header.css'

const sectionIds = navigation.map((item) => item.id)

function Header({
  onOpenStory,
  onReturnEntry,
  reducedMotion,
  onToggleReducedMotion,
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const active = useActiveSection(sectionIds)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Échap ferme le menu ; le défilement de la page est bloqué quand il est ouvert.
  useEffect(() => {
    if (!menuOpen) return undefined
    const onKey = (e) => e.key === 'Escape' && setMenuOpen(false)
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [menuOpen])

  // Repasse en affichage bureau : on referme le menu mobile.
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1025px)')
    const onChange = (e) => e.matches && setMenuOpen(false)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  return (
    <header className={`header ${scrolled || menuOpen ? 'header--solid' : ''}`}>
      <div className="header__inner container">
        <a className="header__brand" href="#accueil" onClick={() => setMenuOpen(false)}>
          <span className="header__mark" aria-hidden="true">PM</span>
          <span className="header__name">{site.name}</span>
        </a>

        <button
          type="button"
          className="header__toggle"
          aria-expanded={menuOpen}
          aria-controls="primary-nav"
          aria-label={menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
        </button>

        <nav
          id="primary-nav"
          className={`header__nav ${menuOpen ? 'is-open' : ''}`}
          aria-label="Navigation principale"
        >
          <ul>
            {navigation.map((item) => (
              <li key={item.id}>
                <a
                  href={`#${item.id}`}
                  className={active === item.id ? 'is-active' : ''}
                  aria-current={active === item.id ? 'true' : undefined}
                  onClick={() => setMenuOpen(false)}
                >
                  {item.label}
                </a>
              </li>
            ))}
            {onOpenStory && (
              <li>
                <button
                  type="button"
                  className="header__mode-btn"
                  onClick={() => {
                    setMenuOpen(false)
                    onOpenStory()
                  }}
                >
                  <Compass size={15} aria-hidden="true" />
                  <span>The Story</span>
                </button>
              </li>
            )}
            {onReturnEntry && (
              <li>
                <button
                  type="button"
                  className="header__mode-btn header__mode-btn--ghost"
                  onClick={() => {
                    setMenuOpen(false)
                    onReturnEntry()
                  }}
                >
                  <span>Entrée</span>
                </button>
              </li>
            )}
            {onToggleReducedMotion && (
              <li>
                <button
                  type="button"
                  className="header__mode-btn header__mode-btn--ghost"
                  onClick={onToggleReducedMotion}
                  aria-pressed={reducedMotion}
                  aria-label={reducedMotion ? 'Activer les animations' : 'Réduire les animations'}
                  title={reducedMotion ? 'Animations réduites' : 'Animations actives'}
                >
                  <Sparkles size={14} aria-hidden="true" />
                </button>
              </li>
            )}
          </ul>
        </nav>
      </div>
    </header>
  )
}

export default Header
