// An email shown as an email: To / Subject above the body (the learner's email, the anchor emails,
// a portfolio entry).
import './email.css'

/**
 * @param {{ to?: string, subject?: string, body: string, label?: import('react').ReactNode,
 *   emptyBody?: string, className?: string, id?: string }} props
 *   label: a chip or heading shown above the header (你写的 · 62 词)
 */
export default function EmailView({ to, subject, body, label, emptyBody = '（还没有写）', className = '', id }) {
  const text = String(body || '').trim()
  return (
    <div className={`email-view ${className}`} id={id}>
      {label}
      <dl className="email-view__head">
        {to && (
          <div className="email-view__row">
            <dt>To</dt>
            <dd lang="en">{to}</dd>
          </div>
        )}
        <div className="email-view__row">
          <dt>Subject</dt>
          <dd lang="en">{subject?.trim() || <span className="email-view__none">（没有主题）</span>}</dd>
        </div>
      </dl>
      <p className="email-view__body" lang={text ? 'en' : undefined}>
        {text || emptyBody}
      </p>
    </div>
  )
}
