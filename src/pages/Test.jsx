// #/test/:id — stage gate or S3 unit quiz (content/tests/*.json, lib/gates.js).
// Intro → one question at a time (no right/wrong shown, only 已作答) → result.
// test_s0 … test_s3 and the unit quizzes (quiz_s3_uN, `kind: "quiz"`) share the flow; texts that
// differ per stage come from gateCopy() (quizzes: quizCopy()). A quiz blocks nothing, has no soft
// unlock and its own result page (components/test/QuizResult).
// S1 / S2 / S3 question bodies and result pieces live in components/test/ (the S3 gate, README "M4b
// additions": EmailQuestion, S3Speaking, S3Result).
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import SpellTiles from '../components/exercises/SpellTiles'
import { IconArrow, IconBack, IconSnail, IconSpeaker } from '../components/Icons'
import PageHero from '../components/PageHero'
import { GrammarReview, MissedQuestions, WritingSummary } from '../components/test/S1Result'
import {
  ChoiceQuestion,
  ClozeQuestion,
  ReadingPassage,
  ReadingQuestion,
  TypeWordQuestion,
} from '../components/test/S1Questions'
import WritingQuestion from '../components/test/WritingQuestion'
import EssayQuestion from '../components/test/EssayQuestion'
import { DialogueQuestion, IrregularQuestion } from '../components/test/S2Questions'
import { MAX_PLAYS } from '../components/test/s2Shared'
import { EssaySummary, IrregularLink, SpeakingSummary } from '../components/test/S2Result'
import SpeakingQuestion from '../components/test/SpeakingQuestion'
import QuizResult, { AppropriateReview } from '../components/test/QuizResult'
import EmailQuestion from '../components/test/EmailQuestion'
import { ReadAloudQuestion, SituationQuestion } from '../components/test/S3Speaking'
import { EmailSummary, S3SpeakingSummary } from '../components/test/S3Result'
import { quizUnitZh } from '../components/test/quizShared'
import { AppropriateQuestion, ChoosePhraseQuestion } from '../components/test/S3Questions'
import WeakItem from '../components/test/WeakItem'
import { lessons, s1Lessons, s2Lessons, s2TestBank, s3Lessons, s3TestBank, testsById } from '../content'
import { s3HasLessons } from '../lib/learning'
import { isSilent, playAudio, stopAll } from '../lib/audio'
import { useCanSpeak } from '../lib/capability'
import {
  EMAIL_AUTO_ZH,
  buildTest,
  formatGateDate,
  gateOpen,
  quizStatus,
  recordAttempt,
  scoreTest,
  scoreWriting,
  softUnlock,
  testStatus,
} from '../lib/gates'
import { focusQuietly, scrollBehavior } from '../lib/motion'
import { getState, logActivity, useStore } from '../lib/storage'
import './Test.css'

const pct = (x) => Math.round((x || 0) * 100)

/** Pass rule in words, e.g. "总分 ≥ 80%，并且「最小对立词听辨」≥ 70%". */
function passRuleText(test) {
  const parts = [`总分 ≥ ${pct(test.passTotal)}%`]
  for (const s of test.sections) if (s.passSub != null) parts.push(`「${s.titleZh}」≥ ${pct(s.passSub)}%`)
  return parts.join('，并且')
}

function typeLabel(q) {
  if (q.type === 'email') return '写邮件'
  if (q.type === 'read-aloud') return '朗读'
  if (q.type === 'situation') return '情景应答'
  if (q.type === 'appropriate') return '怎么说更得体'
  if (q.type === 'choose-phrase') return '看中文选短语'
  if (q.type === 'irregular') return '不规则动词'
  if (q.type === 'dialogue-choice' || q.type === 'dialogue-cloze') return '听力对话'
  if (q.type === 'speaking') return '口语'
  if (q.type === 'essay') return '写作'
  if (q.type === 'type-word') return '看中文写单词'
  if (q.type === 'choice' || q.type === 'cloze') return '语法'
  if (q.type === 'reading') return '阅读'
  if (q.type === 'writing') return '写作'
  if (q.skill === 'vocab') return '听音选意思'
  if (q.type === 'read-abc') return '看词选读音'
  if (q.type === 'spell') return '听音拼词'
  if (q.skill === 'letter-sound') return '听音选字母'
  if (q.skill === 'pairs') return '最小对立词'
  if (q.skill === 'chunk-meaning') return '听音选意思'
  return '听力'
}

/** Sections whose missed questions are listed on the result (S1 style; S2 adds irregular and dialogue). */
const S1_SKILLS = new Set(['grammar', 'listening', 'reading', 'irregular', 'dialogue'])

/** "40 题" / "写 5 句" / S2: "5 段对话" / "2 篇，10 题" / "讲 6 句" / "写约 50 词". */
function sectionAmount(s) {
  // S3 gate (README "M4b additions"): an email of about 70 words, 5 sentences to read + 2 situations.
  if (s.skill === 'email') return `写约 ${s3TestBank?.writing?.targetWords || 70} 词，${s.count} 项清单`
  if (s.skill === 'speaking' && s.bank === 's3') return `朗读 ${s.readAloud ?? 5} 句 + 情景 ${s.situations ?? Math.max(0, s.count - 5)} 个`
  if (s.skill === 'writing' && s.bank === 's2') return `写约 ${s2TestBank?.writing?.targetWords || 50} 词`
  if (s.skill === 'writing') return `写 ${s.count} 句`
  if (s.skill === 'speaking') return `讲 ${s2TestBank?.speaking?.count || s.count} 句`
  if (s.skill === 'dialogue') return `${s.count} 段对话`
  if (s.skill === 'reading' && s.passages > 1) return `${s.passages} 篇，${s.count} 题`
  return `${s.count} 题`
}

/** Number of questions, counting a writing section as its sentences. */
function questionCount(test) {
  const objective = test.sections.filter((s) => s.skill !== 'writing').reduce((n, s) => n + s.count, 0)
  const writing = test.sections.filter((s) => s.skill === 'writing').reduce((n, s) => n + s.count, 0)
  return { objective, writing, total: objective + writing }
}

