import { useEffect, useRef, useState } from 'react'
import { appendPricePoint, generateHistoryFromPrice } from '../utils/randomWalk'

const FEED_LIMIT = 120

const FALLBACK_SEEDS = [
  ['LaserCat', 'LCAT'],
  ['MoonPeel', 'PEEL'],
  ['Pepe Radar', 'PRDR'],
  ['Nano Bonk', 'NBONK'],
  ['Turbo Bread', 'BREAD'],
  ['Pixel Goat', 'GOAT'],
  ['Wired Frog', 'WFRG'],
  ['Meme Spore', 'SPORE'],
  ['Chaos Duck', 'CDUCK'],
  ['Toast Coin', 'TOAST'],
  ['Rug Ninja', 'RNJA'],
  ['Sonic Shibe', 'SSHIB'],
  ['Panic Panda', 'PANDA'],
  ['Degen Mint', 'DMNT'],
  ['Warp Dog', 'WDOG'],
  ['Flare Fish', 'FFISH'],
  ['Candle Ape', 'CAPE'],
  ['Volt Frog', 'VFRG'],
  ['Nova Meme', 'NOVA'],
  ['Orbit Cat', 'OCAT'],
]

const CREATOR_PREFIXES = ['6Qf', '9Pc', '3Yk', '8Mv', '2Qa', '7TZ', '5Lp', '4Dx']

const clamp = (value, min, max) => Math.min(max, Math.max(min, value))

const randomBetween = (min, max) => min + Math.random() * (max - min)

const randomInt = (min, max) =>
  Math.floor(min + Math.random() * (max - min + 1))

const randomId = () =>
  `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`

const toHttpUri = (value) => {
  if (!value) {
    return ''
  }

  if (value.startsWith('ipfs://')) {
    return `https://ipfs.io/ipfs/${value.replace('ipfs://', '')}`
  }

  return value
}

const isImageUri = (value) =>
  /\.(png|jpg|jpeg|gif|webp|svg)$/iu.test(value)

const createWallet = () => {
  const start = CREATOR_PREFIXES[randomInt(0, CREATOR_PREFIXES.length - 1)]
  const middle = Math.random().toString(36).slice(2, 10)
  const end = Math.random().toString(36).slice(2, 7)
  return `${start}${middle}${end}`
}

const createTrade = (side) => ({
  id: randomId(),
  side,
  amountUsd: randomBetween(8, 2600),
  wallet: createWallet(),
  timestamp: Date.now(),
})

const seedHistory = (priceUsd) =>
  generateHistoryFromPrice(priceUsd, priceUsd, 24).map((point) => ({
    ...point,
    t: Date.now() - (24 - point.index) * 3000,
  }))

const buildToken = ({
  name,
  symbol,
  mint,
  uri,
  image,
  creator,
  createdAt,
  bondingProgress,
  priceSol,
  supply,
  marketCapUsd,
  solUsdPrice,
}) => {
  const usdPrice = priceSol * solUsdPrice
  const initialMarketCap = marketCapUsd ?? supply * usdPrice

  return {
    id: mint,
    mint,
    name,
    symbol,
    uri,
    image,
    creator,
    createdAt,
    bondingProgress,
    priceSol,
    priceUsd: usdPrice,
    referencePriceUsd: usdPrice,
    marketCapUsd: Math.max(500, initialMarketCap),
    supply,
    tradeScore: randomBetween(2, 10),
    activityDots: Array.from({ length: 8 }, (_, index) =>
      index % 3 === 0 ? 'sell' : 'buy',
    ),
    trades: [createTrade('buy'), createTrade('sell'), createTrade('buy')],
    history: seedHistory(usdPrice),
    lastUpdated: Date.now(),
  }
}

const createMockToken = (seed, solUsdPrice, createdAt = Date.now()) => {
  const [seedName, seedSymbol] = seed
  const unique = Math.random().toString(36).slice(2, 7).toUpperCase()
  const name = `${seedName}`
  const symbol = `${seedSymbol}${unique.slice(0, 1)}`
  const mint = `mock-${randomId()}`
  const bondingProgress = randomBetween(8, 78)
  const supply = randomInt(50_000_000, 1_500_000_000)
  const priceSol = randomBetween(0.0000015, 0.000095)

  return buildToken({
    name,
    symbol,
    mint,
    uri: '',
    image: '',
    creator: createWallet(),
    createdAt,
    bondingProgress,
    priceSol,
    supply,
    solUsdPrice,
  })
}

