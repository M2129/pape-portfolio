import { useRef } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import Footer from './components/Footer'
import ChapterBridge from './components/ChapterBridge'
import PortfolioCursor from './components/PortfolioCursor'
import Header from './components/Header'
import Marquee from './components/Marquee'
import ProtectedAdminRoute from './components/ProtectedAdminRoute'
import SectionRail from './components/SectionRail'
import { aboutParagraphs } from './data/about'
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
import Method from './sections/Method'
import Projects from './sections/Projects'
import Skills from './sections/Skills'
import './App.css'
import './styles/scenes.css'
import './styles/hero-journey.css'
import './styles/skill-wheel.css'
import { usePortfolioMotion } from './hooks/usePortfolioMotion'

function PublicPortfolio() {
  const portfolioRef = useRef(null)
  usePortfolioMotion(portfolioRef)
  return (
    <div className="portfolio" ref={portfolioRef}>
      <PortfolioCursor portfolioRef={portfolioRef} />
      <a className="skip-link" href="#contenu">Aller au contenu</a>
      <Header />
      <SectionRail />
      <main id="contenu">
        <Hero />
        <section id="intro" className="section intro" aria-label="Présentation">
          <div className="container">
            <p className="intro__text">{aboutParagraphs[0]}</p>
          </div>
        </section>
        <Marquee
          items={[
            'Full-stack Development',
            'Web & Mobile',
            'Clean Architecture',
            'UI / UX',
          ]}
          variant="paper"
          direction="left"
          speed="slow"
          label="Domaines de création"
        />
        <Projects />
        <ChapterBridge />
        <About />
        <Method />
        <Journey />
        <Marquee
          items={['React', 'TypeScript', 'Node.js', 'PostgreSQL', 'Laravel', 'Supabase']}
          variant="outline"
          direction="right"
          speed="slow"
          size="lg"
          label="Technologies clés"
        />
        <Skills />
        <Marquee
          items={[
            'Analyze',
            'Design',
            'Develop',
            'Deploy',
            'Dakar, Sénégal',
          ]}
          variant="ink"
          direction="left"
          speed="medium"
          label="Approche"
          showPause={false}
        />
        <Contact />
      </main>
      <Footer />
    </div>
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
