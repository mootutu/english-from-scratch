import { Link } from 'react-router-dom'
import { roleplayStatus } from '../../lib/roleplay'
import { useStore } from '../../lib/storage'
import RolePlay from '../roleplay/RolePlay'
import NextButton from './NextButton'

const pct = (x) => `${Math.round((Number(x) || 0) * 100)}%`

/**
 * C 日 角色扮演 (S3, README "M4a additions > Role-play page"): the lesson's role-play embedded in the
 * lesson (the lesson logs its own minutes), with its status from progress.roleplay, a link to the
 * role-play page (#/dialogue/:id) and a way on without doing it.
 * Props: lesson, onNext() (after the role-play's 完成角色扮演, or when skipping), nextLabel
 */
export default function RoleplayStep({ lesson, onNext, nextLabel }) {
  const [progress] = useStore((s) => s.progress)
  const st = roleplayStatus(lesson.id, progress)
  return (
    <div className="lesson-roleplay">
      <p className="muted lesson-step__lead">
        用这一课的对话演一遍：你演其中一个人，另一个人由手机读出来。轮到你时，能说就用英语说出来，不方便说就选句子。
      </p>
      <p className="lesson-roleplay__status">
        {st.done ? (
          <>
            <span className="chip chip--ok">已演过</span>
            <span className="muted">
              最好一次 {pct(st.best)} 的句子第一次就过了{st.last != null && st.last !== st.best ? `，上次 ${pct(st.last)}` : ''}
              。可以再演一遍，或者换个角色。
            </span>
          </>
        ) : (
          <span className="muted">演完会记下你第一次就说对（选对）的句子有多少。</span>
        )}
      </p>
      <div className="lesson-roleplay__embed">
        <RolePlay lessonId={lesson.id} onDone={onNext} logMinutes={false} headingLevel={3} />
      </div>
      <p className="lesson-roleplay__links">
        <Link to={`/dialogue/${lesson.id}`} className="text-link">
          在单独的页面里练这段角色扮演
        </Link>
      </p>
      <NextButton label={st.done ? nextLabel : `先跳过，${nextLabel}`} onClick={onNext} primary={false} />
    </div>
  )
}
