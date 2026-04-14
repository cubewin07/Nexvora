import { motion as Motion } from 'framer-motion'
import { RiFlashlightLine, RiLineChartLine, RiStackLine } from 'react-icons/ri'

const PILLARS = [
  {
    title: 'Unified Platform',
    description: 'Trade all asset classes from one account with one consistent workflow.',
    Icon: RiStackLine,
  },
  {
    title: 'Real-Time Data',
    description: 'Live market pricing with sub-second feeling updates across your dashboard.',
    Icon: RiLineChartLine,
  },
  {
    title: 'Institutional Grade',
    description: 'Built for serious traders and designed to remain approachable for everyone.',
    Icon: RiFlashlightLine,
  },
]

const WhyNexvora = () => {
  return (
    <Motion.section
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
      viewport={{ once: true }}
      className="section-padding"
    >
      <div className="mx-auto max-w-[1200px]">
        <h2 className="text-4xl font-bold tracking-tight text-[var(--text-primary)] md:text-5xl">
          Why Nexvora
        </h2>

        <div className="mt-12 grid gap-5 lg:grid-cols-3">
          {PILLARS.map((pillar) => (
            <Motion.article
              key={pillar.title}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              className="glass-card rounded-2xl px-6 py-6"
            >
              <span className="inline-flex rounded-xl border border-[var(--border)] p-2 text-xl text-[var(--accent-cyan)]">
                <pillar.Icon />
              </span>
              <h3 className="mt-4 text-2xl font-semibold text-[var(--text-primary)]">
                {pillar.title}
              </h3>
              <p className="mt-2 text-sm font-light leading-relaxed text-[var(--text-secondary)]">
                {pillar.description}
              </p>
            </Motion.article>
          ))}
        </div>
      </div>
    </Motion.section>
  )
}

export default WhyNexvora
