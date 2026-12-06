import { useRef, useState } from 'react'
import { isIOS, isIOSSafari, isStandalone, isWeChat, promptInstall, useInstallPrompt } from '../lib/capability'
import { focusQuietly } from '../lib/motion'
import './InstallPrompt.css'

/**
 * A small, dismissible card suggesting 添加到主屏幕 (docs/ROADMAP.md, 本地数据安全):
 * Android / desktop Chrome and Edge get an install button (beforeinstallprompt, kept by
 * listenForInstallPrompt in main.jsx); iOS Safari gets step-by-step instructions.
 * Renders nothing when already installed, dismissed, or the browser cannot install.
 */
const DISMISS_KEY = 'efs:install-dismissed'

function wasDismissed() {
  try {
    return Boolean(localStorage.getItem(DISMISS_KEY))
  } catch {
    return false
  }
}

function ShareIcon() {
  return (
    <svg
      className="install-prompt__share"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 3v12M8 7l4-4 4 4" />
      <path d="M7 10H5v11h14V10h-2" />
    </svg>
  )
}

export default function InstallPrompt() {
  const { event, installed } = useInstallPrompt()
  const [dismissed, setDismissed] = useState(wasDismissed)
  const [standalone] = useState(isStandalone)
  const [ios] = useState(() => isIOS() && !isWeChat())
  const [iosSafari] = useState(isIOSSafari)
  const [showSteps, setShowSteps] = useState(false)
  const [note, setNote] = useState('')
  const stepsRef = useRef(null)
  const dismissRef = useRef(null)

  if (standalone || installed || dismissed) return null
  // Only show where adding is actually possible: Chrome/Edge offered it, or we are on iOS.
  // (After the browser dialog was dismissed the event is used up; keep the card for the note.)
  if (!event && !ios && !note) return null

  function dismiss() {
    setDismissed(true)
    try {
      localStorage.setItem(DISMISS_KEY, new Date().toISOString())
    } catch {
      /* ignore */
    }
  }

  async function install() {
    const result = await promptInstall()
    if (result === 'dismissed') {
      setNote('没关系，以后想加的话，可以在浏览器菜单里选「添加到主屏幕」或「安装应用」。')
      // The install button is gone now: keep focus inside the card.
      requestAnimationFrame(() => focusQuietly(dismissRef.current))
    }
  }

  function openSteps() {
    setShowSteps(true)
    requestAnimationFrame(() => focusQuietly(stepsRef.current))
  }

  return (
    <aside className="install-prompt card" aria-labelledby="install-prompt-title">
      <div className="install-prompt__body">
        <p className="install-prompt__title" id="install-prompt-title">
          把网站添加到主屏幕
        </p>
        <p className="install-prompt__text">
          以后点图标就能打开，像一个 App。没有网络时也能学已经打开过的内容。
          {ios && '在 iPhone 上，加到主屏幕后，学习记录也不容易被系统清掉。'}
        </p>

        {showSteps && (
          <ol className="install-prompt__steps" ref={stepsRef} tabIndex={-1}>
            {/* iOS keeps the home-screen app's data apart from the browser's: carry it over by backup. */}
            <li>
              主屏幕上的图标和浏览器的学习记录不互通。先到「设置」导出备份；加到主屏幕后从图标打开，再到「设置」导入这份备份，学习记录就接上了。
            </li>
            {iosSafari ? (
              <>
                <li>
                  点屏幕底部（iPad 在顶部）的分享按钮 <ShareIcon />
                  <span className="sr-only">（方框加向上的箭头）</span>。
                </li>
                <li>往下滑，选「添加到主屏幕」。</li>
                <li>点右上角的「添加」。</li>
              </>
            ) : (
              <>
                <li>先用 iPhone 自带的 Safari 打开这个网站。</li>
                <li>
                  点分享按钮 <ShareIcon />
                  <span className="sr-only">（方框加向上的箭头）</span>，选「添加到主屏幕」。
                </li>
              </>
            )}
          </ol>
        )}

        <p className="install-prompt__note" role="status">
          {note}
        </p>

        <div className="btn-row install-prompt__actions">
          {event ? (
            <button type="button" className="btn btn--primary btn--sm install-prompt__btn" onClick={install}>
              添加到主屏幕
            </button>
          ) : (
            ios &&
            !showSteps && (
              <button type="button" className="btn btn--primary btn--sm install-prompt__btn" onClick={openSteps}>
                怎么添加
              </button>
            )
          )}
          <button
            ref={dismissRef}
            type="button"
            className="btn btn--ghost btn--sm install-prompt__btn"
            onClick={dismiss}
          >
            {note ? '知道了' : '不用了'}
          </button>
        </div>
      </div>
    </aside>
  )
}