/** Texts that differ between the stage gates. S0 keeps its original wording. */
function gateCopy(test) {
  if (test.kind === 'quiz') return quizCopy(test)
  if (test.stage === 0) {
    const totalQ = questionCount(test).total
    return {
      lead: `约 ${test.minutes} 分钟，共 ${totalQ} 题。看看字母音、拼读、最小对立词和问候语是不是已经稳了。通过后进入 S1。`,
      nextLesson: s1Lessons[0] || null,
      nextLessonShort: '去 S1 第 1 课',
      nextLessonStart: '开始 S1 第 1 课',
      statusSoft: '已先进入 S1',
      softButton: '先继续学 S1（以后再来重测）',
      softNoteIntro: 'S1 已经打开。记得以后回来重测。',
      softNoteResult: 'S1 已经打开。以后记得回来重测。',
      softRule: '可以选择先继续学 S1',
      noVoice:
        '这台设备没有英语发音。有录音的题照常做；需要语音合成的题（比如问候语）会跳过，不计分。换到 iPhone 的 Safari 或电脑上的 Edge 可以做全部题目。',
      remedyRule: `没通过也没关系：没答对的字母、词和对立词会马上加入复习，${test.retestDays} 天后可以重测。`,
      passedNote: '字母音、拼读和最小对立词的地基已经打好。S1 课程已经打开：从认识新朋友开始，每课分三天学完。',
      alreadyPassed: '你之前已经通过了这个关卡，S1 照常开放。这次的结果只用来找出要复习的内容。',
      weakReviewed: (n) => (
        <>
          没答对的 <span className="mono">{n}</span> 项内容（字母、词、对立词、句子）已经加入复习，现在就可以练。
        </>
      ),
      extraRules: [],
    }
  }
  if (test.stage === 2) return s2Copy(test)
  if (test.stage === 3) return s3Copy(test)
  const { objective, writing } = questionCount(test)
  // A pass means the total and the sections with their own pass line (passSub) made it; the
  // other sections only have a reference line, so the note doesn't claim them.
  const subNames = test.sections
    .filter((s) => s.passSub != null)
    .map((s) => `「${s.titleZh}」`)
    .join('、')
  return {
    lead: `约 ${test.minutes} 分钟，${test.sections.length} 个部分，共 ${objective} 题${writing ? `，再写 ${writing} 句话` : ''}。看看 S${test.stage} 学过的词、语法、听力、阅读和写作是不是已经稳了。`,
    nextLesson: null,
    nextLessonShort: '',
    statusSoft: '已选择先往下学',
    softButton: '先往下学（以后再来重测）',
    softNoteIntro: '已记下。记得以后回来重测。',
    softNoteResult: '已记下。以后记得回来重测。',
    softRule: '可以选择先往下学',
    noVoice:
      '这台设备没有英语发音。有录音的词照常做；听力题和没有录音的词需要语音合成，会跳过，不计分。换到 iPhone 的 Safari 或电脑上的 Edge 可以做全部题目。',
    remedyRule: `没通过也没关系：没答对的词和语块会马上加入复习，错得多的语法点会列出对应的语法卡和课，${test.retestDays} 天后可以重测。`,
    passedNote: `${subNames ? `总分和${subNames}部分都过了通过线。` : '总分过了通过线。'}上面各部分里没到参考线的，复习时多练一练。下一阶段还在准备中，这段时间每天做完复习，再读读学过的读物。`,
    alreadyPassed: '你之前已经通过了这个关卡。这次的结果只用来找出要复习的内容。',
    weakReviewed: (n) => (
      <>
        没答对的 <span className="mono">{n}</span> 个词和语块已经加入复习，现在就可以练。
      </>
    ),
    extraRules: [
      test.sections.some((s) => s.skill === 'reading') && '阅读部分：短文一直显示在题目上方，可以边看边答。',
      test.sections.some((s) => s.skill === 'writing') &&
        '写作部分：每句通过格式检查（句首大写、I 大写、半角标点、句末有标点）得 1 分。写完后对照 3 篇范文给自己评一级，自评不计分，只记下来。',
    ].filter(Boolean),
  }
}

/**
 * S2 texts (README "M3b additions"): passing (or soft-unlocking) S2 opens S3 (lib/learning s3Unlocked);
 * before S3 had lessons it was the end of the course, and the texts said S3 was being made.
 */
function s2Copy(test) {
  const subNames = test.sections
    .filter((s) => s.passSub != null)
    .map((s) => `「${s.titleZh}」`)
    .join('、')
  const has = (skill) => test.sections.some((s) => s.skill === skill)
  const s3Open = s3HasLessons()
  const next = s3Open
    ? {
        nextLesson: s3Lessons[0] || null,
        nextLessonShort: '去 S3 第 1 课',
        nextLessonStart: '开始 S3 第 1 课',
        statusSoft: '已选择先往下学',
        softButton: '先往下学 S3（以后再来重测）',
        softNoteIntro: 'S3 已经打开。记得以后回来重测。',
        softNoteResult: 'S3 已经打开。以后记得回来重测。',
        softRule: '可以选择先往下学 S3',
        passedNext: 'S3 已经打开：从做计划、发邀请开始，每课分三天学完。',
      }
    : {
        nextLesson: null,
        nextLessonShort: '',
        nextLessonStart: '',
        statusSoft: '已选择以后再考',
        softButton: '先不考了（以后再来重测）',
        softNoteIntro: '已记下。S3 还在制作中，这段时间继续复习、读故事、写日记，以后记得回来重测。',
        softNoteResult: '已记下。S3 还在制作中，这段时间继续复习、读故事、写日记，以后记得回来重测。',
        softRule: '可以选择先不考',
        passedNext: 'S3 还在制作中：这段时间每天做完复习，读读系列故事，写写日记，S3 做好后会出现在今日任务和学习地图里。',
      }
  return {
    lead: `约 ${test.minutes} 分钟，${test.sections.length} 个部分：词汇、语法、不规则动词、听力对话、阅读，再讲一段、写一段你的上周末。看看 S2 学过的日常生活和讲过去是不是已经稳了。不小心离开或刷新了页面，回到这里可以接着做；点「退出测试」会放弃这次的作答。`,
    nextLesson: next.nextLesson,
    nextLessonShort: next.nextLessonShort,
    nextLessonStart: next.nextLessonStart,
    statusSoft: next.statusSoft,
    softButton: next.softButton,
    softNoteIntro: next.softNoteIntro,
    softNoteResult: next.softNoteResult,
    softRule: next.softRule,
    noVoice:
      '这台设备没有英语发音。有录音的词照常做；听力对话和没有录音的词需要语音合成，做不了的会跳过，不计分。换到 iPhone 的 Safari 或电脑上的 Edge 可以做全部题目。',
    remedyRule: `没通过也没关系：没答对的词、语块和不规则动词会马上加入复习，错得多的语法点会列出对应的语法卡和课，${test.retestDays} 天后可以重测。`,
    passedNote: `${subNames ? `总分和${subNames}都过了通过线。` : '总分过了通过线。'}你已经能用英语说日常生活，也能讲过去发生的事。上面各部分里没到参考线的，复习时多练一练。${next.passedNext}`,
    alreadyPassed: '你之前已经通过了这个关卡。这次的结果只用来找出要复习的内容。',
    weakReviewed: (n) => (
      <>
        没答对的 <span className="mono">{n}</span> 个词、语块和不规则动词已经加入复习，现在就可以练。
      </>
    ),
    extraRules: [
      has('dialogue') &&
        `听力部分：每段对话最多播 ${MAX_PLAYS} 次，语速稍慢；设备有两个英语声音时，两个人用不同的声音。先看题再播放。答完一段的题可以看原文，看了以后这段的答案就不能再改。`,
      has('reading') && '阅读部分：2 篇短文，每篇 5 题。短文一直显示在题目上方，可以边看边答。',
      has('speaking') && '口语部分：讲讲你的上周末，能录音就录下来听一听，再对照范文自评。不计分，只记下来。',
      has('writing') &&
        '写作部分：约 50 词，5 项检查各 1 分：够 40 个词、句首大写、I 大写、半角标点和句末标点、至少 4 个过去式。写完后对照 3 篇范文给自己评一级，自评不计分。',
    ].filter(Boolean),
  }
}

/**
 * S3 gate texts (README "M4b additions > tests/s3.json"): passing S3 is the end of the shipped course
 * until S4 exists (Today and the Map say S4 is being made).
 */
