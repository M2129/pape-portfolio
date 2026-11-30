import { Navigate, Route, Routes } from 'react-router-dom'
import Footer from './components/Footer'
import Header from './components/Header'
import Marquee from './components/Marquee'
import ProtectedAdminRoute from './components/ProtectedAdminRoute'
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
import Method from './sections/Method'
import Projects from './sections/Projects'
import Skills from './sections/Skills'
import './App.css'

function PublicPortfolio() {
  return (
    <>
      <a className="skip-link" href="#contenu">Aller au contenu</a>
      <Header />
      <main id="contenu">
        <Hero />
        <Marquee
          items={[
            'Creative Development',
            'Web & Mobile',
            'Digital Experience',
            'Clean Architecture',
          ]}
          variant="salmon"
          direction="left"
          speed="slow"
          label="Domaines de création"
        />
        <About />
        <Projects />
        <Marquee
          items={['React', 'TypeScript', 'Node.js', 'UI / UX', 'Mobile', 'Supabase']}
          variant="outline"
          direction="right"
          speed="slow"
          size="lg"
          label="Technologies clés"
        />
        <Skills />
        <Method />
        <Marquee
          items={[
            'Design with Purpose',
            'Build with Passion',
            'Dakar, Sénégal',
          ]}
          variant="ink"
          direction="left"
          speed="medium"
          label="Philosophie"
        />
        <Contact />
      </main>
      <Footer />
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
