import { useState, useEffect, useCallback, useRef } from 'react'
import { getCatalogue, getQuote, createBooking } from '../api/client'
import type { CatalogueItem, QuoteResult, ConfirmedBooking } from '../types'
import BookingConfirmationModal from '../components/BookingConfirmationModal'

type Basket = Record<string, number>

const CATEGORIES = ['all', 'furniture', 'appliances', 'electronics', 'general', 'garden']
const CATEGORY_LABELS: Record<string, string> = {
  all: 'All', furniture: 'Furniture', appliances: 'Appliances',
  electronics: 'Electronics', general: 'General', garden: 'Garden',
}

const CATEGORY_ICONS: Record<string, string> = {
  furniture: '🛋️', appliances: '🏠', electronics: '📺', general: '🗑️', garden: '🌿',
}

function ItemImage({ item }: { item: CatalogueItem }) {
  const [failed, setFailed] = useState(false)

  if (!item.imageUrl || failed) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100">
        <span className="text-4xl" role="img" aria-label={item.category}>
          {CATEGORY_ICONS[item.category] ?? '📦'}
        </span>
      </div>
    )
  }

  return (
    <img
      src={item.imageUrl}
      alt={item.name}
      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
      onError={() => setFailed(true)}
    />
  )
}

export default function BookingFlow() {
  const [catalogue, setCatalogue]       = useState<CatalogueItem[]>([])
  const [loadingCat, setLoadingCat]     = useState(true)
  const [category, setCategory]         = useState('all')
  const [basket, setBasket]             = useState<Basket>({})
  const [postcode, setPostcode]         = useState('')
  const [name, setName]                 = useState('')
  const [email, setEmail]               = useState('')
  const [quote, setQuote]               = useState<QuoteResult | null>(null)
  const [quoteError, setQuoteError]     = useState('')
  const [quoteLoading, setQuoteLoading] = useState(false)
  const [submitting, setSubmitting]       = useState(false)
  const [submitError, setSubmitError]     = useState('')
  const [confirmed, setConfirmed]         = useState<ConfirmedBooking | null>(null)
  const [catalogueError, setCatalogueError] = useState('')
  const debounceRef = useRef<ReturnType<typeof setTimeout>>()

  const loadCatalogue = useCallback(async () => {
    setLoadingCat(true)
    setCatalogueError('')

    try {
      setCatalogue(await getCatalogue())
    } catch {
      setCatalogueError('Unable to load the catalogue. Please try again.')
    } finally {
      setLoadingCat(false)
    }
  }, [])

  useEffect(() => {
    void loadCatalogue()
  }, [loadCatalogue])

  const basketItems = Object.entries(basket)
    .filter(([, qty]) => qty > 0)
    .map(([id, qty]) => ({ id, qty }))

  useEffect(() => {
    clearTimeout(debounceRef.current)
    if (basketItems.length === 0 || postcode.trim().length < 5) {
      setQuote(null); setQuoteError(''); return
    }
    debounceRef.current = setTimeout(async () => {
      setQuoteLoading(true); setQuoteError('')
      try {
        setQuote(await getQuote(basketItems, postcode.trim()))
      } catch (err) {
        setQuoteError(err instanceof Error ? err.message : 'Invalid postcode')
        setQuote(null)
      } finally {
        setQuoteLoading(false)
      }
    }, 400)
    return () => clearTimeout(debounceRef.current)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(basketItems), postcode])

  const setQty = useCallback((id: string, delta: number) => {
    setBasket(prev => ({ ...prev, [id]: Math.max(0, (prev[id] ?? 0) + delta) }))
  }, [])

  const filtered = category === 'all'
    ? catalogue
    : catalogue.filter(i => i.category === category)

  const totalItems = Object.values(basket).reduce((a, b) => a + b, 0)
  const canBook = !!quote && name.trim().length > 0 && email.trim().length > 0 && !submitting

  async function handleBook() {
    if (!canBook) return
    setSubmitting(true); setSubmitError('')
    try {
      const booking = await createBooking({
        customerName: name.trim(),
        customerEmail: email.trim(),
        items: basketItems,
        postcode: postcode.trim(),
      })
      setConfirmed({
        id: booking.id,
        customerName: name.trim(),
        postcode: postcode.trim().toUpperCase(),
        quote: quote!,
      })
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Booking failed. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  function reset() {
    setConfirmed(null); setBasket({}); setPostcode('')
    setName(''); setEmail(''); setQuote(null); setSubmitError('')
  }

  // ── Main flow ───────────────────────────────────────────────────
  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Book a collection</h1>
        <p className="text-gray-400 mt-1 text-sm">Select items, enter your postcode and get an instant quote.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

        {/* ── Catalogue ── */}
        <div className="lg:col-span-2">
          {/* Category tabs */}
          <div className="flex gap-2 flex-wrap mb-6">
            {CATEGORIES.map(cat => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
                  category === cat
                    ? 'bg-green-600 text-white shadow-sm'
                    : 'bg-white text-gray-600 border border-gray-200 hover:border-gray-300'
                }`}
              >
                {cat !== 'all' && <span className="mr-1">{CATEGORY_ICONS[cat]}</span>}
                {CATEGORY_LABELS[cat]}
              </button>
            ))}
          </div>

          {/* Items grid */}
          {loadingCat ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="rounded-2xl overflow-hidden bg-gray-100 animate-pulse">
                  <div className="h-40 bg-gray-200" />
                  <div className="p-4 space-y-2">
                    <div className="h-4 bg-gray-200 rounded w-3/4" />
                    <div className="h-3 bg-gray-200 rounded w-1/2" />
                  </div>
                </div>
              ))}
            </div>
          ) : catalogueError ? (
            <div className="rounded-2xl border border-red-100 bg-red-50 p-6 text-center">
              <p className="text-sm text-red-600">{catalogueError}</p>
              <button
                onClick={() => void loadCatalogue()}
                className="mt-3 text-sm font-semibold text-red-700 hover:underline"
              >
                Try again
              </button>
            </div>
          ) : filtered.length === 0 ? (
            <p className="text-gray-400 text-sm py-8 text-center">No items in this category</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {filtered.map(item => {
                const qty = basket[item.id] ?? 0
                return (
                  <div
                    key={item.id}
                    className={`group bg-white rounded-2xl border overflow-hidden transition-all duration-200 shadow-sm hover:shadow-lg ${
                      qty > 0
                        ? 'border-green-400 ring-2 ring-green-100'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    {/* Image */}
                    <div className="relative h-40 overflow-hidden bg-gray-100">
                      <ItemImage item={item} />
                      {/* Category badge */}
                      <span className="absolute bottom-2 left-2 bg-white/90 backdrop-blur-sm text-xs font-medium text-gray-600 px-2 py-0.5 rounded-full capitalize shadow-sm">
                        {item.category}
                      </span>
                      {/* Qty badge */}
                      {qty > 0 && (
                        <div className="absolute top-2 right-2 w-7 h-7 bg-green-600 text-white text-xs font-bold rounded-full flex items-center justify-center shadow-md">
                          {qty}
                        </div>
                      )}
                    </div>

                    {/* Card body */}
                    <div className="p-3.5 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-semibold text-gray-900 text-sm leading-snug truncate">{item.name}</p>
                        <p className="text-green-700 font-bold text-sm mt-0.5">
                          £{item.baseFee.toFixed(2)}
                          <span className="text-gray-400 font-normal text-xs ml-1">/ item</span>
                        </p>
                      </div>
                      {/* Qty controls */}
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        <button
                          onClick={() => setQty(item.id, -1)}
                          disabled={qty === 0}
                          className="w-8 h-8 rounded-full border border-gray-200 text-gray-500 flex items-center justify-center hover:border-gray-400 hover:text-gray-700 disabled:opacity-25 disabled:cursor-not-allowed text-lg font-bold leading-none transition-colors"
                        >−</button>
                        <span className="w-5 text-center text-sm font-bold text-gray-900 tabular-nums">{qty}</span>
                        <button
                          onClick={() => setQty(item.id, 1)}
                          className="w-8 h-8 rounded-full bg-green-600 text-white flex items-center justify-center hover:bg-green-700 active:bg-green-800 text-lg font-bold leading-none transition-colors shadow-sm"
                        >+</button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* ── Sidebar: Quote + Details ── */}
        <div className="space-y-4">

          {/* Postcode */}
          <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm">
            <label htmlFor="postcode" className="block text-sm font-semibold text-gray-700 mb-2">UK Postcode</label>
            <input
              id="postcode"
              type="text"
              value={postcode}
              onChange={e => setPostcode(e.target.value.toUpperCase())}
              placeholder="e.g. SW1A 2AA"
              maxLength={8}
              className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm font-mono tracking-wider focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
            />
          </div>

          {/* Quote */}
          <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm">
            <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-1.5">
              <span>Your quote</span>
              {totalItems > 0 && (
                <span className="bg-green-100 text-green-700 text-xs font-bold px-2 py-0.5 rounded-full">
                  {totalItems} item{totalItems !== 1 ? 's' : ''}
                </span>
              )}
            </h3>

            {totalItems === 0 && (
              <p className="text-sm text-gray-400 py-2">← Select items to see a quote</p>
            )}
            {totalItems > 0 && postcode.length < 5 && (
              <p className="text-sm text-gray-400 py-2">Enter your postcode above</p>
            )}
            {quoteLoading && (
              <div className="space-y-2 py-1">
                <div className="h-4 bg-gray-100 rounded animate-pulse" />
                <div className="h-4 bg-gray-100 rounded animate-pulse w-2/3" />
                <div className="h-5 bg-gray-100 rounded animate-pulse w-1/2 mt-2" />
              </div>
            )}
            {quoteError && !quoteLoading && (
              <p className="text-sm text-red-500">{quoteError}</p>
            )}
            {quote && !quoteLoading && (
              <div className="space-y-1.5">
                {quote.items.map(item => (
                  <div key={item.id} className="flex justify-between text-sm text-gray-600">
                    <span className="truncate mr-2">{item.name} × {item.quantity}</span>
                    <span className="flex-shrink-0 tabular-nums">£{item.lineTotal.toFixed(2)}</span>
                  </div>
                ))}
                {quote.surcharge > 0 && (
                  <div className="flex justify-between text-sm text-gray-400 pt-1">
                    <span>London surcharge</span>
                    <span className="tabular-nums">£{quote.surcharge.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between font-bold text-gray-900 pt-2 border-t border-gray-100 mt-1">
                  <span>Total</span>
                  <span className="text-green-700 tabular-nums">£{quote.total.toFixed(2)}</span>
                </div>
              </div>
            )}
          </div>

          {/* Customer details */}
          <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-3 shadow-sm">
            <h3 className="font-semibold text-gray-900">Your details</h3>
            <div>
              <label htmlFor="customer-name" className="block text-xs text-gray-500 mb-1">Full name</label>
              <input
                id="customer-name"
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="Jane Smith"
                className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
              />
            </div>
            <div>
              <label htmlFor="customer-email" className="block text-xs text-gray-500 mb-1">Email</label>
              <input
                id="customer-email"
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="jane@example.com"
                className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
              />
            </div>
          </div>

          {submitError && (
            <p className="text-sm text-red-500 px-1">{submitError}</p>
          )}

          <button
            onClick={handleBook}
            disabled={!canBook}
            className="w-full py-3.5 bg-green-600 text-white font-semibold rounded-2xl hover:bg-green-700 active:bg-green-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors text-sm shadow-sm"
          >
            {submitting
              ? 'Booking…'
              : quote
                ? `Book now — £${quote.total.toFixed(2)}`
                : 'Book now'}
          </button>

          {!canBook && totalItems > 0 && (
            <p className="text-xs text-gray-400 text-center">
              {!quote ? 'Enter a valid UK postcode' : 'Fill in your details above'}
            </p>
          )}
        </div>
      </div>

      {confirmed && (
        <BookingConfirmationModal booking={confirmed} onClose={reset} />
      )}
    </div>
  )
}
