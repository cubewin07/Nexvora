import { AnimatePresence, motion as Motion } from 'framer-motion'
import { useEffect, useMemo, useState } from 'react'
import { usePortfolio } from '../../context/PortfolioContext'
import {
  formatCurrency,
  formatPercent,
  formatPrice,
  formatQuantity,
  formatSignedCurrency,
} from '../../utils/formatters'

const LEVERAGE_OPTIONS = [2, 5, 10, 20, 50]
const QUICK_BUY_AMOUNTS = [10, 50, 100, 500]

const clamp = (value, min, max) => Math.min(max, Math.max(min, value))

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

const liquidationProgress = (position) => {
  if (position.side === 'long') {
    const denominator = position.entryPrice - position.liquidationPrice

    if (denominator <= 0) {
      return 0
    }

    return clamp((position.entryPrice - position.currentPrice) / denominator, 0, 1)
  }

  const denominator = position.liquidationPrice - position.entryPrice

  if (denominator <= 0) {
    return 0
  }

  return clamp((position.currentPrice - position.entryPrice) / denominator, 0, 1)
}

const PendingOrders = ({ orders, onCancel }) => {
  if (!orders.length) {
    return null
  }

  return (
    <div className="mt-5">
      <p className="mb-2 text-xs uppercase tracking-[0.12em] text-[var(--text-muted)]">
        Pending Orders
      </p>

      <div className="space-y-2">
        <AnimatePresence initial={false}>
          {orders.map((order) => (
            <Motion.div
              key={order.id}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              className="rounded-xl border border-[var(--border)] bg-[rgba(255,255,255,0.02)] px-3 py-2"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-medium text-[var(--text-primary)]">
                    {order.symbol}
                  </p>
                  <p className="number-font mt-1 text-xs text-[var(--text-secondary)]">
                    {order.side.toUpperCase()} | {' '}
                    {order.quantity
                      ? `Qty ${formatQuantity(order.quantity)}`
                      : `USD ${formatCurrency(order.usdAmount)}`}
                  </p>
                </div>

                <div className="text-right">
                  <p className="number-font text-xs text-[var(--text-secondary)]">
                    Limit {formatPrice(order.limitPrice)}
                  </p>
                  <button
                    type="button"
                    onClick={() => onCancel(order.id)}
                    className="mt-1 rounded-md border border-[var(--border)] px-2 py-0.5 text-[11px] font-semibold text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </Motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  )
}

const OrderPanel = ({
  activeTab,
  selectedAsset,
  selectedMemecoin,
  currentPrice,
  allPrices,
  futuresQuickAction,
}) => {
  const {
    cash,
    holdings,
    pendingOrders,
    futuresPositions,
    executeSpotMarketOrder,
    placeLimitOrder,
    cancelPendingOrder,
    openFuturesPosition,
    closeFuturesPosition,
  } = usePortfolio()

  const [stockOrderType, setStockOrderType] = useState('market')
  const [stockSide, setStockSide] = useState('buy')
  const [stockQuantity, setStockQuantity] = useState('1')
  const [stockLimitPrice, setStockLimitPrice] = useState(() =>
    currentPrice > 0 ? String(currentPrice.toFixed(2)) : '',
  )
  const [stockError, setStockError] = useState('')

  const [cryptoOrderType, setCryptoOrderType] = useState('market')
  const [cryptoSide, setCryptoSide] = useState('buy')
  const [cryptoAmountMode, setCryptoAmountMode] = useState('usd')
  const [cryptoInputValue, setCryptoInputValue] = useState('1000')
  const [cryptoLimitUsd, setCryptoLimitUsd] = useState('1000')
  const [cryptoLimitPrice, setCryptoLimitPrice] = useState(() =>
    currentPrice > 0 ? String(currentPrice.toFixed(2)) : '',
  )
  const [cryptoError, setCryptoError] = useState('')

  const [memeSide, setMemeSide] = useState('buy')
  const [memeUsdAmount, setMemeUsdAmount] = useState('50')
  const [memeSellPercent, setMemeSellPercent] = useState(50)
  const [memeError, setMemeError] = useState('')
  const [memeFlash, setMemeFlash] = useState(false)

  const [futuresSide, setFuturesSide] = useState(
    futuresQuickAction?.side ?? 'long',
  )
  const [futuresMargin, setFuturesMargin] = useState('1000')
  const [futuresLeverage, setFuturesLeverage] = useState(10)
  const [futuresError, setFuturesError] = useState('')

  useEffect(() => {
    if (!memeFlash) {
      return
    }

    const timer = setTimeout(() => {
      setMemeFlash(false)
    }, 450)

    return () => clearTimeout(timer)
  }, [memeFlash])

  const ownedQuantity = selectedAsset ? holdings[selectedAsset.id]?.quantity ?? 0 : 0

  const tabPendingOrders = useMemo(
    () =>
      pendingOrders.filter((order) =>
        activeTab === 'stocks' || activeTab === 'crypto'
          ? order.tab === activeTab
          : false,
      ),
    [activeTab, pendingOrders],
  )

  if (!selectedAsset) {
    return (
      <div className="glass-card rounded-2xl p-5">
        <p className="text-sm text-[var(--text-secondary)]">
          Select an asset to place an order.
        </p>
      </div>
    )
  }

  const stockQuantityValue = Math.max(0, Number(stockQuantity) || 0)
  const stockEstimatedTotal = stockQuantityValue * currentPrice
  const safeCurrentPrice = Math.max(currentPrice, 0.0000001)

  const parsedCryptoInput = Math.max(0, Number(cryptoInputValue) || 0)
  const cryptoMarketQuantity =
    cryptoAmountMode === 'usd'
      ? parsedCryptoInput / safeCurrentPrice
      : parsedCryptoInput
  const cryptoMarketUsd = cryptoMarketQuantity * currentPrice

  const cryptoLimitUsdValue = Math.max(0, Number(cryptoLimitUsd) || 0)

  const solPrice = allPrices.SOL?.price ?? 145
  const memeUsdValue = Math.max(0, Number(memeUsdAmount) || 0)
  const memeBuyQuantity = memeUsdValue / Math.max(currentPrice, 0.000000001)
  const memeSellQuantity = ownedQuantity * (memeSellPercent / 100)
  const memeSolEquivalent = memeUsdValue / Math.max(solPrice, 0.000000001)

  const futuresMarginValue = Math.max(0, Number(futuresMargin) || 0)
  const futuresPositionSize = futuresMarginValue * futuresLeverage
  const futuresLiqPrice =
    futuresSide === 'long'
      ? currentPrice * (1 - 1 / futuresLeverage + 0.005)
      : currentPrice * (1 + 1 / futuresLeverage - 0.005)

  const handleStockSubmit = (event) => {
    event.preventDefault()

    if (stockOrderType === 'market') {
      const result = executeSpotMarketOrder({
        tab: 'stocks',
        side: stockSide,
        asset: selectedAsset,
        quantity: stockQuantityValue,
        price: currentPrice,
      })

      if (!result.ok) {
        setStockError(result.error)
        return
      }

      setStockError('')
      return
    }

    const result = placeLimitOrder({
      tab: 'stocks',
      side: stockSide,
      asset: selectedAsset,
      quantity: stockQuantityValue,
      limitPrice: Number(stockLimitPrice),
      currentPrice,
    })

    if (!result.ok) {
      setStockError(result.error)
      return
    }

    setStockError('')
  }

  const handleCryptoSubmit = (event) => {
    event.preventDefault()

    if (cryptoOrderType === 'market') {
      const result = executeSpotMarketOrder({
        tab: 'crypto',
        side: cryptoSide,
        asset: selectedAsset,
        quantity: cryptoMarketQuantity,
        price: currentPrice,
      })

      if (!result.ok) {
        setCryptoError(result.error)
        return
      }

      setCryptoError('')
      return
    }

    const result = placeLimitOrder({
      tab: 'crypto',
      side: cryptoSide,
      asset: selectedAsset,
      usdAmount: cryptoLimitUsdValue,
      limitPrice: Number(cryptoLimitPrice),
      currentPrice,
    })

    if (!result.ok) {
      setCryptoError(result.error)
      return
    }

    setCryptoError('')
  }

  const handleMemecoinSubmit = (event) => {
    event.preventDefault()

    if (memeSide === 'buy') {
      const result = executeSpotMarketOrder({
        tab: 'memecoins',
        side: 'buy',
        asset: selectedAsset,
        quantity: memeBuyQuantity,
        price: currentPrice,
      })

      if (!result.ok) {
        setMemeError(result.error)
        return
      }

      setMemeError('')
      setMemeFlash(true)
      return
    }

    const result = executeSpotMarketOrder({
      tab: 'memecoins',
      side: 'sell',
      asset: selectedAsset,
      quantity: memeSellQuantity,
      price: currentPrice,
    })

    if (!result.ok) {
      setMemeError(result.error)
      return
    }

    setMemeError('')
    setMemeFlash(true)
  }

  const handleFuturesSubmit = (event) => {
    event.preventDefault()

    const result = openFuturesPosition({
      asset: selectedAsset,
      side: futuresSide,
      margin: futuresMarginValue,
      leverage: futuresLeverage,
      entryPrice: currentPrice,
    })

    if (!result.ok) {
      setFuturesError(result.error)
      return
    }

    setFuturesError('')
  }

  const renderStockPanel = () => (
    <form onSubmit={handleStockSubmit}>
      <div className="flex rounded-xl border border-[var(--border)] p-1">
        {['market', 'limit'].map((type) => (
          <button
            key={type}
            type="button"
            onClick={() => setStockOrderType(type)}
            className={`flex-1 rounded-lg px-3 py-2 text-xs font-semibold uppercase tracking-[0.08em] ${
              stockOrderType === type
                ? 'bg-[rgba(0,212,255,0.16)] text-[var(--text-primary)]'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            {type}
          </button>
        ))}
      </div>

      <div className="mt-4 flex rounded-xl border border-[var(--border)] p-1">
        <button
          type="button"
          onClick={() => setStockSide('buy')}
          className={`flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
            stockSide === 'buy'
              ? 'bg-[rgba(0,255,136,0.16)] text-[var(--accent-green)]'
              : 'text-[var(--text-secondary)]'
          }`}
        >
          BUY
        </button>
        <button
          type="button"
          onClick={() => setStockSide('sell')}
          className={`flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
            stockSide === 'sell'
              ? 'bg-[rgba(255,68,102,0.16)] text-[var(--red)]'
              : 'text-[var(--text-secondary)]'
          }`}
        >
          SELL
        </button>
      </div>

      <div className="mt-4 space-y-4">
        <div>
          <label className="block text-xs uppercase tracking-[0.14em] text-[var(--text-muted)]">
            Number of Shares
          </label>
          <div className="mt-2 flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setStockQuantity(String(Math.max(0, stockQuantityValue - 1)))
              }
              className="h-10 w-10 rounded-lg border border-[var(--border)] text-lg text-[var(--text-primary)]"
            >
              -
            </button>

            <input
              type="number"
              min="0"
              step="0.01"
              value={stockQuantity}
              onChange={(event) => setStockQuantity(event.target.value)}
              className="number-font h-10 flex-1 rounded-lg border border-[var(--border)] bg-[rgba(255,255,255,0.02)] px-3 text-[var(--text-primary)] outline-none"
            />

            <button
              type="button"
              onClick={() => setStockQuantity(String(stockQuantityValue + 1))}
              className="h-10 w-10 rounded-lg border border-[var(--border)] text-lg text-[var(--text-primary)]"
            >
              +
            </button>
          </div>
        </div>

        {stockOrderType === 'limit' && (
          <div>
            <label className="block text-xs uppercase tracking-[0.14em] text-[var(--text-muted)]">
              Limit Price
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={stockLimitPrice}
              onChange={(event) => setStockLimitPrice(event.target.value)}
              className="number-font mt-2 h-10 w-full rounded-lg border border-[var(--border)] bg-[rgba(255,255,255,0.02)] px-3 text-[var(--text-primary)] outline-none"
            />
          </div>
        )}
      </div>

      <div className="mt-4 space-y-2 text-sm">
        <div className="flex items-center justify-between text-[var(--text-secondary)]">
          <span>Estimated Total</span>
          <span className="number-font">{formatCurrency(stockEstimatedTotal)}</span>
        </div>
        <div className="flex items-center justify-between text-[var(--text-secondary)]">
          <span>Owned</span>
          <span className="number-font">{formatQuantity(ownedQuantity)}</span>
        </div>
        <div className="flex items-center justify-between text-[var(--text-secondary)]">
          <span>Cash Available</span>
          <span className="number-font">{formatCurrency(cash)}</span>
        </div>
      </div>

      {stockError && <p className="mt-3 text-sm text-[var(--red)]">{stockError}</p>}

      <Motion.button
        type="submit"
        whileTap={{ scale: 0.98 }}
        className={`mt-4 h-11 w-full rounded-xl text-sm font-semibold ${
          stockSide === 'buy'
            ? 'interactive-glow bg-[var(--accent-green)] text-[#06160d]'
            : 'bg-[var(--red)] text-white'
        }`}
      >
        {stockOrderType === 'market' ? 'At Market' : 'Place Limit Order'}
      </Motion.button>

      <PendingOrders orders={tabPendingOrders} onCancel={cancelPendingOrder} />
    </form>
  )

  const renderCryptoPanel = () => (
    <form onSubmit={handleCryptoSubmit}>
      <div className="flex rounded-xl border border-[var(--border)] p-1">
        {['market', 'limit'].map((type) => (
          <button
            key={type}
            type="button"
            onClick={() => setCryptoOrderType(type)}
            className={`flex-1 rounded-lg px-3 py-2 text-xs font-semibold uppercase tracking-[0.08em] ${
              cryptoOrderType === type
                ? 'bg-[rgba(0,255,136,0.16)] text-[var(--text-primary)]'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            {type}
          </button>
        ))}
      </div>

      <div className="mt-4 flex rounded-xl border border-[var(--border)] p-1">
        <button
          type="button"
          onClick={() => setCryptoSide('buy')}
          className={`flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
            cryptoSide === 'buy'
              ? 'bg-[rgba(0,255,136,0.16)] text-[var(--accent-green)]'
              : 'text-[var(--text-secondary)]'
          }`}
        >
          BUY
        </button>
        <button
          type="button"
          onClick={() => setCryptoSide('sell')}
          className={`flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
            cryptoSide === 'sell'
              ? 'bg-[rgba(255,68,102,0.16)] text-[var(--red)]'
              : 'text-[var(--text-secondary)]'
          }`}
        >
          SELL
        </button>
      </div>

      {cryptoOrderType === 'market' ? (
        <div className="mt-4 space-y-3">
          <div className="flex rounded-xl border border-[var(--border)] p-1">
            <button
              type="button"
              onClick={() => {
                if (cryptoAmountMode === 'usd') {
                  return
                }

                setCryptoInputValue(String((parsedCryptoInput * safeCurrentPrice).toFixed(2)))
                setCryptoAmountMode('usd')
              }}
              className={`flex-1 rounded-lg px-3 py-2 text-xs font-semibold uppercase tracking-[0.08em] ${
                cryptoAmountMode === 'usd'
                  ? 'bg-[rgba(0,212,255,0.15)] text-[var(--text-primary)]'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              USD
            </button>
            <button
              type="button"
              onClick={() => {
                if (cryptoAmountMode === 'asset') {
                  return
                }

                setCryptoInputValue(String((parsedCryptoInput / safeCurrentPrice).toFixed(6)))
                setCryptoAmountMode('asset')
              }}
              className={`flex-1 rounded-lg px-3 py-2 text-xs font-semibold uppercase tracking-[0.08em] ${
                cryptoAmountMode === 'asset'
                  ? 'bg-[rgba(0,212,255,0.15)] text-[var(--text-primary)]'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              {selectedAsset.symbol}
            </button>
          </div>

          <div>
            <label className="block text-xs uppercase tracking-[0.14em] text-[var(--text-muted)]">
              {cryptoAmountMode === 'usd'
                ? 'Amount in USD'
                : `Amount in ${selectedAsset.symbol}`}
            </label>
            <input
              type="number"
              min="0"
              step={cryptoAmountMode === 'usd' ? '1' : '0.000001'}
              value={cryptoInputValue}
              onChange={(event) => setCryptoInputValue(event.target.value)}
              className="number-font mt-2 h-10 w-full rounded-lg border border-[var(--border)] bg-[rgba(255,255,255,0.02)] px-3 text-[var(--text-primary)] outline-none"
            />
          </div>

          <p className="number-font rounded-xl border border-[var(--border)] bg-[rgba(255,255,255,0.02)] px-3 py-2 text-sm text-[var(--text-secondary)]">
            {cryptoSide === 'buy'
              ? `You receive approx ${formatQuantity(cryptoMarketQuantity)} ${selectedAsset.symbol}`
              : `You pay approx ${formatCurrency(cryptoMarketUsd)}`}
          </p>
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          <div>
            <label className="block text-xs uppercase tracking-[0.14em] text-[var(--text-muted)]">
              USD Amount
            </label>
            <input
              type="number"
              min="0"
              step="1"
              value={cryptoLimitUsd}
              onChange={(event) => setCryptoLimitUsd(event.target.value)}
              className="number-font mt-2 h-10 w-full rounded-lg border border-[var(--border)] bg-[rgba(255,255,255,0.02)] px-3 text-[var(--text-primary)] outline-none"
            />
          </div>

          <div>
            <label className="block text-xs uppercase tracking-[0.14em] text-[var(--text-muted)]">
              Limit Price
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={cryptoLimitPrice}
              onChange={(event) => setCryptoLimitPrice(event.target.value)}
              className="number-font mt-2 h-10 w-full rounded-lg border border-[var(--border)] bg-[rgba(255,255,255,0.02)] px-3 text-[var(--text-primary)] outline-none"
            />
          </div>

          <p className="text-xs text-[var(--text-secondary)]">
            {cryptoSide === 'buy'
              ? 'Order executes when price drops to your limit.'
              : 'Order executes when price rises to your limit.'}
          </p>
        </div>
      )}

      {cryptoError && <p className="mt-3 text-sm text-[var(--red)]">{cryptoError}</p>}

      <Motion.button
        type="submit"
        whileTap={{ scale: 0.98 }}
        className={`mt-4 h-11 w-full rounded-xl text-sm font-semibold ${
          cryptoSide === 'buy'
            ? 'interactive-glow bg-[var(--accent-green)] text-[#06160d]'
            : 'bg-[var(--red)] text-white'
        }`}
      >
        {cryptoOrderType === 'market'
          ? `${cryptoSide === 'buy' ? 'Buy' : 'Sell'} ${selectedAsset.symbol}`
          : 'Place Limit Order'}
      </Motion.button>

      <PendingOrders orders={tabPendingOrders} onCancel={cancelPendingOrder} />
    </form>
  )

  const renderMemecoinPanel = () => (
    <form onSubmit={handleMemecoinSubmit}>
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setMemeSide('buy')}
          className={`rounded-xl px-4 py-3 text-sm font-semibold ${
            memeSide === 'buy'
              ? 'bg-[rgba(0,255,136,0.2)] text-[var(--accent-green)]'
              : 'border border-[var(--border)] text-[var(--text-secondary)]'
          }`}
        >
          Buy
        </button>
        <button
          type="button"
          onClick={() => setMemeSide('sell')}
          className={`rounded-xl px-4 py-3 text-sm font-semibold ${
            memeSide === 'sell'
              ? 'bg-[rgba(255,68,102,0.2)] text-[var(--red)]'
              : 'border border-[var(--border)] text-[var(--text-secondary)]'
          }`}
        >
          Sell
        </button>
      </div>

      {memeSide === 'buy' ? (
        <div className="mt-4 space-y-3">
          <div>
            <label className="block text-xs uppercase tracking-[0.14em] text-[var(--text-muted)]">
              Amount in USD
            </label>
            <input
              type="number"
              min="0"
              step="1"
              value={memeUsdAmount}
              onChange={(event) => setMemeUsdAmount(event.target.value)}
              className="number-font mt-2 h-10 w-full rounded-lg border border-[var(--border)] bg-[rgba(255,255,255,0.02)] px-3 text-[var(--text-primary)] outline-none"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {QUICK_BUY_AMOUNTS.map((amount) => (
              <button
                key={amount}
                type="button"
                onClick={() => setMemeUsdAmount(String(amount))}
                className="rounded-full border border-[var(--border)] bg-[rgba(255,255,255,0.03)] px-3 py-1 text-xs font-semibold text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
              >
                ${amount}
              </button>
            ))}
          </div>

          <div className="space-y-1 rounded-xl border border-[var(--border)] bg-[rgba(255,255,255,0.02)] px-3 py-3 text-sm">
            <p className="number-font text-[var(--text-secondary)]">
              You get approx {formatQuantity(memeBuyQuantity)} {selectedAsset.symbol}
            </p>
            <p className="number-font text-[var(--text-secondary)]">
              SOL equivalent approx {formatQuantity(memeSolEquivalent)} SOL
            </p>
            <p className="number-font text-[var(--text-secondary)]">
              Bonding curve price impact approx 0.3%
            </p>
          </div>
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          <p className="number-font text-sm text-[var(--text-secondary)]">
            You own {formatQuantity(ownedQuantity)} {selectedAsset.symbol}
          </p>

          <input
            type="range"
            min="0"
            max="100"
            step="1"
            value={memeSellPercent}
            onChange={(event) => setMemeSellPercent(Number(event.target.value))}
            className="w-full"
          />

          <div className="flex flex-wrap gap-2">
            {[25, 50, 75, 100].map((percent) => (
              <button
                key={percent}
                type="button"
                onClick={() => setMemeSellPercent(percent)}
                className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                  memeSellPercent === percent
                    ? 'border-[rgba(255,68,102,0.38)] bg-[rgba(255,68,102,0.16)] text-[var(--red)]'
                    : 'border-[var(--border)] text-[var(--text-secondary)]'
                }`}
              >
                {percent}%
              </button>
            ))}
          </div>

          <p className="number-font text-sm text-[var(--text-secondary)]">
            Sell quantity: {formatQuantity(memeSellQuantity)}
          </p>
        </div>
      )}

      <AnimatePresence>
        {memeFlash && (
          <Motion.p
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mt-3 rounded-lg border border-[rgba(0,255,136,0.25)] bg-[rgba(0,255,136,0.09)] px-3 py-2 text-sm text-[var(--accent-green)]"
          >
            Order filled instantly.
          </Motion.p>
        )}
      </AnimatePresence>

      {memeError && <p className="mt-3 text-sm text-[var(--red)]">{memeError}</p>}

      <Motion.button
        type="submit"
        whileTap={{ scale: 0.98 }}
        className={`mt-4 h-11 w-full rounded-xl text-sm font-semibold ${
          memeSide === 'buy'
            ? 'interactive-glow bg-[var(--accent-green)] text-[#06160d]'
            : 'bg-[var(--red)] text-white'
        }`}
      >
        {memeSide === 'buy' ? 'Buy' : 'Sell'} {selectedAsset.symbol}
      </Motion.button>
    </form>
  )

  const renderFuturesPanel = () => (
    <form onSubmit={handleFuturesSubmit}>
      <div className="space-y-5">
        <div>
          <p className="mb-2 text-xs uppercase tracking-[0.12em] text-[var(--text-muted)]">
            Step 1 - Direction
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setFuturesSide('long')}
              className={`rounded-xl px-4 py-3 text-sm font-semibold ${
                futuresSide === 'long'
                  ? 'bg-[rgba(0,255,136,0.2)] text-[var(--accent-green)]'
                  : 'border border-[var(--border)] text-[var(--text-secondary)]'
              }`}
            >
              Long
            </button>
            <button
              type="button"
              onClick={() => setFuturesSide('short')}
              className={`rounded-xl px-4 py-3 text-sm font-semibold ${
                futuresSide === 'short'
                  ? 'bg-[rgba(255,68,102,0.2)] text-[var(--red)]'
                  : 'border border-[var(--border)] text-[var(--text-secondary)]'
              }`}
            >
              Short
            </button>
          </div>
        </div>

        <div>
          <p className="mb-2 text-xs uppercase tracking-[0.12em] text-[var(--text-muted)]">
            Step 2 - Position Size
          </p>

          <label className="block text-xs uppercase tracking-[0.14em] text-[var(--text-muted)]">
            Margin (USD)
          </label>
          <input
            type="number"
            min="0"
            step="1"
            value={futuresMargin}
            onChange={(event) => setFuturesMargin(event.target.value)}
            className="number-font mt-2 h-10 w-full rounded-lg border border-[var(--border)] bg-[rgba(255,255,255,0.02)] px-3 text-[var(--text-primary)] outline-none"
          />

          <div className="mt-3 flex flex-wrap gap-2">
            {LEVERAGE_OPTIONS.map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setFuturesLeverage(value)}
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  futuresLeverage === value
                    ? 'bg-[rgba(0,212,255,0.2)] text-[var(--accent-cyan)]'
                    : 'border border-[var(--border)] text-[var(--text-secondary)]'
                }`}
              >
                {value}x
              </button>
            ))}
          </div>

          <div className="mt-3 space-y-1 rounded-xl border border-[var(--border)] bg-[rgba(255,255,255,0.02)] px-3 py-3 text-sm text-[var(--text-secondary)]">
            <div className="flex items-center justify-between">
              <span>Position Size</span>
              <span className="number-font">{formatCurrency(futuresPositionSize)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Liquidation Price</span>
              <span className="number-font">{formatPrice(futuresLiqPrice)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Max Loss</span>
              <span className="number-font">{formatCurrency(futuresMarginValue)}</span>
            </div>
          </div>
        </div>
      </div>

      {futuresError && <p className="mt-3 text-sm text-[var(--red)]">{futuresError}</p>}

      <Motion.button
        type="submit"
        whileTap={{ scale: 0.98 }}
        className={`mt-4 h-11 w-full rounded-xl text-sm font-semibold ${
          futuresSide === 'long'
            ? 'interactive-glow bg-[var(--accent-green)] text-[#06160d]'
            : 'bg-[var(--red)] text-white'
        }`}
      >
        Open {futuresSide === 'long' ? 'Long' : 'Short'} Position
      </Motion.button>

      <div className="mt-5">
        <p className="mb-2 text-xs uppercase tracking-[0.12em] text-[var(--text-muted)]">
          Open Positions
        </p>

        <div className="space-y-2">
          <AnimatePresence initial={false}>
            {futuresPositions.map((position) => {
              const pnlValue = calculateFuturesPnl(position)
              const pnlPct = (pnlValue / position.margin) * 100
              const progress = liquidationProgress(position)

              return (
                <Motion.div
                  key={position.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                  className="rounded-xl border border-[var(--border)] bg-[rgba(255,255,255,0.02)] px-3 py-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-[var(--text-primary)]">
                      {position.name}
                    </p>
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] ${
                          position.side === 'long'
                            ? 'bg-[rgba(0,255,136,0.16)] text-[var(--accent-green)]'
                            : 'bg-[rgba(255,68,102,0.16)] text-[var(--red)]'
                        }`}
                      >
                        {position.side}
                      </span>
                      <span className="rounded-full border border-[var(--border)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
                        {position.leverage}x
                      </span>
                    </div>
                  </div>

                  <div className="mt-2 grid grid-cols-2 gap-2 text-xs text-[var(--text-secondary)]">
                    <p className="number-font">Entry {formatPrice(position.entryPrice)}</p>
                    <p className="number-font text-right">
                      Current {formatPrice(position.currentPrice)}
                    </p>
                    <p className="number-font text-[var(--red)]">
                      Liq {formatPrice(position.liquidationPrice)}
                    </p>
                    <p
                      className={`number-font text-right ${
                        pnlValue >= 0
                          ? 'text-[var(--accent-green)]'
                          : 'text-[var(--red)]'
                      }`}
                    >
                      {formatSignedCurrency(pnlValue)} ({formatPercent(pnlPct)})
                    </p>
                  </div>

                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[rgba(255,255,255,0.1)]">
                    <div
                      className="h-full rounded-full bg-[rgba(255,68,102,0.76)]"
                      style={{ width: `${progress * 100}%` }}
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      closeFuturesPosition({
                        positionId: position.id,
                        price:
                          allPrices[position.assetId]?.price ?? position.currentPrice,
                      })
                    }
                    className="mt-3 rounded-lg border border-[var(--border)] px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
                  >
                    Close Position
                  </button>
                </Motion.div>
              )
            })}
          </AnimatePresence>

          {futuresPositions.length === 0 && (
            <p className="rounded-xl border border-[var(--border)] px-3 py-4 text-center text-sm text-[var(--text-secondary)]">
              No open futures positions.
            </p>
          )}
        </div>
      </div>
    </form>
  )

  return (
    <div className="glass-card rounded-2xl p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.14em] text-[var(--text-muted)]">
            {activeTab === 'futures'
              ? 'Futures Order Panel'
              : activeTab === 'memecoins'
                ? 'Memecoin Market Panel'
                : 'Order Panel'}
          </p>
          <p className="mt-1 text-sm font-semibold text-[var(--text-primary)]">
            {selectedAsset.name}
          </p>
        </div>

        <p className="number-font inline-block min-w-[120px] text-right text-sm text-[var(--text-secondary)]">
          {formatPrice(currentPrice)}
        </p>
      </div>

      {activeTab === 'stocks' && renderStockPanel()}
      {activeTab === 'crypto' && renderCryptoPanel()}
      {activeTab === 'memecoins' && renderMemecoinPanel()}
      {activeTab === 'futures' && renderFuturesPanel()}

      <div className="mt-4 border-t border-[var(--border)] pt-3 text-xs text-[var(--text-secondary)]">
        Cash Available: <span className="number-font">{formatCurrency(cash)}</span>
        {activeTab === 'memecoins' && selectedMemecoin && (
          <span className="number-font"> | {selectedMemecoin.symbol} owned: {formatQuantity(ownedQuantity)}</span>
        )}
      </div>
    </div>
  )
}

export default OrderPanel
