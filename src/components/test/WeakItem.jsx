// One missed SRS item on a gate / quiz result (letter, word, pair, chunk, S1–S3 word or phrase):
// a play button, the English and its Chinese.
import { itemById } from '../../content'
import AudioButton from '../AudioButton'

function itemLabel(itemId) {
  const { kind, item } = itemById(itemId)
  if (!item) return itemId
  if (kind === 'letter') return `${item.upper} ${item.lower}`
  if (kind === 'pair') return `${item.a.en} / ${item.b.en}`
  return item.en
}

export default function WeakItem({ itemId }) {
  const { kind, item } = itemById(itemId)
  if (!item) return null
  return (
    <li className="test-weak__item">
      {kind === 'letter' && (
        <AudioButton audio={item.audioSound} text={item.example?.en} ariaLabel={`播放字母 ${item.lower} 的音`} />
      )}
      {kind === 'word' && <AudioButton audio={item.audio} text={item.say || item.en} ariaLabel={`播放 ${item.en}`} />}
      {(kind === 'chunk' || kind === 'lex') && (
        <AudioButton audio={item.audio} text={item.say || item.en} ariaLabel={`播放 ${item.en}`} />
      )}
      {kind === 'pair' && (
        <span className="test-weak__pair">
          <AudioButton audio={item.a.audio} text={item.a.en} ariaLabel={`播放 ${item.a.en}`} />
          <AudioButton audio={item.b.audio} text={item.b.en} ariaLabel={`播放 ${item.b.en}`} />
        </span>
      )}
      <span className="test-weak__label" lang="en">
        {itemLabel(itemId)}
      </span>
      <span className="muted test-weak__zh">
        {kind === 'pair' ? item.focusZh : kind === 'letter' ? item.sound : item.zh}
      </span>
    </li>
  )
}
