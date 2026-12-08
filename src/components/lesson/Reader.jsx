import { useState } from 'react'
import { hasRecording, playAudio } from '../../lib/audio'
import { useCanSpeak } from '../../lib/capability'
import { lessonReaderScaffoldMode } from '../../lib/scaffold'
import { IconSpeaker } from '../Icons'
import SilentNote from './SilentNote'
import usePlaySequence from './usePlaySequence'

/**
 * Short lesson reader (C 日): tap a sentence to hear it, play the whole text, show / hide Chinese.
 * Whether the Chinese starts shown follows the 中文支架 setting (lib/scaffold.js lessonReaderScaffoldMode): under
 * 'auto' it starts hidden in every stage (a read-first exercise: 先不看中文读一遍); 一直显示中文 shows it, 中文默认收起
 * hides it. The toggle shows / hides it under each sentence either way.
 * Props: reader {titleEn, titleZh, sentences:[{en, zh, say?, audio?}]}, stage? (1, 2 or 3; changes the tip)
 */
export default function Reader({ reader, stage = 1 }) {
  const sentences = reader?.sentences || []
  const [zhFirst] = useState(() => lessonReaderScaffoldMode(stage) === 'zh')
  const [showZh, setShowZh] = useState(zhFirst)
  const canSpeak = useCanSpeak()
  const seq = usePlaySequence()
  const silent = canSpeak === false && !sentences.some((s) => hasRecording(s.audio))

  const playOne = (i) => playAudio({ audio: sentences[i].audio, fallbackText: sentences[i].say || sentences[i].en })

  if (!sentences.length) return <p className="muted">这一课没有读物。</p>

  return (
    <div className="lesson-reader">
      <div className="lesson-reader__titles">
        <h3 className="lesson-reader__title" lang="en">
          {reader.titleEn}
        </h3>
        {reader.titleZh && <p className="muted lesson-reader__title-zh">{reader.titleZh}</p>}
      </div>

      <div className="btn-row lesson-reader__controls">
        {!silent && (
          <button
            type="button"
            className="btn btn--primary btn--sm"
            onClick={() => (seq.running ? seq.stop() : seq.run(sentences.length, playOne, { gap: 350 }))}
          >
            <IconSpeaker width={16} height={16} />
            {seq.running ? '停止' : '全文朗读'}
          </button>
        )}
        <button type="button" className="btn btn--sm" aria-pressed={showZh} onClick={() => setShowZh((v) => !v)}>
          {showZh ? '隐藏中文' : '显示中文'}
        </button>
      </div>
      {silent && <SilentNote what="读物" then="先自己读一遍，再打开中文对一对意思。" />}

      <ol className="lesson-reader__text">
        {sentences.map((s, i) => (
          <li key={i} className={`lesson-reader__sent ${seq.current === i ? 'is-current' : ''}`}>
            <button
              type="button"
              className="lesson-reader__btn"
              onClick={() => seq.playSingle(i, playOne)}
              disabled={silent}
              aria-label={silent ? undefined : `播放：${s.en}`}
            >
              <span lang="en" className="lesson-reader__en">
                {s.en}
              </span>
            </button>
            {showZh && <span className="lesson-reader__zh">{s.zh}</span>}
          </li>
        ))}
      </ol>
      <p className="muted lesson-reader__tip">
        {zhFirst
          ? '点任意一句单独听。想多练读懂英文，可以先点「隐藏中文」，只看英文读一遍。'
          : stage >= 2
            ? '点任意一句单独听。先只看英文读一遍，猜一猜意思；实在读不懂的地方，再打开中文看一眼。'
            : '点任意一句单独听。先不看中文读一遍，再打开中文核对。'}
      </p>
    </div>
  )
}
