import { Navigate, Route, Routes, useSearchParams } from 'react-router-dom'
import EntryExperience from './components/EntryExperience'
import Footer from './components/Footer'
import Header from './components/Header'
import ProtectedAdminRoute from './components/ProtectedAdminRoute'
import StoryExperience from './components/StoryExperience'
import { useReducedMotionPreference } from './hooks/useReducedMotionPreference'
import AdminCv from './pages/AdminCv'
import AdminEducations from './pages/AdminEducations'
import AdminExperiences from './pages/AdminExperiences'
import AdminLogin from './pages/AdminLogin'
import AdminMessages from './pages/AdminMessages'
import AdminProfile from './pages/AdminProfile'
import AdminProjects from './pages/AdminProjects'
import AdminSkills from './pages/AdminSkills'
import About from './sections/About'
import Contact from './sections/Contact'
import Hero from './sections/Hero'
import Journey from './sections/Journey'
import Projects from './sections/Projects'
import Skills from './sections/Skills'
import './App.css'

function PublicPortfolio() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { reducedMotion, toggleReducedMotion } = useReducedMotionPreference()
  const mode = searchParams.get('v')

  const openSite = () => setSearchParams({ v: 'site' })
  const openStory = () => setSearchParams({ v: 'story' })
  const openEntry = () => setSearchParams({})
  const openSiteContact = () => {
    setSearchParams({ v: 'site' })
    requestAnimationFrame(() => {
      setTimeout(() => {
        document.getElementById('contact')?.scrollIntoView({
          behavior: reducedMotion ? 'auto' : 'smooth',
        })
      }, 60)
    })
  }

  if (mode === 'story') {
    return (
      <StoryExperience
        onSwitchToSite={openSite}
        onSwitchToContact={openSiteContact}
        onReturnEntry={openEntry}
        reducedMotion={reducedMotion}
        onToggleReducedMotion={toggleReducedMotion}
      />
    )
  }

  if (mode !== 'site') {
    return (
      <EntryExperience
        onSelectSite={openSite}
        onSelectStory={openStory}
        reducedMotion={reducedMotion}
        onToggleReducedMotion={toggleReducedMotion}
      />
    )
  }

  return (
    <>
      <a className="skip-link" href="#contenu">Aller au contenu</a>
      <Header
        onOpenStory={openStory}
        onReturnEntry={openEntry}
        reducedMotion={reducedMotion}
        onToggleReducedMotion={toggleReducedMotion}
      />
      <main id="contenu">
        <Hero reducedMotion={reducedMotion} />
        <About />
        <Skills />
        <Projects />
        <Journey />
        <Contact />
      </main>
      <Footer onOpenStory={openStory} onReturnEntry={openEntry} />
    </>
  )
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<PublicPortfolio />} />
      <Route path="/admin" element={<AdminLogin />} />
      <Route
        path="/admin/messages"
        element={
          <ProtectedAdminRoute>
            <AdminMessages />
          </ProtectedAdminRoute>
        }
      />
      <Route
        path="/admin/projects"
        element={
          <ProtectedAdminRoute>
            <AdminProjects />
          </ProtectedAdminRoute>
        }
      />
      <Route
        path="/admin/skills"
        element={
          <ProtectedAdminRoute>
            <AdminSkills />
          </ProtectedAdminRoute>
        }
      />
      <Route
        path="/admin/experience"
        element={
          <ProtectedAdminRoute>
            <AdminExperiences />
          </ProtectedAdminRoute>
        }
      />
      <Route
        path="/admin/education"
        element={
          <ProtectedAdminRoute>
            <AdminEducations />
          </ProtectedAdminRoute>
        }
      />
      <Route
        path="/admin/cv"
        element={
          <ProtectedAdminRoute>
            <AdminCv />
          </ProtectedAdminRoute>
        }
      />
      <Route
        path="/admin/profile"
        element={
          <ProtectedAdminRoute>
            <AdminProfile />
          </ProtectedAdminRoute>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
