import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { LoaderCircle } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { getVerifiedAdminSession } from '../services/adminAuth'
import '../styles/admin.css'

// Protège une route réservée à l'administrateur :
// 1. Vérifie qu'une session Supabase existe.
// 2. Vérifie via `supabase.rpc('is_admin')` que le compte est bien dans `admin_users`.
// 3. Redirige vers `/admin` si l'une des deux conditions échoue.
function ProtectedAdminRoute({ children }) {
  const [state, setState] = useState({
    checking: true,
    authorized: false,
  })

  useEffect(() => {
    let active = true

    async function verify() {
      try {
        const { session, isAdmin } = await getVerifiedAdminSession()
        if (!active) return
        setState({
          checking: false,
          authorized: Boolean(session && isAdmin),
        })
      } catch {
        if (!active) return
        setState({
          checking: false,
          authorized: false,
        })
      }
    }

    verify()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        if (active) {
          setState({ checking: false, authorized: false })
        }
      } else if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
        verify()
      }
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  if (state.checking) {
    return (
      <div className="admin-screen" role="status" aria-live="polite">
        <div className="admin-loader">
          <LoaderCircle className="admin-spin" size={24} aria-hidden="true" />
          <span>Vérification des droits d&apos;accès…</span>
        </div>
      </div>
    )
  }

  if (!state.authorized) {
    return <Navigate to="/admin" replace />
  }

  return children
}

export default ProtectedAdminRoute
