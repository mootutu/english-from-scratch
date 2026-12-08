// Result page of an S3 unit quiz (README "M4a additions > Unit quizzes"): the score and the sections,
// what passing means (the unit lights up on the map; a quiz blocks nothing), the words and phrases
// missed (already in review), the grammar and listening questions missed, every 怎么说更得体 question
// with the notes on all three replies, the grammar to review (tagCards), then back to Today / the Map.
// The attempt is already recorded (lib/gates.recordAttempt) when this renders.
import { Link } from 'react-router-dom'
import { itemById } from '../../content'
import { formatGateDate } from '../../lib/gates'
import { IconArrow } from '../Icons'
import { LEVEL_ZH, quizUnitZh } from './quizShared'
import { GrammarReview, MissedQuestions } from './S1Result'
import WeakItem from './WeakItem'

const pct = (x) => Math.round((x || 0) * 100)

function ScoreCard({ test, result }) {
  return (
    <div className="card test-result__score">
      <div className="test-result__total">
        <span className="test-result__pct mono">{pct(result.total)}%</span>
        <span className="muted">总分 · 通过线 {pct(test.passTotal)}%</span>
      </div>
      <p className="test-result__count">
        答对 <span className="mono">{result.correct}</span> / <span className="mono">{result.scored}</span> 题
      </p>
      {result.skipped > 0 && (
        <p className="muted test-result__skipped">有 {result.skipped} 题因为这台设备放不出声音被跳过，不计分。</p>
      )}
    </div>
  )
}

