// Constants and helpers shared by the S3 unit-quiz components (components/test/S3Questions,
// QuizResult, pages/Test).

/** "第 1 单元" for a quiz config (`unit`), or "这个单元". */
export const quizUnitZh = (test) => (test?.unit != null ? `第 ${test.unit} 单元` : '这个单元')

/** How each reply of an appropriateness question is labelled after the choice. */
export const LEVEL_ZH = { good: '得体', blunt: '生硬', wrong: '不合适' }

/** Speed of the other person's line in a quiz (README "M4a additions": S3 dialogues 0.9–1.0). */
export const S3_LINE_RATE = 0.9
