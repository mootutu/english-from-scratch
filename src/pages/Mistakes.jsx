import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import AudioButton from '../components/AudioButton'
import PageHero from '../components/PageHero'
import { IconCheck } from '../components/Icons'
import ExerciseRenderer from '../components/exercises/ExerciseRenderer'
import { itemById } from '../content'
import { isSilent, stopAll } from '../lib/audio'
import { useCanSpeak } from '../lib/capability'
import { langOf } from '../lib/compare'
import {
  CATEGORIES,
  EXERCISE_TYPE_ZH,
  KIND_ZH,
  categoriesById,
  exercisePrompt,
  gateLabel,
  groupMistakes,
  isDueNow,
  itemDisplay,
  lessonLabel,
  markCleared,
  duePushPreview,
  pushDueMistakes,
  pushToReview,
  sourceZh,
  whenZh,
} from '../lib/mistakes'
import { useStore } from '../lib/storage'
import './Mistakes.css'

/** What the learner has to hear to answer, or null when the exercise doesn't depend on sound. */
function listeningSource(ex) {
  if (!ex) return null
  if (ex.type === 'listenPick') {
    const item = itemById(ex.itemId || '').item
    return item ? { audio: item.audio, fallbackText: item.say || item.en } : null
  }
  if (ex.type === 'dictation') return { audio: ex.audio, fallbackText: ex.say || ex.text }
  if (ex.type === 'choice' && ex.promptAudio) {
    const pa = ex.promptAudio
    return { audio: pa.audio, fallbackText: pa.say || pa.text }
  }
  return null
}

/** Inline redo of a lesson exercise. A correct answer clears the mistake. */
function RedoPanel({ entry, id, onCleared, onClose }) {
  const [run, setRun] = useState(0)
  const [result, setResult] = useState(null) // null | 'ok' | 'bad'
  const canSpeak = useCanSpeak()
  const source = listeningSource(entry.exercise)
  const silent = source ? isSilent(source, canSpeak) : false

  function handleResult(correct) {
    if (result) return
    if (correct) {
      markCleared(entry.itemId)
      // Only an open mistake is kept in place; one already cleared stays in the 已过关 list.
      if (!entry.cleared) onCleared(entry.key)
      setResult('ok')
    } else {
      setResult('bad')
    }
  }

  function again() {
    stopAll()
    setResult(null)
    setRun((r) => r + 1)
  }

  return (
    <div className="mistake-redo" id={id}>
      {silent ? (
        <div className="notice notice--warn">
          <p>这台设备没有英语发音，这道题现在听不到声音。换到有发音的浏览器（比如 iPhone 的 Safari 或电脑上的 Edge）再来重练。</p>
        </div>
      ) : (
        <div className="card mistake-redo__card">
          <ExerciseRenderer key={`${entry.key}:${run}`} exercise={entry.exercise} onResult={handleResult} />
        </div>
      )}
      {result === 'ok' && (
        <p className="feedback feedback--ok mistake-redo__verdict" role="status">
          这次做对了，这题记为已过关。以后再错，它会回到这里。
        </p>
      )}
      {result === 'bad' && (
        <p className="feedback feedback--bad mistake-redo__verdict" role="status">
          这次还没做对。先看看上面的说明，过一会儿再做一遍，记得更牢。
        </p>
      )}
      <div className="btn-row mistake-redo__actions">
        {result === 'bad' && (
          <button type="button" className="btn btn--sm" onClick={again}>
            再做一遍
          </button>
        )}
        <button type="button" className="btn btn--sm btn--ghost" onClick={onClose}>
          收起
        </button>
      </div>
    </div>
  )
}

function EntryMeta({ entry, now }) {
  // Where it was missed: a lesson, a stage gate's grammar question (「S2 关卡」) or a unit quiz's (「S3 第 1 单元小测」).
  const lesson = lessonLabel(entry.lessonId) || gateLabel(entry.exercise)
  return (
    <p className="mistake__meta">
      <span>最近一次：{whenZh(entry.lastTs, now)}</span>
      <span>错过 {entry.count} 次</span>
      {lesson && <span>{lesson}</span>}
    </p>
  )
}

