import { Moon, Sun } from 'lucide-react'
import { useEffect, useState } from 'react'
import '../styles/theme-toggle.css'

const STORAGE_KEY = 'pape-portfolio-theme'

function preferredTheme() {
  if (typeof window === 'undefined') return 'light'

  const storedTheme = window.localStorage.getItem(STORAGE_KEY)
  if (storedTheme === 'light' || storedTheme === 'dark') return storedTheme

  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function ThemeToggle() {
  const [theme, setTheme] = useState(preferredTheme)
  const isDark = theme === 'dark'

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    window.localStorage.setItem(STORAGE_KEY, theme)

    const themeColor = document.querySelector('meta[name="theme-color"]')
    themeColor?.setAttribute('content', isDark ? '#10191a' : '#f1f4f0')
  }, [isDark, theme])

  const nextTheme = isDark ? 'light' : 'dark'

  return (
    <button
      type="button"
      className="theme-toggle"
      aria-label={`Activer le thème ${nextTheme === 'dark' ? 'sombre' : 'clair'}`}
      aria-pressed={isDark}
      title={`Activer le thème ${nextTheme === 'dark' ? 'sombre' : 'clair'}`}
      onClick={() => setTheme(nextTheme)}
    >
      <span className="theme-toggle__icon theme-toggle__icon--sun" aria-hidden="true">
        <Sun size={15} strokeWidth={1.8} />
      </span>
      <span className="theme-toggle__icon theme-toggle__icon--moon" aria-hidden="true">
        <Moon size={14} strokeWidth={1.8} />
      </span>
      <span className="visually-hidden">Thème {isDark ? 'sombre activé' : 'clair activé'}</span>
    </button>
  )
}

export default ThemeToggle