function s3Copy(test) {
  const subNames = test.sections
    .filter((s) => s.passSub != null)
    .map((s) => `「${s.titleZh}」`)
    .join('、')
  const section = (skill) => test.sections.find((s) => s.skill === skill)
  const email = section('email')
  const listening = section('dialogue')
  const reading = section('reading')
  const checklist = Array.isArray(s3TestBank?.writing?.checklist) ? s3TestBank.writing.checklist : []
  const autoNames = checklist
    .filter((c) => EMAIL_AUTO_ZH[c.auto])
    .map((c) => EMAIL_AUTO_ZH[c.auto])
    .join('、')
  const need = email?.passSub != null ? Math.ceil(email.passSub * (email.count || 8) - 1e-9) : null
  const minWords = Number(s3TestBank?.writing?.minWords) || 0
  return {
    lead: `约 ${test.minutes} 分钟，${test.sections.length} 个部分：词汇和短语、语法、怎么说更得体、听力对话、阅读，再写一封邮件，读几句话、回答两个情景。看看 S3 学过的做计划、比较和办事是不是已经稳了。不小心离开或刷新了页面，回到这里可以接着做；点「退出测试」会放弃这次的作答。`,
    nextLesson: null,
    nextLessonShort: '',
    statusSoft: '已选择以后再考',
    softButton: '先不考了（以后再来重测）',
    softNoteIntro: '已记下。S4 还在制作中，这段时间继续复习、读读物、写邮件，以后记得回来重测。',
    softNoteResult: '已记下。S4 还在制作中，这段时间继续复习、读读物、写邮件，以后记得回来重测。',
    softRule: '可以选择先不考',
    noVoice:
      '这台设备没有英语发音。有录音的词照常做；听力对话和没有录音的词需要语音合成，做不了的会跳过，不计分。换到 iPhone 的 Safari 或电脑上的 Edge 可以做全部题目。',
    remedyRule: `没通过也没关系：没答对的词和短语会马上加入复习，错得多的语法点会列出对应的语法卡和课，${test.retestDays} 天后可以重测。`,
    passedNote: `${subNames ? `总分和${subNames}都过了通过线。` : '总分过了通过线。'}你已经能用英语做计划、比较、打电话办事，也能写一封得体的邮件。上面各部分里没到参考线的，复习时多练一练。S4 还在制作中：这段时间每天做完复习，读读物，每周写两次邮件，再找人练练口语。S4 做好后会出现在今日任务和学习地图里。`,
    alreadyPassed: '你之前已经通过了这个关卡。这次的结果只用来找出要复习的内容。',
    weakReviewed: (n) => (
      <>
        没答对的 <span className="mono">{n}</span> 个词、短语和语块已经加入复习，现在就可以练。
      </>
    ),
    extraRules: [
      section('vocab') && '词汇和短语：听音选意思、看中文写单词、看中文选短语。S1 到 S3 的词都有，S3 的最多。',
      section('appropriate') && '怎么说更得体：看情景，从三种说法里选最得体的一句。交卷后能看到三种说法各自为什么得体、生硬或不合适。',
      listening &&
        `听力部分：${listening.count} 段对话，每段最多播 ${MAX_PLAYS} 次，语速接近正常；设备有两个英语声音时，两个人用不同的声音。先看题再播放。答完一段的题可以看原文，看了以后这段的答案就不能再改。`,
      reading && `阅读部分：${reading.passages || 1} 篇（邮件、通知或短文），每篇 5 题。短文一直显示在题目上方，可以边看边答。`,
      email &&
        `写作部分：写一封约 ${s3TestBank?.writing?.targetWords || 70} 词的邮件，邀请别人，或者回复一封邮件。清单 ${email.count} 项，每项 1 分${need != null ? `，要做到 ${need} 项` : ''}。${autoNames ? `${autoNames}由网站自动检查，` : ''}其他几项写完后对照 3 封范文自己勾${minWords ? `；邮件写到 ${minWords} 个词，自己勾的几项才算分` : ''}。`,
      section('speaking') && '口语部分：朗读 5 句话（能用语音识别时，网站会听你读出了多少个词；不能用时录音自评），再用英语回答 2 个情景。不计分，只记下来。',
    ].filter(Boolean),
  }
}

/**
 * Unit-quiz texts (README "M4a additions > Unit quizzes"): about 10 minutes, blocks nothing, a pass
 * lights the unit up on the map, a fail can be retaken after retestDays. No soft unlock.
 */
function quizCopy(test) {
  const unitZh = quizUnitZh(test)
  const has = (skill) => test.sections.some((s) => s.skill === skill)
  const names = test.sections.map((s) => s.titleZh).join('、')
  return {
    lead: `约 ${test.minutes} 分钟，${test.sections.length} 个部分：${names}。看看${unitZh}学过的内容是不是已经稳了。小测不挡任何东西：不考、没通过，课程都照常往下学。`,
    nextLesson: null,
    nextLessonShort: '',
    statusSoft: '',
    softButton: '',
    softNoteIntro: '',
    softNoteResult: '',
    softRule: '',
    noVoice:
      '这台设备没有英语发音。有录音的词照常做；听力对话和没有录音的词需要语音合成，做不了的会跳过，不计分。换到 iPhone 的 Safari 或电脑上的 Edge 可以做全部题目。',
    remedyRule: `没通过也没关系，课程照常往下学：没答对的词和短语会马上加入复习，错得多的语法点会列出对应的语法卡和课，${test.retestDays ?? 1} 天后可以重测。`,
    passedNote: '',
    alreadyPassed: '',
    weakReviewed: () => null,
    passMeaning: `通过后，学习地图上${unitZh}会亮起来，记下你的最好成绩。答错的词和短语，过没过都会加入复习。`,
    extraRules: [
      has('vocab') && '词汇和短语：听音选意思、看中文写单词、看中文选短语，都是这个单元的词。',
      has('dialogue') &&
        `听一段对话：最多播 ${MAX_PLAYS} 次，设备有两个英语声音时，两个人用不同的声音。先看题再播放。答完这段的题可以看原文，看了以后答案就不能再改。`,
      has('appropriate') &&
        '怎么说更得体：看情景，从三种说法里选最得体的一句。交卷后能看到三种说法各自为什么得体、生硬或不合适。',
    ].filter(Boolean),
  }
}

/* ------------------------------------------------------------------ page */

export default function Test() {
  const { id } = useParams()
  const test = testsById[id]
  if (!test) {
    return (
      <PageHero eyebrow="GATE" title="找不到这个关卡" lead="链接里的关卡编号可能写错了。可以从拼读课列表进入 S0 关卡。">
        <div className="btn-row test-hero__actions">
          <Link to="/phonics" className="btn btn--primary">
            回到拼读课列表
          </Link>
          <Link to="/" className="btn">
            回到今日任务
          </Link>
        </div>
      </PageHero>
    )
  }
  return <GateOrLock key={test.id} test={test} />
}

/** S1 and later: open once the stage itself is open (S0 / S1 passed or soft-unlocked). */
function GateOrLock({ test }) {
  const [progress] = useStore((s) => s.progress)
  if (test.stage === 3 && !gateOpen(test.id, progress)) {
    return (
      <PageHero
        eyebrow={test.kind === 'quiz' ? `QUIZ · STAGE 3` : `GATE · STAGE 3`}
        title={test.titleZh}
        lead={`这个${test.kind === 'quiz' ? '小测' : '关卡'}在 S3 打开以后才能参加。先通过 S2 关卡，再学 S3 的课。`}
      >
        <div className="btn-row test-hero__actions">
          <Link to="/test/test_s2" className="btn btn--primary">
            去 S2 关卡
            <IconArrow width={18} height={18} />
          </Link>
          <Link to="/" className="btn">
            回到今日任务
          </Link>
        </div>
      </PageHero>
    )
  }
  if (test.stage === 2 && !gateOpen(test.id, progress)) {
    return (
      <PageHero
        eyebrow={`GATE · STAGE ${test.stage}`}
        title={test.titleZh}
        lead="这个关卡在 S2 打开以后才能参加。先通过 S1 关卡，再学 S2 的课。"
      >
        <div className="btn-row test-hero__actions">
          <Link to="/test/test_s1" className="btn btn--primary">
            去 S1 关卡
            <IconArrow width={18} height={18} />
          </Link>
          <Link to="/" className="btn">
            回到今日任务
          </Link>
        </div>
      </PageHero>
    )
  }
  if (test.stage === 1 && !gateOpen(test.id, progress)) {
    return (
      <PageHero
        eyebrow={`GATE · STAGE ${test.stage}`}
        title={test.titleZh}
        lead="这个关卡在 S1 打开以后才能参加。先通过 S0 关卡，再学 S1 的课。"
      >
        <div className="btn-row test-hero__actions">
          <Link to="/test/test_s0" className="btn btn--primary">
            去 S0 关卡
            <IconArrow width={18} height={18} />
          </Link>
          <Link to="/" className="btn">
            回到今日任务
          </Link>
        </div>
      </PageHero>
    )
  }
  return <Gate test={test} />
}

// A run in progress is kept in sessionStorage, so a mis-tap on a link, a reload or iOS reloading
// a background tab doesn't throw away the answers: the intro then offers to continue.
const runKey = (testId) => `efs:test-run:${testId}`

function loadRun(testId) {
  try {
    const raw = sessionStorage.getItem(runKey(testId))
    const run = raw ? JSON.parse(raw) : null
    if (!run || run.v !== 1 || !run.built?.sections?.length) return null
    const total = run.built.sections.reduce((n, s) => n + (s.questions?.length || 0), 0)
    if (!total || !(run.idx >= 0 && run.idx < total)) return null
    return { ...run, total }
  } catch {
    return null
  }
}

