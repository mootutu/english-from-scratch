// Writing tasks (#/write), drafts and the portfolio (#/portfolio), plus the 导出求反馈 prompt.
// Content: content/write/tasks.json (content/README.md, M3a additions; emails: M4a). State (lib/storage.js):
//   drafts[taskId]  = { text, updatedAt, entryId?, selfLevel?, subject?, blanks?, parts? }
//                     entryId: the portfolio entry being edited. Emails also keep the subject and what the
//                     learner typed: blanks (level 1, one per ___) or parts (level 2, one per part);
//                     text is always the whole email body as it reads (level 3: just the text).
//   portfolio       = [{ id, taskId, title, text, words, selfLevel, createdAt, updatedAt,
//                        kind?: 'email', to?, subject?, blanks?, parts? }]  newest last
import { allLessonsById, writeTasks, writeTasksById } from '../content'
import { s1Unlocked, s2Unlocked, s3Unlocked } from './learning'
import { getState, todayKey, update } from './storage'

/* ---------------------------------------------------------------- labels */

export const STAGE_INFO = {
  1: { label: 'S1', nameZh: '我和我的身边', cefr: 'A1.1', cefrEn: 'A1 (lower)' },
  2: { label: 'S2', nameZh: '日常生活与讲过去', cefr: 'A1.2', cefrEn: 'A1 (upper)' },
  3: { label: 'S3', nameZh: '计划、比较与办事', cefr: 'A2.1', cefrEn: 'A2 (lower)' },
  4: { label: 'S4', nameZh: '经历与连贯表达', cefr: 'A2.2', cefrEn: 'A2 (upper)' },
  5: { label: 'S5', nameZh: '观点与独立应对', cefr: 'B1', cefrEn: 'B1' },
}

export const KIND_ZH = {
  paragraph: '短文',
  intro: '自我介绍',
  diary: '日记',
  email: '邮件',
  story: '经历叙述',
  opinion: '观点短文',
}

/** Self-assessment levels, in the same words as the anchor texts. */
export const SELF_LEVELS = [
  { key: 'fail', zh: '未达标', en: 'not yet' },
  { key: 'pass', zh: '达标', en: 'pass' },
  { key: 'good', zh: '优秀', en: 'good' },
]
export const SELF_LEVEL_ZH = Object.fromEntries(SELF_LEVELS.map((l) => [l.key, l.zh]))

/** Email task levels (content/README.md, M4a): 从填空到半开放再到自由写. */
export const EMAIL_LEVEL_ZH = { 1: '填空', 2: '分段写', 3: '自由写' }

export const isEmailTask = (task) => task?.kind === 'email'

/** "邮件 · 填空" / "日记" */
export function kindZh(task) {
  const kind = KIND_ZH[task?.kind] || '写作'
  return isEmailTask(task) && EMAIL_LEVEL_ZH[task.level] ? `${kind} · ${EMAIL_LEVEL_ZH[task.level]}` : kind
}

/* ---------------------------------------------------------------- counting */

