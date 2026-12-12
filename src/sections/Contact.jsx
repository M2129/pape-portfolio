import { useRef, useState } from 'react'
import { ArrowUpRight, Download } from 'lucide-react'
import Button from '../components/Button'
import ChannelIcon from '../components/ChannelIcon'
import ContactForm from '../components/ContactForm'
import InkPoolCanvas from '../components/InkPoolCanvas'
import Reveal from '../components/Reveal'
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
  const contactRef = useRef(null)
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
      ref={contactRef}
      className="section section--white pool contact"
      aria-labelledby="contact-title"
    >
      <InkPoolCanvas containerRef={contactRef} variant="contact" />

      <div className="container contact__container">
        <Reveal className="contact__header">
          <p className="eyebrow">06 · Contact</p>
          <h2 id="contact-title" className="contact__title">
            Contact<span className="editorial-serif contact__serif">.</span>
          </h2>
          <p className="contact__intro">
            Let&apos;s Build Something.
          </p>
        </Reveal>

        <div className="contact__layout">
          <Reveal className="contact__info" variant="reveal-left">
            <ul className="contact__channels">
              {channels.map(({ id, label, value, href }) => {
                const content = (
                  <>
                    <span className="channel__icon">
                      <ChannelIcon id={id} />
                    </span>
                    <span className="channel__text">
                      <span className="channel__label">{label}</span>
                      <span className="channel__value">{value}</span>
                    </span>
                    {href && (
                      <ArrowUpRight className="channel__arrow" size={16} aria-hidden="true" />
                    )}
                  </>
                )
                return (
                  <li key={id}>
                    {href ? (
                      <a
                        className="channel channel--link"
                        href={href}
                        {...(href.startsWith('http') && {
                          target: '_blank',
                          rel: 'noopener noreferrer',
                        })}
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

          <Reveal className="contact__form" variant="reveal-right" delay={90}>
            <ContactForm />
          </Reveal>
        </div>
      </div>
    </section>
  )
}

export default Contact
