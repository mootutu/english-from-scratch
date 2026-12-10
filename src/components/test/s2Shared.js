// Constants and keys shared by the S2 gate components (components/test/S2Questions, SpeakingQuestion,
// S2Result, pages/Test).
import { canRecord, isWeChat } from '../../lib/capability'

/** How often a dialogue may be played (content/README.md "M3b additions": up to 3 times). */
export const MAX_PLAYS = 3
/** Dialogue (and speaking sample) speed in the gate (README: TTS at 0.85). */
export const DIALOGUE_RATE = 0.85
/** Where a run keeps a dialogue's play count and whether its transcript was opened: { plays, revealed }. */
export const playsKey = (dialogueId) => `plays:${dialogueId}`
/** Where the gate keeps the last speaking take (lib/recordings, IndexedDB, this device only). */
export const speakingTakeKey = (testId) => `gate:${testId}:speaking`

/** Why this device can't record, in Chinese (null when it can). */
export function noRecordReason() {
  if (canRecord()) return null
  if (isWeChat()) return '微信里不能录音。'
  if (typeof window !== 'undefined' && window.isSecureContext === false) return '要用 https 地址打开网站才能录音。'
  return '这个浏览器不能录音。'
}