function MistakeEntry({ entry, srs, now, open, onToggle, onCleared, onPushed, clearedHere }) {
  const redoId = `mistake-redo-${entry.key}`
  const done = entry.cleared || clearedHere

  if (entry.type === 'item') {
    const d = itemDisplay(entry.kind, entry.item)
    const due = isDueNow(entry.itemId, srs, now)
    return (
      <article className={`card mistake ${done ? 'is-cleared' : ''}`}>
        <div className="mistake__top">
          <span className="chip">{KIND_ZH[entry.kind] || '复习项'}</span>
          {entry.cleared === 'review' && (
            <span className="chip chip--ok">
              <IconCheck width={14} height={14} /> 复习时已答对
            </span>
          )}
        </div>
        <div className="mistake__body">
          <div className="mistake__main">
            <p className="mistake__en" lang="en">
              {d.en}
            </p>
            {d.zh && <p className="mistake__zh">{d.zh}</p>}
          </div>
          {(d.audio || d.say) && <AudioButton audio={d.audio} text={d.say} ariaLabel={d.audioLabel || `播放 ${d.en}`} />}
        </div>
        <EntryMeta entry={entry} now={now} />
        <div className="btn-row mistake__actions">
          <button
            type="button"
            className={`btn btn--sm ${due ? 'is-done' : ''}`}
            aria-disabled={due}
            onClick={() => !due && onPushed([entry.itemId], `「${d.en}」`)}
          >
            {due ? (
              <>
                <IconCheck width={16} height={16} /> 已在今天的复习里
              </>
            ) : (
              '推回复习'
            )}
          </button>
        </div>
      </article>
    )
  }

  const ex = entry.exercise
  const prompt = exercisePrompt(ex)
  return (
    <article className={`card mistake ${done ? 'is-cleared' : ''}`}>
      <div className="mistake__top">
        <span className="chip">
          {sourceZh(ex)} · {EXERCISE_TYPE_ZH[ex.type] || '练习'}
        </span>
        {done && (
          <span className="chip chip--ok">
            <IconCheck width={14} height={14} /> 已过关
          </span>
        )}
      </div>
      <p className="mistake__prompt" lang={langOf(prompt)}>
        {prompt}
      </p>
      <EntryMeta entry={entry} now={now} />
      <div className="btn-row mistake__actions">
        <button
          type="button"
          className={`btn btn--sm ${open ? '' : 'btn--primary'}`}
          aria-expanded={open}
          aria-controls={open ? redoId : undefined}
          onClick={onToggle}
        >
          {open ? '收起重练' : '重练'}
        </button>
      </div>
      {open && <RedoPanel entry={entry} id={redoId} onCleared={onCleared} onClose={onToggle} />}
    </article>
  )
}

function EntryList({ entries, ...rest }) {
  return (
    <ul className="mistake-list">
      {entries.map((e) => (
        <li key={e.key}>
          <MistakeEntry
            entry={e}
            open={rest.openKey === e.key}
            onToggle={() => rest.onToggle(e.key)}
            clearedHere={rest.clearedHere.has(e.key)}
            srs={rest.srs}
            now={rest.now}
            onCleared={rest.onCleared}
            onPushed={rest.onPushed}
          />
        </li>
      ))}
    </ul>
  )
}

function CategorySection({ cat, entries, listProps, now }) {
  const items = entries.filter((e) => e.type === 'item')
  const pushable = items.filter((e) => !isDueNow(e.itemId, listProps.srs, now))
  const headId = `mistakes-cat-${cat.id}`
  return (
    <section className="mistakes-cat" aria-labelledby={headId}>
      <div className="mistakes-cat__head">
        <div>
          <h2 id={headId} className="section__title mistakes-cat__title">
            {cat.zh}
          </h2>
          <p className="mistakes-cat__meta muted">
            {cat.descZh}
          </p>
        </div>
        {items.length > 0 && (
          <button
            type="button"
            className={`btn btn--sm mistakes-cat__push ${pushable.length ? '' : 'is-done'}`}
            aria-disabled={!pushable.length}
            onClick={() => pushable.length && listProps.onPushed(pushable.map((e) => e.itemId), `${pushable.length} 个`)}
          >
            {pushable.length ? (
              `全部推回复习（${pushable.length}）`
            ) : (
              <>
                <IconCheck width={16} height={16} /> 都在今天的复习里
              </>
            )}
          </button>
        )}
      </div>
      <EntryList entries={entries} {...listProps} />
    </section>
  )
}

