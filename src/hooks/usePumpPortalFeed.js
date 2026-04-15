import { useCallback, useEffect, useRef, useState } from 'react'

const WS_URL = 'wss://pumpportal.fun/api/data'
const GRADUATION_MARKET_CAP_USD = 69000
const MAX_TOKENS = 80
const FALLBACK_TOKEN_COUNT = 15
const MAX_SELECTED_TRADES = 45
const METADATA_TIMEOUT_MS = 3000

const MOCK_TOKEN_SEEDS = [
  ['Turbo Cat', 'TCAT'],
  ['Bonk Loop', 'BLOOP'],
  ['Moon Crumbs', 'MCRB'],
  ['Alpha Frog', 'AFRG'],
  ['Byte Banana', 'BBAN'],
  ['Snack Ape', 'SAPE'],
  ['Rocket Bread', 'RBRD'],
  ['Wobble Dog', 'WDOG'],
  ['Pixel Hamster', 'PHAM'],
  ['Rug Detector', 'RGDT'],
  ['Hyper Shibe', 'HSHB'],
  ['Degen Panda', 'DPND'],
  ['Orbit Goose', 'OGSE'],
  ['Mint Snek', 'MSNK'],
  ['Signal Duck', 'SDCK'],
  ['Plasma Goat', 'PGOT'],
  ['Warp Fox', 'WFOX'],
  ['Nova Chimp', 'NCHP'],
  ['Chaos Tuna', 'CTNA'],
  ['Volt Gecko', 'VGCK'],
]

const clamp = (value, min, max) => Math.min(max, Math.max(min, value))
const randomBetween = (min, max) => min + Math.random() * (max - min)
const randomInt = (min, max) =>
  Math.floor(min + Math.random() * (max - min + 1))

const createId = () =>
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

const isImageUri = (value) => /\.(png|jpg|jpeg|gif|webp|svg)$/iu.test(value)

const toTimestampMs = (value) => {
  const parsed = Number(value)

  if (!Number.isFinite(parsed) || parsed <= 0) {
    return Date.now()
  }

  if (parsed < 1_000_000_000_000) {
    return Math.floor(parsed * 1000)
  }

  return Math.floor(parsed)
}

const randomWallet = () => {
  const start = Math.random().toString(36).slice(2, 6)
  const end = Math.random().toString(36).slice(2, 10)
  return `${start}${end}`.toUpperCase()
}

const seedActivityDots = () =>
  Array.from({ length: 5 }, (_, index) => (index % 2 === 0 ? 'buy' : 'sell'))

const marketCapToProgress = (marketCapUsd) =>
  clamp((marketCapUsd / GRADUATION_MARKET_CAP_USD) * 100, 0, 100)

const resolveBondingProgress = ({ explicitProgress, marketCapUsd }) => {
  if (Number.isFinite(explicitProgress)) {
    const normalizedExplicit =
      explicitProgress <= 1 ? explicitProgress * 100 : explicitProgress

    return clamp(normalizedExplicit, 0, 100)
  }

  return marketCapToProgress(marketCapUsd)
}

const safeSymbol = (value) =>
  String(value || 'MEME')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 8)

const safeName = (value, fallbackSymbol) => String(value || fallbackSymbol).slice(0, 32)

