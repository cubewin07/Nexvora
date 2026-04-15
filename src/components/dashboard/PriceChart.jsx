import {
  Area,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
} from 'recharts'
import usePriceAnimation from '../../hooks/usePriceAnimation'
import {
  formatAge,
  formatCompactCurrency,
  formatPercent,
  formatPrice,
  formatQuantity,
  truncateAddress,
} from '../../utils/formatters'
import AnimatedNumber from '../AnimatedNumber'

const TAB_ACCENT = {
  stocks: '#00d4ff',
  crypto: '#00ff88',
  memecoins: '#ffaa00',
  futures: '#00d4ff',
}

const PriceChart = ({
  activeTab,
  selectedAsset,
  currentPrice,
  changePct,
  chartData,
  memecoinToken,
}) => {
  const direction = usePriceAnimation(currentPrice)

  if (!selectedAsset) {
    return (
      <div className="glass-card rounded-2xl p-5">
        <p className="text-sm text-[var(--text-secondary)]">Select an asset to start trading.</p>
      </div>
    )
  }

  const accent = TAB_ACCENT[activeTab]

  const priceClass =
    direction === 'up'
      ? 'text-[var(--accent-green)]'
      : direction === 'down'
        ? 'text-[var(--red)]'
        : 'text-[var(--text-primary)]'

  return (
    <div className="glass-card rounded-2xl p-5">
      {activeTab === 'memecoins' && memecoinToken ? (
        <div>
          <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              {memecoinToken.image ? (
                <img
                  src={memecoinToken.image}
                  alt={memecoinToken.symbol}
                  className="h-11 w-11 rounded-full border border-[var(--border)] object-cover"
                />
              ) : (
                <span className="grid h-11 w-11 place-items-center rounded-full border border-[rgba(255,170,0,0.35)] bg-[rgba(255,170,0,0.16)] text-xs font-semibold tracking-[0.08em] text-[#ffd17a]">
                  {memecoinToken.symbol.slice(0, 3)}
                </span>
              )}

              <div>
                <p className="text-xs uppercase tracking-[0.14em] text-[var(--text-muted)]">
                  {memecoinToken.symbol}
                </p>
                <p className="text-lg font-semibold text-[var(--text-primary)]">
                  {memecoinToken.name}
                </p>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  Age {formatAge(memecoinToken.createdAt)} | Creator {truncateAddress(memecoinToken.creator)}
                </p>
              </div>
            </div>

            <div className="text-right">
              <AnimatedNumber
                value={currentPrice}
                formatter={formatPrice}
                className={`number-font inline-block min-w-[180px] text-right text-3xl font-semibold transition-colors duration-500 ${priceClass}`}
              />
              <p
                className={`number-font mt-1 text-sm ${
                  changePct >= 0
                    ? 'text-[var(--accent-green)]'
                    : 'text-[var(--red)]'
                }`}
              >
                {formatPercent(changePct)}
              </p>
            </div>
          </div>

          <div className="mb-5 rounded-xl border border-[var(--border)] bg-[rgba(255,255,255,0.02)] px-3 py-3">
            <div className="mb-2 flex items-center justify-between text-xs text-[var(--text-secondary)]">
              <span>Bonding Curve</span>
              <span className="number-font">
                {formatQuantity(memecoinToken.bondingProgress)}%
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[rgba(255,255,255,0.08)]">
              <div
                className="h-full rounded-full bg-[var(--accent-green)]"
                style={{ width: `${memecoinToken.bondingProgress}%` }}
              />
            </div>
          </div>
        </div>
      ) : (
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-[var(--text-muted)]">
              {selectedAsset.name}
            </p>
            <AnimatedNumber
              value={currentPrice}
              formatter={formatPrice}
              className={`number-font mt-1 inline-block min-w-[180px] text-4xl font-semibold transition-colors duration-500 ${priceClass}`}
            />
          </div>

          <span
            className={`number-font rounded-full border px-3 py-1 text-sm ${
              changePct >= 0
                ? 'border-[rgba(0,255,136,0.24)] text-[var(--accent-green)]'
                : 'border-[rgba(255,68,102,0.24)] text-[var(--red)]'
            }`}
          >
            {formatPercent(changePct)}
          </span>
        </div>
      )}

      <div className="h-[280px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={chartData.slice(-90)}>
            <defs>
              <linearGradient id="dashboardPriceFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={`${accent}66`} />
                <stop offset="100%" stopColor={`${accent}05`} />
              </linearGradient>
            </defs>

            <XAxis dataKey="index" hide />
            <Tooltip
              labelFormatter={() => ''}
              formatter={(value) => formatPrice(Number(value))}
              contentStyle={{
                border: '1px solid rgba(255,255,255,0.08)',
                borderRadius: '12px',
                background: 'rgba(12,12,20,0.95)',
              }}
              itemStyle={{ color: '#f0f0f0' }}
              cursor={{ stroke: 'rgba(255,255,255,0.08)' }}
            />

            <Area
              type="monotone"
              dataKey="price"
              stroke="none"
              fill="url(#dashboardPriceFill)"
              isAnimationActive={false}
            />

            <Line
              key={selectedAsset.id}
              type="monotone"
              dataKey="price"
              stroke={accent}
              strokeWidth={2.2}
              dot={false}
              animationDuration={420}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {activeTab === 'memecoins' && memecoinToken && (
        <div className="mt-4 rounded-xl border border-[var(--border)] bg-[rgba(255,255,255,0.01)] p-3">
          <div className="mb-2 flex items-center justify-between text-xs uppercase tracking-[0.1em] text-[var(--text-muted)]">
            <span>Live Trade Feed</span>
            <span>{formatCompactCurrency(memecoinToken.marketCapUsd)}</span>
          </div>

          <div className="max-h-[160px] space-y-1 overflow-y-auto pr-1">
            {memecoinToken.trades.slice(0, 10).map((trade) => (
              <div
                key={trade.id}
                className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-2 rounded-lg border border-[var(--border)] bg-[rgba(255,255,255,0.02)] px-2 py-1.5"
              >
                <span className="number-font text-[11px] text-[var(--text-secondary)]">
                  {truncateAddress(trade.wallet)}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] ${
                    trade.side === 'buy'
                      ? 'bg-[rgba(0,255,136,0.16)] text-[var(--accent-green)]'
                      : 'bg-[rgba(255,68,102,0.16)] text-[var(--red)]'
                  }`}
                >
                  {trade.side}
                </span>
                <span className="number-font text-[11px] text-[var(--text-primary)]">
                  {formatPrice(trade.amountUsd)}
                </span>
                <span className="number-font text-[10px] text-[var(--text-secondary)]">
                  {formatAge(trade.timestamp)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export default PriceChart
