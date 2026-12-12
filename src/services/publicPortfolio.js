import { journeyGroups as staticJourneyGroups } from '../data/journey'
import { projects as staticProjects } from '../data/projects'
import { skillCategories as staticSkillCategories } from '../data/skills'
import { supabase } from '../lib/supabase'
import { getProfilePhotoPublicUrl } from './adminProfile'
import { getSkillIconSrc } from './adminSkills'

function isMissingTableError(error) {
  if (!error) return false
  if (
    error.code === '42P01' ||
    error.code === 'PGRST205' ||
    error.code === 'PGRST202'
  ) {
    return true
  }

  const message = String(error.message || '').toLowerCase()
  return (
    message.includes('could not find the table') ||
    message.includes('could not find the function') ||
    message.includes('does not exist')
  )
}

function mapPublicProject(row) {
  const storagePath = row.cover_media?.storage_path
  const fallbackCover =
    staticProjects.find((p) => p.id === (row.slug || row.id))?.image ?? null
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    technologies: Array.isArray(row.technologies) ? row.technologies : [],
    status: row.status ?? null,
    image: storagePath ? getProfilePhotoPublicUrl(storagePath) : fallbackCover,
    demoUrl: row.demo_url ?? null,
    repoUrl: row.repo_url ?? null,
  }
}

export async function fetchPublicProjects() {
  const { data, error } = await supabase
    .from('projects')
    .select(
      'id, slug, name, description, technologies, status, cover_media_id, demo_url, repo_url, sort_order, created_at, cover_media:media_assets(id, bucket_id, storage_path, alt_text)',
    )
    .eq('is_visible', true)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false })

  if (error) {
    if (isMissingTableError(error)) {
      return { items: staticProjects, isFallback: true }
    }
    throw error
  }

  return {
    items: (data ?? []).map(mapPublicProject),
    isFallback: false,
  }
}

export async function fetchPublicSkillCategories() {
  const [categoriesRes, skillsRes] = await Promise.all([
    supabase
      .from('skill_categories')
      .select('id, slug, title, sort_order')
      .eq('is_visible', true)
      .order('sort_order', { ascending: true })
      .order('title', { ascending: true }),
    supabase
      .from('skills')
      .select('id, category_id, name, icon_key, status, sort_order, created_at')
      .eq('is_visible', true)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: false }),
  ])

  if (categoriesRes.error || skillsRes.error) {
    const err = categoriesRes.error || skillsRes.error
    if (isMissingTableError(err)) {
      return { items: staticSkillCategories, isFallback: true }
    }
    throw err
  }

  const skillsByCategory = new Map()
  for (const skill of skillsRes.data ?? []) {
    const list = skillsByCategory.get(skill.category_id) ?? []
    list.push({
      id: skill.id,
      name: skill.name,
      icon: getSkillIconSrc(skill.icon_key),
      status: skill.status === 'learning' ? 'learning' : undefined,
    })
    skillsByCategory.set(skill.category_id, list)
  }

  const items = (categoriesRes.data ?? [])
    .map((category) => ({
      id: category.slug || category.id,
      title: category.title,
      items: skillsByCategory.get(category.id) ?? [],
    }))
    .filter((category) => category.items.length > 0)

  return { items, isFallback: false }
}

function mapTimelineDuration(row) {
  const parts = [row.period_label, row.duration_label].filter(Boolean)
  return parts.length > 0 ? parts.join(' · ') : null
}

