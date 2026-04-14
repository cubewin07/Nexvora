import { motion as Motion } from 'framer-motion'
import { formatPercent, formatPrice } from '../../utils/formatters'

const TAB_ORDER = ['stocks', 'crypto', 'memecoins', 'futures']

const AssetList = ({
  activeTab,
  onTabChange,
  assetsByCategory,
  marketTabs,
  prices,
  selectedSymbol,
  onSelectSymbol,
}) => {
  return (
    <div className="glass-card h-full rounded-2xl p-4">
      <div className="flex gap-2 rounded-xl border border-[var(--border)] bg-[rgba(8,8,16,0.55)] p-1">
        {TAB_ORDER.map((tab) => {
          const isActive = tab === activeTab

          return (
            <button
              key={tab}
              type="button"
              onClick={() => onTabChange(tab)}
              className="relative flex-1 overflow-hidden rounded-lg px-3 py-2 text-xs font-semibold uppercase tracking-[0.08em]"
            >
              {isActive && (
                <Motion.span
                  layoutId="asset-tab"
                  className="absolute inset-0 rounded-lg bg-[rgba(0,212,255,0.16)]"
                  transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                />
              )}
              <span
                className={`relative z-10 transition-colors ${
                  isActive
                    ? 'text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                {marketTabs[tab]}
              </span>
            </button>
          )
        })}
      </div>

      <div className="mt-4 space-y-2">
        {assetsByCategory[activeTab].map((asset) => {
          const assetPrice = prices[asset.symbol]
          const isSelected = selectedSymbol === asset.symbol

          return (
            <button
              key={asset.symbol}
              type="button"
              onClick={() => onSelectSymbol(asset.symbol)}
              className={`w-full rounded-xl border px-3 py-3 text-left transition-all ${
                isSelected
                  ? 'border-[rgba(0,212,255,0.35)] bg-[rgba(0,212,255,0.08)]'
                  : 'border-[var(--border)] bg-[rgba(255,255,255,0.01)] hover:bg-[rgba(255,255,255,0.04)]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold tracking-[0.04em] text-[var(--text-primary)]">
                    {asset.symbol}
                  </p>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    {asset.name}
                  </p>
                </div>

                <div className="text-right">
                  <p className="number-font text-sm text-[var(--text-primary)]">
                    {formatPrice(assetPrice.price)}
                  </p>
                  <p
                    className={`number-font mt-1 text-xs ${
                      assetPrice.changePct >= 0
                        ? 'text-[var(--accent-green)]'
                        : 'text-[var(--red)]'
                    }`}
                  >
                    {formatPercent(assetPrice.changePct)}
                  </p>
                </div>
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}

export default AssetList
