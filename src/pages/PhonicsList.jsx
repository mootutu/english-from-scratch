import { Link } from 'react-router-dom'
import PageHero from '../components/PageHero'
import { IconArrow } from '../components/Icons'
import { lessons, testsById } from '../content'
import PhonicsIllo from '../illustrations/PhonicsIllo'
import { formatGateDate, testStatus } from '../lib/gates'
import { isLessonUnlocked, nextLesson } from '../lib/learning'
import { useStore } from '../lib/storage'
import './Phonics.css'
import './Test.css'

const GATE_ID = 'test_s0'

const LAYERS = [
  { layer: 1, zh: '第 1 层 · 短元音', desc: '5 个短元音加单辅音，词族 -at -an -ig -op -ug -en。' },
  { layer: 2, zh: '第 2 层 · 二合字母', desc: '两个字母读一个音：sh、ch、th、ck、ng 等。' },
  { layer: 3, zh: '第 3 层 · 辅音连缀', desc: '两三个辅音连在一起，中间不插音，词尾不吞音。' },
]

function starText(stars = 0) {
  return '★'.repeat(stars) + '☆'.repeat(Math.max(0, 3 - stars))
}

function StatusChip({ rec, unlocked }) {
  if (rec?.status === 'done') {
    return (
      <span className="phonics-list__status">
        <span className="chip chip--ok">已完成</span>
        <span className="phonics-stars" role="img" aria-label={`${rec.stars || 0} 颗星`}>
          {starText(rec.stars)}
        </span>
      </span>
    )
  }
  if (!unlocked) return <span className="chip">未解锁</span>
  if (rec?.status === 'started') return <span className="chip chip--accent">进行中</span>
  return <span className="chip chip--accent">可以开始</span>
}

/** S0 gate call-to-action: prominent once all lessons are done, a quiet link before that. */
function GateCard({ progress, allDone }) {
  const test = testsById[GATE_ID]
  if (!test) return null
  const st = testStatus(GATE_ID, progress)
  const best = st.best != null ? `最好成绩 ${Math.round(st.best * 100)}%` : ''
  let chip
  if (!st.attempts) chip = <span className="chip">未参加</span>
  else if (st.passed) chip = <span className="chip chip--ok">已通过 · {best}</span>
  else if (st.canRetestAt) {
    chip = (
      <span className="chip chip--accent">
        {best} · {formatGateDate(st.canRetestAt)} 起可重测
      </span>
    )
  } else chip = <span className="chip chip--accent">{best} · 可以重测</span>
  const main = allDone && !st.passed
  return (
    <section className={`card test-gate-card ${main ? 'test-gate-card--main' : ''}`} aria-labelledby="phonics-gate-title">
      <div className="eyebrow">GATE · STAGE 0</div>
      <h2 className="test-gate-card__title" id="phonics-gate-title">
        {st.passed ? '你已经通过 S0 关卡' : allDone ? '12 课都学完了，可以参加 S0 关卡' : 'S0 关卡：学完 12 课后来测一测'}
      </h2>
      <p className="test-gate-card__desc">
        约 {test.minutes} 分钟，测字母音、拼读、最小对立词和问候语。通过后进入 S1 课程。
      </p>
      <div className="test-gate-card__foot">
        {chip}
        <Link to={`/test/${GATE_ID}`} className={`btn ${main ? 'btn--primary' : 'btn--sm'}`}>
          {st.passed ? '查看关卡' : allDone ? '去参加关卡' : '先看看关卡'}
          <IconArrow width={16} height={16} />
        </Link>
      </div>
    </section>
  )
}

export default function PhonicsList() {
  const [progress] = useStore((s) => s.progress)
  const done = lessons.filter((l) => progress.lessons[l.id]?.status === 'done').length
  const pct = lessons.length ? Math.round((done / lessons.length) * 100) : 0
  const next = nextLesson(progress)

  return (
    <>
      <PageHero
        eyebrow="STAGE 0 · PHONICS"
        title="Phonics"
        titleZh="拼读"
        lead="把字母音一个一个连起来，就能读出整个词：c → a → t → cat。共 12 课，分三层，按顺序解锁。"
        art={<PhonicsIllo />}
      >
        <div className="phonics-list__summary">
          <div className="phonics-list__summary-row">
            <span>
              已完成 <span className="mono">{done}</span> / <span className="mono">{lessons.length}</span> 课
            </span>
            <span className="mono muted">{pct}%</span>
          </div>
          <div
            className="progress"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={lessons.length}
            aria-valuenow={done}
            aria-label="拼读课进度"
          >
            <div className="progress__bar" style={{ width: `${pct}%` }} />
          </div>
          {next ? (
            <Link to={`/phonics/${next.id}`} className="btn btn--primary phonics-list__cta">
              {progress.lessons[next.id]?.status === 'started' ? '继续' : '开始'}第 {next.order} 课
              <IconArrow width={18} height={18} />
            </Link>
          ) : (
            <p className="muted phonics-list__alldone">12 课都学完了。拼读词会出现在每天的复习里。</p>
          )}
        </div>
      </PageHero>

      <div className="container">
        <div className="reading">
          <GateCard progress={progress} allDone={!next} />
          {LAYERS.map(({ layer, zh, desc }) => {
            const group = lessons.filter((l) => l.layer === layer)
            if (!group.length) return null
            return (
              <section className="section phonics-list__layer" key={layer}>
                <div className="section__head">
                  <h2 className="section__title">{zh}</h2>
                  <span className="mono muted phonics-list__count">{group.length} 课</span>
                </div>
                <p className="muted phonics-list__desc">{desc}</p>
                <ul className="entry-list">
                  {group.map((l) => {
                    const rec = progress.lessons[l.id]
                    const unlocked = isLessonUnlocked(l.id, progress)
                    const body = (
                      <>
                        <span className="entry__index">{String(l.order).padStart(2, '0')}</span>
                        <span className="phonics-list__text">
                          <span className="entry__title">{l.titleZh}</span>
                          <span className="entry__meta">
                            {l.titleEn} · {l.words.length} 个词
                          </span>
                        </span>
                        <StatusChip rec={rec} unlocked={unlocked} />
                      </>
                    )
                    return (
                      <li key={l.id}>
                        {unlocked ? (
                          <Link to={`/phonics/${l.id}`} className="entry phonics-list__entry">
                            {body}
                          </Link>
                        ) : (
                          <div className="entry phonics-list__entry is-locked" aria-disabled="true">
                            {body}
                          </div>
                        )}
                      </li>
                    )
                  })}
                </ul>
              </section>
            )
          })}
        </div>
      </div>
    </>
  )
}