const createFallbackPool = (solUsdPrice) =>
  FALLBACK_SEEDS.map((seed, index) =>
    createMockToken(seed, solUsdPrice, Date.now() - index * 18000),
  )

const parsePumpTokenEvent = (payload, solUsdPrice) => {
  const source = payload?.data ?? payload

  if (!source || !source.mint || !source.symbol) {
    return null
  }

  const symbol = String(source.symbol).toUpperCase().slice(0, 8)
  const name = source.name ? String(source.name).slice(0, 28) : symbol
  const mint = String(source.mint)
  const uri = toHttpUri(source.uri || '')
  const imageCandidate = toHttpUri(source.image || '')
  const image = isImageUri(imageCandidate) ? imageCandidate : ''
  const creator = source.creator ? String(source.creator) : createWallet()
  const createdAt = source.timestamp
    ? Number(source.timestamp)
    : Date.now()

  const rawBonding = Number(
    source.bondingCurveProgress ?? source.bondingProgress ?? source.bondingCurve,
  )

  const bondingProgress = Number.isFinite(rawBonding)
    ? clamp(rawBonding, 0, 100)
    : randomBetween(5, 36)

  const directPriceSol = Number(source.priceInSol)
  const directPriceUsd = Number(source.price)

  let priceSol = Number.isFinite(directPriceSol)
    ? directPriceSol
    : randomBetween(0.000001, 0.00012)

  if (!Number.isFinite(directPriceSol) && Number.isFinite(directPriceUsd) && solUsdPrice > 0) {
    priceSol = directPriceUsd / solUsdPrice
  }

  const supply = Number.isFinite(Number(source.totalSupply))
    ? Number(source.totalSupply)
    : randomInt(50_000_000, 2_000_000_000)

  const marketCapUsd = Number(source.marketCapUsd)

  return buildToken({
    name,
    symbol,
    mint,
    uri,
    image,
    creator,
    createdAt,
    bondingProgress,
    priceSol,
    supply,
    marketCapUsd: Number.isFinite(marketCapUsd) ? marketCapUsd : undefined,
    solUsdPrice,
  })
}

const evolveToken = (token, solUsdPrice) => {
  const swing = 1 + (Math.random() - 0.5) * randomBetween(0.18, 0.52)
  const nextPriceSol = Math.max(token.priceSol * swing, 0.0000000008)
  const nextPriceUsd = nextPriceSol * solUsdPrice

  const progressBoost = randomBetween(0.15, 2.4)
  const nextBonding = clamp(token.bondingProgress + progressBoost, 0, 100)

  let nextDots = [...token.activityDots]
  let nextTrades = [...token.trades]
  let nextScore = Math.max(0, token.tradeScore * 0.9)

  const tradeBursts = randomInt(1, 4)

  for (let index = 0; index < tradeBursts; index += 1) {
    if (Math.random() > 0.75) {
      continue
    }

    const side = Math.random() > 0.42 ? 'buy' : 'sell'
    const trade = createTrade(side)

    nextTrades = [trade, ...nextTrades].slice(0, 36)
    nextDots = [side, ...nextDots].slice(0, 10)
    nextScore += side === 'buy' ? randomBetween(1.2, 2.9) : randomBetween(0.7, 1.9)
  }

  const nextMarketCap = Math.max(500, token.supply * nextPriceUsd)

  return {
    ...token,
    bondingProgress: nextBonding,
    priceSol: nextPriceSol,
    priceUsd: nextPriceUsd,
    changePct:
      ((nextPriceUsd - token.referencePriceUsd) / token.referencePriceUsd) * 100,
    marketCapUsd: nextMarketCap,
    tradeScore: nextScore,
    activityDots: nextDots,
    trades: nextTrades,
    history: appendPricePoint(token.history, nextPriceUsd, 120),
    lastUpdated: Date.now(),
  }
}

