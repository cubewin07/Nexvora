import { motion as Motion } from 'framer-motion'
import {
  RiBarChartBoxLine,
  RiCoinsLine,
  RiFlashlightLine,
  RiStockLine,
} from 'react-icons/ri'

const FEATURE_CARDS = [
  {
    title: 'Stocks',
    description: 'Trade AAPL, TSLA, NVDA, and AMZN with real-time synthetic flow.',
    list: 'AAPL, TSLA, NVDA, AMZN',
    Icon: RiStockLine,
  },
  {
    title: 'Crypto',
    description: 'Stream live crypto markets directly from Binance public feeds.',
    list: 'BTC, ETH, SOL, BNB',
    Icon: RiCoinsLine,
  },
  {
    title: 'Memecoins',
    description: 'Ride volatile meme momentum with instant simulated execution.',
    list: 'DOGE, SHIB, PEPE, WIF',
    Icon: RiFlashlightLine,
  },
  {
    title: 'Futures',
    description: 'Monitor macro contracts in one unified command center.',
    list: 'Gold, Oil, S&P 500, Nasdaq',
    Icon: RiBarChartBoxLine,
  },
]

const Sparkline = () => (
  <svg viewBox="0 0 100 40" fill="none" className="mt-5 h-10 w-full">
    <path
      d="M1 31 C 8 24, 14 22, 22 26 C 29 29, 37 17, 44 18 C 50 20, 56 30, 63 26 C 72 21, 78 14, 88 16 C 94 17, 97 13, 99 10"
      stroke="#00d4ff"
      strokeOpacity="0.92"
      strokeWidth="1.9"
      strokeLinecap="round"
    />
  </svg>
)

const FeaturesSection = () => {
  return (
    <Motion.section
      id="features"
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
      viewport={{ once: true }}
      className="section-padding"
    >
      <div className="mx-auto max-w-[1200px]">
        <h2 className="max-w-xl text-4xl font-bold tracking-tight text-[var(--text-primary)] md:text-5xl">
          Everything you need to trade smarter
        </h2>

        <Motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          variants={{
            visible: {
              transition: {
                staggerChildren: 0.12,
                delayChildren: 0.08,
              },
            },
          }}
          className="mt-12 grid gap-5 md:grid-cols-2"
        >
          {FEATURE_CARDS.map((feature) => (
            <Motion.article
              key={feature.title}
              variants={{
                hidden: { opacity: 0, y: 34 },
                visible: {
                  opacity: 1,
                  y: 0,
                  transition: { duration: 0.56, ease: [0.16, 1, 0.3, 1] },
                },
              }}
              whileHover={{ y: -4 }}
              className="glass-card interactive-glow rounded-2xl px-6 py-6"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-2xl font-semibold text-[var(--text-primary)]">
                    {feature.title}
                  </p>
                  <p className="mt-2 text-sm font-light leading-relaxed text-[var(--text-secondary)]">
                    {feature.description}
                  </p>
                </div>
                <span className="rounded-xl border border-[var(--border)] bg-[rgba(255,255,255,0.03)] p-2 text-xl text-[var(--accent-cyan)]">
                  <feature.Icon />
                </span>
              </div>

              <p className="mt-4 text-xs uppercase tracking-[0.16em] text-[var(--text-muted)]">
                {feature.list}
              </p>

              <Sparkline />
            </Motion.article>
          ))}
        </Motion.div>
      </div>
    </Motion.section>
  )
}

export default FeaturesSection
