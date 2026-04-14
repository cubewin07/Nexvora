import { AnimatePresence, motion as Motion } from 'framer-motion'
import { usePortfolio } from '../context/PortfolioContext'

const ToastStack = () => {
  const { toasts, removeToast } = usePortfolio()

  return (
    <div className="pointer-events-none fixed bottom-6 right-6 z-[120] flex w-[320px] max-w-[90vw] flex-col gap-3">
      <AnimatePresence>
        {toasts.map((toast) => (
          <Motion.button
            key={toast.id}
            type="button"
            onClick={() => removeToast(toast.id)}
            className="pointer-events-auto rounded-xl border border-[var(--border)] bg-[rgba(22,22,37,0.95)] px-4 py-3 text-left text-sm text-[var(--text-primary)] shadow-[0_14px_40px_rgba(0,0,0,0.35)]"
            initial={{ opacity: 0, x: 20, y: 16 }}
            animate={{ opacity: 1, x: 0, y: 0 }}
            exit={{ opacity: 0, x: 30 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          >
            <p className="text-xs uppercase tracking-[0.14em] text-[var(--accent-green)]">
              Trade Confirmed
            </p>
            <p className="mt-1 font-medium">{toast.message}</p>
          </Motion.button>
        ))}
      </AnimatePresence>
    </div>
  )
}

export default ToastStack
