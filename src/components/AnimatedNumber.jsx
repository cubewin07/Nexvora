import { animate } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'

const DEFAULT_EASE = [0.16, 1, 0.3, 1]

const AnimatedNumber = ({ value, formatter, className = '' }) => {
  const [displayValue, setDisplayValue] = useState(value)
  const currentValue = useRef(value)

  useEffect(() => {
    const controls = animate(currentValue.current, value, {
      duration: 0.55,
      ease: DEFAULT_EASE,
      onUpdate: (latest) => {
        currentValue.current = latest
        setDisplayValue(latest)
      },
    })

    return () => controls.stop()
  }, [value])

  return <span className={className}>{formatter(displayValue)}</span>
}

export default AnimatedNumber
