import { usePortfolio } from '../../context/PortfolioContext'
import { formatPrice, formatQuantity, formatTime } from '../../utils/formatters'

const TAB_BADGE_CLASS = {
  stocks: 'bg-[rgba(0,212,255,0.15)] text-[var(--accent-cyan)]',
  crypto: 'bg-[rgba(0,255,136,0.15)] text-[var(--accent-green)]',
  memecoins: 'bg-[rgba(255,170,0,0.2)] text-[#ffd17a]',
  futures: 'bg-[rgba(0,212,255,0.15)] text-[var(--accent-cyan)]',
}

const TAB_LABEL = {
  stocks: 'STOCK',
  crypto: 'CRYPTO',
  memecoins: 'MEME',
  futures: 'FUT',
}

const OrderHistory = () => {
  const { orders } = usePortfolio()

  return (
    <div className="glass-card flex min-h-[300px] flex-col rounded-2xl p-4">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-xs uppercase tracking-[0.14em] text-[var(--text-muted)]">
          Order History
        </p>
        <p className="number-font text-xs text-[var(--text-secondary)]">
          {orders.length} entries
        </p>
      </div>

      <div className="max-h-[360px] space-y-2 overflow-y-auto pr-1">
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
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="number-font text-xs text-[var(--text-secondary)]">
                {formatTime(order.timestamp)}
              </p>

              <div className="flex items-center gap-1.5">
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-[0.08em] ${TAB_BADGE_CLASS[order.tab]}`}
                >
                  {TAB_LABEL[order.tab]}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-[0.08em] ${
                    order.side === 'buy'
                      ? 'bg-[rgba(0,255,136,0.16)] text-[var(--accent-green)]'
                      : 'bg-[rgba(255,68,102,0.16)] text-[var(--red)]'
                  }`}
                >
                  {order.side.toUpperCase()}
                </span>
                {order.eventType === 'liquidation' && (
                  <span className="rounded-full bg-[rgba(255,68,102,0.14)] px-2 py-0.5 text-[10px] font-semibold tracking-[0.08em] text-[var(--red)]">
                    LIQ
                  </span>
                )}
              </div>
            </div>

            <div className="mt-2 grid grid-cols-[1fr_auto_auto] items-center gap-2 text-sm text-[var(--text-primary)]">
              <p className="min-w-0 truncate font-medium">{order.symbol}</p>
              <p className="number-font text-xs text-[var(--text-secondary)]">
                x{formatQuantity(order.quantity)}
              </p>
              <p className="number-font inline-block min-w-[90px] text-right">
                {formatPrice(order.price)}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default OrderHistory
