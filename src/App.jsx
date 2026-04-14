import EarlyAccessCTA from './components/EarlyAccessCTA'
import FeaturesSection from './components/FeaturesSection'
import Footer from './components/Footer'
import Hero from './components/Hero'
import MarketTicker from './components/MarketTicker'
import Navbar from './components/Navbar'
import Roadmap from './components/Roadmap'
import ToastStack from './components/ToastStack'
import WhyNexvora from './components/WhyNexvora'
import TradingDashboard from './components/dashboard/TradingDashboard'
import { PortfolioProvider } from './context/PortfolioContext'
import usePriceFeed from './hooks/usePriceFeed'

const App = () => {
  const { prices, assetsByCategory, marketTabs, tickerItems } = usePriceFeed()

  const scrollToSection = (id) => {
    const section = document.getElementById(id)

    if (!section) {
      return
    }

    section.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <PortfolioProvider>
      <div className="min-h-screen overflow-x-clip bg-[var(--bg-base)] text-[var(--text-primary)]">
        <Navbar onNavigate={scrollToSection} />

        <main>
          <Hero
            onStartTrading={() => scrollToSection('dashboard')}
            onWatchDemo={() => scrollToSection('features')}
          />
          <MarketTicker items={tickerItems} />
          <FeaturesSection />
          <WhyNexvora />
          <Roadmap />
          <EarlyAccessCTA />

          <section id="dashboard" className="section-padding pt-12 md:pt-16">
            <TradingDashboard
              assetsByCategory={assetsByCategory}
              marketTabs={marketTabs}
              prices={prices}
            />
          </section>
        </main>

        <Footer onNavigate={scrollToSection} />
        <ToastStack />
      </div>
    </PortfolioProvider>
  )
}

export default App
