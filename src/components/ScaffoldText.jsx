import { useId, useState } from 'react'
import { useScaffoldMode } from '../lib/scaffold'
import './ScaffoldText.css'

/**
 * A Chinese hint shown by the 中文支架 setting (lib/scaffold.js): shown as is ('zh'), or collapsed behind a small
 * 显示中文 button ('zh-hidden') that the learner can open and close. Not for task prompts or feedback: those stay
 * shown in every mode.
 * Props:
 *  - stage: stage of the content (0..5); picks the mode through scaffoldMode(stage) unless `mode` is given
 *  - mode?: 'zh' | 'zh-hidden' (overrides the setting, e.g. a view-wide toggle)
 *  - children: the Chinese text (nothing renders when empty)
 *  - as?: element of the text ('p' by default; 'span' inside inline content)
 *  - className?: class of the text element
 *  - label?: what the button names (default 中文: 显示中文 / 收起中文)
 */
export default function ScaffoldText({ stage, mode, children, as: Tag = 'p', className = '', label = '中文' }) {
  const settingMode = useScaffoldMode(stage)
  const effective = mode || settingMode
  const [open, setOpen] = useState(false)
  const id = useId()

  if (children == null || children === '' || children === false) return null
  if (effective !== 'zh-hidden') {
    return (
      <Tag className={className} lang="zh-CN">
        {children}
      </Tag>
    )
  }

  const Wrap = Tag === 'span' ? 'span' : 'div'
  return (
    <Wrap className={`scaffold-text ${open ? 'is-open' : ''}`}>
      <button
        type="button"
        className="scaffold-text__toggle"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((v) => !v)}
      >
        {open ? `收起${label}` : `显示${label}`}
      </button>
      <Tag id={id} className={`scaffold-text__body ${className}`} lang="zh-CN" hidden={!open}>
        {children}
      </Tag>
    </Wrap>
  )
}
