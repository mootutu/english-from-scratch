import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import PageHero from '../components/PageHero'
import { IconAbc, IconArrow, IconBlocks, IconChat, IconCheck, IconEar } from '../components/Icons'
import HomeIllo from '../illustrations/HomeIllo'
import { chunks, letters, pairs } from '../content'
import { buildTodayPlan, isFirstVisit, learningStats, nextStep } from '../lib/today'
import { streak, unreadableKeys, useStore } from '../lib/storage'
import './Today.css'

const BACKUP_NUDGE_DAYS = 14

const STAGES = [
  { id: 'S0', name: '发音地基与开口第一句', cefr: 'Pre-A1', desc: '字母、拼读、最小对立词和 40 条生存语块，开口说第一句。', weeks: '约 6 周' },
  { id: 'S1', name: '我和我的身边', cefr: 'A1.1', desc: '介绍自己和家人，问简单问题，在小店买东西。', weeks: '12–13 周' },
  { id: 'S2', name: '日常生活与讲过去', cefr: 'A1.2', desc: '点餐、问路、描述日常，讲昨天做了什么。', weeks: '14–15 周' },
  { id: 'S3', name: '计划、比较与办事', cefr: 'A2.1', desc: '说计划和安排，比较选择，提建议，写短邮件。', weeks: '16–17 周' },
  { id: 'S4', name: '经历与连贯表达', cefr: 'A2.2', desc: '谈经历，用连接词把句子连成一段。', weeks: '16–17 周' },
  { id: 'S5', name: '独立使用者', cefr: 'B1', desc: '就熟悉话题表达观点，处理生活中的意外情况。', weeks: '20–22 周' },
]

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

function StageCard({ stage, stats }) {
  if (stage.id !== 'S0') {
    return (
      <li>
        <div className="topic-card today-stage--locked" aria-disabled="true">
          <span className="topic-card__index">
            {stage.id} · {stage.cefr}
          </span>
          <h3 className="topic-card__title">{stage.name}</h3>
          <p className="topic-card__desc">{stage.desc}</p>
          <div className="topic-card__foot">
            <span>{stage.weeks}</span>
            <span className="chip">未解锁</span>
          </div>
        </div>
      </li>
    )
  }
  const pct = stats.lessonsTotal ? Math.round((stats.lessonsDone / stats.lessonsTotal) * 100) : 0
  return (
    <li>
      <Link to="/phonics" className="topic-card today-stage--active">
        <span className="topic-card__index">
          {stage.id} · {stage.cefr}
          <span className="chip chip--accent today-stage__now">进行中</span>
        </span>
        <h3 className="topic-card__title">{stage.name}</h3>
        <p className="topic-card__desc">{stage.desc}</p>
        <div
          className="progress today-stage__progress"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={stats.lessonsTotal}
          aria-valuenow={stats.lessonsDone}
          aria-label="S0 拼读课进度"
        >
          <div className="progress__bar" style={{ width: `${pct}%` }} />
        </div>
        <div className="topic-card__foot">
          <span>
            {stats.lessonsTotal} 课 · 已完成 {stats.lessonsDone}
          </span>
          <span className="arrow-btn" aria-hidden="true">
            <IconArrow width={16} height={16} />
          </span>
        </div>
      </Link>
    </li>
  )
}

export default function Today() {
  const [state] = useStore()
  // "Now" ticks (and refreshes when the tab comes back) so a page left open overnight shows today's plan.
  const [now, setNow] = useState(() => new Date())
  const [unreadable] = useState(() => unreadableKeys().length > 0)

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

  const steps = buildTodayPlan(state, now)
  const stats = learningStats(state, now)
  const first = isFirstVisit(state)
  const target = nextStep(steps)
  const totalMinutes = steps.reduce((sum, s) => sum + (s.done || s.blocked ? 0 : s.minutes), 0)
  const days = streak(state.log, now)
  const coreDone = steps.filter((s) => !s.optional).every((s) => s.done || !s.to)

  const lastBackup = state.settings.lastBackupAt ? new Date(state.settings.lastBackupAt) : null
  const needsBackup =
    !first &&
    stats.lessonsDone > 0 &&
    (!lastBackup || now - lastBackup > BACKUP_NUDGE_DAYS * 24 * 3600 * 1000)

  const quick = [
    { to: '/alphabet', title: '字母表', Icon: IconAbc, desc: '26 个字母的名称和字母音，附拼音不同点。', foot: `已学 ${stats.letters} / ${letters.length}` },
    { to: '/phonics', title: '拼读', Icon: IconBlocks, desc: '把字母音连起来读：c → a → t → cat。', foot: `已完成 ${stats.lessonsDone} / ${stats.lessonsTotal} 课` },
    { to: '/pairs', title: '听辨', Icon: IconEar, desc: 'ship 还是 sheep？练耳朵分清相近的音。', foot: `已练 ${stats.pairs} / ${pairs.length} 组` },
    { to: '/chunks', title: '语块', Icon: IconChat, desc: '问候、数字、救命句，整句记、整句说。', foot: `已学 ${stats.chunks} / ${chunks.length} 条` },
  ]

  return (
    <>
      <PageHero
        eyebrow="Stage 0 · 发音地基"
        title="English from Scratch"
        titleZh="从零开始学英语"
        lead="写给零基础的中文母语者。先把发音和拼读打牢，再开口说第一句英语。每天按「复习 → 新课 → 听辨」走一遍就好。"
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

          <div className="today-stats">
            <Stat value={days} unit="天" label="连续打卡" />
            <Stat value={formatMinutes(stats.todayMinutes)} unit="分钟" label={`今日 · 目标 ${state.settings.dailyGoalMin}`} />
            <Stat value={stats.words} unit="个" label="已学单词" />
            <Stat value={stats.due} unit="张" label="待复习" />
          </div>
        </section>

        <section className="section" aria-labelledby="today-map">
          <div className="section__head">
            <h2 className="section__title" id="today-map">
              阶段地图
            </h2>
            <span className="muted today-map__hint">A0 → B1，约 20–24 个月</span>
          </div>
          <ul className="card-grid">
            {STAGES.map((stage) => (
              <StageCard key={stage.id} stage={stage} stats={stats} />
            ))}
          </ul>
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
