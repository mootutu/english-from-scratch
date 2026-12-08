import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { hasRecording, playAudio } from '../../lib/audio'
import { useCanSpeak } from '../../lib/capability'
import { annotate, tokenCandidates } from '../../lib/lemma'
import { focusQuietly, scrollBehavior } from '../../lib/motion'
import { enrolledItemIds, readerStage, readerWordId } from '../../lib/readers'
import { scaffoldMode } from '../../lib/scaffold'
import { getState, useStore } from '../../lib/storage'
import { IconSpeaker } from '../Icons'
import SilentNote from '../lesson/SilentNote'
import usePlaySequence from '../lesson/usePlaySequence'
import GlossaryList from './GlossaryList'
import WordPopover from './WordPopover'

const RATES = [0.7, 0.85, 1]
/** The rate option closest to the learner's default TTS rate (settings.rate, 0.8 by default). */
function nearestRate(r) {
  const v = typeof r === 'number' ? r : 0.85
  return RATES.reduce((best, x) => (Math.abs(x - v) < Math.abs(best - v) ? x : best), RATES[1])
}

/**
 * Candidates (lib/lemma.js) → display rows. Same English + Chinese from two lists (w_cat and lx_cat)
 * is one row; a glossary word shows this reader's own gloss (a word can mean something else elsewhere).
 * A row with a glossary item is kind 'rw' with rwId set (the id 加入复习 enrolls).
 */
function toSenses(cands, glossById) {
  const rows = []
  for (const c of cands) {
    const own = c.kind === 'rw' ? glossById.get(c.itemId) : null
    const en = c.en
    const zh = own?.zh || c.zh
    const noteForm = c.isPast ? `${c.base} 的过去式` : c.via === 'inflected' || c.via === 'irregular' ? '原形' : null
    const key = `${en.toLowerCase()}|${zh}|${noteForm || ''}`
    const prev = rows.find((r) => r.key === key)
    if (prev) {
      if (!prev.itemIds.includes(c.itemId)) prev.itemIds.push(c.itemId)
      // A glossary word folded into a course item's row (quiet: lx_quiet + rw_quiet, same Chinese)
      // stays a glossary word: 新词 with 加入复习, like its styling in the text says.
      if (c.kind === 'rw' && !prev.rwId) {
        prev.rwId = c.itemId
        prev.kind = 'rw'
      }
      continue
    }
    rows.push({
      key,
      en,
      zh,
      ipa: own?.ipa || c.ipa,
      noteZh: own ? own.noteZh : c.noteZh,
      noteForm,
      kind: c.kind,
      rwId: c.kind === 'rw' ? c.itemId : null,
      audio: c.audio,
      say: c.say,
      itemIds: [c.itemId],
    })
  }
  return rows
}

/** 'known' (an enrolled item) | 'new' (a glossary word not in review) | 'plain' | 'none' (no match) */
function wordState(tok, enrolled) {
  const cands = tokenCandidates(tok)
  if (!cands.length) return 'none'
  if (cands.some((c) => enrolled.has(c.itemId))) return 'known'
  if (cands.some((c) => c.kind === 'rw')) return 'new'
  return 'plain'
}

/** Consecutive non-space tokens (a word and the punctuation touching it) stay on one line. */
function groupTokens(toks) {
  const groups = []
  let cur = null
  toks.forEach((t, i) => {
    if (t.type === 'space') {
      cur = null
      groups.push({ space: true, text: t.text, key: `s${i}` })
      return
    }
    if (!cur) {
      cur = { space: false, items: [], key: `g${i}` }
      groups.push(cur)
    }
    cur.items.push({ tok: t, i })
  })
  return groups
}

const wordKey = (sent, tokIdx) => `${sent}-${tokIdx}`

