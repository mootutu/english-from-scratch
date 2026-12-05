import { useState } from 'react'
import { audioSource, playAudio } from '../lib/audio'
import { useCanSpeak } from '../lib/capability'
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
 *  - onPlay: called right before playback starts (e.g. to cancel another sequence)
 *  - hideBadge: don't show the source badge (when the page labels the source itself)
 * With no recording and no English TTS voice the buttons are disabled and say so.
 */
const NO_VOICE = '这台设备没有英语发音'

/** Phoneme / letter-sound files are generic IPA samples (docs/audio-credits.md), not GA speech. */
const isIpaSample = (path) => /^(phonemes|letters\/sound)\//.test(path || '')

export default function AudioButton({
  audio,
  text,
  rate,
  slow = false,
  label,
  ariaLabel,
  fallbackNote,
  className = '',
  onPlay,
  hideBadge = false,
  onPlayed,
}) {
  const [playing, setPlaying] = useState(null)
  const canSpeak = useCanSpeak()
  const source = audioSource({ audio, fallbackText: text }, canSpeak)
  const noVoice = source === 'none' && Boolean(text)

  async function play(r, which) {
    onPlay?.()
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
        aria-label={`${ariaLabel || label || `播放 ${text || ''}`}${noVoice ? `（${NO_VOICE}）` : ''}`}
        title={noVoice ? NO_VOICE : undefined}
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
      {!hideBadge && source === 'tts' && fallbackNote && <span className="audio-btn__badge">{fallbackNote}</span>}
      {!hideBadge && source === 'file' && isIpaSample(audio) && (
        <span className="audio-btn__badge" title="语音学的 IPA 标准音样本，不是美式英语录音">
          IPA 示范音
        </span>
      )}
      {noVoice && label && (
        <span className="audio-btn__badge" aria-hidden="true">
          {NO_VOICE}
        </span>
      )}
    </span>
  )
}
