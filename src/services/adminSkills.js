import cssIcon from '../assets/icons/css.svg'
import dockerIcon from '../assets/icons/docker.svg'
import figmaIcon from '../assets/icons/figma.svg'
import gitIcon from '../assets/icons/git.svg'
import githubIcon from '../assets/icons/github.svg'
import html5Icon from '../assets/icons/html5.svg'
import javascriptIcon from '../assets/icons/javascript.svg'
import laravelIcon from '../assets/icons/laravel.svg'
import mysqlIcon from '../assets/icons/mysql.svg'
import nodeIcon from '../assets/icons/nodedotjs.svg'
import phpIcon from '../assets/icons/php.svg'
import postgresqlIcon from '../assets/icons/postgresql.svg'
import reactIcon from '../assets/icons/react.svg'
import sqliteIcon from '../assets/icons/sqlite.svg'
import typescriptIcon from '../assets/icons/typescript.svg'
import vscodeIcon from '../assets/icons/vscode.svg'
import vueIcon from '../assets/icons/vuedotjs.svg'
import { supabase } from '../lib/supabase'

export const SKILL_STATUS_OPTIONS = [
  { value: 'active', label: 'Active' },
  { value: 'learning', label: 'En apprentissage' },
]

export const SKILL_ICON_OPTIONS = [
  { key: 'html5', label: 'HTML5', src: html5Icon },
  { key: 'css', label: 'CSS3', src: cssIcon },
  { key: 'javascript', label: 'JavaScript', src: javascriptIcon },
  { key: 'typescript', label: 'TypeScript', src: typescriptIcon },
  { key: 'react', label: 'React', src: reactIcon },
  { key: 'vuedotjs', label: 'Vue.js', src: vueIcon },
  { key: 'php', label: 'PHP', src: phpIcon },
  { key: 'laravel', label: 'Laravel', src: laravelIcon },
  { key: 'nodedotjs', label: 'Node.js', src: nodeIcon },
  { key: 'mysql', label: 'MySQL', src: mysqlIcon },
  { key: 'sqlite', label: 'SQLite', src: sqliteIcon },
  { key: 'postgresql', label: 'PostgreSQL', src: postgresqlIcon },
  { key: 'git', label: 'Git', src: gitIcon },
  { key: 'github', label: 'GitHub', src: githubIcon },
  { key: 'docker', label: 'Docker', src: dockerIcon },
  { key: 'vscode', label: 'VS Code', src: vscodeIcon },
  { key: 'figma', label: 'Figma', src: figmaIcon },
]

export function getSkillIconSrc(iconKey) {
  if (!iconKey) return null
  return SKILL_ICON_OPTIONS.find((item) => item.key === iconKey)?.src ?? null
}

export function isMissingSkillsTableError(error) {
  if (!error) return false
  if (error.code === '42P01' || error.code === 'PGRST205') return true

  const message = String(error.message || '').toLowerCase()
  return (
    message.includes('could not find the table') ||
    message.includes('does not exist')
  )
}

function buildSkillPayload(input) {
  const parsedSort = Number.parseInt(input.sort_order, 10)
  const iconKey = String(input.icon_key || '').trim()

  return {
    category_id: String(input.category_id || '').trim(),
    name: String(input.name || '').trim(),
    icon_key: iconKey || null,
    status: input.status === 'learning' ? 'learning' : 'active',
    sort_order: Number.isNaN(parsedSort) ? 0 : parsedSort,
    is_visible: Boolean(input.is_visible),
  }
}

