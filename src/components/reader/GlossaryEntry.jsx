import { readerWordId } from '../../lib/readers'
import AudioButton from '../AudioButton'
import AddToReview from './AddToReview'

/** Recorded word audio follows the lexicon convention words/<en>.mp3; anything else falls back to TTS. */
const audioFor = (en) => (/^[A-Za-z'-]+$/.test(en || '') ? `words/${en}.mp3` : null)

/**
 * One glossary word: English, IPA, Chinese, an optional note, a play button and 加入复习
 * (the word becomes an rw_ SRS item only when the learner asks).
 * Props: entry { en, zh, ipa, noteZh? }, onPlay (e.g. stop the play-all sequence), as ('div' | 'li')
 */
export default function GlossaryEntry({ entry, onPlay, as: Tag = 'div' }) {
  return (
    <Tag className="reader-gloss">
      <div className="reader-gloss__head">
        <span className="reader-gloss__en" lang="en">
          {entry.en}
        </span>
        {entry.ipa && <span className="ipa reader-gloss__ipa">{entry.ipa}</span>}
        <AudioButton
          audio={audioFor(entry.en)}
          text={entry.en}
          ariaLabel={`播放 ${entry.en}`}
          onPlay={onPlay}
          hideBadge
        />
        <span className="reader-gloss__add">
          <AddToReview itemId={readerWordId(entry.en)} en={entry.en} />
        </span>
      </div>
      <p className="reader-gloss__zh">{entry.zh}</p>
      {entry.noteZh && <p className="muted reader-gloss__note">{entry.noteZh}</p>}
    </Tag>
  )
}