export async function fetchPublicJourney() {
  const [educationsRes, experiencesRes] = await Promise.all([
    supabase
      .from('educations')
      .select(
        'id, title, institution, location, duration_label, period_label, description, sort_order, created_at',
      )
      .eq('is_visible', true)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: false }),
    supabase
      .from('experiences')
      .select(
        'id, role_title, organization, location, duration_label, period_label, description, sort_order, created_at',
      )
      .eq('is_visible', true)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: false }),
  ])

  if (educationsRes.error || experiencesRes.error) {
    const err = educationsRes.error || experiencesRes.error
    if (isMissingTableError(err)) {
      return { items: staticJourneyGroups, isFallback: true }
    }
    throw err
  }

  const educations = (educationsRes.data ?? []).map((row) => ({
    id: row.id,
    title: row.title,
    organization: row.institution,
    location: row.location ?? null,
    duration: mapTimelineDuration(row),
    description: row.description ?? null,
  }))

  const experiences = (experiencesRes.data ?? []).map((row) => ({
    id: row.id,
    title: row.role_title,
    organization: row.organization,
    location: row.location ?? null,
    duration: mapTimelineDuration(row),
    description: row.description ?? null,
  }))

  return {
    items: [
      {
        id: 'formation',
        title: 'Formation',
        icon: 'GraduationCap',
        items: educations,
      },
      {
        id: 'experience',
        title: 'Expérience',
        icon: 'Wrench',
        items: experiences,
      },
    ],
    isFallback: false,
  }
}

export async function fetchPublicCv() {
  const { data: settingsData, error: settingsError } = await supabase.rpc(
    'get_public_cv_settings',
  )

  if (settingsError) {
    if (isMissingTableError(settingsError)) {
      return { items: null, isFallback: true }
    }
    throw settingsError
  }

  const settings = Array.isArray(settingsData) ? settingsData[0] : settingsData
  if (!settings?.show_pdf_download || !settings?.pdf_media_id) {
    return { items: null, isFallback: false }
  }

  const { data: media, error: mediaError } = await supabase
    .from('media_assets')
    .select('id, bucket_id, storage_path, file_name, mime_type')
    .eq('id', settings.pdf_media_id)
    .maybeSingle()

  if (mediaError) {
    if (isMissingTableError(mediaError)) {
      return { items: null, isFallback: true }
    }
    throw mediaError
  }

  if (!media?.storage_path) {
    return { items: null, isFallback: false }
  }

  return {
    items: {
      id: media.id,
      fileName: media.file_name || 'CV.pdf',
      storagePath: media.storage_path,
    },
    isFallback: false,
  }
}

export async function createSignedCvDownloadUrl(storagePath, fileName) {
  if (!storagePath) {
    throw new Error('Chemin du CV introuvable.')
  }

  const { data, error } = await supabase.storage
    .from('portfolio-cv')
    .createSignedUrl(storagePath, 120, {
      download: fileName || 'CV.pdf',
    })

  if (error || !data?.signedUrl) {
    throw error || new Error("Impossible de générer le lien de téléchargement.")
  }

  return data.signedUrl
}

export async function fetchPublicProfilePhoto() {
  const { data: profile, error: profileError } = await supabase
    .from('site_profile')
    .select('avatar_media_id, full_name')
    .eq('id', 1)
    .maybeSingle()

  if (profileError) {
    if (isMissingTableError(profileError)) {
      return { items: null, isFallback: true }
    }
    throw profileError
  }

  if (!profile?.avatar_media_id) {
    return { items: null, isFallback: false }
  }

  const { data: media, error: mediaError } = await supabase
    .from('media_assets')
    .select('id, bucket_id, storage_path, alt_text, file_name')
    .eq('id', profile.avatar_media_id)
    .maybeSingle()

  if (mediaError) {
    if (isMissingTableError(mediaError)) {
      return { items: null, isFallback: true }
    }
    throw mediaError
  }

  if (!media?.storage_path) {
    return { items: null, isFallback: false }
  }

  const { data: publicData } = supabase.storage
    .from('portfolio-media')
    .getPublicUrl(media.storage_path)

  if (!publicData?.publicUrl) {
    return { items: null, isFallback: false }
  }

  return {
    items: {
      id: media.id,
      url: publicData.publicUrl,
      altText: media.alt_text || profile.full_name || 'Photo de profil',
    },
    isFallback: false,
  }
}
