import { AnimatePresence, motion as Motion } from 'framer-motion'
import { FiBookOpen } from 'react-icons/fi'
import { useEffect, useMemo, useState } from 'react'
import { usePortfolio } from '../../context/PortfolioContext'
import useMemecoinFeed from '../../hooks/useMemecoinFeed'
import { generateHistoryFromPrice } from '../../utils/randomWalk'
import AssetList from './AssetList'
import OrderHistory from './OrderHistory'
import OrderPanel from './OrderPanel'
import PortfolioPanel from './PortfolioPanel'
import PriceChart from './PriceChart'

const TAB_ORDER = ['stocks', 'crypto', 'memecoins', 'futures']

const ONBOARDING_STORAGE_PREFIX = 'nexvora-dashboard-onboarding-'

const ONBOARDING_CONTENT = {
  stocks: {
    accent: 'var(--accent-cyan)',
    headline: 'How Stock Trading Works',
    bullets: [
      'Buy shares at market price and own them outright.',
      'Sell anytime to realize your profit or cut your loss.',
      'Use limit orders to set your target price in advance.',
    ],
  },
  crypto: {
    accent: 'var(--accent-green)',
    headline: 'How Crypto Spot Trading Works',
    bullets: [
      'Buy crypto at current market price and own it directly.',
      'Markets run 24/7 and prices update in real time.',
      'Use limit orders to buy dips or sell into target rallies.',
    ],
  },
  memecoins: {
    accent: '#ffaa00',
    headline: 'How Memecoin Trading Works',
    bullets: [
      'New tokens launch every few seconds. Speed matters.',
      'Volatility is extreme, with very fast upside and downside.',
      'No limit orders: all buys and sells execute at market.',
      'Tokens can spike as bonding curve progress nears graduation.',
    ],
  },
  futures: {
    accent: '#00d4ff',
    headline: 'How Futures Trading Works',
    bullets: [
      'Go long if you expect price to rise, short if you expect a drop.',
      'Leverage amplifies both gains and losses on your margin.',
      'You hold a contract, not the underlying asset.',
      'If price crosses liquidation, the position closes automatically.',
    ],
  },
}

const getInitialDismissedState = () => {
  const defaults = TAB_ORDER.reduce((accumulator, tab) => {
    accumulator[tab] = false
    return accumulator
  }, {})

  if (typeof window === 'undefined') {
    return defaults
  }

  return TAB_ORDER.reduce((accumulator, tab) => {
    accumulator[tab] =
      window.localStorage.getItem(`${ONBOARDING_STORAGE_PREFIX}${tab}`) === '1'

    return accumulator
  }, defaults)
}

