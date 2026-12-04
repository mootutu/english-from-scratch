import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import CapabilityNotice from './CapabilityNotice'
import ThemeToggle from './ThemeToggle'
import { IconAbc, IconBlocks, IconCards, IconChat, IconEar, IconHome } from './Icons'

const NAV = [
  { to: '/', label: '今日', icon: IconHome, end: true },
  { to: '/alphabet', label: '字母', icon: IconAbc },
  { to: '/phonics', label: '拼读', icon: IconBlocks },
  { to: '/pairs', label: '听辨', icon: IconEar },
  { to: '/chunks', label: '语块', icon: IconChat },
  { to: '/review', label: '复习', icon: IconCards },
]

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

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <>
      <SvgDefs />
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
          <ThemeToggle />
        </div>
      </header>

      <main className="app-main">
        <div className="container">
          <CapabilityNotice />
        </div>
        <Outlet />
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
