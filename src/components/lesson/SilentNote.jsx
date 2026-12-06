import { Link } from 'react-router-dom'

/** No recording and no English voice on this device: say so briefly, and that the text still works. */
export default function SilentNote({ what, then }) {
  return (
    <div className="notice notice--warn lesson-silent">
      <p>
        这台设备没有英语发音，{what}放不出声音。{then}想听声音，推荐用 iPhone 的 Safari 或电脑上的 Edge，也可以在{' '}
        <Link to="/settings" className="text-link">
          设置
        </Link>{' '}
        里查看设备上的声音。
      </p>
    </div>
  )
}