export default function Mistakes() {
  const [mistakes] = useStore((s) => s.mistakes)
  const [srs] = useStore((s) => s.srs)
  const [filter, setFilter] = useState('all')
  const [openKey, setOpenKey] = useState(null)
  // Exercises cleared during this visit stay where they are (with their feedback) until the page is left.
  const [clearedHere, setClearedHere] = useState(() => new Set())
  const [status, setStatus] = useState('')
  // The page's clock: fixed per render pass, moved on after each push so pushed cards read as due.
  const [mountedAt] = useState(() => new Date())
  const [now, setNow] = useState(mountedAt)
  // 定期推回 (at most once every 3 days): what the mount effect below is about to push.
  const [autoPushed] = useState(() => duePushPreview(mountedAt)?.length || 0)
  const statusTimer = useRef(null)

  useEffect(() => {
    pushDueMistakes(mountedAt)
    return () => {
      stopAll()
      clearTimeout(statusTimer.current)
    }
  }, [mountedAt])

  const { entries } = useMemo(() => groupMistakes(mistakes, srs), [mistakes, srs])
  const isActive = (e) => !e.cleared || clearedHere.has(e.key)
  const active = entries.filter(isActive)
  const cleared = entries.filter((e) => !isActive(e))

  const activeBy = Object.fromEntries(CATEGORIES.map((c) => [c.id, []]))
  const totalBy = Object.fromEntries(CATEGORIES.map((c) => [c.id, 0]))
  // Counts are what is still open (an exercise just cleared here no longer counts).
  const openBy = Object.fromEntries(CATEGORIES.map((c) => [c.id, 0]))
  for (const e of entries) {
    totalBy[e.category] += 1
    if (!e.cleared) openBy[e.category] += 1
  }
  for (const e of active) activeBy[e.category].push(e)
  const openCount = entries.filter((e) => !e.cleared).length
  const chipCats = CATEGORIES.filter((c) => totalBy[c.id] > 0)
  const current = filter !== 'all' && totalBy[filter] ? filter : 'all'

  function say(text) {
    setStatus(text)
    clearTimeout(statusTimer.current)
    statusTimer.current = setTimeout(() => setStatus(''), 6000)
  }

  function onPushed(itemIds, what) {
    const { pushed, enrolled } = pushToReview(itemIds)
    setNow(new Date())
    if (pushed + enrolled === 0) say(`${what}已经在今天的复习里了。`)
    else say(`已把${what}放进今天的复习。`)
  }

  function onToggle(key) {
    stopAll()
    setOpenKey((k) => (k === key ? null : key))
  }

  function onCleared(key) {
    setClearedHere((prev) => new Set(prev).add(key))
  }

  const listProps = { srs, now, openKey, onToggle, clearedHere, onCleared, onPushed }
  const shownCats = (current === 'all' ? CATEGORIES : [categoriesById[current]]).filter((c) => activeBy[c.id].length)
  const shownCleared = current === 'all' ? cleared : cleared.filter((e) => e.category === current)

  return (
    <>
      <PageHero
        eyebrow="MISTAKES"
        title="Mistakes"
        titleZh="错题本"
        lead="课程练习、复习和测试里答错的题会自动收到这里，按类型分好。单词和语块可以推回复习，课程里的题可以直接重练，做对了就算过关。没过关的词每隔几天会自动回到复习里。"
      />

      <section className="container section mistakes" aria-label="错题">
        <p className="sr-only" role="status" aria-live="polite">
          {status}
        </p>

        {autoPushed > 0 && (
          <div className="notice mistakes__auto">
            <p>
              最近 30 天还没过关的 {autoPushed} 个词和语块已经放回今天的复习。{' '}
              <Link to="/review" className="text-link">
                去复习
              </Link>
            </p>
          </div>
        )}

        {entries.length === 0 ? (
          <div className="card mistakes-empty">
            <p className="mistakes-empty__lead">还没有错题。</p>
            <p className="muted">
              做课程练习、每日复习、单元小测和阶段测试时，答错的题会自动记在这里，按三单、时态、冠词、语序、介词、发音等分类。
              你可以随时回来重练。
            </p>
            <div className="btn-row">
              <Link to="/" className="btn btn--primary">
                回到今日任务
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className="mistakes-filter" role="group" aria-label="按类型筛选">
              <button
                type="button"
                className={`chip mistakes-filter__chip ${current === 'all' ? 'chip--accent' : ''}`}
                aria-pressed={current === 'all'}
                onClick={() => setFilter('all')}
              >
                全部 <span className="mistakes-filter__count">{openCount}</span>
              </button>
              {chipCats.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className={`chip mistakes-filter__chip ${current === c.id ? 'chip--accent' : ''}`}
                  aria-pressed={current === c.id}
                  onClick={() => setFilter(c.id)}
                >
                  {c.zh} <span className="mistakes-filter__count">{openBy[c.id]}</span>
                </button>
              ))}
            </div>
            <p className="mistakes__summary muted">
              待巩固 <span className="mono">{openCount}</span> 条 · 已过关{' '}
              <span className="mono">{entries.length - openCount}</span> 条
            </p>

            {shownCats.length === 0 && (
              <div className="card mistakes-empty">
                <p className="mistakes-empty__lead">
                  {current === 'all' ? '错题都过关了。' : `「${categoriesById[current].zh}」的题都过关了。`}
                </p>
                <p className="muted">新的错题会自动出现在这里。过关的题收在下面，想巩固可以再练。</p>
              </div>
            )}

            {shownCats.map((c) => (
              <CategorySection key={c.id} cat={c} entries={activeBy[c.id]} listProps={listProps} now={now} />
            ))}

            {shownCleared.length > 0 && (
              <details className="mistakes-cleared">
                <summary className="mistakes-cleared__summary">已过关 {shownCleared.length} 条</summary>
                <p className="muted mistakes-cleared__note">
                  重练做对，或者在复习里答对过的题。以后再错，会回到上面。
                </p>
                <EntryList entries={shownCleared} {...listProps} />
              </details>
            )}
          </>
        )}
      </section>
    </>
  )
}
