import '../styles/button.css'
import RollingText from './RollingText'

// Rend un lien si `href` est fourni, sinon un bouton.
function Button({ href, variant = 'primary', icon: Icon, children, animated = false, className = '', ...props }) {
  const classes = `btn btn--${variant} ${className}`.trim()
  const external = href?.startsWith('http')
  const content = (
    <>
      {animated && typeof children === 'string' ? <RollingText text={children} /> : <span>{children}</span>}
      {Icon && <Icon className="btn__icon" size={18} aria-hidden="true" />}
    </>
  )

  if (href) {
    return (
      <a
        className={classes}
        href={href}
        {...(external && { target: '_blank', rel: 'noopener noreferrer' })}
        {...props}
      >
        {content}
      </a>
    )
  }
  return (
    <button className={classes} type="button" {...props}>
      {content}
    </button>
  )
}

export default Button
