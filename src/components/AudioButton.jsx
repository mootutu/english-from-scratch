import { useState } from 'react'
import { audioSource, playAudio } from '../lib/audio'
import { IconSnail, IconSpeaker } from './Icons'

/**
 * Plays a recording (content/audio-manifest.json) or falls back to TTS.
 * Props:
 *  - audio: path under public/audio (optional)
 *  - text: what TTS should say when there is no recording (use item.say || item.en)
 *  - rate: playback/TTS rate (default: learner setting)
 *  - slow: also render a 0.6× button
 *  - label: visible label; omit for icon-only (then pass ariaLabel)
 *  - fallbackNote: badge shown when TTS stands in for a missing recording, e.g. "例词代读"
 */
export default function AudioButton({
  audio,
  text,
  rate,
  slow = false,
  label,
  ariaLabel,
  fallbackNote,
  className = '',
  onPlayed,
}) {
  const [playing, setPlaying] = useState(null)
  const source = audioSource({ audio, fallbackText: text })

  async function play(r, which) {
    setPlaying(which)
    const used = await playAudio({ audio, fallbackText: text, rate: r })
    setPlaying(null)
    onPlayed?.(used)
  }

  const iconOnly = !label
  return (
    <span className="audio-group" style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>
      <button
        type="button"
        className={`audio-btn ${iconOnly ? 'audio-btn--icon' : ''} ${playing === 'normal' ? 'is-playing' : ''} ${className}`}
        onClick={() => play(rate, 'normal')}
        aria-label={ariaLabel || label || `播放 ${text || ''}`}
        disabled={source === 'none'}
      >
        <IconSpeaker />
        {label && <span>{label}</span>}
      </button>
      {slow && (
        <button
          type="button"
          className={`audio-btn audio-btn--icon ${playing === 'slow' ? 'is-playing' : ''}`}
          onClick={() => play(0.6, 'slow')}
          aria-label="慢速播放"
          title="慢速 0.6×"
          disabled={source === 'none'}
        >
          <IconSnail />
        </button>
      )}
      {source === 'tts' && fallbackNote && <span className="audio-btn__badge">{fallbackNote}</span>}
    </span>
  )
}
