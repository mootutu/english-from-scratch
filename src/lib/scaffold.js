// 中文支架 (content/README.md "M4a additions > 中文支架", ROADMAP 中文支架逐步撤除).
// settings.scaffold: 'auto' (default, by stage) | 'zh' (Chinese always shown) | 'zh-hidden' (collapsed, one tap shows it).
// auto: S0–S1 'zh'; S2–S3 'zh-hidden'; S4+ 'zh-hidden' for now (later: simple English explanations).
// It decides only the default Chinese visibility of lesson dialogues, lesson readers and the reader pages; every view
// keeps its own show / hide button. Task prompts, role-play task text, grammar-card explanations and feedback stay in
// Chinese in every mode.
import { useStore, getState } from './storage'

export const SCAFFOLD_SETTINGS = ['auto', 'zh', 'zh-hidden']

/** The options of the Settings page, in order (label + one line of explanation). */
export const SCAFFOLD_OPTIONS = [
  {
    value: 'auto',
    label: '自动（按阶段）',
    hint: 'S0–S1 对话和读物中英对照（课里的短文先只看英文）；从 S2 起，中文默认收起，点一下就能展开。',
  },
  {
    value: 'zh',
    label: '一直显示中文',
    hint: '每个阶段的对话和读物都直接显示中文。觉得吃力的时候可以先选这个。',
  },
  {
    value: 'zh-hidden',
    label: '中文默认收起',
    hint: '每个阶段都先只看英文，需要时再点开中文。适合想多练英文理解的你。',
  },
]

/** The learner's setting, normalized: unknown or missing values are 'auto'. */
export function scaffoldSetting(settings = getState().settings) {
  const v = settings?.scaffold
  if (v === 'zh' || v === 'zh-hidden') return v
  // ROADMAP's later level (simple English explanations) does not exist yet: collapsed Chinese is the closest.
  if (v === 'en') return 'zh-hidden'
  return 'auto'
}

/** What 'auto' means for a stage: S0–S1 shown, S2 and later collapsed. An unknown stage counts as S0–S1. */
export function autoScaffoldMode(stage) {
  const n = Number(stage)
  return Number.isFinite(n) && n >= 2 ? 'zh-hidden' : 'zh'
}

/**
 * The default Chinese visibility for content of this stage → 'zh' (shown) | 'zh-hidden' (collapsed).
 * stage: 0..5 (null / undefined: treated as S0–S1 under auto).
 */
export function scaffoldMode(stage, settings = getState().settings) {
  const s = scaffoldSetting(settings)
  return s === 'auto' ? autoScaffoldMode(stage) : s
}

/** Is the Chinese shown at first? */
export function zhShownByDefault(stage, settings = getState().settings) {
  return scaffoldMode(stage, settings) === 'zh'
}

/**
 * The short lesson reader (C 日) is a read-first exercise in every stage (先不看中文读一遍，再打开中文核对): under 'auto'
 * its Chinese starts collapsed even in S1, as it always has. An explicit 'zh' / 'zh-hidden' choice applies as usual.
 */
export function lessonReaderScaffoldMode(stage, settings = getState().settings) {
  return scaffoldSetting(settings) === 'auto' ? 'zh-hidden' : scaffoldMode(stage, settings)
}

/** React hook: scaffoldMode for a stage that follows the setting as it changes. */
export function useScaffoldMode(stage) {
  const [settings] = useStore((s) => s.settings)
  return scaffoldMode(stage, settings)
}
