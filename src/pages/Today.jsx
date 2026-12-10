import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import ExternalLog from '../components/ExternalLog'
import InstallPrompt from '../components/InstallPrompt'
import PageHero from '../components/PageHero'
import StudyCalendar from '../components/StudyCalendar'
import { IconAbc, IconArrow, IconBlocks, IconChat, IconCheck, IconEar } from '../components/Icons'
import { IconFolder, IconMistakes, IconPen, IconVerb } from '../components/lesson/toolIcons'
import HomeIllo from '../illustrations/HomeIllo'
import { chunks, grammarCards, irregularVerbs, letters, links, pairs, testsById } from '../content'
import { useCanSpeak } from '../lib/capability'
import { testStatus } from '../lib/gates'
import { pushDueMistakes } from '../lib/mistakes'
import { wordsLearnt } from '../lib/progressStats'
import {
  buildTodayPlan,
  courseTarget,
  formatShortDate,
  isFirstVisit,
  learningStats,
  nextStep,
  s1AllDone,
  s2AllDone,
  s3AllDone,
  S0_GATE_ID,
  S1_GATE_ID,
  S1_PLANNED_LESSONS,
  S2_GATE_ID,
  S2_PLANNED_LESSONS,
  S3_GATE_ID,
  S3_PLANNED_LESSONS,
} from '../lib/today'
import { streak, unreadableKeys, useStore } from '../lib/storage'
import './Today.css'

const BACKUP_NUDGE_DAYS = 14

function pad(n) {
  return String(n).padStart(2, '0')
}

function formatMinutes(m) {
  if (!m) return '0'
  if (m < 10) return String(Math.round(m * 10) / 10)
  return String(Math.round(m))
}

function StepStatus({ step }) {
  if (step.done) {
    return (
      <span className="chip chip--ok">
        <IconCheck width={14} height={14} />
        已完成
      </span>
    )
  }
  if (step.blocked) return <span className="chip">{step.reason}</span>
  if (!step.to) return null
  return (
    <span className="today-step__go">
      {step.minutes > 0 && <span className="today-step__min mono">约 {step.minutes} 分钟</span>}
      <span className="arrow-btn" aria-hidden="true">
        <IconArrow width={16} height={16} />
      </span>
    </span>
  )
}

function StepRow({ step, index }) {
  const body = (
    <>
      <span className="entry__index">{pad(index + 1)}</span>
      <span className="today-step__body">
        <span className="entry__title">
          {step.title}
          {step.optional && <span className="today-step__opt">选做</span>}
        </span>
        <span className="entry__meta">{step.detail}</span>
      </span>
      <StepStatus step={step} />
    </>
  )
  const cls = `entry today-step ${step.done ? 'today-step--done' : ''}`
  return (
    <li>
      {step.to && !step.blocked ? (
        <Link to={step.to} className={cls}>
          {body}
        </Link>
      ) : (
        <div className={cls}>{body}</div>
      )}
    </li>
  )
}

function Stat({ value, unit, label }) {
  return (
    <div className="today-stat">
      <div className="today-stat__value">
        {value}
        {unit && <span className="today-stat__unit">{unit}</span>}
      </div>
      <div className="today-stat__label">{label}</div>
    </div>
  )
}

/** One line per stage for the compact map card. */
function gateText(progress, testId = S0_GATE_ID) {
  if (!testsById[testId]) return ''
  const st = testStatus(testId, progress)
  if (st.passed) return '关卡已通过'
  if (st.softUnlocked) return testId === S0_GATE_ID ? '已选择先进入 S1' : testId === S3_GATE_ID ? '已选择以后再考' : '已选择先往下走'
  if (!st.attempts) return testId === S0_GATE_ID ? '关卡未参加' : '可以参加关卡'
  if (st.canRetestAt) return `${formatShortDate(st.canRetestAt)} 起可重测`
  return '关卡可以重测'
}

