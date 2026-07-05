"use client"
import Image from "next/image"
import ProductCard from "@/components/product/ProductCard"
import { Button } from "@/components/ui/Button"
import { ArrowRight, Sparkles, Truck, Shield, Clock, Crown, Gift } from "lucide-react"
import Link from "next/link"
import { useState, useEffect } from "react"
import { api } from "@/lib/api"
import { Product } from "@/lib/types"

export default function Home() {
  const [settings, setSettings] = useState({ storeName: "MyShop", heroImage: "" })
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([])

  useEffect(() => {
    api.settings.get().then(setSettings)
    api.products.list(1, 20).then(data => {
      const filtered = data.products
        .filter((p) => p.rating >= 4.0)
        .slice(0, 4)
      setFeaturedProducts(filtered)
    })
  }, [])
  
  return (
    <>
      {/* Hero Section - More Compact & Elegant */}
      <section className="relative text-white overflow-hidden bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-900">
        {settings.heroImage && (
          <Image src={settings.heroImage} alt="Hero Background" fill unoptimized className="absolute inset-0 w-full h-full object-cover opacity-20" />
        )}
        
        {/* Decorative Elements */}
        <div className="absolute top-0 right-0 w-80 h-80 bg-white/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-white/5 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2" />
        
        <div className="relative max-w-7xl mx-auto px-4 py-16 md:py-20 lg:py-24">
          <div className="max-w-3xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-md rounded-full px-4 py-1.5 mb-6 border border-white/20">
              <Sparkles className="w-3.5 h-3.5 text-yellow-300" />
              <span className="text-xs md:text-sm font-medium tracking-wide">✨ Premium Selection 2025 ✨</span>
            </div>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight mb-4 leading-tight">
              Belanja Modern
              <span className="block bg-gradient-to-r from-yellow-300 via-pink-300 to-purple-300 bg-clip-text text-transparent">
                Tanpa Batas
              </span>
            </h1>
            <p className="text-base md:text-lg text-indigo-100 mb-6 max-w-2xl mx-auto">
              Selamat datang di <span className="font-semibold text-white">{settings.storeName}</span>. Temukan ribuan produk berkualitas premium dengan harga terbaik.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/products">
                <Button className="bg-white text-indigo-900 hover:bg-gray-100 text-base px-6 py-2.5 rounded-full shadow-xl hover:shadow-lg transition-all duration-300 group">
                  Belanja Sekarang 
                  <ArrowRight className="ml-2 w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </Button>
              </Link>
              <Link href="#featured">
                <Button variant="secondary" className="bg-white/10 backdrop-blur-md border border-white/30 text-white hover:bg-white/20 text-base px-6 py-2.5 rounded-full transition-all duration-300">
                  Lihat Koleksi
                </Button>
              </Link>
            </div>
            
            {/* Stats - More Compact */}
            <div className="grid grid-cols-3 gap-4 mt-10 pt-6 border-t border-white/20">
              <div className="text-center">
                <div className="text-xl md:text-2xl font-bold">10K+</div>
                <div className="text-xs text-indigo-200 mt-1">Produk Premium</div>
              </div>
              <div className="text-center">
                <div className="text-xl md:text-2xl font-bold">50K+</div>
                <div className="text-xs text-indigo-200 mt-1">Pelanggan Puas</div>
              </div>
              <div className="text-center">
                <div className="text-xl md:text-2xl font-bold">4.9⭐</div>
                <div className="text-xs text-indigo-200 mt-1">Rating</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features - More Elegant with hover effects */}
      <section className="py-16 bg-gradient-to-b from-white to-gray-50">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center mb-10">
            <h2 className="text-sm font-semibold text-indigo-600 uppercase tracking-wider mb-2">Keunggulan Kami</h2>
            <p className="text-2xl md:text-3xl font-bold text-gray-900">Kenapa Harus <span className="text-indigo-600">Belanja di Sini?</span></p>
            <div className="w-20 h-0.5 bg-gradient-to-r from-indigo-600 to-purple-600 mx-auto mt-3 rounded-full"></div>
          </div>
          
          <div className="flex gap-2 pb-4 lg:grid lg:grid-cols-3 lg:gap-6 overflow-x-auto lg:overflow-visible no-scrollbar">
            <div className="group relative bg-white rounded-xl p-4 shadow-md hover:shadow-xl transition-all duration-300 border border-gray-100 flex-shrink-0 w-[30vw] min-w-[100px] lg:w-auto text-center lg:text-left lg:p-6">
              <div className="absolute inset-0 bg-gradient-to-br from-indigo-50 to-purple-50 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
              <div className="relative flex flex-col items-center lg:flex-row lg:items-start gap-2 lg:gap-4">
                <div className="w-10 h-10 lg:w-12 lg:h-12 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center shadow-md shrink-0">
                  <Truck className="w-5 h-5 lg:w-6 lg:h-6 text-white" />
                </div>
                <div>
                  <h3 className="text-xs lg:text-lg font-bold text-gray-900 mb-0.5 lg:mb-2">Gratis Ongkir</h3>
                  <p className="text-[10px] lg:text-sm text-gray-600 truncate">Min. Rp 100K</p>
                </div>
              </div>
            </div>
            
            <div className="group relative bg-white rounded-xl p-4 shadow-md hover:shadow-xl transition-all duration-300 border border-gray-100 flex-shrink-0 w-[30vw] min-w-[100px] lg:w-auto text-center lg:text-left lg:p-6">
              <div className="absolute inset-0 bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
              <div className="relative flex flex-col items-center lg:flex-row lg:items-start gap-2 lg:gap-4">
                <div className="w-10 h-10 lg:w-12 lg:h-12 bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl flex items-center justify-center shadow-md shrink-0">
                  <Shield className="w-5 h-5 lg:w-6 lg:h-6 text-white" />
                </div>
                <div>
                  <h3 className="text-xs lg:text-lg font-bold text-gray-900 mb-0.5 lg:mb-2">Garansi</h3>
                  <p className="text-[10px] lg:text-sm text-gray-600 truncate">30 Hari</p>
                </div>
              </div>
            </div>
            
            <div className="group relative bg-white rounded-xl p-4 shadow-md hover:shadow-xl transition-all duration-300 border border-gray-100 flex-shrink-0 w-[30vw] min-w-[100px] lg:w-auto text-center lg:text-left lg:p-6">
              <div className="absolute inset-0 bg-gradient-to-br from-purple-50 to-pink-50 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
              <div className="relative flex flex-col items-center lg:flex-row lg:items-start gap-2 lg:gap-4">
                <div className="w-10 h-10 lg:w-12 lg:h-12 bg-gradient-to-br from-purple-500 to-pink-600 rounded-xl flex items-center justify-center shadow-md shrink-0">
                  <Clock className="w-5 h-5 lg:w-6 lg:h-6 text-white" />
                </div>
                <div>
                  <h3 className="text-xs lg:text-lg font-bold text-gray-900 mb-0.5 lg:mb-2">Cepat</h3>
                  <p className="text-[10px] lg:text-sm text-gray-600 truncate">1-2 Hari</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Flash Sale Banner - Compact & Elegant */}
      <section className="py-12 bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-48 h-48 bg-white/10 rounded-full blur-2xl" />
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/10 rounded-full blur-2xl" />
        <div className="max-w-7xl mx-auto px-4 relative">
          <div className="text-center text-white">
            <div className="inline-flex items-center gap-2 bg-white/20 backdrop-blur-md rounded-full px-3 py-1 mb-4">
              <Gift className="w-3.5 h-3.5" />
              <span className="text-xs font-semibold">FLASH SALE</span>
            </div>
            <h2 className="text-2xl md:text-3xl font-bold mb-2">Diskon Sampai 70%</h2>
            <p className="text-indigo-100 mb-5 text-sm">Waktu terbatas! Dapatkan produk favorit Anda dengan harga spesial</p>
            <Link href="/promo">
              <Button className="bg-white text-indigo-600 hover:bg-gray-100 px-6 py-2 rounded-full text-sm font-semibold shadow-lg">
                Ambil Diskon <ArrowRight className="ml-2 w-4 h-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Featured Products - With Larger Add to Cart Button */}
      <section id="featured" className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center mb-10">
            <div className="inline-flex items-center gap-2 bg-indigo-50 rounded-full px-3 py-1 mb-3">
              <Crown className="w-3.5 h-3.5 text-indigo-600" />
              <span className="text-xs font-semibold text-indigo-600">Pilihan Terbaik</span>
            </div>
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-gray-900 mb-2">
              Produk <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-purple-600">Unggulan</span>
            </h2>
            <p className="text-gray-500 text-sm max-w-2xl mx-auto">Koleksi produk dengan rating tertinggi dari pelanggan setia kami</p>
          </div>
          
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
            {featuredProducts.map((product, idx) => (
              <div 
                key={product.id} 
                className="animate-fade-in-up" 
                style={{ animationDelay: `${idx * 0.1}s` }}
              >
                <ProductCard product={product} />
              </div>
            ))}
          </div>
          
          <div className="text-center mt-10">
            <Link href="/products">
              <Button variant="secondary" className="border-2 border-indigo-600 text-indigo-600 hover:bg-indigo-600 hover:text-white px-6 py-2.5 rounded-full text-base transition-all duration-300">
                Lihat Semua Produk <ArrowRight className="ml-2 w-4 h-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Custom CSS to override ProductCard button styles */}
      <style jsx global>{`
        /* Make ProductCard add to cart button larger */
        .product-card .add-to-cart-btn,
        .product-card button:has(.shopping-cart-icon),
        .product-card a:has(+ button),
        div[class*="ProductCard"] button,
        .product-card button {
          padding: 0.625rem 1rem !important;
          font-size: 0.875rem !important;
          font-weight: 600 !important;
          border-radius: 0.75rem !important;
          transition: all 0.2s ease !important;
        }
        
        /* If there's any icon inside button, adjust spacing */
        .product-card button svg {
          width: 1.125rem !important;
          height: 1.125rem !important;
          margin-right: 0.5rem !important;
        }
        
        /* Ensure hover effect is smooth */
        .product-card button:hover {
          transform: translateY(-1px) !important;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15) !important;
        }
        
        /* Animation keyframes */
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        .animate-fade-in-up {
          animation: fadeInUp 0.5s ease-out forwards;
        }
      `}</style>
    </>
  )
}