import { useState } from 'react'
import {
  canRecord,
  hasRecognition,
  isChrome,
  isWeChat,
  lastRecognitionProbe,
  probeRecognition,
  useCanSpeak,
} from '../lib/capability'

/**
 * Device capability notice (docs/ROADMAP.md, 可复用组件 → CapabilityNotice).
 *  - <CapabilityNotice />: the site-wide banner (Layout). Warns about WeChat's in-app browser and
 *    missing English TTS voices; dismissible for the session.
 *  - <CapabilityNotice detail />: a full device check for settings-like pages: English voice,
 *    recording, and a real speech-recognition test that only runs when the learner presses it.
 */

const OPEN_IN_BROWSER = '你正在微信内置浏览器里打开。它通常没有英语发音，也不能录音。请点右上角「···」，选择「在浏览器中打开」。'
const NO_VOICE =
  '这个浏览器没有可用的英语发音。没有录音的单词和句子会无法播放。推荐用 iPhone 的 Safari 或电脑上的 Edge；安卓手机可以在系统设置里安装「英语（美国）」语音包。'
const RECOMMEND =
  '推荐 iPhone 用 Safari，电脑用 Edge。Chrome 的语音识别要连谷歌的服务器，在中国大陆通常用不了；能不能用，以上面的实测结果为准。'

const PROBE_TEXT = {
  ok: '能用。以后的口语练习可以直接说出答案。',
  network: '连不上识别服务。在中国大陆，Chrome 的语音识别依赖谷歌服务器，通常用不了。可以换 iPhone 的 Safari 或电脑上的 Edge 再测一次；不换也没关系，口语练习会改成录音对比。',
  denied: '没有拿到麦克风权限，没法测试。可以在浏览器设置里允许这个网站使用麦克风，再测一次。',
  unsupported: '这个浏览器不支持语音识别。口语练习会改成录音后和原音对比。',
  unknown: '没测出来，请再试一次。如果弹出麦克风权限，请点「允许」。',
}

function Banner() {
  // Live: updates if English voices arrive late (slow Android start) or are installed later.
  const canSpeak = useCanSpeak()
  const [wechat] = useState(isWeChat)
  const [dismissed, setDismissed] = useState(() => {
    try {
      return sessionStorage.getItem('efs:cap-dismissed') === '1'
    } catch {
      return false
    }
  })

  if (canSpeak === null || dismissed) return null
  const problems = []
  if (wechat) problems.push(OPEN_IN_BROWSER)
  else if (!canSpeak) problems.push(NO_VOICE)
  if (!problems.length) return null

  function dismiss() {
    setDismissed(true)
    try {
      sessionStorage.setItem('efs:cap-dismissed', '1')
    } catch {
      /* ignore */
    }
  }

  return (
    <div className="notice notice--warn" role="status" style={{ marginTop: 16 }}>
      <div style={{ flex: 1 }}>
        {problems.map((p) => (
          <p key={p}>{p}</p>
        ))}
      </div>
      <button type="button" className="btn btn--ghost btn--sm" onClick={dismiss}>
        知道了
      </button>
    </div>
  )
}

function Row({ title, ok, children }) {
  return (
    <li style={{ padding: '12px 0', borderBottom: '1px solid var(--line)' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
        <span style={{ fontWeight: 500, color: 'var(--text)' }}>{title}</span>
        {ok !== null && <span className={`chip ${ok ? 'chip--ok' : 'chip--accent'}`}>{ok ? '可以' : '不行'}</span>}
      </div>
      {children && <div style={{ marginTop: 6, fontSize: '0.88rem', color: 'var(--text-soft)' }}>{children}</div>}
    </li>
  )
}

function Detail() {
  const canSpeak = useCanSpeak()
  const [wechat] = useState(isWeChat)
  const [record] = useState(canRecord)
  const [recognitionApi] = useState(hasRecognition)
  const [chrome] = useState(isChrome)
  const [probe, setProbe] = useState(lastRecognitionProbe)
  const [probing, setProbing] = useState(false)

  async function runProbe() {
    if (probing) return
    setProbing(true)
    setProbe(null)
    const result = await probeRecognition()
    setProbe(result)
    setProbing(false)
  }

  return (
    <div>
      {wechat && (
        <div className="notice notice--warn" style={{ marginBottom: 12 }}>
          <p>{OPEN_IN_BROWSER}</p>
        </div>
      )}
      <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
        <Row title="英语发音" ok={canSpeak}>
          {canSpeak === null ? '正在检查……' : canSpeak ? '单词和句子可以用设备的声音朗读。' : NO_VOICE}
        </Row>
        <Row title="录音" ok={record}>
          {record
            ? '可以录下自己的声音，和原音交替播放对比。录音只保存在这台设备上。'
            : wechat
              ? '微信里不能录音，请在系统浏览器中打开。'
              : '这个浏览器不能录音。推荐 iPhone 的 Safari，或电脑上的 Edge、Chrome。'}
        </Row>
        <Row
          title="语音识别"
          ok={probe ? (probe === 'unknown' ? null : probe === 'ok') : recognitionApi ? null : false}
        >
          {!recognitionApi ? (
            PROBE_TEXT.unsupported
          ) : (
            <>
              <p style={{ margin: '0 0 8px' }}>
                {chrome ? 'Chrome 的语音识别要连谷歌服务器，在中国大陆通常用不了。' : '浏览器有语音识别功能，但要实测一次才知道能不能用。'}
                测试需要用麦克风，几秒钟，可以说一句 hello。
              </p>
              <button
                type="button"
                className="btn btn--sm"
                style={{ minHeight: 40 }}
                onClick={runProbe}
                aria-disabled={probing || undefined}
              >
                {probing ? '正在测试……' : probe ? '再测一次' : '测试语音识别'}
              </button>
            </>
          )}
          <p role="status" style={{ margin: probe ? '8px 0 0' : 0 }}>
            {probe && recognitionApi ? PROBE_TEXT[probe] : ''}
          </p>
        </Row>
      </ul>
      <p style={{ marginTop: 12, fontSize: '0.85rem', color: 'var(--muted)' }}>{RECOMMEND}</p>
    </div>
  )
}

export default function CapabilityNotice({ detail = false }) {
  return detail ? <Detail /> : <Banner />
}
