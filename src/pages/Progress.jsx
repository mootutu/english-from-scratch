// 我的进度 #/progress (content/README.md "M4a additions > Progress page", docs/ROADMAP.md #/progress):
// words learnt against the route's reference lines, a skill radar, weekly on-site / outside minutes,
// the study calendar and an estimated finish month from the learner's own pace. Everything comes
// from local state (lib/progressStats.js); nothing is sent anywhere.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import PageHero from '../components/PageHero'
import StudyCalendar from '../components/StudyCalendar'
import SkillRadar from '../components/charts/SkillRadar'
import WeeklyBars from '../components/charts/WeeklyBars'
import WordsBar from '../components/charts/WordsBar'
import { formatMinutes } from '../lib/externalLog'
import { progressSummary, STAGE_PLAN, STANDARD_WEEK_MINUTES } from '../lib/progressStats'
import { useStore } from '../lib/storage'
import './Progress.css'

const WORD_KIND_ZH = [
  ['phonics', '拼读词'],
  ['sight', '视觉词'],
  ['lex', '课文单词'],
  ['phrase', '短语'],
  ['irr', '不规则动词'],
  ['rw', '读物生词'],
]

/** Beyond this the month says little; say so plainly. */
const MAX_ESTIMATE_DAYS = 3650

function shortDay(iso) {
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? '' : `${d.getMonth() + 1} 月 ${d.getDate()} 日`
}

function pct(v) {
  return `${Math.round(v * 100)}%`
}

function perDayText(m) {
  if (m < 1) return '不到 1 分钟'
  return `${Math.round(m)} 分钟`
}

/** @param {{ now?: Date }} props  now: fixed clock for tests (default: when the page opened) */
export default function Progress({ now: nowProp }) {
  const [state] = useStore()
  const [mountedAt] = useState(() => new Date())
  const now = nowProp || mountedAt
  const s = progressSummary(state, now)
  const plan = s.stagePlan

  return (
    <>
      <PageHero
        eyebrow={`STAGE ${s.stage} · PROGRESS`}
        title="Progress"
        titleZh="我的进度"
        lead="这页的数字都从这台设备上的学习记录算出来，不联网，也不上传。它们帮你看清自己的节奏，不是考试成绩。"
      >
        <div className="btn-row progress-hero__actions">
          <Link to="/" className="btn btn--primary">
            回到今日任务
          </Link>
          <Link to="/map" className="btn btn--ghost">
            学习地图
          </Link>
        </div>
      </PageHero>

      <div className="container progress-page">
        <WordsSection s={s} plan={plan} />
        <SkillsSection skills={s.skills} />
        <WeeksSection weeks={s.weeks} />

        <section className="section" aria-labelledby="progress-cal">
          <h2 id="progress-cal" className="section__title progress-title">
            学习日历
          </h2>
          <p className="progress-note">每一格是一天，颜色越深，那天学得越久。只做了复习也算一天。</p>
          <div className="card progress-card">
            <StudyCalendar log={state.log} now={now} goal={state.settings.dailyGoalMin || 45} />
          </div>
        </section>

        <FinishSection finish={s.finish} />

        <nav className="section progress-links" aria-label="接下来去哪里">
          <Link to="/" className="text-link">
            回到今日任务
          </Link>
          <Link to="/map" className="text-link">
            看学习地图
          </Link>
          <Link to="/links" className="text-link">
            站外资源和记录站外分钟
          </Link>
        </nav>
      </div>
    </>
  )
}

function WordsSection({ s, plan }) {
  const { words, chunks, byKind } = s.words
  const ref = s.reference.current
  const parts = WORD_KIND_ZH.filter(([k]) => byKind[k] > 0).map(([k, zh]) => `${zh} ${byKind[k]}`)
  const left = ref.words - words

  return (
    <section className="section" aria-labelledby="progress-words">
      <h2 id="progress-words" className="section__title progress-title">
        已学词数
      </h2>
      <dl className="progress-stats">
        <div className="progress-stat">
          <dt>单词</dt>
          <dd>
            <span className="progress-stat__num">{words}</span> 个
          </dd>
        </div>
        <div className="progress-stat">
          <dt>语块</dt>
          <dd>
            <span className="progress-stat__num">{chunks}</span> 条
          </dd>
        </div>
      </dl>
      {parts.length > 0 && <p className="progress-note">其中：{parts.join(' · ')}</p>}

      <div className="card progress-card">
        <WordsBar words={words} refs={s.reference.refs} scaleMax={s.reference.scaleMax} currentStage={ref.stage} />
        <p className="progress-card__text">
          {s.stageDone
            ? `你学完了 S${s.stage}（${plan.nameZh}，${plan.level}），S${s.nextPlan.stage}（${s.nextPlan.nameZh}）正在制作。按路线图，学完 S${s.nextPlan.stage} 时累计约 ${ref.words} 词`
            : `你在 S${s.stage}（${plan.nameZh}，${plan.level}）。按路线图，学完 S${s.stage} 时累计约 ${ref.words} 词`}
          {ref.cefr ? `，大约是 ${ref.cefr} 的词汇量` : ''}。
          {words === 0
            ? '学完第一课以后，这里就有数字了。'
            : left > 0
              ? `离这条线还有约 ${left} 词。`
              : '你已经到了这条线。'}
        </p>
      </div>
      <p className="progress-note">
        这里数的是进了复习的词：一个义项算一个，短语和不规则动词也各算一个；读物里的生词只在你加进复习以后才算。它说明你在这里练过多少词，不是
        CEFR 证书，也不代表每个词都能用出来。
      </p>
    </section>
  )
}

