// Tap-to-insert phrase chips (a part's 句库 or a step's starters). ___ in a phrase is read as 空格.

/**
 * @param {{ phrases: string[], onPick: (phrase: string) => void, labelledBy?: string }} props
 */
export default function PhraseChips({ phrases, onPick, labelledBy }) {
  if (!phrases?.length) return null
  return (
    <div className="write-step__chips" role="group" aria-labelledby={labelledBy}>
      {phrases.map((s) => (
        <button
          key={s}
          type="button"
          className="write-chip"
          lang="en"
          onClick={() => onPick(s)}
          aria-label={`插入 ${s.replace(/_{2,}/g, '空格')}`}
        >
          {s}
        </button>
      ))}
    </div>
  )
}
