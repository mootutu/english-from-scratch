import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import PageHero from '../components/PageHero'
import AudioButton from '../components/AudioButton'
import IpaText from '../components/IpaText'
import { IconArrow, IconCheck } from '../components/Icons'
import { irregularVerbs } from '../content'
import { stopAll } from '../lib/audio'
import { enrollItem, s2Unlocked } from '../lib/learning'
import { irrPastSound } from '../lib/srs'
import { useStore } from '../lib/storage'
import './Irregular.css'

/**
 * Verbs grouped by sound/spelling pattern (content/s2/irregular-verbs.json `group` / `groupZh`),
 * in the order the groups first appear in the file.
 */
const groups = (() => {
  const byId = new Map()
  for (const v of irregularVerbs) {
    if (!byId.has(v.group)) byId.set(v.group, { id: v.group, groupZh: v.groupZh || '', verbs: [] })
    byId.get(v.group).verbs.push(v)
  }
  return [...byId.values()].map((g) => {
    // "-ought / -aught：拼法不同……" → title "-ought / -aught", note "拼法不同……"
    const i = g.groupZh.indexOf('：')
    const title = i > 0 ? g.groupZh.slice(0, i) : g.groupZh || g.id
    const note = i > 0 ? g.groupZh.slice(i + 1) : ''
    return { ...g, title, note }
  })
})()

function enrolledIn(srs, itemId) {
  const prefix = `${itemId}:`
  for (const k in srs) if (k.startsWith(prefix)) return true
  return false
}

function VerbRow({ verb, enrolled }) {
  const past = irrPastSound(verb)
  return (
    <li className="irr-row">
      <div className="irr-row__forms" lang="en">
        <span className="irr-row__form">
          <span className="irr-row__word">{verb.base}</span>
          <IpaText ipa={verb.ipaBase} ipaAlt={verb.ipaBaseAlt} className="irr-row__ipa" />
        </span>
        <span className="irr-row__arrow" aria-hidden="true">
          →
        </span>
        <span className="sr-only">过去式</span>
        <span className="irr-row__form">
          <span className="irr-row__word irr-row__word--past">{verb.past}</span>
          <IpaText ipa={verb.ipaPast} ipaAlt={verb.ipaPastAlt} className="irr-row__ipa" />
        </span>
      </div>
      <div className="irr-row__meta">
        <span className="irr-row__zh">{verb.zh}</span>
        {enrolled && (
          <span className="irr-row__in" title="已在复习">
            <IconCheck width={14} height={14} aria-hidden="true" />
            <span>复习中</span>
          </span>
        )}
      </div>
      <div className="irr-row__play">
        <AudioButton audio={verb.audio} text={verb.say || verb.base} label={verb.base} ariaLabel={`播放原形 ${verb.base}`} />
        <AudioButton
          audio={past.audio}
          text={past.say}
          label={verb.past}
          ariaLabel={`播放过去式 ${verb.past}`}
        />
      </div>
    </li>
  )
}

function Group({ group, index, srs, canEnroll }) {
  const [justAdded, setJustAdded] = useState(0)
  const total = group.verbs.length
  const inReview = group.verbs.filter((v) => enrolledIn(srs, v.id)).length
  const allIn = inReview === total

  function enrollGroup() {
    if (allIn) return
    let added = 0
    for (const v of group.verbs) {
      if (!enrolledIn(srs, v.id) && enrollItem(v.id, 'irr')) added += 1
    }
    setJustAdded(added)
  }

  const headId = `irr-group-${group.id}`
  return (
    <section className="irr-group" aria-labelledby={headId}>
      <div className="irr-group__head">
        <div className="irr-group__text">
          <span className="irr-group__index mono">{String(index + 1).padStart(2, '0')}</span>
          <h2 id={headId} className="section__title irr-group__title">
            {group.title}
          </h2>
          {group.note && <p className="irr-group__note">{group.note}</p>}
          <p className="irr-group__meta muted">
            {total} 个动词 · 已在复习 {inReview}
          </p>
        </div>
        {canEnroll && (
        <button
          type="button"
          className={`btn btn--sm irr-group__enroll ${allIn ? 'is-enrolled' : ''}`}
          onClick={enrollGroup}
          aria-disabled={allIn || undefined}
        >
          {allIn ? (
            <>
              <IconCheck aria-hidden="true" /> 整组已在复习
            </>
          ) : inReview > 0 ? (
            `加入复习（还有 ${total - inReview} 个）`
          ) : (
            '加入复习'
          )}
        </button>
        )}
        <span className="sr-only" role="status">
          {justAdded > 0 ? `已把 ${justAdded} 个动词加入复习。` : ''}
        </span>
      </div>
      <ul className="irr-list">
        {group.verbs.map((v) => (
          <VerbRow key={v.id} verb={v} enrolled={enrolledIn(srs, v.id)} />
        ))}
      </ul>
    </section>
  )
}

export default function Irregular() {
  const [srs] = useStore((s) => s.srs)
  const [progress] = useStore((s) => s.progress)
  // Past-tense verbs join daily review only from S2 on; before that the list is for listening.
  const canEnroll = s2Unlocked(progress)
  useEffect(() => () => stopAll(), [])
  const inReview = irregularVerbs.filter((v) => enrolledIn(srs, v.id)).length

  return (
    <>
      <PageHero
        eyebrow="PAST TENSE · IRREGULAR VERBS"
        title="Irregular verbs"
        titleZh="不规则动词"
        lead="大多数动词讲过去时加 -ed 就行，但最常用的几十个不加 -ed，要单独记。这里按读音和拼写的规律分组：同一组的词变化方式一样，比如 buy、bring、think 都变成 -ought，读音也一样。一组一组地听、一组一组地记，比一个个死记容易得多。"
      >
        {irregularVerbs.length > 0 && (
          <p className="irr-hero__meta muted">
            共 {irregularVerbs.length} 个，已在复习 {inReview} 个。每个词先听原形，再听过去式，跟着读出来。
          </p>
        )}
      </PageHero>

      <section className="section container irr-page" aria-label="不规则动词表">
        {groups.length === 0 ? (
          <div className="card irr-empty">
            <p>动词表还在准备中，过几天再来看。</p>
          </div>
        ) : (
          <>
            <div className="notice irr-tip">
              {canEnroll ? (
                <p>
                  点「加入复习」会把这一组还没学的动词排进每天的复习：有时看原形写过去式，有时听过去式选动词，有时用它说一句话。S2 的课文里也会陆续学到这些词，学过的会自动进复习。
                </p>
              ) : (
                <p>讲过去的事是 S2 的内容。现在可以先听一听、看一看；到了 S2，这些动词会在课文里学到，也能在这里加入复习。</p>
              )}
            </div>
            {groups.map((g, i) => (
              <Group key={g.id} group={g} index={i} srs={srs} canEnroll={canEnroll} />
            ))}
            {inReview > 0 && (
              <div className="btn-row irr-foot">
                <Link to="/review" className="btn btn--primary">
                  去复习
                  <IconArrow width={16} height={16} />
                </Link>
              </div>
            )}
          </>
        )}
      </section>
    </>
  )
}