// A word: letters/digits, keeping I'm, don't, T-shirt, 7:30, $3.50 as one word.
const WORD_RE = /[\p{L}\p{N}]+(?:['’:.-][\p{L}\p{N}]+)*/gu

/** English word count, the way a teacher would count it (I'm = 1, 7:30 = 1). */
export function countWords(text) {
  return (String(text ?? '').match(WORD_RE) || []).length
}

/** "30–60 词" */
export function wordRangeZh(task) {
  if (!task) return ''
  const { minWords: min, maxWords: max } = task
  if (min && max) return `${min}–${max} 词`
  if (min) return `至少 ${min} 词`
  if (max) return `不超过 ${max} 词`
  return ''
}

/** Where the word count stands against the task's range: 'empty' | 'short' | 'ok' | 'long'. */
export function wordStatus(words, task) {
  if (!words) return 'empty'
  if (task?.minWords && words < task.minWords) return 'short'
  if (task?.maxWords && words > task.maxWords) return 'long'
  return 'ok'
}

/* ---------------------------------------------------------------- tasks */

export function tasksForStage(stage) {
  return writeTasks.filter((t) => t.stage === stage)
}

export function stageOpen(stage, progress = getState().progress) {
  if (stage === 1) return s1Unlocked(progress)
  if (stage === 2) return s2Unlocked(progress)
  if (stage === 3) return s3Unlocked(progress)
  return false
}

/** Is the task open? Its lesson is done (which needs the stage to be open). */
export function taskUnlocked(task, progress = getState().progress) {
  if (!task) return false
  if (!task.afterLessonId) return stageOpen(task.stage, progress)
  return progress.lessons?.[task.afterLessonId]?.status === 'done'
}

/** "S1 第 24 课《介绍我自己》" */
export function lessonRefZh(lessonId) {
  const l = allLessonsById[lessonId]
  if (!l) return null
  const stage = l.stage || Number(/^s(\d)-/.exec(lessonId)?.[1]) || 1
  return `S${stage} 第 ${l.order} 课《${l.titleZh}》`
}

/** Why a task is still closed, in one short Chinese sentence. */
export function lockedReasonZh(task, progress = getState().progress) {
  const ref = lessonRefZh(task.afterLessonId)
  const lesson = ref ? `学完 ${ref}` : '学完对应的课'
  if (!stageOpen(task.stage, progress)) return `通过 S${task.stage - 1} 关卡、${lesson}后打开`
  return `${lesson}后打开`
}

/* ---------------------------------------------------------------- drafts */

/** The email-only fields of a draft or entry (subject, blanks, parts) that are set. */
function emailFields({ subject, blanks, parts } = {}) {
  const out = {}
  if (typeof subject === 'string') out.subject = subject
  if (Array.isArray(blanks)) out.blanks = blanks.map((v) => String(v ?? ''))
  if (Array.isArray(parts)) out.parts = parts.map((v) => String(v ?? ''))
  return out
}

/**
 * Save (or clear) the draft for a task. An empty draft that isn't tied to a portfolio entry is removed.
 * An email passes text '' and no email fields while nothing is typed yet; a draft with only a
 * subject typed (text '') is kept.
 * @param {string} taskId
 * @param {{ text: string, entryId?: string|null, selfLevel?: string|null, subject?: string, blanks?: string[], parts?: string[] }} draft
 */
export function saveDraft(taskId, { text, entryId = null, selfLevel = null, ...email }) {
  update((s) => {
    const t = String(text ?? '')
    const fields = emailFields(email)
    const typed = [fields.subject, ...(fields.blanks || []), ...(fields.parts || [])].some((v) => String(v ?? '').trim())
    if (!t.trim() && !typed && !entryId) {
      delete s.drafts[taskId]
      return
    }
    const d = { text: t, updatedAt: new Date().toISOString(), ...fields }
    if (entryId) d.entryId = entryId
    if (selfLevel) d.selfLevel = selfLevel
    s.drafts[taskId] = d
  })
}

export function discardDraft(taskId) {
  update((s) => {
    delete s.drafts[taskId]
  })
}

/**
 * Open a portfolio entry for editing: its text becomes the task's draft. A draft already editing this
 * entry is kept as it is (it may hold changes not saved yet): the learner goes on where they stopped.
 */
export function startEditing(entry) {
  update((s) => {
    const d = s.drafts[entry.taskId]
    if (d && d.entryId === entry.id && String(d.text || '').trim()) return
    s.drafts[entry.taskId] = {
      text: entry.text,
      ...emailFields(entry),
      entryId: entry.id,
      ...(entry.selfLevel ? { selfLevel: entry.selfLevel } : {}),
      updatedAt: new Date().toISOString(),
    }
  })
}

/** Would opening this entry replace unsaved writing in the task's draft? */
export function editWouldReplaceDraft(entry, drafts = getState().drafts) {
  const d = drafts?.[entry.taskId]
  if (!d || !String(d.text || '').trim()) return false
  if (d.entryId === entry.id) return false // startEditing keeps it: nothing is replaced
  if (d.entryId) {
    // A draft tied to another entry only holds unsaved work when it differs from that entry.
    const other = getState().portfolio.find((e) => e.id === d.entryId)
    if (other && other.text === d.text && sameSubject(d, other)) return false
  }
  return d.text !== entry.text || !sameSubject(d, entry)
}

/** A draft's subject (an email's; a draft without one has nothing to lose) matches the entry's. */
const sameSubject = (d, entry) => typeof d.subject !== 'string' || d.subject === (entry.subject || '')

/* ---------------------------------------------------------------- portfolio */

function newEntryId() {
  return `pf_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
}

/**
 * Add a new portfolio entry, or update the one with entryId when it still exists.
 * The task's draft is tied to the saved entry, so saving again updates it instead of adding a copy.
 * An email (task kind "email") also keeps kind, to (the task's email.to), subject and the learner's
 * blanks / parts, so it can be shown as an email and opened again for editing.
 * @param {{ taskId: string, text: string, selfLevel?: string|null, entryId?: string|null, subject?: string, blanks?: string[], parts?: string[] }} p
 * @returns {string} the entry id
 */
export function saveEntry({ taskId, text, selfLevel = null, entryId = null, ...email }) {
  const task = writeTasksById[taskId]
  const now = new Date().toISOString()
  const clean = String(text ?? '').replace(/\s+$/, '')
  const extra = isEmailTask(task)
    ? { kind: 'email', to: task.email?.to || '', ...emailFields({ subject: '', ...email }) }
    : emailFields(email)
  let id = entryId
  update((s) => {
    const existing = entryId ? s.portfolio.find((e) => e.id === entryId) : null
    if (existing) {
      existing.text = clean
      existing.words = countWords(clean)
      existing.selfLevel = selfLevel
      existing.updatedAt = now
      Object.assign(existing, extra)
      if (task) existing.title = task.titleZh
    } else {
      id = newEntryId()
      s.portfolio.push({
        id,
        taskId,
        title: task?.titleZh || taskId,
        text: clean,
        words: countWords(clean),
        selfLevel,
        createdAt: now,
        updatedAt: now,
        ...extra,
      })
    }
    s.drafts[taskId] = {
      text: clean,
      ...emailFields(extra),
      entryId: id,
      ...(selfLevel ? { selfLevel } : {}),
      updatedAt: now,
    }
  })
  return id
}

/** Is this portfolio entry an email (saved from an email task)? */
export const isEmailEntry = (entry, task = writeTasksById[entry?.taskId]) => entry?.kind === 'email' || isEmailTask(task)

/**
 * The subject that goes with an email: the learner's when the task has them write one
 * (email.requireSubject; left empty, it stays empty, so the missing subject shows), else the task's.
 * `subject` not a string (an entry saved before subjects were kept): the task's.
 */
function learnerSubject(subject, task) {
  if (typeof subject === 'string' && (subject.trim() || task?.email?.requireSubject)) return subject.trim()
  return task?.email?.subject || ''
}

/** The To / Subject of an email entry (from the entry, else from its task); subject '' = none written. */
export function emailHeader(entry, task = writeTasksById[entry?.taskId]) {
  return {
    to: entry?.to || task?.email?.to || '',
    subject: learnerSubject(entry?.subject, task),
  }
}

/** An email as plain text: "To: Anna\nSubject: …\n\n" + the body. */
export function emailToText({ to, subject, text }) {
  const head = [to ? `To: ${to}` : null, subject ? `Subject: ${subject}` : null].filter(Boolean)
  const body = String(text || '').trim()
  return head.length ? `${head.join('\n')}\n\n${body}` : body
}

/**
 * Remove an entry. A draft that was editing it with changes not saved yet keeps its text as an
 * ordinary draft; one that is just the saved text goes too (the writing is deleted, not unfinished).
 */
export function deleteEntry(id) {
  update((s) => {
    const entry = s.portfolio.find((e) => e.id === id)
    s.portfolio = s.portfolio.filter((e) => e.id !== id)
    for (const [taskId, d] of Object.entries(s.drafts)) {
      if (!d || d.entryId !== id) continue
      const same =
        entry &&
        String(d.text || '').replace(/\s+$/, '') === String(entry.text || '').replace(/\s+$/, '') &&
        sameSubject(d, entry)
      if (same) delete s.drafts[taskId]
      else delete d.entryId
    }
  })
}

export function entriesForTask(taskId, portfolio = getState().portfolio) {
  return portfolio.filter((e) => e.taskId === taskId)
}

/** Newest first (by when it was first written). */
export function newestFirst(portfolio) {
  return [...portfolio].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
}

function validDate(iso) {
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? null : d
}

/** [{ key: '2026-12', labelZh: '2026 年 12 月', entries }] newest month first. */
export function groupByMonth(portfolio) {
  const groups = []
  for (const e of newestFirst(portfolio)) {
    const d = validDate(e.createdAt)
    const key = d ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}` : 'unknown'
    let g = groups.find((x) => x.key === key)
    if (!g) {
      g = { key, labelZh: d ? `${d.getFullYear()} 年 ${d.getMonth() + 1} 月` : '日期不明', entries: [] }
      groups.push(g)
    }
    g.entries.push(e)
  }
  return groups
}

/** "12 月 6 日"（不是今年时带年份） */
export function dateZh(iso, now = new Date()) {
  const d = validDate(iso)
  if (!d) return ''
  const md = `${d.getMonth() + 1} 月 ${d.getDate()} 日`
  return d.getFullYear() === now.getFullYear() ? md : `${d.getFullYear()} 年 ${md}`
}

/** "14:05" */
export function timeZh(iso) {
  const d = validDate(iso)
  if (!d) return ''
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

/* ---------------------------------------------------------------- export */

/** All writing as plain text (UTF-8 with BOM, so old Windows Notepad shows the Chinese). */
export function portfolioToText(portfolio, now = new Date()) {
  const list = newestFirst(portfolio)
  const lines = [
    'English from Scratch · 我的作品集',
    `导出日期：${todayKey(now)}　共 ${list.length} 篇`,
    '',
  ]
  for (const e of list) {
    const task = writeTasksById[e.taskId]
    const d = validDate(e.createdAt)
    const meta = [d ? todayKey(d) : null, `${e.words ?? countWords(e.text)} 词`, e.selfLevel ? `自评：${SELF_LEVEL_ZH[e.selfLevel]}` : null]
    lines.push('──────────────────────────────')
    lines.push(task ? `${task.titleZh}（${task.titleEn}）` : e.title || e.taskId)
    lines.push(meta.filter(Boolean).join(' · '))
    lines.push('')
    lines.push(isEmailEntry(e, task) ? emailToText({ ...emailHeader(e, task), text: e.text }) : String(e.text || '').trim())
    lines.push('')
  }
  return `﻿${lines.join('\n')}`
}

export function portfolioFileName(now = new Date()) {
  return `efs-writing-${todayKey(now)}.txt`
}

function isTouchDevice() {
  try {
    return window.matchMedia('(pointer: coarse)').matches
  } catch {
    return false
  }
}

/**
 * Save a text file: share sheet on phones that can share files, otherwise a download.
 * @returns {Promise<'shared'|'downloaded'|'cancelled'>}
 */
export async function saveTextFile(text, name) {
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
  if (isTouchDevice() && typeof File === 'function' && navigator.canShare) {
    const file = new File([blob], name, { type: 'text/plain' })
    if (navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: 'English from Scratch 作品集' })
        return 'shared'
      } catch (e) {
        if (e?.name === 'AbortError') return 'cancelled'
        // Any other failure: fall back to a normal download.
      }
    }
  }
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.rel = 'noopener'
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
  return 'downloaded'
}

