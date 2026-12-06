import AudioButton from '../AudioButton'

/** The lesson's pronunciation point (B 日): Chinese explanation + examples to listen to. */
export default function PronPoint({ pron }) {
  if (!pron) return <p className="muted">这一课没有发音点。</p>
  return (
    <div className="card lesson-pron">
      {pron.titleZh && <h3 className="lesson-pron__title">{pron.titleZh}</h3>}
      {(pron.pointsZh || []).length > 0 && (
        <ul className="lesson-pron__points">
          {pron.pointsZh.map((p, i) => (
            <li key={i}>{p}</li>
          ))}
        </ul>
      )}
      {(pron.examples || []).length > 0 && (
        <ul className="lesson-pron__examples">
          {pron.examples.map((ex, i) => (
            <li key={i} className="lesson-pron__example">
              <AudioButton audio={ex.audio} text={ex.say || ex.en} slow ariaLabel={`播放 ${ex.en}`} />
              <span className="lesson-pron__en" lang="en">
                {ex.en}
              </span>
              {ex.ipa && <span className="ipa">{ex.ipa}</span>}
            </li>
          ))}
        </ul>
      )}
      <p className="muted lesson-pron__tip">每句先听两遍，再跟着读出来。</p>
    </div>
  )
}
