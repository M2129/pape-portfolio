import { useEffect, useState } from 'react'

export function useReducedMotionPreference() {
  const [systemPrefersReduced, setSystemPrefersReduced] = useState(() =>
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const [userOverride, setUserOverride] = useState(null)

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = (event) => setSystemPrefersReduced(event.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  const reducedMotion =
    userOverride !== null ? userOverride : systemPrefersReduced

  const toggleReducedMotion = () => {
    setUserOverride((prev) => !(prev !== null ? prev : systemPrefersReduced))
  }

  return { reducedMotion, toggleReducedMotion }
}