/* ---------------------------------------------------------------- 导出求反馈 */

/**
 * A ready-made Chinese + English prompt for a teacher, a language partner or an AI chatbot,
 * followed by the learner's text. Nothing here is sent anywhere. An email task gets an email prompt
 * (buildEmailFeedbackPrompt); `subject` is the learner's subject line for it.
 * @param {{ task: object, text: string, stage?: number, subject?: string }} p
 */
export function buildFeedbackPrompt({ task, text, stage, subject }) {
  if (isEmailTask(task)) return buildEmailFeedbackPrompt({ task, text, stage, subject })
  const st = STAGE_INFO[stage || task?.stage] || STAGE_INFO[1]
  const words = countWords(text)
  const focus = task?.feedbackFocusZh || []
  const range = wordRangeZh(task)
  const lines = [
    '你好！我是一个正在自学英语的成年人，母语是中文。请帮我看看下面这段英文。',
    "Hi! I'm an adult learner of English, and my first language is Chinese. Please give me feedback on my short text below.",
    '',
    `【我的水平 / My level】English from Scratch ${st.label}（${st.nameZh}），大约 CEFR ${st.cefr}。`,
    `My level is about CEFR ${st.cefrEn}. Please keep your English simple.`,
    '',
    `【任务 / Task】${task ? `${task.titleZh}（${task.titleEn}）` : '自由写作'}`,
  ]
  if (task?.promptZh) lines.push(task.promptZh)
  lines.push(`我写了 ${words} 词${range ? `，要求 ${range}` : ''}。 / I wrote ${words} words.`)
  if (focus.length) {
    lines.push('', '【请重点看 / Please focus on】')
    focus.forEach((f, i) => lines.push(`${i + 1}. ${f}`))
  }
  lines.push(
    '',
    '【请这样帮我 / How to help me】',
    '1. 请温和地指出错误。每个错误：先引用我的原句，再写出改正后的句子，然后用简单的中文说明为什么。',
    '2. 错误多的话，只挑最重要的 3–5 个，按上面的重点来挑。',
    '3. 改的时候尽量保留我的意思和用词，不要换成超出我水平的难词或长句。',
    '4. 最后给出一个改好的完整版本，再用中文说一个我写得好的地方。',
    'Please correct me gently. For each mistake: quote my sentence, give the corrected sentence, and explain why in simple Chinese. Pick only the 3–5 most important mistakes, keep my words where you can, and stay at my level. Then show the full corrected text and tell me one thing I did well.',
    '',
    '【我的作文 / My text】',
    '"""',
    String(text || '').trim(),
    '"""',
  )
  return lines.join('\n')
}

