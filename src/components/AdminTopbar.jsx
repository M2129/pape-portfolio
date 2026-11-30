import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, Briefcase, FileText, FolderKanban, GraduationCap, Layers, LoaderCircle, LogOut, Mail, User } from 'lucide-react'
import ThemeToggle from './ThemeToggle'
import { site } from '../data/site'
import { signOutAdmin } from '../services/adminAuth'

function AdminTopbar({ activeSection, onSignOutError }) {
  const navigate = useNavigate()
  const [signingOut, setSigningOut] = useState(false)

  const handleSignOut = async () => {
    if (signingOut) return
    setSigningOut(true)
    try {
      await signOutAdmin()
      navigate('/admin', { replace: true })
    } catch {
      onSignOutError?.('Impossible de fermer la session. Veuillez réessayer.')
      setSigningOut(false)
    }
  }

  return (
    <header className="admin-topbar">
      <div className="container admin-topbar__inner">
        <div className="admin-topbar__brand">
          <span className="header__mark" aria-hidden="true">PM</span>
          <div>
            <p className="admin-topbar__title">Administration</p>
            <p className="admin-topbar__subtitle">{site.name}</p>
          </div>
        </div>

        <nav className="admin-topbar__nav" aria-label="Navigation administration">
          <Link
            to="/admin/messages"
            className={`admin-nav-link ${activeSection === 'messages' ? 'is-active' : ''}`}
            aria-current={activeSection === 'messages' ? 'page' : undefined}
          >
            <Mail size={16} aria-hidden="true" />
            <span>Messages</span>
          </Link>

          <Link
            to="/admin/projects"
            className={`admin-nav-link ${activeSection === 'projects' ? 'is-active' : ''}`}
            aria-current={activeSection === 'projects' ? 'page' : undefined}
          >
            <FolderKanban size={16} aria-hidden="true" />
            <span>Projets</span>
          </Link>

          <Link
            to="/admin/skills"
            className={`admin-nav-link ${activeSection === 'skills' ? 'is-active' : ''}`}
            aria-current={activeSection === 'skills' ? 'page' : undefined}
          >
            <Layers size={16} aria-hidden="true" />
            <span>Compétences</span>
          </Link>

          <Link
            to="/admin/experience"
            className={`admin-nav-link ${activeSection === 'experience' ? 'is-active' : ''}`}
            aria-current={activeSection === 'experience' ? 'page' : undefined}
          >
            <Briefcase size={16} aria-hidden="true" />
            <span>Expériences</span>
          </Link>

          <Link
            to="/admin/education"
            className={`admin-nav-link ${activeSection === 'education' ? 'is-active' : ''}`}
            aria-current={activeSection === 'education' ? 'page' : undefined}
          >
            <GraduationCap size={16} aria-hidden="true" />
            <span>Formations</span>
          </Link>

          <Link
            to="/admin/cv"
            className={`admin-nav-link ${activeSection === 'cv' ? 'is-active' : ''}`}
            aria-current={activeSection === 'cv' ? 'page' : undefined}
          >
            <FileText size={16} aria-hidden="true" />
            <span>CV</span>
          </Link>

          <Link
            to="/admin/profile"
            className={`admin-nav-link ${activeSection === 'profile' ? 'is-active' : ''}`}
            aria-current={activeSection === 'profile' ? 'page' : undefined}
          >
            <User size={16} aria-hidden="true" />
            <span>Profil</span>
          </Link>
        </nav>

        <div className="admin-topbar__actions">
          <ThemeToggle className="admin-action-btn admin-action-btn--icon" />

          <Link to="/" className="admin-action-btn">
            <ArrowLeft size={16} aria-hidden="true" />
            <span>Portfolio public</span>
          </Link>

          <button
            type="button"
            className="admin-action-btn"
            onClick={handleSignOut}
            disabled={signingOut}
            aria-busy={signingOut}
          >
            {signingOut ? (
              <LoaderCircle className="admin-spin" size={16} aria-hidden="true" />
            ) : (
              <LogOut size={16} aria-hidden="true" />
            )}
            <span>Se déconnecter</span>
          </button>
        </div>
      </div>
    </header>
  )
}

export default AdminTopbar
