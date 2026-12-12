import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, Menu, X } from 'lucide-react'
import { navigation } from '../data/navigation'
import { site } from '../data/site'
import { useActiveSection } from '../hooks/useActiveSection'
import ThemeToggle from './ThemeToggle'
import '../styles/header.css'

const sectionIds = navigation.map((item) => item.id)
const navLinks = navigation.filter(
  (item) => item.id !== 'accueil' && item.id !== 'contact',
)

function Header() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const menuButtonRef = useRef(null)
  const navRef = useRef(null)
  const restoreMenuFocusRef = useRef(false)
  const active = useActiveSection(sectionIds)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (!menuOpen) return undefined
    const focusableSelector = 'a[href], button:not([disabled])'
    const focusableElements = () => Array.from(
      navRef.current?.querySelectorAll(focusableSelector) ?? [],
    )

    const onKey = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        restoreMenuFocusRef.current = true
        setMenuOpen(false)
        return
      }

      if (event.key !== 'Tab') return
      const focusable = focusableElements()
      if (focusable.length === 0) return

      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    const focusFrame = window.requestAnimationFrame(() => focusableElements()[0]?.focus())

    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
      window.cancelAnimationFrame(focusFrame)
    }
  }, [menuOpen])

  useEffect(() => {
    if (!menuOpen && restoreMenuFocusRef.current) {
      restoreMenuFocusRef.current = false
      menuButtonRef.current?.focus()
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
      className={`header ${scrolled ? 'header--compact' : 'header--over-hero'} ${menuOpen ? 'header--menu-open' : ''}`}
    >
      <div className="header__bar">
        <div className="header__inner container">
          <a className="header__brand" href="#accueil" onClick={scrollToTop}>
            <span className="header__name">{site.name}</span>
            <span className="header__dot" aria-hidden="true" />
          </a>

          <button
            ref={menuButtonRef}
            type="button"
            className="header__toggle"
            aria-expanded={menuOpen}
            aria-controls="primary-nav"
            aria-label={menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
            onClick={() => {
              if (menuOpen) restoreMenuFocusRef.current = true
              setMenuOpen((open) => !open)
            }}
          >
            {menuOpen ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
          </button>

          <nav
            ref={navRef}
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
              <ThemeToggle />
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
