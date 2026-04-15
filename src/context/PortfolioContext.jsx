/* eslint-disable react-refresh/only-export-components */

import { createContext, useCallback, useContext, useMemo, useState } from 'react'

const PortfolioContext = createContext(null)

const STARTING_CASH = 100000

const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const quantityFormatter = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 6,
})

const createId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`

const roundMoney = (value) => Number(value.toFixed(2))

const roundQuantity = (value) => Number(value.toFixed(8))

const calculateFuturesPnl = (position, markPrice) => {
  if (position.side === 'long') {
    return ((markPrice - position.entryPrice) / position.entryPrice) * position.positionSize
  }

  return ((position.entryPrice - markPrice) / position.entryPrice) * position.positionSize
}

export const PortfolioProvider = ({ children }) => {
  const [cash, setCash] = useState(STARTING_CASH)
  const [holdings, setHoldings] = useState({})
  const [orders, setOrders] = useState([])
  const [pendingOrders, setPendingOrders] = useState([])
  const [futuresPositions, setFuturesPositions] = useState([])
  const [toasts, setToasts] = useState([])

  const removeToast = useCallback((id) => {
    setToasts((previous) => previous.filter((toast) => toast.id !== id))
  }, [])

  const pushToast = useCallback(
    (message, type = 'success', title = 'Trade Update') => {
      const id = createId()

      setToasts((previous) => [...previous, { id, title, message, type }])

      window.setTimeout(() => {
        removeToast(id)
      }, 3000)
    },
    [removeToast],
  )

  const addOrderHistory = useCallback((entry) => {
    setOrders((previous) => [
      {
        id: createId(),
        timestamp: Date.now(),
        ...entry,
      },
      ...previous,
    ])
  }, [])

  const executeSpotMarketOrder = useCallback(
    ({
      tab,
      side,
      asset,
      quantity,
      price,
      source = 'market',
      skipDefaultToast = false,
      customToast = null,
    }) => {
      const parsedQuantity = Number(quantity)
      const parsedPrice = Number(price)

      if (!Number.isFinite(parsedQuantity) || parsedQuantity <= 0) {
        return { ok: false, error: 'Enter a valid quantity greater than zero.' }
      }

      if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
        return { ok: false, error: 'Live price unavailable. Try again in a moment.' }
      }

      const normalizedQuantity = roundQuantity(parsedQuantity)
      const total = roundMoney(normalizedQuantity * parsedPrice)

      if (side === 'buy') {
        if (total > cash) {
          return { ok: false, error: 'Insufficient cash balance for this order.' }
        }

        setCash((previous) => roundMoney(previous - total))

        setHoldings((previous) => {
          const existing = previous[asset.id]

          if (!existing) {
            return {
              ...previous,
              [asset.id]: {
                assetId: asset.id,
                symbol: asset.symbol,
                name: asset.name,
                tab,
                quantity: normalizedQuantity,
                avgCost: parsedPrice,
              },
            }
          }

          const nextQuantity = roundQuantity(existing.quantity + normalizedQuantity)
          const blendedCost =
            (existing.avgCost * existing.quantity + total) / nextQuantity

          return {
            ...previous,
            [asset.id]: {
              ...existing,
              quantity: nextQuantity,
              avgCost: blendedCost,
            },
          }
        })
      }

      if (side === 'sell') {
        const currentHolding = holdings[asset.id]

        if (!currentHolding || normalizedQuantity > currentHolding.quantity) {
          return {
            ok: false,
            error: 'Cannot sell more than your currently owned quantity.',
          }
        }

        setCash((previous) => roundMoney(previous + total))

        setHoldings((previous) => {
          const existing = previous[asset.id]

          if (!existing) {
            return previous
          }

          const remainingQuantity = roundQuantity(
            existing.quantity - normalizedQuantity,
          )

          if (remainingQuantity <= 0.00000001) {
            const next = { ...previous }
            delete next[asset.id]
            return next
          }

          return {
            ...previous,
            [asset.id]: {
              ...existing,
              quantity: remainingQuantity,
            },
          }
        })
      }

      addOrderHistory({
        tab,
        side,
        symbol: asset.symbol,
        name: asset.name,
        assetId: asset.id,
        quantity: normalizedQuantity,
        price: parsedPrice,
        total,
        eventType: source === 'limit' ? 'limit-fill' : 'market',
      })

      if (!skipDefaultToast) {
        const action = side === 'buy' ? 'Bought' : 'Sold'
        const toastPrefix =
          source === 'limit' ? 'Limit order filled' : 'Trade executed'

        pushToast(
          `${toastPrefix}: ${action} ${quantityFormatter.format(normalizedQuantity)} ${asset.symbol} at ${currencyFormatter.format(parsedPrice)}`,
          source === 'limit' ? 'info' : 'success',
          source === 'limit' ? 'Limit Filled' : 'Trade Executed',
        )
      }

      if (customToast?.message) {
        pushToast(
          customToast.message,
          customToast.type ?? 'success',
          customToast.title ?? 'Trade Update',
        )
      }

      return {
        ok: true,
        quantity: normalizedQuantity,
        total,
      }
    },
    [addOrderHistory, cash, holdings, pushToast],
  )

  const placeLimitOrder = useCallback(
    ({ tab, side, asset, quantity, usdAmount, limitPrice, currentPrice }) => {
      const parsedLimit = Number(limitPrice)
      const parsedCurrent = Number(currentPrice)
      const parsedQuantity = Number(quantity)
      const parsedUsd = Number(usdAmount)

      if (!Number.isFinite(parsedLimit) || parsedLimit <= 0) {
        return { ok: false, error: 'Enter a valid limit price greater than zero.' }
      }

      if (!Number.isFinite(parsedCurrent) || parsedCurrent <= 0) {
        return { ok: false, error: 'Live price unavailable. Try again in a moment.' }
      }

      const hasQuantity = Number.isFinite(parsedQuantity) && parsedQuantity > 0
      const hasUsdAmount = Number.isFinite(parsedUsd) && parsedUsd > 0

      if (!hasQuantity && !hasUsdAmount) {
        return {
          ok: false,
          error: 'Enter either a valid quantity or USD amount for this order.',
        }
      }

      if (side === 'buy' && parsedLimit >= parsedCurrent) {
        return {
          ok: false,
          error: 'Buy limit price must be below the current market price.',
        }
      }

      if (side === 'sell' && parsedLimit <= parsedCurrent) {
        return {
          ok: false,
          error: 'Sell limit price must be above the current market price.',
        }
      }

      const normalizedQuantity = hasQuantity ? roundQuantity(parsedQuantity) : null
      const normalizedUsd = hasUsdAmount ? roundMoney(parsedUsd) : null

      if (side === 'buy') {
        const estimatedTotal = normalizedQuantity
          ? normalizedQuantity * parsedLimit
          : normalizedUsd

        if (estimatedTotal > cash) {
          return {
            ok: false,
            error: 'Insufficient cash for this limit order.',
          }
        }
      }

      if (side === 'sell') {
        const currentHolding = holdings[asset.id]

        if (!currentHolding) {
          return {
            ok: false,
            error: 'You do not own this asset yet.',
          }
        }

        if (normalizedQuantity && normalizedQuantity > currentHolding.quantity) {
          return {
            ok: false,
            error: 'Cannot place a sell limit for more than your holdings.',
          }
        }

        if (normalizedUsd) {
          const estimatedQuantity = normalizedUsd / parsedCurrent

          if (estimatedQuantity > currentHolding.quantity) {
            return {
              ok: false,
              error: 'USD amount exceeds your available quantity at current price.',
            }
          }
        }
      }

      const nextOrder = {
        id: createId(),
        createdAt: Date.now(),
        tab,
        side,
        assetId: asset.id,
        symbol: asset.symbol,
        name: asset.name,
        quantity: normalizedQuantity,
        usdAmount: normalizedUsd,
        limitPrice: parsedLimit,
      }

      setPendingOrders((previous) => [nextOrder, ...previous])

      return { ok: true, order: nextOrder }
    },
    [cash, holdings],
  )

  const cancelPendingOrder = useCallback((orderId) => {
    setPendingOrders((previous) =>
      previous.filter((order) => order.id !== orderId),
    )
  }, [])

  const processLimitOrders = useCallback(
    (priceMap = {}) => {
      if (!pendingOrders.length) {
        return
      }

      let nextCash = cash
      let nextHoldings = { ...holdings }
      let hasHoldingUpdates = false

      const filled = []
      const cancelled = []
      const remaining = []

      pendingOrders.forEach((order) => {
        const liveQuote = priceMap[order.assetId]

        if (!liveQuote || !Number.isFinite(liveQuote.price)) {
          remaining.push(order)
          return
        }

        const shouldFill =
          order.side === 'buy'
            ? liveQuote.price <= order.limitPrice
            : liveQuote.price >= order.limitPrice

        if (!shouldFill) {
          remaining.push(order)
          return
        }

        const rawQuantity = order.quantity ?? order.usdAmount / liveQuote.price
        const tradeQuantity = roundQuantity(rawQuantity)

        if (!Number.isFinite(tradeQuantity) || tradeQuantity <= 0) {
          cancelled.push({
            order,
            reason: 'invalid quantity',
          })
          return
        }

        const tradeTotal = roundMoney(tradeQuantity * liveQuote.price)

        if (order.side === 'buy') {
          if (tradeTotal > nextCash) {
            cancelled.push({
              order,
              reason: 'insufficient cash',
            })
            return
          }

          nextCash = roundMoney(nextCash - tradeTotal)

          const existing = nextHoldings[order.assetId]

          if (!existing) {
            nextHoldings[order.assetId] = {
              assetId: order.assetId,
              symbol: order.symbol,
              name: order.name,
              tab: order.tab,
              quantity: tradeQuantity,
              avgCost: liveQuote.price,
            }
          } else {
            const nextQuantity = roundQuantity(existing.quantity + tradeQuantity)
            const blendedCost =
              (existing.avgCost * existing.quantity + tradeTotal) / nextQuantity

            nextHoldings[order.assetId] = {
              ...existing,
              quantity: nextQuantity,
              avgCost: blendedCost,
            }
          }

          hasHoldingUpdates = true
        }

        if (order.side === 'sell') {
          const existing = nextHoldings[order.assetId]

          if (!existing || tradeQuantity > existing.quantity) {
            cancelled.push({
              order,
              reason: 'insufficient quantity',
            })
            return
          }

          nextCash = roundMoney(nextCash + tradeTotal)

          const remainingQuantity = roundQuantity(existing.quantity - tradeQuantity)

          if (remainingQuantity <= 0.00000001) {
            delete nextHoldings[order.assetId]
          } else {
            nextHoldings[order.assetId] = {
              ...existing,
              quantity: remainingQuantity,
            }
          }

          hasHoldingUpdates = true
        }

        filled.push({
          ...order,
          quantity: tradeQuantity,
          fillPrice: liveQuote.price,
          total: tradeTotal,
        })
      })

      if (remaining.length !== pendingOrders.length) {
        setPendingOrders(remaining)
      }

      if (filled.length || cancelled.length) {
        if (Math.abs(nextCash - cash) > 0.0000001) {
          setCash(nextCash)
        }

        if (hasHoldingUpdates) {
          setHoldings(nextHoldings)
        }
      }

      filled.forEach((order) => {
        addOrderHistory({
          tab: order.tab,
          side: order.side,
          symbol: order.symbol,
          name: order.name,
          assetId: order.assetId,
          quantity: order.quantity,
          price: order.fillPrice,
          total: order.total,
          eventType: 'limit-fill',
        })

        const action = order.side === 'buy' ? 'Bought' : 'Sold'

        pushToast(
          `Limit order filled: ${action} ${quantityFormatter.format(order.quantity)} ${order.symbol} at ${currencyFormatter.format(order.fillPrice)}`,
          'info',
          'Limit Filled',
        )
      })

      cancelled.forEach(({ order, reason }) => {
        pushToast(
          `Limit order cancelled: ${order.symbol} (${reason})`,
          'error',
          'Order Cancelled',
        )
      })
    },
    [addOrderHistory, cash, holdings, pendingOrders, pushToast],
  )

  const openFuturesPosition = useCallback(
    ({ asset, side, margin, leverage, entryPrice }) => {
      const parsedMargin = Number(margin)
      const parsedLeverage = Number(leverage)
      const parsedEntry = Number(entryPrice)

      if (!Number.isFinite(parsedMargin) || parsedMargin <= 0) {
        return { ok: false, error: 'Enter a valid margin amount greater than zero.' }
      }

      if (!Number.isFinite(parsedLeverage) || parsedLeverage < 2) {
        return { ok: false, error: 'Select a leverage value of 2x or above.' }
      }

      if (!Number.isFinite(parsedEntry) || parsedEntry <= 0) {
        return { ok: false, error: 'Live price unavailable. Try again in a moment.' }
      }

      if (parsedMargin > cash) {
        return {
          ok: false,
          error: 'Insufficient cash balance for this margin requirement.',
        }
      }

      const normalizedMargin = roundMoney(parsedMargin)
      const positionSize = roundMoney(normalizedMargin * parsedLeverage)
      const liquidationPrice =
        side === 'long'
          ? parsedEntry * (1 - 1 / parsedLeverage + 0.005)
          : parsedEntry * (1 + 1 / parsedLeverage - 0.005)

      const nextPosition = {
        id: createId(),
        assetId: asset.id,
        symbol: asset.symbol,
        name: asset.name,
        side,
        margin: normalizedMargin,
        leverage: parsedLeverage,
        positionSize,
        entryPrice: parsedEntry,
        currentPrice: parsedEntry,
        liquidationPrice,
        createdAt: Date.now(),
      }

      setCash((previous) => roundMoney(previous - normalizedMargin))
      setFuturesPositions((previous) => [nextPosition, ...previous])

      const contracts = roundQuantity(positionSize / parsedEntry)

      addOrderHistory({
        tab: 'futures',
        side: side === 'long' ? 'buy' : 'sell',
        symbol: asset.symbol,
        name: asset.name,
        assetId: asset.id,
        quantity: contracts,
        price: parsedEntry,
        total: normalizedMargin,
        eventType: 'open-position',
      })

      pushToast(
        `Trade executed: Opened ${side.toUpperCase()} ${asset.name} ${parsedLeverage}x`,
        'success',
        'Position Opened',
      )

      return { ok: true, position: nextPosition }
    },
    [addOrderHistory, cash, pushToast],
  )

  const closeFuturesPosition = useCallback(
    ({ positionId, price, reason = 'manual' }) => {
      const target = futuresPositions.find((position) => position.id === positionId)

      if (!target) {
        return { ok: false, error: 'Position not found.' }
      }

      const markPrice = Number.isFinite(Number(price))
        ? Number(price)
        : target.currentPrice

      const pnl = calculateFuturesPnl(target, markPrice)
      const closingSide = target.side === 'long' ? 'sell' : 'buy'
      const contracts = roundQuantity(target.positionSize / target.entryPrice)

      setFuturesPositions((previous) =>
        previous.filter((position) => position.id !== positionId),
      )

      if (reason !== 'liquidation') {
        const releasedValue = roundMoney(Math.max(0, target.margin + pnl))
        setCash((previous) => roundMoney(previous + releasedValue))
      }

      addOrderHistory({
        tab: 'futures',
        side: closingSide,
        symbol: target.symbol,
        name: target.name,
        assetId: target.assetId,
        quantity: contracts,
        price: markPrice,
        total: reason === 'liquidation' ? 0 : roundMoney(target.margin + pnl),
        eventType: reason === 'liquidation' ? 'liquidation' : 'close-position',
      })

      if (reason === 'liquidation') {
        pushToast(`${target.name} position liquidated`, 'error', 'Liquidation')
      } else {
        pushToast(
          `Trade executed: Closed ${target.name} (${currencyFormatter.format(pnl)})`,
          pnl >= 0 ? 'success' : 'error',
          'Position Closed',
        )
      }

      return { ok: true, pnl }
    },
    [addOrderHistory, futuresPositions, pushToast],
  )

  const syncFuturesPrices = useCallback(
    (priceMap = {}) => {
      if (!futuresPositions.length) {
        return
      }

      const survivors = []
      const liquidated = []
      let hasPriceChanges = false

      futuresPositions.forEach((position) => {
        const liveQuote = priceMap[position.assetId]
        const nextPrice =
          liveQuote && Number.isFinite(liveQuote.price)
            ? liveQuote.price
            : position.currentPrice

        const liquidatedNow =
          position.side === 'long'
            ? nextPrice <= position.liquidationPrice
            : nextPrice >= position.liquidationPrice

        if (liquidatedNow) {
          liquidated.push({
            ...position,
            currentPrice: nextPrice,
          })
          return
        }

        if (Math.abs(nextPrice - position.currentPrice) > 0.0000001) {
          hasPriceChanges = true
        }

        survivors.push({
          ...position,
          currentPrice: nextPrice,
        })
      })

      if (hasPriceChanges || liquidated.length) {
        setFuturesPositions(survivors)
      }

      liquidated.forEach((position) => {
        const contracts = roundQuantity(position.positionSize / position.entryPrice)

        addOrderHistory({
          tab: 'futures',
          side: position.side === 'long' ? 'sell' : 'buy',
          symbol: position.symbol,
          name: position.name,
          assetId: position.assetId,
          quantity: contracts,
          price: position.currentPrice,
          total: 0,
          eventType: 'liquidation',
        })

        pushToast(`${position.name} position liquidated`, 'error', 'Liquidation')
      })
    },
    [addOrderHistory, futuresPositions, pushToast],
  )

  const getHoldingQuantity = useCallback(
    (assetId) => holdings[assetId]?.quantity ?? 0,
    [holdings],
  )

  const value = useMemo(
    () => ({
      cash,
      holdings,
      orderHistory: orders,
      orders,
      pendingOrders,
      futuresPositions,
      executeSpotMarketOrder,
      placeLimitOrder,
      cancelPendingOrder,
      processLimitOrders,
      openFuturesPosition,
      closeFuturesPosition,
      syncFuturesPrices,
      getHoldingQuantity,
      toasts,
      removeToast,
      pushToast,
      startingCash: STARTING_CASH,
    }),
    [
      cash,
      holdings,
      orders,
      pendingOrders,
      futuresPositions,
      executeSpotMarketOrder,
      placeLimitOrder,
      cancelPendingOrder,
      processLimitOrders,
      openFuturesPosition,
      closeFuturesPosition,
      syncFuturesPrices,
      getHoldingQuantity,
      toasts,
      removeToast,
      pushToast,
    ],
  )

  return (
    <PortfolioContext.Provider value={value}>{children}</PortfolioContext.Provider>
  )
}

export const usePortfolio = () => {
  const context = useContext(PortfolioContext)

  if (!context) {
    throw new Error('usePortfolio must be used within PortfolioProvider')
  }

  return context
}
