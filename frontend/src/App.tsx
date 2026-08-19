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
            className="inline-flex items-center rounded-full bg-gradient-to-r from-green-500 to-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-md shadow-green-200 transition-all hover:-translate-y-0.5 hover:from-green-600 hover:to-emerald-700 hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2"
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