function saveRun(testId, run) {
  try {
    if (run) sessionStorage.setItem(runKey(testId), JSON.stringify({ v: 1, ...run }))
    else sessionStorage.removeItem(runKey(testId))
  } catch {
    /* private mode / quota: the run just won't survive leaving the page */
  }
}

function Gate({ test }) {
  const [phase, setPhase] = useState('intro') // 'intro' | 'run' | 'result'
  const [built, setBuilt] = useState(null)
  const [answers, setAnswers] = useState({})
  const [idx, setIdx] = useState(0)
  const [result, setResult] = useState(null)
  const [savedRun, setSavedRun] = useState(() => loadRun(test.id))
  const startedRef = useRef(0)
  const rootRef = useRef(null)
  const mountedRef = useRef(false)
  const [progress] = useStore((s) => s.progress)
  const status = testStatus(test.id, progress)

  const flat = useMemo(
    () =>
      built
        ? built.sections.flatMap((section, si) => section.questions.map((q, qi) => ({ q, si, qi, section })))
        : [],
    [built],
  )

  useEffect(() => () => stopAll(), [])

  // While running: keep the run, hide the tab bar (Layout CSS), and ask before closing the tab.
  useEffect(() => {
    if (phase === 'run' && built) saveRun(test.id, { built, answers, idx, startedAt: startedRef.current })
  }, [phase, built, answers, idx, test.id])

  useEffect(() => {
    if (phase !== 'run') return undefined
    document.body.classList.add('is-test-running')
    const onBeforeUnload = (e) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => {
      document.body.classList.remove('is-test-running')
      window.removeEventListener('beforeunload', onBeforeUnload)
    }
  }, [phase])

  // The button that moved us on is gone: go to the top and focus the new heading.
  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true
      return
    }
    window.scrollTo({ top: 0, behavior: scrollBehavior() })
    const root = rootRef.current
    const el = root?.querySelector('[data-focus-title]') || root?.querySelector('.page-hero__title')
    if (el && !el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1')
    focusQuietly(el)
  }, [phase, idx])

  function start() {
    stopAll()
    saveRun(test.id, null)
    setSavedRun(null)
    setBuilt(buildTest(test.id, getState()))
    setAnswers({})
    setIdx(0)
    setResult(null)
    startedRef.current = Date.now()
    setPhase('run')
  }

  function resume() {
    if (!savedRun) return
    stopAll()
    setBuilt(savedRun.built)
    setAnswers(savedRun.answers || {})
    setIdx(savedRun.idx)
    setResult(null)
    startedRef.current = savedRun.startedAt || Date.now()
    setSavedRun(null)
    setPhase('run')
  }

  function quit() {
    if (!window.confirm(`退出后，这次${test.kind === 'quiz' ? '小测' : ''}的作答不会保存。确定退出吗？`)) return
    stopAll()
    saveRun(test.id, null)
    setBuilt(null)
    setPhase('intro')
  }

  function finish(finalAnswers) {
    saveRun(test.id, null)
    const r = scoreTest(test.id, built, finalAnswers)
    recordAttempt(test.id, r)
    // Time on the test counts as study time, capped (a tab left open overnight is not study).
    const cap = test.kind === 'quiz' ? Math.max(20, (test.minutes || 0) * 2) : Math.max(40, (test.minutes || 0) * 1.5)
    const minutes = Math.min(cap, (Date.now() - startedRef.current) / 60000)
    logActivity({ minutes: Math.round(minutes * 10) / 10 })
    setResult(r)
    setPhase('result')
  }

  function next() {
    // The next question of the same dialogue keeps the dialogue playing (the player stays mounted).
    const dlg = flat[idx]?.q.dialogueId
    if (!dlg || flat[idx + 1]?.q.dialogueId !== dlg) stopAll()
    if (idx < flat.length - 1) setIdx(idx + 1)
    else finish(answers)
  }

  /** Nothing can be heard (S2 listening): skip every unanswered question of the section and move on. */
  function skipSection(si) {
    stopAll()
    const updated = { ...answers }
    for (const q of built.sections[si].questions) {
      const a = updated[q.id]
      if (!a || (!a.skipped && a.value == null)) updated[q.id] = { skipped: true }
    }
    setAnswers(updated)
    const after = flat.findIndex((f) => f.si > si)
    if (after >= 0) setIdx(after)
    else finish(updated)
  }

  return (
    <div ref={rootRef}>
      {phase === 'intro' && (
        <Intro test={test} status={status} progress={progress} onStart={start} savedRun={savedRun} onResume={resume} />
      )}
      {phase === 'run' && flat.length > 0 && (
        <Run
          built={built}
          flat={flat}
          idx={idx}
          answers={answers}
          onAnswer={(qid, value) =>
            setAnswers((a) => {
              const next = { ...a }
              // null: the answer was taken back (a spelling slot emptied again).
              if (value == null) delete next[qid]
              else next[qid] = { value }
              return next
            })
          }
          onSkip={(qid) => setAnswers((a) => ({ ...a, [qid]: { skipped: true } }))}
          onDraft={(qid, draft) => setAnswers((a) => ({ ...a, [qid]: { draft } }))}
          // value may be a function of the current value, so a late callback can't overwrite newer meta.
          onMeta={(key, value) =>
            setAnswers((a) => ({ ...a, [key]: typeof value === 'function' ? value(a[key]) : value }))
          }
          onSkipSection={skipSection}
          testId={test.id}
          quiz={test.kind === 'quiz'}
          onNext={next}
          onQuit={quit}
        />
      )}
      {phase === 'run' && flat.length === 0 && (
        <div className="container">
          <div className="reading test-run">
            <p className="muted">这次没能生成题目，可能是课程内容不完整。请稍后再试。</p>
            <button type="button" className="btn" onClick={() => setPhase('intro')}>
              返回
            </button>
          </div>
        </div>
      )}
      {phase === 'result' && result && test.kind === 'quiz' && (
        <QuizResult test={test} result={result} status={status} onAgain={start} built={built} answers={answers} />
      )}
      {phase === 'result' && result && test.kind !== 'quiz' && (
        <Result test={test} result={result} status={status} onAgain={start} built={built} answers={answers} />
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ intro */

function GateActions({ test, status, onStart, savedRun, onResume }) {
  const copy = gateCopy(test)
  const firstS1 = copy.nextLesson
  const [unlockNote, setUnlockNote] = useState('')
  const rowRef = useRef(null)
  const noteRef = useRef(null)
  return (
    <>
      <div className="btn-row test-actions" ref={rowRef}>
        {savedRun && (
          <button type="button" className="btn btn--primary" onClick={onResume}>
            继续上次的{test.kind === 'quiz' ? '小测' : '测试'}（第 {savedRun.idx + 1} / {savedRun.total} 题）
            <IconArrow width={18} height={18} />
          </button>
        )}
        {status.canRetestAt ? (
          !savedRun && (
            <button type="button" className="btn btn--primary" disabled>
              {formatGateDate(status.canRetestAt)} 起可以重测
            </button>
          )
        ) : savedRun ? (
          <button
            type="button"
            className="btn"
            onClick={() => {
              if (window.confirm('重新开始后，上次没做完的作答会丢掉。确定重新开始吗？')) onStart()
            }}
          >
            重新开始
          </button>
        ) : (
          <button type="button" className="btn btn--primary" onClick={onStart}>
            {status.passed ? '再测一次（练习）' : status.attempts ? '重测' : test.kind === 'quiz' ? '开始小测' : '开始测试'}
            <IconArrow width={18} height={18} />
          </button>
        )}
        {status.canSoftUnlock && (
          <button
            type="button"
            className="btn"
            onClick={() => {
              if (!softUnlock(test.id)) return
              setUnlockNote(copy.softNoteIntro)
              // The button is gone: focus the new 去 S1 link, else the first button left, else the note
              // (S1 has no link, and a retest that is still blocked leaves only a disabled button).
              setTimeout(
                () =>
                  focusQuietly(
                    rowRef.current?.querySelector('a') ||
                      rowRef.current?.querySelector('button:not([disabled])') ||
                      noteRef.current,
                  ),
                0,
              )
            }}
          >
            {copy.softButton}
          </button>
        )}
        {(status.passed || status.softUnlocked) && firstS1 && (
          <Link to={`/lesson/${firstS1.id}`} className="btn">
            {copy.nextLessonShort}
          </Link>
        )}
      </div>
      <p className="sr-only" role="status" aria-live="polite">
        {unlockNote}
      </p>
      {unlockNote && (
        <p className="test-note" ref={noteRef} tabIndex={-1}>
          {unlockNote}
        </p>
      )}
    </>
  )
}

function StatusLine({ status, copy }) {
  if (!status.attempts) return <span className="chip">未参加</span>
  return (
    <span className="test-status">
      {status.passed ? (
        <span className="chip chip--ok">已通过 · {formatGateDate(status.passedAt)}</span>
      ) : status.softUnlocked ? (
        <span className="chip chip--accent">{copy.statusSoft}</span>
      ) : (
        <span className="chip chip--accent">还没通过</span>
      )}
      <span className="muted">
        参加 <span className="mono">{status.attempts}</span> 次 · 最好成绩 <span className="mono">{pct(status.best)}%</span>
      </span>
    </span>
  )
}

function Intro({ test, status, progress, onStart, savedRun, onResume }) {
  const canSpeak = useCanSpeak()
  const copy = gateCopy(test)
  const quiz = test.kind === 'quiz'
  const unitLeft = quiz ? (quizStatus(test.id, progress)?.unitLessonsLeft ?? 0) : 0
  const phonicsDone = lessons.every((l) => progress.lessons[l.id]?.status === 'done')
  const s1Left = s1Lessons.filter((l) => progress.lessons[l.id]?.status !== 'done').length
  const s2Left = s2Lessons.filter((l) => progress.lessons[l.id]?.status !== 'done').length
  const s3Left = s3Lessons.filter((l) => progress.lessons[l.id]?.status !== 'done').length
  const rule = test.softUnlock

  return (
    <>
      <PageHero
        eyebrow={quiz ? `QUIZ · STAGE ${test.stage} · UNIT ${test.unit}` : `GATE · STAGE ${test.stage}`}
        title={test.titleZh}
        lead={copy.lead}
      >
        <div className="test-hero__status">
          <StatusLine status={status} copy={copy} />
        </div>
        <GateActions test={test} status={status} onStart={onStart} savedRun={savedRun} onResume={onResume} />
      </PageHero>

      <div className="container">
        <div className="reading">
          {test.stage === 0 && !phonicsDone && !status.attempts && (
            <div className="notice test-block">
              <p>建议先学完 12 节拼读课再来。你也可以现在就试一试，看看哪里还要加强。</p>
            </div>
          )}
          {test.stage === 1 && s1Left > 0 && !status.passed && (
            <div className="notice test-block">
              <p>
                S1 还有 {s1Left} 节课没学完。建议先学完全部 {s1Lessons.length} 节课再来。你也可以现在就试一试，看看哪里还要加强。
              </p>
            </div>
          )}
          {test.stage === 2 && s2Left > 0 && !status.passed && (
            <div className="notice test-block">
              <p>
                S2 还有 {s2Left} 节课没学完。建议先学完全部 {s2Lessons.length} 节课再来。你也可以现在就试一试，看看哪里还要加强。
              </p>
            </div>
          )}
          {test.stage === 3 && !quiz && s3Left > 0 && !status.passed && (
            <div className="notice test-block">
              <p>
                S3 还有 {s3Left} 节课没学完。建议先学完全部 {s3Lessons.length} 节课再来。你也可以现在就试一试，看看哪里还要加强。
              </p>
            </div>
          )}
          {quiz && unitLeft > 0 && !status.passed && (
            <div className="notice test-block">
              <p>
                {quizUnitZh(test)}还有 {unitLeft} 节课没学完。建议学完再来。你也可以现在就试一试，看看哪里还要加强。
              </p>
            </div>
          )}
          {canSpeak === false && (
            <div className="notice notice--warn test-block">
              <p>{copy.noVoice}</p>
            </div>
          )}

          <section className="section test-intro">
            <div className="section__head">
              <h2 className="section__title">{quiz ? '小测内容' : '测试内容'}</h2>
              <span className="mono muted">{test.sections.length} 部分</span>
            </div>
            <ol className="test-intro__sections">
              {test.sections.map((s, i) => (
                <li key={s.id} className="test-intro__section">
                  <span className="mono test-intro__index">{i + 1}</span>
                  <span className="test-intro__name">{s.titleZh}</span>
                  <span className="muted test-intro__meta">
                    {sectionAmount(s)}
                    {s.passSub != null ? ` · 需要 ≥ ${pct(s.passSub)}%` : ''}
                    {status.subs?.[s.id] != null ? ` · 上次 ${pct(status.subs[s.id])}%` : ''}
                  </span>
                </li>
              ))}
            </ol>
          </section>

          <section className="section test-intro">
            <div className="section__head">
              <h2 className="section__title">规则</h2>
            </div>
            <ul className="test-intro__rules">
              <li>
                通过标准：{passRuleText(test)}。
                {test.sections.some((s) => s.skill === 'speaking') ? '口语部分不计分。' : ''}
                {copy.passMeaning ? ` ${copy.passMeaning}` : ''}
              </li>
              <li>一题一题做。做题时不显示对错，只显示「已作答」。声音可以重听。</li>
              {copy.extraRules.map((r) => (
                <li key={r}>{r}</li>
              ))}
              <li>这台设备放不出声音的题会跳过，不计分。</li>
              <li>{copy.remedyRule}</li>
              {rule && (
                <li>
                  参加满 {rule.fails} 次、并且离第一次满 {rule.days} 天还没通过，{copy.softRule}，以后再来重测。
                </li>
              )}
              <li>成绩只保存在这台设备的浏览器里，不会上传。</li>
            </ul>
            {!status.passed && status.attempts > 0 && status.canRetestAt && (
              <p className="muted">
                上次没通过。先做做复习，{formatGateDate(status.canRetestAt)} 起可以重测。
              </p>
            )}
            {!status.passed && !status.softUnlocked && !status.canSoftUnlock && status.fails > 0 && status.softUnlockAt && rule && (
              <p className="muted">
                {status.fails >= rule.fails
                  ? `${formatGateDate(status.softUnlockAt)} 以后，如果还没通过，${copy.softRule}。`
                  : `再参加 ${rule.fails - status.fails} 次、并且到 ${formatGateDate(status.softUnlockAt)} 以后，如果还没通过，${copy.softRule}。`}
              </p>
            )}
          </section>
        </div>
      </div>
    </>
  )
}

/* ------------------------------------------------------------------ run */

/** The name of the part after section `si` that has questions (「怎么说更得体」), else 下一部分. */
function nextPartZh(sections, si) {
  const next = sections.slice(si + 1).find((s) => s.questions.length)
  return next ? `「${next.titleZh}」` : '下一部分'
}

function Run({ built, flat, idx, answers, onAnswer, onSkip, onDraft, onMeta, onSkipSection, testId, quiz, onNext, onQuit }) {
  const { q, si, qi, section } = flat[idx]
  const answer = answers[q.id]
  // A draft (writing not finished yet) is not an answer.
  const answered = Boolean(answer && (answer.skipped || answer.value != null))
  const nextRef = useRef(null)
  const last = idx === flat.length - 1
  const fraction = idx / flat.length
  const skippedCount = Object.values(answers).filter((a) => a.skipped).length

  return (
    <div className="container test-run">
      <div className="reading">
        <div className="test-run__top">
          <button type="button" className="btn btn--ghost btn--sm test-run__quit" onClick={onQuit}>
            <IconBack width={16} height={16} />
            {quiz ? '退出小测' : '退出测试'}
          </button>
          <span className="mono muted">
            {idx + 1} / {flat.length}
          </span>
        </div>
        <div
          className="progress test-run__progress"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(fraction * 100)}
          aria-label={quiz ? '小测进度' : '测试进度'}
        >
          <div className="progress__bar" style={{ width: `${Math.max(3, fraction * 100)}%` }} />
        </div>

        <ol
          className={built.sections.length > 4 ? 'test-run__sections test-run__sections--many' : 'test-run__sections'}
          aria-label={quiz ? '小测部分' : '测试部分'}
        >
          {built.sections.map((s, i) => (
            <li
              key={s.id}
              className={`test-run__section ${i === si ? 'is-current' : ''} ${i < si ? 'is-done' : ''}`}
              aria-current={i === si ? 'step' : undefined}
            >
              <span className="mono">{i + 1}</span>
              <span className="test-run__section-name">{s.titleZh}</span>
            </li>
          ))}
        </ol>

        <div className="test-run__head">
          <h2 className="test-run__title" tabIndex={-1} data-focus-title>
            第 {si + 1} 部分：{section.titleZh}
            {/* Focused on every question: say which question it is, not only the section. */}
            <span className="sr-only">
              ，第 {qi + 1} / {section.questions.length} 题
            </span>
          </h2>
          <span className="mono muted test-run__count" aria-hidden="true">
            第 {qi + 1} / {section.questions.length} 题
          </span>
        </div>

        {section.passage && <ReadingPassage passage={section.passage} />}
        {!section.passage && q.passageId && section.passages && (
          <ReadingPassage passage={section.passages.find((p) => p.id === q.passageId)} />
        )}

        {/* A dialogue's questions share one card, so its player keeps playing from question to question. */}
        <QuestionCard
          key={q.dialogueId ? `dialogue:${q.dialogueId}` : q.id}
          q={q}
          section={section}
          answers={answers}
          testId={testId}
          onMeta={onMeta}
          onSkipSection={() => onSkipSection(si)}
          // The S2 gate's listening is followed by reading (its text says so); a quiz names its next part.
          nextSectionZh={quiz ? nextPartZh(built.sections, si) : null}
          answer={answer}
          onDraft={(draft) => onDraft(q.id, draft)}
          onAnswer={(value, moveFocus) => {
            onAnswer(q.id, value)
            if (moveFocus) setTimeout(() => focusQuietly(nextRef.current), 0)
          }}
          onSkip={() => {
            onSkip(q.id)
            setTimeout(() => focusQuietly(nextRef.current), 0)
          }}
        />

        <p className={`test-run__answered ${answered ? 'is-on' : ''}`} role="status" aria-live="polite">
          {answered ? (answer.skipped ? '这题已跳过，不计分。' : '已作答') : ''}
        </p>

        <div className="test-run__nav">
          <button
            type="button"
            className="btn btn--primary btn--block"
            onClick={onNext}
            disabled={!answered}
            ref={nextRef}
          >
            {last ? '交卷，看结果' : '下一题'}
            <IconArrow width={18} height={18} />
          </button>
          {skippedCount > 0 && (
            <p className="muted test-run__skipped">已跳过 {skippedCount} 题（不计分）</p>
          )}
        </div>
      </div>
    </div>
  )
}

function QuestionCard({ q, section, answers, testId, onMeta, onSkipSection, nextSectionZh, answer, onAnswer, onSkip, onDraft }) {
  const canSpeak = useCanSpeak()
  const silent = q.sounds.some((s) => isSilent(s, canSpeak))
  const [playing, setPlaying] = useState(null)
  const [failedPlays, setFailedPlays] = useState(0)
  const tokenRef = useRef(0)

  /** Play a sound. A failed play the learner asked for (not cut off by another) offers a skip. */
  async function play(sound, rate, which, { count = true } = {}) {
    tokenRef.current += 1
    const token = tokenRef.current
    setPlaying(which)
    let used = 'none'
    try {
      used = await playAudio({ audio: sound.audio, fallbackText: sound.fallbackText, rate })
    } catch {
      used = 'none'
    }
    if (tokenRef.current !== token) return
    setPlaying(null)
    if (used === 'none' && count) setFailedPlays((n) => n + 1)
  }

  // Play the sound once when a listening question opens, after the screen reader has had time
  // to announce the newly focused heading (the big button replays it any time).
  useEffect(() => {
    if (q.type !== 'listen-pick' || silent) return undefined
    const t = setTimeout(() => play(q.listen, undefined, 'normal', { count: false }), 900)
    return () => {
      clearTimeout(t)
      tokenRef.current += 1
      stopAll()
    }
    // Only on open; `silent` can flip once voices load, which must not replay.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q.id])

  const picked = answer && !answer.skipped ? answer.value : null
  const answered = Boolean(answer && (answer.skipped || answer.value != null))
  const zhOptions = q.skill === 'chunk-meaning' || Boolean(q.optionsZh)

  if (answer?.skipped) {
    return (
      <div className="card test-q">
        <span className="chip test-q__type">{typeLabel(q)}</span>
        <p className="muted">这题已跳过，不计分。</p>
      </div>
    )
  }

  // S2 listening: the dialogue handles a silent device itself (skip the whole section).
  if (q.type === 'dialogue-choice' || q.type === 'dialogue-cloze') {
    return (
      <div className="card test-q">
        <span className="chip test-q__type">{typeLabel(q)}</span>
        <DialogueQuestion
          q={q}
          section={section}
          answer={answer}
          answers={answers}
          onAnswer={onAnswer}
          onMeta={onMeta}
          onSkipSection={onSkipSection}
          nextZh={nextSectionZh || '阅读'}
        />
      </div>
    )
  }

  if (silent && !answered) {
    return (
      <div className="card test-q">
        <span className="chip test-q__type">{typeLabel(q)}</span>
        <p className="test-q__prompt">{q.prompt}</p>
        <div className="notice notice--warn">
          <p>这台设备放不出这题的声音，只能靠猜。这题跳过，不计分。</p>
        </div>
        <div className="btn-row">
          <button type="button" className="btn" onClick={onSkip}>
            没有发音，跳过这题（不计分）
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="card test-q">
      <span className="chip test-q__type">{typeLabel(q)}</span>

      {q.type === 'listen-pick' && (
        <>
          <p className="test-q__prompt">{q.prompt}</p>
          <div className="test-q__play">
            <button
              type="button"
              className={`test-q__big ${playing === 'normal' ? 'is-playing' : ''}`}
              onClick={() => play(q.listen, undefined, 'normal')}
              aria-label="再听一遍"
            >
              <IconSpeaker />
            </button>
            <button
              type="button"
              className={`test-q__slow ${playing === 'slow' ? 'is-playing' : ''}`}
              onClick={() => play(q.listen, 0.6, 'slow')}
              aria-label="慢速再听"
            >
              <IconSnail />
              <span>慢速</span>
            </button>
          </div>
          <div className={`test-q__options ${zhOptions ? 'test-q__options--zh' : ''}`} role="group" aria-label="选项">
            {q.options.map((o) => (
              <button
                type="button"
                key={o.id}
                className={`test-q__option ${picked === o.id ? 'is-picked' : ''}`}
                onClick={() => onAnswer(o.id, false)}
                aria-pressed={picked === o.id}
                lang={zhOptions ? undefined : 'en'}
              >
                {o.label}
              </button>
            ))}
          </div>
        </>
      )}

      {q.type === 'read-abc' && (
        <>
          <p className="test-q__prompt">{q.prompt}</p>
          <p className="test-q__word" lang="en">
            {q.word.en}
          </p>
          <div className="test-q__abc" role="group" aria-label={`${q.word.en} 的三个读音`}>
            {q.options.map((o) => (
              <div key={o.id} className={`test-q__abc-item ${picked === o.id ? 'is-picked' : ''}`}>
                <button
                  type="button"
                  className={`test-q__abc-play ${playing === o.id ? 'is-playing' : ''}`}
                  onClick={() => play(o, undefined, o.id)}
                  aria-label={`播放读音 ${o.label}`}
                >
                  <IconSpeaker />
                  <span className="mono">{o.label}</span>
                </button>
                <button
                  type="button"
                  className="btn btn--sm test-q__abc-pick"
                  onClick={() => onAnswer(o.id, false)}
                  aria-pressed={picked === o.id}
                  aria-label={`选读音 ${o.label}`}
                >
                  {picked === o.id ? `已选 ${o.label}` : `选 ${o.label}`}
                </button>
              </div>
            ))}
          </div>
        </>
      )}

      {q.type === 'spell' && (
        // The test shows no right/wrong: testMode keeps the spelling editable until 下一题.
        <div className="test-spell">
          <SpellTiles
            word={q.word}
            distractors={q.distractors}
            showMeaning
            testMode
            onResult={(_correct, attempt, confirmed) => onAnswer(attempt, confirmed)}
          />
          {answer && (
            <p className="muted test-q__spelled">
              你拼的是 <strong lang="en">{answer.value}</strong>。
            </p>
          )}
        </div>
      )}

      {q.type === 'type-word' && <TypeWordQuestion q={q} answer={answer} onAnswer={onAnswer} />}
      {q.type === 'choose-phrase' && <ChoosePhraseQuestion q={q} answer={answer} onAnswer={onAnswer} />}
      {q.type === 'appropriate' && <AppropriateQuestion q={q} answer={answer} onAnswer={onAnswer} />}
      {q.type === 'choice' && <ChoiceQuestion q={q} answer={answer} onAnswer={onAnswer} />}
      {q.type === 'cloze' && <ClozeQuestion q={q} answer={answer} onAnswer={onAnswer} />}
      {q.type === 'reading' && <ReadingQuestion q={q} answer={answer} onAnswer={onAnswer} />}
      {q.type === 'writing' && <WritingQuestion q={q} answer={answer} onAnswer={onAnswer} onDraft={onDraft} />}
      {q.type === 'irregular' && <IrregularQuestion q={q} answer={answer} onAnswer={onAnswer} />}
      {q.type === 'essay' && <EssayQuestion q={q} answer={answer} onAnswer={onAnswer} onDraft={onDraft} />}
      {q.type === 'speaking' && (
        <SpeakingQuestion q={q} testId={testId} answer={answer} onAnswer={onAnswer} onDraft={onDraft} />
      )}
      {q.type === 'email' && (
        <EmailQuestion q={q} answer={answer} onAnswer={onAnswer} onDraft={onDraft} passSub={section.passSub} />
      )}
      {q.type === 'read-aloud' && <ReadAloudQuestion q={q} testId={testId} answer={answer} onAnswer={onAnswer} />}
      {q.type === 'situation' && <SituationQuestion q={q} testId={testId} answer={answer} onAnswer={onAnswer} />}

      {failedPlays > 0 && !answered && (
        <div className="btn-row test-q__skip">
          <button type="button" className="btn btn--ghost btn--sm" onClick={onSkip}>
            听不到声音？跳过这题（不计分）
          </button>
        </div>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ result */

function Result({ test, result, status, onAgain, built, answers = {} }) {
  const copy = gateCopy(test)
  const firstS1 = copy.nextLesson
  const passed = result.passed
  const questionsById = Object.fromEntries((built?.sections || []).flatMap((s) => s.questions.map((q) => [q.id, q])))
  const missedQuestions = (sectionId) =>
    result.details
      .filter((d) => d.sectionId === sectionId && d.status !== 'ok' && d.status !== 'skipped')
      .map((d) => questionsById[d.questionId])
      .filter(Boolean)
  const writingQ = result.writing ? questionsById[result.writing.questionId] : null
  const essay = writingQ?.type === 'essay'
  const email = writingQ?.type === 'email'
  const emailSection = email ? result.sections.find((s) => s.id === writingQ.sectionId) : null
  const writingSentences =
    result.writing && !essay && !email ? scoreWriting(result.writing.text, result.writing.max).sentences.slice(0, result.writing.max) : []
  // S3 gate: every 怎么说更得体 question with the notes on its three replies.
  const fitQuestions = (built?.sections || []).filter((s) => s.skill === 'appropriate').flatMap((s) => s.questions)
  const s3Speaking = result.speaking?.kind === 's3' ? result.speaking : null
  const speakingQ = result.speaking ? questionsById[result.speaking.questionId] : null
  const sectionsById = Object.fromEntries((built?.sections || []).map((s) => [s.id, s]))
  const weighted = result.maxPoints != null && result.maxPoints !== result.scored
  // S1 / S2: the grammar to review, the writing and the speaking (shown whether passed or not).
  const extras = (
    <>
      {result.weakTags?.length > 0 && <GrammarReview testId={test.id} weakTags={result.weakTags} />}
      {fitQuestions.length > 0 && <AppropriateReview questions={fitQuestions} result={result} answers={answers} />}
      {writingQ && !essay && !email && <WritingSummary writing={result.writing} sentences={writingSentences} />}
      {writingQ && essay && <EssaySummary writing={result.writing} q={writingQ} />}
      {writingQ && email && <EmailSummary writing={result.writing} q={writingQ} passSub={emailSection?.passSub ?? null} />}
      {speakingQ && <SpeakingSummary speaking={result.speaking} q={speakingQ} testId={test.id} />}
      {s3Speaking && <S3SpeakingSummary speaking={s3Speaking} testId={test.id} />}
    </>
  )
  const markOf = (s) => (s.passSub != null ? s.passSub : test.passTotal)
  const weakest = [...result.sections]
    .filter((s) => s.score != null)
    .sort((a, b) => a.score - markOf(a) - (b.score - markOf(b)))
    .slice(0, 3)
  const wrongBySection = (sectionId) => [
    ...new Set(result.details.filter((d) => d.sectionId === sectionId && d.status === 'wrong').map((d) => d.itemId)),
  ]
  const reasons = []
  if (result.tooManySkipped) reasons.push('跳过的题太多，这次的成绩不能判定通过。')
  if (result.total < test.passTotal) reasons.push(`总分 ${pct(result.total)}%，需要 ${pct(test.passTotal)}%。`)
  for (const s of result.sections) {
    if (s.passSub == null) continue
    if (s.score == null) reasons.push(`「${s.titleZh}」没有计分的题，需要重测。`)
    else if (s.score < s.passSub && s.skill === 'email') {
      reasons.push(`「${s.titleZh}」清单做到 ${s.points} 项，需要 ${Math.ceil(s.passSub * s.maxPoints - 1e-9)} 项。`)
    } else if (s.score < s.passSub) reasons.push(`「${s.titleZh}」${pct(s.score)}%，需要 ${pct(s.passSub)}%。`)
  }
  const [unlockNote, setUnlockNote] = useState('')
  const actionsRef = useRef(null)

  return (
    <div className="container test-result">
      <div className="reading">
        <div className="eyebrow">{test.titleZh}</div>
        <h1 className="test-result__title" tabIndex={-1} data-focus-title>
          {passed ? `你通过了 S${test.stage} 关卡` : '这次还没通过'}
        </h1>

        <div className="card test-result__score">
          <div className="test-result__total">
            <span className="test-result__pct mono">{pct(result.total)}%</span>
            <span className="muted">总分 · 通过线 {pct(test.passTotal)}%</span>
          </div>
          {weighted ? (
            <p className="test-result__count">
              得分 <span className="mono">{result.points}</span> / <span className="mono">{result.maxPoints}</span>
              {email ? '（邮件按清单计分，每项 1 分）' : essay ? '（写作按 5 项检查计分）' : '（写作按句计分）'}
            </p>
          ) : (
            <p className="test-result__count">
              答对 <span className="mono">{result.correct}</span> / <span className="mono">{result.scored}</span> 题
            </p>
          )}
          {result.skipped > 0 && (
            <p className="muted test-result__skipped">
              有 {result.skipped} 题因为这台设备放不出声音被跳过，不计分。
            </p>
          )}
        </div>

        <section className="section test-result__sections">
          <h2 className="section__title">各部分成绩</h2>
          <ul className="test-result__list">
            {result.sections.map((s) => {
              const mark = markOf(s)
              const ok = s.score != null && s.score >= mark
              if (s.unscored && s3Speaking) {
                const reads = s3Speaking.readAloud.filter((r) => r.mode && r.mode !== 'none').length
                const sits = s3Speaking.situations.filter((x) => x.mode && x.mode !== 'none').length
                return (
                  <li key={s.id} className="test-result__row">
                    <div className="test-result__row-head">
                      <span className="test-result__name">{s.titleZh}</span>
                      <span className="muted">不计分</span>
                    </div>
                    <div className="test-result__row-foot muted">
                      <span>
                        朗读 {reads} / {s3Speaking.readAloud.length} 句 · 情景 {sits} / {s3Speaking.situations.length} 个
                      </span>
                    </div>
                  </li>
                )
              }
              if (s.unscored) {
                const self = result.speaking?.self
                return (
                  <li key={s.id} className="test-result__row">
                    <div className="test-result__row-head">
                      <span className="test-result__name">{s.titleZh}</span>
                      <span className="muted">不计分</span>
                    </div>
                    <div className="test-result__row-foot muted">
                      <span>
                        {result.speaking?.mode === 'none'
                          ? '这次跳过了'
                          : self
                            ? `自评：${{ fail: '未达标', pass: '达标', good: '优秀' }[self]}`
                            : '没有自评'}
                      </span>
                    </div>
                  </li>
                )
              }
              return (
                <li key={s.id} className="test-result__row">
                  <div className="test-result__row-head">
                    <span className="test-result__name">{s.titleZh}</span>
                    <span className="mono">{s.score == null ? '全部跳过' : `${pct(s.score)}%`}</span>
                  </div>
                  <div className="test-meter" aria-hidden="true">
                    <div className={`test-meter__bar ${ok ? 'is-ok' : ''}`} style={{ width: `${pct(s.score)}%` }} />
                    <div className="test-meter__mark" style={{ left: `${pct(mark)}%` }} />
                  </div>
                  <div className="test-result__row-foot muted">
                    <span>
                      {s.passSub != null ? `通过线 ${pct(mark)}%` : `参考线 ${pct(mark)}%`}
                      {s.scored > 0 &&
                        (s.maxPoints != null && s.maxPoints !== s.scored
                          ? ` · 得分 ${s.points} / ${s.maxPoints}`
                          : ` · 答对 ${s.correct} / ${s.scored}`)}
                      {s.skipped > 0 && ` · 跳过 ${s.skipped}`}
                    </span>
                    {s.passSub != null && s.score != null && (
                      <span className={`chip ${ok ? 'chip--ok' : 'chip--accent'}`}>{ok ? '达标' : '未达标'}</span>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        </section>

        {passed ? (
          <>
            <section className="section">
              <div className="notice test-block">
                <p>{copy.passedNote}</p>
              </div>
              <div className="test-result__actions">
                {firstS1 && (
                  <Link to={`/lesson/${firstS1.id}`} className="btn btn--primary btn--block">
                    {copy.nextLessonStart || copy.nextLessonShort}：{firstS1.titleZh}
                    <IconArrow width={18} height={18} />
                  </Link>
                )}
                <Link to="/map" className={firstS1 ? 'btn btn--block' : 'btn btn--primary btn--block'}>
                  看学习地图
                </Link>
                {!firstS1 && (
                  <Link to="/" className="btn btn--ghost btn--block">
                    回到今日任务
                  </Link>
                )}
              </div>
            </section>
            {extras}
          </>
        ) : (
          <>
            {status.passed && (
              <div className="notice test-block">
                <p>{copy.alreadyPassed}</p>
              </div>
            )}
            <section className="section">
              <h2 className="section__title">差在哪里</h2>
              <ul className="test-result__reasons">
                {reasons.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </section>

            {weakest.length > 0 && (
              <section className="section">
                <h2 className="section__title">最需要加强的 {weakest.length} 个部分</h2>
                {weakest.map((s) => {
                  if (s.skill === 'email' || s.skill === 'appropriate') {
                    return (
                      <div key={s.id} className="card test-weak">
                        <div className="test-weak__head">
                          <h3 className="test-weak__title">{s.titleZh}</h3>
                          <span className="mono muted">{pct(s.score)}%</span>
                        </div>
                        <p className="muted">
                          {s.skill === 'email'
                            ? `清单做到 ${s.points} / ${s.maxPoints} 项。哪几项没做到，看下面的「你的邮件」。`
                            : `答对 ${s.correct} / ${s.scored} 题。三种说法各自为什么得体、生硬或不合适，看下面的「怎么说更得体」。`}
                        </p>
                      </div>
                    )
                  }
                  if (S1_SKILLS.has(s.skill) || s.skill === 'writing') {
                    return (
                      <div key={s.id} className="card test-weak">
                        <div className="test-weak__head">
                          <h3 className="test-weak__title">{s.titleZh}</h3>
                          <span className="mono muted">{pct(s.score)}%</span>
                        </div>
                        {s.skill === 'writing' ? (
                          <p className="muted">
                            {essay
                              ? `检查得分 ${s.points} / ${s.maxPoints}。哪一项没做到、怎么改，看下面的「你的写作」。`
                              : `格式得分 ${s.points} / ${s.maxPoints}。每句话怎么改，看下面的「你的写作」。`}
                          </p>
                        ) : (
                          <MissedQuestions
                            questions={missedQuestions(s.id)}
                            answers={answers}
                            dialogues={sectionsById[s.id]?.dialogues || null}
                          />
                        )}
                        {s.skill === 'irregular' && missedQuestions(s.id).length > 0 && <IrregularLink />}
                      </div>
                    )
                  }
                  const items = wrongBySection(s.id)
                  return (
                    <div key={s.id} className="card test-weak">
                      <div className="test-weak__head">
                        <h3 className="test-weak__title">{s.titleZh}</h3>
                        <span className="mono muted">{pct(s.score)}%</span>
                      </div>
                      {items.length ? (
                        <ul className="test-weak__list">
                          {items.slice(0, 6).map((id) => (
                            <WeakItem key={id} itemId={id} />
                          ))}
                        </ul>
                      ) : (
                        <p className="muted">这一部分全部答对了。</p>
                      )}
                      {items.length > 6 && <p className="muted test-weak__more">还有 {items.length - 6} 个，复习里都会出现。</p>}
                    </div>
                  )
                })}
              </section>
            )}

            {extras}

            <section className="section">
              <h2 className="section__title">接下来</h2>
              {result.weakItemIds.length > 0 && <p>{copy.weakReviewed(result.weakItemIds.length)}</p>}
              {status.canRetestAt && <p className="muted">{formatGateDate(status.canRetestAt)} 起可以重测。这几天每天做完复习就好。</p>}
              <div className="test-result__actions" ref={actionsRef}>
                <Link to="/review" className="btn btn--primary btn--block">
                  去复习
                  <IconArrow width={18} height={18} />
                </Link>
                {status.canRetestAt ? (
                  <button type="button" className="btn btn--block" disabled>
                    重测（{formatGateDate(status.canRetestAt)} 起）
                  </button>
                ) : (
                  !status.passed && (
                    <button type="button" className="btn btn--block" onClick={onAgain}>
                      重测
                    </button>
                  )
                )}
                {status.canSoftUnlock && (
                  <button
                    type="button"
                    className="btn btn--block"
                    onClick={() => {
                      if (!softUnlock(test.id)) return
                      setUnlockNote(copy.softNoteResult)
                      setTimeout(
                        () => focusQuietly(actionsRef.current?.querySelector('a[href*="lesson"]') || actionsRef.current?.querySelector('a')),
                        0,
                      )
                    }}
                  >
                    {copy.softButton}
                  </button>
                )}
                {(status.softUnlocked || status.passed) && firstS1 && (
                  <Link to={`/lesson/${firstS1.id}`} className="btn btn--block">
                    {copy.nextLessonShort}：{firstS1.titleZh}
                  </Link>
                )}
                <Link to="/" className="btn btn--ghost btn--block">
                  回到今日任务
                </Link>
              </div>
              <p className="sr-only" role="status" aria-live="polite">
                {unlockNote}
              </p>
              {unlockNote && <p className="test-note">{unlockNote}</p>}
            </section>
          </>
        )}
      </div>
    </div>
  )
}
