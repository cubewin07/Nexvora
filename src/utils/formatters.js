const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const compactCurrencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  minimumFractionDigits: 1,
  maximumFractionDigits: 2,
})

const percentFormatter = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  signDisplay: 'always',
})

const quantityFormatter = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 6,
})

export const formatCurrency = (value) => currencyFormatter.format(value)

export const formatCompactCurrency = (value) => compactCurrencyFormatter.format(value)

export const formatPercent = (value) => `${percentFormatter.format(value)}%`

export const formatQuantity = (value) => quantityFormatter.format(value)

export const formatPrice = (value) => {
  if (value >= 1000) {
    return formatCurrency(value)
  }

  if (value >= 1) {
    return `$${value.toFixed(2)}`
  }

  if (value >= 0.01) {
    return `$${value.toFixed(4)}`
  }

  return `$${value.toFixed(6)}`
}
