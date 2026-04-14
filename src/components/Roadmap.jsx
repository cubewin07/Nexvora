import { motion as Motion } from 'framer-motion'

const MILESTONES = [
  { quarter: 'Q2 2025', title: 'Beta Launch' },
  { quarter: 'Q3 2025', title: 'Mobile App' },
  { quarter: 'Q4 2025', title: 'Futures & Leverage' },
  { quarter: 'Q1 2026', title: 'Institutional API' },
]

const Roadmap = () => {
  return (
    <Motion.section
      id="roadmap"
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
      viewport={{ once: true }}
      className="section-padding"
    >
      <div className="mx-auto max-w-[1200px]">
        <h2 className="text-4xl font-bold tracking-tight text-[var(--text-primary)] md:text-5xl">
          Product Roadmap
        </h2>

        <div className="relative mt-12 hidden md:block">
          <div className="absolute left-0 right-0 top-9 h-px bg-[var(--border)]" />
          <div className="grid gap-4 md:grid-cols-4">
            {MILESTONES.map((milestone) => (
              <Motion.div
                key={milestone.quarter}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                className="relative pt-12"
              >
                <span className="absolute left-0 top-8 h-2.5 w-2.5 rounded-full bg-[var(--accent-green)] shadow-[0_0_12px_var(--accent-green)]" />
                <div className="glass-card rounded-xl px-4 py-4">
                  <p className="number-font text-xs uppercase tracking-[0.12em] text-[var(--text-muted)]">
                    {milestone.quarter}
                  </p>
                  <p className="mt-2 text-sm font-medium text-[var(--text-primary)]">
                    {milestone.title}
                  </p>
                </div>
              </Motion.div>
            ))}
          </div>
        </div>

        <div className="mt-10 space-y-4 md:hidden">
          {MILESTONES.map((milestone) => (
            <Motion.div
              key={milestone.quarter}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="glass-card rounded-xl px-4 py-4"
            >
              <p className="number-font text-xs uppercase tracking-[0.12em] text-[var(--text-muted)]">
                {milestone.quarter}
              </p>
              <p className="mt-2 text-sm font-medium text-[var(--text-primary)]">
                {milestone.title}
              </p>
            </Motion.div>
          ))}
        </div>
      </div>
    </Motion.section>
  )
}

export default Roadmap
