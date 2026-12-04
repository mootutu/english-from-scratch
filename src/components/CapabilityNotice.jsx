import { useEffect, useState } from 'react'
import { detectCapabilities } from '../lib/capability'

/** Warns about missing English TTS voices and WeChat's in-app browser. */
export default function CapabilityNotice() {
  const [caps, setCaps] = useState(null)
  const [dismissed, setDismissed] = useState(() => {
    try {
      return sessionStorage.getItem('efs:cap-dismissed') === '1'
    } catch {
      return false
    }
  })

  useEffect(() => {
    let alive = true
    detectCapabilities().then((c) => alive && setCaps(c))
    return () => {
      alive = false
    }
  }, [])

  if (!caps || dismissed) return null
  const problems = []
  if (caps.wechat) {
    problems.push('你正在微信内置浏览器里打开。它通常没有英语发音，也不能录音。请点右上角「···」，选择「在浏览器中打开」。')
  } else if (!caps.speech || !caps.englishVoice) {
    problems.push('这个浏览器没有可用的英语发音。没有录音的单词和句子会无法播放。推荐用 iPhone 的 Safari 或电脑上的 Edge；安卓手机可以在系统设置里安装「英语（美国）」语音包。')
  }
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
