import { useEffect, useMemo, useState } from 'react'
import { randomWalkPrice } from '../utils/randomWalk'

const MARKET_TABS = {
  stocks: 'Stocks',
  crypto: 'Crypto',
  memecoins: 'Memecoins',
  futures: 'Futures',
}

const ASSET_GROUPS = {
  stocks: [
    {
      id: 'AAPL',
      symbol: 'AAPL',
      name: 'Apple Inc.',
      basePrice: 182,
      type: 'simulated',
      tab: 'stocks',
      volatility: 0.018,
      maxDrift: 0.28,
    },
    {
      id: 'TSLA',
      symbol: 'TSLA',
      name: 'Tesla',
      basePrice: 240,
      type: 'simulated',
      tab: 'stocks',
      volatility: 0.024,
      maxDrift: 0.34,
    },
    {
      id: 'NVDA',
      symbol: 'NVDA',
      name: 'NVIDIA',
      basePrice: 480,
      type: 'simulated',
      tab: 'stocks',
      volatility: 0.022,
      maxDrift: 0.32,
    },
    {
      id: 'AMZN',
      symbol: 'AMZN',
      name: 'Amazon',
      basePrice: 178,
      type: 'simulated',
      tab: 'stocks',
      volatility: 0.016,
      maxDrift: 0.26,
    },
    {
      id: 'MSFT',
      symbol: 'MSFT',
      name: 'Microsoft',
      basePrice: 378,
      type: 'simulated',
      tab: 'stocks',
      volatility: 0.015,
      maxDrift: 0.24,
    },
    {
      id: 'GOOGL',
      symbol: 'GOOGL',
      name: 'Alphabet',
      basePrice: 165,
      type: 'simulated',
      tab: 'stocks',
      volatility: 0.016,
      maxDrift: 0.25,
    },
  ],
  crypto: [
    {
      id: 'BTC',
      symbol: 'BTC',
      name: 'Bitcoin',
      basePrice: 68000,
      type: 'live',
      tab: 'crypto',
      binanceSymbol: 'BTCUSDT',
    },
    {
      id: 'ETH',
      symbol: 'ETH',
      name: 'Ethereum',
      basePrice: 3200,
      type: 'live',
      tab: 'crypto',
      binanceSymbol: 'ETHUSDT',
    },
    {
      id: 'SOL',
      symbol: 'SOL',
      name: 'Solana',
      basePrice: 145,
      type: 'live',
      tab: 'crypto',
      binanceSymbol: 'SOLUSDT',
    },
    {
      id: 'BNB',
      symbol: 'BNB',
      name: 'BNB',
      basePrice: 580,
      type: 'live',
      tab: 'crypto',
      binanceSymbol: 'BNBUSDT',
    },
  ],
  memecoins: [],
  futures: [
    {
      id: 'GOLD',
      symbol: 'GOLD',
      name: 'Gold',
      basePrice: 2050,
      type: 'simulated',
      tab: 'futures',
      volatility: 0.01,
      maxDrift: 0.16,
    },
    {
      id: 'OIL',
      symbol: 'OIL',
      name: 'Oil',
      basePrice: 78,
      type: 'simulated',
      tab: 'futures',
      volatility: 0.022,
      maxDrift: 0.2,
    },
    {
      id: 'SP500',
      symbol: 'SPX',
      name: 'S&P500',
      basePrice: 5200,
      type: 'simulated',
      tab: 'futures',
      volatility: 0.009,
      maxDrift: 0.14,
    },
    {
      id: 'NASDAQ',
      symbol: 'NDX',
      name: 'Nasdaq',
      basePrice: 18400,
      type: 'simulated',
      tab: 'futures',
      volatility: 0.011,
      maxDrift: 0.15,
    },
    {
      id: 'BTCPERP',
      symbol: 'BTC-PERP',
      name: 'BTC Perp',
      basePrice: 68000,
      type: 'live',
      tab: 'futures',
      binanceSymbol: 'BTCUSDT',
    },
    {
      id: 'ETHPERP',
      symbol: 'ETH-PERP',
      name: 'ETH Perp',
      basePrice: 3200,
      type: 'live',
      tab: 'futures',
      binanceSymbol: 'ETHUSDT',
    },
  ],
}