const buildToken = ({
  source,
  fallbackName,
  fallbackSymbol,
  fallbackMint,
  solUsdPrice,
  timestamp,
  sourceType,
}) => {
  const symbol = safeSymbol(source.symbol ?? source.ticker ?? fallbackSymbol)
  const name = safeName(source.name, symbol || fallbackName)
  const mint = String(source.mint || fallbackMint)

  const marketCapSolInput = Number(
    source.marketCapSol ??
      source.market_cap_sol ??
      source.marketCapSOL ??
      source.marketCap,
  )
  const marketCapUsdInput = Number(source.marketCapUsd ?? source.market_cap_usd)

  const supplyInput = Number(
    source.totalSupply ?? source.supply ?? source.tokenSupply,
  )
  const supply =
    Number.isFinite(supplyInput) && supplyInput > 0
      ? supplyInput
      : randomInt(250_000_000, 2_000_000_000)

  const priceInSolInput = Number(source.priceInSol ?? source.priceSol)
  const priceUsdInput = Number(source.priceUsd ?? source.price)

  const marketCapSol = Number.isFinite(marketCapSolInput) && marketCapSolInput > 0
    ? marketCapSolInput
    : Number.isFinite(marketCapUsdInput) && marketCapUsdInput > 0
      ? marketCapUsdInput / solUsdPrice
      : randomBetween(4, 620)

  const marketCapUsd = marketCapSol * solUsdPrice

  const directPriceUsd = Number.isFinite(priceUsdInput) && priceUsdInput > 0
    ? priceUsdInput
    : Number.isFinite(priceInSolInput) && priceInSolInput > 0
      ? priceInSolInput * solUsdPrice
      : marketCapUsd / supply

  const rawProgressValue =
    source.bondingProgress ??
    source.bondingCurveProgress ??
    source.bondingCurvePercent ??
    source.progress

  const explicitProgress =
    typeof rawProgressValue === 'string'
      ? Number(rawProgressValue.replace('%', '').trim())
      : Number(rawProgressValue)

  const bondingProgress = resolveBondingProgress({
    explicitProgress,
    marketCapUsd,
  })

  const uri = toHttpUri(String(source.uri || ''))
  const imageValue = toHttpUri(String(source.image || ''))

  return {
    id: mint,
    mint,
    name,
    symbol,
    uri,
    image: isImageUri(imageValue) ? imageValue : '',
    marketCapSol,
    marketCapUsd,
    initialBuy: Number(source.initialBuy) || randomBetween(0.2, 18),
    bondingCurveKey: String(source.bondingCurveKey || source.bondingCurve || ''),
    creator: String(source.traderPublicKey || source.creator || randomWallet()),
    timestamp,
    tradeCount: randomInt(0, 8),
    activityDots: seedActivityDots(),
    bondingProgress,
    supply,
    priceUsd: Math.max(directPriceUsd, 0.000000001),
    source: sourceType,
    updatedAt: Date.now(),
  }
}

const createMockToken = (
  solUsdPrice,
  timestamp = Date.now(),
  { forceGraduating = false } = {},
) => {
  const [seedName, seedSymbol] =
    MOCK_TOKEN_SEEDS[randomInt(0, MOCK_TOKEN_SEEDS.length - 1)]
  const suffix = Math.random().toString(36).slice(2, 4).toUpperCase()

  const shouldSeedGraduating = forceGraduating || Math.random() > 0.84

  return buildToken({
    source: {
      name: seedName,
      symbol: `${seedSymbol}${suffix}`,
      mint: `mock-${createId()}`,
      marketCapSol: randomBetween(6, 420),
      totalSupply: randomInt(300_000_000, 1_500_000_000),
      bondingProgress: shouldSeedGraduating
        ? randomBetween(76, 99.6)
        : randomBetween(3, 74),
      uri: '',
      image: '',
      traderPublicKey: randomWallet(),
    },
    fallbackName: seedName,
    fallbackSymbol: seedSymbol,
    fallbackMint: `mock-${createId()}`,
    solUsdPrice,
    timestamp,
    sourceType: 'fallback',
  })
}

const createFallbackPool = (solUsdPrice) =>
  Array.from({ length: FALLBACK_TOKEN_COUNT }, (_, index) =>
    createMockToken(solUsdPrice, Date.now() - index * randomInt(9_000, 22_000), {
      forceGraduating: index < 3,
    }),
  )

