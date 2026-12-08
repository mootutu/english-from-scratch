import { Link, useParams, useSearchParams } from 'react-router-dom'
import { IconBack } from '../components/Icons'
import PageHero from '../components/PageHero'
import RolePlay from '../components/roleplay/RolePlay'
import { allLessonsById, s3Lessons, stageLessons } from '../content'
import { s3Unlocked } from '../lib/learning'
import { hasRoleplay, isRoleplayUnlocked, roleplayStatus } from '../lib/roleplay'
import { useStore } from '../lib/storage'
import './Dialogue.css'

/** 1, 2, 3 … from the lesson's stage field, else its id (s1- / s2- / s3-). */
function stageOf(lesson) {
  if (lesson.stage) return lesson.stage
  const m = String(lesson.id).match(/^s(\d)-/)
  return m ? Number(m[1]) : 0
}

function lessonNumber(lesson) {
  const inUnit = (stageLessons[stageOf(lesson)] || []).filter((l) => l.unit === lesson.unit)
  const i = inUnit.findIndex((l) => l.id === lesson.id)
  return i >= 0 ? i + 1 : lesson.order
}

function eyebrowFor(lesson) {
  return `S${stageOf(lesson)} · UNIT ${lesson.unit} · LESSON ${lessonNumber(lesson)}`
}

const pct = (x) => `${Math.round((Number(x) || 0) * 100)}%`

/**
 * #/dialogue/:id — role-play of a lesson dialogue (content/README.md "M4a additions > Role-play page").
 * ?side=A|B picks the speaker the learner plays (default: the lesson's roleplay.learner).
 */
export default function Dialogue() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const [progress] = useStore((s) => s.progress)
  const lesson = allLessonsById[id]

  if (!lesson || !lesson.dialogue) {
    return (
      <PageHero eyebrow="角色扮演" title="找不到这段对话" lead="链接里的课号可能写错了。回到学习地图，从课里进入角色扮演。">
        <div className="btn-row rpp-hero__actions">
          <Link to="/map" className="btn btn--primary">
            打开学习地图
          </Link>
          <Link to="/" className="btn">
            回到今日任务
          </Link>
        </div>
      </PageHero>
    )
  }

  if (!hasRoleplay(lesson)) {
    return (
      <PageHero
        eyebrow={eyebrowFor(lesson)}
        title="这一课没有角色扮演"
        titleZh={lesson.titleZh}
        lead="角色扮演从 S3 开始，每一课的对话都可以扮演其中一个人。这一课的对话可以在课里听，用「影子跟读」跟着说，也可以选一个角色来说。"
      >
        <div className="btn-row rpp-hero__actions">
          <Link to={`/lesson/${lesson.id}`} className="btn btn--primary">
            回到这一课
          </Link>
          <Link to="/map" className="btn">
            看学习地图
          </Link>
        </div>
      </PageHero>
    )
  }

  if (!isRoleplayUnlocked(lesson.id, progress)) {
    const stageClosed = stageOf(lesson) === 3 && !s3Unlocked(progress)
    const open = s3Lessons.find((l) => progress.lessons[l.id]?.status !== 'done')
    return (
      <PageHero
        eyebrow={eyebrowFor(lesson)}
        title={stageClosed ? 'S2 关卡还没通过' : '这一课还没解锁'}
        titleZh={lesson.titleZh}
        lead={
          stageClosed
            ? 'S3 的课和角色扮演会用到 S2 学过的句子和语法。通过 S2 关卡后，S3 的课会按顺序打开，每一课都有角色扮演。'
            : '课要按顺序学，角色扮演用的是这一课对话里的句子。学完前一课，这一课和它的角色扮演就会打开。'
        }
      >
        <div className="btn-row rpp-hero__actions">
          {stageClosed ? (
            <Link to="/test/test_s2" className="btn btn--primary">
              去看 S2 关卡
            </Link>
          ) : (
            open && (
              <Link to={`/lesson/${open.id}`} className="btn btn--primary">
                去第 {lessonNumber(open)} 课：{open.titleZh}
              </Link>
            )
          )}
          <Link to="/map" className="btn">
            看学习地图
          </Link>
        </div>
      </PageHero>
    )
  }

  const status = roleplayStatus(lesson.id, progress)
  const side = params.get('side') || undefined
  const title = lesson.dialogue.titleZh || lesson.titleZh
  const subZh = lesson.titleZh !== title ? lesson.titleZh : ''

  return (
    <div className="container rpp">
      <div className="reading">
        <div className="rpp__top">
          <Link to={`/lesson/${lesson.id}`} className="rpp__back">
            <IconBack width={18} height={18} />
            <span>回到这一课</span>
          </Link>
          {status.done && (
            <span className="chip chip--ok rpp__status">
              做过 · 最好 {pct(status.best)}
            </span>
          )}
        </div>

        <header className="rpp__head">
          <div className="eyebrow">{eyebrowFor(lesson)} · 角色扮演</div>
          <h1 className="rpp__title">{title}</h1>
          {(subZh || lesson.titleEn) && (
            <p className="muted rpp__sub">
              {subZh}
              {subZh && lesson.titleEn && ' · '}
              {lesson.titleEn && <span lang="en">{lesson.titleEn}</span>}
            </p>
          )}
        </header>

        <RolePlay key={`${lesson.id}:${side || ''}`} lessonId={lesson.id} side={side} />
      </div>
    </div>
  )
}
