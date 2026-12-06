import { useEffect, useMemo, useRef, useState } from 'react'
import { hasRecording, playAudio } from '../../lib/audio'
import { useCanSpeak } from '../../lib/capability'
import { scrollBehavior } from '../../lib/motion'
import { IconSpeaker } from '../Icons'
import SilentNote from '../lesson/SilentNote'
import usePlaySequence from '../lesson/usePlaySequence'
import GlossaryEntry from './GlossaryEntry'
import GlossaryList from './GlossaryList'
import { glossaryMatchers, glueSegments, segmentSentence } from './glossary'

/**
 * The text of a graded reader (#/reader/:id): play all with the current sentence highlighted,
 * tap a sentence to hear it, show / hide Chinese, glossary words highlighted and tappable,
 * then the glossary list (it shares the play-all sequence, so a word never talks over a sentence).
 * Props: reader { sentences: [{ en, zh, say?, audio? }], glossary: [{ en, zh, ipa, noteZh? }] }
 *        stopRef?: a ref this sets to a function that stops the play-all sequence. The global
 *        stopAll() can't: between two sentences nothing is playing, and the loop would go on.
 */
export default function ReaderText({ reader, defaultZh = true, stopRef }) {
  const sentences = useMemo(() => reader.sentences || [], [reader])
  const glossary = useMemo(() => reader.glossary || [], [reader])
  const [showZh, setShowZh] = useState(defaultZh)
  const [open, setOpen] = useState(null) // { sent, gloss } of the open glossary word
  const canSpeak = useCanSpeak()
  const seq = usePlaySequence()
  const listRef = useRef(null)
  const { stop } = seq

  useEffect(() => {
    if (!stopRef) return undefined
    stopRef.current = stop
    return () => {
      if (stopRef.current === stop) stopRef.current = null
    }
  }, [stopRef, stop])
  const silent = canSpeak === false && !sentences.some((s) => hasRecording(s.audio))

  const segments = useMemo(() => {
    const matchers = glossaryMatchers(glossary)
    return sentences.map((s) => glueSegments(segmentSentence(s.en || '', matchers)))
  }, [sentences, glossary])

  const playOne = (i) => playAudio({ audio: sentences[i].audio, fallbackText: sentences[i].say || sentences[i].en })

  // While playing the whole text, keep the current sentence on screen (long texts on a phone).
  const { current, running } = seq
  useEffect(() => {
    if (!running || current == null) return
    const el = listRef.current?.querySelector(`[data-sent="${current}"]`)
    if (!el) return
    const r = el.getBoundingClientRect()
    const header = document.querySelector('.site-header')?.offsetHeight || 0
    const bottom = window.innerHeight - (document.querySelector('.tabbar')?.offsetHeight || 0)
    if (r.top < header + 8 || r.bottom > bottom - 8) el.scrollIntoView({ block: 'center', behavior: scrollBehavior() })
  }, [current, running])

  function playSentence(i) {
    if (silent) return
    seq.playSingle(i, playOne)
  }

  /** A tap on the sentence text plays it (word buttons and text selection excepted). */
  function onBodyClick(e, i) {
    if (e.target.closest('button')) return
    if (String(window.getSelection?.() || '').trim()) return
    playSentence(i)
  }

  function toggleWord(sent, gloss) {
    setOpen((cur) => (cur && cur.sent === sent && cur.gloss === gloss ? null : { sent, gloss }))
  }

  function closeWord() {
    const cur = open
    setOpen(null)
    if (!cur) return
    // Back to the word that opened it.
    requestAnimationFrame(() => listRef.current?.querySelector(`[data-word="${cur.sent}-${cur.gloss}"]`)?.focus())
  }

  if (!sentences.length) return <p className="muted">这篇读物还没有内容。</p>

  return (
    <div className="reader-text">
      <div className="btn-row reader-text__controls">
        {!silent && (
          <button
            type="button"
            className="btn btn--primary btn--sm"
            onClick={() => (seq.running ? seq.stop() : seq.run(sentences.length, playOne, { gap: 400 }))}
          >
            <IconSpeaker width={16} height={16} />
            {seq.running ? '停止' : '全文朗读'}
          </button>
        )}
        <button type="button" className="btn btn--sm" aria-pressed={showZh} onClick={() => setShowZh((v) => !v)}>
          {showZh ? '隐藏中文' : '显示中文'}
        </button>
      </div>
      {silent && <SilentNote what="读物" then="可以先自己读，再看中文对一对意思，题目照常能做。" />}

      <ol className="reader-text__list" ref={listRef}>
        {sentences.map((s, i) => {
          const openHere = open && open.sent === i ? open : null
          const panelId = `reader-gloss-${i}`
          return (
            <li
              key={i}
              data-sent={i}
              className={`reader-sent ${seq.current === i ? 'is-current' : ''} ${silent ? 'is-silent' : ''}`}
            >
              {!silent && (
                <button
                  type="button"
                  className="reader-sent__play"
                  onClick={() => playSentence(i)}
                  aria-label={`播放第 ${i + 1} 句`}
                >
                  <IconSpeaker width={16} height={16} />
                </button>
              )}
              <div className="reader-sent__body" onClick={(e) => onBodyClick(e, i)}>
                <p className="reader-sent__en" lang="en">
                  {segments[i].map((seg, k) =>
                    seg.glossIdx == null ? (
                      <span key={k}>{seg.text}</span>
                    ) : (
                      <span key={k} className="reader-word-wrap">
                        {seg.before}
                        <button
                          type="button"
                          className={`reader-word ${openHere?.gloss === seg.glossIdx ? 'is-open' : ''}`}
                          data-word={`${i}-${seg.glossIdx}`}
                          aria-expanded={openHere?.gloss === seg.glossIdx}
                          aria-controls={openHere?.gloss === seg.glossIdx ? panelId : undefined}
                          aria-label={`${seg.text}（新词，点开看意思）`}
                          onClick={() => toggleWord(i, seg.glossIdx)}
                          onKeyDown={(e) => {
                            if (e.key === 'Escape' && openHere) {
                              e.preventDefault()
                              closeWord()
                            }
                          }}
                        >
                          {seg.text}
                        </button>
                        {seg.after}
                      </span>
                    ),
                  )}
                </p>
                {showZh && <p className="reader-sent__zh">{s.zh}</p>}
              </div>
              {openHere && glossary[openHere.gloss] && (
                <div
                  id={panelId}
                  className="reader-gloss-pop"
                  role="group"
                  aria-label={`新词 ${glossary[openHere.gloss].en}`}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      e.preventDefault()
                      closeWord()
                    }
                  }}
                >
                  <GlossaryEntry entry={glossary[openHere.gloss]} onPlay={seq.stop} />
                  <button type="button" className="btn btn--ghost btn--sm reader-gloss-pop__close" onClick={closeWord}>
                    收起
                  </button>
                </div>
              )}
            </li>
          )
        })}
      </ol>
      <p className="muted reader-text__tip">
        {silent ? '' : '点任意一句单独听。'}带下划线的是新词，点一下看意思。
      </p>

      <GlossaryList glossary={glossary} onPlay={seq.stop} />
    </div>
  )
}
