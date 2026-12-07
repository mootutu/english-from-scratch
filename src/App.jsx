import { useEffect } from 'react'
import { Link, Navigate, Route, Routes } from 'react-router-dom'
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
import Lesson from './pages/Lesson'
import Grammar from './pages/Grammar'
import MapPage from './pages/Map'
import Test from './pages/Test'
import SightWords from './pages/SightWords'
import Me from './pages/Me'
import Readers from './pages/Readers'
import Mistakes from './pages/Mistakes'
import Write from './pages/Write'
import Portfolio from './pages/Portfolio'
import Links from './pages/Links'
import Irregular from './pages/Irregular'
import Dialogue from './pages/Dialogue'
import Progress from './pages/Progress'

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
        <Route path="ipa" element={<Navigate to="/sounds" replace />} />
        <Route path="lesson/:id" element={<Lesson />} />
        <Route path="grammar" element={<Grammar />} />
        <Route path="grammar/:id" element={<Grammar />} />
        <Route path="map" element={<MapPage />} />
        <Route path="test/:id" element={<Test />} />
        <Route path="sight-words" element={<SightWords />} />
        <Route path="me" element={<Me />} />
        <Route path="reader" element={<Readers />} />
        <Route path="reader/:id" element={<Readers />} />
        <Route path="mistakes" element={<Mistakes />} />
        <Route path="write" element={<Write />} />
        <Route path="write/:taskId" element={<Write />} />
        <Route path="portfolio" element={<Portfolio />} />
        <Route path="links" element={<Links />} />
        <Route path="irregular" element={<Irregular />} />
        <Route path="dialogue/:id" element={<Dialogue />} />
        <Route path="progress" element={<Progress />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
