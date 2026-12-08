import { readerHeader } from '../../lib/readers'

/**
 * The header above an S3 reader's text (README "M4a additions > s3/readers"): an email shows its
 * From / To / Subject lines the way a mail app does; a notice shows its English title like a sign.
 * Other readers (and readers without a usable header) render nothing.
 * Props: reader
 */
export default function ReaderHeader({ reader }) {
  const h = readerHeader(reader)
  if (!h) return null
  if (h.kind === 'notice') {
    return (
      <div className="reader-notice">
        <p className="reader-notice__label">通知 · Notice</p>
        <p className="reader-notice__title" lang="en">
          {h.titleEn}
        </p>
      </div>
    )
  }
  const rows = [
    { key: 'from', en: 'From', zh: '发件人', value: h.from },
    { key: 'to', en: 'To', zh: '收件人', value: h.to },
    { key: 'subject', en: 'Subject', zh: '主题', value: h.subject },
  ].filter((r) => r.value)
  return (
    <div className="reader-mail">
      <p className="reader-mail__label">邮件 · Email</p>
      <dl className="reader-mail__head">
        {rows.map((r) => (
          <div key={r.key} className={`reader-mail__row reader-mail__row--${r.key}`}>
            <dt>
              <span lang="en">{r.en}</span>
              <span className="reader-mail__zh">{r.zh}</span>
            </dt>
            <dd lang="en">{r.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
