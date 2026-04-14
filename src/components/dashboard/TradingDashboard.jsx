import { motion as Motion } from 'framer-motion'
import { useEffect, useMemo, useState } from 'react'
import { appendPricePoint, generateHistoryFromPrice } from '../../utils/randomWalk'
import AssetList from './AssetList'
import OrderHistory from './OrderHistory'
import OrderPanel from './OrderPanel'
import PortfolioPanel from './PortfolioPanel'
import PriceChart from './PriceChart'

const TradingDashboard = ({ assetsByCategory, marketTabs, prices }) => {
  const defaultAsset = assetsByCategory.stocks[0]
  const [activeTab, setActiveTab] = useState('stocks')
  const [selectedSymbol, setSelectedSymbol] = useState(defaultAsset.symbol)

  const assetMap = useMemo(
    () =>
      Object.values(assetsByCategory)
        .flat()
        .reduce((accumulator, asset) => {
          accumulator[asset.symbol] = asset
          return accumulator
        }, {}),
    [assetsByCategory],
  )

  const [chartData, setChartData] = useState(() =>
    generateHistoryFromPrice(
      prices[defaultAsset.symbol]?.price ?? defaultAsset.basePrice,
      defaultAsset.basePrice,
      30,
    ),
  )

  const selectedAsset = assetMap[selectedSymbol] ?? assetsByCategory.stocks[0]
  const selectedPrice = prices[selectedAsset.symbol]?.price ?? selectedAsset.basePrice
  const selectedChangePct = prices[selectedAsset.symbol]?.changePct ?? 0

  const resetChart = (symbol) => {
    const asset = assetMap[symbol]

    if (!asset) {
      return
    }

    const seedPrice = prices[symbol]?.price ?? asset.basePrice

    setChartData(generateHistoryFromPrice(seedPrice, asset.basePrice, 30))
  }

  const handleTabChange = (tab) => {
    const firstAsset = assetsByCategory[tab][0]
    setActiveTab(tab)
    setSelectedSymbol(firstAsset.symbol)
    resetChart(firstAsset.symbol)
  }

  const handleSelectSymbol = (symbol) => {
    setSelectedSymbol(symbol)
    resetChart(symbol)
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setChartData((previous) => {
      if (previous.length === 0) {
        return generateHistoryFromPrice(selectedPrice, selectedAsset.basePrice, 30)
      }

      const last = previous[previous.length - 1]
      if (Math.abs(last.price - selectedPrice) < 0.0000001) {
        return previous
      }

      return appendPricePoint(previous, selectedPrice, 60)
    })
  }, [selectedAsset.symbol, selectedAsset.basePrice, selectedPrice])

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

      <div className="grid gap-4 xl:grid-cols-12">
        <div className="xl:col-span-3">
          <AssetList
            activeTab={activeTab}
            onTabChange={handleTabChange}
            assetsByCategory={assetsByCategory}
            marketTabs={marketTabs}
            prices={prices}
            selectedSymbol={selectedSymbol}
            onSelectSymbol={handleSelectSymbol}
          />
        </div>

        <div className="space-y-4 xl:col-span-6">
          <PriceChart
            selectedAsset={selectedAsset}
            currentPrice={selectedPrice}
            changePct={selectedChangePct}
            chartData={chartData}
          />
          <OrderPanel selectedAsset={selectedAsset} currentPrice={selectedPrice} />
        </div>

        <div className="space-y-4 xl:col-span-3">
          <PortfolioPanel prices={prices} />
          <OrderHistory />
        </div>
      </div>
    </Motion.div>
  )
}

export default TradingDashboard
