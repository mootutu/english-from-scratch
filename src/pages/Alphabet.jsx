import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { phonemeAudioKind } from '../lib/phonics'
import PageHero from '../components/PageHero'
import AudioButton from '../components/AudioButton'
import IpaText from '../components/IpaText'
import { IconArrow, IconBack } from '../components/Icons'
import NoVoiceNotice from '../components/NoVoiceNotice'
import AlphabetIllo from '../illustrations/AlphabetIllo'
import { letters, phonemes, phonemesById } from '../content/index'
import { hasRecording, playAudio } from '../lib/audio'
import { useCanSpeak } from '../lib/capability'
import { enrollItem } from '../lib/learning'
import { letterOptions, letterSoundPrompt, soundKey } from '../lib/letterQuiz'
import { focusQuietly } from '../lib/motion'
import { recordMistake } from '../lib/storage'
import './Alphabet.css'

const byLower = Object.fromEntries(letters.map((l) => [l.lower, l]))
const keyPhonemes = phonemes.filter((p) => p.key)
const anySoundRecorded = letters.some((l) => hasRecording(l.audioSound))

export default function Alphabet() {
  const [openId, setOpenId] = useState(null)
  const tileRefs = useRef({})
  const index = letters.findIndex((l) => l.id === openId)
  const current = index >= 0 ? letters[index] : null

  // Return focus to the tile of the letter last viewed (it may differ from the one opened).
  function closeSheet(lastId) {
    setOpenId(null)
    focusQuietly(tileRefs.current[lastId])
  }

  return (
    <>
      <PageHero
        eyebrow="STAGE 0 · ALPHABET"
        title="Alphabet"
        titleZh="字母表"
        lead="同一个字母，有三种「读法」要分开：字母名是背字母表、拼单词时念的名字（A 读 /eɪ/）；字母音是它在单词里真正发的音（apple 里的 /æ/）；拼音是中文的注音系统，和英语没有关系。先听字母音，再记字母名。"
        art={<AlphabetIllo />}
      />

      <section className="container section alphabet-systems" aria-labelledby="alphabet-systems-title">
        <div className="section__head">
          <h2 id="alphabet-systems-title" className="section__title">
            三套系统，别混在一起
          </h2>
        </div>
        <ul className="alphabet-systems__list">
          <li className="card">
            <span className="chip chip--accent">字母名</span>
            <p className="alphabet-systems__eg">
              <span className="alphabet-systems__letter">A</span> <span className="ipa">/eɪ/</span>
            </p>
            <p className="muted">念字母表、拼写单词、读缩写（USA）时用。</p>
          </li>
          <li className="card">
            <span className="chip chip--ok">字母音</span>
            <p className="alphabet-systems__eg">
              <span className="alphabet-systems__letter">a</span> <span className="ipa">/æ/</span>
              <span className="muted"> apple</span>
            </p>
            <p className="muted">在单词里真正发的音。拼读单词靠的是它。</p>
          </li>
          <li className="card">
            <span className="chip">拼音</span>
            <p className="alphabet-systems__eg">
              <span className="alphabet-systems__letter">a</span> <span className="muted">「啊」</span>
            </p>
            <p className="muted">中文的注音。字形一样，读法常常不同，比如 c、q、x、e、i、u。</p>
          </li>
        </ul>
      </section>

      <section className="container section" aria-labelledby="alphabet-grid-title">
        <div className="section__head">
          <h2 id="alphabet-grid-title" className="section__title">
            26 个字母
          </h2>
          <span className="muted alphabet-hint">点字母看详情</span>
        </div>
        {letters.length === 0 ? (
          <div className="notice">
            <p>字母内容还在编写中，稍后再来看看。</p>
          </div>
        ) : (
          <ul className="alphabet-grid">
            {letters.map((l) => (
              <li key={l.id}>
                <button
                  type="button"
                  className={`alphabet-tile ${openId === l.id ? 'is-active' : ''}`}
                  onClick={() => setOpenId(l.id)}
                  ref={(el) => {
                    tileRefs.current[l.id] = el
                  }}
                  aria-label={`字母 ${l.upper}，字母音 ${l.sound}`}
                  aria-haspopup="dialog"
                >
                  <span className="alphabet-tile__glyph">
                    {l.upper}
                    {l.lower}
                  </span>
                  <span className="alphabet-tile__sound">{l.sound}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <LetterSheet
        letter={current}
        prev={index > 0 ? letters[index - 1] : null}
        next={index >= 0 && index < letters.length - 1 ? letters[index + 1] : null}
        onGo={setOpenId}
        onClose={closeSheet}
      />

      <section className="container section" aria-labelledby="alphabet-practice-title">
        <div className="section__head">
          <h2 id="alphabet-practice-title" className="section__title">
            听音选字母
          </h2>
        </div>
        <LetterPractice />
      </section>

      <section className="container section" aria-labelledby="alphabet-phonemes-title">
        <div className="section__head">
          <h2 id="alphabet-phonemes-title" className="section__title">
            8 个关键音标
          </h2>
        </div>
        <p className="alphabet-intro">
          S0 只认这 8 个和中文差别最大的符号。完整音标表留到下一阶段再查。想把每个音单独听一遍，去{' '}
          <Link to="/sounds" className="text-link">
            单音试听
          </Link>
          。
        </p>
        {keyPhonemes.length === 0 ? (
          <div className="notice">
            <p>音标内容还在编写中，稍后再来看看。</p>
          </div>
        ) : (
          <ul className="card-grid">
            {keyPhonemes.map((p) => (
              <li key={p.id} className="card alphabet-phoneme">
                <div className="alphabet-phoneme__head">
                  <IpaText ipa={p.ipa} ipaAlt={p.ipaAlt} className="alphabet-phoneme__ipa" />
                  <AudioButton
                    audio={p.audio}
                    text={p.example}
                    fallbackNote="例词代读"
                    ariaLabel={
                      phonemeAudioKind(p) === 'isolated'
                        ? `播放 ${p.ipa}`
                        : phonemeAudioKind(p) === 'ipa-sample'
                          ? `播放 ${p.ipa}（IPA 示范音）`
                          : `播放 ${p.ipa}（例词 ${p.example}）`
                    }
                  />
                </div>
                <p className="alphabet-phoneme__eg">
                  <span className="alphabet-phoneme__word">{p.example}</span>
                  {p.exampleIpa && <span className="ipa"> {p.exampleIpa}</span>}
                  {p.exampleZh && <span className="muted"> · {p.exampleZh}</span>}
                </p>
                {p.mouthTip && (
                  <p className="alphabet-phoneme__tip">
                    <span className="alphabet-label">口型</span>
                    {p.mouthTip}
                  </p>
                )}
                {p.chineseTrap && (
                  <p className="alphabet-phoneme__trap">
                    <span className="alphabet-label">中文母语者常见问题</span>
                    {p.chineseTrap}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  )
}

/** Modal detail panel: bottom sheet on mobile, centred card on wider screens. */
function LetterSheet({ letter, prev, next, onGo, onClose }) {
  const ref = useRef(null)
  const titleRef = useRef(null)
  const prevRef = useRef(null)
  const nextRef = useRef(null)
  const open = Boolean(letter)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) {
      dialog.showModal()
      document.body.classList.add('alphabet-lock')
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open])

  useEffect(() => () => document.body.classList.remove('alphabet-lock'), [])

  const letterId = letter?.id
  useEffect(() => {
    const dialog = ref.current
    if (!letterId || !dialog) return
    dialog.scrollTop = 0
    if (!dialog.open) return
    // 上一个 / 下一个 can disable itself (A, Z) and the confusable chips re-render:
    // keep focus inside the dialog instead of letting it drop to <body>.
    const active = document.activeElement
    if (active === prevRef.current && active.disabled) focusQuietly(nextRef.current)
    else if (active === nextRef.current && active.disabled) focusQuietly(prevRef.current)
    else if (!dialog.contains(active) || active.disabled) focusQuietly(titleRef.current)
  }, [letterId])

  function handleClose() {
    document.body.classList.remove('alphabet-lock')
    onClose(letterId)
  }

  function handleBackdrop(e) {
    if (e.target === ref.current) ref.current.close()
  }

  const phoneme = letter ? phonemesById[letter.soundPhonemeId] : null

  return (
    // Native <dialog>: Esc closes it (cancel → close); a click on the backdrop closes too.
    <dialog
      ref={ref}
      className="alphabet-sheet"
      aria-labelledby="alphabet-sheet-title"
      onClose={handleClose}
      onClick={handleBackdrop}
    >
      {letter && (
        <div className="alphabet-sheet__inner">
          <div className="alphabet-sheet__bar">
            <span className="alphabet-sheet__grip" aria-hidden="true" />
            <button
              type="button"
              className="btn btn--sm alphabet-sheet__close"
              onClick={() => ref.current?.close()}
            >
              关闭
            </button>
          </div>

          <div className="alphabet-sheet__hero">
            <h2 id="alphabet-sheet-title" className="alphabet-sheet__glyph" ref={titleRef} tabIndex={-1}>
              <span>{letter.upper}</span>
              <span>{letter.lower}</span>
            </h2>
            <span className="muted alphabet-sheet__caption">
              大写 {letter.upper} · 小写 {letter.lower}
            </span>
          </div>

          <div className="alphabet-sheet__rows">
            <div className="alphabet-row">
              <div>
                <span className="alphabet-label">字母名</span>
                <span className="alphabet-row__value">
                  <IpaText ipa={letter.nameIpa} />
                </span>
                <span className="alphabet-row__note muted">念字母表、拼写时用</span>
              </div>
              <AudioButton
                audio={letter.audioName}
                text={letter.name}
                ariaLabel={`播放字母名 ${letter.upper}`}
              />
            </div>

            <div className="alphabet-row">
              <div>
                <span className="alphabet-label">字母音</span>
                <span className="alphabet-row__value">
                  <IpaText ipa={letter.sound} ipaAlt={phoneme?.ipaAlt} />
                </span>
                <span className="alphabet-row__note muted">在单词里发的音</span>
              </div>
              <AudioButton
                audio={letter.audioSound}
                text={letter.example?.en}
                slow
                fallbackNote="例词代读"
                ariaLabel={`播放字母音 ${letter.sound}`}
              />
            </div>

            {letter.example && (
              <div className="alphabet-row">
                <div>
                  <span className="alphabet-label">例词</span>
                  <span className="alphabet-row__value alphabet-row__word">{letter.example.en}</span>
                  <span className="alphabet-row__note">
                    <IpaText ipa={letter.example.ipa} />
                    <span className="muted"> · {letter.example.zh}</span>
                  </span>
                </div>
                <AudioButton
                  text={letter.example.en}
                  slow
                  ariaLabel={`播放例词 ${letter.example.en}`}
                />
              </div>
            )}
          </div>

          {letter.pinyinNote && (
            <div className="alphabet-sheet__block">
              <span className="alphabet-label">和拼音的不同</span>
              <p>{letter.pinyinNote}</p>
            </div>
          )}
          {letter.mouthTip && (
            <div className="alphabet-sheet__block">
              <span className="alphabet-label">口型</span>
              <p>{letter.mouthTip}</p>
            </div>
          )}

          {letter.confusable?.length > 0 && (
            <div className="alphabet-sheet__block">
              <span className="alphabet-label">容易混的字母</span>
              <div className="alphabet-sheet__chips">
                {letter.confusable.map((c) => {
                  const target = byLower[c]
                  if (!target) {
                    return (
                      <span key={c} className="chip">
                        {c}
                      </span>
                    )
                  }
                  return (
                    <button
                      key={c}
                      type="button"
                      className="chip chip--accent alphabet-chip"
                      onClick={() => onGo(target.id)}
                      aria-label={`查看字母 ${target.upper}`}
                    >
                      {target.upper}
                      {target.lower}
                      <span className="ipa">{target.sound}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          <div className="alphabet-sheet__nav">
            <button
              type="button"
              className="btn btn--sm"
              disabled={!prev}
              ref={prevRef}
              onClick={() => prev && onGo(prev.id)}
              aria-label={prev ? `上一个字母 ${prev.upper}` : '没有上一个字母'}
            >
              <IconBack width={16} height={16} />
              {prev ? prev.upper : ''}
            </button>
            <button
              type="button"
              className="btn btn--sm"
              disabled={!next}
              ref={nextRef}
              onClick={() => next && onGo(next.id)}
              aria-label={next ? `下一个字母 ${next.upper}` : '没有下一个字母'}
            >
              {next ? next.upper : ''}
              <IconArrow width={16} height={16} />
            </button>
          </div>
        </div>
      )}
    </dialog>
  )
}

/** Pick a target letter and 3 distractors that cannot also fit what is heard (see lib/letterQuiz). */
function makeQuestion(prevId, recordedOnly = false) {
  // Without an English voice only letters with a recording can be asked.
  const pool = letters.filter((l) => l.id !== prevId && (!recordedOnly || hasRecording(l.audioSound)))
  const target = pool[Math.floor(Math.random() * pool.length)]
  return { target, options: letterOptions(target) }
}

function playLetterSound(letter) {
  return playAudio({ audio: letter.audioSound, fallbackText: letter.example?.en })
}

function LetterPractice() {
  const [q, setQ] = useState(null)
  const [picked, setPicked] = useState(null)
  const [added, setAdded] = useState(false)
  const [score, setScore] = useState({ right: 0, total: 0 })
  const optionsRef = useRef(null)
  const noVoice = useCanSpeak() === false
  const silent = noVoice && !anySoundRecorded

  // 开始练习 / 下一题 unmount when a new question starts: move focus to the options.
  const qTarget = q?.target.id
  const qNonce = q?.nonce
  useEffect(() => {
    if (qNonce) focusQuietly(optionsRef.current)
  }, [qNonce, qTarget])

  const distinctSounds = new Set(letters.map(soundKey)).size
  if (distinctSounds < 4) {
    return (
      <div className="notice">
        <p>字母内容还在编写中，练习暂时不能开始。</p>
      </div>
    )
  }

  function nextQuestion() {
    const nq = { ...makeQuestion(q?.target.id, noVoice), nonce: (q?.nonce || 0) + 1 }
    setQ(nq)
    setPicked(null)
    setAdded(false)
    playLetterSound(nq.target)
  }

  function choose(letter) {
    if (picked) return
    setPicked(letter)
    const correct = letter.id === q.target.id
    setScore((s) => ({ right: s.right + (correct ? 1 : 0), total: s.total + 1 }))
    if (correct) {
      setAdded(enrollItem(q.target.id, 'letter'))
    } else {
      recordMistake({ itemId: q.target.id, tag: 'letter-sound' })
    }
  }

  if (!q) {
    return (
      <div className="card alphabet-practice">
        <p>
          听一个字母音（这个字母单独发的音，不是字母名），从 4 个字母里选出它。
        </p>
        {silent ? (
          <NoVoiceNotice what="听音选字母" />
        ) : (
          <button type="button" className="btn btn--primary" onClick={nextQuestion}>
            开始练习
          </button>
        )}
      </div>
    )
  }

  const { target, options } = q
  const correct = picked && picked.id === target.id

  return (
    <div className="card alphabet-practice">
      <div className="alphabet-practice__top">
        <AudioButton
          audio={target.audioSound}
          text={target.example?.en}
          slow
          label="再听一遍"
          fallbackNote="例词代读"
        />
        <span className="muted mono alphabet-practice__score" aria-live="polite">
          {score.right} / {score.total}
        </span>
      </div>

      <p className="muted alphabet-practice__prompt">
        {letterSoundPrompt(target, hasRecording(target.audioSound))}
      </p>

      <div
        className="alphabet-practice__options"
        role="group"
        aria-label="选一个字母"
        ref={optionsRef}
        tabIndex={-1}
      >
        {options.map((l) => {
          let state = ''
          if (picked) {
            if (l.id === target.id) state = 'is-right'
            else if (l.id === picked.id) state = 'is-wrong'
          }
          return (
            <button
              key={l.id}
              type="button"
              className={`alphabet-option ${state}`}
              onClick={() => choose(l)}
              aria-disabled={Boolean(picked)}
              aria-label={`字母 ${l.upper}`}
            >
              {l.upper}
              {l.lower}
            </button>
          )
        })}
      </div>

      <div aria-live="polite">
        {picked && correct && (
          <div className="feedback feedback--ok">
            对，是 {target.upper}
            {target.lower}，字母音 <span className="ipa">{target.sound}</span>，例词 {target.example?.en}。
            {added && '已加入复习。'}
          </div>
        )}
        {picked && !correct && (
          <div className="feedback feedback--bad">
            再听一遍：这是 {target.lower} 的音 <span className="ipa">{target.sound}</span>
            ，例词 {target.example?.en}。你选的 {picked.lower} 读{' '}
            <span className="ipa">{picked.sound}</span>。
          </div>
        )}
      </div>

      {picked && (
        <div className="btn-row">
          {!correct && (
            <button type="button" className="btn" onClick={() => playLetterSound(picked)}>
              听听 {picked.lower} 的音
            </button>
          )}
          <button type="button" className="btn btn--primary" onClick={nextQuestion}>
            下一题
            <IconArrow width={16} height={16} />
          </button>
        </div>
      )}
    </div>
  )
}