/**
 * The text of a graded reader or S2 story (#/reader/:id): play all with the current sentence
 * highlighted (rate 0.7 / 0.85 / 1.0), tap a sentence's speaker to hear it, show / hide Chinese, and
 * every word tappable: its senses, IPA, sound and status, with 加入复习 for glossary words.
 * Then the glossary list (it shares the play-all sequence, so a word never talks over a sentence).
 * Props: reader { stage?, sentences: [{ en, zh, say?, audio? }], glossary: [{ en, zh, ipa, noteZh? }] }
 *        stage?: the reader's stage (default: lib/readers readerStage(reader)). Whether the Chinese is shown at
 *        first follows the 中文支架 setting, scaffoldMode(stage) in lib/scaffold.js: under 'auto' S1 readers show it,
 *        S2 stories and S3 readers collapse it. The 显示中文 / 隐藏中文 button changes it for this view.
 *        (A `defaultZh` prop from older callers is ignored: the setting decides.)
 *        stopRef?: a ref this sets to a function that stops the play-all sequence. The global
 *        stopAll() can't: between two sentences nothing is playing, and the loop would go on.
 */
export default function ReaderText({ reader, stage, stopRef }) {
  const sentences = useMemo(() => reader.sentences || [], [reader])
  const glossary = useMemo(() => reader.glossary || [], [reader])
  const [showZh, setShowZh] = useState(() => scaffoldMode(stage ?? readerStage(reader)) === 'zh')
  const [rate, setRate] = useState(() => nearestRate(getState().settings.rate))
  const rateRef = useRef(rate)
  const [open, setOpen] = useState(null) // word key "sent-tok" of the open word
  const [focusKey, setFocusKey] = useState(null) // roving tab stop among the words
  const [srs] = useStore((s) => s.srs)
  const enrolled = useMemo(() => enrolledItemIds(srs), [srs])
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

  const annotated = useMemo(() => sentences.map((s) => annotate(s.en || '')), [sentences])
  const groups = useMemo(() => annotated.map(groupTokens), [annotated])
  const glossById = useMemo(() => new Map(glossary.map((g) => [readerWordId(g.en), g])), [glossary])
  /** Word keys in reading order (keyboard: arrows move along this list). */
  const order = useMemo(
    () => annotated.flatMap((toks, s) => toks.flatMap((t, i) => (t.type === 'word' ? [wordKey(s, i)] : []))),
    [annotated],
  )
  const tabStop = focusKey && order.includes(focusKey) ? focusKey : order[0]

  const playOne = (i) =>
    playAudio({ audio: sentences[i].audio, fallbackText: sentences[i].say || sentences[i].en, rate: rateRef.current })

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

  function chooseRate(r) {
    rateRef.current = r // the next sentence of a running play-all already uses it
    setRate(r)
  }

  function playSentence(i) {
    if (silent) return
    seq.playSingle(i, playOne)
  }

  /** A tap on the sentence outside the words (punctuation, gaps) plays it; text selection excepted. */
  function onBodyClick(e, i) {
    if (e.target.closest('button, .reader-pop')) return
    if (String(window.getSelection?.() || '').trim()) return
    playSentence(i)
  }

  const wordEl = (key) => listRef.current?.querySelector(`[data-word="${key}"]`)

  function focusWord(key) {
    setFocusKey(key)
    focusQuietly(wordEl(key))
    wordEl(key)?.scrollIntoView({ block: 'nearest' })
  }

  function toggleWord(key) {
    setFocusKey(key)
    setOpen((cur) => (cur === key ? null : key))
  }

  function closeWord() {
    const key = open
    setOpen(null)
    if (!key) return
    // Back to the word that opened it.
    requestAnimationFrame(() => focusWord(key))
  }

  function onWordKey(e, key) {
    const idx = order.indexOf(key)
    let to = null
    if (e.key === 'ArrowRight') to = order[idx + 1]
    else if (e.key === 'ArrowLeft') to = order[idx - 1]
    else if (e.key === 'Home' || e.key === 'End') {
      const sent = key.split('-')[0]
      const same = order.filter((k) => k.split('-')[0] === sent)
      to = e.key === 'Home' ? same[0] : same[same.length - 1]
    } else if (e.key === 'Escape' && open === key) {
      e.preventDefault()
      closeWord()
      return
    } else return
    e.preventDefault()
    if (to) focusWord(to)
  }

  if (!sentences.length) return <p className="muted">这篇还没有内容。</p>

  const openSent = open ? Number(open.split('-')[0]) : null
  const openTok = open ? annotated[openSent]?.[Number(open.split('-')[1])] : null

  return (
    <div className="reader-text">
      <div className="reader-text__controls">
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
        {!silent && (
          <div className="reader-rate" role="group" aria-label="朗读语速">
            <span className="reader-rate__label" aria-hidden="true">
              语速
            </span>
            <div className="segmented">
              {RATES.map((r) => (
                <button
                  key={r}
                  type="button"
                  aria-pressed={rate === r}
                  aria-label={`语速 ${r === 1 ? '1.0' : r} 倍`}
                  onClick={() => chooseRate(r)}
                >
                  <span className="mono">{r === 1 ? '1.0' : r}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
      {silent && <SilentNote what="这篇" then="可以先自己读，再看中文对一对意思，题目照常能做。" />}

      <p className="reader-legend muted">
        <span className="reader-legend__item">
          <span className="reader-word is-known reader-legend__sample" aria-hidden="true">
            word
          </span>
          已学的词
        </span>
        <span className="reader-legend__item">
          <span className="reader-word is-new reader-legend__sample" aria-hidden="true">
            word
          </span>
          新词，可以加入复习
        </span>
        <span className="reader-legend__item">每个词都能点开看意思、听发音</span>
      </p>
      <p className="sr-only">
        文中每个词都是一个按钮：用左右方向键在词之间移动，按回车打开释义，按 Esc 关上并回到这个词。
      </p>

      <ol className="reader-text__list" ref={listRef}>
        {sentences.map((s, si) => {
          const panelId = `reader-pop-${si}`
          return (
            <li
              key={si}
              data-sent={si}
              className={`reader-sent ${seq.current === si ? 'is-current' : ''} ${silent ? 'is-silent' : ''}`}
            >
              {!silent && (
                <button
                  type="button"
                  className="reader-sent__play"
                  onClick={() => playSentence(si)}
                  aria-label={`播放第 ${si + 1} 句`}
                >
                  <IconSpeaker width={16} height={16} />
                </button>
              )}
              <div className="reader-sent__body" onClick={(e) => onBodyClick(e, si)}>
                <p className="reader-sent__en" lang="en">
                  {groups[si].map((g) =>
                    g.space ? (
                      <Fragment key={g.key}>{g.text}</Fragment>
                    ) : (
                      <span key={g.key} className="reader-word-wrap">
                        {g.items.map(({ tok, i }) => {
                          if (tok.type !== 'word') return <Fragment key={i}>{tok.text}</Fragment>
                          const key = wordKey(si, i)
                          const state = wordState(tok, enrolled)
                          const isOpen = open === key
                          return (
                            <button
                              key={i}
                              type="button"
                              className={`reader-word is-${state} ${tok.phrase ? 'in-phrase' : ''} ${isOpen ? 'is-open' : ''}`}
                              data-word={key}
                              tabIndex={key === tabStop ? 0 : -1}
                              aria-haspopup="dialog"
                              aria-expanded={isOpen}
                              aria-controls={isOpen ? panelId : undefined}
                              aria-label={state === 'new' ? `${tok.text}（新词）` : undefined}
                              onClick={() => toggleWord(key)}
                              onFocus={() => setFocusKey(key)}
                              onKeyDown={(e) => onWordKey(e, key)}
                            >
                              {tok.text}
                            </button>
                          )
                        })}
                      </span>
                    ),
                  )}
                </p>
                {showZh && <p className="reader-sent__zh">{s.zh}</p>}
              </div>
              {openSent === si && openTok && (
                <WordPopover
                  key={open}
                  id={panelId}
                  tok={openTok}
                  senses={{
                    phrase: toSenses(openTok.phrase?.candidates || [], glossById),
                    parts: (openTok.analysis?.parts || []).map((p) => ({ text: p.text, senses: toSenses(p.candidates, glossById) })),
                  }}
                  enrolled={enrolled}
                  anchorKey={open}
                  onClose={closeWord}
                  onPlay={seq.stop}
                />
              )}
            </li>
          )
        })}
      </ol>
      <p className="muted reader-text__tip">
        {silent ? '' : '点句子前的喇叭单独听一句。'}每个词都能点开：看意思、听发音，新词可以加入复习。
      </p>

      <GlossaryList glossary={glossary} onPlay={seq.stop} />
    </div>
  )
}
