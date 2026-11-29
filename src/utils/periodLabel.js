export function composePeriodLabel(
  startDate,
  endDate,
  isCurrent,
  currentLabel = 'Présent',
) {
  const start = String(startDate || '').trim()
  const end = String(endDate || '').trim()

  if (!start && !end) {
    return isCurrent ? currentLabel : null
  }

  if (isCurrent) {
    return start ? `${start} – ${currentLabel}` : currentLabel
  }

  if (start && end) {
    return `${start} – ${end}`
  }

  return start || end || null
}

export function parsePeriodLabel(periodLabel, isCurrent = false) {
  const raw = String(periodLabel || '').trim()
  if (!raw || /^(poste actuel|en cours|présent|present)$/i.test(raw)) {
    return {
      start_date: '',
      end_date: '',
      inferred_current: Boolean(raw) && /^(poste actuel|en cours|présent|present)$/i.test(raw),
    }
  }

  const parts = raw.split(/\s+[–—-]\s+/)
  if (parts.length >= 2) {
    const start = parts[0].trim()
    const endRaw = parts.slice(1).join(' – ').trim()
    const isPresentLabel = /^(présent|present|actuel|en cours)$/i.test(endRaw)
    return {
      start_date: start,
      end_date: isCurrent || isPresentLabel ? '' : endRaw,
      inferred_current: isPresentLabel,
    }
  }

  return { start_date: raw, end_date: '', inferred_current: false }
}
