"use client"
import Image from "next/image"
import Link from "next/link"
import { useCart } from "@/lib/store"
import { formatCurrency, getCategoryName } from "@/lib/utils"
import { Button } from "@/components/ui/Button"
import { Trash2, ShoppingBag, ArrowRight, Minus, Plus, Tag, Shield, CreditCard, Heart, ChevronDown, ChevronUp } from "lucide-react"
import { useState, useEffect, useRef } from "react"
import { getSession } from "@/actions/session"
import { api } from "@/lib/api"
import toast from "react-hot-toast"
import { WishlistItem, Product } from "@/lib/types"

export default function CartPage() {
  const { items, removeItem, updateQuantity, clearCart, total, addItem } = useCart()
  const [promoCode, setPromoCode] = useState("")
  const [autoDiscount, setAutoDiscount] = useState(0)
  const [codeDiscount, setCodeDiscount] = useState(0)
  const [wishlist, setWishlist] = useState<WishlistItem[]>([])
  const [token, setToken] = useState<string | null>(null)
  const [showWishlist, setShowWishlist] = useState(false)

  const [appliedPromo, setAppliedPromo] = useState<string | null>(null)
  const [autoPromoName, setAutoPromoName] = useState<string | null>(null)
  const [itemDiscounts, setItemDiscounts] = useState<Record<string, { promoPrice: number; pct: number; promoName: string }>>({})
  const [taxEnabled, setTaxEnabled] = useState(true)
  const [taxRate, setTaxRate] = useState(11)
  const [shippingFlatRate, setShippingFlatRate] = useState(20000)
  const [shippingFreeMin, setShippingFreeMin] = useState(100000)

  useEffect(() => {
    getSession().then(s => {
      if (s?.token) {
        setToken(s.token)
        api.account.wishlist.list(s.token).then(setWishlist).catch(() => {})
      }
    })
    api.settings.get().then(s => {
      setTaxEnabled(s.taxEnabled)
      setTaxRate(s.taxRate)
      setShippingFlatRate(s.shippingFlatRate)
      setShippingFreeMin(s.shippingFreeMin)
    }).catch(() => {})
  }, [])

  const subtotal = total()
  const discount = autoDiscount + codeDiscount
  const taxableAmount = Math.max(0, subtotal - discount)
  const shipping = shippingFreeMin > 0 && subtotal >= shippingFreeMin ? 0 : shippingFlatRate
  const tax = taxEnabled ? Math.round(taxableAmount * taxRate / 100) : 0
  const grandTotal = taxableAmount + shipping + tax

  const wishlistItemIds = new Map(wishlist.map((w) => [w.productId, w.id]))
  const wishlistNotInCart = wishlist.filter((w) => !items.some(i => i.id === w.productId))

  const prevItemsLength = useRef(items.length)

  // Auto-apply product-specific promos (no code needed)
  useEffect(() => {
    if (items.length === 0) {
      if (prevItemsLength.current !== 0) {
        prevItemsLength.current = 0
        setItemDiscounts({})
        setAutoDiscount(0)
        setAutoPromoName(null)
      }
      return
    }
    prevItemsLength.current = items.length
    let cancelled = false
    let total = 0
    let name: string | null = null
    const perItem: Record<string, { promoPrice: number; pct: number; promoName: string }> = {}
    api.promos.active().then(data => {
      for (const promo of data.promos) {
        if (promo.productIds.length === 0) continue
        const matchingItems = items.filter(i => promo.productIds.includes(i.id))
        if (matchingItems.length > 0) {
          const pct = parseFloat(promo.discount.replace("%", "")) / 100
          const sub = matchingItems.reduce((sum, i) => sum + i.price * i.quantity, 0)
          total += Math.round(sub * pct)
          if (!name) name = promo.name
          for (const item of matchingItems) {
            perItem[item.id] = {
              promoPrice: Math.round(item.price * (1 - pct)),
              pct: Math.round(pct * 100),
              promoName: promo.name,
            }
          }
        }
      }
      if (!cancelled) {
        setItemDiscounts(perItem)
        setAutoDiscount(total)
        setAutoPromoName(name)
      }
    }).catch(() => {})
    return () => { cancelled = true }
  }, [items])

  const applyPromo = async () => {
    if (!promoCode) return
    try {
      const result = await api.promos.validate(promoCode, items.map(i => ({ productId: i.id, price: i.price, quantity: i.quantity })))
      if (result.valid && result.discount !== undefined) {
        setCodeDiscount(result.discount)
        setAppliedPromo(promoCode)
        toast.success(`Diskon ${result.promo?.discount} berhasil!`)
      } else {
        toast.error(result.error || "Kode promo tidak valid")
        setCodeDiscount(0)
        setAppliedPromo(null)
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Kode promo tidak valid")
      setCodeDiscount(0)
      setAppliedPromo(null)
    }
  }

  const handleAddToCart = (w: WishlistItem) => {
    addItem({ ...w.product, category: w.product.category ?? "" } as Product)
    setWishlist(prev => prev.filter(item => item.id !== w.id))
  }

  const toggleWishlist = async (productId: string, productName: string) => {
    if (!token) {
      toast.error("Silakan login dulu")
      return
    }
    const existingId = wishlistItemIds.get(productId)
    if (existingId) {
      try {
        await api.account.wishlist.remove(existingId, token)
        setWishlist(prev => prev.filter(w => w.id !== existingId))
        toast.success(`${productName} dihapus dari wishlist`)
        window.dispatchEvent(new Event("wishlistChanged"))
      } catch { toast.error("Gagal menghapus dari wishlist") }
    } else {
      try {
        const w = await api.account.wishlist.add(productId, token)
        setWishlist(prev => [...prev, w])
        removeItem(productId)
        toast.success(`${productName} dipindahkan ke wishlist`)
        window.dispatchEvent(new Event("wishlistChanged"))
      } catch { toast.error("Gagal menambahkan ke wishlist") }
    }
  }

  if (items.length === 0 && wishlistNotInCart.length === 0) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="text-center py-12 max-w-md mx-auto">
          <div className="w-24 h-24 bg-gradient-to-br from-gray-100 to-gray-200 rounded-full flex items-center justify-center mx-auto mb-6">
            <ShoppingBag className="w-12 h-12 text-gray-400" />
          </div>
          <h1 className="text-3xl font-bold mb-3 bg-gradient-to-r from-gray-800 to-gray-600 bg-clip-text text-transparent">
            Keranjang Kosong
          </h1>
          <p className="text-gray-500 mb-8">Yuk, isi keranjangmu dengan produk favorit!</p>
          <Link href="/products">
            <Button variant="primary" size="lg">
              Mulai Belanja <ArrowRight className="ml-2 w-4 h-4" />
            </Button>
          </Link>
        </div>
      </div>
    )
  }

  return (
    <section className="py-8">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold tracking-tight">
              Keranjang Belanja
            </h1>
            <p className="text-gray-500 mt-1">
              {items.length} produk dalam keranjang
            </p>
          </div>
          {items.length > 0 && (
            <Button variant="ghost" onClick={clearCart} className="text-red-600 hover:text-red-700 hover:bg-red-50">
              <Trash2 className="w-4 h-4 mr-2" /> Kosongkan Keranjang
            </Button>
          )}
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-4">
            {items.map((item) => (
              <div key={item.id} className="group bg-white rounded-2xl border border-gray-100 p-4 hover:shadow-lg transition-all duration-300">
                <div className="flex gap-4">
                  <Link href={`/products/${item.slug}`} className="w-24 h-24 md:w-28 md:h-28 bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl overflow-hidden relative shrink-0">
                    <Image src={item.image} alt={item.name} fill className="object-cover group-hover:scale-110 transition-transform duration-300" />
                  </Link>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-col sm:flex-row sm:justify-between gap-2">
                      <div>
                        <Link href={`/products/${item.slug}`} className="font-semibold text-gray-900 hover:text-blue-600 transition line-clamp-1">
                          {item.name}
                        </Link>
                        <p className="text-sm text-gray-500 mt-0.5">{getCategoryName(item.category)}</p>
                        <div className="flex items-center gap-2 mt-2">
                          {itemDiscounts[item.id] ? (
                            <>
                              <p className="font-bold text-red-500">{formatCurrency(itemDiscounts[item.id].promoPrice)}</p>
                              <p className="text-xs text-gray-400 line-through">{formatCurrency(item.price)}</p>
                              <span className="text-xs text-green-600 bg-green-50 px-2 py-0.5 rounded-full">-{itemDiscounts[item.id].pct}%</span>
                            </>
                          ) : (
                            <p className="font-bold text-blue-600">{formatCurrency(item.price)}</p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center justify-between sm:justify-end gap-3">
                        <div className="flex items-center border border-gray-200 rounded-xl overflow-hidden bg-gray-50">
                          <button onClick={() => updateQuantity(item.id, item.quantity - 1)} className="px-3 py-2 hover:bg-gray-200 transition disabled:opacity-50" disabled={item.quantity <= 1}>
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="px-3 py-2 text-sm font-medium min-w-[40px] text-center">{item.quantity}</span>
                          <button onClick={() => updateQuantity(item.id, item.quantity + 1)} className="px-3 py-2 hover:bg-gray-200 transition">
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                        <button onClick={() => toggleWishlist(item.id, item.name)} className={`p-2 rounded-xl transition ${
                          wishlistItemIds.has(item.id)
                            ? "text-pink-500 hover:text-pink-600 hover:bg-pink-50"
                            : "text-gray-400 hover:text-pink-500 hover:bg-pink-50"
                        }`}>
                          <Heart className={`w-4 h-4 ${wishlistItemIds.has(item.id) ? "fill-pink-500" : ""}`} />
                        </button>
                        <button onClick={() => removeItem(item.id)} className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <div className="text-right mt-3 pt-3 border-t border-gray-100">
                      <span className="text-sm text-gray-500">Subtotal: </span>
                      {itemDiscounts[item.id] ? (
                        <>
                          <span className="font-semibold text-red-500">{formatCurrency(itemDiscounts[item.id].promoPrice * item.quantity)}</span>
                          <span className="text-xs text-gray-400 line-through ml-1">{formatCurrency(item.price * item.quantity)}</span>
                        </>
                      ) : (
                        <span className="font-semibold text-gray-900">{formatCurrency(item.price * item.quantity)}</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}

            {wishlistNotInCart.length > 0 && (
              <div className="bg-gradient-to-br from-pink-50 to-rose-50 rounded-2xl border border-pink-100 p-6 shadow-sm">
                <button 
                  onClick={() => setShowWishlist(!showWishlist)}
                  className="flex items-center w-full gap-2 mb-4"
                >
                  <Heart className="w-5 h-5 text-pink-500 fill-pink-500" />
                  <h2 className="text-lg font-bold text-gray-800">Wishlist Saya</h2>
                  <span className="text-sm text-pink-500 ml-auto">{wishlistNotInCart.length} produk</span>
                  {showWishlist ? <ChevronUp className="w-5 h-5 text-pink-500" /> : <ChevronDown className="w-5 h-5 text-pink-500" />}
                </button>
                {showWishlist && (
                  <>
                    <div className="space-y-3 max-h-[320px] overflow-y-auto pr-1">
                      {wishlistNotInCart.map((w) => (
                        <div key={w.id} className="flex items-center gap-3 bg-white rounded-xl p-3 border border-pink-100">
                          <div className="w-14 h-14 bg-gray-100 rounded-lg overflow-hidden shrink-0">
                            {w.product.image && (
                              <Image src={w.product.image} alt={w.product.name} width={56} height={56} unoptimized className="w-full h-full object-cover" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-900 line-clamp-1">{w.product.name}</p>
                            <p className="text-sm font-semibold text-pink-600">{formatCurrency(w.product.price ?? 0)}</p>
                          </div>
                          <Button size="sm" onClick={() => handleAddToCart(w)} className="shrink-0">+ Keranjang</Button>
                        </div>
                      ))}
                    </div>
                    {wishlistNotInCart.length > 3 && (
                      <Link href="/account/wishlist" className="block text-center text-sm text-pink-600 hover:text-pink-700 font-medium mt-3">
                        Lihat semua ({wishlistNotInCart.length} produk) →
                      </Link>
                    )}
                  </>
                )}
              </div>
            )}
          </div>

          <div className="lg:sticky lg:top-24 h-fit">
            <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
              <h2 className="text-xl font-bold mb-4">Ringkasan Belanja</h2>
              {autoPromoName && (
                <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-xl">
                  <p className="text-xs text-green-700 font-medium flex items-center gap-1">
                    <Tag className="w-3 h-3" /> Promo produk: {autoPromoName}
                  </p>
                </div>
              )}
              <div className="mb-6">
                <label className="text-sm font-medium text-gray-700 mb-2 block">Kode Promo</label>
                <div className="flex gap-2">
                  <input type="text" value={promoCode} onChange={e => setPromoCode(e.target.value.toUpperCase())} placeholder="Masukkan kode promo"
                    className="flex-1 px-3 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-sm" />
                  <Button variant="outline" onClick={applyPromo} size="sm"><Tag className="w-3 h-3 mr-1" /> Pakai</Button>
                </div>
              </div>
              <div className="space-y-3 pb-4 border-b border-gray-100">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Subtotal</span>
                  <span className="font-medium">{formatCurrency(subtotal)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Ongkos Kirim</span>
                  <span className="font-medium">{shipping === 0 ? <span className="text-green-600">Gratis</span> : formatCurrency(shipping)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">PPN {taxRate}%</span>
                  <span className="font-medium">{formatCurrency(tax)}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-sm text-green-600">
                    <span>Diskon</span>
                    <span>-{formatCurrency(discount)}</span>
                  </div>
                )}
              </div>
              <div className="pt-4 mb-6">
                <div className="flex justify-between text-lg font-bold">
                  <span>Total</span>
                  <span className="text-2xl text-blue-600">{formatCurrency(grandTotal)}</span>
                </div>
                {shippingFreeMin > 0 && subtotal >= shippingFreeMin && (
                  <div className="flex items-center gap-1 mb-2 text-[11px] text-green-600">
                    <Shield className="w-3 h-3" /> Gratis ongkir untuk pembelian di atas {formatCurrency(shippingFreeMin)}
                  </div>
                )}
              </div>
              <Link href={`/checkout${appliedPromo ? `?promoCode=${appliedPromo}` : ''}`}>
                <Button variant="primary" className="w-full group">
                  <CreditCard className="w-4 h-4 mr-2 group-hover:scale-110 transition" />
                  Lanjut ke Pembayaran
                  <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition" />
                </Button>
              </Link>
              <div className="mt-6 pt-4 border-t border-gray-100">
                <p className="text-xs text-gray-500 text-center mb-3">Metode Pembayaran</p>
                <div className="flex justify-center gap-3">
                  <div className="px-3 py-1.5 bg-gray-50 rounded-lg text-xs font-medium">Visa</div>
                  <div className="px-3 py-1.5 bg-gray-50 rounded-lg text-xs font-medium">Mastercard</div>
                  <div className="px-3 py-1.5 bg-gray-50 rounded-lg text-xs font-medium">BCA</div>
                  <div className="px-3 py-1.5 bg-gray-50 rounded-lg text-xs font-medium">GoPay</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
