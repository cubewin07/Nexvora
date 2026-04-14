import { motion as Motion, useMotionValueEvent, useScroll } from 'framer-motion'
import { useState } from 'react'

const NAV_ITEMS = [
  { label: 'Features', target: 'features' },
  { label: 'Markets', target: 'dashboard' },
  { label: 'Roadmap', target: 'roadmap' },
]

const Navbar = ({ onNavigate }) => {
  const { scrollY } = useScroll()
  const [isScrolled, setIsScrolled] = useState(false)

  useMotionValueEvent(scrollY, 'change', (latest) => {
    setIsScrolled(latest > 18)
  })

  return (
    <Motion.header
      className="fixed inset-x-0 top-0 z-[100] border-b"
      animate={{
        backgroundColor: isScrolled ? 'rgba(8,8,16,0.82)' : 'rgba(8,8,16,0)',
        borderBottomColor: isScrolled
          ? 'rgba(255,255,255,0.08)'
          : 'rgba(255,255,255,0)',
      }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      style={{
        backdropFilter: isScrolled ? 'blur(20px)' : 'blur(0px)',
      }}
    >
      <div className="mx-auto flex w-full max-w-[1280px] items-center justify-between px-5 py-4 lg:px-10">
        <button
          type="button"
          onClick={() => onNavigate('hero')}
          className="flex items-center gap-2 text-left"
        >
          <span className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">
            Nexvora
          </span>
          <span className="h-2.5 w-2.5 rounded-full bg-[var(--accent-green)] shadow-[0_0_12px_var(--accent-green)]" />
        </button>

        <nav className="hidden items-center gap-8 md:flex">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.target}
              type="button"
              onClick={() => onNavigate(item.target)}
              className="text-sm font-medium tracking-wide text-[var(--text-secondary)] transition-colors duration-300 hover:text-[var(--text-primary)]"
            >
              {item.label}
            </button>
          ))}
        </nav>

        <button
          type="button"
          onClick={() => onNavigate('dashboard')}
          className="interactive-glow rounded-full border border-[var(--accent-green)] px-5 py-2 text-sm font-semibold text-[var(--accent-green)] transition-all duration-300"
        >
          Launch App
        </button>
      </div>
    </Motion.header>
  )
}

export default Navbar
