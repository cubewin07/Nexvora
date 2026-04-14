import { usePortfolio } from '../../context/PortfolioContext'
import { formatPrice, formatQuantity } from '../../utils/formatters'

const formatTime = (timestamp) =>
  new Date(timestamp).toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })

const OrderHistory = () => {
  const { orders } = usePortfolio()

  return (
    <div className="glass-card flex min-h-[280px] flex-col rounded-2xl p-4">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-xs uppercase tracking-[0.14em] text-[var(--text-muted)]">
          Order History
        </p>
        <p className="number-font text-xs text-[var(--text-secondary)]">
          {orders.length} trades
        </p>
      </div>

      <div className="max-h-[280px] space-y-2 overflow-y-auto pr-1">
        {orders.length === 0 && (
          <p className="rounded-xl border border-[var(--border)] px-3 py-4 text-center text-sm text-[var(--text-secondary)]">
            No trades executed yet.
          </p>
        )}

        {orders.map((order) => (
          <div
            key={order.id}
            className="rounded-xl border border-[var(--border)] bg-[rgba(255,255,255,0.02)] px-3 py-3"
          >
            <div className="flex items-center justify-between gap-3">
              <p className="number-font text-xs text-[var(--text-secondary)]">
                {formatTime(order.timestamp)}
              </p>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-[0.08em] ${
                  order.side === 'buy'
                    ? 'bg-[rgba(0,255,136,0.16)] text-[var(--accent-green)]'
                    : 'bg-[rgba(255,68,102,0.16)] text-[var(--red)]'
                }`}
              >
                {order.side.toUpperCase()}
              </span>
            </div>

            <div className="mt-2 flex items-center justify-between text-sm text-[var(--text-primary)]">
              <p className="font-medium">
                {order.symbol}{' '}
                <span className="number-font text-xs text-[var(--text-secondary)]">
                  x{formatQuantity(order.quantity)}
                </span>
              </p>
              <p className="number-font">{formatPrice(order.price)}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default OrderHistory