function SectionScores({ test, result }) {
  const mark = test.passTotal ?? 0.7
  return (
    <section className="section test-result__sections">
      <h2 className="section__title">各部分成绩</h2>
      <ul className="test-result__list">
        {result.sections.map((s) => {
          const ok = s.score != null && s.score >= mark
          return (
            <li key={s.id} className="test-result__row">
              <div className="test-result__row-head">
                <span className="test-result__name">{s.titleZh}</span>
                <span className="mono">{s.score == null ? (s.skipped ? '全部跳过' : '没有题') : `${pct(s.score)}%`}</span>
              </div>
              <div className="test-meter" aria-hidden="true">
                <div className={`test-meter__bar ${ok ? 'is-ok' : ''}`} style={{ width: `${pct(s.score)}%` }} />
                <div className="test-meter__mark" style={{ left: `${pct(mark)}%` }} />
              </div>
              <div className="test-result__row-foot muted">
                <span>
                  参考线 {pct(mark)}%{s.scored > 0 && ` · 答对 ${s.correct} / ${s.scored}`}
                  {s.skipped > 0 && ` · 跳过 ${s.skipped}`}
                </span>
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

/** One 怎么说更得体 question: the situation, the line, the three replies with their notes. */
function FitItem({ q, status, given }) {
  const verdict = status === 'ok' ? '选对了' : status === 'skipped' ? '跳过了' : given ? '没选对' : '没有作答'
  return (
    <li className="card test-fit-review">
      <div className="test-weak__head">
        <p className="test-fit__situation">
          <span className="test-fit__label">情景</span>
          {q.situationZh}
        </p>
        <span className={`chip ${status === 'ok' ? 'chip--ok' : 'chip--accent'}`}>{verdict}</span>
      </div>
      {q.line && (
        <p className="test-fit__line-text">
          <span className="test-fit__label">对方说</span>
          <span lang="en">{q.line}</span>
        </p>
      )}
      <ul className="test-fit__options" aria-label="三种说法和说明">
        {q.options.map((o) => (
          <li key={o.id} className={`test-fit__option is-${o.level} ${given === o.id ? 'is-picked' : ''}`}>
            <div className="test-fit__option-head">
              <span className={`chip ${o.level === 'good' ? 'chip--ok' : ''}`}>{LEVEL_ZH[o.level] || o.level}</span>
              {given === o.id && <span className="test-fit__mine">你选的</span>}
            </div>
            <p className="test-fit__en" lang="en">
              {o.label}
            </p>
            {o.noteZh && <p className="test-fit__note">{o.noteZh}</p>}
          </li>
        ))}
      </ul>
      {q.explainZh && <p className="test-miss__explain">{q.explainZh}</p>}
    </li>
  )
}

/** Every appropriateness question of the attempt with the notes (right or wrong). */
export function AppropriateReview({ questions, result, answers }) {
  if (!questions.length) return null
  const statusOf = Object.fromEntries(result.details.map((d) => [d.questionId, d.status]))
  const right = questions.filter((q) => statusOf[q.id] === 'ok').length
  return (
    <section className="section">
      <div className="section__head">
        <h2 className="section__title">怎么说更得体</h2>
        <span className="mono muted">
          {right} / {questions.length}
        </span>
      </div>
      <p className="muted">三种说法各自为什么得体、生硬或不合适，都在下面。</p>
      <ul className="test-fit__list">
        {questions.map((q) => (
          <FitItem key={q.id} q={q} status={statusOf[q.id]} given={answers[q.id]?.value ?? null} />
        ))}
      </ul>
    </section>
  )
}

export default function QuizResult({ test, result, status, onAgain, built, answers = {} }) {
  const passed = result.passed
  const unitZh = quizUnitZh(test)
  const sections = built?.sections || []
  const questionsById = Object.fromEntries(sections.flatMap((s) => s.questions.map((q) => [q.id, q])))
  const missed = (sectionId) =>
    result.details
      .filter((d) => d.sectionId === sectionId && d.status !== 'ok' && d.status !== 'skipped' && d.status !== 'unscored')
      .map((d) => questionsById[d.questionId])
      .filter(Boolean)
  const vocabMissed = [
    ...new Set(
      result.details
        .filter((d) => d.skill === 'vocab' && d.status === 'wrong' && d.itemId && itemById(d.itemId).item)
        .map((d) => d.itemId),
    ),
  ]
  const questionSections = sections.filter((s) => (s.skill === 'grammar' || s.skill === 'dialogue') && missed(s.id).length)
  const fitQuestions = sections.filter((s) => s.skill === 'appropriate').flatMap((s) => s.questions)
  // Passed in an earlier attempt (this one was practice): passedAt is older than this result.
  const passedBefore = Boolean(status.passedAt && result.at && new Date(status.passedAt) < new Date(result.at))
  // Days until a failed quiz can be retaken (lib/gates.js recordGateResult: retestDays, default 3).
  const retestDays = test.retestDays ?? 3
  const reasons = []
  if (!passed) {
    if (result.tooManySkipped) reasons.push('跳过的题太多，这次的成绩不能判定通过。')
    if (result.total < test.passTotal) reasons.push(`总分 ${pct(result.total)}%，通过线是 ${pct(test.passTotal)}%。`)
  }

  return (
    <div className="container test-result">
      <div className="reading">
        <div className="eyebrow">{test.titleZh}</div>
        <h1 className="test-result__title" tabIndex={-1} data-focus-title>
          {passed ? `你通过了${unitZh}小测` : '这次还没通过'}
        </h1>

        <ScoreCard test={test} result={result} />
        <SectionScores test={test} result={result} />

        <section className="section">
          {passed ? (
            <div className="notice test-block">
              <p>
                {passedBefore
                  ? `${unitZh}在学习地图上亮着，最好成绩 ${pct(status.best)}%。`
                  : `${unitZh}在学习地图上亮起来了。`}
                上面各部分里没到参考线的，复习时多练一练。
              </p>
            </div>
          ) : (
            <>
              {passedBefore && (
                <div className="notice test-block">
                  <p>你之前已经通过了这个小测，{unitZh}在地图上仍然亮着。这次的结果只用来找出要复习的内容。</p>
                </div>
              )}
              <ul className="test-result__reasons">
                {reasons.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
              <p>
                这个小测不挡任何东西，课程照常往下学。把下面没答对的内容复习一下，
                {passedBefore || !status.canRetestAt
                  ? '想再练随时可以再测。'
                  : retestDays <= 1
                    ? '明天再来测。'
                    : `${retestDays} 天后再来测。`}
              </p>
            </>
          )}
        </section>

        {vocabMissed.length > 0 && (
          <section className="section">
            <h2 className="section__title">没答对的词和短语</h2>
            <p className="muted">
              这 <span className="mono">{vocabMissed.length}</span> 个已经加入复习，现在就可以练。
            </p>
            <div className="card test-weak">
              <ul className="test-weak__list">
                {vocabMissed.map((id) => (
                  <WeakItem key={id} itemId={id} />
                ))}
              </ul>
            </div>
          </section>
        )}

        {questionSections.length > 0 && (
          <section className="section">
            <h2 className="section__title">没答对的题</h2>
            {questionSections.map((s) => (
              <div key={s.id} className="card test-weak">
                <div className="test-weak__head">
                  <h3 className="test-weak__title">{s.titleZh}</h3>
                  <span className="mono muted">{pct(result.sections.find((x) => x.id === s.id)?.score)}%</span>
                </div>
                <MissedQuestions questions={missed(s.id)} answers={answers} limit={8} dialogues={s.dialogues || null} />
              </div>
            ))}
          </section>
        )}

        <AppropriateReview questions={fitQuestions} result={result} answers={answers} />

        {result.weakTags?.length > 0 && <GrammarReview testId={test.id} weakTags={result.weakTags} />}

        <section className="section">
          <h2 className="section__title">接下来</h2>
          {!passed && status.canRetestAt && (
            <p className="muted">
              {formatGateDate(status.canRetestAt)} 起可以重测。{retestDays <= 1 ? '在那之前' : '这几天'}照常上课、做复习就好。
            </p>
          )}
          <div className="test-result__actions">
            {passed ? (
              <>
                <Link to="/map" className="btn btn--primary btn--block">
                  看学习地图
                  <IconArrow width={18} height={18} />
                </Link>
                <Link to="/" className="btn btn--block">
                  回到今日任务
                </Link>
                {vocabMissed.length > 0 && (
                  <Link to="/review" className="btn btn--ghost btn--block">
                    去复习
                  </Link>
                )}
              </>
            ) : (
              <>
                <Link to="/" className="btn btn--primary btn--block">
                  回到今日任务
                  <IconArrow width={18} height={18} />
                </Link>
                {vocabMissed.length > 0 && (
                  <Link to="/review" className="btn btn--block">
                    去复习
                  </Link>
                )}
                {status.canRetestAt ? (
                  <button type="button" className="btn btn--block" disabled>
                    重测（{formatGateDate(status.canRetestAt)} 起）
                  </button>
                ) : (
                  <button type="button" className="btn btn--block" onClick={onAgain}>
                    {status.passed ? '再测一次（练习）' : '重测'}
                  </button>
                )}
                <Link to="/map" className="btn btn--ghost btn--block">
                  看学习地图
                </Link>
              </>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}
