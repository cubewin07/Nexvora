import { AnimatePresence, motion as Motion } from 'framer-motion'
import { useEffect, useMemo, useRef, useState } from 'react'
import MemeCandleChart from '../components/memecoins/MemeCandleChart'
import Navbar from '../components/Navbar'
import { usePortfolio } from '../context/PortfolioContext'
import usePumpPortalFeed from '../hooks/usePumpPortalFeed'
import {
  formatCompactCurrency,
  formatCurrency,
  formatQuantity,
  truncateAddress,
} from '../utils/formatters'

const NAV_HEIGHT = 76
const ONBOARDING_STORAGE_KEY = 'nexvora-memecoins-onboarding-dismissed'
const SOL_PRICE_STORAGE_KEY = 'nexvora-sol-usd-price-cache'
const SOL_PRICE_CACHE_MS = 10 * 60 * 1000

const FEED_TABS = [
  { key: 'new', label: 'New' },
  { key: 'trending', label: 'Trending' },
  { key: 'graduating', label: 'Graduating' },
]

const CHART_INTERVALS = [
  { key: '1s', seconds: 1 },
  { key: '5s', seconds: 5 },
  { key: '30s', seconds: 30 },
  { key: '1m', seconds: 60 },
  { key: '5m', seconds: 300 },
]

const QUICK_BUY_AMOUNTS = [10, 25, 50, 100, 500]
const SELL_PERCENTAGES = [25, 50, 75, 100]

const clamp = (value, min, max) => Math.min(max, Math.max(min, value))

const randomBetween = (min, max) => min + Math.random() * (max - min)

const hashToHue = (value) => {
  let hash = 0

  for (let index = 0; index < value.length; index += 1) {
    hash = value.charCodeAt(index) + ((hash << 5) - hash)
  }

  return Math.abs(hash) % 360
}

const formatAge = (timestamp, now) => {
  const elapsedSeconds = Math.max(0, Math.floor((now - timestamp) / 1000))

  if (elapsedSeconds < 60) {
    return `${elapsedSeconds}s`
  }

  const elapsedMinutes = Math.floor(elapsedSeconds / 60)

  if (elapsedMinutes < 60) {
    return `${elapsedMinutes}m`
  }

  const elapsedHours = Math.floor(elapsedMinutes / 60)

  if (elapsedHours < 24) {
    return `${elapsedHours}h`
  }

  const elapsedDays = Math.floor(elapsedHours / 24)
  return `${elapsedDays}d`
}

const formatTradeAgo = (timestamp, now) => `${formatAge(timestamp, now)} ago`

const getInitialSolPrice = () => {
  if (typeof window === 'undefined') {
    return 140
  }

  try {
    const cachedRaw = window.localStorage.getItem(SOL_PRICE_STORAGE_KEY)

    if (!cachedRaw) {
      return 140
    }

    const cached = JSON.parse(cachedRaw)

    if (
      !cached ||
      !Number.isFinite(cached.value) ||
      Date.now() - Number(cached.timestamp) > SOL_PRICE_CACHE_MS
    ) {
      return 140
    }

    return cached.value
  } catch {
    return 140
  }
}

const createHistoricalCandles = (basePrice, intervalSeconds, points = 60) => {
  const candles = []
  const now = Math.floor(Date.now() / 1000)
  const alignedNow = now - (now % intervalSeconds)
  let previousClose = Math.max(basePrice * (1 + (Math.random() - 0.5) * 0.04), 0.000000001)

  for (let index = points - 1; index >= 0; index -= 1) {
    const time = alignedNow - index * intervalSeconds
    const open = previousClose
    const close = Math.max(open * (1 + (Math.random() - 0.5) * 0.07), 0.000000001)
    const high = Math.max(open, close) * (1 + randomBetween(0.002, 0.02))
    const low = Math.max(Math.min(open, close) * (1 - randomBetween(0.002, 0.02)), 0.000000001)

    candles.push({
      time,
      open,
      high,
      low,
      close,
    })

    previousClose = close
  }

  if (candles.length > 0) {
    const last = candles[candles.length - 1]
    candles[candles.length - 1] = {
      ...last,
      close: basePrice,
      high: Math.max(last.high, basePrice),
      low: Math.min(last.low, basePrice),
    }
  }

  return candles
}

