import { useEffect, useRef, useState } from 'react'
import AudioButton from '../components/AudioButton'
import CapabilityNotice from '../components/CapabilityNotice'
import PageHero from '../components/PageHero'
import RecordCompare from '../components/RecordCompare'
import { playAudio, stopAll } from '../lib/audio'
import { useCanSpeak } from '../lib/capability'
import { update, useStore } from '../lib/storage'
import './Me.css'

/*
 * 我的名片 (#/me): the learner fills in a few facts in English and gets a short
 * self-introduction that only uses S1 unit 1 grammar:
 *   I'm …. / I'm from …. / I live in …. / I'm a/an …. / This is my …. / I like ….
 */

const FIELDS = [
  {
    key: 'name',
    label: '名字',
    placeholder: 'Lee',
    hint: '英文名或拼音都可以，比如 Lee、Wang Fang。',
    autoCapitalize: 'words',
  },
  {
    key: 'from',
    label: '来自哪个国家',
    placeholder: 'China',
    hint: '比如 China、Canada。',
    options: ['China', 'the US', 'the UK', 'Canada'],
    autoCapitalize: 'words',
  },
  {
    key: 'city',
    label: '住在哪个城市',
    placeholder: 'Shanghai',
    hint: '用拼音写，比如 Beijing、Chengdu。',
    autoCapitalize: 'words',
  },
  {
    key: 'job',
    label: '职业',
    placeholder: 'teacher',
    hint: '只写职业，不用写 a 或 an，网站会自动加上。',
    options: ['teacher', 'engineer', 'doctor', 'nurse', 'artist', 'student', 'driver', 'manager'],
  },
  {
    key: 'family',
    label: '介绍一位家人',
    placeholder: 'mother',
    hint: '像给别人看照片那样介绍，比如 mother、son，会写成 This is my mother.',
    options: ['mother', 'father', 'brother', 'sister', 'wife', 'husband', 'son', 'daughter', 'family'],
  },
  {
    key: 'like',
    label: '喜欢什么',
    placeholder: 'music',
    hint: '一个爱好或一样东西，比如 music、tea、football。',
    options: ['music', 'tea', 'coffee', 'books', 'movies', 'football', 'cooking'],
  },
]

/* ---------- building the introduction ---------- */

const COUNTRIES = {
  china: ['China', '中国'],
  'the us': ['the US', '美国'],
  us: ['the US', '美国'],
  usa: ['the US', '美国'],
  'the usa': ['the US', '美国'],
  america: ['the US', '美国'],
  'the united states': ['the US', '美国'],
  'united states': ['the US', '美国'],
  'the uk': ['the UK', '英国'],
  uk: ['the UK', '英国'],
  'united kingdom': ['the UK', '英国'],
  'the united kingdom': ['the UK', '英国'],
  canada: ['Canada', '加拿大'],
}

const ZH = {
  teacher: '老师',
  engineer: '工程师',
  doctor: '医生',
  nurse: '护士',
  artist: '艺术家',
  student: '学生',
  driver: '司机',
  manager: '经理',
  mother: '妈妈',
  mom: '妈妈',
  father: '爸爸',
  dad: '爸爸',
  brother: '哥哥（或弟弟）',
  sister: '姐姐（或妹妹）',
  wife: '妻子',
  husband: '丈夫',
  son: '儿子',
  daughter: '女儿',
  family: '家人',
  parents: '父母',
  friend: '朋友',
  music: '音乐',
  tea: '茶',
  coffee: '咖啡',
  books: '书',
  movies: '电影',
  football: '足球',
  cooking: '做饭',
  reading: '读书',
  running: '跑步',
}

// Words that keep their capital letter inside a sentence.
const PROPER = new Set(['English', 'Chinese', 'American', 'Canadian', 'British', 'I'])
// Plural family words: "These are my parents." reads better than "This is my parents."
const PLURAL_FAMILY = new Set(['parents', 'kids', 'children', 'sons', 'daughters', 'brothers', 'sisters', 'grandparents'])

