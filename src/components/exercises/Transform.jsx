import { useId } from 'react'
import AudioButton from '../AudioButton'
import SentenceAnswer from './SentenceAnswer'
import './exercises.css'

/**
 * Transform a sentence (改写): see `from` and a Chinese instruction, type the new full sentence.
 * The input, comparison and feedback are SentenceAnswer (shared with Combine).
 * Props:
 *  - from: the sentence to change
 *  - instructionZh: what to change, in Chinese
 *  - answers: accepted full sentences (the first is the model answer)
 *  - hintZh?: shown before the first check
 *  - explainZh?: shown after a check
 *  - onResult(correct, given): once, on the first check
 */
export default function Transform({ from, instructionZh, answers = [], hintZh, explainZh, onResult }) {
  const instructionId = useId()
  return (
    <div className="ex ex-trans">
      <p className="ex__prompt" id={instructionId}>
        {instructionZh || '按要求改写这句话。'}
      </p>
      <div className="ex-trans__from">
        <AudioButton text={from} ariaLabel={`播放 ${from}`} />
        <span className="ex-trans__from-text" lang="en">
          {from}
        </span>
      </div>
      <SentenceAnswer
        answers={answers}
        hintZh={hintZh}
        explainZh={explainZh}
        inputLabel="改写后的句子"
        describedBy={instructionId}
        okZh="改对了"
        onResult={onResult}
      />
    </div>
  )
}
