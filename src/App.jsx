import { Navigate, Route, Routes } from 'react-router-dom'
import Footer from './components/Footer'
import Header from './components/Header'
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
import Journey from './sections/Journey'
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
        <About />
        <Skills />
        <Projects />
        <Journey />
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