const TICKER_IDS = ['BTC', 'ETH', 'SOL', 'AAPL', 'TSLA', 'NVDA', 'GOLD', 'OIL']

export const ALL_ASSETS = Object.values(ASSET_GROUPS).flat()

const LIVE_ASSETS = ALL_ASSETS.filter((asset) => asset.type === 'live')
const SIMULATED_ASSETS = ALL_ASSETS.filter((asset) => asset.type === 'simulated')

const initialPriceMap = ALL_ASSETS.reduce((accumulator, asset) => {
  accumulator[asset.id] = {
    id: asset.id,
    symbol: asset.symbol,
    name: asset.name,
    tab: asset.tab,
    price: asset.basePrice,
    changePct: 0,
    lastUpdated: Date.now(),
  }

  return accumulator
}, {})

const usePriceFeed = () => {
  const [prices, setPrices] = useState(initialPriceMap)

  useEffect(() => {
    const updateSimulated = () => {
      setPrices((previous) => {
        const next = { ...previous }
        let hasUpdates = false

        SIMULATED_ASSETS.forEach((asset) => {
          const current = previous[asset.id]

          if (!current) {
            return
          }

          const nextPrice = randomWalkPrice(
            current.price,
            asset.basePrice,
            asset.volatility,
            asset.maxDrift,
          )

          if (Math.abs(nextPrice - current.price) < 0.0000001) {
            return
          }

          next[asset.id] = {
            ...current,
            price: nextPrice,
            changePct: ((nextPrice - asset.basePrice) / asset.basePrice) * 100,
            lastUpdated: Date.now(),
          }

          hasUpdates = true
        })

        return hasUpdates ? next : previous
      })
    }

    updateSimulated()
    const timer = setInterval(updateSimulated, 3000)

    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    let isActive = true

    const fetchLiveMarkets = async () => {
      try {
        const [priceResponse, statsResponse] = await Promise.all([
          fetch('https://api.binance.com/api/v3/ticker/price'),
          fetch('https://api.binance.com/api/v3/ticker/24hr'),
        ])

        if (!priceResponse.ok || !statsResponse.ok) {
          throw new Error('Failed to fetch Binance market data')
        }

        const [pricePayload, statsPayload] = await Promise.all([
          priceResponse.json(),
          statsResponse.json(),
        ])

        if (!isActive) {
          return
        }

        const priceMap = pricePayload.reduce((accumulator, pair) => {
          accumulator[pair.symbol] = Number(pair.price)
          return accumulator
        }, {})

        const changeMap = statsPayload.reduce((accumulator, pair) => {
          accumulator[pair.symbol] = Number(pair.priceChangePercent)
          return accumulator
        }, {})

        setPrices((previous) => {
          const next = { ...previous }
          let hasUpdates = false

          LIVE_ASSETS.forEach((asset) => {
            const livePrice = priceMap[asset.binanceSymbol]

            if (!Number.isFinite(livePrice)) {
              return
            }

            const liveChange = changeMap[asset.binanceSymbol]
            const nextChange = Number.isFinite(liveChange)
              ? liveChange
              : ((livePrice - asset.basePrice) / asset.basePrice) * 100

            const current = previous[asset.id]

            if (!current) {
              return
            }

            if (
              Math.abs(livePrice - current.price) < 0.0000001 &&
              Math.abs(nextChange - current.changePct) < 0.0000001
            ) {
              return
            }

            next[asset.id] = {
              ...current,
              price: livePrice,
              changePct: nextChange,
              lastUpdated: Date.now(),
            }

            hasUpdates = true
          })

          return hasUpdates ? next : previous
        })
      } catch {
        // Keep prior values when Binance is unavailable.
      }
    }

    fetchLiveMarkets()
    const timer = setInterval(fetchLiveMarkets, 10000)

    return () => {
      isActive = false
      clearInterval(timer)
    }
  }, [])

  const tickerItems = useMemo(
    () => TICKER_IDS.map((id) => prices[id]).filter(Boolean),
    [prices],
  )

  return {
    prices,
    assetsByCategory: ASSET_GROUPS,
    marketTabs: MARKET_TABS,
    tickerItems,
  }
}

export default usePriceFeed
