import { motion as Motion } from 'framer-motion'
import { useEffect, useMemo, useState } from 'react'
import { usePortfolio } from '../../context/PortfolioContext'
import { formatCurrency, formatPrice, formatQuantity } from '../../utils/formatters'

const roundToDisplay = (value) => Number(value.toFixed(6))

const OrderPanel = ({ selectedAsset, currentPrice }) => {
  const { cash, holdings, placeOrder } = usePortfolio()
  const [side, setSide] = useState('buy')
  const [quantity, setQuantity] = useState(1)
  const [amount, setAmount] = useState((currentPrice * 1).toFixed(2))
  const [error, setError] = useState('')

  const ownedQuantity = holdings[selectedAsset.symbol]?.quantity ?? 0

  useEffect(() => {
    setAmount((quantity * currentPrice).toFixed(2))
  }, [quantity, currentPrice])

  const total = useMemo(() => quantity * currentPrice, [quantity, currentPrice])

  const updateQuantity = (nextQuantity) => {
    if (!Number.isFinite(nextQuantity)) {
      return
    }

    setQuantity(Math.max(0, roundToDisplay(nextQuantity)))
  }

  const handleSubmit = (event) => {
    event.preventDefault()

    const result = placeOrder({
      side,
      asset: selectedAsset,
      quantity,
      price: currentPrice,
    })

    if (!result.ok) {
      setError(result.error)
      return
    }

    setError('')
    setQuantity(1)
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="glass-card rounded-2xl p-5"
    >
      <div className="flex rounded-xl border border-[var(--border)] p-1">
        <button
          type="button"
          onClick={() => setSide('buy')}
          className={`flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
            side === 'buy'
              ? 'bg-[rgba(0,255,136,0.16)] text-[var(--accent-green)]'
              : 'text-[var(--text-secondary)]'
          }`}
        >
          BUY
        </button>
        <button
          type="button"
          onClick={() => setSide('sell')}
          className={`flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
            side === 'sell'
              ? 'bg-[rgba(255,68,102,0.16)] text-[var(--red)]'
              : 'text-[var(--text-secondary)]'
          }`}
        >
          SELL
        </button>
      </div>

      <div className="mt-5 space-y-4">
        <label className="block text-xs uppercase tracking-[0.14em] text-[var(--text-muted)]">
          Quantity
        </label>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => updateQuantity(quantity - 1)}
            className="h-10 w-10 rounded-lg border border-[var(--border)] text-lg text-[var(--text-primary)]"
          >
            -
          </button>

          <input
            type="number"
            min="0"
            step="0.0001"
            value={quantity}
            onChange={(event) => updateQuantity(Number(event.target.value))}
            className="number-font h-10 flex-1 rounded-lg border border-[var(--border)] bg-[rgba(255,255,255,0.02)] px-3 text-[var(--text-primary)] outline-none"
          />

          <button
            type="button"
            onClick={() => updateQuantity(quantity + 1)}
            className="h-10 w-10 rounded-lg border border-[var(--border)] text-lg text-[var(--text-primary)]"
          >
            +
          </button>
        </div>

        <label className="block text-xs uppercase tracking-[0.14em] text-[var(--text-muted)]">
          Dollar Amount
        </label>

        <input
          type="number"
          min="0"
          step="0.01"
          value={amount}
          onChange={(event) => {
            const nextAmount = event.target.value
            setAmount(nextAmount)

            const parsed = Number(nextAmount)
            if (Number.isFinite(parsed) && currentPrice > 0) {
              updateQuantity(parsed / currentPrice)
            }
          }}
          className="number-font h-10 w-full rounded-lg border border-[var(--border)] bg-[rgba(255,255,255,0.02)] px-3 text-[var(--text-primary)] outline-none"
        />
      </div>

      <div className="mt-5 space-y-2 text-sm">
        <div className="flex items-center justify-between text-[var(--text-secondary)]">
          <span>Price</span>
          <span className="number-font">{formatPrice(currentPrice)}</span>
        </div>
        <div className="flex items-center justify-between text-[var(--text-secondary)]">
          <span>Owned</span>
          <span className="number-font">{formatQuantity(ownedQuantity)}</span>
        </div>
        <div className="flex items-center justify-between text-[var(--text-secondary)]">
          <span>Cash Balance</span>
          <span className="number-font">{formatCurrency(cash)}</span>
        </div>
        <div className="mt-1 border-t border-[var(--border)] pt-2">
          <div className="flex items-center justify-between text-[var(--text-primary)]">
            <span className="font-medium">Total</span>
            <span className="number-font text-base font-semibold">
              {formatCurrency(total)}
            </span>
          </div>
        </div>
      </div>

      {error && <p className="mt-4 text-sm text-[var(--red)]">{error}</p>}

      <Motion.button
        type="submit"
        whileTap={{ scale: 0.96 }}
        className={`mt-5 h-11 w-full rounded-xl text-sm font-semibold transition-all ${
          side === 'buy'
            ? 'interactive-glow bg-[var(--accent-green)] text-[#06160d]'
            : 'bg-[var(--red)] text-white'
        }`}
      >
        {side === 'buy' ? 'Buy' : 'Sell'} {selectedAsset.symbol}
      </Motion.button>
    </form>
  )
}

export default OrderPanel