/**
 * 导出求反馈 for an email task: the learner's level, the task (who it is to, the situation), the
 * feedbackFocusZh points, what to look at in an email (format, tone for this reader, clear purpose),
 * then the email itself with its To / Subject lines.
 * @param {{ task: object, text: string, stage?: number, subject?: string }} p
 */
export function buildEmailFeedbackPrompt({ task, text, stage, subject }) {
  const st = STAGE_INFO[stage || task?.stage] || STAGE_INFO[3]
  const words = countWords(text)
  const focus = task?.feedbackFocusZh || []
  const range = wordRangeZh(task)
  const to = task?.email?.to || ''
  const subj = learnerSubject(subject, task)
  const lines = [
    '你好！我是一个正在自学英语的成年人，母语是中文。请帮我看看下面这封英文邮件。',
    "Hi! I'm an adult learner of English, and my first language is Chinese. Please give me feedback on the short email below.",
    '',
    `【我的水平 / My level】English from Scratch ${st.label}（${st.nameZh}），大约 CEFR ${st.cefr}。`,
    `My level is about CEFR ${st.cefrEn}. Please keep your English simple.`,
    '',
    `【任务 / Task】写一封邮件：${task ? `${task.titleZh}（${task.titleEn}）` : '邮件'}`,
  ]
  if (task?.promptZh) lines.push(task.promptZh)
  if (to) lines.push(`收信人是 ${to}。 / The email is to ${to}.`)
  lines.push(`我写了 ${words} 词${range ? `，要求 ${range}` : ''}。 / I wrote ${words} words.`)
  if (focus.length) {
    lines.push('', '【请重点看 / Please focus on】')
    focus.forEach((f, i) => lines.push(`${i + 1}. ${f}`))
  }
  lines.push(
    '',
    '【请这样帮我 / How to help me】',
    '1. 先看邮件格式：称呼、正文、结束语和署名对不对，主题合不合适。',
    `2. 再看语气：写给${to ? ` ${to} ` : '对方'}这样说得不得体，有没有太生硬或太随便的地方。`,
    '3. 请温和地指出错误。每个错误：先引用我的原句，再写出改正后的句子，然后用简单的中文说明为什么。错误多的话，只挑最重要的 3–5 个，按上面的重点来挑。',
    '4. 改的时候尽量保留我的意思和用词，不要换成超出我水平的难词或长句。',
    '5. 最后给出一封改好的完整邮件，再用中文说一个我写得好的地方。',
    "Please check the email format (greeting, body, closing, name, subject) and whether the tone is right for the reader. Correct me gently: for each mistake, quote my sentence, give the corrected sentence, and explain why in simple Chinese. Pick only the 3–5 most important mistakes, keep my words where you can, and stay at my level. Then show the full corrected email and tell me one thing I did well.",
    '',
    '【我的邮件 / My email】',
    ...(subj ? [] : ['（我没有写主题。 / I did not write a subject line.）']),
    '"""',
    emailToText({ to, subject: subj, text }),
    '"""',
  )
  return lines.join('\n')
}
