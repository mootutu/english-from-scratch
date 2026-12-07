// Constants and keys shared by the S2 gate components (components/test/S2Questions, SpeakingQuestion,
// S2Result, pages/Test).

/** How often a dialogue may be played (content/README.md "M3b additions": up to 3 times). */
export const MAX_PLAYS = 3
/** Dialogue (and speaking sample) speed in the gate (README: TTS at 0.85). */
export const DIALOGUE_RATE = 0.85
/** Where a run keeps a dialogue's play count and whether its transcript was opened: { plays, revealed }. */
export const playsKey = (dialogueId) => `plays:${dialogueId}`
/** Where the gate keeps the last speaking take (lib/recordings, IndexedDB, this device only). */
export const speakingTakeKey = (testId) => `gate:${testId}:speaking`
