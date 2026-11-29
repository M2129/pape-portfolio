import { useCallback, useEffect, useState } from 'react'

export function usePublicSectionData(fetcher, initialItems) {
  const [items, setItems] = useState(initialItems)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadTick, setReloadTick] = useState(0)

  const retry = useCallback(() => {
    setLoading(true)
    setError('')
    setReloadTick((tick) => tick + 1)
  }, [])

  useEffect(() => {
    let active = true

    fetcher()
      .then((result) => {
        if (active) {
          setItems(result.items)
        }
      })
      .catch(() => {
        if (active) {
          setError('Impossible de charger ces informations pour le moment.')
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [fetcher, reloadTick])

  return { items, loading, error, retry }
}
