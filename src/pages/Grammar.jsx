import { useId, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import GrammarCard from '../components/GrammarCard'
import { IconArrow, IconBack } from '../components/Icons'
import PageHero from '../components/PageHero'
import { grammarById, grammarCards, s1Lessons, s2Lessons, s3Lessons } from '../content'
import { isStageLessonUnlocked } from '../lib/learning'
import { useStore } from '../lib/storage'
import './Grammar.css'

const STAGE_ZH = { 1: 'S1 · 我和我的身边', 2: 'S2 · 日常生活与讲过去', 3: 'S3 · 计划、比较与办事' }

/** The S1 / S2 / S3 lesson that introduces a grammar card, with its number inside the unit. */
function introducedBy(cardId) {
  for (const list of [s1Lessons, s2Lessons, s3Lessons]) {
    const lesson = list.find((l) => l.grammarCardId === cardId)
    if (!lesson) continue
    const n = list.filter((l) => l.unit === lesson.unit).findIndex((l) => l.id === lesson.id) + 1
    return { lesson, label: `第 ${lesson.unit} 单元 · 第 ${n} 课` }
  }
  return null
}

/** 'learned' (B day done), 'open' (lesson reachable), 'later' (not reached yet) or 'ref' (no lesson). */
function cardStatus(intro, progress) {
  if (!intro) return 'ref'
  const rec = progress.lessons[intro.lesson.id]
  if (rec?.status === 'done' || rec?.daysDone?.includes('B')) return 'learned'
  if (isStageLessonUnlocked(intro.lesson.id, progress)) return 'open'
  return 'later'
}

function haystack(card) {
  return [
    card.titleZh,
    card.titleEn,
    ...(card.explainZh || []),
    ...(card.examples || []).flatMap((e) => [e.en, e.zh]),
    ...(card.table?.rows || []).flat(),
    card.pitfallZh,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()
}

// Every card in course order: by the lesson that introduces it; reference cards last.
const INDEX = grammarCards
  .map((card) => ({ card, text: haystack(card), intro: introducedBy(card.id) }))
  .sort(
    (a, b) =>
      a.card.stage - b.card.stage ||
      (a.intro?.lesson.order ?? Infinity) - (b.intro?.lesson.order ?? Infinity) ||
      a.card.id.localeCompare(b.card.id),
  )
  .map((x, i) => ({ ...x, n: i + 1 }))

export default function Grammar() {
  const { id } = useParams()
  return id ? <GrammarDetail id={id} /> : <GrammarList />
}

/* ------------------------------------------------------------------ */

function GrammarList() {
  const [progress] = useStore((s) => s.progress)
  const [query, setQuery] = useState('')
  const inputId = useId()
  const index = INDEX
  const q = query.trim().toLowerCase()
  const shown = q ? index.filter((x) => q.split(/\s+/).every((w) => x.text.includes(w))) : index
  const stages = [...new Set(shown.map((x) => x.card.stage))].sort((a, b) => a - b)
  const learned = index.filter((x) => cardStatus(x.intro, progress) === 'learned').length

  return (
    <>
      <PageHero
        eyebrow="GRAMMAR"
        title="语法速查"
        titleZh="Grammar"
        lead="每张卡都是一个语法点：中文讲解、表格、例句和两道小练习。还没学到的卡也能先看看，颜色会淡一些。"
      >
        {index.length > 0 && (
          <p className="muted grammar-list__summary">
            共 <span className="mono">{index.length}</span> 张，已学 <span className="mono">{learned}</span> 张
          </p>
        )}
      </PageHero>

      <div className="container grammar-list">
        <div className="reading">
          {index.length === 0 ? (
            <p className="muted">语法卡还在准备中。</p>
          ) : (
            <>
              <div className="grammar-list__search">
                <label htmlFor={inputId} className="grammar-list__label">
                  搜索语法卡
                </label>
                <input
                  id={inputId}
                  type="search"
                  className="grammar-list__input"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="例如：be、is、他和她、a / an"
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck={false}
                />
              </div>
              <p className="sr-only" role="status" aria-live="polite">
                {q ? `找到 ${shown.length} 张语法卡` : ''}
              </p>

              {shown.length === 0 && <p className="muted grammar-list__empty">没有找到「{query.trim()}」相关的卡。换个词试试，中文或英文都可以。</p>}

              {stages.map((stage) => (
                <section key={stage} className="grammar-list__stage">
                  <h2 className="grammar-list__stage-title">{STAGE_ZH[stage] || `S${stage}`}</h2>
                  <ul className="entry-list">
                    {shown
                      .filter((x) => x.card.stage === stage)
                      .map(({ card, intro, n }) => {
                        const status = cardStatus(intro, progress)
                        return (
                          <li key={card.id}>
                            <Link
                              to={`/grammar/${card.id}`}
                              className={`entry grammar-list__entry ${status === 'later' ? 'is-later' : ''}`}
                            >
                              <span className="entry__index mono">{String(n).padStart(2, '0')}</span>
                              <span className="grammar-list__text">
                                <span className="entry__title grammar-list__title">{card.titleZh}</span>
                                <span className="grammar-list__meta">
                                  {card.titleEn && <span lang="en">{card.titleEn}</span>}
                                  {intro && <span>{intro.label}</span>}
                                </span>
                              </span>
                              <span className="grammar-list__status">
                                {status === 'learned' && <span className="chip chip--ok">已学</span>}
                                {status === 'open' && <span className="chip chip--accent">当前</span>}
                                {status === 'later' && <span className="chip">还没学到</span>}
                                <IconArrow width={16} height={16} aria-hidden="true" />
                              </span>
                            </Link>
                          </li>
                        )
                      })}
                  </ul>
                </section>
              ))}
            </>
          )}
        </div>
      </div>
    </>
  )
}

/* ------------------------------------------------------------------ */

function GrammarDetail({ id }) {
  const [progress] = useStore((s) => s.progress)
  const card = grammarById[id]

  if (!card) {
    return (
      <PageHero eyebrow="GRAMMAR" title="找不到这张语法卡" lead="链接可能写错了。回到语法速查，从列表里找。">
        <div className="btn-row grammar-detail__actions">
          <Link to="/grammar" className="btn btn--primary">
            回到语法速查
          </Link>
        </div>
      </PageHero>
    )
  }

  const intro = introducedBy(card.id)
  const status = cardStatus(intro, progress)
  const i = INDEX.findIndex((x) => x.card.id === card.id)
  const prev = INDEX[i - 1]?.card
  const next = INDEX[i + 1]?.card

  return (
    <div className="container grammar-detail">
      <div className="reading">
        <div className="grammar-detail__top">
          <Link to="/grammar" className="grammar-detail__back">
            <IconBack width={18} height={18} />
            <span>语法速查</span>
          </Link>
        </div>
        <div className="eyebrow grammar-detail__eyebrow">GRAMMAR · S{card.stage}</div>

        {intro && (
          <p className="muted grammar-detail__intro">
            {status === 'later' ? (
              <>
                这张卡在{intro.label}「{intro.lesson.titleZh}」学到。你还没学到这一课，可以先看看。
              </>
            ) : (
              <>
                出自{' '}
                <Link to={`/lesson/${intro.lesson.id}`} className="text-link">
                  {intro.label}「{intro.lesson.titleZh}」
                </Link>
              </>
            )}
          </p>
        )}

        <div className="card grammar-detail__card">
          <GrammarCard key={card.id} card={card} headingLevel={1} />
        </div>

        <nav className="grammar-detail__pager" aria-label="其他语法卡">
          {prev ? (
            <Link to={`/grammar/${prev.id}`} className="btn grammar-detail__pager-link">
              <IconBack width={16} height={16} />
              <span>{prev.titleZh}</span>
            </Link>
          ) : (
            <span />
          )}
          {next && (
            <Link to={`/grammar/${next.id}`} className="btn grammar-detail__pager-link">
              <span>{next.titleZh}</span>
              <IconArrow width={16} height={16} />
            </Link>
          )}
        </nav>
      </div>
    </div>
  )
}
