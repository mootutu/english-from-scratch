// Read the plan tables of content/s2/SYLLABUS.md for scripts/check-content.mjs, so the check and
// the plan have one source: lesson grammar cards, irregular verbs per lesson, story slots, writing tasks.
import { existsSync, readFileSync } from 'node:fs'

const cells = (line) =>
  line
    .trim()
    .replace(/^\||\|$/g, '')
    .split('|')
    .map((c) => c.replace(/\*\*/g, '').trim())

/**
 * @param {string} file absolute path of content/s2/SYLLABUS.md
 * @returns {{ found: boolean, lessons: Map<string, { order: number, grammarCardId: string|null }>,
 *   irregular: Map<string, string>, stories: Map<string, { afterLessonId: string, episode: number }>,
 *   writeTasks: Map<string, string> }}
 *   irregular: verb base → lesson id; writeTasks: task id → afterLessonId.
 */
export function readS2Syllabus(file) {
  const out = { found: false, lessons: new Map(), irregular: new Map(), stories: new Map(), writeTasks: new Map() }
  if (!existsSync(file)) return out
  out.found = true
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    if (!line.trim().startsWith('|')) continue
    const c = cells(line)
    // | 1 | s2-u1-l1 | 中文标题 | 场景 | g_frequency_adverbs | 发音点 |
    if (/^\d+$/.test(c[0]) && /^s2-u\d+-l\d+$/.test(c[1])) {
      const card = /^(g_[a-z0-9_]+)/.exec(c[4] || '')
      out.lessons.set(c[1], { order: Number(c[0]), grammarCardId: card ? card[1] : null })
      continue
    }
    // | s2-u4-l4 | go, have, get, … | 8 |
    if (/^s2-u\d+-l\d+$/.test(c[0]) && /^\d+$/.test(c[2] || '') && /[a-z]/.test(c[1] || '')) {
      for (const base of c[1].split(/[,，]/).map((s) => s.trim().toLowerCase()).filter(Boolean)) out.irregular.set(base, c[0])
      continue
    }
    // | s2-st01 | s2-u1-l2 | 1 | 本集内容 | 主要语法 |
    if (/^s2-st\d+$/.test(c[0]) && /^s2-u\d+-l\d+$/.test(c[1] || '')) {
      out.stories.set(c[0], { afterLessonId: c[1], episode: Number(c[2]) })
      continue
    }
    // | wt_s2_my_day | s2-u1-l4 | 题目 | 重点 |
    if (/^wt_[a-z0-9_]+$/.test(c[0]) && /^s2-u\d+-l\d+$/.test(c[1] || '')) out.writeTasks.set(c[0], c[1])
  }
  return out
}
