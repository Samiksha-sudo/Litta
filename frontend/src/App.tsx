import { Routes, Route, Link, useLocation } from 'react-router-dom'
import BookingFlow from './pages/BookingFlow'
import DispatchView from './pages/DispatchView'
import ConfirmationPage from './pages/ConfirmationPage'

export default function App() {
  const { pathname } = useLocation()

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 font-bold text-gray-900 text-lg">
            <span className="text-green-600">🌿</span> Litta
          </Link>
          <Link
            to={pathname === '/dispatch' ? '/' : '/dispatch'}
            className="text-sm text-gray-500 hover:text-gray-800 transition-colors"
          >
            {pathname === '/dispatch' ? '← Book a collection' : 'Dispatch view →'}
          </Link>
        </div>
      </header>

      <Routes>
        <Route path="/" element={<BookingFlow />} />
        <Route path="/dispatch" element={<DispatchView />} />
        <Route path="/confirmation" element={<ConfirmationPage />} />
      </Routes>
    </div>
  )
}
