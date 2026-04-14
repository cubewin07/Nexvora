const clamp = (value, min, max) => Math.min(max, Math.max(min, value))

export const randomWalkPrice = (
  currentPrice,
  basePrice,
  volatility = 0.002,
  maxDrift = 0.05,
) => {
  const nextPrice = currentPrice * (1 + (Math.random() - 0.5) * volatility)
  const minPrice = basePrice * (1 - maxDrift)
  const maxPrice = basePrice * (1 + maxDrift)

  return clamp(nextPrice, minPrice, maxPrice)
}

export const generateHistoryFromPrice = (currentPrice, basePrice, points = 30) => {
  const history = [{ price: currentPrice, t: Date.now() }]

  for (let i = 1; i < points; i += 1) {
    const lastKnown = history[0].price
    const factor = 1 + (Math.random() - 0.5) * 0.003
    const previous = clamp(lastKnown / factor, basePrice * 0.95, basePrice * 1.05)

    history.unshift({
      price: previous,
      t: Date.now() - (points - i) * 3000,
    })
  }

  return history.map((item, index) => ({
    ...item,
    index,
  }))
}

export const appendPricePoint = (history, price, maxPoints = 60) => {
  const next = [
    ...history,
    {
      price,
      t: Date.now(),
      index: history.length ? history[history.length - 1].index + 1 : 0,
    },
  ]

  if (next.length <= maxPoints) {
    return next
  }

  return next.slice(next.length - maxPoints)
}
