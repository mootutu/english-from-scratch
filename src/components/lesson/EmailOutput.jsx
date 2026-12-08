import { Link } from 'react-router-dom'
import { writeTasksById } from '../../content'
import { kindZh, taskUnlocked, wordRangeZh } from '../../lib/portfolio'
import { useStore } from '../../lib/storage'
import NextButton from './NextButton'

/**
 * C 日 output of an S3 lesson whose `output` names an email task (`output.writeTaskId`, README
 * "M4a additions"): the email is written on #/write/:taskId (EmailEditor), not inside the lesson.
 * The task usually opens when this lesson is done (its afterLessonId), so the step says so and the
 * lesson summary links to it; a task that is already open is linked from here.
 * Props: lesson, onDone() (finish the lesson), blockedNote (A/B not done: shown instead of 完成本课)
 */
export default function EmailOutput({ lesson, onDone, blockedNote = null }) {
  const [progress] = useStore((s) => s.progress)
  const [portfolio] = useStore((s) => s.portfolio)
  const [drafts] = useStore((s) => s.drafts)
  const task = writeTasksById[lesson.output?.writeTaskId]
  const open = task ? taskUnlocked(task, progress) : false
  const written = task ? (portfolio || []).filter((e) => e && e.taskId === task.id).length : 0
  const draft = task ? String(drafts?.[task.id]?.text || '').trim() : ''
  const opensAfterThis = task && !open && task.afterLessonId === lesson.id

  return (
    <div className="lesson-output lesson-email">
      {task ? (
        <div className="card lesson-email__card">
          <p className="eyebrow lesson-email__kind">
            {kindZh(task)} · {wordRangeZh(task)}
          </p>
          <h3 className="lesson-email__title">
            {task.titleZh}
            <span className="muted lesson-email__en" lang="en">
              {task.titleEn}
            </span>
          </h3>
          <p className="lesson-output__prompt">{task.promptZh}</p>
          {written > 0 ? (
            <p className="lesson-email__state">
              <span className="chip chip--ok">已写好</span> 存进了作品集，想改可以再打开。
            </p>
          ) : open ? (
            <p className="lesson-email__state muted">{draft ? '有一篇草稿还没写完。' : '写完存进作品集，还可以导出求反馈。'}</p>
          ) : (
            <p className="lesson-email__state muted">
              {opensAfterThis
                ? '学完这一课，这封邮件就会打开：小结里有入口，今日任务里也会出现。'
                : '这封邮件还没打开，学完对应的课就会打开。'}
            </p>
          )}
          {(open || written > 0) && (
            <Link to={`/write/${task.id}`} className="btn btn--primary lesson-email__go">
              {written > 0 ? '打开这封邮件' : draft ? '接着写这封邮件' : '去写这封邮件'}
            </Link>
          )}
        </div>
      ) : (
        <p className="muted">这一课的邮件任务正在制作。</p>
      )}
      {blockedNote ? (
        <div className="notice notice--warn lesson-output__blocked">
          <p>{blockedNote}</p>
        </div>
      ) : (
        <NextButton label="完成本课，看小结" onClick={onDone} primary={!open || written > 0} />
      )}
    </div>
  )
}
