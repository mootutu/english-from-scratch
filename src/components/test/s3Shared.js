// Constants and keys shared by the S3 gate components (components/test/EmailQuestion, S3Speaking,
// S3Result, pages/Test). README "M4b additions > tests/s3.json".

/** Speed of the model sentences and the other person's lines in the S3 gate (S3: 0.9–1.0). */
export const S3_GATE_RATE = 0.95

/** Where the gate keeps the take of a read-aloud sentence (RecordCompare, IndexedDB, this device only). */
export const readTakeKey = (testId, id) => `gate:${testId}:read:${id}`
/** Where the gate keeps the answer recorded for a situation (lib/recordings, this device only). */
export const situationTakeKey = (testId, id) => `gate:${testId}:situation:${id}`

/** The read-aloud self-check levels (recorded or read aloud without speech recognition). */
export const READ_SELF = [
  { key: 'good', zh: '读得顺，重音清楚' },
  { key: 'ok', zh: '读完了，有几处卡住' },
  { key: 'hard', zh: '读得很吃力' },
]
export const readSelfZh = (key) => READ_SELF.find((l) => l.key === key)?.zh || null

/** The email's self level against the anchors (as #/write): 未达标 / 达标 / 优秀. */
export const EMAIL_LEVELS = [
  { key: 'fail', zh: '未达标' },
  { key: 'pass', zh: '达标' },
  { key: 'good', zh: '优秀' },
]

/** The subject an anchor email is shown with: the prompt's, or Re: + the incoming subject. */
export const anchorSubject = (q) =>
  q?.email?.subject || (q?.incoming?.subject ? `Re: ${q.incoming.subject}` : '')
