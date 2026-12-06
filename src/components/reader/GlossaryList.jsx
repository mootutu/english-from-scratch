import GlossaryEntry from './GlossaryEntry'

/**
 * The reader's new words in one list. They are for recognition only: not added to SRS.
 * onPlay: called before a word plays (the reader passes its play-all stop).
 */
export default function GlossaryList({ glossary = [], onPlay, headingId = 'reader-glossary-title' }) {
  if (!glossary.length) return null
  return (
    <section className="reader-glossary" aria-labelledby={headingId}>
      <h2 className="reader-section__title" id={headingId}>
        这篇的新词
      </h2>
      <p className="muted reader-section__lead">认得就行，不用背，也不会加入每天的复习。</p>
      <ul className="reader-glossary__list">
        {glossary.map((g) => (
          <GlossaryEntry key={g.en} entry={g} as="li" onPlay={onPlay} />
        ))}
      </ul>
    </section>
  )
}
