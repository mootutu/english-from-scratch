import { useStore } from '../lib/storage'

/** Shows US IPA by default, UK (ipaAlt) when the learner picked a British voice. */
export default function IpaText({ ipa, ipaAlt, className = '' }) {
  const [accent] = useStore((s) => s.settings.accent)
  const value = accent === 'uk' && ipaAlt ? ipaAlt : ipa
  if (!value) return null
  return <span className={`ipa ${className}`}>{value}</span>
}
