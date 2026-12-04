import { Link } from 'react-router-dom'

/**
 * Shown instead of a listening exercise when nothing can be heard on this device
 * (no recording and no English TTS voice), so silent guesses are never graded.
 */
export default function NoVoiceNotice({ what = '听力练习', then = '所以先不开始，也不会记成绩' }) {
  return (
    <div className="notice notice--warn">
      <p>
        这台设备没有英语发音，{what}现在听不到声音，只能靠猜，{then}。推荐用 iPhone 的 Safari
        或电脑上的 Edge；安卓手机可以在系统设置里安装「英语（美国）」语音包。可以在{' '}
        <Link to="/settings" className="text-link">
          设置
        </Link>{' '}
        里查看设备上的声音。
      </p>
    </div>
  )
}
