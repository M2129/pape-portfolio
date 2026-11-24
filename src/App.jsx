import Header from './components/Header'
import Hero from './sections/Hero'
import './App.css'

function App() {
  return (
    <>
      <a className="skip-link" href="#contenu">Aller au contenu</a>
      <Header />
      <main id="contenu">
        <Hero />
      </main>
    </>
  )
}

export default App
