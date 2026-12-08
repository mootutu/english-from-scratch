// S1 gate result pieces: the questions missed in a section (with the answer and a Chinese note),
// the grammar to review (cards + lessons from tests/s1.json tagCards), and the writing summary.
// The S2 gate reuses the first two (its question types irregular / dialogue-* are handled here too).
import { Link } from 'react-router-dom'
import { fillGap, langOf } from '../../lib/compare'
import { WRITING_LEVELS, weakTagLinks } from '../../lib/gates'
import AudioButton from '../AudioButton'

/** "第 1 单元第 3 课：你做什么工作" from the lesson id s1-u1-l3 (S2 / S3 lessons: "S2 第 1 单元…"). */
function lessonName(lesson) {
  const m = /-u(\d+)-l(\d+)$/.exec(lesson.id)
  const sm = /^s(\d+)-/.exec(lesson.id)
  const stage = sm && sm[1] !== '1' ? `S${sm[1]} ` : ''
  return m ? `${stage}第 ${m[1]} 单元第 ${m[2]} 课：${lesson.titleZh}` : lesson.titleZh
}

const optionLabel = (q, id) => q.options?.find((o) => o.id === id)?.label ?? id

function Given({ value }) {
  if (value == null || value === '') return <span className="muted">（没有作答）</span>
  return (
    <strong lang={langOf(value) === 'en' ? 'en' : undefined} className="test-miss__given">
      {value}
    </strong>
  )
}

const TYPED = new Set(['cloze', 'irregular', 'dialogue-cloze'])

/** One missed grammar / listening / reading question (S2 also irregular verbs and dialogues). */
function MissedQuestion({ q, given, dialogue }) {
  const typed = TYPED.has(q.type)
  const right = typed ? q.answers[0] : optionLabel(q, q.answer)
  const yours = typed ? given : given != null ? optionLabel(q, given) : null
  return (
    <li className="test-miss">
      {(q.type === 'cloze' || q.type === 'dialogue-cloze' || (q.type === 'irregular' && q.kind === 'cloze')) && (
        <p className="test-miss__sentence" lang="en">
          {fillGap(q.sentence, right)}
        </p>
      )}
      {q.type === 'choice' && (
        <p className="test-miss__sentence" lang={langOf(q.prompt) === 'en' ? 'en' : undefined}>
          {q.prompt}
        </p>
      )}
      {q.type === 'irregular' && q.kind !== 'cloze' && (
        <p className="test-miss__sentence">
          <span lang="en">{q.base}</span>（{q.zh}）的过去式
        </p>
      )}
      {q.type === 'dialogue-choice' && (
        <p className="test-miss__sentence" lang={langOf(q.prompt) === 'en' ? 'en' : undefined}>
          {q.prompt}
        </p>
      )}
      {q.type === 'reading' && (
        <p className="test-miss__sentence" lang={langOf(q.prompt) === 'en' ? 'en' : undefined}>
          {q.prompt}
        </p>
      )}
      {q.type === 'listen-pick' && (
        <div className="test-miss__listen">
          <AudioButton audio={q.listen.audio} text={q.listen.fallbackText} ariaLabel="再听一遍" />
          <span className="test-miss__sentence" lang="en">
            {q.text || q.listen.fallbackText}
          </span>
        </div>
      )}
      <p className="test-miss__answer">
        你的答案 <Given value={yours} />
        <span aria-hidden="true"> · </span>
        这里应该是{' '}
        <strong lang={langOf(right) === 'en' ? 'en' : undefined} className="test-miss__right">
          {right}
        </strong>
      </p>
      {q.explainZh && <p className="test-miss__explain">{q.explainZh}</p>}
      {dialogue && (
        <details className="test-miss__dialogue">
          <summary>看对话原文{dialogue.titleZh ? `：${dialogue.titleZh}` : ''}</summary>
          <ol className="test-dlg__lines">
            {dialogue.lines.map((l, i) => (
              <li key={`${i}-${l.en}`} className="test-dlg__line">
                {l.speaker && <span className="test-dlg__speaker">{l.speaker}</span>}
                <span lang="en">{l.en}</span>
              </li>
            ))}
          </ol>
        </details>
      )}
    </li>
  )
}

/** Up to `limit` missed questions of a section (`dialogues`: the S2 listening section's dialogues). */
export function MissedQuestions({ questions, answers, limit = 4, dialogues = null }) {
  if (!questions.length) return <p className="muted">这一部分全部答对了。</p>
  return (
    <>
      <ul className="test-miss__list">
        {questions.slice(0, limit).map((q) => (
          <MissedQuestion
            key={q.id}
            q={q}
            given={answers[q.id]?.value ?? null}
            dialogue={dialogues && q.dialogueId ? dialogues.find((d) => d.id === q.dialogueId) || null : null}
          />
        ))}
      </ul>
      {questions.length > limit && <p className="muted test-weak__more">还有 {questions.length - limit} 题，没有全部列出。</p>}
    </>
  )
}

/** Grammar to review: each weak tag with its grammar cards and the lessons that teach them. */
export function GrammarReview({ testId, weakTags }) {
  const links = weakTagLinks(
    testId,
    weakTags.map((t) => t.tag),
  )
  if (!links.length) return null
  return (
    <section className="section">
      <h2 className="section__title">要复习的语法</h2>
      <p className="muted">按错的题数排列。先看语法卡，再回到对应的课做一遍练习。</p>
      <ul className="test-grammar__list">
        {links.map((l, i) => (
          <li key={l.tag} className="card test-grammar">
            <div className="test-weak__head">
              <h3 className="test-weak__title">{l.labelZh}</h3>
              <span className="mono muted">
                错 {weakTags[i].wrong} / {weakTags[i].total}
              </span>
            </div>
            {l.cards.length > 0 ? (
              <div className="test-grammar__links">
                {l.cards.map((c) => (
                  <Link key={c.id} to={`/grammar/${c.id}`} className="btn btn--sm">
                    语法卡：{c.titleZh}
                  </Link>
                ))}
                {l.lessons.map((lesson) => (
                  <Link key={lesson.id} to={`/lesson/${lesson.id}`} className="btn btn--sm btn--ghost">
                    {lessonName(lesson)}
                  </Link>
                ))}
              </div>
            ) : (
              <p className="muted">
                可以在<Link to="/grammar">语法卡</Link>里找到相关内容。
              </p>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}

/** What the learner wrote, its points and the self-assessment. */
export function WritingSummary({ writing, sentences }) {
  if (!writing) return null
  const level = WRITING_LEVELS.find((l) => l.key === writing.self)
  return (
    <section className="section">
      <h2 className="section__title">你的写作</h2>
      <div className="card test-write__mine">
        <div className="test-write__mine-head">
          <span className="chip">
            格式得分 {writing.points} / {writing.max}
          </span>
          {level && <span className="chip chip--ok">自评：{level.zh}</span>}
        </div>
        {writing.text ? (
          <p lang="en" className="test-write__mine-text">
            {writing.text}
          </p>
        ) : (
          <p className="muted">这次没有写。</p>
        )}
        {sentences.some((s) => !s.ok) && (
          <ol className="test-write__sentences">
            {sentences.map((s, i) => (
              <li key={`${i}-${s.text}`} className={`test-write__sentence ${s.ok ? 'is-ok' : 'is-issue'}`}>
                <span lang="en" className="test-write__sentence-text">
                  {s.text}
                </span>
                <span className="test-write__sentence-note">
                  {s.ok ? '格式通过' : s.issues.map((x) => x.titleZh).join('；')}
                </span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  )
}
