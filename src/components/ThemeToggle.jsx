import { useEffect, useState } from 'react'
import { IconMonitor, IconMoon, IconSun } from './Icons'

const KEY = 'efs:theme'
const OPTIONS = [
  { value: 'light', label: '浅色', Icon: IconSun },
  { value: 'system', label: '跟随系统', Icon: IconMonitor },
  { value: 'dark', label: '深色', Icon: IconMoon },
]

function readPref() {
  try {
    return localStorage.getItem(KEY) || 'system'
  } catch {
    return 'system'
  }
}

function apply(pref) {
  const dark =
    pref === 'dark' || (pref === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)
  const root = document.documentElement
  root.classList.add('theme-transitioning')
  root.classList.toggle('dark-mode', dark)
  window.setTimeout(() => root.classList.remove('theme-transitioning'), 350)
}

export default function ThemeToggle() {
  const [pref, setPref] = useState(readPref)

  useEffect(() => {
    apply(pref)
    try {
      localStorage.setItem(KEY, pref)
    } catch {
      /* ignore */
    }
    if (pref !== 'system') return
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => apply('system')
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [pref])

  return (
    <div className="segmented" role="group" aria-label="主题">
      {OPTIONS.map(({ value, label, Icon }) => (
        <button
          key={value}
          type="button"
          aria-pressed={pref === value}
          aria-label={label}
          title={label}
          onClick={() => setPref(value)}
        >
          <Icon />
        </button>
      ))}
    </div>
  )
}
