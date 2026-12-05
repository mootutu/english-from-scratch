// Gate tests (docs/ROADMAP.md, 关卡与补救). Placeholder — implemented in M2a.
// Contract used by other modules:
//   buildTest(testId, state) → { test, sections: [{ id, titleZh, questions: [Question] }] }
//   scoreTest(testId, answers) → { total: 0..1, subs: {sectionId: 0..1}, passed: boolean, weakItemIds: string[] }
//   recordAttempt(testId, result) — writes progress.tests[testId]
//   testStatus(testId, progress) → { attempts, best, passed, canRetestAt: Date|null, canSoftUnlock: boolean }
//   softUnlock(testId)
export {}
