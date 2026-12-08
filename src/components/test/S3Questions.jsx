// S3 unit-quiz question bodies (lib/gates.js types choose-phrase and appropriate; README "M4a additions >
// Unit quizzes"). Like the rest of the test runner they show no right/wrong while answering: a pick is
// only marked as picked. onAnswer(value, moveFocus).
import AudioButton from '../AudioButton'
import { S3_LINE_RATE } from './quizShared'
import { TestOptions } from './S1Questions'

/** 看中文选短语: the Chinese meaning; pick the English phrase among 3 of the unit. */
export function ChoosePhraseQuestion({ q, answer, onAnswer }) {
  const picked = answer && !answer.skipped ? answer.value : null
  return (
    <div className="test-phrase">
      <p className="test-q__prompt">{q.prompt}</p>
      <p className="test-type__zh">
        {q.zh}
        {q.pos && <span className="mono muted test-type__pos">{q.pos}</span>}
      </p>
      <TestOptions options={q.options} picked={picked} onPick={(id) => onAnswer(id, false)} label="三个英语短语" />
    </div>
  )
}

/**
 * 怎么说更得体: the situation (Chinese), the other person's line if there is one (shown, and it can be
 * played), then 3 replies. The notes on all three come on the result page.
 */
export function AppropriateQuestion({ q, answer, onAnswer }) {
  const picked = answer && !answer.skipped ? answer.value : null
  return (
    <div className="test-fit">
      <p className="test-fit__situation">
        <span className="test-fit__label">情景</span>
        {q.situationZh}
      </p>
      {q.line && (
        <div className="test-fit__line">
          <AudioButton
            audio={q.lineAudio}
            text={q.line}
            rate={S3_LINE_RATE}
            ariaLabel="播放对方说的话"
            hideBadge
          />
          <p className="test-fit__line-text">
            <span className="test-fit__label">对方说</span>
            <span lang="en">{q.line}</span>
          </p>
        </div>
      )}
      <p className="test-q__prompt">{q.prompt}</p>
      <TestOptions options={q.options} picked={picked} onPick={(id) => onAnswer(id, false)} label="三种说法" />
    </div>
  )
}
