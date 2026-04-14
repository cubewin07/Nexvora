import { useMemo } from 'react'
import { usePortfolio } from '../../context/PortfolioContext'
import usePriceAnimation from '../../hooks/usePriceAnimation'
import {
  formatCurrency,
  formatPercent,
  formatPrice,
  formatQuantity,
} from '../../utils/formatters'
import AnimatedNumber from '../AnimatedNumber'

const HoldingRow = ({ holding, livePrice }) => {
  const positionValue = livePrice * holding.quantity
  const pnlValue = (livePrice - holding.avgCost) * holding.quantity
  const pnlPct = ((livePrice - holding.avgCost) / holding.avgCost) * 100
  const flashDirection = usePriceAnimation(pnlValue)

  const pnlClass =
    flashDirection === 'up'
      ? 'text-[var(--accent-green)]'
      : flashDirection === 'down'
        ? 'text-[var(--red)]'
        : pnlValue >= 0
          ? 'text-[var(--accent-green)]'
          : 'text-[var(--red)]'

  return (
    <div className="rounded-xl border border-[var(--border)] bg-[rgba(255,255,255,0.01)] px-3 py-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-sm font-semibold text-[var(--text-primary)]">
            {holding.symbol}
          </p>
          <p className="number-font mt-1 text-xs text-[var(--text-secondary)]">
            Qty {formatQuantity(holding.quantity)}
          </p>
        </div>

        <div className="text-right">
          <p className="number-font text-sm text-[var(--text-primary)]">
            {formatPrice(livePrice)}
          </p>
          <p className="number-font text-xs text-[var(--text-secondary)]">
            Avg {formatPrice(holding.avgCost)}
          </p>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between">
        <AnimatedNumber
          value={positionValue}
          formatter={formatCurrency}
          className="number-font text-sm text-[var(--text-primary)]"
        />
        <p className={`number-font text-xs transition-colors duration-500 ${pnlClass}`}>
          {formatCurrency(pnlValue)} ({formatPercent(pnlPct)})
        </p>
      </div>
    </div>
  )
}

const PortfolioPanel = ({ prices }) => {
  const { cash, holdings } = usePortfolio()

  const positions = useMemo(
    () =>
      Object.values(holdings).map((holding) => {
        const livePrice = prices[holding.symbol]?.price ?? holding.avgCost

        return {
          ...holding,
          livePrice,
          value: livePrice * holding.quantity,
        }
      }),
    [holdings, prices],
  )

  const invested = positions.reduce((sum, position) => sum + position.value, 0)
  const totalValue = cash + invested

  return (
    <div className="glass-card rounded-2xl p-4">
      <p className="text-xs uppercase tracking-[0.14em] text-[var(--text-muted)]">
        Portfolio
      </p>

      <AnimatedNumber
        value={totalValue}
        formatter={formatCurrency}
        className="number-font mt-2 inline-block text-3xl font-semibold text-[var(--text-primary)]"
      />

      <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
        <div className="rounded-xl border border-[var(--border)] bg-[rgba(255,255,255,0.02)] px-3 py-3">
          <p className="uppercase tracking-[0.1em] text-[var(--text-muted)]">Cash</p>
          <AnimatedNumber
            value={cash}
            formatter={formatCurrency}
            className="number-font mt-1 inline-block text-sm text-[var(--text-primary)]"
          />
        </div>
        <div className="rounded-xl border border-[var(--border)] bg-[rgba(255,255,255,0.02)] px-3 py-3">
          <p className="uppercase tracking-[0.1em] text-[var(--text-muted)]">Invested</p>
          <AnimatedNumber
            value={invested}
            formatter={formatCurrency}
            className="number-font mt-1 inline-block text-sm text-[var(--text-primary)]"
          />
        </div>
      </div>

      <div className="mt-4 space-y-2">
        {positions.length === 0 && (
          <p className="rounded-xl border border-[var(--border)] px-3 py-4 text-center text-sm text-[var(--text-secondary)]">
            No holdings yet. Place a trade to begin building your portfolio.
          </p>
        )}

        {positions.map((holding) => (
          <HoldingRow
            key={holding.symbol}
            holding={holding}
            livePrice={holding.livePrice}
          />
        ))}
      </div>
    </div>
  )
}

export default PortfolioPanel
