"use client"
import { useState, useEffect } from "react"
import Image from "next/image"
import { Heart, Trash2 } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/Button"
import { api } from "@/lib/api"
import { getSession } from "@/actions/session"
import { formatCurrency } from "@/lib/utils"
import toast from "react-hot-toast"
import { useCart } from "@/lib/store"
import type { Product } from "@/lib/types"

interface WishlistItem {
  id: string; productId: string; product: { id: string; slug: string; name: string; price: number; image: string }
}

export default function WishlistPage() {
  const [token, setToken] = useState<string | null>(null)
  const [wishlist, setWishlist] = useState<WishlistItem[]>([])
  const [page, setPage] = useState(1)
  const itemsPerPage = 5
  const { addItem } = useCart()

  useEffect(() => {
    getSession().then(session => { if (session) setToken(session.token) })
  }, [])

  useEffect(() => {
    if (token) api.account.wishlist.list(token).then(data => { setWishlist(data); setPage(1) }).catch(() => {})
  }, [token])

  const totalPages = Math.ceil(wishlist.length / itemsPerPage)
  const paginatedWishlist = wishlist.slice((page - 1) * itemsPerPage, page * itemsPerPage)

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm animate-fade-in-up">
      <h2 className="text-xl font-bold mb-6">Wishlist</h2>
      {wishlist.length === 0 ? (
        <div className="text-center py-12 text-gray-400">
          <Heart className="w-12 h-12 mx-auto mb-3" />
          <p>Belum ada produk di wishlist</p>
        </div>
      ) : (
        <div className="space-y-4">
          {paginatedWishlist.map((item) => (
            <div key={item.id} className="flex gap-4 p-4 bg-gray-50 rounded-xl items-center">
              <Image src={item.product.image} alt={item.product.name} width={64} height={64} unoptimized className="w-16 h-16 rounded-lg object-cover" />
              <div className="flex-1">
                <Link href={`/products/${item.product.slug}`} className="font-medium hover:text-blue-600">{item.product.name}</Link>
                <p className="text-blue-600 font-semibold">{formatCurrency(item.product.price)}</p>
              </div>
              <Button size="sm" onClick={() => { addItem(item.product as Product); toast.success("Ditambahkan ke keranjang") }}>+ Keranjang</Button>
              <button onClick={async () => {
                await api.account.wishlist.remove(item.id, token!);
                setWishlist(prev => prev.filter(w => w.id !== item.id));
                setPage(1)
                toast.success("Dihapus")
                window.dispatchEvent(new Event('wishlistChanged'))
              }} className="p-2 text-red-500 hover:bg-red-50 rounded-lg"><Trash2 className="w-4 h-4" /></button>
            </div>
          ))}
        </div>
      )}
      {totalPages > 1 && (
        <div className="flex justify-center items-center gap-4 mt-6">
          <Button disabled={page === 1} onClick={() => setPage(page - 1)} variant="secondary" size="sm">Prev</Button>
          <span className="text-sm">Page {page} of {totalPages}</span>
          <Button disabled={page >= totalPages} onClick={() => setPage(page + 1)} variant="secondary" size="sm">Next</Button>
        </div>
      )}
    </div>
  )
}
