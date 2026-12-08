import { useMemo, useState } from 'react'
import { itemById } from '../../content'
import { meaningZh, seededShuffle } from '../../lib/compare'
import Appropriate from './Appropriate'
import { isValidAppropriate } from '../../lib/appropriate'
import Choice from './Choice'
import Cloze from './Cloze'
import Combine from './Combine'
import Dictation from './Dictation'
import ListenPick from './ListenPick'
import Matching from './Matching'
import SentenceBuilder from './SentenceBuilder'
import Transform from './Transform'
import './exercises.css'

/**
 * listenPick: hear an S1 word / chunk, pick its Chinese meaning (options shuffled per exercise).
 * A word's notes with English in them (洗（三单 washes）) are left out of its label: they would name the word.
 */
function LessonListenPick({ exercise, onResult, onSkip }) {
  const [answered, setAnswered] = useState(false)
  const target = itemById(exercise.itemId || '').item
  const options = useMemo(
    () =>
      seededShuffle(exercise.optionIds || [], exercise.id)
        .map((id) => ({ id, item: itemById(id).item }))
        .filter((o) => o.item)
        .map(({ id, item }) => ({
          id,
          label: id.startsWith('lx_') ? meaningZh(item.zh) : item.zh,
          sub: item.en,
          audio: item.audio,
          say: item.say || item.en,
        })),
    [exercise.optionIds, exercise.id],
  )
  if (!target || options.length < 2) return <Unsupported onSkip={onSkip} />
  return (
    <>
      <ListenPick
        target={{ en: target.en, say: target.say || undefined, audio: target.audio }}
        options={options}
        correctId={exercise.itemId}
        prompt="听一听，选出它的中文意思。"
        onResult={(correct) => {
          setAnswered(true)
          onResult(correct)
        }}
      />
      {answered && exercise.explainZh && <ExplainAfter text={exercise.explainZh} />}
    </>
  )
}

function ExplainAfter({ text }) {
  return <p className="ex__hint ex-render__explain">{text}</p>
}

/** For exercise types whose component has no explainZh slot (matching, dictation): show it after the result. */
function WithExplain({ text, onResult, render }) {
  const [answered, setAnswered] = useState(false)
  return (
    <>
      {render((...args) => {
        setAnswered(true)
        onResult(...args)
      })}
      {answered && text && <ExplainAfter text={text} />}
    </>
  )
}

function Unsupported({ onSkip }) {
  return (
    <div className="notice notice--warn">
      <p>这道题的内容不完整，暂时没法做。</p>
      {onSkip && (
        <button type="button" className="btn btn--sm" onClick={onSkip}>
          跳过这题（不计分）
        </button>
      )}
    </div>
  )
}

/**
 * Renders one lesson exercise by type (content/README.md, "Exercise types").
 * Key it by exercise.id so state resets between exercises.
 * Props:
 *  - exercise: lesson exercise JSON
 *  - onResult(correct): once per exercise, on the first attempt
 *  - onSkip?: used only when the exercise data can't be shown (no-voice skipping is the caller's job)
 */
export default function ExerciseRenderer({ exercise, onResult, onSkip }) {
  const ex = exercise || {}
  const report = (correct) => onResult?.(Boolean(correct))
  switch (ex.type) {
    case 'choice':
      return (
        <Choice
          prompt={ex.prompt}
          promptAudio={ex.promptAudio}
          options={ex.options || []}
          answer={ex.answer}
          explainZh={ex.explainZh}
          onResult={report}
        />
      )
    case 'cloze':
      return (
        <Cloze
          sentence={ex.sentence}
          answers={ex.answers || []}
          options={ex.options}
          hintZh={ex.hintZh}
          explainZh={ex.explainZh}
          onResult={report}
        />
      )
    case 'builder':
      return (
        <SentenceBuilder
          zh={ex.zh}
          words={ex.words || []}
          extra={ex.extra || []}
          alternatives={ex.alternatives || []}
          explainZh={ex.explainZh}
          onResult={report}
        />
      )
    case 'matching':
      return (
        <WithExplain
          text={ex.explainZh}
          onResult={report}
          render={(onRes) => <Matching promptZh={ex.promptZh} pairs={ex.pairs || []} onResult={onRes} />}
        />
      )
    case 'dictation':
      return (
        <WithExplain
          text={ex.explainZh}
          onResult={report}
          render={(onRes) => <Dictation text={ex.text} say={ex.say} audio={ex.audio} hintZh={ex.hintZh} onResult={onRes} />}
        />
      )
    case 'transform':
      if (!ex.from || !(ex.answers || []).length) return <Unsupported onSkip={onSkip} />
      return (
        <Transform
          from={ex.from}
          instructionZh={ex.instructionZh}
          answers={ex.answers}
          hintZh={ex.hintZh}
          explainZh={ex.explainZh}
          onResult={report}
        />
      )
    case 'combine': {
      const parts = (ex.parts || []).filter((p) => typeof p === 'string' && p.trim())
      if (parts.length < 2 || !(ex.answers || []).length) return <Unsupported onSkip={onSkip} />
      return (
        <Combine
          parts={parts}
          instructionZh={ex.instructionZh}
          answers={ex.answers}
          hintZh={ex.hintZh}
          explainZh={ex.explainZh}
          onResult={report}
        />
      )
    }
    case 'appropriate':
      if (!isValidAppropriate(ex.options)) return <Unsupported onSkip={onSkip} />
      return (
        <Appropriate
          situationZh={ex.situationZh}
          prompt={ex.prompt}
          promptAudio={ex.promptAudio}
          options={ex.options}
          seed={ex.id}
          onResult={report}
        />
      )
    case 'listenPick':
      return <LessonListenPick exercise={ex} onResult={report} onSkip={onSkip} />
    default:
      return <Unsupported onSkip={onSkip} />
  }
}