function MapSummary({ stats, progress }) {
  const s0Pct = stats.lessonsTotal ? Math.round((stats.lessonsDone / stats.lessonsTotal) * 100) : 0
  const s1Pct = Math.round((stats.s1Done / S1_PLANNED_LESSONS) * 100)
  const s1Gate = stats.s1Unlocked && (s1AllDone(progress) || stats.s2Unlocked) ? gateText(progress, S1_GATE_ID) : ''
  const s2Pct = Math.round((stats.s2Done / S2_PLANNED_LESSONS) * 100)
  // The S2 gate once every lesson is done, or once it was taken / passed early.
  const s2Gate =
    stats.s2Unlocked && (s2AllDone(progress) || stats.s3Unlocked) ? gateText(progress, S2_GATE_ID) : ''
  // Only while S2 lessons are genuinely missing (learning.s2CourseComplete).
  const s2Pilot = stats.s2Coming ? ` · 已上线 ${stats.s2Total} 课` : ''
  // The S3 gate once every S3 lesson is done, or once it was taken / passed early (M4b).
  const s3Gate =
    stats.s3Open && (s3AllDone(progress) || progress.tests?.[S3_GATE_ID]?.attempts) ? gateText(progress, S3_GATE_ID) : ''
  return (
    <Link to="/map" className="card today-mapcard">
      <span className="today-mapcard__row">
        <span className="today-mapcard__stage mono">S0 · Pre-A1</span>
        <span className="today-mapcard__name">发音地基</span>
        <span className="today-mapcard__meta">
          拼读 {stats.lessonsDone} / {stats.lessonsTotal} 课 · {gateText(progress)}
        </span>
        <span
          className="progress today-mapcard__bar"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={stats.lessonsTotal}
          aria-valuenow={stats.lessonsDone}
          aria-label="S0 拼读课进度"
        >
          <span className="progress__bar" style={{ width: `${s0Pct}%` }} />
        </span>
      </span>
      <span className={`today-mapcard__row ${stats.s1Unlocked ? '' : 'today-mapcard__row--locked'}`}>
        <span className="today-mapcard__stage mono">S1 · A1.1</span>
        <span className="today-mapcard__name">我和我的身边</span>
        <span className="today-mapcard__meta">
          {stats.s1Unlocked
            ? `已完成 ${stats.s1Done} / ${S1_PLANNED_LESSONS} 课${s1Gate ? ` · ${s1Gate}` : ''}`
            : '通过 S0 关卡后打开'}
        </span>
        {stats.s1Unlocked && (
          <span
            className="progress today-mapcard__bar"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={S1_PLANNED_LESSONS}
            aria-valuenow={stats.s1Done}
            aria-label="S1 课程进度"
          >
            <span className="progress__bar" style={{ width: `${s1Pct}%` }} />
          </span>
        )}
      </span>
      {stats.s2Unlocked && (
        <span className="today-mapcard__row">
          <span className="today-mapcard__stage mono">S2 · A1.2</span>
          <span className="today-mapcard__name">日常生活与讲过去</span>
          <span className="today-mapcard__meta">
            已完成 {stats.s2Done} / {S2_PLANNED_LESSONS} 课{s2Pilot}
            {s2Gate ? ` · ${s2Gate}` : ''}
          </span>
          <span
            className="progress today-mapcard__bar"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={S2_PLANNED_LESSONS}
            aria-valuenow={stats.s2Done}
            aria-label="S2 课程进度"
          >
            <span className="progress__bar" style={{ width: `${s2Pct}%` }} />
          </span>
        </span>
      )}
      {stats.s3Open && (
        <span className="today-mapcard__row">
          <span className="today-mapcard__stage mono">S3 · A2.1</span>
          <span className="today-mapcard__name">计划、比较与办事</span>
          <span className="today-mapcard__meta">
            已完成 {stats.s3Done} / {S3_PLANNED_LESSONS} 课{stats.s3Coming ? ` · 已上线 ${stats.s3Total} 课` : ''}
            {s3Gate ? ` · ${s3Gate}` : ''}
          </span>
          <span
            className="progress today-mapcard__bar"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={S3_PLANNED_LESSONS}
            aria-valuenow={stats.s3Done}
            aria-label="S3 课程进度"
          >
            <span className="progress__bar" style={{ width: `${Math.round((stats.s3Done / S3_PLANNED_LESSONS) * 100)}%` }} />
          </span>
        </span>
      )}
      {stats.s3Unlocked && !stats.s3Open && s2AllDone(progress) && (
        <span className="today-mapcard__row today-mapcard__row--locked">
          <span className="today-mapcard__stage mono">S3 · A2.1</span>
          <span className="today-mapcard__name">计划、比较与办事</span>
          <span className="today-mapcard__meta">正在制作，做好后会在这里打开</span>
        </span>
      )}
      {stats.s3Finished && (
        <span className="today-mapcard__row today-mapcard__row--locked">
          <span className="today-mapcard__stage mono">S4 · A2.2</span>
          <span className="today-mapcard__name">经历与连贯表达</span>
          <span className="today-mapcard__meta">正在制作，做好后会在这里打开</span>
        </span>
      )}
      <span className="today-mapcard__foot">
        <span>
          {stats.s3Finished
            ? 'S4–S5 · A2.2 → B1，S4 正在制作'
            : stats.s3Open || (stats.s3Unlocked && s2AllDone(progress))
            ? 'S4–S5 · A2.2 → B1，学完一段开一段'
            : stats.s2Unlocked
              ? 'S3–S5 · A2.1 → B1，学完一段开一段'
              : 'S2–S5 · A1.2 → B1，学完一段开一段'}
        </span>
        <span className="today-mapcard__go">
          看完整地图
          <span className="arrow-btn" aria-hidden="true">
            <IconArrow width={16} height={16} />
          </span>
        </span>
      </span>
    </Link>
  )
}

