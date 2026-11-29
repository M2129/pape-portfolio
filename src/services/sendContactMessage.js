import { supabase } from '../lib/supabase'

// Enregistre un message dans Supabase.
export async function sendContactMessage(payload) {
  // Le champ piège contient quelque chose : on ignore cette soumission.
  if (payload._gotcha) return

  const { error } = await supabase
    .from('contact_messages')
    .insert({
      name: payload.name,
      email: payload.email,
      subject: payload.subject,
      message: payload.message,
    })

  if (error) {
    throw error
  }
}
