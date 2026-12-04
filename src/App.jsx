import { useState } from 'react'
import { words } from './data/words'
import './App.css'

function speak(text) {
  if (!('speechSynthesis' in window)) return
  const u = new SpeechSynthesisUtterance(text)
  u.lang = 'en-US'
  window.speechSynthesis.cancel()
  window.speechSynthesis.speak(u)
}

export default function App() {
  const [index, setIndex] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const word = words[index]

  const go = (step) => {
    setFlipped(false)
    setIndex((i) => (i + step + words.length) % words.length)
  }

  return (
    <main className="app">
      <header>
        <h1>English from Scratch</h1>
        <p className="subtitle">从零开始学英语 · 单词卡</p>
      </header>

      <button
        className={`card ${flipped ? 'flipped' : ''}`}
        onClick={() => setFlipped((f) => !f)}
        aria-label="点击翻转卡片"
      >
        {flipped ? (
          <div className="back">
            <p className="zh">{word.zh}</p>
            <p className="example">{word.example}</p>
          </div>
        ) : (
          <p className="en">{word.en}</p>
        )}
      </button>

      <p className="hint">点击卡片查看释义</p>

      <div className="controls">
        <button onClick={() => go(-1)}>← 上一个</button>
        <button onClick={() => speak(word.en)}>🔊 发音</button>
        <button onClick={() => go(1)}>下一个 →</button>
      </div>

      <p className="progress">
        {index + 1} / {words.length}
      </p>
    </main>
  )
}
