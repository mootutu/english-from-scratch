import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { itemById, readerWordTwins } from '../../content'
import { focusQuietly, scrollBehavior } from '../../lib/motion'
import { useStore } from '../../lib/storage'
import AudioButton from '../AudioButton'
import AddToReview from './AddToReview'

/**
 * The panel a tapped word opens (#/reader/:id): the word, a play button, and every sense it may
 * stand for (a phrase it belongs to first), each with US IPA, Chinese and its status:
 * 已学 (enrolled), 学过但还没进复习 (a course item of a lesson the learner has done, not in review),
 * 课程里会学到 (a course item of a lesson not done yet), 新词 (glossary word, with 加入复习).
 * Non-modal: focus moves in on open; Esc or 收起 closes it and the reader puts focus back on the word.
 * Props:
 *  tok       an annotated word token (lib/lemma.js annotate())
 *  senses    { phrase: Sense[], parts: { text, senses: Sense[] }[] } (see ReaderText)
 *  enrolled  Set of enrolled item ids
 *  anchorKey the data-word key of the word button (for the little pointer)
 *  onClose, onPlay (stop the play-all sequence before the word plays)
 */
export default function WordPopover({ id, tok, senses, enrolled, anchorKey, onClose, onPlay }) {
  const ref = useRef(null)
  const [caret, setCaret] = useState(null)
  const headId = `${id}-head`

  // Point at the word.
  useLayoutEffect(() => {
    const el = ref.current
    const anchor = el?.parentElement?.querySelector(`[data-word="${anchorKey}"]`)
    if (!el || !anchor) return
    const a = anchor.getBoundingClientRect()
    const p = el.getBoundingClientRect()
    const x = a.left + a.width / 2 - p.left
    setCaret(Math.max(18, Math.min(p.width - 18, x)))
  }, [anchorKey, tok])

  // Focus moves in (keyboard and screen-reader users land on the panel); keep it on screen.
  useEffect(() => {
    const el = ref.current
    if (!el) return
    focusQuietly(el)
    const r = el.getBoundingClientRect()
    const bottom = window.innerHeight - (document.querySelector('.tabbar')?.offsetHeight || 0)
    if (r.bottom > bottom - 8) el.scrollIntoView({ block: 'nearest', behavior: scrollBehavior() })
  }, [tok])

  const surface = tok.text
  const all = [...senses.phrase, ...senses.parts.flatMap((p) => p.senses)]
  // A recording only when one of the senses is exactly this word (works ≠ words/work.mp3).
  const exact = all.find((s) => s.en.toLowerCase() === tok.norm && (s.audio || s.say))
  const split = senses.parts.length > 1

  return (
    <div
      id={id}
      ref={ref}
      className="reader-pop"
      role="dialog"
      aria-labelledby={headId}
      tabIndex={-1}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault()
          e.stopPropagation()
          onClose()
        }
      }}
    >
      {caret != null && <span className="reader-pop__caret" style={{ left: caret }} aria-hidden="true" />}
      <div className="reader-pop__head">
        <span className="reader-pop__word" id={headId} lang="en">
          {surface}
        </span>
        <AudioButton
          audio={exact?.audio || null}
          text={exact?.say || surface}
          ariaLabel={`播放 ${surface}`}
          onPlay={onPlay}
          hideBadge
        />
        <button type="button" className="btn btn--ghost btn--sm reader-pop__close" onClick={onClose}>
          收起
        </button>
      </div>

      {split && (
        <p className="reader-pop__expand">
          <span lang="en">{surface}</span> = <span lang="en">{senses.parts.map((p) => p.text).join(' ')}</span>
          <span className="muted">（缩写）</span>
        </p>
      )}

      {senses.phrase.length > 0 && (
        <div className="reader-pop__group">
          <p className="reader-pop__label">
            这里是词组 <span lang="en">{tok.phrase.text}</span>
          </p>
          <SenseList senses={senses.phrase} enrolled={enrolled} />
        </div>
      )}

      {senses.parts.map((p, k) =>
        p.senses.length ? (
          <div className="reader-pop__group" key={k}>
            {(split || senses.phrase.length > 0) && (
              <p className="reader-pop__label">
                <span lang="en">{split ? p.text : surface}</span>
                {split ? '' : ' 这个词'}
              </p>
            )}
            <SenseList senses={p.senses} enrolled={enrolled} />
          </div>
        ) : null,
      )}

    </div>
  )
}

/** Same word, same meaning from two lists (phonics w_cat + lexicon lx_cat): one row. */
function SenseList({ senses, enrolled }) {
  return (
    <ul className="reader-pop__senses">
      {senses.map((s) => (
        <Sense key={s.key} sense={s} enrolled={enrolled} />
      ))}
    </ul>
  )
}

/** Has the learner done the lesson that teaches one of these items? null: no item has a lesson. */
function lessonDone(itemIds, lessons) {
  let any = false
  for (const id of itemIds) {
    const lessonId = itemById(id).item?.lessonId
    if (!lessonId) continue
    any = true
    if (lessons?.[lessonId]?.status === 'done') return true
  }
  return any ? false : null
}

function Sense({ sense: s, enrolled }) {
  const [lessons] = useStore((st) => st.progress.lessons)
  const ids = [...s.itemIds, ...s.itemIds.flatMap((i) => readerWordTwins[i] || [])]
  const known = ids.some((i) => enrolled.has(i))
  const rw = Boolean(s.rwId)
  let status = null
  if (rw) status = known ? null : <span className="chip chip--accent">新词</span>
  else if (known) status = <span className="chip chip--ok">已学</span>
  else {
    const done = lessonDone(s.itemIds, lessons)
    if (done) status = <span className="chip">学过但还没进复习</span>
    else if (done === false) status = <span className="chip">课程里会学到</span>
  }
  return (
    <li className="reader-sense">
      <div className="reader-sense__head">
        <span className="reader-sense__en" lang="en">
          {s.en}
        </span>
        {s.ipa && <span className="ipa reader-sense__ipa">{s.ipa}</span>}
        {s.noteForm && <span className="muted reader-sense__form">{s.noteForm}</span>}
      </div>
      <p className="reader-sense__zh">{s.zh}</p>
      {s.noteZh && <p className="muted reader-sense__note">{s.noteZh}</p>}
      <div className="reader-sense__status">
        {status}
        {rw && <AddToReview itemId={s.rwId} en={s.en} />}
      </div>
    </li>
  )
}
