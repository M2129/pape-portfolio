import { useEffect, useState } from 'react'
import { Compass, Menu, Sparkles, X } from 'lucide-react'
import { navigation } from '../data/navigation'
import { site } from '../data/site'
import { useActiveSection } from '../hooks/useActiveSection'
import '../styles/header.css'

const sectionIds = navigation.map((item) => item.id)

function Header({
  onOpenStory,
  reducedMotion,
  onToggleReducedMotion,
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const active = useActiveSection(sectionIds)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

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

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1025px)')
    const onChange = (e) => e.matches && setMenuOpen(false)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  const scrollToTop = (event) => {
    event.preventDefault()
    setMenuOpen(false)
    window.scrollTo({
      top: 0,
      behavior: reducedMotion ? 'auto' : 'smooth',
    })
  }

  return (
    <header className={`header ${scrolled ? 'header--compact' : ''} ${menuOpen ? 'header--menu-open' : ''}`}>
      <div className="header__bar">
        <div className="header__inner container">
          <a className="header__brand" href="#accueil" onClick={scrollToTop}>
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
            {menuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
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
                    onClick={item.id === 'accueil' ? scrollToTop : () => setMenuOpen(false)}
                  >
                    {item.label}
                  </a>
                </li>
              ))}
              {onOpenStory && (
                <li className="header__action-item">
                  <button
                    type="button"
                    className="header__mode-btn"
                    onClick={() => {
                      setMenuOpen(false)
                      onOpenStory()
                    }}
                  >
                    <Compass size={14} aria-hidden="true" />
                    <span>The Story</span>
                  </button>
                </li>
              )}
              {onToggleReducedMotion && (
                <li>
                  <button
                    type="button"
                    className="header__mode-btn header__mode-btn--icon"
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
      </div>
    </header>
  )
}

export default Header
