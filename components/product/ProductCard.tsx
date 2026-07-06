"use client"
import Image from "next/image"
import Link from "next/link"
import { formatCurrency, getCategoryName } from "@/lib/utils"
import { Product } from "@/lib/types"
import { Button } from "@/components/ui/Button"
import { useCart } from "@/lib/store"
import { ShoppingCart, Heart, Eye, Star } from "lucide-react"
import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { api } from "@/lib/api"
import { getSession } from "@/actions/session"
import toast from "react-hot-toast"

let activePromosCache: Array<{ id: string; name: string; discount: string; productIds: string[] }> | null = null
let promosFetchPromise: Promise<void> | null = null

function useActivePromos() {
  const [promos, setPromos] = useState<typeof activePromosCache>(() => activePromosCache)

  useEffect(() => {
    if (activePromosCache) return
    if (!promosFetchPromise) {
      promosFetchPromise = api.promos.active().then(data => {
        activePromosCache = data.promos
        setPromos(data.promos)
      }).catch(() => {})
    } else {
      promosFetchPromise.then(() => setPromos(activePromosCache))
    }
  }, [])

  return promos
}

function calcPromoPrice(price: number, discountStr: string): number {
  if (discountStr.includes("%")) {
    const pct = parseFloat(discountStr.replace("%", ""))
    return Math.round(price * (100 - pct)) / 100
  }
  return price
}

function parseDiscountPct(discountStr: string): number {
  if (discountStr.includes("%")) {
    return parseFloat(discountStr.replace("%", ""))
  }
  return 0
}

export default function ProductCard({ product }: { product: Product }) {
  const { addItem } = useCart()
  const router = useRouter()
  const [isHovered, setIsHovered] = useState(false)
  const [inWishlist, setInWishlist] = useState(false)
  const [wishlistItemId, setWishlistItemId] = useState<string | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const promos = useActivePromos()

  const matchedPromo = promos?.find(p => p.productIds.includes(product.id))
  const discountPct = matchedPromo ? parseDiscountPct(matchedPromo.discount) : 0
  const promoPrice = matchedPromo ? calcPromoPrice(product.price, matchedPromo.discount) : product.price

  useEffect(() => {
    getSession().then(s => {
      if (s?.token) {
        setToken(s.token)
        api.account.wishlist.list(s.token).then(items => {
          const found = items.find((i) => i.productId === product.id)
          if (found) {
            setInWishlist(true)
            setWishlistItemId(found.id)
          }
        }).catch(() => {})
      }
    })
  }, [product.id])

  const toggleWishlist = async () => {
    if (!token) {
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

  return (
    <div 
      className={`group relative bg-white rounded-2xl border border-gray-100 overflow-hidden transition-all duration-300 ${
        product.stock === 0 ? 'opacity-60 saturate-50' : 'hover:shadow-xl hover:-translate-y-1'
      }`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Badge */}
      <div className="absolute top-3 left-3 z-10 flex flex-col gap-1.5">
        {product.stock === 0 ? (
          <span className="bg-gray-500 text-white text-xs font-medium px-2.5 py-1 rounded-full shadow-lg">
            Stok Habis
          </span>
        ) : (
          <>
            {matchedPromo && (
              <span className="bg-gradient-to-r from-red-500 to-orange-500 text-white text-xs font-medium px-2.5 py-1 rounded-full shadow-lg">
                {matchedPromo.name}
              </span>
            )}
          </>
        )}
      </div>
      
      {/* Action Buttons */}
      <div className={`absolute top-3 right-3 z-10 flex gap-2 transition-opacity duration-300 ${isHovered ? 'opacity-100' : 'opacity-0'}`}>
        <button
          onClick={toggleWishlist}
          className="p-2 bg-white rounded-full shadow-md hover:bg-pink-50 transition-colors"
        >
          <Heart className={`w-4 h-5 transition-colors ${inWishlist ? 'text-pink-500 fill-pink-500' : 'text-gray-600'}`} />
        </button>
        <button className="p-2 bg-white rounded-full shadow-md hover:bg-blue-50 transition-colors">
          <Eye className="w-4 h-4 text-gray-600 hover:text-blue-500" />
        </button>
      </div>

      <Link href={`/products/${product.slug}`} className="block aspect-square bg-gradient-to-br from-gray-50 to-gray-100 relative overflow-hidden">
        <Image 
          src={product.image} 
          alt={product.name} 
          fill 
          sizes="(max-width: 100vw) 100px, 100px"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
      </Link>
      
      <div className="p-3 md:p-5">
        <div className="flex items-start justify-between mb-2">
          <p className="text-[10px] md:text-xs font-medium text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full truncate max-w-[60%]">
            {getCategoryName(product.category)}
          </p>
          <div className="flex items-center gap-1">
            <Star className="w-3 h-3 fill-yellow-400 text-yellow-400" />
            <span className="text-[10px] md:text-xs text-gray-600 font-medium">{product.rating.toFixed(1)}</span>
          </div>
        </div>
        
        <h3 className="font-semibold text-sm md:text-base text-gray-900 line-clamp-1 mb-1">{product.name}</h3>
        
        <div className="flex flex-col md:flex-row md:items-baseline gap-1 md:gap-2 mt-2">
          {matchedPromo ? (
            <>
              <p className="text-sm md:text-xl font-bold text-red-500">{formatCurrency(promoPrice)}</p>
              <div className="flex items-center gap-1">
                <p className="text-[10px] md:text-sm text-gray-400 line-through">{formatCurrency(product.price)}</p>
                <span className="text-[10px] md:text-xs text-green-600 font-medium">-{discountPct}%</span>
              </div>
            </>
          ) : (
            <p className="text-sm md:text-xl font-bold text-blue-600">{formatCurrency(product.price)}</p>
          )}
        </div>
        
        <Button 
          variant={product.stock === 0 ? 'secondary' : 'primary'}
          size="sm" 
          className="w-full mt-3 md:mt-4 text-xs md:text-sm py-1.5 md:py-2" 
          disabled={product.stock === 0}
          onClick={() => {
            if (!token) {
              toast.error("Silakan login terlebih dahulu")
              router.push("/login")
              return
            }
            if (product.stock > 0) addItem(product)
          }}
        >
          <ShoppingCart className="w-4 h-4 mr-1.5" /> 
          {product.stock === 0 ? 'Stok Habis' : 'Tambah ke Keranjang'}
        </Button>
      </div>
    </div>
  )
}
