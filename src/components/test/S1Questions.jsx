// S1 gate question bodies (lib/gates.js question types type-word, choice, cloze, reading).
// Like the rest of the gate, they show no right/wrong: a pick is only marked as picked, and a typed
// answer stays editable until 下一题. onAnswer(value, moveFocus): value null takes the answer back.
import { useId, useState } from 'react'
import { langOf, splitGap } from '../../lib/compare'
import { normalizeAnswer } from '../../lib/normalize'
import AnswerInput from '../AnswerInput'

/** Option buttons with the neutral "picked" look of the gate. */
export function TestOptions({ options, picked, onPick, zh = false, label = '选项' }) {
  return (
    <div className={`test-q__options ${zh ? 'test-q__options--zh' : 'test-q__options--text'}`} role="group" aria-label={label}>
      {options.map((o) => (
        <button
          type="button"
          key={o.id}
          className={`test-q__option ${picked === o.id ? 'is-picked' : ''}`}
          onClick={() => onPick(o.id)}
          aria-pressed={picked === o.id}
          lang={langOf(o.label) === 'en' ? 'en' : undefined}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

/**
 * A typed answer: kept as the learner types (trimmed and with full-width punctuation normalised);
 * Enter moves on to 下一题.
 */
export function TypedAnswer({ initial, onAnswer, label, placeholder = '在这里输入' }) {
  const [text, setText] = useState(initial || '')
  const id = useId()
  return (
    <form
      className="test-type__form"
      onSubmit={(e) => {
        e.preventDefault()
        const v = normalizeAnswer(text, { keepCase: true })
        if (v) onAnswer(v, true)
      }}
    >
      <label className="sr-only" htmlFor={id}>
        {label}
      </label>
      <AnswerInput
        id={id}
        className="test-type__input"
        value={text}
        placeholder={placeholder}
        enterKeyHint="next"
        onChange={(e) => {
          setText(e.target.value)
          const v = normalizeAnswer(e.target.value, { keepCase: true })
          onAnswer(v || null, false)
        }}
      />
    </form>
  )
}

/** 看中文写单词: the meaning, part of speech and a first-letter hint; type the English word. */
export function TypeWordQuestion({ q, answer, onAnswer }) {
  const slots = Array.from({ length: q.hint?.length || 0 }, (_, i) => (i === 0 ? q.hint.first : '_'))
  return (
    <div className="test-type">
      <p className="test-q__prompt">{q.prompt}</p>
      <p className="test-type__zh">
        {q.zh}
        {q.pos && <span className="mono muted test-type__pos">{q.pos}</span>}
      </p>
      {slots.length > 0 && (
        <p className="test-type__hint">
          <span className="mono test-type__slots" lang="en" aria-hidden="true">
            {slots.join(' ')}
          </span>
          <span className="muted">
            {q.hint.first} 开头，{q.hint.length} 个字母
          </span>
        </p>
      )}
      <TypedAnswer initial={answer?.value} onAnswer={onAnswer} label="写出这个英语单词" />
    </div>
  )
}

/** 语法选择题: an English sentence with a gap, pick the option. */
export function ChoiceQuestion({ q, answer, onAnswer }) {
  const picked = answer && !answer.skipped ? answer.value : null
  return (
    <>
      <p className="test-q__prompt muted">选出最合适的一项。</p>
      <p className="test-q__sentence" lang={langOf(q.prompt) === 'en' ? 'en' : undefined}>
        {q.prompt}
      </p>
      <TestOptions options={q.options} picked={picked} onPick={(id) => onAnswer(id, false)} />
    </>
  )
}

/** 语法填空: tap an option (the value is its text) or type the missing word(s). */
export function ClozeQuestion({ q, answer, onAnswer }) {
  const value = answer && !answer.skipped ? answer.value : null
  const [before, after] = splitGap(q.sentence)
  return (
    <>
      <p className="test-q__prompt muted">{q.prompt}</p>
      <p className="test-q__sentence" lang="en">
        {before}
        <span className={`test-cloze__gap ${value ? 'is-filled' : ''}`}>
          {q.options && value ? value : <span className="sr-only">空格</span>}
        </span>
        {after}
      </p>
      {q.hintZh && <p className="muted test-q__hint">提示：{q.hintZh}</p>}
      {q.options ? (
        <TestOptions options={q.options} picked={value} onPick={(id) => onAnswer(id, false)} />
      ) : (
        <TypedAnswer initial={value} onAnswer={onAnswer} label="填进空格的词" />
      )}
    </>
  )
}

/** The reading passage: shown above every question of the reading section. */
export function ReadingPassage({ passage }) {
  if (!passage) return null
  return (
    <article className="card test-passage" aria-label="阅读短文">
      {passage.titleEn && (
        <h3 className="test-passage__title" lang="en">
          {passage.titleEn}
        </h3>
      )}
      <p className="test-passage__text" lang="en">
        {passage.sentences.map((s) => s.en).join(' ')}
      </p>
    </article>
  )
}

/** 阅读题: the question about the passage, pick an option. */
export function ReadingQuestion({ q, answer, onAnswer }) {
  const picked = answer && !answer.skipped ? answer.value : null
  return (
    <>
      <p className="test-q__sentence" lang={langOf(q.prompt) === 'en' ? 'en' : undefined}>
        {q.prompt}
      </p>
      <TestOptions
        options={q.options}
        picked={picked}
        onPick={(id) => onAnswer(id, false)}
        zh={q.options.some((o) => langOf(o.label) !== 'en')}
      />
    </>
  )
}
