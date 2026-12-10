// Read the plan tables of content/s3/SYLLABUS.md for scripts/check-content.mjs (same idea as
// s2-syllabus.mjs): lessons (order, grammar card), role-play learners, reader slots, email tasks,
// unit quizzes (tagCards), the S3 gate's extra tagCards, the lessons that must have combine exercises
// and the unit word budget.
// Tolerant: rows are recognised by their id cells, bold markers and full-width brackets are ignored,
// and `problems` lists the tables that were not found, so a format change is reported, not silent.
import { existsSync, readFileSync } from 'node:fs'

const cells = (line) =>
  line
    .trim()
    .replace(/^\||\|$/g, '')
    .split('|')
    .map((c) => c.replace(/\*\*/g, '').replace(/`/g, '').trim())

const LESSON = /^s3-u(\d+)-l(\d+)$/
const firstInt = (s) => {
  const m = /\d+/.exec(String(s ?? ''))
  return m ? Number(m[0]) : null
}

/**
 * "future: g_going_to, g_present_cont_future；register: g_suggestions" → { future: [...], register: [...] }
 * @returns {Record<string, string[]>}
 */
export function parseTagCards(text) {
  const out = {}
  for (const part of String(text ?? '').split(/[；;]/)) {
    const m = /^\s*([a-z][a-z-]*)\s*[:：]\s*(.+)$/.exec(part)
    if (!m) continue
    const ids = m[2].match(/g_[a-z0-9_]+/g)
    if (ids) out[m[1]] = [...new Set([...(out[m[1]] || []), ...ids])]
  }
  return out
}

/**
 * @param {string} file absolute path of content/s3/SYLLABUS.md
 * @returns {{ found: boolean, problems: string[],
 *   lessons: Map<string, { order: number, unit: number, lesson: number, grammarCardId: string|null }>,
 *   roleplay: Map<string, { learnerName: string|null, points: number }>,
 *   readers: Map<string, { afterLessonId: string, kind: string, episode: number|null }>,
 *   writeTasks: Map<string, { afterLessonId: string, level: number|null }>,
 *   quizzes: Map<string, { afterLessonId: string, tagCards: Record<string, string[]> }>,
 *   combineLessons: Set<string>,
 *   gateTagCards: Record<string, string[]>,
 *   units: Map<number, { entries: number|null }> }}
 *   gateTagCards: what the S3 gate's tagCards add to the unit quizzes' ("…S3 关卡…它的 tagCards 另外加上
 *   relative: g_…；future: g_…" under the quiz table; the sentence may wrap onto the next line).
 */
export function readS3Syllabus(file) {
  const out = {
    found: false,
    problems: [],
    lessons: new Map(),
    roleplay: new Map(),
    readers: new Map(),
    writeTasks: new Map(),
    quizzes: new Map(),
    combineLessons: new Set(),
    gateTagCards: {},
    units: new Map(),
  }
  if (!existsSync(file)) return out
  out.found = true
  let inCombine = false
  const all = readFileSync(file, 'utf8').split('\n')
  // U6 没有单元小测：s3-u6-l5 之后是 S3 关卡（…tests/s3.json），它的 tagCards 另外加上 relative: g_…,
  // g_…；future: g_…；phrasal-verb: g_…；connector: g_…。   (a paragraph, possibly wrapped)
  all.forEach((line, k) => {
    if (!/S3 关卡/.test(line) || !/tagCards/.test(line)) return
    let text = line
    for (let j = k + 1; j < all.length && all[j].trim() && !/^\s*[#|-]/.test(all[j]); j += 1) text += all[j].trim()
    const m = /tagCards\s*另外加上\s*(.+)$/.exec(text) || /tagCards\s+(?:also\s+)?adds?\s+(.+)$/.exec(text)
    if (m) out.gateTagCards = parseTagCards(m[1])
  })
  for (const line of all) {
    const t = line.trim()
    // - **`combine`（句子合并）** 必须出现在这些课（每课至少 2 道）：s3-u2-l1（…）、s3-u2-l5（…）、
    //   s3-u6-l3（…）…   (the list item may wrap onto indented lines)
    if (inCombine && /^\s+\S/.test(line) && !/^\s*[-*|]/.test(line)) {
      for (const id of t.match(/s3-u\d+-l\d+/g) || []) out.combineLessons.add(id)
      continue
    }
    inCombine = false
    if (/combine/.test(t) && /必须出现在这些课|must appear in/.test(t)) {
      for (const id of t.match(/s3-u\d+-l\d+/g) || []) out.combineLessons.add(id)
      inCombine = true
      continue
    }
    if (!t.startsWith('|')) continue
    const c = cells(t)
    // | 1 | s3-u1-l1 | 中文标题 | 场景 | g_going_to（含时间轴 future） | 发音点 |
    if (/^\d+$/.test(c[0]) && LESSON.test(c[1] || '')) {
      const m = LESSON.exec(c[1])
      const card = /(g_[a-z0-9_]+)/.exec(c[4] || '')
      out.lessons.set(c[1], { order: Number(c[0]), unit: Number(m[1]), lesson: Number(m[2]), grammarCardId: card ? card[1] : null })
      continue
    }
    // | s3-u1-l1 | Lee（Anna 问他周末的计划） | ① … ② … |
    if (LESSON.test(c[0]) && c.length >= 3 && !LESSON.test(c[1] || '')) {
      const name = /^([A-Z][A-Za-z]*)/.exec(c[1] || '')
      out.roleplay.set(c[0], { learnerName: name ? name[1] : null, points: (c[2].match(/[①②③④⑤]/g) || []).length })
      continue
    }
    // | s3-r01 | s3-u1-l1 | story | 21 | 题材 | 主要语法 |   (episode "—" or "27（尾声）")
    if (/^s3-r\d+$/.test(c[0]) && LESSON.test(c[1] || '')) {
      out.readers.set(c[0], { afterLessonId: c[1], kind: (c[2] || '').toLowerCase(), episode: firstInt(c[3]) })
      continue
    }
    // | wt_s3_invite_reply | s3-u1-l5 | 1 | 题目 | 内容 |
    if (/^wt_s3_[a-z0-9_]+$/.test(c[0]) && LESSON.test(c[1] || '')) {
      out.writeTasks.set(c[0], { afterLessonId: c[1], level: firstInt(c[2]) })
      continue
    }
    // | quiz_s3_u1 | s3-u1-l5 | 考什么 | future: g_…；register: g_… |
    if (/^quiz_s3_u\d+$/.test(c[0]) && LESSON.test(c[1] || '')) {
      out.quizzes.set(c[0], { afterLessonId: c[1], tagCards: parseTagCards(c[c.length - 1]) })
      continue
    }
    // | U1 | 负责的词类 | 主题标签 | 64（+16 条语块） | lexicon/u1.json, chunks/u1.json |
    if (/^U\d+$/.test(c[0]) && /lexicon\/u\d+\.json/.test(c[c.length - 1] || '')) {
      out.units.set(Number(c[0].slice(1)), { entries: firstInt(c[3]) })
    }
  }
  const need = [
    ['lessons', 'lesson table (| 1 | s3-u1-l1 | … | g_… | … |)'],
    ['readers', 'reader table (| s3-r01 | s3-u1-l1 | kind | episode | … |)'],
    ['writeTasks', 'email task table (| wt_s3_… | s3-uU-lL | level | … |)'],
    ['quizzes', 'unit quiz table (| quiz_s3_uN | s3-uU-lL | … | tag: g_…；… |)'],
    ['roleplay', 'role-play table (| s3-uU-lL | Lee（…） | ① … ② … |)'],
  ]
  for (const [key, label] of need) if (!out[key].size) out.problems.push(`no rows of the ${label} were found`)
  if (!out.combineLessons.size) out.problems.push('the line listing the lessons that must have combine exercises was not found')
  return out
}
