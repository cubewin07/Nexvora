import { motion as Motion, useMotionValueEvent, useScroll } from 'framer-motion'
import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'

const MARKETING_NAV_ITEMS = [
  { label: 'Features', target: 'features' },
  { label: 'Markets', target: 'dashboard' },
  { label: 'Roadmap', target: 'roadmap' },
]

const APP_NAV_ITEMS = [
  { label: 'Home', href: '/' },
  { label: 'Memecoins', href: '/memecoins' },
]

const Navbar = ({ onNavigate, mode = 'marketing' }) => {
  const { scrollY } = useScroll()
  const location = useLocation()
  const [isScrolled, setIsScrolled] = useState(mode !== 'marketing')

  useMotionValueEvent(scrollY, 'change', (latest) => {
    if (mode !== 'marketing') {
      return
    }

    setIsScrolled(latest > 18)
  })

  const isSolid = mode !== 'marketing' || isScrolled

  return (
    <Motion.header
      className="fixed inset-x-0 top-0 z-[100] border-b"
      animate={{
        backgroundColor: isSolid ? 'rgba(8,8,16,0.88)' : 'rgba(8,8,16,0)',
        borderBottomColor: isSolid
          ? 'rgba(255,255,255,0.08)'
          : 'rgba(255,255,255,0)',
      }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      style={{
        backdropFilter: isSolid ? 'blur(20px)' : 'blur(0px)',
      }}
    >
      {mode === 'marketing' ? (
        <div className="mx-auto flex w-full max-w-[1280px] items-center justify-between px-5 py-4 lg:px-10">
          <button
            type="button"
            onClick={() => onNavigate?.('hero')}
            className="flex items-center gap-2 text-left"
          >
            <span className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">
              Nexvora
            </span>
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--accent-green)] shadow-[0_0_12px_var(--accent-green)]" />
          </button>

          <nav className="hidden items-center gap-8 md:flex">
            {MARKETING_NAV_ITEMS.map((item) => (
              <button
                key={item.target}
                type="button"
                onClick={() => onNavigate?.(item.target)}
                className="text-sm font-medium tracking-wide text-[var(--text-secondary)] transition-colors duration-300 hover:text-[var(--text-primary)]"
              >
                {item.label}
              </button>
            ))}

            <Link
              to="/memecoins"
              className="text-sm font-medium tracking-wide text-[var(--accent-cyan)] transition-colors duration-300 hover:text-[var(--text-primary)]"
            >
              Memecoins
            </Link>
          </nav>

          <button
            type="button"
            onClick={() => onNavigate?.('dashboard')}
            className="interactive-glow rounded-full border border-[var(--accent-green)] px-5 py-2 text-sm font-semibold text-[var(--accent-green)] transition-all duration-300"
          >
            Launch App
          </button>
        </div>
      ) : (
        <div className="mx-auto flex w-full max-w-[1600px] items-center justify-between px-4 py-4 sm:px-5 lg:px-8">
          <Link to="/" className="flex items-center gap-2 text-left">
            <span className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">
              Nexvora
            </span>
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--accent-green)] shadow-[0_0_12px_var(--accent-green)]" />
          </Link>

          <nav className="hidden items-center gap-7 md:flex">
            {APP_NAV_ITEMS.map((item) => {
              const isActive = location.pathname === item.href

              return (
                <Link
                  key={item.href}
                  to={item.href}
                  className={`text-sm font-medium tracking-wide transition-colors duration-300 ${
                    isActive
                      ? 'text-[var(--text-primary)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {item.label}
                </Link>
              )
            })}
          </nav>

          <Link
            to="/"
            className="interactive-glow rounded-full border border-[var(--accent-cyan)] px-5 py-2 text-sm font-semibold text-[var(--accent-cyan)] transition-all duration-300"
          >
            Back to Overview
          </Link>
        </div>
      )}
    </Motion.header>
  )
}

export default Navbar
