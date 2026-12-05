import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import { registerSW } from 'virtual:pwa-register'
import './styles/tokens.css'
import './styles/base.css'
import './styles/components.css'
import App from './App.jsx'
import ErrorBoundary from './components/ErrorBoundary'
import { markUpdateReady } from './lib/appUpdate'
import { warmAudioCache } from './lib/audioCache'
import { listenForInstallPrompt } from './lib/capability'

// Offline cache (vite-plugin-pwa). New versions activate on their own (registerType: autoUpdate),
// but the page is not reloaded under the learner: Layout offers the update (lib/appUpdate).
registerSW({ immediate: true, onNeedReload: markUpdateReady })
// Fill the offline audio cache in the background once the page has settled.
window.addEventListener('load', () => setTimeout(warmAudioCache, 5000), { once: true })
// Chrome fires beforeinstallprompt once, early: keep it for the 添加到主屏幕 card (InstallPrompt).
listenForInstallPrompt()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary>
      <HashRouter>
        <App />
      </HashRouter>
    </ErrorBoundary>
  </StrictMode>,
)
