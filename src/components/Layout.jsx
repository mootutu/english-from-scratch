import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useUpdateReady } from '../lib/appUpdate'
import { focusQuietly } from '../lib/motion'
import { useStore } from '../lib/storage'
import { courseTarget, currentStage } from '../lib/today'
import CapabilityNotice from './CapabilityNotice'
import ErrorBoundary from './ErrorBoundary'
import ThemeToggle from './ThemeToggle'
import { IconBlocks, IconCards, IconChat, IconEar, IconGear, IconHome } from './Icons'

const IconMap = (p) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.6}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    {...p}
  >
    <path d="M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20z" />
    <path d="M9 4v13.5M15 6.5V20" />
  </svg>
)

const IconBook = (p) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.6}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    {...p}
  >
    <path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v15H5.5A1.5 1.5 0 0 0 4 20.5z" />
    <path d="M20 5.5A1.5 1.5 0 0 0 18.5 4H13v15h5.5a1.5 1.5 0 0 1 1.5 1.5z" />
  </svg>
)

/** Paths that belong to the "课程" tab (its link target changes with progress): S0 phonics, S1–S3
 * lessons (/lesson/s1-… …), gates and unit quizzes, readers and S2 stories, S3 role-plays. */
const COURSE_PREFIXES = ['/phonics', '/lesson/', '/test/', '/reader', '/dialogue/']
const isCoursePath = (pathname) => COURSE_PREFIXES.some((p) => pathname === p || pathname.startsWith(p.endsWith('/') ? p : `${p}/`))

/**
 * Navigation. `tab`: shown in the mobile tab bar (keep ≤ 6). `wide`: header nav only from 1024px
 * (760–1023px shows the core set). `course`: link target and active state computed from progress.
 * stage: 0 (phonics), 1 (S1 open), 2 (S2 open) or 3 (S3 open), see lib/today.currentStage.
 */
function navItems(stage, coursePath) {
  const inS1 = stage >= 1
  const inS2 = stage >= 2
  return [
    { to: '/', label: '今日', icon: IconHome, end: true, tab: true },
    { to: coursePath, label: '课程', icon: IconBlocks, tab: true, course: true },
    { to: '/map', label: '地图', icon: IconMap, tab: true },
    // S2 swaps the S0 helpers (字母, 语块) in the wide header for the mistakes book and the diary.
    inS2 ? { to: '/mistakes', label: '错题本', wide: true } : { to: '/alphabet', label: '字母', wide: true },
    { to: '/pairs', label: '听辨', icon: IconEar, tab: true },
    // The 6th tab follows the stage: S0 survival chunks, then the grammar cards (S1 and S2).
    // The current stage's one is part of the core set at 760–1023px too (not `wide`).
    inS2 ? { to: '/write', label: '写作', wide: true } : { to: '/chunks', label: '语块', icon: IconChat, tab: !inS1, wide: inS1 },
    { to: '/grammar', label: '语法', icon: IconBook, tab: inS1, wide: !inS1 },
    { to: '/review', label: '复习', icon: IconCards, tab: true },
  ]
}

const SITE = 'English from Scratch'
const TITLES = {
  '/': '今日任务',
  '/alphabet': '字母表',
  '/phonics': '拼读',
  '/pairs': '听辨',
  '/chunks': '语块',
  '/review': '复习',
  '/settings': '设置',
  '/map': '学习地图',
  '/grammar': '语法速查',
  '/sight-words': '视觉词',
  '/sounds': '单音',
  '/me': '我的名片',
  '/reader': '读物',
  '/mistakes': '错题本',
  '/write': '写作',
  '/portfolio': '我的作品集',
  '/links': '站外资源',
  '/irregular': '不规则动词',
  '/progress': '我的进度',
}

const PREFIX_TITLES = [
  ['/phonics/', '拼读课'],
  ['/lesson/', '课程'],
  ['/grammar/', '语法卡'],
  // Unit quizzes share the test route: quiz_… ids are 单元小测, not a stage gate.
  ['/test/quiz_', '单元小测'],
  ['/test/', '关卡'],
  ['/reader/', '读物'],
  ['/write/', '写作'],
  ['/dialogue/', '角色扮演'],
]

function pageZh(pathname) {
  return TITLES[pathname] || PREFIX_TITLES.find(([p]) => pathname.startsWith(p))?.[1] || null
}

function pageTitle(pathname) {
  const zh = pageZh(pathname)
  return zh ? `${zh} · ${SITE}` : SITE
}

/** NavLink, but the course item is active on every course page, whatever its current target. */
function NavItem({ item, pathname, className, children }) {
  if (item.course) {
    const active = isCoursePath(pathname)
    return (
      <Link to={item.to} className={`${className} ${active ? 'active' : ''}`} aria-current={active ? 'page' : undefined}>
        {children}
      </Link>
    )
  }
  return (
    <NavLink to={item.to} end={item.end} className={className}>
      {children}
    </NavLink>
  )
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
  const [progress] = useStore((st) => st.progress)
  const nav = navItems(currentStage(progress), courseTarget(progress))
  const [scrolled, setScrolled] = useState(false)
  const mainRef = useRef(null)
  const firstRoute = useRef(true)
  const updateReady = useUpdateReady()

  // A new version is active: switch to it when the learner arrives somewhere with nothing in progress.
  useEffect(() => {
    if (updateReady && (pathname === '/' || pathname === '/map')) window.location.reload()
  }, [updateReady, pathname])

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
            {nav.map((n) => (
              <NavItem
                key={n.label}
                item={n}
                pathname={pathname}
                className={`nav__link ${n.wide ? 'nav__link--wide' : ''}`}
              >
                {n.label}
              </NavItem>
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

      <main className="app-main" id="main" ref={mainRef} tabIndex={-1} aria-label={pageZh(pathname) || undefined}>
        <div className="container">
          {updateReady && (
            <div className="notice update-notice" role="status">
              <p>有新版本了。学完手上这一步，再点「更新」；回到今日任务时也会自动更新。</p>
              <button type="button" className="btn btn--sm" onClick={() => window.location.reload()}>
                更新
              </button>
            </div>
          )}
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
            <Link to="/progress" className="text-link">我的进度</Link>
            {' · '}
            <Link to="/settings" className="text-link">设置与备份</Link>
            {' · '}
            <a className="text-link" href="https://github.com/mootutu/english-from-scratch">GitHub</a>
          </span>
        </div>
      </footer>

      <nav className="tabbar" aria-label="底部导航">
        {nav
          .filter((n) => n.tab)
          .map((n) => (
            <NavItem key={n.label} item={n} pathname={pathname} className="tabbar__link">
              <n.icon />
              <span>{n.label}</span>
            </NavItem>
          ))}
      </nav>
    </>
  )
}
