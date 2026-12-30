import { useId, useState } from 'react'
import { ArrowLeft, ArrowRight, Braces } from 'lucide-react'
import { normalizeTechName, projectAnchor } from '../utils/portfolioLinks'

const PAGE_SIZE = 16
const iconSlugs = new Map([
  ['tailwind css', 'tailwindcss'], ['express', 'express'], ['sequelize', 'sequelize'],
  ['swagger ui', 'swagger'], ['dart', 'dart'], ['flutter', 'flutter'],
  ['vercel', 'vercel'], ['supabase', 'supabase'],
])

function SkillIcon({ skill }) {
  const [failed, setFailed] = useState(false)
  const slug = iconSlugs.get(skill.name.trim().toLowerCase())
  const icon = skill.icon || (slug && `https://cdn.jsdelivr.net/gh/devicons/devicon@v2.17.0/icons/${slug}/${slug}-original.svg`)
  return icon && !failed
    ? <img className={skill.name.trim().toLowerCase() === 'github' ? 'skill-icon--github' : undefined} src={icon} alt="" onError={() => setFailed(true)} />
    : <Braces aria-hidden="true" />
}

function SkillOrbit({ categories, projects }) {
  const panelId = useId()
  const skills = categories.flatMap(category => (category.items ?? []).map(skill => ({ ...skill, category: category.title })))
  const [selectedIndex, setSelectedIndex] = useState(null)
  const [previewIndex, setPreviewIndex] = useState(null)
  const [page, setPage] = useState(0)
  const pages = Math.ceil(skills.length / PAGE_SIZE)
  const visibleSkills = skills.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE)
  const activeIndex = previewIndex ?? selectedIndex
  const current = activeIndex === null ? null : skills[activeIndex]
  const related = current ? projects.filter(project => (project.technologies ?? []).some(tech => normalizeTechName(tech) === normalizeTechName(current.name))) : []

  const changePage = (direction) => {
    setPage((page + direction + pages) % pages)
    setSelectedIndex(null)
    setPreviewIndex(null)
  }

  const selectSkill = (index) => {
    setSelectedIndex(index === selectedIndex ? null : index)
    if (window.matchMedia('(max-width: 900px)').matches) {
      document.getElementById(panelId)?.scrollIntoView({ block: 'center', behavior: 'instant' })
    }
  }

  if (!skills.length) return null

  return (
    <div className="skill-explorer">
      <div className={`skills-orbit ${current ? 'has-selection' : ''}`}>
        <div className="skills-orbit__wheel" aria-hidden="true">
          {Array.from({ length: 32 }, (_, index) => <span key={index} className={`skills-orbit__tick ${index % 2 === 0 ? 'is-major' : ''}`} style={{ '--tick-angle': `${index * 11.25}deg` }} />)}
        </div>
        <div className="skills-orbit__center" id={panelId} role="region" aria-label="Détails de la compétence" aria-live="polite" aria-atomic="true">
          {current ? <>
            <div className="skill-detail__icon" aria-hidden="true"><SkillIcon key={current.id ?? current.name} skill={current} /></div>
            <p className="eyebrow">{current.category}</p>
            <h3>{current.name}</h3>
            {current.status === 'learning' && <p className="skill-detail__status">En apprentissage</p>}
            <p className="skill-detail__label">{related.length ? 'Présent dans' : 'Aucun projet publié associé'}</p>
            <ul className="skill-detail__projects">
              {related.map(project => <li key={projectAnchor(project)}><a href={`#${projectAnchor(project)}`}>{project.name} <span aria-hidden="true">↗</span></a></li>)}
            </ul>
          </> : <p className="skills-orbit__summary"><strong>{skills.length} compétences.</strong><br />Des idées au produit.</p>}
        </div>
        <div className="skills-orbit__choices" role="group" aria-label="Explorer les compétences" onPointerLeave={() => setPreviewIndex(null)}>
          {visibleSkills.map((skill, index) => {
            const skillIndex = page * PAGE_SIZE + index
            return <button key={skill.id ?? skill.name} type="button" className="skills-orbit__item" style={{ '--skill-column': (index < 8 ? 1 : 4) + index % 2, '--skill-row': Math.floor((index % 8) / 2) + 1 }} data-active={skillIndex === activeIndex} aria-controls={panelId} aria-pressed={skillIndex === selectedIndex} onPointerEnter={event => { if (event.pointerType !== 'touch') setPreviewIndex(skillIndex) }} onFocus={() => setPreviewIndex(skillIndex)} onBlur={() => setPreviewIndex(null)} onClick={() => selectSkill(skillIndex)}>
              <span className="skills-orbit__logo" aria-hidden="true"><SkillIcon skill={skill} /></span>
              <span className="skills-orbit__name">{skill.name}</span>
            </button>
          })}
        </div>
      </div>
      {pages > 1 && <div className="skill-explorer__pagination" role="group" aria-label="Pages de compétences">
        <button type="button" onClick={() => changePage(-1)} aria-label="Compétences précédentes"><ArrowLeft size={18} aria-hidden="true" /></button>
        <p aria-live="polite">{page + 1} / {pages}<span> · {skills.length} compétences</span></p>
        <button type="button" onClick={() => changePage(1)} aria-label="Compétences suivantes"><ArrowRight size={18} aria-hidden="true" /></button>
      </div>}
    </div>
  )
}

export default SkillOrbit
