import { Area, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis } from 'recharts'
import usePriceAnimation from '../../hooks/usePriceAnimation'
import { formatPercent, formatPrice } from '../../utils/formatters'
import AnimatedNumber from '../AnimatedNumber'

const PriceChart = ({ selectedAsset, currentPrice, changePct, chartData }) => {
  const direction = usePriceAnimation(currentPrice)
  const data = chartData.slice(-30)

  const priceClass =
    direction === 'up'
      ? 'text-[var(--accent-green)]'
      : direction === 'down'
        ? 'text-[var(--red)]'
        : 'text-[var(--text-primary)]'

  return (
    <div className="glass-card rounded-2xl p-5">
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

      <div className="h-[290px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data}>
            <defs>
              <linearGradient id="priceFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="rgba(0,212,255,0.32)" />
                <stop offset="100%" stopColor="rgba(0,212,255,0.01)" />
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
              fill="url(#priceFill)"
              isAnimationActive={false}
            />

            <Line
              key={selectedAsset.symbol}
              type="monotone"
              dataKey="price"
              stroke="#00d4ff"
              strokeWidth={2.2}
              dot={false}
              animationDuration={600}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

export default PriceChart
