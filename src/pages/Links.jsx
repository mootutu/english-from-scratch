import { useRef, useState } from 'react'
import PageHero from '../components/PageHero'
import ExternalLog from '../components/ExternalLog'
import { links } from '../content'
import './Links.css'

const STAGES = ['S2', 'S3', 'S4', 'S5']

const KIND_FILTERS = [
  { id: 'all', zh: '全部' },
  { id: 'read', zh: '读' },
  { id: 'listen', zh: '听' },
]
const KIND_ZH = { read: '读', listen: '听', both: '读 + 听' }

/** 大陆访问 badge: label and a short explanation (also listed in the legend). */
const ACCESS = {
  ok: { zh: '能打开', note: '在大陆通常可以直接打开。' },
  slow: { zh: '可能较慢', note: '能打开，但可能很慢或时好时坏。' },
  blocked: { zh: '打不开', note: '在大陆通常打不开，可以先用别的资源。' },
  unknown: { zh: '未知', note: '我们没有确认过，以你实际打开为准。' },
}
const ACCESS_ORDER = ['ok', 'slow', 'blocked', 'unknown']

function accessOf(link) {
  return ACCESS[link.cnAccess] ? link.cnAccess : 'unknown'
}

function matchesKind(link, kind) {
  return kind === 'all' || link.kind === kind || link.kind === 'both'
}

function matchesStage(link, stage) {
  return stage === 'all' || (link.levels || []).includes(stage)
}

const IconExternal = (p) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.6"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    {...p}
  >
    <path d="M14 5h5v5" />
    <path d="M19 5 11 13" />
    <path d="M18 14v4a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h4" />
  </svg>
)

function FilterGroup({ label, options, value, onChange }) {
  return (
    <div className="links-filter" role="group" aria-label={label}>
      <span className="links-filter__label" aria-hidden="true">
        {label}
      </span>
      <div className="links-filter__chips">
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            className={`chip links-filter__chip ${value === o.id ? 'chip--accent' : ''}`}
            aria-pressed={value === o.id}
            onClick={() => onChange(o.id)}
          >
            {o.zh}
            {o.count !== undefined && <span className="links-filter__count">{o.count}</span>}
          </button>
        ))}
      </div>
    </div>
  )
}

function LinkCard({ link, onLog }) {
  const access = accessOf(link)
  return (
    <li className="card links-card">
      <div className="links-card__tags">
        <span className="chip links-card__kind">{KIND_ZH[link.kind] || '读 + 听'}</span>
        <span className="links-card__levels">
          <span className="sr-only">适合阶段：</span>
          {(link.levels || []).map((s) => (
            <span key={s} className="links-card__level">
              {s}
            </span>
          ))}
        </span>
      </div>
      <h3 className="links-card__title" lang="en">
        {link.titleEn}
      </h3>
      {link.titleZh && <p className="links-card__zh">{link.titleZh}</p>}
      <p className="links-card__note">{link.noteZh}</p>
      <p className="links-card__access">
        <span className={`links-badge links-badge--${access}`}>
          <span className="links-badge__dot" aria-hidden="true" />
          大陆访问：{ACCESS[access].zh}
        </span>
        <span className="links-card__access-note">{ACCESS[access].note}</span>
      </p>
      {(link.license || link.free) && (
        <p className="links-card__meta">
          {link.free && '免费'}
          {link.free && link.license && ' · '}
          {link.license && `许可：${link.license}`}
        </p>
      )}
      <div className="links-card__actions">
        <a className="btn btn--sm btn--primary links-card__open" href={link.url} target="_blank" rel="noopener noreferrer">
          打开网站
          <IconExternal className="links-card__icon" />
          <span className="sr-only">（{link.titleEn}，在新窗口打开）</span>
        </a>
        <button type="button" className="btn btn--sm links-card__log" onClick={() => onLog(link.id)}>
          记录时间
          <span className="sr-only">（{link.titleEn}）</span>
        </button>
      </div>
    </li>
  )
}

