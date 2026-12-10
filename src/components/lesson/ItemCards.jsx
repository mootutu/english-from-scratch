import { itemById } from '../../content'
import { irrPastSound } from '../../lib/srs'
import AudioButton from '../AudioButton'
import IpaText from '../IpaText'

const POS_ZH = { n: '名词', v: '动词', adj: '形容词', adv: '副词', pron: '代词', prep: '介词', conj: '连词', num: '数词', det: '限定词', int: '感叹词', aux: '助动词', phrase: '短语' }

/**
 * An irregular verb (iv_, S2 U4–U7): base → past, both with sound, plus its example sentence.
 * The past button plays the past form's own sound (srs.irrPastSound: read → /red/ never plays the
 * base recording); the example is read with example.say when TTS would misread it.
 */
function IrregularCard({ item }) {
  const past = irrPastSound(item)
  const exampleSay = item.example?.say || item.example?.en
  return (
    <li className="card lesson-item lesson-item--irr">
      <div className="lesson-item__head">
        <span className="chip chip--accent">不规则动词</span>
      </div>
      <p className="lesson-item__en lesson-item__irr" lang="en">
        <span>{item.base}</span>
        <span className="lesson-item__arrow" aria-hidden="true">
          →
        </span>
        <span className="sr-only">过去式</span>
        <span className="lesson-item__past">{item.past}</span>
      </p>
      <p className="lesson-item__ipas">
        <IpaText ipa={item.ipaBase} ipaAlt={item.ipaBaseAlt} className="lesson-item__ipa" />
        {(item.ipaPast || item.ipaPastAlt) && <span aria-hidden="true">→</span>}
        <IpaText ipa={item.ipaPast} ipaAlt={item.ipaPastAlt} className="lesson-item__ipa" />
      </p>
      <p className="lesson-item__zh">{item.zh}</p>
      {item.groupZh && <p className="muted lesson-item__note">{item.groupZh}</p>}
      {item.example?.en && (
        <p className="lesson-item__example">
          <span lang="en">{item.example.en}</span>
          {item.example.zh && <span className="muted"> {item.example.zh}</span>}
        </p>
      )}
      <div className="lesson-item__audio lesson-item__audio--pair">
        <AudioButton audio={item.audio} text={item.say || item.base} slow label="原形" ariaLabel={`播放原形 ${item.base}`} />
        <AudioButton audio={past.audio} text={past.say} slow label="过去式" ariaLabel={`播放过去式 ${item.past}`} />
        {exampleSay && <AudioButton text={exampleSay} label="例句" ariaLabel={`播放例句 ${item.example.en}`} />}
      </div>
    </li>
  )
}

/** New words (lx_), chunks (ch_) and irregular verbs (iv_) of one lesson day, as study cards. */
export default function ItemCards({ ids = [] }) {
  const items = ids.map((id) => ({ id, ...itemById(id) })).filter((x) => x.item)
  if (!items.length) return <p className="muted">这一天没有新词。</p>
  return (
    <ul className="lesson-items">
      {items.map(({ id, kind, item }) => {
        if (kind === 'irr') return <IrregularCard key={id} item={item} />
        const forms = kind === 'lex' && Array.isArray(item.forms) ? item.forms.filter(Boolean) : []
        return (
          <li key={id} className={`card lesson-item ${kind === 'chunk' ? 'lesson-item--chunk' : ''}`}>
            <div className="lesson-item__head">
              <span className="chip">{kind === 'chunk' ? '语块' : POS_ZH[item.pos] || '单词'}</span>
            </div>
            <p className="lesson-item__en" lang="en">
              {item.en}
            </p>
            {kind === 'lex' && <IpaText ipa={item.ipa} ipaAlt={item.ipaAlt} className="lesson-item__ipa" />}
            <p className="lesson-item__zh">{item.zh}</p>
            {forms.length > 0 && (
              <p className="muted lesson-item__note">
                变化形式：<span lang="en">{forms.join(', ')}</span>
              </p>
            )}
            {item.noteZh && <p className="muted lesson-item__note">{item.noteZh}</p>}
            <div className="lesson-item__audio">
              <AudioButton audio={item.audio} text={item.say || item.en} slow ariaLabel={`播放 ${item.en}`} />
            </div>
          </li>
        )
      })}
    </ul>
  )
}