const updateCandlesWithTrade = (
  previousCandles,
  tradePrice,
  tradeTimestamp,
  intervalSeconds,
) => {
  if (!Number.isFinite(tradePrice) || tradePrice <= 0) {
    return previousCandles
  }

  if (!previousCandles.length) {
    return createHistoricalCandles(tradePrice, intervalSeconds, 60)
  }

  const nextCandles = [...previousCandles]
  const tradeTime = Math.floor(tradeTimestamp / 1000)
  const bucketTime = tradeTime - (tradeTime % intervalSeconds)
  let last = nextCandles[nextCandles.length - 1]

  if (!last) {
    return createHistoricalCandles(tradePrice, intervalSeconds, 60)
  }

  if (bucketTime > last.time) {
    let cursorTime = last.time + intervalSeconds
    let cursorClose = last.close

    while (cursorTime < bucketTime) {
      nextCandles.push({
        time: cursorTime,
        open: cursorClose,
        high: cursorClose,
        low: cursorClose,
        close: cursorClose,
      })

      cursorTime += intervalSeconds
    }

    nextCandles.push({
      time: bucketTime,
      open: cursorClose,
      high: Math.max(cursorClose, tradePrice),
      low: Math.min(cursorClose, tradePrice),
      close: tradePrice,
    })
  } else {
    last = nextCandles[nextCandles.length - 1]
    nextCandles[nextCandles.length - 1] = {
      ...last,
      high: Math.max(last.high, tradePrice),
      low: Math.min(last.low, tradePrice),
      close: tradePrice,
    }
  }

  return nextCandles.slice(-160)
}

const Avatar = ({ token, size = 40 }) => {
  const [didImageFail, setDidImageFail] = useState(false)

  if (token.image && !didImageFail) {
    return (
      <img
        src={token.image}
        alt={`${token.symbol} logo`}
        width={size}
        height={size}
        onError={() => setDidImageFail(true)}
        className="rounded-full border border-[rgba(255,255,255,0.12)] object-cover"
      />
    )
  }

  const initials = token.symbol.slice(0, 2)
  const hue = hashToHue(token.mint)

  return (
    <div
      style={{
        width: size,
        height: size,
        background: `linear-gradient(145deg, hsl(${hue}, 84%, 46%), hsl(${(hue + 42) % 360}, 86%, 57%))`,
      }}
      className="grid shrink-0 place-items-center rounded-full border border-[rgba(255,255,255,0.14)] text-[11px] font-bold uppercase text-white"
    >
      {initials}
    </div>
  )
}

