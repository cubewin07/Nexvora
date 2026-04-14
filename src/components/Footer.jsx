const Footer = ({ onNavigate }) => {
  return (
    <footer className="border-t border-[var(--border)] px-5 pb-8 pt-12 lg:px-10">
      <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-6">
        <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">
                Nexvora
              </span>
              <span className="h-2.5 w-2.5 rounded-full bg-[var(--accent-green)] shadow-[0_0_12px_var(--accent-green)]" />
            </div>
            <p className="mt-2 text-sm font-light text-[var(--text-secondary)]">
              Interactive cross-market trading simulation.
            </p>
          </div>

          <div className="flex items-center gap-6 text-sm text-[var(--text-secondary)]">
            <button
              type="button"
              onClick={() => onNavigate('features')}
              className="transition-colors duration-300 hover:text-[var(--text-primary)]"
            >
              Features
            </button>
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="transition-colors duration-300 hover:text-[var(--text-primary)]"
            >
              Markets
            </button>
            <button
              type="button"
              onClick={() => onNavigate('roadmap')}
              className="transition-colors duration-300 hover:text-[var(--text-primary)]"
            >
              Roadmap
            </button>
          </div>
        </div>

        <p className="text-xs leading-relaxed text-[var(--text-muted)]">
          Nexvora is a simulated trading environment. All trades are virtual and
          for demonstration purposes only.
        </p>
      </div>
    </footer>
  )
}

export default Footer
