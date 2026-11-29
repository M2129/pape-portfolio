import { supabase } from '../lib/supabase'

// Détecte le nom de la colonne indiquant l'état de lecture (`is_read` par défaut,
// ou `read` si la table a été nommée ainsi).
function getReadFieldName(record) {
  if (record && typeof record === 'object') {
    if ('is_read' in record) return 'is_read'
    if ('read' in record) return 'read'
  }
  return 'is_read'
}

export function isMessageRead(message) {
  if (!message) return false
  if ('is_read' in message) return Boolean(message.is_read)
  if ('read' in message) return Boolean(message.read)
  return false
}

// Récupère tous les messages du formulaire de contact, du plus récent au plus ancien.
export async function fetchContactMessages() {
  const { data, error } = await supabase
    .from('contact_messages')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) {
    throw error
  }

  return data ?? []
}

// Met à jour l'état lu / non lu d'un message et retourne la ligne mise à jour.
export async function updateContactMessageReadStatus(message, nextReadState) {
  const field = getReadFieldName(message)

  const { data, error } = await supabase
    .from('contact_messages')
    .update({ [field]: Boolean(nextReadState) })
    .eq('id', message.id)
    .select()
    .single()

  if (error) {
    throw error
  }

  return data
}

// Supprime définitivement un message par son identifiant UUID et vérifie
// qu'une ligne a bien été supprimée côté Supabase.
export async function deleteContactMessage(id) {
  if (!id) {
    const missingIdError = new Error(
      "Identifiant du message manquant : impossible d'exécuter la suppression.",
    )
    missingIdError.code = 'MISSING_MESSAGE_ID'
    throw missingIdError
  }

  const { data, error } = await supabase
    .from('contact_messages')
    .delete()
    .eq('id', id)
    .select('id')

  if (error) {
    throw error
  }

  if (!Array.isArray(data) || data.length === 0) {
    const noRowError = new Error(
      "Aucune ligne n'a été supprimée. Vérifiez que la politique RLS DELETE est autorisée pour les administrateurs sur contact_messages.",
    )
    noRowError.code = 'DELETE_NO_ROWS'
    throw noRowError
  }

  return data[0]
}
