import { createPortal } from 'react-dom'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { ConfirmedBooking } from '../types'

interface Props {
  booking: ConfirmedBooking
  onClose: () => void
}

export default function BookingConfirmationModal({ booking, onClose }: Props) {
  const [copied, setCopied] = useState(false)
  const [visible, setVisible] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    const frame = requestAnimationFrame(() => setVisible(true))
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      cancelAnimationFrame(frame)
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [onClose])

  async function copy() {
    await navigator.clipboard.writeText(booking.id).catch(() => {})
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  function viewDetails() {
    onClose()
    navigate('/confirmation', { state: booking })
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4"
      style={{ animation: 'backdrop-in 0.25s ease-out both' }}
      onClick={e => { if (e.target === e.currentTarget) onClose() }}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" aria-hidden="true" />

      {/* Card */}
      <div
        className="relative bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden"
        style={{ animation: 'modal-in 0.45s cubic-bezier(0.16, 1, 0.3, 1) 0.05s both' }}
      >
        {/* Top accent bar */}
        <div className="h-1 w-full bg-gradient-to-r from-green-500 via-emerald-400 to-teal-400" />

        <div className="p-7">
          {/* Close */}
          <button
            onClick={onClose}
            aria-label="Close"
            className="absolute top-5 right-5 w-8 h-8 flex items-center justify-center text-gray-300 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-colors"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          {/* Animated SVG checkmark */}
          <div
            className="flex justify-center mb-5"
            style={{ animation: 'fade-up 0.4s ease-out 0.2s both' }}
          >
            <svg className="w-[72px] h-[72px]" viewBox="0 0 52 52" aria-hidden="true">
              {/* Static fill */}
              <circle cx="26" cy="26" r="25" fill="#f0fdf4" />
              {/* Animated ring */}
              <circle
                cx="26" cy="26" r="23"
                fill="none"
                stroke="#16a34a"
                strokeWidth="2"
                strokeLinecap="round"
                strokeDasharray="144.5"
                strokeDashoffset="144.5"
                style={{
                  transformOrigin: '26px 26px',
                  transform: 'rotate(-90deg)',
                  animation: 'draw-circle 0.55s ease-out 0.3s forwards',
                }}
              />
              {/* Animated check */}
              <path
                fill="none"
                stroke="#16a34a"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M14.5 26.5 l7 7 l15 -15"
                strokeDasharray="56"
                strokeDashoffset="56"
                style={{ animation: 'draw-check 0.35s ease-out 0.78s forwards' }}
              />
            </svg>
          </div>

          {/* Title */}
          <div
            className="text-center mb-5"
            style={{ animation: 'fade-up 0.4s ease-out 0.35s both' }}
          >
            <h2 id="confirm-title" className="text-xl font-bold text-gray-900 mb-1">
              Booking confirmed!
            </h2>
            <p className="text-sm text-gray-400">
              Thanks, {booking.customerName.split(' ')[0]}. We'll be in touch to confirm your slot.
            </p>
          </div>

          {/* Reference card */}
          <div
            className="bg-gray-50 rounded-xl px-4 py-3 mb-4 flex items-center gap-3"
            style={{ animation: 'fade-up 0.4s ease-out 0.45s both' }}
          >
            <div className="flex-1 min-w-0">
              <p className="text-xs text-gray-400 font-medium mb-0.5">Booking reference</p>
              <p className="font-mono text-xs text-gray-700 truncate select-all">{booking.id}</p>
            </div>
            <button
              onClick={copy}
              className={`flex-shrink-0 text-xs border rounded-lg px-3 py-1.5 transition-all font-medium ${
                copied
                  ? 'bg-green-50 border-green-200 text-green-700'
                  : 'bg-white border-gray-200 text-gray-500 hover:border-gray-300 hover:text-gray-800'
              }`}
            >
              {copied ? '✓ Copied' : 'Copy'}
            </button>
          </div>

          {/* Quote breakdown */}
          <div
            className="mb-5 space-y-1.5"
            style={{ animation: 'fade-up 0.4s ease-out 0.5s both' }}
          >
            {booking.quote.items.map(item => (
              <div key={item.id} className="flex justify-between text-sm text-gray-500">
                <span className="truncate mr-2">{item.name} × {item.quantity}</span>
                <span className="flex-shrink-0 tabular-nums">£{item.lineTotal.toFixed(2)}</span>
              </div>
            ))}
            {booking.quote.surcharge > 0 && (
              <div className="flex justify-between text-sm text-gray-400">
                <span>London surcharge</span>
                <span className="tabular-nums">£{booking.quote.surcharge.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between font-bold text-gray-900 pt-2 border-t border-gray-100">
              <span>Total</span>
              <span className="text-green-700 tabular-nums">£{booking.quote.total.toFixed(2)}</span>
            </div>
          </div>

          {/* Actions */}
          <div
            className="flex flex-col gap-2"
            style={{ animation: 'fade-up 0.4s ease-out 0.58s both' }}
          >
            <button
              onClick={viewDetails}
              className="w-full py-3 bg-green-600 text-white font-semibold rounded-2xl hover:bg-green-700 active:bg-green-800 transition-colors text-sm shadow-sm"
            >
              View full booking details
            </button>
            <button
              onClick={onClose}
              className="w-full py-2 text-sm text-gray-400 hover:text-gray-600 transition-colors"
            >
              Make another booking
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  )
}