const TokenCard = ({
  token,
  selected,
  onSelect,
  now,
  solUsdPrice,
}) => {
  const marketCapUsd = token.marketCapSol * solUsdPrice
  const progressColor = token.bondingProgress >= 80 ? '#ffaa00' : '#00ff88'
  const dots = [...token.activityDots]

  while (dots.length < 5) {
    dots.push('neutral')
  }

  return (
    <Motion.button
      layout
      key={token.mint}
      type="button"
      onClick={() => onSelect(token.mint)}
      className={`w-[292px] shrink-0 rounded-xl border bg-[rgba(255,255,255,0.02)] p-3 text-left transition-colors lg:w-full ${
        selected
          ? 'border-l-2 border-l-[var(--accent-green)] border-[rgba(0,255,136,0.35)] bg-[rgba(0,255,136,0.06)]'
          : 'border-[var(--border)] hover:border-[rgba(0,212,255,0.34)]'
      }`}
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -14 }}
      transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
    >
      <div className="grid grid-cols-[40px_1fr_auto] items-start gap-3">
        <Avatar token={token} size={40} />

        <div>
          <p className="truncate text-[13px] font-semibold text-[var(--text-primary)]">
            {token.name}{' '}
            <span className="font-medium text-[var(--text-secondary)]">${token.symbol}</span>
          </p>

          <div className="mt-1 flex items-center gap-3 text-[11px] text-[var(--text-secondary)]">
            <span className="number-font">MC: {formatCompactCurrency(marketCapUsd)}</span>
          </div>

          <div className="mt-2 h-[3px] w-full rounded-full bg-[rgba(255,255,255,0.08)]">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${token.bondingProgress}%`,
                background: progressColor,
                boxShadow: `0 0 16px ${progressColor}55`,
              }}
            />
          </div>

          <div className="mt-2 flex items-center gap-1">
            {dots.slice(0, 5).map((dot, index) => (
              <span
                key={`${token.mint}-dot-${index}`}
                className={`h-1.5 w-1.5 rounded-full ${
                  dot === 'buy'
                    ? 'bg-[var(--accent-green)]'
                    : dot === 'sell'
                      ? 'bg-[var(--red)]'
                      : 'bg-[rgba(255,255,255,0.2)]'
                }`}
              />
            ))}
          </div>
        </div>

        <p className="number-font text-[11px] text-[var(--text-secondary)]">
          {formatAge(token.timestamp, now)}
        </p>
      </div>
    </Motion.button>
  )
}

const MemecoinsPage = () => {
  const {
    cash,
    holdings,
    executeSpotMarketOrder,
    pushToast,
  } = usePortfolio()

  const [solUsdPrice, setSolUsdPrice] = useState(getInitialSolPrice)
  const [now, setNow] = useState(() => Date.now())
  const [activeFeedTab, setActiveFeedTab] = useState('new')
  const [searchInput, setSearchInput] = useState('')
  const [selectedMint, setSelectedMint] = useState('')
  const [activeInterval, setActiveInterval] = useState('5s')
  const [buyAmount, setBuyAmount] = useState('25')
  const [sellPercent, setSellPercent] = useState(50)
  const [feedHovering, setFeedHovering] = useState(false)
  const [newTokenAlertsEnabled, setNewTokenAlertsEnabled] = useState(true)
  const [portfolioPulse, setPortfolioPulse] = useState(false)
  const [onboardingVisible, setOnboardingVisible] = useState(() => {
    if (typeof window === 'undefined') {
      return true
    }

    return window.localStorage.getItem(ONBOARDING_STORAGE_KEY) !== '1'
  })

  const feedScrollRef = useRef(null)
  const alertedNewTokensRef = useRef(new Set())
  const alertedGraduationRef = useRef(new Set())

  const intervalSeconds =
    CHART_INTERVALS.find((item) => item.key === activeInterval)?.seconds ?? 5

  const {
    tokens,
    connectionState,
    selectedTrades,
    lastNewToken,
    emitLocalTrade,
  } = usePumpPortalFeed({
    selectedMint,
    solUsdPrice,
  })

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setNow(Date.now())
    }, 1000)

    return () => {
      window.clearInterval(intervalId)
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()

    fetch('https://api.binance.com/api/v3/ticker/price?symbol=SOLUSDT', {
      signal: controller.signal,
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error('Failed to fetch SOL price')
        }

        return response.json()
      })
      .then((payload) => {
        const nextValue = Number(payload?.price)

        if (!Number.isFinite(nextValue) || nextValue <= 0) {
          return
        }

        setSolUsdPrice(nextValue)
        window.localStorage.setItem(
          SOL_PRICE_STORAGE_KEY,
          JSON.stringify({
            value: nextValue,
            timestamp: Date.now(),
          }),
        )
      })
      .catch(() => {
        // Keep cached/default value when public endpoint is unavailable.
      })

    return () => {
      controller.abort()
    }
  }, [])

  useEffect(() => {
    if (!portfolioPulse) {
      return undefined
    }

    const timer = window.setTimeout(() => {
      setPortfolioPulse(false)
    }, 450)

    return () => {
      window.clearTimeout(timer)
    }
  }, [portfolioPulse])

  useEffect(() => {
    if (!lastNewToken || !newTokenAlertsEnabled) {
      return
    }

    if (alertedNewTokensRef.current.has(lastNewToken.mint)) {
      return
    }

    alertedNewTokensRef.current.add(lastNewToken.mint)

    pushToast(
      `New token: $${lastNewToken.symbol} just launched`,
      'info',
      'New Token Alert',
    )
  }, [lastNewToken, newTokenAlertsEnabled, pushToast])

  useEffect(() => {
    tokens.forEach((token) => {
      if (token.bondingProgress < 100) {
        return
      }

      if (alertedGraduationRef.current.has(token.mint)) {
        return
      }

      alertedGraduationRef.current.add(token.mint)

      pushToast(
        `${token.symbol} is graduating! Bonding curve at 100%`,
        'warning',
        'Token Graduating',
      )
    })
  }, [tokens, pushToast])

  const filteredTokens = useMemo(() => {
    const normalizedSearch = searchInput.trim().toLowerCase()

    let nextTokens = normalizedSearch
      ? tokens.filter((token) =>
          `${token.name} ${token.symbol}`.toLowerCase().includes(normalizedSearch),
        )
      : [...tokens]

    if (activeFeedTab === 'trending') {
      nextTokens = nextTokens.sort((first, second) => second.tradeCount - first.tradeCount)
    } else if (activeFeedTab === 'graduating') {
      nextTokens = nextTokens
        .filter((token) => token.bondingProgress > 75)
        .sort((first, second) => second.bondingProgress - first.bondingProgress)
    } else {
      nextTokens = nextTokens.sort((first, second) => second.timestamp - first.timestamp)
    }

    return nextTokens
  }, [activeFeedTab, searchInput, tokens])

  const selectedToken = useMemo(
    () => tokens.find((token) => token.mint === selectedMint) ?? null,
    [selectedMint, tokens],
  )

  const visibleTrades = useMemo(
    () => selectedTrades.filter((trade) => trade.mint === selectedMint),
    [selectedMint, selectedTrades],
  )

  const newestVisibleMint = filteredTokens[0]?.mint ?? ''

  useEffect(() => {
    if (!newestVisibleMint || feedHovering || window.innerWidth < 1024) {
      return
    }

    if (feedScrollRef.current) {
      feedScrollRef.current.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }, [feedHovering, newestVisibleMint])

  const candles = useMemo(() => {
    if (!selectedToken) {
      return []
    }

    let nextCandles = createHistoricalCandles(
      Math.max(selectedToken.priceUsd, 0.000000001),
      intervalSeconds,
      60,
    )

    for (let index = visibleTrades.length - 1; index >= 0; index -= 1) {
      const trade = visibleTrades[index]
      nextCandles = updateCandlesWithTrade(
        nextCandles,
        trade.priceUsd,
        trade.timestamp,
        intervalSeconds,
      )
    }

    return nextCandles
  }, [intervalSeconds, selectedToken, visibleTrades])

  const selectedPrice = selectedToken?.priceUsd ?? 0
  const selectedHolding = selectedToken ? holdings[selectedToken.mint] : null
  const heldQuantity = selectedHolding?.quantity ?? 0

  const buyAmountValue = Math.max(Number(buyAmount) || 0, 0)
  const estimatedBuyTokens = buyAmountValue / Math.max(selectedPrice, 0.000000001)
  const buyImpactPercent = clamp(
    0.08 +
      Math.sqrt(buyAmountValue) / 25 +
      (buyAmountValue / Math.max(selectedToken?.marketCapUsd ?? 1, 1)) * 42,
    0.08,
    9,
  )

  const sellQuantity = heldQuantity * (sellPercent / 100)
  const grossSellValue = sellQuantity * selectedPrice
  const sellImpactPercent = clamp(
    0.05 +
      Math.sqrt(Math.max(grossSellValue, 0)) / 28 +
      (grossSellValue / Math.max(selectedToken?.marketCapUsd ?? 1, 1)) * 34,
    0.05,
    8,
  )

  const estimatedSellReturn = grossSellValue * (1 - sellImpactPercent / 100)

  const portfolioPnl = useMemo(() => {
    const livePriceMap = tokens.reduce((accumulator, token) => {
      accumulator[token.mint] = token.priceUsd
      return accumulator
    }, {})

    return Object.values(holdings).reduce((sum, holding) => {
      const livePrice = livePriceMap[holding.assetId] ?? holding.avgCost
      return sum + (livePrice - holding.avgCost) * holding.quantity
    }, 0)
  }, [holdings, tokens])

  const positionsCount = Object.keys(holdings).length

  const handleDismissOnboarding = () => {
    setOnboardingVisible(false)
    window.localStorage.setItem(ONBOARDING_STORAGE_KEY, '1')
  }

  const handleBuy = () => {
    if (!selectedToken) {
      return
    }

    if (buyAmountValue <= 0) {
      pushToast('Enter a valid dollar amount.', 'error', 'Invalid Amount')
      return
    }

    const fillPrice = selectedPrice * (1 + (buyImpactPercent / 100) * 0.45)

    const result = executeSpotMarketOrder({
      tab: 'memecoins',
      side: 'buy',
      asset: {
        id: selectedToken.mint,
        symbol: selectedToken.symbol,
        name: selectedToken.name,
      },
      quantity: estimatedBuyTokens,
      price: fillPrice,
      skipDefaultToast: true,
    })

    if (!result.ok) {
      pushToast(result.error, 'error', 'Trade Rejected')
      return
    }

    emitLocalTrade({
      mint: selectedToken.mint,
      side: 'buy',
      amountUsd: result.total,
      tokenAmount: result.quantity,
      priceUsd: fillPrice,
    })

    setPortfolioPulse(true)

    pushToast(
      `Bought ${formatQuantity(result.quantity)} $${selectedToken.symbol} for ${formatCurrency(result.total)}`,
      'success',
      'Buy Filled',
    )
  }

  const handleSell = () => {
    if (!selectedToken || heldQuantity <= 0) {
      return
    }

    if (sellQuantity <= 0) {
      pushToast('Select a valid sell percentage.', 'error', 'Invalid Amount')
      return
    }

    const fillPrice = selectedPrice * (1 - (sellImpactPercent / 100) * 0.45)

    const result = executeSpotMarketOrder({
      tab: 'memecoins',
      side: 'sell',
      asset: {
        id: selectedToken.mint,
        symbol: selectedToken.symbol,
        name: selectedToken.name,
      },
      quantity: sellQuantity,
      price: fillPrice,
      skipDefaultToast: true,
    })

    if (!result.ok) {
      pushToast(result.error, 'error', 'Trade Rejected')
      return
    }

    emitLocalTrade({
      mint: selectedToken.mint,
      side: 'sell',
      amountUsd: result.total,
      tokenAmount: result.quantity,
      priceUsd: fillPrice,
    })

    setPortfolioPulse(true)

    pushToast(
      `Sold ${formatQuantity(result.quantity)} $${selectedToken.symbol} for ${formatCurrency(result.total)}`,
      'error',
      'Sell Filled',
    )
  }

  return (
    <div className="h-[100svh] overflow-hidden bg-[var(--bg-base)] text-[var(--text-primary)]">
      <Navbar mode="memecoins" />

      <div
        className="pt-[76px]"
        style={{ height: `calc(100svh - ${NAV_HEIGHT}px)` }}
      >
        <div className="grid h-full min-h-0 grid-rows-[220px_minmax(0,1fr)] lg:grid-cols-[38%_62%] lg:grid-rows-1">
          <aside className="min-h-0 overflow-hidden border-b border-[var(--border)] lg:border-b-0 lg:border-r">
            <div className="flex h-full min-h-0 flex-col px-3 pb-3 pt-3 sm:px-4">
              <div className="glass-card rounded-2xl p-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold">Live Tokens</p>
                    <div className="mt-1 flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                      <span
                        className={`h-2 w-2 rounded-full ${
                          connectionState === 'live'
                            ? 'animate-pulse bg-[var(--accent-green)]'
                            : 'bg-[#ffaa00]'
                        }`}
                      />
                      <span>
                        {connectionState === 'live'
                          ? 'Connected'
                          : 'Fallback simulation'}
                      </span>
                    </div>
                  </div>

                  <label className="flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
                    <input
                      type="checkbox"
                      checked={newTokenAlertsEnabled}
                      onChange={(event) => setNewTokenAlertsEnabled(event.target.checked)}
                      className="h-3.5 w-3.5 accent-[var(--accent-cyan)]"
                    />
                    Alert
                  </label>
                </div>

                <div className="relative mt-3 grid grid-cols-3 rounded-lg border border-[var(--border)] bg-[rgba(255,255,255,0.02)] p-1">
                  {FEED_TABS.map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setActiveFeedTab(tab.key)}
                      className={`relative rounded-md px-2 py-1.5 text-xs font-medium ${
                        activeFeedTab === tab.key
                          ? 'text-[var(--text-primary)]'
                          : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      {tab.label}
                      {activeFeedTab === tab.key && (
                        <Motion.span
                          layoutId="meme-feed-tab-indicator"
                          className="absolute inset-x-2 bottom-0 h-[2px] rounded-full bg-[var(--accent-cyan)]"
                        />
                      )}
                    </button>
                  ))}
                </div>

                <input
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder="Search name or ticker"
                  className="mt-3 h-10 w-full rounded-lg border border-[var(--border)] bg-[rgba(255,255,255,0.02)] px-3 text-sm text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)]"
                />
              </div>

              <div
                ref={feedScrollRef}
                onMouseEnter={() => setFeedHovering(true)}
                onMouseLeave={() => setFeedHovering(false)}
                className="mt-3 min-h-0 flex-1 overflow-x-auto overflow-y-hidden pr-1 lg:overflow-y-auto lg:overflow-x-hidden"
              >
                <div className="flex h-full min-w-max gap-3 lg:block lg:min-w-0 lg:space-y-2">
                  <AnimatePresence initial={false}>
                    {filteredTokens.map((token) => (
                      <TokenCard
                        key={token.mint}
                        token={token}
                        selected={selectedMint === token.mint}
                        onSelect={setSelectedMint}
                        now={now}
                        solUsdPrice={solUsdPrice}
                      />
                    ))}
                  </AnimatePresence>
                </div>

                {filteredTokens.length === 0 && (
                  <div className="grid h-full place-items-center rounded-xl border border-dashed border-[var(--border)] text-sm text-[var(--text-secondary)]">
                    No tokens match this filter.
                  </div>
                )}
              </div>
            </div>
          </aside>

          <section className="flex min-h-0 flex-col overflow-hidden">
            <div className="min-h-0 flex-1 overflow-y-auto lg:overflow-hidden">
              <div className="flex h-full min-h-0 flex-col gap-3 px-3 pt-3 sm:px-4">
                <AnimatePresence>
                  {onboardingVisible && (
                    <Motion.div
                      initial={{ opacity: 0, y: -14 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -14 }}
                      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                      className="glass-card relative overflow-hidden rounded-2xl border-l-4 border-l-[#ffaa00] p-4"
                    >
                      <div className="absolute -right-10 -top-10 h-28 w-28 rounded-full bg-[radial-gradient(circle,rgba(255,170,0,0.28),transparent_70%)]" />

                      <div className="relative z-10">
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div>
                            <p className="text-base font-bold text-[var(--text-primary)]">
                              <span className="mr-2">⚡</span>
                              You&apos;re in the trenches.
                            </p>

                            <div className="mt-2 space-y-1 text-sm text-[var(--text-secondary)]">
                              <p>Tokens launch every few seconds. Catch them early or miss the pump.</p>
                              <p>Prices move on a bonding curve - buy pressure pushes price up instantly.</p>
                              <p>No limit orders here. You buy and sell at market price, right now.</p>
                            </div>

                            <span className="mt-3 inline-flex rounded-full border border-[rgba(255,170,0,0.35)] bg-[rgba(255,170,0,0.12)] px-2.5 py-1 text-[11px] font-medium text-[#ffd47f]">
                              ⚠ Simulated environment - not real money
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={handleDismissOnboarding}
                            className="text-sm font-semibold text-[#ffbf4d] transition-colors hover:text-[#ffd88d]"
                          >
                            Got it, let&apos;s trade →
                          </button>
                        </div>
                      </div>
                    </Motion.div>
                  )}
                </AnimatePresence>

                {!selectedToken ? (
                  <div className="meme-empty-grid glass-card relative flex min-h-[420px] flex-1 items-center justify-center overflow-hidden rounded-2xl border border-[var(--border)]">
                    <div className="meme-empty-particles absolute inset-0" />
                    <Motion.div
                      initial={{ opacity: 0.5, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 1.6, repeat: Infinity, repeatType: 'reverse' }}
                      className="relative text-center"
                    >
                      <p className="text-2xl font-semibold text-[rgba(240,240,240,0.72)]">
                        Select a token to start trading
                      </p>
                      <p className="mt-2 text-sm text-[var(--text-secondary)]">
                        New tokens are launching live on the left →
                      </p>
                    </Motion.div>
                  </div>
                ) : (
                  <>
                    <div className="glass-card rounded-2xl border border-[var(--border)] p-3 sm:p-4">
                      <div className="flex flex-wrap items-center gap-3">
                        <Avatar token={selectedToken} size={32} />

                        <div className="min-w-[120px]">
                          <p className="text-sm font-semibold text-[var(--text-primary)]">
                            {selectedToken.name}
                          </p>
                          <p className="text-xs text-[var(--text-secondary)]">${selectedToken.symbol}</p>
                        </div>

                        <span className="number-font rounded-full border border-[var(--border)] px-2 py-1 text-[11px] text-[var(--text-secondary)]">
                          {formatAge(selectedToken.timestamp, now)}
                        </span>

                        <div className="min-w-[200px] flex-1">
                          <div className="mb-1 flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
                            <span>Bonding curve</span>
                            <span className="number-font">{selectedToken.bondingProgress.toFixed(0)}%</span>
                          </div>
                          <div className="h-2 rounded-full bg-[rgba(255,255,255,0.07)]">
                            <div
                              className="h-full rounded-full transition-all duration-500"
                              style={{
                                width: `${selectedToken.bondingProgress}%`,
                                background:
                                  selectedToken.bondingProgress >= 80 ? '#ffaa00' : '#00ff88',
                              }}
                            />
                          </div>
                        </div>

                        {selectedToken.bondingProgress >= 100 ? (
                          <span className="rounded-full border border-[rgba(0,255,136,0.35)] bg-[rgba(0,255,136,0.15)] px-2 py-1 text-[11px] font-medium text-[var(--accent-green)]">
                            GRADUATED 🎓
                          </span>
                        ) : selectedToken.bondingProgress >= 80 ? (
                          <span className="rounded-full border border-[rgba(255,170,0,0.35)] bg-[rgba(255,170,0,0.16)] px-2 py-1 text-[11px] font-medium text-[#ffcb77]">
                            GRADUATING SOON
                          </span>
                        ) : null}
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-[var(--text-secondary)]">
                        <p className="number-font">
                          MC: {formatCompactCurrency(selectedToken.marketCapSol * solUsdPrice)}
                        </p>
                        <p>
                          Creator: {truncateAddress(selectedToken.creator, 4, 4)}
                        </p>
                      </div>
                    </div>

                    <div className="glass-card flex min-h-[300px] flex-1 flex-col overflow-hidden rounded-2xl border border-[var(--border)]">
                      <div className="flex items-center justify-between border-b border-[var(--border)] px-3 py-2">
                        <div className="flex items-center gap-2">
                          {CHART_INTERVALS.map((intervalOption) => (
                            <button
                              key={intervalOption.key}
                              type="button"
                              onClick={() => setActiveInterval(intervalOption.key)}
                              className={`rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${
                                activeInterval === intervalOption.key
                                  ? 'bg-[rgba(0,212,255,0.18)] text-[var(--text-primary)]'
                                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                              }`}
                            >
                              {intervalOption.key}
                            </button>
                          ))}
                        </div>

                        <p className="number-font text-xs text-[var(--text-secondary)]">
                          {formatCurrency(selectedPrice)}
                        </p>
                      </div>

                      <div className="min-h-0 flex-1">
                        <MemeCandleChart candles={candles} />
                      </div>
                    </div>

                    <div className="glass-card min-h-[170px] max-h-[220px] overflow-hidden rounded-2xl border border-[var(--border)]">
                      <div className="flex items-center justify-between border-b border-[var(--border)] px-3 py-2">
                        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--text-muted)]">
                          Trade Feed
                        </p>
                        <p className="number-font text-xs text-[var(--text-secondary)]">
                          {visibleTrades.length} recent
                        </p>
                      </div>

                      <div className="h-[calc(100%-37px)] overflow-y-auto p-2">
                        <AnimatePresence initial={false}>
                          {visibleTrades.slice(0, 28).map((trade) => (
                            <Motion.div
                              key={trade.id}
                              initial={{ opacity: 0, x: -20 }}
                              animate={{ opacity: 1, x: 0 }}
                              exit={{ opacity: 0, x: 14 }}
                              transition={{ duration: 0.22 }}
                              className="mb-2 grid grid-cols-[auto_1fr_auto_auto_auto] items-center gap-2 rounded-lg border border-[var(--border)] bg-[rgba(255,255,255,0.02)] px-2 py-1.5 text-xs"
                            >
                              <span
                                className={`rounded-full px-2 py-0.5 font-semibold ${
                                  trade.side === 'buy'
                                    ? 'bg-[rgba(0,255,136,0.18)] text-[var(--accent-green)]'
                                    : 'bg-[rgba(255,68,102,0.16)] text-[var(--red)]'
                                }`}
                              >
                                {trade.side.toUpperCase()}
                              </span>

                              <p className="truncate text-[var(--text-secondary)]">
                                {truncateAddress(trade.wallet, 4, 4)}
                              </p>

                              <p className="number-font text-right text-[var(--text-primary)]">
                                {formatCurrency(trade.amountUsd)}
                              </p>

                              <p className="number-font text-right text-[var(--text-secondary)]">
                                {formatQuantity(trade.tokenAmount)} tokens
                              </p>

                              <p className="number-font text-right text-[var(--text-secondary)]">
                                {formatTradeAgo(trade.timestamp, now)}
                              </p>
                            </Motion.div>
                          ))}
                        </AnimatePresence>

                        {visibleTrades.length === 0 && (
                          <p className="rounded-lg border border-dashed border-[var(--border)] px-3 py-4 text-center text-xs text-[var(--text-secondary)]">
                            Waiting for selected token trades...
                          </p>
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>

            <div className="shrink-0 space-y-3 px-3 pb-3 pt-2 sm:px-4 sm:pb-4">
              <div
                className={`glass-card rounded-xl border border-[var(--border)] px-3 py-2 text-sm transition-all ${
                  portfolioPulse ? 'shadow-[0_0_22px_rgba(0,255,136,0.26)]' : ''
                }`}
              >
                <p className="number-font text-[var(--text-secondary)]">
                  Cash: {formatCurrency(cash)} | Positions: {positionsCount} | Total P&L:{' '}
                  <span className={portfolioPnl >= 0 ? 'text-[var(--accent-green)]' : 'text-[var(--red)]'}>
                    {portfolioPnl >= 0 ? '+' : ''}
                    {formatCurrency(portfolioPnl)}
                  </span>
                </p>
              </div>

              <div className="glass-card rounded-2xl border border-[var(--border)] p-3 sm:p-4">
                <div className="grid gap-4 xl:grid-cols-2">
                  <div className="rounded-xl border border-[rgba(0,255,136,0.2)] bg-[rgba(0,255,136,0.04)] p-3">
                    <p className="text-sm font-semibold text-[var(--accent-green)]">
                      Buy {selectedToken ? `$${selectedToken.symbol}` : 'Token'}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-2">
                      {QUICK_BUY_AMOUNTS.map((amount) => (
                        <button
                          key={`quick-${amount}`}
                          type="button"
                          onClick={() => setBuyAmount(String(amount))}
                          className={`rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                            Number(buyAmount) === amount
                              ? 'border-[rgba(0,255,136,0.45)] bg-[rgba(0,255,136,0.2)] text-[var(--accent-green)]'
                              : 'border-[var(--border)] text-[var(--text-secondary)]'
                          }`}
                        >
                          ${amount}
                        </button>
                      ))}
                    </div>

                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={buyAmount}
                      onChange={(event) => setBuyAmount(event.target.value)}
                      className="number-font mt-3 h-11 w-full rounded-lg border border-[var(--border)] bg-[rgba(255,255,255,0.03)] px-3 text-lg text-[var(--text-primary)] outline-none"
                    />

                    <p className="number-font mt-2 text-xs text-[var(--text-secondary)]">
                      ≈ {formatQuantity(estimatedBuyTokens)} tokens
                    </p>

                    <p className="number-font mt-1 text-xs text-[var(--text-secondary)]">
                      Price impact: ~{buyImpactPercent.toFixed(2)}%
                    </p>

                    <button
                      type="button"
                      onClick={handleBuy}
                      disabled={!selectedToken}
                      className="mt-3 w-full rounded-xl bg-[var(--accent-green)] px-3 py-2.5 text-sm font-semibold text-[#05110a] transition-opacity disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Buy Now
                    </button>
                  </div>

                  <div className="rounded-xl border border-[rgba(255,68,102,0.22)] bg-[rgba(255,68,102,0.05)] p-3">
                    <p className="text-sm font-semibold text-[var(--red)]">
                      Sell {selectedToken ? `$${selectedToken.symbol}` : 'Token'}
                    </p>

                    <p className="number-font mt-2 text-xs text-[var(--text-secondary)]">
                      You hold: {formatQuantity(heldQuantity)} tokens
                    </p>

                    <div className="mt-3 flex flex-wrap gap-2">
                      {SELL_PERCENTAGES.map((percentage) => (
                        <button
                          key={`sell-${percentage}`}
                          type="button"
                          onClick={() => setSellPercent(percentage)}
                          className={`rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                            sellPercent === percentage
                              ? 'border-[rgba(255,68,102,0.48)] bg-[rgba(255,68,102,0.2)] text-[var(--red)]'
                              : 'border-[var(--border)] text-[var(--text-secondary)]'
                          }`}
                        >
                          {percentage}%
                        </button>
                      ))}
                    </div>

                    <p className="number-font mt-3 text-xs text-[var(--text-secondary)]">
                      ≈ {formatCurrency(estimatedSellReturn)} return estimate
                    </p>

                    <p className="number-font mt-1 text-xs text-[var(--text-secondary)]">
                      Price impact: ~{sellImpactPercent.toFixed(2)}%
                    </p>

                    <button
                      type="button"
                      onClick={handleSell}
                      disabled={!selectedToken || heldQuantity <= 0}
                      className="mt-3 w-full rounded-xl bg-[var(--red)] px-3 py-2.5 text-sm font-semibold text-[#20070d] transition-opacity disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Sell Now
                    </button>

                    {heldQuantity <= 0 && (
                      <p className="mt-2 text-xs text-[var(--text-secondary)]">
                        You don&apos;t hold this token.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}

export default MemecoinsPage