function SkillsSection({ skills }) {
  const any = skills.some((a) => a.value != null)
  return (
    <section className="section" aria-labelledby="progress-skills">
      <h2 id="progress-skills" className="section__title progress-title">
        技能雷达
      </h2>
      <div className="card progress-card progress-radar">
        <SkillRadar axes={skills} />
        <ul className="progress-skill-list">
          {skills.map((a) => (
            <li key={a.id} className="progress-skill">
              <span className="progress-skill__name">{a.zh}</span>
              <span className="progress-skill__value">{a.value == null ? '还没有数据' : pct(a.value)}</span>
              <span className="progress-skill__src">{skillSource(a)}</span>
            </li>
          ))}
        </ul>
      </div>
      <p className="progress-note">
        每一项取你最近一次关卡或单元小测里这一部分的得分；词汇还参考近 4 周复习时记住的比例。不同测试难度不一样，S0
        关卡的 90% 和 S2 关卡的 90% 不是一回事。
        {any ? '' : '你还没做过关卡或小测，所以六项都是空的。'}
      </p>
    </section>
  )
}

function skillSource(a) {
  const bits = []
  if (a.test) bits.push(`${a.test.titleZh}${a.test.at ? `，${shortDay(a.test.at)}` : ''}${a.review ? `：${pct(a.test.value)}` : ''}`)
  if (a.review) bits.push(`近 ${a.review.days} 天复习 ${a.review.reviews} 张，记住 ${pct(a.review.value)}`)
  return bits.join('；')
}

function WeeksSection({ weeks }) {
  const total = weeks.reduce((sum, w) => sum + w.total, 0)
  const external = weeks.reduce((sum, w) => sum + w.external, 0)
  return (
    <section className="section" aria-labelledby="progress-weeks">
      <h2 id="progress-weeks" className="section__title progress-title">
        每周学习分钟
      </h2>
      <div className="card progress-card">
        <ul className="chart-legend" aria-hidden="true">
          <li className="chart-legend__item">
            <span className="chart-legend__swatch" />
            站内
          </li>
          <li className="chart-legend__item">
            <span className="chart-legend__swatch chart-legend__swatch--external" />
            站外（听、读、说）
          </li>
          <li className="chart-legend__item">
            <span className="chart-legend__swatch chart-legend__swatch--ref" />
            标准节奏
          </li>
        </ul>
        <WeeklyBars weeks={weeks} reference={STANDARD_WEEK_MINUTES} />
        <p className="progress-card__text">
          {total >= 0.5
            ? `最近 12 周共 ${formatMinutes(total)}，其中站外 ${formatMinutes(external)}。`
            : total > 0
              ? '最近 12 周的学习时间还不到 1 分钟。'
              : '最近 12 周还没有学习记录。'}
        </p>
      </div>
      <p className="progress-note">
        单位是分钟。虚线是标准节奏：每天 45 分钟、每周 6 天，一周 {STANDARD_WEEK_MINUTES} 分钟，只作参考。站外分钟是你在
        <Link to="/links" className="text-link">
          站外资源
        </Link>
        页记下的听、读和口语练习。
      </p>
    </section>
  )
}

function FinishSection({ finish }) {
  const hours = Math.round(finish.remainingMinutes / 60)
  const last = STAGE_PLAN[STAGE_PLAN.length - 1]
  const tooFar = finish.ok && finish.days > MAX_ESTIMATE_DAYS
  return (
    <section className="section" aria-labelledby="progress-finish">
      <h2 id="progress-finish" className="section__title progress-title">
        预计完成日期
      </h2>
      <div className="card progress-card progress-finish">
        {finish.ok ? (
          <>
            <p className="progress-finish__big">{tooFar ? '10 年以上' : `${finish.month}左右`}</p>
            <p className="progress-card__text">
              最近 {finish.windowDays} 天里你有 {finish.studyDays} 天在学，平均每天约 {perDayText(finish.perDay)}
              （休息日按 0 算）。照这个节奏，学完剩下约 {hours} 小时的课程，走到 S{last.stage}（{last.level}）
              {tooFar ? '要 10 年以上。节奏快一点，这个日期就会提前。' : `，大约在 ${finish.month}。`}
            </p>
          </>
        ) : finish.reason === 'done' ? (
          <p className="progress-card__text">路线图里的课程你都学完了。</p>
        ) : (
          <p className="progress-card__text">
            最近 {finish.windowDays} 天里你有 {finish.studyDays} 天有学习记录。满 {finish.needed}{' '}
            天以后，这里会按你自己的节奏推算一个大概的完成月份。
          </p>
        )}
        {finish.reason !== 'done' && (
          <p className="progress-card__text muted">
            按标准节奏（每天 45 分钟、每周 6 天），剩下的课程大约到 {finish.standardMonth}。
          </p>
        )}
      </div>
      <p className="progress-note">
        这是用你自己的学习时间推算的估计，不是承诺。路线图的计划时长没算关卡、补救和休息的日子，实际往往会长一些；S4、S5
        还在制作中，按路线图的计划时长计算。节奏变了，这个日期也会跟着变。
      </p>
    </section>
  )
}
