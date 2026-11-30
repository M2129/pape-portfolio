import { useEffect, useState } from 'react'
import { ArrowUpRight, Menu, X } from 'lucide-react'
import { navigation } from '../data/navigation'
import { site } from '../data/site'
import { useActiveSection } from '../hooks/useActiveSection'
import '../styles/header.css'

const sectionIds = navigation.map((item) => item.id)
const navLinks = navigation.filter(
  (item) => item.id !== 'accueil' && item.id !== 'contact',
)

function Header() {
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
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({
      top: 0,
      behavior: prefersReduced ? 'auto' : 'smooth',
    })
  }

  return (
    <header
      className={`header ${scrolled ? 'header--compact' : ''} ${menuOpen ? 'header--menu-open' : ''}`}
    >
      <div className="header__bar">
        <div className="header__inner container">
          <a className="header__brand" href="#accueil" onClick={scrollToTop}>
            <span className="header__name">{site.name}</span>
            <span className="header__dot" aria-hidden="true" />
          </a>

          <button
            type="button"
            className="header__toggle"
            aria-expanded={menuOpen}
            aria-controls="primary-nav"
            aria-label={menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
          </button>

          <nav
            id="primary-nav"
            className={`header__nav ${menuOpen ? 'is-open' : ''}`}
            aria-label="Navigation principale"
          >
            <ul className="header__links">
              {navLinks.map((item, idx) => (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    className={`header__link ${active === item.id ? 'is-active' : ''}`}
                    aria-current={active === item.id ? 'true' : undefined}
                    onClick={() => setMenuOpen(false)}
                  >
                    <span className="header__link-index" aria-hidden="true">
                      0{idx + 1}
                    </span>
                    <span>{item.label}</span>
                  </a>
                </li>
              ))}
            </ul>

            <div className="header__utilities">
              <a
                href="#contact"
                className={`header__cta ${active === 'contact' ? 'is-active' : ''}`}
                onClick={() => setMenuOpen(false)}
              >
                <span className="header__status-dot" aria-hidden="true" />
                <span>Contact</span>
                <ArrowUpRight size={14} aria-hidden="true" />
              </a>
            </div>
          </nav>
        </div>
      </div>
    </header>
  )
}

export default Header
