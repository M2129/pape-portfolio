import { CircleAlert, LoaderCircle } from 'lucide-react'
import Reveal from '../components/Reveal'
import SectionHeading from '../components/SectionHeading'
import SkillCard from '../components/SkillCard'
import { usePublicSectionData } from '../hooks/usePublicSectionData'
import { fetchPublicSkillCategories } from '../services/publicPortfolio'
import '../styles/skills.css'

function Skills() {
  const { items: skillCategories, loading, error, retry } = usePublicSectionData(
    fetchPublicSkillCategories,
    [],
  )

  return (
    <section id="competences" className="section section--dark skills" aria-labelledby="skills-title">
      <div className="container">
        <Reveal>
          <SectionHeading
            id="skills-title"
            eyebrow="Compétences"
            title="Les technologies avec lesquelles je travaille"
            intro="Les outils que j'utilise pour concevoir mes projets, du frontend à la base de données."
          />
        </Reveal>

        {loading ? (
          <div className="section-status" role="status" aria-live="polite">
            <LoaderCircle className="section-status__spin" size={18} aria-hidden="true" />
            <span>Chargement des compétences…</span>
          </div>
        ) : error ? (
          <div className="section-status section-status--error" role="alert">
            <CircleAlert size={18} aria-hidden="true" />
            <span>{error}</span>
            <button type="button" className="section-status__retry" onClick={retry}>
              Réessayer
            </button>
          </div>
        ) : skillCategories.length === 0 ? (
          <div className="section-status">
            <span>Aucune compétence publiée pour le moment.</span>
          </div>
        ) : (
          <div className="skills__grid">
            {skillCategories.map((category, index) => (
              <Reveal
                as="section"
                key={category.id}
                className="skill-category"
                delay={index * 80}
                aria-labelledby={`skills-${category.id}`}
              >
                <h3 id={`skills-${category.id}`} className="skill-category__title">{category.title}</h3>
                <ul className="skill-category__list">
                  {category.items.map((item) => (
                    <SkillCard key={item.id ?? item.name} {...item} />
                  ))}
                </ul>
              </Reveal>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

export default Skills
