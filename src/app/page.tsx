'use client'

import Link from 'next/link'
import { useAuth } from '@/hooks/useAuth'

export default function HomePage() {
  const { user, loading } = useAuth()

  return (
    <main className="min-h-screen">
      {/* Skip link for accessibility */}
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <h1 className="text-xl font-bold text-gray-900">
              Super Bowl Squares
            </h1>
            <nav className="flex items-center gap-4" aria-label="Main navigation">
              {loading ? (
                <div className="h-10 w-24 bg-gray-200 animate-pulse rounded-lg" />
              ) : user ? (
                <>
                  <Link
                    href="/dashboard"
                    className="btn-secondary"
                  >
                    Dashboard
                  </Link>
                  <Link
                    href="/profile"
                    className="flex items-center gap-2 text-gray-700 hover:text-gray-900"
                  >
                    <span className="sr-only">Profile for </span>
                    {user.displayName}
                  </Link>
                </>
              ) : (
                <>
                  <Link href="/login" className="btn-secondary">
                    Log In
                  </Link>
                  <Link href="/signup" className="btn-primary">
                    Sign Up
                  </Link>
                </>
              )}
            </nav>
          </div>
        </div>
      </header>

      {/* Hero section */}
      <section
        id="main-content"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24"
      >
        <div className="text-center">
          <h2 className="text-4xl sm:text-5xl font-bold text-gray-900 mb-6">
            Super Bowl Squares Auction
          </h2>
          <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
            A 7x7 grid of AFC vs NFC playoff matchups. Bid with points, own squares,
            and win the pot if your matchup becomes the Super Bowl.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            {user ? (
              <>
                <Link href="/rooms/create" className="btn-primary text-lg px-8 py-3">
                  Create Room
                </Link>
                <Link href="/rooms/join" className="btn-secondary text-lg px-8 py-3">
                  Join Room
                </Link>
              </>
            ) : (
              <>
                <Link href="/signup" className="btn-primary text-lg px-8 py-3">
                  Get Started
                </Link>
                <Link href="/login" className="btn-secondary text-lg px-8 py-3">
                  Log In
                </Link>
              </>
            )}
          </div>
        </div>

        {/* How it works */}
        <div className="mt-24">
          <h3 className="text-2xl font-bold text-center text-gray-900 mb-12">
            How It Works
          </h3>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="card p-6 text-center">
              <div
                className="w-12 h-12 bg-primary-100 text-primary-600 rounded-full flex items-center justify-center mx-auto mb-4 text-xl font-bold"
                aria-hidden="true"
              >
                1
              </div>
              <h4 className="text-lg font-semibold mb-2">Create or Join</h4>
              <p className="text-gray-600">
                Host creates a room with buy-in amount and settings.
                Players join via invite link.
              </p>
            </div>
            <div className="card p-6 text-center">
              <div
                className="w-12 h-12 bg-primary-100 text-primary-600 rounded-full flex items-center justify-center mx-auto mb-4 text-xl font-bold"
                aria-hidden="true"
              >
                2
              </div>
              <h4 className="text-lg font-semibold mb-2">Bid on Squares</h4>
              <p className="text-gray-600">
                Use your 100 points to bid on matchup squares.
                Each square is an AFC vs NFC team pairing.
              </p>
            </div>
            <div className="card p-6 text-center">
              <div
                className="w-12 h-12 bg-primary-100 text-primary-600 rounded-full flex items-center justify-center mx-auto mb-4 text-xl font-bold"
                aria-hidden="true"
              >
                3
              </div>
              <h4 className="text-lg font-semibold mb-2">Win the Pot</h4>
              <p className="text-gray-600">
                Owner of the actual Super Bowl matchup wins the entire cash pot!
              </p>
            </div>
          </div>
        </div>

        {/* Features */}
        <div className="mt-24">
          <h3 className="text-2xl font-bold text-center text-gray-900 mb-12">
            Features
          </h3>
          <ul className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 text-center">
            <li className="card p-4">
              <span className="text-2xl mb-2 block" aria-hidden="true">🎯</span>
              <span className="font-medium">Real-time Bidding</span>
            </li>
            <li className="card p-4">
              <span className="text-2xl mb-2 block" aria-hidden="true">⏱️</span>
              <span className="font-medium">Auction Timers</span>
            </li>
            <li className="card p-4">
              <span className="text-2xl mb-2 block" aria-hidden="true">📱</span>
              <span className="font-medium">Mobile Friendly</span>
            </li>
            <li className="card p-4">
              <span className="text-2xl mb-2 block" aria-hidden="true">🔒</span>
              <span className="font-medium">Reserve Phase</span>
            </li>
          </ul>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-400 py-8 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p>Super Bowl Squares Auction</p>
        </div>
      </footer>
    </main>
  )
}
