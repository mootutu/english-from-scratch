import { itemById } from '../../content'
import AudioButton from '../AudioButton'
import IpaText from '../IpaText'

const POS_ZH = { n: '名词', v: '动词', adj: '形容词', adv: '副词', pron: '代词', prep: '介词', conj: '连词', num: '数词', det: '限定词', int: '感叹词', aux: '助动词' }

/** New words (lx_) and chunks (ch_) of one lesson day, as study cards. */
export default function ItemCards({ ids = [] }) {
  const items = ids.map((id) => ({ id, ...itemById(id) })).filter((x) => x.item)
  if (!items.length) return <p className="muted">这一天没有新词。</p>
  return (
    <ul className="lesson-items">
      {items.map(({ id, kind, item }) => (
        <li key={id} className={`card lesson-item ${kind === 'chunk' ? 'lesson-item--chunk' : ''}`}>
          <div className="lesson-item__head">
            <span className="chip">{kind === 'chunk' ? '语块' : POS_ZH[item.pos] || '单词'}</span>
          </div>
          <p className="lesson-item__en" lang="en">
            {item.en}
          </p>
          {kind === 'lex' && <IpaText ipa={item.ipa} ipaAlt={item.ipaAlt} className="lesson-item__ipa" />}
          <p className="lesson-item__zh">{item.zh}</p>
          {item.noteZh && <p className="muted lesson-item__note">{item.noteZh}</p>}
          <div className="lesson-item__audio">
            <AudioButton audio={item.audio} text={item.say || item.en} slow ariaLabel={`播放 ${item.en}`} />
          </div>
        </li>
      ))}
    </ul>
  )
}
