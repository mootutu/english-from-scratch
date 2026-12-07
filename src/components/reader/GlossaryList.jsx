import GlossaryEntry from './GlossaryEntry'

/**
 * The reader's new words in one list. Recognition first: a word joins SRS only when the learner taps 加入复习.
 * onPlay: called before a word plays (the reader passes its play-all stop).
 */
export default function GlossaryList({ glossary = [], onPlay, headingId = 'reader-glossary-title' }) {
  if (!glossary.length) return null
  return (
    <section className="reader-glossary" aria-labelledby={headingId}>
      <h2 className="reader-section__title" id={headingId}>
        这篇的新词
      </h2>
      <p className="muted reader-section__lead">认得就行，不用硬背。想记住的词，点「加入复习」，它就会出现在每天的复习里。</p>
      <ul className="reader-glossary__list">
        {glossary.map((g) => (
          <GlossaryEntry key={g.en} entry={g} as="li" onPlay={onPlay} />
        ))}
      </ul>
    </section>
  )
}
