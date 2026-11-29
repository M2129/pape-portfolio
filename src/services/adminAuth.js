import { supabase } from '../lib/supabase'

// Vérifie via la fonction SQL `public.is_admin()` si l'utilisateur actuellement
// connecté possède les droits administrateur.
export async function checkIsAdmin() {
  const { data, error } = await supabase.rpc('is_admin')

  if (error) {
    throw error
  }

  return Boolean(data)
}

// Vérifie qu'une session Supabase existe ET que le compte est administrateur.
// Si un utilisateur est connecté sans être administrateur, sa session est fermée.
export async function getVerifiedAdminSession() {
  const {
    data: { session },
    error,
  } = await supabase.auth.getSession()

  if (error || !session) {
    return { session: null, isAdmin: false }
  }

  const isAdmin = await checkIsAdmin()

  if (!isAdmin) {
    await supabase.auth.signOut()
    return { session: null, isAdmin: false }
  }

  return { session, isAdmin: true }
}

// Authentifie un administrateur avec son e-mail et son mot de passe,
// puis vérifie immédiatement son rôle via `supabase.rpc('is_admin')`.
export async function signInAdmin({ email, password }) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  })

  if (error) {
    throw error
  }

  let isAdmin
  try {
    isAdmin = await checkIsAdmin()
  } catch (rpcError) {
    await supabase.auth.signOut()
    throw rpcError
  }

  if (!isAdmin) {
    await supabase.auth.signOut()
    const forbiddenError = new Error(
      "Accès refusé : ce compte n'est pas autorisé à accéder à l'espace administrateur.",
    )
    forbiddenError.code = 'NOT_ADMIN'
    throw forbiddenError
  }

  return data.session
}

// Ferme la session Supabase actuelle.
export async function signOutAdmin() {
  const { error } = await supabase.auth.signOut()

  if (error) {
    throw error
  }
}
