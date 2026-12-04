import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { focusQuietly } from '../lib/motion'
import CapabilityNotice from './CapabilityNotice'
import ErrorBoundary from './ErrorBoundary'
import ThemeToggle from './ThemeToggle'
import { IconAbc, IconBlocks, IconCards, IconChat, IconEar, IconGear, IconHome } from './Icons'

const NAV = [
  { to: '/', label: '今日', icon: IconHome, end: true },
  { to: '/alphabet', label: '字母', icon: IconAbc },
  { to: '/phonics', label: '拼读', icon: IconBlocks },
  { to: '/pairs', label: '听辨', icon: IconEar },
  { to: '/chunks', label: '语块', icon: IconChat },
  { to: '/review', label: '复习', icon: IconCards },
]

const SITE = 'English from Scratch'
const TITLES = {
  '/': '今日任务',
  '/alphabet': '字母表',
  '/phonics': '拼读',
  '/pairs': '听辨',
  '/chunks': '语块',
  '/review': '复习',
  '/settings': '设置',
}

function pageTitle(pathname) {
  const zh = TITLES[pathname] || (pathname.startsWith('/phonics/') ? '拼读课' : null)
  return zh ? `${zh} · ${SITE}` : SITE
}

/** Hidden SVG defs shared by all illustrations (hand-drawn wobble filter). */
function SvgDefs() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
      <defs>
        <filter id="hand-drawn" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="7" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="2.6" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>
    </svg>
  )
}

export default function Layout() {
  const { pathname } = useLocation()
  const [scrolled, setScrolled] = useState(false)
  const mainRef = useRef(null)
  const firstRoute = useRef(true)

  useEffect(() => {
    // Jump, don't animate from the old page's scroll position.
    window.scrollTo({ top: 0, behavior: 'instant' })
    document.title = pageTitle(pathname)
    if (firstRoute.current) {
      firstRoute.current = false
      return
    }
    // Tell keyboard and screen-reader users the page changed: move focus to the new content.
    focusQuietly(mainRef.current)
  }, [pathname])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // HashRouter owns the hash, so the skip link moves focus itself instead of navigating to "#main".
  function skipToMain(e) {
    e.preventDefault()
    focusQuietly(mainRef.current)
    mainRef.current?.scrollIntoView()
  }

  return (
    <>
      <SvgDefs />
      <a className="skip-link" href="#main" onClick={skipToMain}>
        跳到正文
      </a>
      <header className={`site-header ${scrolled ? 'is-scrolled' : ''}`}>
        <div className="container site-header__inner">
          <Link to="/" className="brand">
            <span className="brand__dot" aria-hidden="true" />
            English from Scratch
          </Link>
          <nav className="nav" aria-label="主导航">
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end} className="nav__link">
                {n.label}
              </NavLink>
            ))}
            <NavLink to="/settings" className="nav__link">
              设置
            </NavLink>
          </nav>
          <div className="site-header__tools">
            <NavLink to="/settings" className="header-settings" aria-label="设置" title="设置">
              <IconGear />
            </NavLink>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="app-main" id="main" ref={mainRef} tabIndex={-1} aria-label={TITLES[pathname] || undefined}>
        <div className="container">
          <CapabilityNotice />
        </div>
        <ErrorBoundary resetKey={pathname}>
          <Outlet />
        </ErrorBoundary>
      </main>

      <footer className="site-footer container">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, justifyContent: 'space-between' }}>
          <span>English from Scratch · 从零开始学英语</span>
          <span>
            <Link to="/settings" className="text-link">设置与备份</Link>
            {' · '}
            <a className="text-link" href="https://github.com/mootutu/english-from-scratch">GitHub</a>
          </span>
        </div>
      </footer>

      <nav className="tabbar" aria-label="底部导航">
        {NAV.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.end} className="tabbar__link">
            <n.icon />
            <span>{n.label}</span>
          </NavLink>
        ))}
      </nav>
    </>
  )
}