export default function Today() {
  const [state] = useStore()
  // "Now" ticks (and refreshes when the tab comes back) so a page left open overnight shows today's plan.
  const [now, setNow] = useState(() => new Date())
  const [unreadable] = useState(() => unreadableKeys().length > 0)

  // 错题本 定期推回: at most once every 3 days, cards with recent mistakes become due again.
  useEffect(() => {
    try {
      pushDueMistakes(new Date())
    } catch {
      /* the mistakes book must never break the home page */
    }
  }, [])

  useEffect(() => {
    const tick = () => setNow(new Date())
    const t = setInterval(tick, 30000)
    const onVisible = () => document.visibilityState === 'visible' && tick()
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('focus', tick)
    return () => {
      clearInterval(t)
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('focus', tick)
    }
  }, [])

  const canSpeak = useCanSpeak()
  const steps = buildTodayPlan(state, now, canSpeak)
  const stats = learningStats(state, now)
  const first = isFirstVisit(state)
  const target = nextStep(steps)
  // A weekly step (真人口语) shows its minutes but is not part of every day's total.
  const totalMinutes = steps.reduce((sum, s) => sum + (s.done || s.blocked || s.weekly ? 0 : s.minutes), 0)
  // The same count as #/progress (lib/progressStats wordsLearnt: sight words and irregular verbs too).
  const wordsTotal = wordsLearnt(state.srs).words
  const days = streak(state.log, now)
  // A blocked step (review backlog, waiting for a retest) can't be done today, so it doesn't hold this back.
  const coreDone = steps.filter((s) => !s.optional).every((s) => s.done || s.blocked || !s.to)
  const inS1 = stats.s1Unlocked
  const inS2 = stats.s2Unlocked
  // S3 open and online (the S2 gate passed or soft-unlocked, S3 lessons exist).
  const inS3 = stats.s3Open
  // S2 finished (every lesson done, gate passed or soft-unlocked) while S3 has no lessons: S3 is being made.
  const s2Over = inS2 && !inS3 && stats.s3Unlocked && s2AllDone(state.progress)
  // S3 finished (every lesson done, the S3 gate passed or soft-unlocked): S4 is being made.
  const s3Over = inS3 && stats.s3Finished
  // No story open today: the reading step points outside, so the 站外学习 log starts open.
  // Decided once per visit, so logging minutes (which marks the step done) doesn't fold it away.
  const [extOpen] = useState(() => steps.some((s) => s.id === 'reader' && s.to === '/links' && !s.done))
  // S3: this week's 真人口语 is still open (and no outside reading today): the log starts on 说.
  const [extKind] = useState(() =>
    !extOpen && steps.some((s) => s.id === 'speak' && !s.done) ? 'speak' : 'listen',
  )
  const openMistakes = (state.mistakes || []).filter((m) => m && !m.clearedAt).length
  const written = (state.portfolio || []).length
  // 站外资源 for this stage first (links.json levels), the rest after.
  const level = inS3 ? 'S3' : 'S2'
  const stageLinks = [...links].sort((a, b) => Number((b.levels || []).includes(level)) - Number((a.levels || []).includes(level)))

  const lastBackup = state.settings.lastBackupAt ? new Date(state.settings.lastBackupAt) : null
  const needsBackup =
    !first &&
    stats.lessonsDone > 0 &&
    (!lastBackup || now - lastBackup > BACKUP_NUDGE_DAYS * 24 * 3600 * 1000)

  const quick = inS3
    ? [
        { to: '/grammar', title: '语法', Icon: IconBlocks, desc: '将来、比较、情态动词……学过的语法卡都在这里。', foot: `共 ${grammarCards.length} 张` },
        {
          to: '/mistakes',
          title: '错题本',
          Icon: IconMistakes,
          desc: '做错的题按时态、得体度、搭配等分好类，定期推回复习。',
          foot: openMistakes ? `${openMistakes} 道还没清理` : '目前没有待清理的错题',
        },
        { to: '/write', title: '写作', Icon: IconPen, desc: '写邮件：从填空到分段写，再到自己写。写完存进作品集。', foot: written ? `已写 ${written} 篇` : '还没写过' },
        { to: '/progress', title: '我的进度', Icon: IconFolder, desc: '学了多少词、各项能力、每周学了多久，大概什么时候学完。', foot: '只用这台设备上的记录' },
      ]
    : inS2
    ? [
        { to: '/grammar', title: '语法', Icon: IconBlocks, desc: '学过的语法卡，现在、正在、过去放在一起对比。', foot: `共 ${grammarCards.length} 张` },
        {
          to: '/irregular',
          title: '不规则动词',
          Icon: IconVerb,
          desc: 'go → went，buy → bought。按读音分组记，听、拼、造句轮着练。',
          foot: `已学 ${stats.irr} / ${irregularVerbs.length}`,
        },
        {
          to: '/mistakes',
          title: '错题本',
          Icon: IconMistakes,
          desc: '做错的题按三单、时态、冠词、语序等分好类，定期推回复习。',
          foot: openMistakes ? `${openMistakes} 道还没清理` : '目前没有待清理的错题',
        },
        { to: '/write', title: '写作', Icon: IconPen, desc: '按「时间 → 事件 → 感受」写日记，写完存进作品集。', foot: written ? `已写 ${written} 篇` : '还没写过' },
      ]
    : [
        { to: '/alphabet', title: '字母表', Icon: IconAbc, desc: '26 个字母的名称和字母音，附拼音不同点。', foot: `已学 ${stats.letters} / ${letters.length}` },
        inS1
          ? { to: '/grammar', title: '语法', Icon: IconBlocks, desc: '学过的语法卡，随时查、随时练。', foot: `共 ${grammarCards.length} 张` }
          : { to: '/phonics', title: '拼读', Icon: IconBlocks, desc: '把字母音连起来读：c → a → t → cat。', foot: `已完成 ${stats.lessonsDone} / ${stats.lessonsTotal} 课` },
        { to: '/pairs', title: '听辨', Icon: IconEar, desc: 'ship 还是 sheep？练耳朵分清相近的音。', foot: `已练 ${stats.pairs} / ${pairs.length} 组` },
        { to: '/chunks', title: '语块', Icon: IconChat, desc: '问候、数字、救命句，整句记、整句说。', foot: `已学 ${stats.chunks} / ${chunks.length} 条` },
      ]

  return (
    <>
      <PageHero
        eyebrow={
          s3Over
            ? 'Stage 3 · 已学完'
            : inS3
            ? 'Stage 3 · 计划、比较与办事'
            : s2Over
            ? 'Stage 2 · 已学完'
            : inS2
              ? 'Stage 2 · 日常生活与讲过去'
              : inS1
                ? 'Stage 1 · 我和我的身边'
                : 'Stage 0 · 发音地基'
        }
        title="English from Scratch"
        titleZh="从零开始学英语"
        lead={
          s3Over
            ? '写给零基础的中文母语者。S3 学完了：你能说计划、做比较、打电话办事，也能写一封短邮件。S4 正在制作，这段时间每天复习，读一篇读物或站外的英语，每周找人用英语聊一次，别让学过的东西生疏。'
            : inS3
            ? '写给零基础的中文母语者。现在进入 S3：说计划、做比较、去办事，还要写短邮件。每课 C 日有角色扮演，你来演对话里的一个人。每天按「复习 → 今天的课 → 读一篇」走一遍，每周有两天换成写邮件。'
            : s2Over
            ? '写给零基础的中文母语者。S2 学完了：你能讲日常，也能讲过去。S3 正在制作，这段时间每天复习，再读一点故事或站外的慢速英语，别让学过的东西生疏。'
            : inS2
              ? '写给零基础的中文母语者。现在进入 S2：讲日常，也讲过去。课文里的中文默认收起，需要时点开。每天按「复习 → 今天的课 → 读故事」走一遍就好。'
            : inS1
              ? '写给零基础的中文母语者。现在进入 S1：每课分 A、B、C 三天，学对话、语块和一点语法。每天按「复习 → 今天的课」走一遍就好。'
              : '写给零基础的中文母语者。先把发音和拼读打牢，再开口说第一句英语。每天按「复习 → 新课 → 听辨」走一遍就好。'
        }
        art={<HomeIllo />}
      >
        <div className="today-cta">
          {target ? (
            <Link to={target.to} className="btn btn--primary">
              开始今天的学习
              <IconArrow width={18} height={18} />
            </Link>
          ) : (
            <Link to="/review" className="btn">
              今天的任务完成了，再练一会
            </Link>
          )}
          <span className="today-cta__note muted">
            {target
              ? `下一步：${target.title}${totalMinutes ? ` · 今天还剩约 ${totalMinutes} 分钟` : ''}`
              : `今天学了 ${formatMinutes(stats.todayMinutes)} 分钟`}
          </span>
        </div>
      </PageHero>

      <div className="container">
        {first && (
          <div className="notice today-welcome">
            <div>
              <p>
                <strong>欢迎。</strong>每天的学习分三步：先复习到期的卡片，再学一节新课，最后做几组听辨。一天
                30–45 分钟就够了；忙的时候只做复习，也算打卡。
              </p>
              <p>
                第一次来，可以先去 <Link to="/alphabet" className="text-link">字母表</Link>{' '}
                认识字母名和字母音，再开始第一节拼读课。
              </p>
              <p>
                学习记录只存在这台设备的浏览器里，换手机或清理浏览器会丢失。记得定期在{' '}
                <Link to="/settings" className="text-link">设置</Link> 里导出备份。
              </p>
            </div>
          </div>
        )}
        {unreadable && (
          <div className="notice notice--warn today-welcome">
            <p>
              这台设备上原来的学习记录读不出来（可能已损坏，或来自更新版本的网站）。旧数据没有删除，已经另存一份，可以在{' '}
              <Link to="/settings" className="text-link">设置</Link> 里下载。
            </p>
          </div>
        )}
        {needsBackup && (
          <div className="notice today-welcome">
            <p>
              {lastBackup ? `上次备份已经超过 ${BACKUP_NUDGE_DAYS} 天。` : '你还没有备份过学习记录。'}
              数据只存在这台设备的浏览器里，可以去 <Link to="/settings" className="text-link">设置</Link>{' '}
              导出一份。
            </p>
          </div>
        )}

        <section className="section" aria-labelledby="today-tasks">
          <div className="section__head">
            <h2 className="section__title" id="today-tasks">
              今日任务
            </h2>
            {coreDone && <span className="chip chip--ok">今天的核心任务都完成了</span>}
          </div>
          <ol className="entry-list today-steps">
            {steps.map((s, i) => (
              <StepRow key={s.id} step={s} index={i} />
            ))}
          </ol>

          {inS2 && (
            <details className="card today-ext" open={extOpen || undefined}>
              <summary className="today-ext__summary">
                <span className="today-ext__title">站外学习</span>
                <span className="muted today-ext__hint">
                  {inS3 ? '听、读，再加上每周一次的英语口语，用了多少分钟记在这里' : '听慢速英语、读分级读物，用了多少分钟记在这里'}
                </span>
              </summary>
              <div className="today-ext__body">
                <ExternalLog title="记录站外分钟" headingLevel={3} links={stageLinks} defaultKind={extKind} showWeek />
                <Link to="/links" className="text-link today-ext__more">
                  看站外资源推荐
                </Link>
              </div>
            </details>
          )}

          <div className="today-stats">
            <Stat value={days} unit="天" label="连续打卡" />
            <Stat value={formatMinutes(stats.todayMinutes)} unit="分钟" label={`今日 · 目标 ${state.settings.dailyGoalMin}`} />
            <Stat value={wordsTotal} unit="个" label="已学单词" />
            <Stat value={stats.due} unit="张" label="待复习" />
          </div>
        </section>

        <div className="today-install">
          <InstallPrompt />
        </div>

        <section className="section" aria-labelledby="today-map">
          <div className="section__head">
            <h2 className="section__title" id="today-map">
              我的进度
            </h2>
            <Link to={courseTarget(state.progress)} className="text-link today-map__hint">
              {s3Over ? '看后面的阶段' : inS3 ? '去 S3 课程' : s2Over ? '看后面的阶段' : inS2 ? '去 S2 课程' : inS1 ? '去 S1 课程' : '去拼读课'}
            </Link>
          </div>
          <div className="today-progress">
            <MapSummary stats={stats} progress={state.progress} />
            <div className="card today-cal">
              <h3 className="today-cal__title">学习日历</h3>
              <StudyCalendar log={state.log} now={now} goal={state.settings.dailyGoalMin || 45} compact />
            </div>
          </div>
          <Link to="/progress" className="card today-progress__more">
            <span className="today-progress__more-text">
              <span className="entry__title">看详细进度</span>
              <span className="entry__meta">学了多少词、各项能力、每周学了多久，大概什么时候学完</span>
            </span>
            <span className="arrow-btn" aria-hidden="true">
              <IconArrow width={16} height={16} />
            </span>
          </Link>
        </section>

        <section className="section" aria-labelledby="today-quick">
          <div className="section__head">
            <h2 className="section__title" id="today-quick">
              随时练习
            </h2>
          </div>
          <ul className="card-grid today-quick">
            {quick.map(({ to, title, Icon, desc, foot }) => (
              <li key={to}>
                <Link to={to} className="topic-card today-quick__card">
                  <span className="today-quick__icon" aria-hidden="true">
                    <Icon />
                  </span>
                  <h3 className="topic-card__title">{title}</h3>
                  <p className="topic-card__desc">{desc}</p>
                  <div className="topic-card__foot">
                    <span>{foot}</span>
                    <span className="arrow-btn" aria-hidden="true">
                      <IconArrow width={16} height={16} />
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  )
}
