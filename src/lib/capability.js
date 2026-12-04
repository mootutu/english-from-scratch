import { hasEnglishVoice, hasSpeech } from './speech'

export function isWeChat() {
  return /MicroMessenger/i.test(navigator.userAgent)
}

/** @returns {Promise<{speech: boolean, englishVoice: boolean, wechat: boolean}>} */
export async function detectCapabilities() {
  const speech = hasSpeech()
  const englishVoice = speech ? await hasEnglishVoice() : false
  return { speech, englishVoice, wechat: isWeChat() }
}
