import './exercises.css'

const STATUS_ZH = { ok: '对', wrong: '写错', missing: '漏了', extra: '多了' }

/** Word-by-word result of wordDiff(): ok words plain, wrong ones with the expected word, missing / extra marked. */
export default function DiffView({ diff }) {
  if (!diff) return null
  return (
    <p className="ex-diff" lang="en">
      {diff.tokens.map((t, i) => {
        if (t.status === 'ok') {
          return (
            <span key={i} className="ex-diff__tok is-ok">
              {t.word}
            </span>
          )
        }
        if (t.status === 'wrong') {
          return (
            <span key={i} className="ex-diff__tok is-wrong">
              <del>{t.word}</del>
              <span className="sr-only">（{STATUS_ZH.wrong}，应为）</span>
              <ins>{t.expected}</ins>
            </span>
          )
        }
        if (t.status === 'missing') {
          return (
            <ins key={i} className="ex-diff__tok is-missing">
              <span className="sr-only">（{STATUS_ZH.missing}）</span>
              {t.word}
            </ins>
          )
        }
        return (
          <del key={i} className="ex-diff__tok is-extra">
            <span className="sr-only">（{STATUS_ZH.extra}）</span>
            {t.word}
          </del>
        )
      })}
    </p>
  )
}
