import { useEffect, useMemo, useRef, useState } from 'react'
import { randomWalkPrice } from '../utils/randomWalk'

const MARKET_TABS = {
  stocks: 'Stocks',
  crypto: 'Crypto',
  memecoins: 'Memecoins',
  futures: 'Futures',
}

const ASSET_GROUPS = {
  stocks: [
    { symbol: 'AAPL', name: 'Apple', basePrice: 182, type: 'simulated' },
    { symbol: 'TSLA', name: 'Tesla', basePrice: 240, type: 'simulated' },
    { symbol: 'NVDA', name: 'NVIDIA', basePrice: 480, type: 'simulated' },
    { symbol: 'AMZN', name: 'Amazon', basePrice: 178, type: 'simulated' },
  ],
  crypto: [
    {
      symbol: 'BTC',
      name: 'Bitcoin',
      basePrice: 68000,
      type: 'live',
      binanceSymbol: 'BTCUSDT',
    },
    {
      symbol: 'ETH',
      name: 'Ethereum',
      basePrice: 3200,
      type: 'live',
      binanceSymbol: 'ETHUSDT',
    },
    {
      symbol: 'SOL',
      name: 'Solana',
      basePrice: 145,
      type: 'live',
      binanceSymbol: 'SOLUSDT',
    },
    {
      symbol: 'BNB',
      name: 'BNB',
      basePrice: 580,
      type: 'live',
      binanceSymbol: 'BNBUSDT',
    },
  ],
  memecoins: [
    {
      symbol: 'DOGE',
      name: 'Dogecoin',
      basePrice: 0.17,
      type: 'live',
      binanceSymbol: 'DOGEUSDT',
    },
    {
      symbol: 'SHIB',
      name: 'Shiba Inu',
      basePrice: 0.000027,
      type: 'live',
      binanceSymbol: 'SHIBUSDT',
    },
    {
      symbol: 'PEPE',
      name: 'Pepe',
      basePrice: 0.000008,
      type: 'live',
      binanceSymbol: 'PEPEUSDT',
    },
    {
      symbol: 'WIF',
      name: 'dogwifhat',
      basePrice: 2.6,
      type: 'live',
      binanceSymbol: 'WIFUSDT',
    },
  ],
  futures: [
    { symbol: 'GOLD', name: 'Gold', basePrice: 2050, type: 'simulated' },
    { symbol: 'OIL', name: 'Oil', basePrice: 78, type: 'simulated' },
    {
      symbol: 'SP500',
      name: 'S&P 500',
      basePrice: 5200,
      type: 'simulated',
    },
    {
      symbol: 'NASDAQ',
      name: 'Nasdaq',
      basePrice: 18400,
      type: 'simulated',
    },
  ],
}

const TICKER_SYMBOLS = [
  'BTC',
  'ETH',
  'SOL',
  'BNB',
  'DOGE',
  'AAPL',
  'TSLA',
  'NVDA',
  'GOLD',
  'OIL',
]

export const ALL_ASSETS = Object.values(ASSET_GROUPS).flat()

const LIVE_ASSETS = ALL_ASSETS.filter((asset) => asset.type === 'live')
const SIMULATED_ASSETS = ALL_ASSETS.filter((asset) => asset.type === 'simulated')

const initialPriceMap = ALL_ASSETS.reduce((accumulator, asset) => {
  accumulator[asset.symbol] = {
    ...asset,
    price: asset.basePrice,
    changePct: 0,
    lastUpdated: Date.now(),
  }

  return accumulator
}, {})

const usePriceFeed = () => {
  const [prices, setPrices] = useState(initialPriceMap)
  const liveBasePrices = useRef(
    LIVE_ASSETS.reduce((accumulator, asset) => {
      accumulator[asset.symbol] = asset.basePrice
      return accumulator
    }, {}),
  )

  useEffect(() => {
    const updateSimulated = () => {
      setPrices((previous) => {
        const next = { ...previous }

        SIMULATED_ASSETS.forEach((asset) => {
          const current = previous[asset.symbol]
          const nextPrice = randomWalkPrice(
            current.price,
            asset.basePrice,
            0.002,
            0.05,
          )

          next[asset.symbol] = {
            ...current,
            price: nextPrice,
            changePct: ((nextPrice - asset.basePrice) / asset.basePrice) * 100,
            lastUpdated: Date.now(),
          }
        })

        return next
      })
    }

    const timer = setInterval(updateSimulated, 3000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    let isActive = true

    const fetchBinancePrices = async () => {
      try {
        const response = await fetch('https://api.binance.com/api/v3/ticker/price')

        if (!response.ok) {
          throw new Error('Binance response failed')
        }

        const payload = await response.json()
        const mapped = payload.reduce((accumulator, pair) => {
          accumulator[pair.symbol] = Number(pair.price)
          return accumulator
        }, {})

        if (!isActive) {
          return
        }

        setPrices((previous) => {
          const next = { ...previous }

          LIVE_ASSETS.forEach((asset) => {
            const livePrice = mapped[asset.binanceSymbol]

            if (!livePrice) {
              return
            }

            if (!liveBasePrices.current[asset.symbol]) {
              liveBasePrices.current[asset.symbol] = livePrice
            }

            const basePrice = liveBasePrices.current[asset.symbol]

            next[asset.symbol] = {
              ...previous[asset.symbol],
              price: livePrice,
              basePrice,
              changePct: ((livePrice - basePrice) / basePrice) * 100,
              lastUpdated: Date.now(),
            }
          })

          return next
        })
      } catch {
        // The demo keeps prior prices if Binance is temporarily unreachable.
      }
    }

    fetchBinancePrices()
    const timer = setInterval(fetchBinancePrices, 10000)

    return () => {
      isActive = false
      clearInterval(timer)
    }
  }, [])

  const tickerItems = useMemo(
    () => TICKER_SYMBOLS.map((symbol) => prices[symbol]).filter(Boolean),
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
