import { AnimatePresence, motion as Motion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import {
  formatAge,
  formatCompactCurrency,
  formatPercent,
  formatPrice,
  formatQuantity,
} from '../../utils/formatters'

const TAB_ORDER = ['stocks', 'crypto', 'memecoins', 'futures']
const MEME_FILTERS = ['new', 'trending', 'graduating']

const TAB_ACCENT = {
  stocks: 'rgba(0,212,255,0.24)',
  crypto: 'rgba(0,255,136,0.2)',
  memecoins: 'rgba(255,170,0,0.24)',
  futures: 'rgba(0,212,255,0.24)',
}

const SideLogo = ({ label, colorClass = 'bg-[rgba(0,212,255,0.16)]' }) => {
  return (
    <span
      className={`grid h-8 w-8 shrink-0 place-items-center rounded-full border border-[var(--border)] ${colorClass} text-[10px] font-semibold tracking-[0.06em] text-[var(--text-primary)]`}
    >
      {label.slice(0, 3)}
    </span>
  )
}

const AssetList = ({
  activeTab,
  onTabChange,
  assetsByCategory,
  marketTabs,
  prices,
  selectedAssetId,
  onSelectAsset,
  memecoins,
  memecoinMode,
  memecoinFilter,
  onMemecoinFilterChange,
  selectedMemecoinId,
  onSelectMemecoin,
  onFuturesQuickAction,
}) => {
  const feedRef = useRef(null)
  const [feedHovered, setFeedHovered] = useState(false)

  useEffect(() => {
    if (activeTab !== 'memecoins') {
      return
    }

    const node = feedRef.current

    if (!node) {
      return
    }

    const timer = setInterval(() => {
      if (feedHovered) {
        return
      }

      if (node.scrollHeight <= node.clientHeight + 2) {
        return
      }

      node.scrollTop += 1

      if (node.scrollTop + node.clientHeight >= node.scrollHeight - 1) {
        node.scrollTop = 0
      }
    }, 55)

    return () => clearInterval(timer)
  }, [activeTab, feedHovered, memecoinFilter, memecoins.length])

  const renderStandardAssets = () => {
    return assetsByCategory[activeTab].map((asset) => {
      const quote = prices[asset.id]
      const isSelected = selectedAssetId === asset.id

      return (
        <button
          key={asset.id}
          type="button"
          onClick={() => onSelectAsset(asset.id)}
          className={`w-full rounded-xl border px-3 py-3 text-left transition-all ${
            isSelected
              ? 'bg-[rgba(0,212,255,0.08)]'
              : 'border-[var(--border)] bg-[rgba(255,255,255,0.01)] hover:bg-[rgba(255,255,255,0.04)]'
          }`}
          style={
            isSelected
              ? {
                  borderColor: TAB_ACCENT[activeTab],
                }
              : undefined
          }
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2">
              {activeTab === 'crypto' && (
                <SideLogo
                  label={asset.symbol}
                  colorClass="bg-[rgba(0,255,136,0.16)]"
                />
              )}

              <div>
                <p className="text-sm font-semibold tracking-[0.04em] text-[var(--text-primary)]">
                  {asset.symbol}
                </p>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  {asset.name}
                </p>
              </div>
            </div>

            <div className="text-right">
              <p className="number-font inline-block min-w-[92px] text-right text-sm text-[var(--text-primary)]">
                {formatPrice(quote?.price ?? asset.basePrice)}
              </p>
              <p
                className={`number-font mt-1 inline-block min-w-[92px] rounded-full px-1.5 py-0.5 text-right text-[11px] ${
                  (quote?.changePct ?? 0) >= 0
                    ? 'bg-[rgba(0,255,136,0.12)] text-[var(--accent-green)]'
                    : 'bg-[rgba(255,68,102,0.12)] text-[var(--red)]'
                }`}
              >
                {formatPercent(quote?.changePct ?? 0)}
              </p>
            </div>
          </div>

          {activeTab === 'futures' && (
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation()
                  onFuturesQuickAction(asset.id, 'long')
                }}
                className="rounded-full border border-[rgba(0,255,136,0.35)] bg-[rgba(0,255,136,0.13)] px-2.5 py-1 text-[10px] font-semibold tracking-[0.08em] text-[var(--accent-green)]"
              >
                LONG
              </button>
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation()
                  onFuturesQuickAction(asset.id, 'short')
                }}
                className="rounded-full border border-[rgba(255,68,102,0.35)] bg-[rgba(255,68,102,0.12)] px-2.5 py-1 text-[10px] font-semibold tracking-[0.08em] text-[var(--red)]"
              >
                SHORT
              </button>
            </div>
          )}
        </button>
      )
    })
  }

  const renderMemecoinFeed = () => {
    return (
      <>
        <div className="mt-4 flex items-center justify-between">
          <div className="flex rounded-xl border border-[var(--border)] bg-[rgba(8,8,16,0.45)] p-1">
            {MEME_FILTERS.map((filter) => {
              const isActive = filter === memecoinFilter

              return (
                <button
                  key={filter}
                  type="button"
                  onClick={() => onMemecoinFilterChange(filter)}
                  className={`rounded-lg px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] transition-colors ${
                    isActive
                      ? 'bg-[rgba(255,170,0,0.18)] text-[#ffd17a]'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {filter}
                </button>
              )
            })}
          </div>

          <span
            className={`rounded-full px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] ${
              memecoinMode === 'live'
                ? 'bg-[rgba(0,255,136,0.16)] text-[var(--accent-green)]'
                : 'bg-[rgba(255,170,0,0.2)] text-[#ffd17a]'
            }`}
          >
            {memecoinMode === 'live' ? 'live' : 'fallback'}
          </span>
        </div>

        <div
          ref={feedRef}
          onMouseEnter={() => setFeedHovered(true)}
          onMouseLeave={() => setFeedHovered(false)}
          className="mt-3 max-h-[560px] space-y-2 overflow-y-auto pr-1"
        >
          <AnimatePresence initial={false}>
            {memecoins.map((token) => {
              const selected = selectedMemecoinId === token.id

              return (
                <Motion.button
                  key={token.id}
                  type="button"
                  onClick={() => onSelectMemecoin(token.id)}
                  initial={{ opacity: 0, y: -14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                  className={`w-full rounded-xl border px-2.5 py-2 text-left transition-colors ${
                    selected
                      ? 'border-[rgba(255,170,0,0.36)] bg-[rgba(255,170,0,0.11)]'
                      : 'border-[var(--border)] bg-[rgba(255,255,255,0.01)] hover:bg-[rgba(255,255,255,0.04)]'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    {token.image ? (
                      <img
                        src={token.image}
                        alt={token.symbol}
                        className="h-9 w-9 rounded-full border border-[var(--border)] object-cover"
                      />
                    ) : (
                      <SideLogo
                        label={token.symbol}
                        colorClass="bg-[rgba(255,170,0,0.16)]"
                      />
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                            {token.name}
                          </p>
                          <p className="mt-0.5 text-[10px] uppercase tracking-[0.08em] text-[var(--text-secondary)]">
                            {token.symbol}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="number-font text-[10px] text-[var(--text-secondary)]">
                            MC {formatCompactCurrency(token.marketCapUsd)}
                          </p>
                          <p className="number-font text-[10px] text-[var(--text-secondary)]">
                            {formatAge(token.createdAt)}
                          </p>
                        </div>
                      </div>

                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[rgba(255,255,255,0.08)]">
                        <div
                          className="h-full rounded-full bg-[var(--accent-green)]"
                          style={{ width: `${token.bondingProgress}%` }}
                        />
                      </div>

                      <div className="mt-1.5 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1">
                          {token.activityDots.slice(0, 8).map((dot, index) => (
                            <span
                              key={`${token.id}-dot-${index}`}
                              className={`h-1.5 w-1.5 rounded-full ${
                                dot === 'buy'
                                  ? 'bg-[var(--accent-green)]'
                                  : 'bg-[var(--red)]'
                              }`}
                            />
                          ))}
                        </div>

                        <div className="text-right">
                          <p className="number-font text-[10px] text-[var(--text-primary)]">
                            {formatQuantity(token.priceSol)} SOL
                          </p>
                          <p className="number-font text-[10px] text-[var(--text-secondary)]">
                            {formatPrice(token.priceUsd)}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </Motion.button>
              )
            })}
          </AnimatePresence>

          {memecoins.length === 0 && (
            <p className="rounded-xl border border-[var(--border)] px-3 py-4 text-center text-sm text-[var(--text-secondary)]">
              Waiting for token feed...
            </p>
          )}
        </div>
      </>
    )
  }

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
                  layoutId="dashboard-tab-pill"
                  className="absolute inset-0 rounded-lg"
                  style={{ background: TAB_ACCENT[tab] }}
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

      {activeTab === 'memecoins' ? (
        renderMemecoinFeed()
      ) : (
        <div className="mt-4 space-y-2">{renderStandardAssets()}</div>
      )}
    </div>
  )
}

export default AssetList