export default function Links() {
  const [kind, setKind] = useState('all')
  const [stage, setStage] = useState('all')
  const [logLinkId, setLogLinkId] = useState('')
  const logRef = useRef(null)
  const logSectionRef = useRef(null)

  const visible = links.filter((l) => matchesKind(l, kind) && matchesStage(l, stage))

  const kindOptions = KIND_FILTERS.map((k) => ({
    ...k,
    count: links.filter((l) => matchesKind(l, k.id) && matchesStage(l, stage)).length,
  }))
  const stageOptions = [{ id: 'all', zh: '全部' }, ...STAGES.map((s) => ({ id: s, zh: s }))].map((s) => ({
    ...s,
    count: links.filter((l) => matchesStage(l, s.id) && matchesKind(l, kind)).length,
  }))

  function goToLog(linkId) {
    if (linkId !== undefined) setLogLinkId(linkId)
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    logSectionRef.current?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
    logRef.current?.focus({ preventScroll: true })
  }

  return (
    <>
      <PageHero
        eyebrow="STAGE 2+ · OUTSIDE INPUT"
        title="Outside Input"
        titleZh="站外资源"
        lead="站内的课文和读物是打基础用的，光靠它们学不到 B1，你需要读得更多、听得更多。从 S2 起，每周 2 到 3 次，用这里的慢速英语或分级读物替换当天的阅读，每次 10 分钟左右。S3 起每周加到 1 到 2 小时。"
      >
        <div className="btn-row links-hero__actions">
          <button type="button" className="btn" onClick={() => goToLog()}>
            记录站外分钟
          </button>
        </div>
      </PageHero>

      <section className="container section links-intro" aria-labelledby="links-how">
        <div className="links-intro__grid">
          <div>
            <h2 id="links-how" className="links-intro__title">
              怎么选
            </h2>
            <ul className="links-intro__list">
              <li>先看标着你当前阶段的资源，从网站里最低的级别读起。</li>
              <li>大部分词都认识、不查词也能懂大意，就是合适的难度。一页里有好几处卡住，就换简单一点的。</li>
              <li>读和听可以配合：先听一遍，再边听边读，同一篇可以读两三遍。</li>
              <li>这里只放链接，内容都在别的网站上。用完回到这里记下分钟数，它会算进今天的学习时长。</li>
            </ul>
          </div>
          <div>
            <h2 className="links-intro__title">大陆访问</h2>
            <p className="links-intro__text">
              每个资源都标了在中国大陆能不能打开。标注来自公开信息，网络情况会变，以你实际打开为准。打不开的先跳过，换一个标着别的状态的。
            </p>
            <dl className="links-legend">
              {ACCESS_ORDER.map((a) => (
                <div key={a} className="links-legend__row">
                  <dt>
                    <span className={`links-badge links-badge--${a}`}>
                      <span className="links-badge__dot" aria-hidden="true" />
                      {ACCESS[a].zh}
                    </span>
                  </dt>
                  <dd>{ACCESS[a].note}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      <section className="container section links-list" aria-labelledby="links-list-title">
        <div className="section__head">
          <h2 id="links-list-title" className="section__title">
            资源
          </h2>
        </div>
        <div className="links-filters">
          <FilterGroup label="类型" options={kindOptions} value={kind} onChange={setKind} />
          <FilterGroup label="阶段" options={stageOptions} value={stage} onChange={setStage} />
        </div>
        <p className="links-count" role="status">
          {visible.length ? `共 ${visible.length} 个资源` : ''}
        </p>
        {visible.length ? (
          <ul className="card-grid links-grid">
            {visible.map((l) => (
              <LinkCard key={l.id} link={l} onLog={goToLog} />
            ))}
          </ul>
        ) : (
          <p className="links-empty">这个组合下暂时没有资源。换一个类型或阶段看看。</p>
        )}
      </section>

      <div className="container section links-log" ref={logSectionRef}>
        <ExternalLog
          ref={logRef}
          links={links}
          linkId={logLinkId}
          onLinkIdChange={setLogLinkId}
          defaultKind="read"
        />
      </div>
    </>
  )
}
