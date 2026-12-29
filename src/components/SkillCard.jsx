import { createElement, useState } from 'react'
import {
  ArrowUpRight,
  BookOpen,
  Bot,
  Braces,
  Cloud,
  CodeXml,
  Code,
  Layers,
  ListChecks,
  Network,
  Paintbrush,
  PanelsTopLeft,
  Server,
  ShieldCheck,
  Smartphone,
  Terminal,
  Triangle,
  Wind,
  Zap,
} from 'lucide-react'
import '../styles/skills.css'

const statusLabels = {
  learning: 'En apprentissage',
}

const fallbackIconProps = { className: 'skill-row__icon', 'aria-hidden': true }
const defaultIcon = createElement(Code, fallbackIconProps)

const fallbackIcons = new Map([
  ['tailwind css', Wind],
  ['express', Server],
  ['sequelize', Layers],
  ['api rest', Network],
  ['swagger ui', BookOpen],
  ['tcmpp', Cloud],
  ['wxml', CodeXml],
  ['wxss', Paintbrush],
  ['sas devtools', Terminal],
  ['dart', Braces],
  ['flutter', Smartphone],
  ['tests automatisés', ListChecks],
  ['validation serveur', ShieldCheck],
  ['vercel', Triangle],
  ['render', PanelsTopLeft],
  ['supabase', Zap],
  ['développement assisté par agents ia', Bot],
].map(([name, Icon]) => [name, createElement(Icon, fallbackIconProps)]))

const devicon = 'https://cdn.jsdelivr.net/gh/devicons/devicon@v2.17.0/icons'
const brandIcons = new Map(
  [
    ['tailwind css', 'tailwindcss'],
    ['express', 'express'],
    ['sequelize', 'sequelize'],
    ['swagger ui', 'swagger'],
    ['dart', 'dart'],
    ['flutter', 'flutter'],
    ['vercel', 'vercel'],
    ['supabase', 'supabase'],
  ].map(([name, slug]) => [name, `${devicon}/${slug}/${slug}-original.svg`]),
)
brandIcons.set('render', 'https://cdn.simpleicons.org/render/46E3B7')

function SkillCard({ index, name, icon, status, relatedProjects = [] }) {
  const normalizedName = name.trim().toLowerCase()
  const [failedIcon, setFailedIcon] = useState(null)
  const iconSrc = icon || brandIcons.get(normalizedName)
  const fallbackIcon = fallbackIcons.get(normalizedName) ?? defaultIcon

  return (
    <li className="skill-row">
      <div className="skill-row__main">
        <span className="skill-row__index" aria-hidden="true">
          {String(index).padStart(2, '0')}
        </span>
        {iconSrc && iconSrc !== failedIcon ? (
          <img
            className={normalizedName === 'github' ? 'skill-row__icon skill-row__icon--github' : 'skill-row__icon'}
            src={iconSrc}
            alt=""
            loading="lazy"
            onError={() => setFailedIcon(iconSrc)}
          />
        ) : fallbackIcon}
        <span className="skill-row__name">{name}</span>
      </div>

      <div className="skill-row__meta">
        {statusLabels[status] && (
          <span className="skill-row__badge">{statusLabels[status]}</span>
        )}
        {relatedProjects.length > 0 && (
          <a
            href="#projets"
            className="skill-row__projects"
            title={`Utilisé dans : ${relatedProjects.join(', ')}`}
          >
            <span>
              {relatedProjects.length}{' '}
              {relatedProjects.length > 1 ? 'projets' : 'projet'}
            </span>
            <ArrowUpRight size={13} aria-hidden="true" />
          </a>
        )}
      </div>
    </li>
  )
}

export default SkillCard
