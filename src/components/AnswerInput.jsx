import { forwardRef } from 'react'

/** Text input for typed answers: no autocorrect/capitalise/spellcheck (mobile & IME friendly). */
const AnswerInput = forwardRef(function AnswerInput({ className = '', ...props }, ref) {
  return (
    <input
      ref={ref}
      type="text"
      inputMode="text"
      autoComplete="off"
      autoCorrect="off"
      autoCapitalize="off"
      spellCheck={false}
      enterKeyHint="done"
      lang="en"
      className={`answer-input ${className}`}
      {...props}
    />
  )
})

export default AnswerInput
