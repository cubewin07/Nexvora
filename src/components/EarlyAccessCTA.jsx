import { motion as Motion } from 'framer-motion'
import { useState } from 'react'

const EarlyAccessCTA = () => {
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')

  const handleSubmit = (event) => {
    event.preventDefault()

    if (!email.trim()) {
      setMessage('Please enter an email to join the waitlist.')
      return
    }

    setEmail('')
    setMessage('Success. You are on the Nexvora early access waitlist.')
  }

  return (
    <Motion.section
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
      viewport={{ once: true }}
      className="section-padding"
    >
      <div className="mx-auto max-w-[920px] rounded-3xl border border-[var(--border)] bg-[rgba(15,15,26,0.85)] px-6 py-14 text-center shadow-[0_30px_80px_rgba(0,0,0,0.35)]">
        <h2 className="text-4xl font-bold tracking-tight text-[var(--text-primary)] md:text-5xl">
          Be the first to trade on Nexvora
        </h2>

        <form
          onSubmit={handleSubmit}
          className="mx-auto mt-9 flex w-full max-w-xl flex-col gap-3 sm:flex-row"
        >
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="Enter your email"
            className="h-12 flex-1 rounded-xl border border-[var(--border)] bg-[rgba(255,255,255,0.03)] px-4 text-sm text-[var(--text-primary)] outline-none transition-colors duration-300 placeholder:text-[var(--text-muted)] focus:border-[var(--accent-cyan)]"
          />

          <Motion.button
            type="submit"
            whileHover={{ y: -1, boxShadow: '0 0 18px rgba(0,255,136,0.2)' }}
            whileTap={{ scale: 0.97 }}
            className="interactive-glow h-12 rounded-xl bg-[var(--accent-green)] px-6 text-sm font-semibold text-[#06160d]"
          >
            Join Waitlist
          </Motion.button>
        </form>

        {message && (
          <p className="mt-4 text-sm text-[var(--accent-green)]">{message}</p>
        )}
      </div>
    </Motion.section>
  )
}

export default EarlyAccessCTA
