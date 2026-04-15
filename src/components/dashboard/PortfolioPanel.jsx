import { useMemo } from 'react'
import { usePortfolio } from '../../context/PortfolioContext'
import usePriceAnimation from '../../hooks/usePriceAnimation'
import {
  formatCurrency,
  formatPercent,
  formatPrice,
  formatQuantity,
  formatSignedCurrency,
} from '../../utils/formatters'
import AnimatedNumber from '../AnimatedNumber'

const calculateFuturesPnl = (position) => {
  if (position.side === 'long') {
    return (
      ((position.currentPrice - position.entryPrice) / position.entryPrice) *
      position.positionSize
    )
  }

  return (
    ((position.entryPrice - position.currentPrice) / position.entryPrice) *
    position.positionSize
  )
}

const HoldingRow = ({ row }) => {
  const pnlDirection = usePriceAnimation(row.pnlValue)

  const pnlClass =
    pnlDirection === 'up'
      ? 'text-[var(--accent-green)]'
      : pnlDirection === 'down'
        ? 'text-[var(--red)]'
        : row.pnlValue >= 0
          ? 'text-[var(--accent-green)]'
          : 'text-[var(--red)]'

  return (
    <div className="rounded-xl border border-[var(--border)] bg-[rgba(255,255,255,0.01)] px-3 py-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-sm font-semibold text-[var(--text-primary)]">{row.label}</p>
          <p className="number-font mt-1 text-xs text-[var(--text-secondary)]">
            Qty {row.quantityLabel}
          </p>
        </div>

        <div className="text-right">
          <p className="number-font inline-block min-w-[92px] text-right text-sm text-[var(--text-primary)]">
            {formatCurrency(row.currentValue)}
          </p>
          <p className="number-font text-xs text-[var(--text-secondary)]">
            {formatPrice(row.price)}
          </p>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between gap-2">
        <p className={`number-font text-xs transition-colors duration-500 ${pnlClass}`}>
          {formatSignedCurrency(row.pnlValue)} ({formatPercent(row.pnlPct)})
        </p>
        {row.meta && (
          <span className="rounded-full border border-[var(--border)] px-2 py-0.5 text-[10px] uppercase tracking-[0.08em] text-[var(--text-secondary)]">
            {row.meta}
          </span>
        )}
      </div>
    </div>
  )
}

const PortfolioPanel = ({ prices }) => {
  const { cash, holdings, futuresPositions } = usePortfolio()

  const spotRows = useMemo(
    () =>
      Object.values(holdings).map((holding) => {
        const livePrice = prices[holding.assetId]?.price ?? holding.avgCost
        const currentValue = livePrice * holding.quantity
        const pnlValue = (livePrice - holding.avgCost) * holding.quantity
        const pnlPct = ((livePrice - holding.avgCost) / holding.avgCost) * 100

        return {
          id: holding.assetId,
          label: holding.symbol,
          quantityLabel: formatQuantity(holding.quantity),
          price: livePrice,
          currentValue,
          pnlValue,
          pnlPct,
          meta: holding.tab,
        }
      }),
    [holdings, prices],
  )

  const futuresRows = useMemo(
    () =>
      futuresPositions.map((position) => {
        const pnlValue = calculateFuturesPnl(position)
        const equityValue = Math.max(0, position.margin + pnlValue)
        const contracts = position.positionSize / position.entryPrice

        return {
          id: position.id,
          label: `${position.symbol} ${position.side === 'long' ? 'LONG' : 'SHORT'}`,
          quantityLabel: formatQuantity(contracts),
          price: position.currentPrice,
          currentValue: equityValue,
          pnlValue,
          pnlPct: (pnlValue / position.margin) * 100,
          meta: `${position.leverage}x`,
          margin: position.margin,
        }
      }),
    [futuresPositions],
  )

  const investedSpot = spotRows.reduce((sum, row) => sum + row.currentValue, 0)
  const investedFutures = futuresRows.reduce((sum, row) => sum + row.margin, 0)
  const futuresEquity = futuresRows.reduce((sum, row) => sum + row.currentValue, 0)

  const invested = investedSpot + investedFutures
  const totalValue = cash + investedSpot + futuresEquity

  const rows = [...spotRows, ...futuresRows]

  return (
    <div className="glass-card rounded-2xl p-4">
      <p className="text-xs uppercase tracking-[0.14em] text-[var(--text-muted)]">
        Total Portfolio Value
      </p>

      <AnimatedNumber
        value={totalValue}
        formatter={formatCurrency}
        className="number-font mt-2 inline-block text-3xl font-semibold text-[var(--text-primary)]"
      />

      <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
        <div className="rounded-xl border border-[var(--border)] bg-[rgba(255,255,255,0.02)] px-3 py-3">
          <p className="uppercase tracking-[0.1em] text-[var(--text-muted)]">Cash Available</p>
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
        {rows.length === 0 && (
          <p className="rounded-xl border border-[var(--border)] px-3 py-4 text-center text-sm text-[var(--text-secondary)]">
            No holdings yet. Place a trade to begin building your portfolio.
          </p>
        )}

        {rows.map((row) => (
          <HoldingRow key={row.id} row={row} />
        ))}
      </div>
    </div>
  )
}

export default PortfolioPanel
