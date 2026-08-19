import { useState } from 'react'
import { useLocation, Link, Navigate } from 'react-router-dom'
import type { ConfirmedBooking } from '../types'

const NEXT_STEPS = [
  {
    label: 'Booking received',
    detail: 'Your booking is in our system and the ops team has been notified.',
    done: true,
  },
  {
    label: 'Crew assigned',
    detail: "We'll confirm a crew and give you a collection time window.",
    done: false,
  },
  {
    label: 'Items collected',
    detail: 'Your crew arrives at the agreed time and clears your items.',
    done: false,
  },
  {
    label: 'Responsibly disposed',
    detail: 'Items are sorted for reuse, recycling, or responsible disposal.',
    done: false,
  },
]

export default function ConfirmationPage() {
  const { state } = useLocation()
  const [copied, setCopied] = useState(false)

  if (!state || !(state as ConfirmedBooking).id) {
    return <Navigate to="/" replace />
  }

  const booking = state as ConfirmedBooking
  const firstName = booking.customerName.split(' ')[0]
  const totalQty = booking.quote.items.reduce((sum, i) => sum + i.quantity, 0)

  async function copy() {
    await navigator.clipboard.writeText(booking.id).catch(() => {})
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-green-50 to-gray-50">

      {/* ── Hero ───────────────────────────────────────────────── */}
      <div className="bg-white border-b border-gray-100">
        <div
          className="max-w-3xl mx-auto px-4 py-14 text-center"
          style={{ animation: 'fade-up 0.5s ease-out both' }}
        >
          {/* Pulsing success icon */}
          <div className="relative inline-flex mb-6">
            <div
              className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center"
              style={{ animation: 'scale-in 0.5s cubic-bezier(0.16,1,0.3,1) 0.1s both' }}
            >
              <svg className="w-10 h-10 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <span className="absolute inset-0 rounded-full bg-green-200 animate-ping opacity-25" />
          </div>

          <h1
            className="text-3xl font-bold text-gray-900 mb-2"
            style={{ animation: 'fade-up 0.5s ease-out 0.2s both' }}
          >
            You're all set, {firstName}!
          </h1>
          <p
            className="text-gray-400 text-sm max-w-xs mx-auto"
            style={{ animation: 'fade-up 0.5s ease-out 0.3s both' }}
          >
            Your collection of {totalQty} item{totalQty !== 1 ? 's' : ''} is booked.
            We'll confirm a time window with you soon.
          </p>
        </div>
      </div>

      {/* ── Body ────────────────────────────────────────────────── */}
      <div className="max-w-3xl mx-auto px-4 py-10">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-6">

          {/* Left column: reference + details + price */}
          <div
            className="md:col-span-3 space-y-4"
            style={{ animation: 'fade-up 0.5s ease-out 0.35s both' }}
          >
            {/* Reference */}
            <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">
                Booking reference
              </p>
              <div className="flex items-center gap-3">
                <p className="font-mono text-sm text-gray-800 flex-1 truncate select-all">{booking.id}</p>
                <button
                  onClick={copy}
                  className={`flex-shrink-0 text-xs border rounded-lg px-3 py-1.5 font-medium transition-all ${
                    copied
                      ? 'bg-green-50 border-green-200 text-green-700'
                      : 'bg-gray-50 border-gray-200 text-gray-500 hover:bg-white hover:border-gray-300'
                  }`}
                >
                  {copied ? '✓ Copied' : 'Copy'}
                </button>
              </div>
            </div>

            {/* Collection details */}
            <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-4">
                Collection details
              </p>
              <div className="grid grid-cols-2 gap-x-6 gap-y-4 text-sm">
                <div>
                  <p className="text-xs text-gray-400 mb-0.5">Name</p>
                  <p className="text-gray-900 font-medium">{booking.customerName}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-400 mb-0.5">Postcode</p>
                  <p className="text-gray-900 font-medium font-mono tracking-wide">
                    {booking.postcode.toUpperCase()}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-400 mb-0.5">Status</p>
                  <span className="inline-flex items-center gap-1.5 bg-amber-50 border border-amber-100 text-amber-700 text-xs font-semibold px-2.5 py-1 rounded-full">
                    <span className="w-1.5 h-1.5 bg-amber-500 rounded-full" />
                    Pending
                  </span>
                </div>
                <div>
                  <p className="text-xs text-gray-400 mb-0.5">Items</p>
                  <p className="text-gray-900 font-medium">{totalQty} item{totalQty !== 1 ? 's' : ''}</p>
                </div>
              </div>
            </div>

            {/* Price breakdown */}
            <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-4">
                Price breakdown
              </p>
              <div className="space-y-2">
                {booking.quote.items.map(item => (
                  <div key={item.id} className="flex justify-between text-sm">
                    <span className="text-gray-500 truncate mr-2">{item.name} × {item.quantity}</span>
                    <span className="text-gray-900 tabular-nums flex-shrink-0">
                      £{item.lineTotal.toFixed(2)}
                    </span>
                  </div>
                ))}

                <div className="border-t border-gray-100 pt-3 mt-1 space-y-1.5">
                  <div className="flex justify-between text-sm text-gray-400">
                    <span>Items subtotal</span>
                    <span className="tabular-nums">£{booking.quote.itemsTotal.toFixed(2)}</span>
                  </div>
                  {booking.quote.surcharge > 0 && (
                    <div className="flex justify-between text-sm text-gray-400">
                      <span>London surcharge</span>
                      <span className="tabular-nums">£{booking.quote.surcharge.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between font-bold text-gray-900 text-base pt-2 border-t border-gray-100">
                    <span>Total</span>
                    <span className="text-green-700 tabular-nums">£{booking.quote.total.toFixed(2)}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right column: what happens next */}
          <div
            className="md:col-span-2"
            style={{ animation: 'fade-up 0.5s ease-out 0.5s both' }}
          >
            <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-5">
                What happens next
              </p>

              <div>
                {NEXT_STEPS.map((step, i) => (
                  <div key={i} className="flex gap-3">
                    {/* Icon + connector line */}
                    <div className="flex flex-col items-center">
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-sm font-bold ${
                          step.done
                            ? 'bg-green-100 text-green-700'
                            : 'bg-gray-100 text-gray-400'
                        }`}
                      >
                        {step.done ? (
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                          </svg>
                        ) : (
                          <span>{i + 1}</span>
                        )}
                      </div>
                      {i < NEXT_STEPS.length - 1 && (
                        <div
                          className={`w-px my-1 flex-1 ${step.done ? 'bg-green-200' : 'bg-gray-100'}`}
                          style={{ minHeight: '28px' }}
                        />
                      )}
                    </div>

                    {/* Text */}
                    <div className="pb-5 pt-1 min-w-0">
                      <p className={`text-sm font-semibold mb-0.5 ${step.done ? 'text-gray-900' : 'text-gray-400'}`}>
                        {step.label}
                      </p>
                      <p className="text-xs text-gray-400 leading-relaxed">{step.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-5 text-center space-y-2">
              <Link
                to="/"
                className="block text-sm text-gray-400 hover:text-green-600 transition-colors"
              >
                ← Make another booking
              </Link>
              <Link
                to="/dispatch"
                className="block text-xs text-gray-300 hover:text-gray-500 transition-colors"
              >
                Dispatch view →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