const resolveImageFromMetadata = async (uri) => {
  const normalizedUri = toHttpUri(uri)

  if (!normalizedUri) {
    return ''
  }

  if (isImageUri(normalizedUri)) {
    return normalizedUri
  }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 3000)

  try {
    const response = await fetch(normalizedUri, { signal: controller.signal })

    if (!response.ok) {
      return ''
    }

    const payload = await response.json()

    if (!payload || !payload.image) {
      return ''
    }

    const imageUri = toHttpUri(String(payload.image))
    return imageUri
  } catch {
    return ''
  } finally {
    clearTimeout(timer)
  }
}

const useMemecoinFeed = (solUsdPrice = 145) => {
  const [tokens, setTokens] = useState([])
  const [mode, setMode] = useState('connecting')
  const [lastSocketEventAt, setLastSocketEventAt] = useState(0)

  const solPriceRef = useRef(solUsdPrice)
  const lastSocketEventRef = useRef(0)
  const pendingImageLookups = useRef(new Set())

  useEffect(() => {
    solPriceRef.current = solUsdPrice
  }, [solUsdPrice])

  useEffect(() => {
    let socket
    let fallbackTimer

    const activateFallback = () => {
      setMode('fallback')
      setTokens((previous) =>
        previous.length > 0 ? previous : createFallbackPool(solPriceRef.current),
      )
    }

    try {
      socket = new WebSocket('wss://pumpportal.fun/api/data')
    } catch {
      activateFallback()
      return undefined
    }

    socket.onopen = () => {
      setMode('live')

      socket.send(JSON.stringify({ method: 'subscribeNewToken' }))

      fallbackTimer = window.setTimeout(() => {
        if (Date.now() - lastSocketEventRef.current > 8000) {
          activateFallback()
        }
      }, 9000)
    }

    socket.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data)
        const token = parsePumpTokenEvent(payload, solPriceRef.current)

        if (!token) {
          return
        }

  const eventTime = Date.now()
  lastSocketEventRef.current = eventTime
  setLastSocketEventAt(eventTime)
        setMode('live')

        setTokens((previous) => {
          const withoutDuplicate = previous.filter((item) => item.id !== token.id)
          return [token, ...withoutDuplicate].slice(0, FEED_LIMIT)
        })
      } catch {
        // Ignore malformed payloads and keep the stream running.
      }
    }

    socket.onerror = () => {
      activateFallback()
    }

    socket.onclose = () => {
      activateFallback()
    }

    return () => {
      if (fallbackTimer) {
        clearTimeout(fallbackTimer)
      }

      socket.close()
    }
  }, [])

  useEffect(() => {
    const timer = setInterval(() => {
      setTokens((previous) => {
        const source = previous.length > 0 ? previous : createFallbackPool(solPriceRef.current)

        const updated = source.map((token) => evolveToken(token, solPriceRef.current))

        const shouldInsertNew = mode === 'fallback' ? Math.random() > 0.45 : Math.random() > 0.84

        if (shouldInsertNew) {
          const seed = FALLBACK_SEEDS[randomInt(0, FALLBACK_SEEDS.length - 1)]
          updated.unshift(createMockToken(seed, solPriceRef.current))
        }

        return updated.slice(0, FEED_LIMIT)
      })
    }, 2500)

    return () => clearInterval(timer)
  }, [mode])

  useEffect(() => {
    const unresolved = tokens
      .filter(
        (token) =>
          token.uri && !token.image && !pendingImageLookups.current.has(token.id),
      )
      .slice(0, 4)

    unresolved.forEach((token) => {
      pendingImageLookups.current.add(token.id)

      resolveImageFromMetadata(token.uri)
        .then((resolvedImage) => {
          if (!resolvedImage) {
            return
          }

          setTokens((previous) =>
            previous.map((item) =>
              item.id === token.id ? { ...item, image: resolvedImage } : item,
            ),
          )
        })
        .finally(() => {
          pendingImageLookups.current.delete(token.id)
        })
    })
  }, [tokens])

  return {
    tokens,
    mode,
    lastSocketEventAt,
  }
}

export default useMemecoinFeed
