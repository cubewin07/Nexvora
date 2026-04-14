import { useEffect, useRef, useState } from 'react'

const usePriceAnimation = (value, resetMs = 550) => {
  const previousValue = useRef(value)
  const [direction, setDirection] = useState('flat')

  useEffect(() => {
    let nextDirection = 'flat'

    if (value > previousValue.current) {
      nextDirection = 'up'
    } else if (value < previousValue.current) {
      nextDirection = 'down'
    } else {
      return
    }

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDirection(nextDirection)

    previousValue.current = value

    const timer = setTimeout(() => {
      setDirection('flat')
    }, resetMs)

    return () => clearTimeout(timer)
  }, [value, resetMs])

  return direction
}

export default usePriceAnimation
