import { AnimatePresence, motion as Motion } from 'framer-motion'
import { usePortfolio } from '../context/PortfolioContext'

const TOAST_STYLE = {
  success: {
    titleClass: 'text-[var(--accent-green)]',
    borderClass: 'border-l-[var(--accent-green)]',
  },
  info: {
    titleClass: 'text-[var(--accent-cyan)]',
    borderClass: 'border-l-[var(--accent-cyan)]',
  },
  error: {
    titleClass: 'text-[var(--red)]',
    borderClass: 'border-l-[var(--red)]',
  },
  warning: {
    titleClass: 'text-[#ffbf4d]',
    borderClass: 'border-l-[#ffaa00]',
  },
}

const ToastStack = () => {
  const { toasts, removeToast } = usePortfolio()
  const visibleToasts = toasts.slice(-3)

  return (
    <div className="pointer-events-none fixed bottom-6 right-6 z-[120] flex w-[320px] max-w-[90vw] flex-col gap-3">
      <AnimatePresence>
        {visibleToasts.map((toast) => (
          <Motion.button
            key={toast.id}
            type="button"
            onClick={() => removeToast(toast.id)}
            className={`pointer-events-auto rounded-xl border border-[rgba(255,255,255,0.14)] border-l-[3px] bg-[rgba(22,22,37,0.95)] px-4 py-3 text-left text-sm text-[var(--text-primary)] shadow-[0_14px_40px_rgba(0,0,0,0.35)] ${TOAST_STYLE[toast.type]?.borderClass ?? TOAST_STYLE.success.borderClass}`}
            initial={{ opacity: 0, x: 20, y: 16 }}
            animate={{ opacity: 1, x: 0, y: 0 }}
            exit={{ opacity: 0, x: 30 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          >
            <p
              className={`text-xs uppercase tracking-[0.14em] ${TOAST_STYLE[toast.type]?.titleClass ?? TOAST_STYLE.success.titleClass}`}
            >
              {toast.title}
            </p>
            <p className="mt-1 font-medium">{toast.message}</p>
          </Motion.button>
        ))}
      </AnimatePresence>
    </div>
  )
}

export default ToastStack