function formatSupabaseSkillError(error, fallbackMessage) {
  if (!error) return new Error(fallbackMessage)

  if (isMissingSkillsTableError(error)) {
    const missingError = new Error(
      "Les tables CMS des compétences (`skills` / `skill_categories`) n'existent pas encore dans Supabase.",
    )
    missingError.code = 'TABLE_NOT_FOUND'
    return missingError
  }

  if (error.code === '23505') {
    const duplicateError = new Error(
      'Une compétence avec ce nom existe déjà dans cette catégorie.',
    )
    duplicateError.code = error.code
    return duplicateError
  }

  if (error.code === '23503') {
    const fkError = new Error('La catégorie sélectionnée est introuvable.')
    fkError.code = error.code
    return fkError
  }

  if (error.code === '23514') {
    const checkError = new Error(
      'Certains champs ne respectent pas les contraintes attendues.',
    )
    checkError.code = error.code
    return checkError
  }

  return error
}

// Récupère les catégories de compétences, triées par ordre d'affichage.
export async function fetchSkillCategories() {
  const { data, error } = await supabase
    .from('skill_categories')
    .select('id, slug, title, sort_order, is_visible')
    .order('sort_order', { ascending: true })
    .order('title', { ascending: true })

  if (error) {
    throw formatSupabaseSkillError(
      error,
      'Impossible de charger les catégories de compétences.',
    )
  }

  return data ?? []
}

// Récupère toutes les compétences (visibles et masquées) avec leur catégorie.
export async function fetchAdminSkills() {
  const { data, error } = await supabase
    .from('skills')
    .select('*, category:skill_categories(id, slug, title)')
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false })

  if (error) {
    throw formatSupabaseSkillError(
      error,
      'Impossible de charger les compétences.',
    )
  }

  return data ?? []
}

// Crée une nouvelle compétence et retourne la ligne insérée.
export async function createSkill(input) {
  const payload = buildSkillPayload(input)

  const { data, error } = await supabase
    .from('skills')
    .insert(payload)
    .select('*, category:skill_categories(id, slug, title)')
    .single()

  if (error) {
    throw formatSupabaseSkillError(error, 'Impossible de créer la compétence.')
  }

  return data
}

// Met à jour une compétence existante et retourne la ligne mise à jour.
export async function updateSkill(id, input) {
  if (!id) {
    throw new Error('Identifiant de la compétence manquant.')
  }

  const payload = buildSkillPayload(input)

  const { data, error } = await supabase
    .from('skills')
    .update(payload)
    .eq('id', id)
    .select('*, category:skill_categories(id, slug, title)')
    .single()

  if (error) {
    throw formatSupabaseSkillError(
      error,
      'Impossible de mettre à jour la compétence.',
    )
  }

  return data
}

// Affiche ou masque une compétence sur le portfolio public via `is_visible`.
export async function toggleSkillVisibility(id, nextVisible) {
  if (!id) {
    throw new Error('Identifiant de la compétence manquant.')
  }

  const { data, error } = await supabase
    .from('skills')
    .update({ is_visible: Boolean(nextVisible) })
    .eq('id', id)
    .select('*, category:skill_categories(id, slug, title)')
    .single()

  if (error) {
    throw formatSupabaseSkillError(
      error,
      'Impossible de modifier la visibilité de la compétence.',
    )
  }

  return data
}

// Supprime définitivement une compétence et vérifie qu'une ligne a bien été supprimée.
export async function deleteSkill(id) {
  if (!id) {
    const missingIdError = new Error(
      "Identifiant de la compétence manquant : impossible d'exécuter la suppression.",
    )
    missingIdError.code = 'MISSING_SKILL_ID'
    throw missingIdError
  }

  const { data, error } = await supabase
    .from('skills')
    .delete()
    .eq('id', id)
    .select('id')

  if (error) {
    throw formatSupabaseSkillError(
      error,
      'Impossible de supprimer cette compétence.',
    )
  }

  if (!Array.isArray(data) || data.length === 0) {
    const noRowError = new Error(
      "Aucune ligne n'a été supprimée. Vérifiez vos permissions administrateur sur skills.",
    )
    noRowError.code = 'DELETE_NO_ROWS'
    throw noRowError
  }

  return data[0]
}
