import { useState } from 'react'
import { readerWordsById, readerWordTwins } from '../../content'
import { enrollItem } from '../../lib/learning'
import { useStore } from '../../lib/storage'
import { IconCheck } from '../Icons'

/**
 * 「加入复习」 for a reader glossary word (rw_ item, faces FACES.rw). Never enrolls on its own.
 * After a tap the button stays in place as 「已加入」 (so keyboard focus is not lost); a word that was
 * already in review shows a chip instead. A course item with the same English (lx_busy for rw_busy,
 * content readerWordTwins) counts: the word is already in review, so no second set of cards.
 */
export default function AddToReview({ itemId, en }) {
  const [enrolled] = useStore((s) => {
    const ids = [itemId, ...(readerWordTwins[itemId] || [])]
    return Object.keys(s.srs).some((k) => ids.some((id) => k.startsWith(`${id}:`)))
  })
  const [added, setAdded] = useState(false)
  if (!readerWordsById[itemId]) return null
  if (enrolled && !added) return <span className="chip chip--ok reader-add__chip">已加入复习</span>
  return (
    <>
      <button
        type="button"
        className={`btn btn--sm reader-add ${added ? 'is-added' : ''}`}
        aria-disabled={added || undefined}
        aria-label={added ? `${en} 已加入复习` : `把 ${en} 加入复习`}
        onClick={() => {
          if (added) return
          enrollItem(itemId, 'rw')
          setAdded(true)
        }}
      >
        {added && <IconCheck width={14} height={14} aria-hidden="true" />}
        {added ? '已加入' : '加入复习'}
      </button>
      <span className="sr-only" role="status">
        {added ? `${en} 已加入复习，之后会出现在每天的复习里。` : ''}
      </span>
    </>
  )
}
