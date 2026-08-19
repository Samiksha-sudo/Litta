import { useState, useEffect, useCallback } from 'react'
import { getBookings, getCrews, assignCrew, updateStatus } from '../api/client'
import type { Booking, Crew } from '../types'

const STATUS_STYLES: Record<string, string> = {
  PENDING:   'bg-amber-100 text-amber-800',
  ASSIGNED:  'bg-blue-100 text-blue-800',
  COMPLETED: 'bg-green-100 text-green-800',
}

export default function DispatchView() {
  const [bookings, setBookings]     = useState<Booking[]>([])
  const [crews, setCrews]           = useState<Crew[]>([])
  const [loading, setLoading]       = useState(true)
  const [error, setError]           = useState('')
  const [actionErrors, setActionErrors] = useState<Record<string, string>>({})
  const [selectedCrews, setSelectedCrews] = useState<Record<string, string>>({})
  const [lastRefresh, setLastRefresh]   = useState<Date>(new Date())

  const today = new Date().toISOString().slice(0, 10)

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true)
    try {
      const [b, c] = await Promise.all([getBookings(), getCrews()])
      setBookings(b)
      setCrews(c)
      setError('')
      setLastRefresh(new Date())
    } catch {
      setError('Failed to load bookings. Check the API is running.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
    const interval = setInterval(() => load(true), 10_000)
    return () => clearInterval(interval)
  }, [load])

  async function handleAssign(bookingId: string, crewId: string) {
    try {
      await assignCrew(bookingId, crewId)
      await load(true)
      setActionErrors(prev => ({ ...prev, [bookingId]: '' }))
      setSelectedCrews(prev => ({ ...prev, [bookingId]: '' }))
    } catch (err) {
      setSelectedCrews(prev => ({ ...prev, [bookingId]: '' }))
      setActionErrors(prev => ({
        ...prev,
        [bookingId]: err instanceof Error ? err.message : 'Failed to assign crew',
      }))
    }
  }

  async function handleComplete(bookingId: string) {
    try {
      await updateStatus(bookingId, 'COMPLETED')
      await load(true)
      setActionErrors(prev => ({ ...prev, [bookingId]: '' }))
    } catch (err) {
      setActionErrors(prev => ({
        ...prev,
        [bookingId]: err instanceof Error ? err.message : 'Failed to update status',
      }))
    }
  }

  const pending   = bookings.filter(b => b.status === 'PENDING').length
  const assigned  = bookings.filter(b => b.status === 'ASSIGNED').length
  const completed = bookings.filter(b => b.status === 'COMPLETED').length

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">

      {/* Header */}
      <div className="flex items-start justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Dispatch</h1>
          <p className="text-gray-400 text-sm mt-1">
            {today} · auto-refreshes every 10s
            {lastRefresh && (
              <span className="ml-2 text-gray-300">
                · last updated {lastRefresh.toLocaleTimeString()}
              </span>
            )}
          </p>
        </div>
        <button
          onClick={() => load()}
          className="text-sm border border-gray-200 text-gray-500 rounded-lg px-3 py-2 hover:bg-gray-50 transition-colors"
        >
          ↻ Refresh
        </button>
      </div>

      {/* Stats row */}
      {!loading && bookings.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 p-5 text-white shadow-lg shadow-amber-200">
            <div className="absolute -right-3 -top-5 text-7xl opacity-20">⏳</div>
            <p className="text-xs font-bold uppercase tracking-widest text-amber-50">Pending</p>
            <p className="mt-2 text-4xl font-bold tabular-nums">{pending}</p>
            <p className="mt-1 text-xs text-amber-50">Needs crew assignment</p>
          </div>

          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 p-5 text-white shadow-lg shadow-blue-200">
            <div className="absolute -right-3 -top-5 text-7xl opacity-20">🚚</div>
            <p className="text-xs font-bold uppercase tracking-widest text-blue-100">Assigned</p>
            <p className="mt-2 text-4xl font-bold tabular-nums">{assigned}</p>
            <p className="mt-1 text-xs text-blue-100">Crew is allocated</p>
          </div>

          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-500 to-green-600 p-5 text-white shadow-lg shadow-emerald-200">
            <div className="absolute -right-3 -top-5 text-7xl opacity-20">✓</div>
            <p className="text-xs font-bold uppercase tracking-widest text-emerald-100">Completed</p>
            <p className="mt-2 text-4xl font-bold tabular-nums">{completed}</p>
            <p className="mt-1 text-xs text-emerald-100">Collection finished</p>
          </div>
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-20 bg-gray-100 rounded-xl animate-pulse" />
          ))}
        </div>
      )}

      {/* Error */}
      {!loading && error && (
        <div className="text-center py-20">
          <p className="text-red-500 font-medium">{error}</p>
          <button onClick={() => load()} className="mt-3 text-sm text-gray-400 hover:underline">Try again</button>
        </div>
      )}

      {/* Empty */}
      {!loading && !error && bookings.length === 0 && (
        <div className="text-center py-24 text-gray-400">
          <p className="text-5xl mb-4">📋</p>
          <p className="text-lg font-medium text-gray-500">No bookings today</p>
          <p className="text-sm mt-1">Bookings will appear here once customers place orders</p>
        </div>
      )}

      {/* Table */}
      {!loading && !error && bookings.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
          <table className="w-full text-sm min-w-[900px]">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50 text-xs font-semibold text-gray-400 uppercase tracking-wide">
                <th className="text-left px-5 py-3">Ref</th>
                <th className="text-left px-5 py-3">Customer</th>
                <th className="text-left px-5 py-3">Items</th>
                <th className="text-left px-5 py-3">Postcode</th>
                <th className="text-left px-5 py-3">Quote</th>
                <th className="text-left px-5 py-3">Status</th>
                <th className="text-left px-5 py-3">Crew</th>
                <th className="px-5 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {bookings.map(booking => (
                <tr key={booking.id} className="hover:bg-gray-50/50 transition-colors">
                  <td className="px-5 py-4 font-mono text-xs text-gray-400">
                    {booking.id.slice(0, 8)}
                  </td>
                  <td className="px-5 py-4">
                    <p className="font-medium text-gray-900">{booking.customerName}</p>
                    <p className="text-xs text-gray-400">{booking.customerEmail}</p>
                  </td>
                  <td className="px-5 py-4">
                    <p className="text-gray-700">
                      {booking.items.length} item{booking.items.length !== 1 ? 's' : ''}
                    </p>
                    <p className="text-xs text-gray-400 max-w-xs truncate">
                      {booking.items.map(i => `${i.name} ×${i.quantity}`).join(', ')}
                    </p>
                  </td>
                  <td className="px-5 py-4 font-mono text-sm text-gray-700">{booking.postcode}</td>
                  <td className="px-5 py-4 font-semibold text-gray-900">
                    £{booking.total.toFixed(2)}
                  </td>
                  <td className="px-5 py-4">
                    <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold ${STATUS_STYLES[booking.status]}`}>
                      {booking.status}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    {booking.status === 'PENDING' ? (
                      <select
                        aria-label="Assign crew"
                        value={selectedCrews[booking.id] ?? ''}
                        onChange={e => {
                          const crewId = e.target.value
                          setSelectedCrews(prev => ({ ...prev, [booking.id]: crewId }))
                          if (crewId) handleAssign(booking.id, crewId)
                        }}
                        className="text-xs border border-gray-200 rounded-lg px-2.5 py-1.5 text-gray-700 focus:outline-none focus:ring-2 focus:ring-green-500 bg-white"
                      >
                        <option value="" disabled>Assign crew…</option>
                        {crews.map(crew => (
                          <option key={crew.id} value={crew.id}>
                            {crew.name} ({crew.vehicle})
                          </option>
                        ))}
                      </select>
                    ) : (
                      <div>
                        <p className="text-sm text-gray-700 font-medium">{booking.crewName ?? '—'}</p>
                        {booking.crewVehicle && (
                          <p className="text-xs text-gray-400">{booking.crewVehicle}</p>
                        )}
                      </div>
                    )}
                  </td>
                  <td className="px-5 py-4">
                    <div>
                      {booking.status === 'ASSIGNED' && (
                        <button
                          onClick={() => handleComplete(booking.id)}
                          className="text-xs bg-green-600 text-white px-3 py-1.5 rounded-lg hover:bg-green-700 font-semibold transition-colors whitespace-nowrap"
                        >
                          Mark complete
                        </button>
                      )}
                      {actionErrors[booking.id] && (
                        <p className="text-xs text-red-500 mt-1 max-w-28">{actionErrors[booking.id]}</p>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
