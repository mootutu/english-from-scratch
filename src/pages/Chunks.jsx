import { useEffect, useState } from 'react'
import PageHero from '../components/PageHero'
import AudioButton from '../components/AudioButton'
import { IconCheck } from '../components/Icons'
import ChunksIllo from '../illustrations/ChunksIllo'
import { CHUNK_SCENES, chunks } from '../content'
import { stopAll } from '../lib/audio'
import { enrollItem } from '../lib/learning'
import { isEnrolled } from '../lib/srs'
import { useStore } from '../lib/storage'
import './Chunks.css'

const chunksByScene = Object.fromEntries(
  CHUNK_SCENES.map((scene) => [scene.id, chunks.filter((c) => c.scene === scene.id)]),
)

function sayText(chunk) {
  return chunk.say || chunk.en
}

function ChunkCard({ chunk }) {
  const enrolled = isEnrolled(chunk.id)
  return (
    <article className="card chunks-card">
      <p className="chunks-card__en" lang="en">
        {chunk.en}
      </p>
      <p className="chunks-card__zh">{chunk.zh}</p>
      {chunk.noteZh && <p className="chunks-card__note">{chunk.noteZh}</p>}
      <div className="chunks-card__actions">
        <AudioButton
          audio={chunk.audio}
          text={sayText(chunk)}
          rate={1}
          slow
          ariaLabel={`播放 ${chunk.en}`}
        />
        <button
          type="button"
          className={`btn btn--sm chunks-card__enroll ${enrolled ? 'is-enrolled' : ''}`}
          // aria-disabled (not disabled) keeps keyboard focus on the button after it is used.
          onClick={() => !enrolled && enrollItem(chunk.id, 'chunk')}
          aria-disabled={enrolled}
        >
          {enrolled ? (
            <>
              <IconCheck /> 已加入
            </>
          ) : (
            '加入复习'
          )}
        </button>
      </div>
    </article>
  )
}

export default function Chunks() {
  // Subscribe to SRS changes so the 已加入 state re-renders.
  useStore((s) => s.srs)
  const [scene, setScene] = useState('all')

  useEffect(() => () => stopAll(), [])

  const visibleScenes = scene === 'all' ? CHUNK_SCENES : CHUNK_SCENES.filter((s) => s.id === scene)

  function enrollScene(sceneId) {
    for (const c of chunksByScene[sceneId]) enrollItem(c.id, 'chunk')
  }

  return (
    <>
      <PageHero
        eyebrow="STAGE 0 · SURVIVAL ENGLISH"
        title="Chunks"
        titleZh="生存语块"
        lead="语块是整句记住、直接拿来用的话，不用先懂语法。打招呼、介绍自己、听不懂时请对方慢一点，有这几十句就能开口。每句先听原速，再听慢速，跟着说三遍。"
        art={<ChunksIllo />}
      />

      <section className="container section chunks-page" aria-label="生存语块">
        <div className="chunks-filter" role="group" aria-label="按场景筛选">
          <button
            type="button"
            className={`chip chunks-filter__chip ${scene === 'all' ? 'chip--accent' : ''}`}
            aria-pressed={scene === 'all'}
            onClick={() => setScene('all')}
          >
            全部 <span className="chunks-filter__count">{chunks.length}</span>
          </button>
          {CHUNK_SCENES.map((s) => (
            <button
              key={s.id}
              type="button"
              className={`chip chunks-filter__chip ${scene === s.id ? 'chip--accent' : ''}`}
              aria-pressed={scene === s.id}
              onClick={() => setScene(s.id)}
            >
              {s.zh} <span className="chunks-filter__count">{chunksByScene[s.id].length}</span>
            </button>
          ))}
        </div>

        {visibleScenes.map((s, i) => {
          const list = chunksByScene[s.id]
          if (!list.length) return null
          const enrolledCount = list.filter((c) => isEnrolled(c.id)).length
          const allIn = enrolledCount === list.length
          return (
            <section key={s.id} className="chunks-scene" aria-labelledby={`chunks-scene-${s.id}`}>
              <div className="chunks-scene__head">
                <div>
                  <span className="chunks-scene__index">
                    {String(CHUNK_SCENES.indexOf(s) + 1).padStart(2, '0')}
                  </span>
                  <h2 id={`chunks-scene-${s.id}`} className="section__title chunks-scene__title">
                    {s.zh}
                  </h2>
                  <p className="chunks-scene__meta muted">
                    {list.length} 句 · 已加入复习 {enrolledCount}
                  </p>
                </div>
                <button
                  type="button"
                  className={`btn btn--sm chunks-scene__enroll ${allIn ? 'is-enrolled' : ''}`}
                  onClick={() => !allIn && enrollScene(s.id)}
                  aria-disabled={allIn}
                >
                  {allIn ? (
                    <>
                      <IconCheck /> 整组已加入
                    </>
                  ) : (
                    '整组加入复习'
                  )}
                </button>
              </div>
              <ul className="card-grid chunks-grid">
                {list.map((c) => (
                  <li key={c.id}>
                    <ChunkCard chunk={c} />
                  </li>
                ))}
              </ul>
              {i < visibleScenes.length - 1 && <hr className="chunks-scene__rule" />}
            </section>
          )
        })}
      </section>
    </>
  )
}
