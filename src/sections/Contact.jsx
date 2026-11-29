import ChannelIcon from '../components/ChannelIcon'
import ContactForm from '../components/ContactForm'
import Reveal from '../components/Reveal'
import SectionHeading from '../components/SectionHeading'
import { getContactChannels } from '../data/contact'
import { site } from '../data/site'
import '../styles/contact.css'

const channels = getContactChannels(site)

function Contact() {
  return (
    <section id="contact" className="section section--light contact" aria-labelledby="contact-title">
      <div className="container contact__layout">
        <Reveal className="contact__info">
          <SectionHeading
            id="contact-title"
            eyebrow="Contact"
            title="Travaillons ensemble"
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
        </Reveal>

        <Reveal className="contact__form" delay={100}>
          <ContactForm />
        </Reveal>
      </div>
    </section>
  )
}

export default Contact
