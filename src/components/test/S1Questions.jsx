// S1 gate question bodies (lib/gates.js question types type-word, choice, cloze, reading; the S3 gate's
// reading passages may be an email or a notice, shown with their header).
// Like the rest of the gate, they show no right/wrong: a pick is only marked as picked, and a typed
// answer stays editable until 下一题. onAnswer(value, moveFocus): value null takes the answer back.
import { useId, useState } from 'react'
import { langOf, splitGap } from '../../lib/compare'
import { normalizeAnswer } from '../../lib/normalize'
import { readerHeader } from '../../lib/readers'
import AnswerInput from '../AnswerInput'
import ReaderHeader from '../reader/ReaderHeader'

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
  const email = passage.kind === 'email'
  // A notice's sign already shows its English title: no second title under it.
  const sign = passage.kind === 'notice' && readerHeader(passage)?.kind === 'notice'
  return (
    <article className="card test-passage" aria-label={email ? '阅读：一封邮件' : passage.kind === 'notice' ? '阅读：一则通知' : '阅读短文'}>
      {/* S3 passages (README "M4b additions"): an email shows From / To / Subject, a notice its sign. */}
      {passage.kind && <ReaderHeader reader={passage} />}
      {passage.titleEn && !(email && passage.header) && !sign && (
        <h3 className="test-passage__title" lang="en">
          {passage.titleEn}
        </h3>
      )}
      {email ? (
        emailBlocks(passage.sentences).map((b, i) => (
          <p key={i} className={`test-passage__text ${b.own ? 'test-passage__line' : ''}`} lang="en">
            {b.text}
          </p>
        ))
      ) : (
        <p className="test-passage__text" lang="en">
          {passage.sentences.map((s) => s.en).join(' ')}
        </p>
      )}
    </article>
  )
}

/**
 * An email's sentences as it would be laid out: the greeting ("Hi Lee,"), the closing ("Best,") and
 * the name each on a line of their own, the sentences between them as one paragraph.
 */
function emailBlocks(sentences) {
  const out = []
  let para = []
  let afterClosing = false
  const flush = () => {
    if (para.length) out.push({ text: para.join(' '), own: false })
    para = []
  }
  for (const s of sentences) {
    const en = String(s.en || '').trim()
    const words = en.split(/\s+/).length
    if (/,$/.test(en) && words <= 5) {
      flush()
      out.push({ text: en, own: true })
      afterClosing = out.length > 1
      continue
    }
    if (afterClosing && words <= 3 && !/[.?!]$/.test(en)) {
      flush()
      out.push({ text: en, own: true })
      afterClosing = false
      continue
    }
    afterClosing = false
    para.push(en)
  }
  flush()
  return out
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