const OnboardingBanner = ({ tab, onDismiss }) => {
  const config = ONBOARDING_CONTENT[tab]

  return (
    <Motion.div
      initial={{ opacity: 0, y: -16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -16 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className="glass-card relative overflow-hidden rounded-2xl border-l-4 px-4 py-4"
      style={{ borderLeftColor: config.accent }}
    >
      <div className="absolute right-0 top-0 h-28 w-28 rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.11),transparent_70%)]" />

      <div className="relative z-10">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span
                className="grid h-8 w-8 place-items-center rounded-lg border"
                style={{
                  borderColor: `${config.accent}66`,
                  color: config.accent,
                  background: `${config.accent}1f`,
                }}
              >
                <FiBookOpen />
              </span>
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                {config.headline}
              </p>
            </div>

            <ul className="mt-3 space-y-1 text-sm text-[var(--text-secondary)]">
              {config.bullets.map((bullet) => (
                <li key={bullet}>- {bullet}</li>
              ))}
            </ul>
          </div>

          <button
            type="button"
            onClick={() => onDismiss(tab)}
            className="rounded-lg border border-[var(--border)] bg-[rgba(255,255,255,0.04)] px-3 py-2 text-xs font-semibold uppercase tracking-[0.08em] text-[var(--text-primary)] transition-colors hover:bg-[rgba(255,255,255,0.08)]"
          >
            Got it
          </button>
        </div>
      </div>
    </Motion.div>
  )
}

const TradingDashboard = ({ assetsByCategory, marketTabs, prices }) => {
  const [activeTab, setActiveTab] = useState('stocks')
  const [selectedByTab, setSelectedByTab] = useState(() => ({
    stocks: assetsByCategory.stocks[0]?.id,
    crypto: assetsByCategory.crypto[0]?.id,
    futures: assetsByCategory.futures[0]?.id,
  }))
  const [memecoinFilter, setMemecoinFilter] = useState('new')
  const [selectedMemecoinId, setSelectedMemecoinId] = useState('')
  const [futuresQuickAction, setFuturesQuickAction] = useState(null)
  const [dismissedOnboarding, setDismissedOnboarding] = useState(
    getInitialDismissedState,
  )

  const solUsdPrice = prices.SOL?.price ?? 145

  const { tokens: memecoinTokens, mode: memecoinMode } = useMemecoinFeed(solUsdPrice)
  const { processLimitOrders, syncFuturesPrices } = usePortfolio()

  const staticAssetMap = useMemo(
    () =>
      [...assetsByCategory.stocks, ...assetsByCategory.crypto, ...assetsByCategory.futures].reduce(
        (accumulator, asset) => {
          accumulator[asset.id] = asset
          return accumulator
        },
        {},
      ),
    [assetsByCategory],
  )

  const memecoinPriceMap = useMemo(
    () =>
      memecoinTokens.reduce((accumulator, token) => {
        accumulator[token.id] = {
          id: token.id,
          symbol: token.symbol,
          name: token.name,
          tab: 'memecoins',
          price: token.priceUsd,
          changePct: token.changePct ?? 0,
          lastUpdated: token.lastUpdated,
        }

        return accumulator
      }, {}),
    [memecoinTokens],
  )

  const allPrices = useMemo(
    () => ({
      ...prices,
      ...memecoinPriceMap,
    }),
    [prices, memecoinPriceMap],
  )

  const filteredMemecoins = useMemo(() => {
    if (memecoinFilter === 'trending') {
      return [...memecoinTokens].sort((first, second) => second.tradeScore - first.tradeScore)
    }

    if (memecoinFilter === 'graduating') {
      return [...memecoinTokens]
        .filter((token) => token.bondingProgress >= 80)
        .sort((first, second) => second.bondingProgress - first.bondingProgress)
    }

    return [...memecoinTokens].sort((first, second) => second.createdAt - first.createdAt)
  }, [memecoinFilter, memecoinTokens])

  const resolvedMemecoinId = filteredMemecoins.some(
    (token) => token.id === selectedMemecoinId,
  )
    ? selectedMemecoinId
    : filteredMemecoins[0]?.id ?? ''

  const selectedMemecoin =
    memecoinTokens.find((token) => token.id === resolvedMemecoinId) ?? null

  const resolvedSelectedByTab = useMemo(
    () => ({
      stocks: selectedByTab.stocks ?? assetsByCategory.stocks[0]?.id,
      crypto: selectedByTab.crypto ?? assetsByCategory.crypto[0]?.id,
      futures: selectedByTab.futures ?? assetsByCategory.futures[0]?.id,
    }),
    [selectedByTab, assetsByCategory],
  )

  const selectedStaticAsset = useMemo(
    () =>
      activeTab !== 'memecoins'
        ? staticAssetMap[resolvedSelectedByTab[activeTab]] ?? assetsByCategory[activeTab][0]
        : null,
    [activeTab, staticAssetMap, resolvedSelectedByTab, assetsByCategory],
  )

  const selectedAsset = useMemo(
    () =>
      activeTab === 'memecoins'
        ? selectedMemecoin
          ? {
              id: selectedMemecoin.id,
              symbol: selectedMemecoin.symbol,
              name: selectedMemecoin.name,
              tab: 'memecoins',
            }
          : null
        : selectedStaticAsset,
    [activeTab, selectedMemecoin, selectedStaticAsset],
  )

  const selectedPrice = selectedAsset
    ? allPrices[selectedAsset.id]?.price ?? 0
    : 0

  const selectedChangePct = selectedAsset
    ? allPrices[selectedAsset.id]?.changePct ?? 0
    : 0

  const chartData = useMemo(() => {
    if (activeTab === 'memecoins') {
      return selectedMemecoin?.history ?? []
    }

    if (!selectedAsset) {
      return []
    }

    const basePrice = selectedAsset.basePrice ?? selectedPrice
    return generateHistoryFromPrice(selectedPrice, basePrice, 45)
  }, [activeTab, selectedAsset, selectedMemecoin, selectedPrice])

  useEffect(() => {
    processLimitOrders(allPrices)
    syncFuturesPrices(allPrices)
  }, [allPrices, processLimitOrders, syncFuturesPrices])

  const handleDismissOnboarding = (tab) => {
    setDismissedOnboarding((previous) => ({
      ...previous,
      [tab]: true,
    }))

    window.localStorage.setItem(`${ONBOARDING_STORAGE_PREFIX}${tab}`, '1')
  }

  return (
    <Motion.div
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
      viewport={{ once: true }}
      className="mx-auto w-full max-w-[1320px]"
    >
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-4xl font-bold tracking-tight text-[var(--text-primary)]">
            Trading Dashboard
          </h2>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            Simulated execution only. No real funds, no live account access.
          </p>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[28%_44%_28%]">
        <div>
          <AssetList
            activeTab={activeTab}
            onTabChange={setActiveTab}
            assetsByCategory={assetsByCategory}
            marketTabs={marketTabs}
            prices={allPrices}
            selectedAssetId={selectedAsset?.id}
            onSelectAsset={(assetId) => {
              setSelectedByTab((previous) => ({
                ...previous,
                [activeTab]: assetId,
              }))
            }}
            memecoins={filteredMemecoins}
            memecoinMode={memecoinMode}
            memecoinFilter={memecoinFilter}
            onMemecoinFilterChange={setMemecoinFilter}
            selectedMemecoinId={resolvedMemecoinId}
            onSelectMemecoin={setSelectedMemecoinId}
            onFuturesQuickAction={(assetId, side) => {
              setActiveTab('futures')
              setSelectedByTab((previous) => ({
                ...previous,
                futures: assetId,
              }))
              setFuturesQuickAction({
                side,
                requestedAt: Date.now(),
              })
            }}
          />
        </div>

        <div className="space-y-4">
          <AnimatePresence mode="wait">
            {!dismissedOnboarding[activeTab] && (
              <OnboardingBanner
                key={activeTab}
                tab={activeTab}
                onDismiss={handleDismissOnboarding}
              />
            )}
          </AnimatePresence>

          <PriceChart
            activeTab={activeTab}
            selectedAsset={selectedAsset}
            currentPrice={selectedPrice}
            changePct={selectedChangePct}
            chartData={chartData}
            memecoinToken={selectedMemecoin}
          />

          <OrderPanel
            key={`${activeTab}-${selectedAsset?.id ?? 'none'}-${futuresQuickAction?.requestedAt ?? 0}`}
            activeTab={activeTab}
            selectedAsset={selectedAsset}
            selectedMemecoin={selectedMemecoin}
            currentPrice={selectedPrice}
            allPrices={allPrices}
            futuresQuickAction={futuresQuickAction}
          />
        </div>

        <div className="space-y-4">
          <PortfolioPanel prices={allPrices} />
          <OrderHistory />
        </div>
      </div>
    </Motion.div>
  )
}

export default TradingDashboard
