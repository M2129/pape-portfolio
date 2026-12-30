export function projectAnchor(project) {
  return `projet-${String(project.id ?? project.name).replace(/[^a-zA-Z0-9_-]/g, '-')}`
}

export function normalizeTechName(value) {
  return String(value || '').toLowerCase().replace(/[^a-z0-9]+/g, '')
}