const parseNewTokenEvent = (payload, solUsdPrice) => {
  const source = payload?.data ?? payload

  if (!source || !source.mint) {
    return null
  }

  const methodHint = String(payload?.method ?? payload?.type ?? '').toLowerCase()
  const sideHint = String(source.txType ?? source.side ?? '').toLowerCase()

  if (sideHint.includes('buy') || sideHint.includes('sell') || methodHint.includes('trade')) {
    return null
  }

  if (!source.symbol && !source.name) {
    return null
  }

  const timestamp = toTimestampMs(source.timestamp)

  return buildToken({
    source,
    fallbackName: 'Memecoin',
    fallbackSymbol: 'MEME',
    fallbackMint: `live-${createId()}`,
    solUsdPrice,
    timestamp,
    sourceType: 'live',
  })
}

const parseTradeEvent = (payload, solUsdPrice) => {
  const source = payload?.data ?? payload

  if (!source || !source.mint) {
    return null
  }

  const methodHint = String(payload?.method ?? payload?.type ?? source.type ?? '').toLowerCase()
  const sideHint = String(source.txType ?? source.side ?? source.tradeType ?? '').toLowerCase()

  const side = sideHint.includes('buy')
    ? 'buy'
    : sideHint.includes('sell')
      ? 'sell'
      : ''

  if (!side && !methodHint.includes('trade')) {
    return null
  }

  const tokenAmountInput = Number(
    source.tokenAmount ?? source.amountToken ?? source.amount,
  )
  const solAmountInput = Number(source.solAmount ?? source.amountSol)
  const usdAmountInput = Number(source.amountUsd ?? source.usdAmount)
  const directPriceUsdInput = Number(source.priceUsd ?? source.price)

  const tokenAmount =
    Number.isFinite(tokenAmountInput) && tokenAmountInput > 0
      ? tokenAmountInput
      : randomBetween(50_000, 3_000_000)

  const amountUsd = Number.isFinite(usdAmountInput) && usdAmountInput > 0
    ? usdAmountInput
    : Number.isFinite(solAmountInput) && solAmountInput > 0
      ? solAmountInput * solUsdPrice
      : randomBetween(6, 3_800)

  const priceUsd = Number.isFinite(directPriceUsdInput) && directPriceUsdInput > 0
    ? directPriceUsdInput
    : amountUsd / Math.max(tokenAmount, 1)

  return {
    id: createId(),
    mint: String(source.mint),
    side: side || (Math.random() > 0.5 ? 'buy' : 'sell'),
    wallet: String(source.traderPublicKey || source.user || source.wallet || randomWallet()),
    amountUsd,
    tokenAmount,
    priceUsd: Math.max(priceUsd, 0.000000001),
    timestamp: toTimestampMs(source.timestamp),
  }
}

const evolveToken = (token, solUsdPrice, selectedMint) => {
  if (token.mint === selectedMint) {
    return token
  }

  const volatility = 0.013
  const driftFactor = 1 + (Math.random() - 0.5) * volatility
  const nextPriceUsd = Math.max(token.priceUsd * driftFactor, 0.000000001)
  const nextMarketCapUsd = Math.max(250, nextPriceUsd * token.supply)
  const nextMarketCapSol = nextMarketCapUsd / solUsdPrice

  const progressAnchor = marketCapToProgress(nextMarketCapUsd)
  const nextProgress = clamp(progressAnchor + randomBetween(-1.2, 1.6), 0, 100)

  if (Math.random() > 0.7) {
    const side = Math.random() > 0.45 ? 'buy' : 'sell'

    return {
      ...token,
      priceUsd: nextPriceUsd,
      marketCapUsd: nextMarketCapUsd,
      marketCapSol: nextMarketCapSol,
      bondingProgress: nextProgress,
      tradeCount: token.tradeCount + 1,
      activityDots: [side, ...token.activityDots].slice(0, 5),
      updatedAt: Date.now(),
    }
  }

  return {
    ...token,
    priceUsd: nextPriceUsd,
    marketCapUsd: nextMarketCapUsd,
    marketCapSol: nextMarketCapSol,
    bondingProgress: nextProgress,
    updatedAt: Date.now(),
  }
}

