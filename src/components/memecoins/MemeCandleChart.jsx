import { CandlestickSeries, createChart } from 'lightweight-charts'
import { useEffect, useRef } from 'react'

const BASE_OPTIONS = {
  layout: {
    background: {
      color: '#080810',
    },
    textColor: 'rgba(136, 136, 170, 0.9)',
    attributionLogo: false,
    fontFamily: 'Inter, sans-serif',
  },
  rightPriceScale: {
    borderColor: 'rgba(255,255,255,0.08)',
    scaleMargins: {
      top: 0.14,
      bottom: 0.14,
    },
  },
  timeScale: {
    borderColor: 'rgba(255,255,255,0.08)',
    timeVisible: true,
    secondsVisible: true,
  },
  grid: {
    vertLines: {
      visible: false,
    },
    horzLines: {
      color: 'rgba(255,255,255,0.04)',
    },
  },
  crosshair: {
    mode: 1,
    vertLine: {
      width: 1,
      color: 'rgba(0, 212, 255, 0.22)',
      style: 0,
    },
    horzLine: {
      width: 1,
      color: 'rgba(0, 212, 255, 0.22)',
      style: 0,
    },
  },
}

const MemeCandleChart = ({ candles }) => {
  const containerRef = useRef(null)
  const chartRef = useRef(null)
  const seriesRef = useRef(null)

  useEffect(() => {
    if (!containerRef.current) {
      return undefined
    }

    let chart
    let resizeObserver

    try {
      chart = createChart(containerRef.current, {
        ...BASE_OPTIONS,
        width: containerRef.current.clientWidth,
        height: containerRef.current.clientHeight,
      })

      const seriesOptions = {
        upColor: '#00ff88',
        downColor: '#ff4466',
        wickUpColor: '#00ff88',
        wickDownColor: '#ff4466',
        borderVisible: false,
        priceLineColor: 'rgba(0, 255, 136, 0.3)',
        lastValueVisible: true,
      }

      const series =
        typeof chart.addSeries === 'function'
          ? chart.addSeries(CandlestickSeries, seriesOptions)
          : chart.addCandlestickSeries(seriesOptions)

      chartRef.current = chart
      seriesRef.current = series

      resizeObserver = new ResizeObserver((entries) => {
        const nextEntry = entries[0]

        if (!nextEntry) {
          return
        }

        const { width, height } = nextEntry.contentRect
        chart.applyOptions({ width, height })
      })

      resizeObserver.observe(containerRef.current)
    } catch {
      // Fail gracefully if chart initialization throws.
    }

    return () => {
      resizeObserver?.disconnect()
      chart?.remove()
      chartRef.current = null
      seriesRef.current = null
    }
  }, [])

  useEffect(() => {
    if (!seriesRef.current) {
      return
    }

    seriesRef.current.setData(candles)

    if (chartRef.current && candles.length > 0) {
      chartRef.current.timeScale().fitContent()
    }
  }, [candles])

  return <div ref={containerRef} className="h-full w-full" />
}

export default MemeCandleChart
