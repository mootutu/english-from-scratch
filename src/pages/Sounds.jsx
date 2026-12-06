import { Link } from 'react-router-dom'
import AudioButton from '../components/AudioButton'
import IpaText from '../components/IpaText'
import PageHero from '../components/PageHero'
import { letters, phonemes } from '../content'
import { phonemeAudioKind } from '../lib/phonics'
import { update, useStore } from '../lib/storage'
import './Sounds.css'

const KIND = {
  isolated: { label: '单音录音', chip: 'chip--ok' },
  'ipa-sample': { label: 'IPA 示范音', chip: '' },
  example: { label: '例词代读', chip: '' },
}

const ACCENTS = [
  { value: 'us', label: '美式' },
  { value: 'uk', label: '英式' },
]

const lettersBySound = letters.reduce((acc, l) => {
  ;(acc[l.soundPhonemeId] ??= []).push(l.lower)
  return acc
}, {})

function SoundCard({ ph, accent }) {
  const kind = phonemeAudioKind(ph)
  const spelled = lettersBySound[ph.id]
  // The variant not currently shown, so both are visible when US and UK differ.
  const other = ph.ipaAlt && ph.ipaAlt !== ph.ipa ? (accent === 'uk' ? { tag: '美', ipa: ph.ipa } : { tag: '英', ipa: ph.ipaAlt }) : null
  return (
    <li className="card sounds-card">
      <div className="sounds-card__top">
        <span className="sounds-card__ipas">
          <IpaText ipa={ph.ipa} ipaAlt={ph.ipaAlt} className="sounds-card__ipa" />
          {other && (
            <span className="sounds-card__alt">
              <span aria-hidden="true">{other.tag}</span>
              <span className="sr-only">{other.tag === '英' ? '英式' : '美式'}</span>{' '}
              <span className="ipa">{other.ipa}</span>
            </span>
          )}
        </span>
        <AudioButton
          audio={kind === 'example' ? undefined : ph.audio}
          text={ph.example}
          ariaLabel={kind === 'example' ? `播放例词 ${ph.example}` : `播放 ${ph.ipa}`}
          hideBadge
        />
      </div>
      <p className="sounds-card__example">
        <span lang="en">{ph.example}</span>
        {spelled && <span className="muted"> · 字母 {spelled.join(' / ')}</span>}
      </p>
      <span className={`chip ${KIND[kind].chip}`}>{KIND[kind].label}</span>
    </li>
  )
}

export default function Sounds() {
  const [accent] = useStore((s) => s.settings.accent)
  const differ = phonemes.filter((p) => p.ipaAlt && p.ipaAlt !== p.ipa).length
  const vowels = phonemes.filter((p) => p.type === 'vowel')
  const consonants = phonemes.filter((p) => p.type !== 'vowel')
  const counts = phonemes.reduce((acc, p) => ((acc[phonemeAudioKind(p)] += 1), acc), { isolated: 0, 'ipa-sample': 0, example: 0 })

  return (
    <>
      <PageHero
        eyebrow="STAGE 0 · SOUNDS"
        title="Sounds"
        titleZh="单音试听"
        lead="每个音单独发出来。拼读和拼写题里点字母块时，标着「单音录音」的音就是你听到的声音；/θ/、/ð/、/ŋ/ 暂时只有 IPA 示范音，拼写题会播放示范音，拼读时只高亮。注意它们是「音」，不是字母名：c 发 /k/，不读 see。"
      >
        <p className="muted sounds-summary">
          {counts.isolated} 个是美式单音录音，{counts['ipa-sample']} 个暂用 IPA 示范音，{counts.example} 个还没有录音、用例词代读。
          来源见 <Link to="/settings" className="text-link">设置 · 关于</Link>。
        </p>
        <div className="sounds-accent">
          <span className="sounds-accent__label" id="sounds-accent-label">
            音标口音
          </span>
          <div className="segmented sounds-accent__seg" role="group" aria-labelledby="sounds-accent-label">
            {ACCENTS.map((a) => (
              <button
                key={a.value}
                type="button"
                aria-pressed={(accent || 'us') === a.value}
                onClick={() =>
                  update((s) => {
                    s.settings.accent = a.value
                  })
                }
              >
                {a.label}
              </button>
            ))}
          </div>
        </div>
        <p className="muted sounds-accent__hint">
          全站以美式为准。切到英式时，音标换成英式写法（这里有 {differ} 个音不同，标着「美 / 英」的是另一种口音），自动选择的声音也会优先用英式；录音仍是美式。设置页里也能改。
        </p>
      </PageHero>

      <section className="section container">
        <div className="section__head">
          <h2 className="section__title">元音</h2>
        </div>
        <ul className="sounds-grid">
          {vowels.map((ph) => (
            <SoundCard key={ph.id} ph={ph} accent={accent} />
          ))}
        </ul>
      </section>

      <section className="section container">
        <div className="section__head">
          <h2 className="section__title">辅音</h2>
        </div>
        <ul className="sounds-grid">
          {consonants.map((ph) => (
            <SoundCard key={ph.id} ph={ph} accent={accent} />
          ))}
        </ul>
      </section>
    </>
  )
}
