import { useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import AudioButton from '../components/AudioButton'
import IpaText from '../components/IpaText'
import PageHero from '../components/PageHero'
import { hasPregeneratedSpeech, hasRecordedWords } from '../lib/audio'
import { downloadBackup, downloadUnreadable, importData, parseBackup } from '../lib/backup'
import { clear as clearRecordings } from '../lib/recordings'
import { SCAFFOLD_OPTIONS, scaffoldSetting } from '../lib/scaffold'
import { englishVoices, hasSpeech, loadVoices, subscribeVoices } from '../lib/speech'
import { requestPersistence, resetAll, unreadableKeys, update, useStore } from '../lib/storage'
import './Settings.css'

const RATES = [
  { value: 0.6, label: '慢 0.6×' },
  { value: 0.8, label: '中 0.8×' },
  { value: 1.0, label: '常速 1.0×' },
]
const GOALS = [30, 45, 60]
const ACCENTS = [
  { value: 'us', label: '美式' },
  { value: 'uk', label: '英式' },
]
const SAMPLE = 'Hello. Nice to meet you. Sorry? Again, please.'
const REPO = 'https://github.com/mootutu/english-from-scratch'

function formatDateTime(iso) {
  if (!iso) return null
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return null
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function Segmented({ label, options, value, onChange }) {
  return (
    <div className="segmented settings-seg" role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

function Row({ title, hint, children }) {
  return (
    <div className="settings-row">
      <div className="settings-row__text">
        <div className="settings-row__title">{title}</div>
        {hint && <div className="settings-row__hint">{hint}</div>}
      </div>
      <div className="settings-row__control">{children}</div>
    </div>
  )
}

function VoiceSection({ settings }) {
  const [voices, setVoices] = useState(null)

  useEffect(() => {
    let alive = true
    loadVoices().then((all) => {
      if (alive) setVoices(englishVoices(all))
    })
    // Voices can arrive after the first check gave up (slow Android start).
    const unsubscribe = subscribeVoices((all) => {
      if (alive) setVoices(englishVoices(all))
    })
    return () => {
      alive = false
      unsubscribe()
    }
  }, [])

  const set = (key, value) =>
    update((s) => {
      s.settings[key] = value
    })

  const savedMissing =
    settings.voiceURI && voices && !voices.some((v) => v.voiceURI === settings.voiceURI)

  return (
    <section className="section" aria-labelledby="settings-voice">
      <div className="section__head">
        <h2 className="section__title" id="settings-voice">
          发音
        </h2>
      </div>
      <div className="card settings-card">
        <Row
          title="朗读声音"
          hint={
            !hasSpeech()
              ? '这个浏览器不支持朗读。'
              : voices === null
                ? '正在读取设备上的声音…'
                : voices.length === 0
                  ? `这台设备上没有英语声音。${hasPregeneratedSpeech ? '单词和语块有录音，可以照常播放；' : hasRecordedWords ? '单词和对立词有录音，可以照常播放；语块、字母名和慢速拼读' : '没有录音的单词和句子'}${hasPregeneratedSpeech ? '字母名和慢速拼读仍然需要语音合成。' : '会无法播放。'}推荐用 iPhone 的 Safari 或电脑上的 Edge；安卓手机可以在系统设置里安装「英语（美国）」语音包。`
                  : savedMissing
                    ? '之前选的声音在这台设备上找不到，已改为自动选择。'
                    : `设备上有 ${voices.length} 个英语声音。自动选择会挑一个本地的美式或英式声音。`
          }
        >
          <select
            className="settings-select"
            value={savedMissing ? '' : settings.voiceURI || ''}
            onChange={(e) => set('voiceURI', e.target.value || null)}
            disabled={!voices || voices.length === 0}
            aria-label="朗读声音"
          >
            <option value="">自动选择</option>
            {(voices || []).map((v) => (
              <option key={v.voiceURI} value={v.voiceURI}>
                {v.name} ({v.lang})
              </option>
            ))}
          </select>
        </Row>

        <Row
          title="口音"
          hint={
            <>
              影响音标显示和自动选择的声音。全站以美式为准，例：hot{' '}
              <IpaText ipa="/hɑːt/" ipaAlt="/hɒt/" />
            </>
          }
        >
          <Segmented label="口音" options={ACCENTS} value={settings.accent} onChange={(v) => set('accent', v)} />
        </Row>

        <Row title="默认语速" hint="刚开始建议用 0.8×，听不清时随时点慢速按钮。">
          <div className="settings-rate">
            <Segmented label="默认语速" options={RATES} value={settings.rate} onChange={(v) => set('rate', v)} />
            <AudioButton text={SAMPLE} rate={settings.rate} label="试听" />
          </div>
        </Row>
      </div>
    </section>
  )
}

/** 中文支架 (lib/scaffold.js): how much Chinese dialogues and readers show at first. */
function ScaffoldSection({ settings }) {
  const name = useId()
  const value = scaffoldSetting(settings)
  const choose = (v) =>
    update((s) => {
      s.settings.scaffold = v
    })

  return (
    <section className="section" aria-labelledby="settings-scaffold">
      <div className="section__head">
        <h2 className="section__title" id="settings-scaffold">
          中文支架
        </h2>
      </div>
      <div className="card settings-card">
        <fieldset className="settings-scaffold" aria-describedby={`${name}-lead`}>
          <legend className="settings-row__title settings-scaffold__legend">对话和读物里的中文</legend>
          <p className="settings-row__hint settings-scaffold__lead" id={`${name}-lead`}>
            决定每次打开时中文是直接显示还是先收起。不管选哪个，都可以随时点按钮展开或收起；题目要求、语法讲解和反馈一直用中文。
          </p>
          <div className="settings-scaffold__options">
            {SCAFFOLD_OPTIONS.map((o) => {
              const id = `${name}-${o.value}`
              return (
                <label
                  key={o.value}
                  className={`settings-scaffold__option ${value === o.value ? 'is-on' : ''}`}
                  htmlFor={id}
                >
                  <input
                    type="radio"
                    id={id}
                    name={`${name}-scaffold`}
                    value={o.value}
                    checked={value === o.value}
                    onChange={() => choose(o.value)}
                    aria-describedby={`${id}-hint`}
                  />
                  <span className="settings-scaffold__text">
                    <span className="settings-scaffold__label">{o.label}</span>
                    <span className="settings-scaffold__hint" id={`${id}-hint`}>
                      {o.hint}
                    </span>
                  </span>
                </label>
              )
            })}
          </div>
        </fieldset>
      </div>
    </section>
  )
}

function DataSection({ settings }) {
  const fileRef = useRef(null)
  const [message, setMessage] = useState(null)
  const [busy, setBusy] = useState(false)
  const [unreadable, setUnreadable] = useState(unreadableKeys)

  async function onExport() {
    setBusy(true)
    setMessage(null)
    try {
      const how = await downloadBackup()
      if (how === 'cancelled') setMessage({ ok: false, text: '已取消，没有保存备份。' })
      else
        setMessage({
          ok: true,
          text: how === 'shared' ? '备份文件已交给分享面板，记得存到「文件」或发给自己。' : '备份文件已下载。',
        })
    } catch {
      setMessage({ ok: false, text: '导出没有成功，请再试一次。' })
    } finally {
      setBusy(false)
    }
  }

  async function onPickFile(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setMessage(null)
    let text
    try {
      text = await file.text()
    } catch {
      setMessage({ ok: false, text: '读不了这个文件，请再选一次。' })
      return
    }
    const check = parseBackup(text)
    if (!check.ok) {
      setMessage({ ok: false, text: check.error })
      return
    }
    const when = formatDateTime(check.exportedAt)
    const sure = window.confirm(
      `要用这份备份${when ? `（${when} 导出）` : ''}替换这台设备上现在的学习记录吗？现在的记录会被覆盖。`,
    )
    if (!sure) return
    const result = importData(text)
    if (!result.ok) setMessage({ ok: false, text: result.error })
  }

  async function onReset() {
    const first = window.confirm('要清空所有学习记录吗？复习卡片、课程进度、打卡记录和你的录音都会删除。')
    if (!first) return
    const second = window.confirm('再确认一次：清空以后无法恢复，除非你有导出的备份。确定清空吗？')
    if (!second) return
    resetAll()
    await clearRecordings().catch(() => false)
    setMessage({ ok: true, text: '学习记录和录音已清空。' })
  }

  const persisted =
    settings.persisted === true
      ? { cls: 'chip chip--ok', text: '已开启长期保存', hint: '浏览器同意不自动清理本站数据。手动清除浏览数据时仍会删除。' }
      : settings.persisted === false
        ? { cls: 'chip', text: '未开启长期保存', hint: '空间不够时，浏览器可能会清理本站数据。建议定期导出备份。' }
        : { cls: 'chip', text: '状态未知', hint: '这个浏览器没有说明会不会清理数据。建议定期导出备份。' }

  const last = formatDateTime(settings.lastBackupAt)

  function onDeleteUnreadable(key) {
    const sure = window.confirm('要删除这份读不出来的旧数据吗？删除后无法恢复。建议先下载保存。')
    if (!sure) return
    try {
      localStorage.removeItem(key)
    } catch {
      /* ignore */
    }
    setUnreadable(unreadableKeys())
  }

  return (
    <section className="section" aria-labelledby="settings-data">
      <div className="section__head">
        <h2 className="section__title" id="settings-data">
          数据与备份
        </h2>
      </div>
      <div className="notice">
        <p>
          数据只存在这台设备的浏览器里，不会上传到任何服务器。换手机、换浏览器或清除浏览数据之前，先导出一份备份；
          到新设备上再导入就能接着学。
        </p>
      </div>
      {unreadable.length > 0 && (
        <div className="notice notice--warn">
          <div>
            <p>
              这台设备上原来的学习记录读不出来（可能已损坏，或来自更新版本的网站），所以现在从头开始记录。旧数据没有删除，另存在浏览器里，
              可以下载下来保存，需要时到 GitHub 反馈问题请人帮忙恢复。
            </p>
            <div className="btn-row">
              {unreadable.map((key, i) => (
                <span key={key} className="settings-inline">
                  <button type="button" className="btn btn--sm" onClick={() => downloadUnreadable(key)}>
                    下载旧数据{unreadable.length > 1 ? ` ${i + 1}` : ''}
                  </button>
                  <button type="button" className="btn btn--ghost btn--sm" onClick={() => onDeleteUnreadable(key)}>
                    删除
                  </button>
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
      <div className="card settings-card">
        <Row title="存储状态" hint={persisted.hint}>
          <div className="settings-inline">
            <span className={persisted.cls}>{persisted.text}</span>
            {settings.persisted !== true && (
              <button type="button" className="btn btn--sm" onClick={() => requestPersistence()}>
                再申请一次
              </button>
            )}
          </div>
        </Row>
        <Row title="上次备份" hint={last ? null : '还没有备份过。'}>
          <span className="mono settings-mono">{last || '—'}</span>
        </Row>
        <div className="settings-actions btn-row">
          <button type="button" className="btn btn--primary" onClick={onExport} disabled={busy}>
            导出备份
          </button>
          <button type="button" className="btn" onClick={() => fileRef.current?.click()}>
            导入备份
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="sr-only"
            tabIndex={-1}
            aria-hidden="true"
            onChange={onPickFile}
          />
        </div>
        {message && (
          <p className={`feedback ${message.ok ? 'feedback--ok' : 'feedback--bad'} settings-msg`} role="status">
            {message.text}
          </p>
        )}
        <div className="settings-danger">
          <div>
            <div className="settings-row__title">清空所有学习记录</div>
            <div className="settings-row__hint">会删除复习卡片、课程进度、听辨记录、打卡天数和保存在这台设备上的录音，设置也会恢复默认。</div>
          </div>
          <button type="button" className="btn settings-danger__btn" onClick={onReset}>
            清空记录
          </button>
        </div>
      </div>
    </section>
  )
}

export default function Settings() {
  const [settings] = useStore((s) => s.settings)

  return (
    <>
      <PageHero eyebrow="Settings" title="设置" lead="声音、语速、中文支架、每日目标，以及学习记录的备份。" />
      <div className="container">
        <div className="reading">
          <VoiceSection settings={settings} />

          <ScaffoldSection settings={settings} />

          <section className="section" aria-labelledby="settings-goal">
            <div className="section__head">
              <h2 className="section__title" id="settings-goal">
                每日目标
              </h2>
            </div>
            <div className="card settings-card">
              <Row
                title="每天学多久"
                hint="到期复习预计超过目标的一半时，会先暂停新课，帮你清掉积压。忙的时候只做复习也算打卡。"
              >
                <Segmented
                  label="每日目标"
                  options={GOALS.map((g) => ({ value: g, label: `${g} 分钟` }))}
                  value={settings.dailyGoalMin}
                  onChange={(v) =>
                    update((s) => {
                      s.settings.dailyGoalMin = v
                    })
                  }
                />
              </Row>
            </div>
          </section>

          <DataSection settings={settings} />

          <section className="section" aria-labelledby="settings-about">
            <div className="section__head">
              <h2 className="section__title" id="settings-about">
                关于
              </h2>
            </div>
            <div className="card settings-card settings-about">
              <p>
                English from Scratch 是一个免费、开源的英语自学网站，写给零基础的中文母语成年人，从 A0 学到 B1。
              </p>
              <p className="muted">
                单词和对立词的录音是 Wikimedia Commons 上的美式英语真人录音（CC BY-SA 等）；字母音和单个音素来自开源识字游戏 Feed the Monster 的美式单音录音（CC BY 4.0）；/θ/、/ð/、/ŋ/、/ə/ 暂用语音学的 IPA 标准音样本（按钮旁标着「IPA 示范音」）。作者和许可证见下方「音频来源与许可证」。没有录音的内容用设备的语音合成朗读。
              </p>
              <ul className="settings-links">
                <li>
                  <a className="text-link" href={REPO} target="_blank" rel="noreferrer">
                    GitHub 仓库
                  </a>
                </li>
                <li>
                  <a className="text-link" href={`${REPO}/blob/main/docs/ROADMAP.md`} target="_blank" rel="noreferrer">
                    学习路线（ROADMAP）
                  </a>
                </li>
                <li>
                  <a className="text-link" href={`${REPO}/blob/main/docs/DESIGN.md`} target="_blank" rel="noreferrer">
                    视觉风格（DESIGN）
                  </a>
                </li>
                <li>
                  <a className="text-link" href={`${REPO}/blob/main/docs/audio-credits.md`} target="_blank" rel="noreferrer">
                    音频来源与许可证
                  </a>
                </li>
                <li>
                  <Link className="text-link" to="/sounds">
                    单音试听
                  </Link>
                </li>
                <li>
                  <a className="text-link" href={`${REPO}/issues`} target="_blank" rel="noreferrer">
                    反馈问题
                  </a>
                </li>
              </ul>
            </div>
          </section>
        </div>
      </div>
    </>
  )
}
