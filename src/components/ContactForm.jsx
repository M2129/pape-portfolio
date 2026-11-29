import { useRef, useState } from 'react'
import { CircleAlert, CircleCheck, LoaderCircle, Send } from 'lucide-react'
import Button from './Button'
import FormField from './FormField'
import { sendContactMessage } from '../services/sendContactMessage'
import { MESSAGE_MAX_LENGTH, validateContact, validateField } from '../utils/validateContact'
import '../styles/form.css'

const emptyValues = { name: '', email: '', subject: '', message: '' }

// status : idle | sending | success | error
function ContactForm() {
  const [values, setValues] = useState(emptyValues)
  const [errors, setErrors] = useState({})
  const [status, setStatus] = useState('idle')
  const submitted = useRef(false)
  const formRef = useRef(null)

  const handleChange = (event) => {
    const { name, value } = event.target
    setValues((current) => ({ ...current, [name]: value }))

    if (submitted.current) {
      setErrors((current) => ({
        ...current,
        [name]: validateField(name, value),
      }))
    }

    if (status !== 'sending') setStatus('idle')
  }

  const handleBlur = (event) => {
    if (!submitted.current) return

    const { name, value } = event.target

    setErrors((current) => ({
      ...current,
      [name]: validateField(name, value),
    }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    if (status === 'sending') return

    submitted.current = true

    const found = validateContact(values)
    setErrors(found)

    const firstInvalid = Object.keys(found)[0]

    if (firstInvalid) {
      formRef.current.elements[firstInvalid].focus()
      setStatus('idle')
      return
    }

    setStatus('sending')

    try {
      const data = new FormData(formRef.current)

      await sendContactMessage({
        name: values.name.trim(),
        email: values.email.trim(),
        subject: values.subject.trim(),
        message: values.message.trim(),
        _gotcha: data.get('_gotcha') || '',
      })

      setValues(emptyValues)
      setErrors({})
      submitted.current = false
      setStatus('success')
    } catch (error) {
      console.error('Erreur lors de l’envoi du message :', error)
      setStatus('error')
    }
  }

  const sending = status === 'sending'

  return (
    <form
      ref={formRef}
      className="contact-form"
      onSubmit={handleSubmit}
      noValidate
      aria-label="Formulaire de contact"
    >
      <p className="contact-form__note">
        Tous les champs sont obligatoires.
      </p>

      <div className="contact-form__row">
        <FormField
          id="contact-name"
          name="name"
          label="Nom"
          autoComplete="name"
          value={values.name}
          error={errors.name}
          onChange={handleChange}
          onBlur={handleBlur}
        />

        <FormField
          id="contact-email"
          name="email"
          type="email"
          label="Email"
          autoComplete="email"
          inputMode="email"
          value={values.email}
          error={errors.email}
          onChange={handleChange}
          onBlur={handleBlur}
        />
      </div>

      <FormField
        id="contact-subject"
        name="subject"
        label="Sujet"
        value={values.subject}
        error={errors.subject}
        onChange={handleChange}
        onBlur={handleBlur}
      />

      <FormField
        id="contact-message"
        name="message"
        as="textarea"
        rows={6}
        label="Message"
        maxLength={MESSAGE_MAX_LENGTH + 200}
        value={values.message}
        error={errors.message}
        onChange={handleChange}
        onBlur={handleBlur}
      />

      {/* Champ piège anti-spam */}
      <div className="contact-form__trap" aria-hidden="true">
        <label>
          Ne pas remplir
          <input
            type="text"
            name="_gotcha"
            tabIndex={-1}
            autoComplete="off"
          />
        </label>
      </div>

      <Button
        type="submit"
        icon={sending ? LoaderCircle : Send}
        disabled={sending}
        aria-busy={sending}
      >
        {sending ? 'Envoi en cours…' : 'Envoyer'}
      </Button>

      <div className="contact-form__feedback" aria-live="polite">
        {status === 'success' && (
          <p className="feedback feedback--success">
            <CircleCheck size={18} aria-hidden="true" />
            Merci, votre message a bien été envoyé.
          </p>
        )}
      </div>

      <div className="contact-form__feedback" role="alert">
        {status === 'error' && (
          <p className="feedback feedback--error">
            <CircleAlert size={18} aria-hidden="true" />
            Votre message n'a pas pu être envoyé. Veuillez réessayer dans un instant.
          </p>
        )}
      </div>
    </form>
  )
}

export default ContactForm
