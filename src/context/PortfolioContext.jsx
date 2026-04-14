/* eslint-disable react-refresh/only-export-components */

import { createContext, useCallback, useContext, useMemo, useState } from 'react'

const PortfolioContext = createContext(null)

const STARTING_CASH = 100000

const roundQuantity = (value) => Number(value.toFixed(6))

export const PortfolioProvider = ({ children }) => {
  const [cash, setCash] = useState(STARTING_CASH)
  const [holdings, setHoldings] = useState({})
  const [orders, setOrders] = useState([])
  const [toasts, setToasts] = useState([])

  const removeToast = useCallback((id) => {
    setToasts((previous) => previous.filter((toast) => toast.id !== id))
  }, [])

  const pushToast = useCallback(
    (message, type = 'success') => {
      const id = `${Date.now()}-${Math.random()}`
      const nextToast = { id, message, type }

      setToasts((previous) => [...previous, nextToast])

      window.setTimeout(() => {
        removeToast(id)
      }, 3000)
    },
    [removeToast],
  )

  const placeOrder = useCallback(
    ({ side, asset, quantity, price }) => {
      const parsedQuantity = Number(quantity)

      if (!Number.isFinite(parsedQuantity) || parsedQuantity <= 0) {
        return { ok: false, error: 'Enter a valid quantity greater than zero.' }
      }

      const normalizedQuantity = roundQuantity(parsedQuantity)
      const total = normalizedQuantity * price

      if (side === 'buy') {
        if (total > cash) {
          return { ok: false, error: 'Insufficient cash balance for this buy order.' }
        }

        setCash((previous) => previous - total)

        setHoldings((previous) => {
          const existing = previous[asset.symbol]

          if (!existing) {
            return {
              ...previous,
              [asset.symbol]: {
                ...asset,
                quantity: normalizedQuantity,
                avgCost: price,
              },
            }
          }

          const nextQuantity = roundQuantity(existing.quantity + normalizedQuantity)
          const blendedCost =
            (existing.avgCost * existing.quantity + total) / nextQuantity

          return {
            ...previous,
            [asset.symbol]: {
              ...existing,
              quantity: nextQuantity,
              avgCost: blendedCost,
            },
          }
        })
      }

      if (side === 'sell') {
        const currentHolding = holdings[asset.symbol]

        if (!currentHolding || normalizedQuantity > currentHolding.quantity) {
          return {
            ok: false,
            error: 'Cannot sell more than your currently owned quantity.',
          }
        }

        setCash((previous) => previous + total)

        setHoldings((previous) => {
          const existing = previous[asset.symbol]

          if (!existing) {
            return previous
          }

          const remainingQuantity = roundQuantity(
            existing.quantity - normalizedQuantity,
          )

          if (remainingQuantity <= 0) {
            const next = { ...previous }
            delete next[asset.symbol]
            return next
          }

          return {
            ...previous,
            [asset.symbol]: {
              ...existing,
              quantity: remainingQuantity,
            },
          }
        })
      }

      setOrders((previous) => [
        {
          id: `${Date.now()}-${Math.random()}`,
          timestamp: Date.now(),
          side,
          symbol: asset.symbol,
          name: asset.name,
          quantity: normalizedQuantity,
          price,
          total,
        },
        ...previous,
      ])

      const title = side === 'buy' ? 'Bought' : 'Sold'
      pushToast(`${title} ${normalizedQuantity} ${asset.symbol} @ $${price.toFixed(2)}`)

      return { ok: true }
    },
    [cash, holdings, pushToast],
  )

  const value = useMemo(
    () => ({
      cash,
      holdings,
      orders,
      placeOrder,
      toasts,
      removeToast,
      startingCash: STARTING_CASH,
    }),
    [cash, holdings, orders, placeOrder, toasts, removeToast],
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
