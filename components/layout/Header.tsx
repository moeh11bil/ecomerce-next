"use client"
import Link from "next/link"
import { ShoppingCart, Menu, X } from "lucide-react"
import { useCart } from "@/lib/store"
import { ReactNode, useState, useEffect } from "react"
import { api } from "@/lib/api"

export default function Header({ children }: { children?: ReactNode }) {
  const { items } = useCart()
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [storeName, setStoreName] = useState("MyShop")
  const total = items.reduce((s, i) => s + i.quantity, 0)

  useEffect(() => {
    api.settings.get().then(s => setStoreName(s.storeName))
  }, [])

  return (
    <>
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-gray-100 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          {/* Logo */}
          <Link href="/" className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
            {storeName}
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-8">
            <Link href="/" className="text-sm font-medium text-gray-700 hover:text-blue-600 transition">
              Beranda
            </Link>
            <Link href="/products" className="text-sm font-medium text-gray-700 hover:text-blue-600 transition">
              Produk
            </Link>
            <Link href="/promo" className="text-sm font-medium text-gray-700 hover:text-blue-600 transition">
              Promo
            </Link>
            <Link href="/track-order" className="text-sm font-medium text-gray-700 hover:text-blue-600 transition">
              Lacak
            </Link>
          </nav>

          {/* Right Section */}
          <div className="flex items-center gap-3">
            {children}
            
            {/* Cart */}
            <Link href="/cart" className="relative p-2 hover:bg-gray-100 rounded-full transition group">
              <div className="relative">
                <ShoppingCart className="h-5 w-5 text-gray-600 group-hover:text-blue-600 transition" />
                {total > 0 && (
                  <span className="absolute -top-2 -right-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-xs w-5 h-5 flex items-center justify-center rounded-full shadow-lg animate-bounce">
                    {total}
                  </span>
                )}
              </div>
            </Link>

            {/* Mobile Menu Button */}
            <button 
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="md:hidden p-2 hover:bg-gray-100 rounded-full transition"
            >
              {isMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Menu */}
      {isMenuOpen && (
        <div className="fixed inset-0 z-40 bg-white pt-16 px-4 md:hidden animate-slide-down">
          <div className="flex flex-col gap-4 mt-8">
            <Link href="/" className="text-lg font-medium py-3 border-b" onClick={() => setIsMenuOpen(false)}>
              Beranda
            </Link>
            <Link href="/products" className="text-lg font-medium py-3 border-b" onClick={() => setIsMenuOpen(false)}>
              Produk
            </Link>
            <Link href="/promo" className="text-lg font-medium py-3 border-b" onClick={() => setIsMenuOpen(false)}>
              Promo
            </Link>
            <Link href="/track-order" className="text-lg font-medium py-3 border-b" onClick={() => setIsMenuOpen(false)}>
              Lacak Pesanan
            </Link>
            <Link href="/account" className="text-lg font-medium py-3 border-b" onClick={() => setIsMenuOpen(false)}>
              Akun Saya
            </Link>
          </div>
        </div>
      )}
    </>
  )
}