import { IconArrow } from '../Icons'

/** Full-width "next" button at the bottom of a lesson step. */
export default function NextButton({ label, onClick, buttonRef, primary = true }) {
  return (
    <div className="lesson-nav">
      <button
        type="button"
        className={`btn ${primary ? 'btn--primary' : ''} btn--block`}
        onClick={onClick}
        ref={buttonRef}
      >
        {label}
        <IconArrow width={18} height={18} />
      </button>
    </div>
  )
}
