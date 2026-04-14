import { motion as Motion } from 'framer-motion'
import { formatPercent, formatPrice } from '../utils/formatters'

const MarketTicker = ({ items }) => {
  return (
    <Motion.section
      id="markets"
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      viewport={{ once: true }}
      className="border-y border-[var(--border)] bg-[rgba(15,15,26,0.75)]"
    >
      <div className="overflow-hidden py-3">
        <div className="ticker-marquee">
          {[0, 1].map((copyIndex) => (
            <div key={copyIndex} className="ticker-loop">
              {items.map((item) => (
                <div
                  key={`${copyIndex}-${item.symbol}`}
                  className="flex items-center gap-3 border-r border-[var(--border)] px-6"
                >
                  <span className="text-sm font-semibold tracking-[0.08em] text-[var(--text-secondary)]">
                    {item.symbol}
                  </span>
                  <span className="number-font text-sm text-[var(--text-primary)]">
                    {formatPrice(item.price)}
                  </span>
                  <span
                    className={`number-font text-xs ${
                      item.changePct >= 0
                        ? 'text-[var(--accent-green)]'
                        : 'text-[var(--red)]'
                    }`}
                  >
                    {formatPercent(item.changePct)}
                  </span>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </Motion.section>
  )
}

export default MarketTicker
