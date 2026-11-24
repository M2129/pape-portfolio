import Header from './components/Header'
import About from './sections/About'
import Hero from './sections/Hero'
import Skills from './sections/Skills'
import './App.css'

function App() {
  return (
    <>
      <a className="skip-link" href="#contenu">Aller au contenu</a>
      <Header />
      <main id="contenu">
        <Hero />
        <About />
        <Skills />
      </main>
    </>
  )
}

export default App
