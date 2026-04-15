import { Navigate, Route, Routes } from 'react-router-dom'
import ToastStack from './components/ToastStack'
import { PortfolioProvider } from './context/PortfolioContext'
import HomePage from './pages/HomePage'
import MemecoinsPage from './pages/MemecoinsPage'

const App = () => {
  return (
    <PortfolioProvider>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/memecoins" element={<MemecoinsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <ToastStack />
    </PortfolioProvider>
  )
}

export default App
