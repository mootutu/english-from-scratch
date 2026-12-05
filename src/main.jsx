import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import { registerSW } from 'virtual:pwa-register'
import './styles/tokens.css'
import './styles/base.css'
import './styles/components.css'
import App from './App.jsx'
import ErrorBoundary from './components/ErrorBoundary'
import { listenForInstallPrompt } from './lib/capability'

// Offline cache (vite-plugin-pwa). New versions activate on their own (registerType: autoUpdate).
registerSW({ immediate: true })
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