const hasCjk = (v) => /[　-〿㐀-鿿＀-￯]/.test(v || '')

/** Trim, collapse spaces, drop trailing punctuation. Chinese input counts as empty (the field asks for English). */
function clean(v) {
  if (hasCjk(v)) return ''
  return String(v || '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[.!?,;:。！？，；：]+$/, '')
    .trim()
}

const titleCase = (v) => v.replace(/(^|[\s-])([a-z])/g, (m, sep, c) => sep + c.toUpperCase())

/** Lower-case the first word unless it is a proper word (English teacher stays capitalised). */
function lowerFirst(v) {
  const [first, ...rest] = v.split(' ')
  if (PROPER.has(first) || (first.length > 1 && first === first.toUpperCase())) return v
  return [first.toLowerCase(), ...rest].join(' ')
}

/** a or an, by sound for the common exceptions (an hour, a university). */
function article(word) {
  const w = word.toLowerCase()
  if (/^(hour|honest|honou?r|heir)/.test(w)) return 'an'
  if (/^(uni|use|usu|uti|eu|one|once|ewe)/.test(w)) return 'a'
  if (/^[aeiou]/.test(w)) return 'an'
  return 'a'
}

function stripLead(v, re) {
  return v.replace(re, '').trim()
}

/** @returns {{en: string, zh: string}[]} sentences of the introduction for the filled fields */
function buildIntro(profile = {}) {
  const lines = []
  const name = clean(profile.name)
  const from = clean(profile.from)
  const city = clean(profile.city)
  const job = stripLead(clean(profile.job), /^(i'?m|i am)\s+/i)
  const family = stripLead(clean(profile.family), /^(this is|these are)\s+/i)
  const like = stripLead(clean(profile.like), /^i\s+like\s+/i)

  if (name) {
    const n = titleCase(stripLead(name, /^(i'?m|i am|my name is)\s+/i))
    if (n) lines.push({ en: `Hi, I'm ${n}.`, zh: `你好，我是 ${n}。` })
  }
  if (from) {
    const known = COUNTRIES[stripLead(from, /^(i'?m\s+)?from\s+/i).toLowerCase()]
    const place = known ? known[0] : titleCase(stripLead(from, /^(i'?m\s+)?from\s+/i))
    if (place) lines.push({ en: `I'm from ${place}.`, zh: `我来自${known ? known[1] : ` ${place}`}。` })
  }
  if (city) {
    const c = titleCase(stripLead(city, /^(i\s+)?live\s+in\s+/i))
    if (c) lines.push({ en: `I live in ${c}.`, zh: `我住在 ${c}。` })
  }
  if (job) {
    const j = lowerFirst(stripLead(job, /^(a|an)\s+/i))
    if (j) {
      const zh = ZH[j.toLowerCase()]
      lines.push({ en: `I'm ${article(j)} ${j}.`, zh: zh ? `我是${zh}。` : `我是 ${j}。` })
    }
  }
  if (family) {
    const f = lowerFirst(stripLead(family, /^my\s+/i))
    if (f) {
      const zh = ZH[f.toLowerCase()]
      const plural = PLURAL_FAMILY.has(f.toLowerCase())
      lines.push({
        en: `${plural ? 'These are' : 'This is'} my ${f}.`,
        zh: zh ? `这是我的${zh}。` : `这是我的 ${f}。`,
      })
    }
  }
  if (like) {
    const l = lowerFirst(like)
    const zh = ZH[l.toLowerCase()]
    lines.push({ en: `I like ${l}.`, zh: zh ? `我喜欢${zh}。` : `我喜欢 ${l}。` })
  }
  if (lines.length) lines.push({ en: 'Nice to meet you.', zh: '很高兴认识你。' })
  return lines
}

const SAMPLE = buildIntro({
  name: 'Lee',
  from: 'China',
  city: 'Shanghai',
  job: 'engineer',
  family: 'daughter',
  like: 'tea',
})

/* ---------- copy ---------- */

async function copyText(text) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    /* fall through to the old way */
  }
  try {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.setAttribute('readonly', '')
    ta.style.position = 'fixed'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(ta)
    return ok
  } catch {
    return false
  }
}

/* ---------- page ---------- */

export default function Me() {
  const [profile] = useStore((s) => s.settings.profile || {})
  const canSpeak = useCanSpeak()
  const [active, setActive] = useState(-1) // sentence being read in 逐句播放
  const [copyMsg, setCopyMsg] = useState('')
  const [practice, setPractice] = useState(0) // sentence index, or 'all'
  const tokenRef = useRef(0)

  const mine = buildIntro(profile)
  const isSample = mine.length === 0
  const lines = isSample ? SAMPLE : mine
  const paragraph = lines.map((l) => l.en).join(' ')
  const filled = FIELDS.filter((f) => clean(profile[f.key])).length
  const missing = FIELDS.length - filled
  const practiceIndex = practice === 'all' ? 'all' : Math.min(practice, lines.length - 1)
  const practiceText = practiceIndex === 'all' ? paragraph : lines[practiceIndex]?.en || ''

  // Stop reading when leaving the page.
  useEffect(
    () => () => {
      tokenRef.current += 1
      stopAll()
    },
    [],
  )

  function setField(key, value) {
    update((s) => {
      s.settings.profile = { ...(s.settings.profile || {}), [key]: value.slice(0, 60) }
    })
  }

  function stopReading() {
    tokenRef.current += 1
    stopAll()
    setActive(-1)
  }

  async function readAll() {
    if (active !== -1) {
      stopReading()
      return
    }
    tokenRef.current += 1
    const token = tokenRef.current
    for (let i = 0; i < lines.length; i += 1) {
      setActive(i)
      const used = await playAudio({ fallbackText: lines[i].en })
      if (token !== tokenRef.current) return
      if (used === 'none') break
      await new Promise((r) => setTimeout(r, 350))
      if (token !== tokenRef.current) return
    }
    setActive(-1)
  }

  async function onCopy() {
    const ok = await copyText(paragraph)
    setCopyMsg(ok ? '已复制英文自我介绍。' : '复制没成功。可以长按上面的英文，手动选择复制。')
  }

  return (
    <>
      <PageHero
        eyebrow="About me"
        title="我的名片"
        lead="用英文填几项关于你的信息，网站会写一段自我介绍。可以逐句听、跟着读，也可以复制下来用。"
      />

      <div className="container me">
        <section className="section me-section" aria-labelledby="me-form-title">
          <div className="section__head">
            <h2 className="section__title" id="me-form-title">
              关于你
            </h2>
            <span className="muted me-saved">填写后自动保存在这台设备上</span>
          </div>
          <form className="card me-form" onSubmit={(e) => e.preventDefault()}>
            {FIELDS.map((f) => {
              const value = profile[f.key] || ''
              const cjk = hasCjk(value)
              const id = `me-${f.key}`
              return (
                <div className="me-field" key={f.key}>
                  <label className="me-field__label" htmlFor={id}>
                    {f.label}
                  </label>
                  <input
                    id={id}
                    className="me-field__input"
                    type="text"
                    lang="en"
                    value={value}
                    placeholder={f.placeholder}
                    maxLength={60}
                    autoComplete="off"
                    autoCorrect="off"
                    autoCapitalize={f.autoCapitalize || 'off'}
                    spellCheck={false}
                    enterKeyHint="next"
                    list={f.options ? `${id}-options` : undefined}
                    aria-describedby={`${id}-hint`}
                    aria-invalid={cjk || undefined}
                    onChange={(e) => setField(f.key, e.target.value)}
                  />
                  {f.options && (
                    <datalist id={`${id}-options`}>
                      {f.options.map((o) => (
                        <option key={o} value={o} />
                      ))}
                    </datalist>
                  )}
                  <p className={`me-field__hint ${cjk ? 'me-field__hint--warn' : ''}`} id={`${id}-hint`}>
                    {cjk ? `请用英文字母填写，比如 ${f.placeholder}。` : f.hint}
                  </p>
                </div>
              )
            })}
          </form>
        </section>

        <section className="section me-section" aria-labelledby="me-intro-title">
          <div className="section__head">
            <h2 className="section__title" id="me-intro-title">
              我的自我介绍
            </h2>
            {isSample && <span className="chip chip--accent">示例</span>}
          </div>

          <div className="card me-intro">
            {isSample ? (
              <p className="me-intro__note muted">这是一个示例。在上面填好信息，这里会换成你自己的介绍。</p>
            ) : (
              missing > 0 && (
                <p className="me-intro__note muted">再填 {missing} 项，自我介绍会更完整。</p>
              )
            )}

            <ol className="me-intro__lines">
              {lines.map((l, i) => (
                <li
                  key={`${i}-${l.en}`}
                  className={`me-intro__line ${active === i ? 'is-active' : ''}`}
                  aria-current={active === i ? 'true' : undefined}
                >
                  <AudioButton text={l.en} ariaLabel={`播放：${l.en}`} onPlay={stopReading} hideBadge />
                  <span className="me-intro__text">
                    <span className="me-intro__en" lang="en">
                      {l.en}
                    </span>
                    <span className="me-intro__zh">{l.zh}</span>
                  </span>
                </li>
              ))}
            </ol>

            <div className="btn-row me-intro__actions">
              <button type="button" className="btn btn--primary me-btn" onClick={readAll} disabled={canSpeak === false}>
                {active !== -1 ? '停止' : '逐句播放全部'}
              </button>
              <button type="button" className="btn me-btn" onClick={onCopy}>
                复制英文
              </button>
            </div>
            {canSpeak === false && (
              <p className="me-intro__note muted">
                这台设备没有英语发音，暂时听不到朗读。推荐用 iPhone 的 Safari 或电脑上的 Edge。
              </p>
            )}
            <p className="me-intro__copy" role="status">
              {copyMsg}
            </p>
            <p className="me-intro__grammar muted">
              用到的句型：I&apos;m … / I&apos;m from … / I live in … / I&apos;m a(an) … / This is my … / I like …。职业前面要加
              a 或 an：元音开头用 an（an engineer），其他用 a（a teacher）。
            </p>
          </div>
        </section>

        <section className="section me-section" aria-labelledby="me-practice-title">
          <div className="section__head">
            <h2 className="section__title" id="me-practice-title">
              跟读练习
            </h2>
          </div>
          <p className="me-practice__lead">
            一次练一句。选一句，先听原音，再录下自己读的，交替播放对比。熟了以后再试整段。
          </p>
          <div className="me-practice__picks" role="group" aria-label="选择要跟读的句子">
            {lines.map((l, i) => (
              <button
                key={`${i}-${l.en}`}
                type="button"
                className={`me-pick ${practiceIndex === i ? 'is-on' : ''}`}
                aria-pressed={practiceIndex === i}
                onClick={() => setPractice(i)}
                lang="en"
              >
                {l.en}
              </button>
            ))}
            <button
              type="button"
              className={`me-pick me-pick--all ${practiceIndex === 'all' ? 'is-on' : ''}`}
              aria-pressed={practiceIndex === 'all'}
              onClick={() => setPractice('all')}
            >
              整段（最长 15 秒）
            </button>
          </div>
          <div className="me-practice__record">
            <p className="me-practice__target" lang="en">
              {practiceText}
            </p>
            <RecordCompare
              key={practiceText}
              text={practiceText}
              storageKey={isSample ? undefined : `me-intro:${practiceIndex}`}
            />
          </div>
        </section>

        <section className="section me-section" aria-labelledby="me-device-title">
          <details className="card me-device">
            <summary className="me-device__summary" id="me-device-title">
              这台设备能做什么（发音、录音、语音识别）
            </summary>
            <div className="me-device__body">
              <CapabilityNotice detail />
            </div>
          </details>
        </section>
      </div>
    </>
  )
}
