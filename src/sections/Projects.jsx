import Reveal from '../components/Reveal'
import SectionHeading from '../components/SectionHeading'
import ProjectCard from '../components/ProjectCard'
import { projects } from '../data/projects'
import '../styles/projects.css'

function Projects() {
  return (
    <section id="projets" className="section section--light projects" aria-labelledby="projects-title">
      <div className="container">
        <Reveal>
          <SectionHeading
            id="projects-title"
            eyebrow="Projets"
            title="Ce que j'ai construit"
            intro="Une sélection de projets réalisés pour mettre en pratique mes compétences. D'autres viendront s'y ajouter."
          />
        </Reveal>

        <ul className="projects__grid">
          {projects.map((project, index) => (
            <Reveal as="li" key={project.id} delay={(index % 2) * 100}>
              <ProjectCard project={project} index={index} />
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  )
}

export default Projects
