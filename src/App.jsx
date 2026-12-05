import { useEffect } from 'react'
import { Link, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import PageHero from './components/PageHero'
import { requestPersistence } from './lib/storage'
import { loadVoices } from './lib/speech'
import Alphabet from './pages/Alphabet'
import Chunks from './pages/Chunks'
import Pairs from './pages/Pairs'
import PhonicsLesson from './pages/PhonicsLesson'
import PhonicsList from './pages/PhonicsList'
import Review from './pages/Review'
import Settings from './pages/Settings'
import Sounds from './pages/Sounds'
import Today from './pages/Today'

function NotFound() {
  return (
    <PageHero eyebrow="404" title="找不到这个页面" lead="链接可能写错了。">
      <Link to="/" className="btn btn--primary" style={{ marginTop: 20 }}>
        回到今日任务
      </Link>
    </PageHero>
  )
}

export default function App() {
  useEffect(() => {
    loadVoices()
    requestPersistence()
  }, [])

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Today />} />
        <Route path="alphabet" element={<Alphabet />} />
        <Route path="phonics" element={<PhonicsList />} />
        <Route path="phonics/:id" element={<PhonicsLesson />} />
        <Route path="pairs" element={<Pairs />} />
        <Route path="chunks" element={<Chunks />} />
        <Route path="review" element={<Review />} />
        <Route path="settings" element={<Settings />} />
        <Route path="sounds" element={<Sounds />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
