/**
 * Page header in the mootutu.github.io style: eyebrow, serif title, Chinese subtitle,
 * lead paragraph, optional illustration on the right (stacks above on mobile).
 */
export default function PageHero({ eyebrow, title, titleZh, lead, art, children }) {
  return (
    <section className="page-hero container">
      <div className={`page-hero__grid ${art ? 'page-hero__grid--illo' : ''}`}>
        <div>
          {eyebrow && <div className="eyebrow">{eyebrow}</div>}
          <h1 className="page-hero__title">
            {title}
            {titleZh && <span className="page-hero__title-zh">{titleZh}</span>}
          </h1>
          {lead && <p className="page-hero__lead">{lead}</p>}
          {children}
        </div>
        {art && <div className="page-hero__art">{art}</div>}
      </div>
    </section>
  )
}
