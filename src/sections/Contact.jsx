import { useState } from 'react'
import { Download } from 'lucide-react'
import Button from '../components/Button'
import ChannelIcon from '../components/ChannelIcon'
import ContactForm from '../components/ContactForm'
import Reveal from '../components/Reveal'
import SectionHeading from '../components/SectionHeading'
import { getContactChannels } from '../data/contact'
import { site } from '../data/site'
import { usePublicSectionData } from '../hooks/usePublicSectionData'
import {
  createSignedCvDownloadUrl,
  fetchPublicCv,
} from '../services/publicPortfolio'
import '../styles/contact.css'

const channels = getContactChannels(site)

function Contact() {
  const { items: cv } = usePublicSectionData(fetchPublicCv, null)
  const [downloadingCv, setDownloadingCv] = useState(false)
  const [cvError, setCvError] = useState('')

  const handleDownloadCv = async () => {
    if (!cv?.storagePath || downloadingCv) return
    setDownloadingCv(true)
    setCvError('')
    try {
      const signedUrl = await createSignedCvDownloadUrl(
        cv.storagePath,
        cv.fileName,
      )
      window.open(signedUrl, '_blank', 'noopener,noreferrer')
    } catch {
      setCvError('Impossible de télécharger le CV pour le moment.')
    } finally {
      setDownloadingCv(false)
    }
  }

  return (
    <section
      id="contact"
      className="section section--white section-stack contact"
      style={{ '--stack-z': 6 }}
      aria-labelledby="contact-title"
    >
      <div className="container contact__layout">
        <Reveal className="contact__info" variant="reveal-left">
          <SectionHeading
            id="contact-title"
            eyebrow="06 · Contact"
            title={
              <>
                Travaillons <span className="contact__title-accent">ensemble.</span>
              </>
            }
            intro="Un projet, une opportunité de collaboration ou simplement une question ? N'hésitez pas à m'écrire."
          />
          <p className="contact__name">{site.name}</p>
          <ul className="contact__channels">
            {channels.map(({ id, label, value, href }) => {
              const content = (
                <>
                  <span className="channel__icon"><ChannelIcon id={id} /></span>
                  <span className="channel__text">
                    <span className="channel__label">{label}</span>
                    <span className="channel__value">{value}</span>
                  </span>
                </>
              )
              return (
                <li key={id}>
                  {href ? (
                    <a
                      className="channel channel--link"
                      href={href}
                      {...(href.startsWith('http') && { target: '_blank', rel: 'noopener noreferrer' })}
                    >
                      {content}
                    </a>
                  ) : (
                    <div className="channel">{content}</div>
                  )}
                </li>
              )
            })}
          </ul>

          {cv && (
            <div className="contact__cv">
              <Button
                variant="outline"
                icon={Download}
                onClick={handleDownloadCv}
                disabled={downloadingCv}
                aria-busy={downloadingCv}
              >
                {downloadingCv ? 'Préparation du CV…' : 'Télécharger mon CV'}
              </Button>
              {cvError && (
                <p className="contact__cv-error" role="alert">
                  {cvError}
                </p>
              )}
            </div>
          )}
        </Reveal>

        <Reveal className="contact__form" variant="reveal-right" delay={110}>
          <ContactForm />
        </Reveal>
      </div>
    </section>
  )
}

export default Contact