const resolveImageFromMetadata = async (uri) => {
  const normalized = toHttpUri(uri)

  if (!normalized) {
    return ''
  }

  if (isImageUri(normalized)) {
    return normalized
  }

  const controller = new AbortController()
  const timeoutId = window.setTimeout(() => controller.abort(), METADATA_TIMEOUT_MS)

  try {
    const response = await fetch(normalized, { signal: controller.signal })

    if (!response.ok) {
      return ''
    }

    const payload = await response.json()

    if (!payload?.image) {
      return ''
    }

    return toHttpUri(String(payload.image))
  } catch {
    return ''
  } finally {
    window.clearTimeout(timeoutId)
  }
}

const usePumpPortalFeed = ({ selectedMint, solUsdPrice = 140 }) => {
  const [tokens, setTokens] = useState([])
  const [connectionState, setConnectionState] = useState('connecting')
  const [selectedTrades, setSelectedTrades] = useState([])
  const [lastTrade, setLastTrade] = useState(null)
  const [lastNewToken, setLastNewToken] = useState(null)

  const wsRef = useRef(null)
  const reconnectTimerRef = useRef(null)
  const reconnectAttemptRef = useRef(0)
  const lastSocketMessageRef = useRef(0)
  const mountedRef = useRef(true)
  const subscribedMintRef = useRef('')
  const selectedMintRef = useRef(selectedMint || '')
  const solPriceRef = useRef(solUsdPrice)
  const pendingImageLookups = useRef(new Set())

  useEffect(() => {
    solPriceRef.current = solUsdPrice
  }, [solUsdPrice])

  useEffect(() => {
    selectedMintRef.current = selectedMint || ''
  }, [selectedMint])

  const sendSocketPayload = useCallback((payload) => {
    const socket = wsRef.current

    if (!socket || socket.readyState !== WebSocket.OPEN) {
      return false
    }

    try {
      socket.send(JSON.stringify(payload))
      return true
    } catch {
      return false
    }
  }, [])

  const registerTrade = useCallback((trade) => {
    const normalizedTrade = {
      id: trade.id || createId(),
      mint: trade.mint,
      side: trade.side === 'sell' ? 'sell' : 'buy',
      wallet: trade.wallet || randomWallet(),
      amountUsd: Math.max(Number(trade.amountUsd) || 0, 0.5),
      tokenAmount: Math.max(Number(trade.tokenAmount) || 0, 1),
      priceUsd: Math.max(Number(trade.priceUsd) || 0, 0.000000001),
      timestamp: toTimestampMs(trade.timestamp),
    }

    setTokens((previous) => {
      const index = previous.findIndex((token) => token.mint === normalizedTrade.mint)

      if (index === -1) {
        return previous
      }

      const currentToken = previous[index]
      const nextMarketCapUsd = Math.max(
        300,
        normalizedTrade.priceUsd * currentToken.supply,
      )
      const nextMarketCapSol = nextMarketCapUsd / solPriceRef.current

      const updatedToken = {
        ...currentToken,
        priceUsd: normalizedTrade.priceUsd,
        marketCapUsd: nextMarketCapUsd,
        marketCapSol: nextMarketCapSol,
        bondingProgress: marketCapToProgress(nextMarketCapUsd),
        tradeCount: currentToken.tradeCount + 1,
        activityDots: [normalizedTrade.side, ...currentToken.activityDots].slice(0, 5),
        updatedAt: normalizedTrade.timestamp,
      }

      const nextTokens = [...previous]
      nextTokens[index] = updatedToken
      return nextTokens
    })

    if (selectedMintRef.current === normalizedTrade.mint) {
      setSelectedTrades((previous) => [normalizedTrade, ...previous].slice(0, MAX_SELECTED_TRADES))
    }

    setLastTrade(normalizedTrade)
  }, [])

  const emitLocalTrade = useCallback(
    ({ mint, side, amountUsd, tokenAmount, priceUsd }) => {
      registerTrade({
        id: createId(),
        mint,
        side,
        wallet: 'SIMWALLET',
        amountUsd,
        tokenAmount,
        priceUsd,
        timestamp: Date.now(),
      })
    },
    [registerTrade],
  )

  useEffect(() => {
    const nextMint = selectedMint || ''
    const previousMint = subscribedMintRef.current

    if (previousMint && previousMint !== nextMint) {
      sendSocketPayload({
        method: 'unsubscribeTokenTrade',
        keys: [previousMint],
      })
    }

    if (nextMint && previousMint !== nextMint) {
      sendSocketPayload({
        method: 'subscribeTokenTrade',
        keys: [nextMint],
      })
    }

    subscribedMintRef.current = nextMint
  }, [selectedMint, sendSocketPayload])

  useEffect(() => {
    mountedRef.current = true

    const activateFallback = () => {
      if (!mountedRef.current) {
        return
      }

      setConnectionState('fallback')
      setTokens((previous) =>
        previous.length > 0 ? previous : createFallbackPool(solPriceRef.current),
      )
    }

    const clearReconnectTimer = () => {
      if (!reconnectTimerRef.current) {
        return
      }

      window.clearTimeout(reconnectTimerRef.current)
      reconnectTimerRef.current = null
    }

    const scheduleReconnect = () => {
      if (!mountedRef.current || reconnectTimerRef.current) {
        return
      }

      const delay = Math.min(30_000, 1000 * 2 ** reconnectAttemptRef.current)
      reconnectAttemptRef.current += 1

      reconnectTimerRef.current = window.setTimeout(() => {
        reconnectTimerRef.current = null
        connectSocket()
      }, delay)
    }

    const connectSocket = () => {
      if (!mountedRef.current) {
        return
      }

      const currentSocket = wsRef.current
      if (
        currentSocket &&
        (currentSocket.readyState === WebSocket.OPEN ||
          currentSocket.readyState === WebSocket.CONNECTING)
      ) {
        return
      }

      let socket

      try {
        socket = new WebSocket(WS_URL)
      } catch {
        activateFallback()
        scheduleReconnect()
        return
      }

      wsRef.current = socket
      setConnectionState((previous) =>
        previous === 'fallback' ? 'fallback' : 'connecting',
      )

      socket.onopen = () => {
        if (!mountedRef.current) {
          return
        }

        reconnectAttemptRef.current = 0
        setConnectionState('live')
        lastSocketMessageRef.current = Date.now()

        socket.send(JSON.stringify({ method: 'subscribeNewToken' }))

        if (selectedMintRef.current) {
          socket.send(
            JSON.stringify({
              method: 'subscribeTokenTrade',
              keys: [selectedMintRef.current],
            }),
          )
          subscribedMintRef.current = selectedMintRef.current
        }
      }

      socket.onmessage = (event) => {
        if (!mountedRef.current) {
          return
        }

        let payload

        try {
          payload = JSON.parse(event.data)
        } catch {
          return
        }

        lastSocketMessageRef.current = Date.now()

        const trade = parseTradeEvent(payload, solPriceRef.current)
        if (trade) {
          setConnectionState('live')
          registerTrade(trade)
          return
        }

        const token = parseNewTokenEvent(payload, solPriceRef.current)

        if (!token) {
          return
        }

        setConnectionState('live')
        setLastNewToken(token)

        setTokens((previous) => {
          const existing = previous.find((item) => item.mint === token.mint)
          const merged = existing
            ? {
                ...existing,
                ...token,
                image: token.image || existing.image,
                activityDots: existing.activityDots,
                tradeCount: existing.tradeCount,
              }
            : token

          const withoutDuplicate = previous.filter((item) => item.mint !== token.mint)
          return [merged, ...withoutDuplicate].slice(0, MAX_TOKENS)
        })
      }

      socket.onerror = () => {
        socket.close()
      }

      socket.onclose = () => {
        if (!mountedRef.current) {
          return
        }

        activateFallback()
        scheduleReconnect()
      }
    }

    connectSocket()

    const socketHealthCheck = window.setInterval(() => {
      if (!mountedRef.current) {
        return
      }

      if (!lastSocketMessageRef.current) {
        return
      }

      if (Date.now() - lastSocketMessageRef.current > 10_000) {
        activateFallback()
      }
    }, 2500)

    return () => {
      mountedRef.current = false
      clearReconnectTimer()
      window.clearInterval(socketHealthCheck)

      const socket = wsRef.current
      wsRef.current = null
      subscribedMintRef.current = ''

      if (socket) {
        socket.close()
      }
    }
  }, [registerTrade])

  useEffect(() => {
    const driftTimer = window.setInterval(() => {
      setTokens((previous) => {
        if (!previous.length) {
          return previous
        }

        return previous
          .map((token) =>
            evolveToken(token, solPriceRef.current, selectedMintRef.current),
          )
          .slice(0, MAX_TOKENS)
      })
    }, 2800)

    return () => {
      window.clearInterval(driftTimer)
    }
  }, [])

  useEffect(() => {
    if (connectionState !== 'fallback') {
      return undefined
    }

    let nextArrivalTimer

    const scheduleNextArrival = () => {
      const delay = randomInt(4000, 8000)

      nextArrivalTimer = window.setTimeout(() => {
        const nextToken = createMockToken(solPriceRef.current)

        setTokens((previous) => [nextToken, ...previous].slice(0, MAX_TOKENS))
        setLastNewToken(nextToken)

        scheduleNextArrival()
      }, delay)
    }

    scheduleNextArrival()

    return () => {
      if (nextArrivalTimer) {
        window.clearTimeout(nextArrivalTimer)
      }
    }
  }, [connectionState])

  useEffect(() => {
    if (connectionState !== 'fallback' || !selectedMint) {
      return undefined
    }

    let tradeTimer

    const scheduleTrade = () => {
      const delay = randomInt(1000, 2500)

      tradeTimer = window.setTimeout(() => {
        const selected = tokens.find((token) => token.mint === selectedMint)

        if (selected) {
          const side = Math.random() > 0.42 ? 'buy' : 'sell'
          const priceShift = side === 'buy' ? randomBetween(1.0005, 1.018) : randomBetween(0.982, 0.9995)
          const priceUsd = Math.max(selected.priceUsd * priceShift, 0.000000001)
          const amountUsd = randomBetween(6, 2200)
          const tokenAmount = amountUsd / priceUsd

          registerTrade({
            id: createId(),
            mint: selectedMint,
            side,
            wallet: randomWallet(),
            amountUsd,
            tokenAmount,
            priceUsd,
            timestamp: Date.now(),
          })
        }

        scheduleTrade()
      }, delay)
    }

    scheduleTrade()

    return () => {
      if (tradeTimer) {
        window.clearTimeout(tradeTimer)
      }
    }
  }, [connectionState, registerTrade, selectedMint, tokens])

  useEffect(() => {
    const unresolved = tokens
      .filter(
        (token) =>
          token.uri &&
          !token.image &&
          !pendingImageLookups.current.has(token.mint),
      )
      .slice(0, 4)

    unresolved.forEach((token) => {
      pendingImageLookups.current.add(token.mint)

      resolveImageFromMetadata(token.uri)
        .then((image) => {
          if (!image) {
            return
          }

          setTokens((previous) =>
            previous.map((item) =>
              item.mint === token.mint ? { ...item, image } : item,
            ),
          )
        })
        .finally(() => {
          pendingImageLookups.current.delete(token.mint)
        })
    })
  }, [tokens])

  return {
    tokens,
    connectionState,
    selectedTrades,
    lastTrade,
    lastNewToken,
    emitLocalTrade,
  }
}

export default usePumpPortalFeed
