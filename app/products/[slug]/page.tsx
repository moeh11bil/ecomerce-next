"use client"
import Image from "next/image"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import { useState, useEffect } from "react"
import { api } from "@/lib/api"
import { formatCurrency, getCategoryName } from "@/lib/utils"
import { Button } from "@/components/ui/Button"
import { useCart } from "@/lib/store"
import { ShoppingCart, ArrowLeft, Heart, Star, MessageSquare } from "lucide-react"
import { getSession } from "@/actions/session"
import toast from "react-hot-toast"
import { Product, Review } from "@/lib/types"

export default function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>()
  const router = useRouter()
  const [product, setProduct] = useState<Product | null>(null)
  const [loading, setLoading] = useState(true)
  const { addItem } = useCart()
  const [inWishlist, setInWishlist] = useState(false)
  const [wishlistItemId, setWishlistItemId] = useState<string | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [reviews, setReviews] = useState<Review[]>([])

  useEffect(() => {
    if (slug) {
      api.products.get(slug)
        .then(p => {
          setProduct(p)
          api.reviews.byProduct(p.id).then(setReviews).catch(() => {})
        })
        .catch(console.error)
        .finally(() => setLoading(false))
    }
  }, [slug])

  useEffect(() => {
    getSession().then(s => {
      if (s?.token) {
        setToken(s.token)
        if (product) {
          api.account.wishlist.list(s.token).then(items => {
            const found = items.find((i) => i.productId === product.id)
            if (found) {
              setInWishlist(true)
              setWishlistItemId(found.id)
            }
          }).catch(() => {})
        }
      }
    })
  }, [product])

  const toggleWishlist = async () => {
    if (!token || !product) {
      toast.error("Silakan login terlebih dahulu")
      return
    }
    try {
      if (inWishlist && wishlistItemId) {
        await api.account.wishlist.remove(wishlistItemId, token)
        setInWishlist(false)
        setWishlistItemId(null)
        toast.success("Dihapus dari wishlist")
        window.dispatchEvent(new Event("wishlistChanged"))
      } else {
        const item = await api.account.wishlist.add(product.id, token) as { id: string }
        setInWishlist(true)
        setWishlistItemId(item.id)
        toast.success("Ditambahkan ke wishlist")
        window.dispatchEvent(new Event("wishlistChanged"))
      }
    } catch {
      toast.error("Gagal memperbarui wishlist")
    }
  }

  if (loading) return <div className="p-8">Memuat produk...</div>
  if (!product) return <div className="p-8">Produk tidak ditemukan.</div>

  return (
    <div className="max-w-4xl mx-auto">
      <Link href="/products" className="inline-flex items-center gap-1 text-sm text-gray-600 hover:text-blue-600 mb-6">
        <ArrowLeft className="w-4 h-4" /> Kembali
      </Link>
      <div className="grid md:grid-cols-2 gap-8">
        <div className="aspect-square bg-gray-100 rounded-xl overflow-hidden relative">
          <Image src={product.image} alt={product.name} fill className="object-cover" />
        </div>
        <div>
          <p className="text-sm text-gray-500 mb-2">{getCategoryName(product.category)}</p>
          <h1 className="text-2xl font-bold mb-2">{product.name}</h1>
          <div className="flex items-center gap-1 mb-4">
            {[1, 2, 3, 4, 5].map(star => (
              <Star key={star} className={`w-5 h-5 ${star <= Math.round(product.rating) ? "fill-yellow-400 text-yellow-400" : "text-gray-300"}`} />
            ))}
            <span className="text-sm text-gray-500 ml-2">{product.rating.toFixed(1)}</span>
          </div>
          <p className="text-3xl font-bold text-blue-600 mb-4">{formatCurrency(product.price)}</p>
          <p className="text-gray-600 mb-6">{product.description}</p>
          {product.stock === 0 ? (
            <p className="text-sm text-red-500 font-semibold mb-6">Stok Habis</p>
          ) : (
            <p className="text-sm text-gray-500 mb-6">Stok: {product.stock} tersedia</p>
          )}
          <div className="flex gap-3">
            <Button variant={product.stock === 0 ? 'secondary' : 'primary'} className="flex-1" disabled={product.stock === 0} onClick={() => {
              if (!token) {
                toast.error("Silakan login terlebih dahulu")
                router.push("/login")
                return
              }
              if (product.stock > 0) addItem(product)
            }}>
              <ShoppingCart className="w-4 h-4 mr-2" /> {product.stock === 0 ? 'Stok Habis' : 'Tambah ke Keranjang'}
            </Button>
            <button
              onClick={toggleWishlist}
              className={`p-3 rounded-xl border transition ${
                inWishlist ? 'bg-pink-50 border-pink-200 text-pink-500' : 'bg-white border-gray-200 text-gray-500 hover:bg-pink-50 hover:border-pink-200'
              }`}
            >
              <Heart className={`w-5 h-5 ${inWishlist ? 'fill-pink-500' : ''}`} />
            </button>
          </div>
        </div>
      </div>

      <section className="mt-12 border-t pt-8">
        <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
          <MessageSquare className="w-5 h-5" /> Ulasan Pembeli
          {reviews.length > 0 && <span className="text-sm text-gray-500 font-normal">({reviews.length})</span>}
        </h2>

        {reviews.length === 0 ? (
          <p className="text-gray-400 text-sm">Belum ada ulasan untuk produk ini.</p>
        ) : (
          <div className="space-y-4">
            {reviews.map(r => (
              <div key={r.id} className="border rounded-xl p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-sm font-semibold text-blue-600">
                      {r.user.name.charAt(0)}
                    </div>
                    <span className="font-medium text-sm">{r.user.name}</span>
                  </div>
                  <span className="text-xs text-gray-400">{new Date(r.createdAt).toLocaleDateString("id-ID", { year: "numeric", month: "long", day: "numeric" })}</span>
                </div>
                <div className="flex items-center gap-0.5 mb-2">
                  {[1, 2, 3, 4, 5].map(star => (
                    <Star key={star} className={`w-4 h-4 ${star <= r.rating ? "fill-yellow-400 text-yellow-400" : "text-gray-200"}`} />
                  ))}
                </div>
                {r.comment && <p className="text-sm text-gray-600">{r.comment}</p>}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
