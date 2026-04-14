import { motion as Motion } from 'framer-motion'

const WORDS = ['Trade', 'Everything.', 'All', 'in', 'One', 'Place.']

const STATS = [
  '$2.4T Volume',
  '150+ Assets',
  '0.01ms Execution',
  'Zero Fees',
]

const Hero = ({ onStartTrading, onWatchDemo }) => {
  return (
    <section
      id="hero"
      className="relative flex min-h-screen items-center overflow-hidden px-5 pb-16 pt-28 lg:px-10"
    >
      <div className="hero-mesh pointer-events-none absolute inset-0" />

      <div className="relative mx-auto w-full max-w-[1200px]">
        <Motion.h1
          className="max-w-4xl text-5xl font-extrabold leading-[1.02] tracking-[-0.03em] text-[var(--text-primary)] md:text-7xl lg:text-[78px]"
          initial="hidden"
          animate="visible"
          variants={{
            visible: {
              transition: { staggerChildren: 0.08, delayChildren: 0.15 },
            },
          }}
        >
          {WORDS.map((word) => (
            <Motion.span
              key={word}
              variants={{
                hidden: { opacity: 0, y: 32 },
                visible: {
                  opacity: 1,
                  y: 0,
                  transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] },
                },
              }}
              className="mr-4 inline-block"
            >
              {word}
            </Motion.span>
          ))}
        </Motion.h1>

        <Motion.p
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.52, ease: [0.16, 1, 0.3, 1] }}
          className="mt-7 max-w-2xl text-base font-light leading-relaxed text-[var(--text-secondary)] md:text-lg"
        >
          Stocks, Crypto, Memecoins, and Futures - unified in one seamless
          platform.
        </Motion.p>

        <Motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.62, ease: [0.16, 1, 0.3, 1] }}
          className="mt-10 flex flex-wrap items-center gap-4"
        >
          <Motion.button
            type="button"
            whileHover={{ y: -2, boxShadow: '0 0 20px rgba(0,255,136,0.22)' }}
            whileTap={{ scale: 0.97 }}
            onClick={onStartTrading}
            className="interactive-glow rounded-full bg-[var(--accent-green)] px-7 py-3 text-sm font-semibold text-[#02130b]"
          >
            Start Trading
          </Motion.button>

          <Motion.button
            type="button"
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.98 }}
            onClick={onWatchDemo}
            className="rounded-full border border-[var(--border)] bg-transparent px-7 py-3 text-sm font-semibold text-[var(--text-primary)]"
          >
            Watch Demo
          </Motion.button>
        </Motion.div>

        <Motion.div
          initial="hidden"
          animate="visible"
          variants={{
            hidden: {},
            visible: {
              transition: {
                delayChildren: 0.75,
                staggerChildren: 0.1,
              },
            },
          }}
          className="mt-14 grid max-w-4xl gap-3 sm:grid-cols-2 lg:grid-cols-4"
        >
          {STATS.map((stat) => (
            <Motion.div
              key={stat}
              variants={{
                hidden: { opacity: 0, y: 20 },
                visible: {
                  opacity: 1,
                  y: 0,
                  transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] },
                },
              }}
              className="glass-card rounded-xl px-4 py-3"
            >
              <p className="number-font text-sm text-[var(--text-primary)]">{stat}</p>
            </Motion.div>
          ))}
        </Motion.div>
      </div>
    </section>
  )
}

export default Hero
