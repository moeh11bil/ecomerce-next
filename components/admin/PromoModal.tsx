"use client"
import { useState, useEffect } from "react"
import { X, Search, Tag, Package } from "lucide-react"
import { api } from "@/lib/api"
import { Promo, Product } from "@/lib/types"

interface PromoModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (promo: Promo) => void
  promo: Promo | null
}

export default function PromoModal({ isOpen, onClose, onSave, promo }: PromoModalProps) {
  const hasProducts = promo?.products && promo.products.length > 0
  const [promoType, setPromoType] = useState<"general" | "product">(hasProducts ? "product" : "general")
  const [products, setProducts] = useState<Product[]>([])
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [productSearch, setProductSearch] = useState("")
  const [loadingProducts, setLoadingProducts] = useState(false)

  useEffect(() => {
    if (!isOpen || promoType !== "product") return
    let cancelled = false
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoadingProducts(true)
    api.products.list(1, 1000)
      .then(data => {
        if (cancelled) return
        setProducts(data.products || [])
        if (promo?.products) {
          setSelectedIds(new Set(promo.products.map((p) => p.product.id)))
        } else {
          setSelectedIds(new Set())
        }
      })
      .catch(() => {})
      .finally(() => { if (!cancelled) setLoadingProducts(false) })
    return () => { cancelled = true }
  }, [isOpen, promo, promoType])

  if (!isOpen) return null

  const toggleProduct = (id: string) => {
    const next = new Set(selectedIds)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    setSelectedIds(next)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const formData = new FormData(e.target as HTMLFormElement)
    const data = Object.fromEntries(formData.entries()) as Record<string, string>

    if (data.discount && !data.discount.includes('%')) {
      data.discount = `${data.discount}%`
    }
    const promoData = { ...data, isActive: formData.has('isActive'), productIds: promoType === "product" ? Array.from(selectedIds) : [] }

    onSave({ ...promo!, ...promoData } as Promo)
    onClose()
  }

  const filteredProducts = products.filter((p) =>
    p.name.toLowerCase().includes(productSearch.toLowerCase())
  )

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white rounded-2xl p-6 w-full max-w-lg shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold">{promo ? "Edit Promo" : "Tambah Promo"}</h2>
          <button onClick={onClose}><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Type Selector */}
          <div className="bg-gray-50 rounded-xl p-3">
            <p className="text-sm font-medium text-gray-700 mb-3">Tipe Promo</p>
            <div className="flex gap-3">
              <label className={`flex-1 flex items-center gap-2 p-3 rounded-xl border-2 cursor-pointer transition ${promoType === "general" ? "border-blue-500 bg-blue-50" : "border-gray-200 bg-white"}`}>
                <input type="radio" name="promoType" value="general" checked={promoType === "general"} onChange={() => setPromoType("general")} className="accent-blue-600" />
                <div>
                  <p className="text-sm font-semibold flex items-center gap-1"><Tag className="w-3.5 h-3.5" /> Promo Umum</p>
                  <p className="text-[10px] text-gray-500">Pelanggan masukkan kode</p>
                </div>
              </label>
              <label className={`flex-1 flex items-center gap-2 p-3 rounded-xl border-2 cursor-pointer transition ${promoType === "product" ? "border-emerald-500 bg-emerald-50" : "border-gray-200 bg-white"}`}>
                <input type="radio" name="promoType" value="product" checked={promoType === "product"} onChange={() => setPromoType("product")} className="accent-emerald-600" />
                <div>
                  <p className="text-sm font-semibold flex items-center gap-1"><Package className="w-3.5 h-3.5" /> Promo Produk</p>
                  <p className="text-[10px] text-gray-500">Otomatis tanpa kode</p>
                </div>
              </label>
            </div>
          </div>

          <input name="name" defaultValue={promo?.name} placeholder="Nama Promo" className="w-full p-2 border border-gray-200 rounded-xl" required />

          {promoType === "general" && (
            <input name="code" defaultValue={promo?.code} placeholder="Kode promo (e.g. HEMAT50)" className="w-full p-2 border border-gray-200 rounded-xl" required />
          )}

          <div className="relative">
            <input name="discount" defaultValue={promo?.discount?.replace('%', '')} placeholder="Diskon (e.g. 20)" className="w-full p-2 border border-gray-200 rounded-xl pl-2" required />
            <span className="absolute right-4 top-2 text-gray-500">%</span>
          </div>
          <input type="datetime-local" name="endDate" defaultValue={promo?.endDate ? new Date(promo.endDate).toISOString().slice(0, 16) : ''} className="w-full p-2 border border-gray-200 rounded-xl" required />
          <textarea name="desc" defaultValue={promo?.desc} placeholder="Deskripsi" className="w-full p-2 border border-gray-200 rounded-xl" required />
          <label className="flex items-center gap-2 text-sm text-gray-600">
            <input type="checkbox" name="isActive" defaultChecked={promo?.isActive ?? true} /> Aktifkan Promo
          </label>

          {/* Product Selection (only for product type) */}
          {promoType === "product" && (
            <div className="border border-emerald-200 rounded-xl p-3 bg-emerald-50/30">
              <p className="text-sm font-medium text-gray-700 mb-2">
                Pilih Produk
              </p>
              <div className="relative mb-2">
                <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                <input type="text" value={productSearch} onChange={e => setProductSearch(e.target.value)} placeholder="Cari produk..." className="w-full pl-8 pr-3 py-1.5 border border-gray-200 rounded-lg text-sm outline-none bg-white" />
              </div>
              <div className="max-h-40 overflow-y-auto space-y-1">
                {loadingProducts ? (
                  <p className="text-xs text-gray-400 text-center py-2">Memuat...</p>
                ) : (
                  filteredProducts.map((p) => (
                    <label key={p.id} className="flex items-center gap-2 p-1.5 hover:bg-emerald-50 rounded-lg cursor-pointer text-sm bg-white">
                      <input type="checkbox" checked={selectedIds.has(p.id)} onChange={() => toggleProduct(p.id)} className="accent-emerald-600" />
                      <span className="truncate">{p.name}</span>
                    </label>
                  ))
                )}
                {!loadingProducts && filteredProducts.length === 0 && <p className="text-xs text-gray-400 text-center py-2">Tidak ada produk</p>}
              </div>
              {selectedIds.size > 0 && (
                <p className="text-xs text-emerald-600 font-medium mt-1">{selectedIds.size} produk dipilih</p>
              )}
            </div>
          )}

          <button type="submit" className="w-full bg-blue-600 text-white py-2 rounded-xl hover:bg-blue-700">Simpan</button>
        </form>
      </div>
    </div>
  )
}
