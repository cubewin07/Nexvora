const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const signedCurrencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  signDisplay: 'always',
})

const compactCurrencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  minimumFractionDigits: 1,
  maximumFractionDigits: 2,
})

const compactNumberFormatter = new Intl.NumberFormat('en-US', {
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

const integerFormatter = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
})

const priceTwoDecimals = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const priceFourDecimals = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 4,
  maximumFractionDigits: 4,
})

const priceSixDecimals = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 6,
  maximumFractionDigits: 6,
})

const clockFormatter = new Intl.DateTimeFormat('en-US', {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
})

export const formatCurrency = (value) => currencyFormatter.format(value)

export const formatSignedCurrency = (value) => signedCurrencyFormatter.format(value)

export const formatCompactCurrency = (value) => compactCurrencyFormatter.format(value)

export const formatCompactNumber = (value) => compactNumberFormatter.format(value)

export const formatPercent = (value) => `${percentFormatter.format(value)}%`

export const formatQuantity = (value) => quantityFormatter.format(value)

export const formatPrice = (value) => {
  const absolute = Math.abs(value)

  if (absolute >= 1) {
    return priceTwoDecimals.format(value)
  }

  if (absolute >= 0.01) {
    return priceFourDecimals.format(value)
  }

  return priceSixDecimals.format(value)
}

export const formatTime = (timestamp) =>
  clockFormatter.format(new Date(timestamp))

export const formatAge = (timestamp) => {
  const elapsedSeconds = Math.max(0, Math.floor((Date.now() - timestamp) / 1000))

  if (elapsedSeconds < 60) {
    return `${integerFormatter.format(elapsedSeconds)}s`
  }

  const elapsedMinutes = Math.floor(elapsedSeconds / 60)

  if (elapsedMinutes < 60) {
    return `${integerFormatter.format(elapsedMinutes)}m`
  }

  const elapsedHours = Math.floor(elapsedMinutes / 60)

  if (elapsedHours < 24) {
    return `${integerFormatter.format(elapsedHours)}h`
  }

  const elapsedDays = Math.floor(elapsedHours / 24)
  return `${integerFormatter.format(elapsedDays)}d`
}

export const truncateAddress = (value, left = 6, right = 4) => {
  if (!value || value.length <= left + right + 1) {
    return value
  }

  return `${value.slice(0, left)}...${value.slice(-right)}`
}
