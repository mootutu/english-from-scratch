import { useId } from 'react'
import AudioButton from '../AudioButton'
import SentenceAnswer from './SentenceAnswer'
import './exercises.css'

/**
 * Sentence combining (句子合并, content/README.md "Exercise type combine"): two or more short sentences,
 * shown numbered, and a Chinese instruction (用 who 把两句合成一句); the learner types one sentence.
 * Compared exactly like transform (SentenceAnswer → lib/compare.js transformMatch).
 * Props:
 *  - parts: the sentences to combine (≥ 2)
 *  - instructionZh: how to combine them, in Chinese
 *  - answers: accepted full sentences (the first is the model answer)
 *  - hintZh?: shown before the first check
 *  - explainZh?: shown after a check
 *  - onResult(correct, given): once, on the first check
 */
export default function Combine({ parts = [], instructionZh, answers = [], hintZh, explainZh, onResult }) {
  const instructionId = useId()
  const listId = useId()
  return (
    <div className="ex ex-combine">
      <p className="ex__prompt" id={instructionId}>
        {instructionZh || '把这几句合成一句。'}
      </p>
      <ol className="ex-combine__parts" id={listId} aria-label={`要合并的 ${parts.length} 个句子`}>
        {parts.map((p, i) => (
          <li key={i} className="ex-combine__part">
            <span className="ex-combine__num" aria-hidden="true">
              {i + 1}
            </span>
            <span className="ex-trans__from-text ex-combine__text" lang="en">
              {p}
            </span>
            <AudioButton text={p} ariaLabel={`播放第 ${i + 1} 句：${p}`} />
          </li>
        ))}
      </ol>
      <SentenceAnswer
        answers={answers}
        hintZh={hintZh}
        explainZh={explainZh}
        inputLabel="合并后的句子"
        describedBy={`${instructionId} ${listId}`}
        okZh="合对了"
        onResult={onResult}
      />
    </div>
  )
}
